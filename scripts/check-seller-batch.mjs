// Explicit live QA only. Two generations, or three with corrections or phone uploads.
// No save/publish, no page injection.
import { join } from 'node:path';
import { statSync, writeFileSync } from 'node:fs';

async function sendFromPhone(modal, files, { chromium, device, browserExecutable }) {
  const link = new URL(await modal.locator('.batch-qr img').getAttribute('data-upload-url'));
  if (link.origin !== 'https://autolister.app' || link.pathname !== '/phone-upload' ||
      link.searchParams.get('mode') !== 'batch' || !link.searchParams.get('s')) throw Error('Invalid QR link');
  const phone = await chromium.launch({ executablePath: browserExecutable });
  try {
    const mobile = await phone.newPage({ ...device, locale: 'en-GB' });
    await mobile.goto(link.href, { waitUntil: 'domcontentloaded' });
    const chooser = mobile.waitForEvent('filechooser');
    await mobile.locator('#mainBtn').click();
    await (await chooser).setFiles(files);
    console.log('Selected', files.length, 'photos on the mobile upload page');
    await modal.locator('.batch-gallery .batch-photo').nth(files.length-1).waitFor({ timeout: 240000 });
  } finally { await phone.close(); }
}

// Chrome can load the new content script alongside a cached MV3 worker.
// The manifest version alone does not establish which queue code executed.
export async function verifyBatchWorker(popup) {
  const info = await popup.evaluate(() => chrome.runtime.sendMessage({ type: "GET_RUNTIME_INFO" }));
  if (info?.draftRecovery !== 2) {
    await popup.evaluate(() => chrome.runtime.reload()).catch(() => {});
    throw Error("The dedicated profile had a stale extension worker. Reload requested. Rerun before using credits.");
  }
}

export async function checkSellerBatch(context, url, output, folder, browserOptions) {
  const started = Date.now();
  const report = { started: new Date().toISOString(), origin: new URL(url).origin, posts: [], items: [] };
  const save = () => writeFileSync(output, JSON.stringify(report, null, 2));
  const includeBack = process.env.AUTOLISTER_SELLER_BATCH_BACK === '1';
  const views = includeBack ? 2 : 1;
  report.includeBack = includeBack;
  const edits = process.env.AUTOLISTER_THREE_EDITS === '1';
  const phone = process.env.AUTOLISTER_PHONE_BATCH_17 === '1';
  if (phone && edits) throw Error('Choose a single batch scenario');
  const sizes = phone ? [17,17,17] : edits ? [4,4,3] : [4,4];
  const files = phone ? Array.from({length:51}, (_,i) => join(folder, String(i+1).padStart(2,'0')+'.jpg')) : edits
    ? [1,2,3,4,5,6,7,8,9,13,14,15].map(n => join(folder, String(n).padStart(2,'0')+'.jpg'))
    : Array.from({length: 8}, (_, i) => join(folder, '0' + (i + 1) + (i % 4 === 3 ? '.webp' : '.jpg')));
  if (!files.every(name => statSync(name).isFile())) throw Error('Approved test images required');
  const popup = await context.newPage();
  const worker = context.serviceWorkers().find(w => w.url().startsWith('chrome-extension://') && w.url().endsWith('/background.js'))
    || await context.waitForEvent('serviceworker', {timeout: 15000, predicate: w => w.url().endsWith('/background.js')});
  await popup.goto('chrome-extension://' + new URL(worker.url()).hostname + '/popup.html');
  await popup.locator('#userEmail').filter({ hasText: /^samicodesit\+ai-style-test@gmail\.com$/i }).waitFor({timeout:15000});
  await verifyBatchWorker(popup);
  await popup.close();
  const page = await context.newPage();
  await page.goto(url, {waitUntil:'domcontentloaded'});
  await page.waitForURL(u => u.origin + u.pathname === url, {waitUntil:'domcontentloaded', timeout:20000})
    .catch(() => { throw Error('An authenticated new item page is required. Current path ' + new URL(page.url()).pathname); });
  await page.locator('#quickvint-model-toggle[aria-checked="true"]').waitFor({timeout:20000});
  if (page.url().split('?')[0] !== url) throw Error('An authenticated new item page is required');
  const work = [];
  const matches = new Set();
  const receipts = [];
  const photoIds = new Set();
  const acceptedByTab = new Map();
  report.chrome = context.browser()?.version();
  report.uploads = [];
  context.on('page', tab => work.push(tab));
  context.on('console', msg => {
    if (msg.text() === '[AutoLister] Matched all batch upload receipts') matches.add(msg.page());
  });
  context.on('response', r => {
    const target = new URL(r.url());
    if ([new URL(url).origin, new URL(url).origin.replace('://www.', '://core.')].includes(target.origin)
        && target.pathname === '/api/v2/photos' && r.request().method() === 'POST') {
      report.posts.push(r.status());
      const headers = r.headers();
      const limits = Object.fromEntries(Object.entries(headers).filter(([name,value]) =>
        /^(retry-after|(x-)?rate-?limit(-limit|-remaining|-reset|-policy)?)$/.test(name) &&
        value.length <= 96));
      const upload = { host:target.hostname, status:r.status(), at:Date.now()-started,
        start:Math.round(r.request().timing().startTime-started), limits };
      report.uploads.push(upload);
      if (r.status() === 429) {
        const delay = r.headers()['retry-after'];
        report.retryAfterSeconds = /^\d+$/.test(delay) ? Number(delay) : null;
      }
      const tab = r.request().frame().page();
      receipts.push(r.json().then(data => {
        upload.code = Number.isInteger(data.code) ? data.code : null;
        upload.photo = Boolean(data.id && data.url);
        if (data.code !== 0 || !data.id || photoIds.has(String(data.id))) return;
        photoIds.add(String(data.id));
        acceptedByTab.set(tab, (acceptedByTab.get(tab) || 0) + 1);
      }).catch(() => {}));
      save();
    }
  });
  const modal = page.locator('#quickvint-batch-modal');
  const resume = process.env.AUTOLISTER_RESUME_PHONE_BATCH;
  if (resume) {
    const saved = await worker.evaluate(async () => {
      const { quickvintBatchRecovery: r } = await chrome.storage.local.get("quickvintBatchRecovery");
      return r && { id:r.batchId, completed:r.completedCount, total:r.groups.length, source:r.inputSource, includeBack:r.includeBackPhoto === true };
    });
    if (!phone || saved?.id !== resume || saved.source !== 'phone' ||
        ![0,1,2].includes(saved.completed) || saved.total !== 3)
      throw Error('Expected the dedicated paused three-item phone batch');
    if (saved.includeBack !== includeBack) throw Error('Back selection differs from the saved QA batch');
    report.maxCredits = (sizes.length - saved.completed) * views;
    await modal.locator('.batch-recovery-resume').waitFor({timeout:15000});
    await modal.screenshot({path:join(folder, 'before-resume.png')});
    report.source = 'phone';
    report.resumed = true;
    report.groups = sizes.slice(saved.completed);
    await modal.locator('.batch-recovery-resume').click();
    await modal.locator('.batch-recovery-resume').waitFor({state:'hidden',timeout:15000});
  } else {
    await page.locator('#quickvint-batch-btn').click();
    if (phone) {
      await sendFromPhone(modal, files, browserOptions);
      report.source = 'phone';
    } else {
      const chooser = page.waitForEvent('filechooser');
      await modal.locator('.batch-choose-files').click();
      await (await chooser).setFiles(files);
    }
    await modal.locator('.batch-gallery .batch-photo').nth(files.length-1).waitFor({timeout:60000});
    const gallery = modal.locator('.batch-gallery .batch-photo-wrap:not([hidden]) .batch-photo:not(.marked)');
    const cards = modal.locator('.batch-item-card');
    const group = async (i,indices) => {
      for (const j of indices) await gallery.nth(j).click();
      await modal.locator('.batch-mark-group').click();
      await cards.nth(i).locator('.batch-item-count').filter({ hasText: new RegExp('(?:^|\\s)' + indices.length + '(?:\\s|$)') }).waitFor();
    };
    await group(0,Array.from({length:sizes[0]},(_,j)=>j));
    if (phone) {
      for (const i of [1,2]) await group(i,Array.from({length:17},(_,j)=>j));
    } else if (edits) {
      await group(1,[0,1,2,4]);
      await cards.nth(1).locator('.batch-ungroup').click();
      await cards.nth(1).waitFor({state:'detached'});
      await gallery.nth(4).hover();
      await gallery.nth(4).locator('.batch-discard-photo').click();
      await gallery.nth(7).waitFor({state:'detached'});
      await group(1,[3,1,0,2]);
      await gallery.first().click();
      await gallery.nth(1).click();
      await modal.locator('.batch-clear-selection').click();
      await group(2,[2,0,1]);
    } else {
      await group(1,[0,1,2,3]);
    }
    report.groups = await cards.evaluateAll(rows=>rows.map(row=>Number(row.querySelector('.batch-item-count').textContent.match(/\d+/)?.[0])));
    report.postsBeforeStart = report.posts.length;
    save();
    if (report.groups.join() !== sizes.join() || report.postsBeforeStart) throw Error('Check grouping and upload sequence');
    const back = modal.locator('#al-batch-back');
    await back.waitFor({state:'visible', timeout:15000});
    if (await back.isChecked()) throw Error('Back must be off by default');
    if (includeBack) await back.check({timeout:5000});
    report.maxCredits = sizes.length * views;
    const estimate = await modal.locator('.batch-credit-total').innerText();
    if (Number(estimate.match(/\d+/)?.[0]) !== report.maxCredits || await back.isChecked() !== includeBack)
      throw Error('Unexpected batch credit estimate');
    console.log('Starting real batch', report.groups, 'Maximum credits', report.maxCredits);
    await modal.locator('.batch-start').click();
  }
  await modal.locator('.batch-dismiss,.batch-recovery-resume').first().waitFor({ timeout: 300000 });
  report.completed = await modal.locator('.batch-dismiss').isVisible();
  save();
  if (!report.completed) {
    report.message = await modal.locator('.batch-status').innerText();
    await Promise.all(receipts);
    report.uniquePhotoIds = photoIds.size;
    save();
    await modal.screenshot({path:join(folder, 'paused.png')});
    throw Error('Batch paused, preserve recovery');
  }
  for (const tab of work.filter(t => t.url().split('?')[0] === url)) {
    const grid = tab.locator('[data-testid^="image-wrapper-"] img');
    // Visible local previews can outlive their URL. Check order independently
    // of the accepted server IDs collected above.
    const sources = () => grid.evaluateAll(imgs => imgs.map(img => {
      if (!img.complete || !img.naturalWidth) return null;
      const src = img.currentSrc || img.src;
      if (src.startsWith('blob:')) return src;
      return src.startsWith('https:') ? src.split('?')[0] : null;
    }));
    const originals = await sources();
    const expected = report.groups[report.items.length];
    await Promise.all(receipts);
    const item = { receipts: matches.has(tab), originals: originals.length, acceptedOriginals: acceptedByTab.get(tab) || 0,
      localPreviews: originals.filter(src => src?.startsWith('blob:')).length,
      title: (await tab.locator('input[data-testid="title--input"]').inputValue()).length,
      description: (await tab.locator('textarea[data-testid="description--input"]').inputValue()).length,
      previews: await tab.locator('.mp-preview-panel img:visible').count() };
    report.items.push(item);
    save();
    if (item.previews !== views || originals.length !== expected || originals.includes(null)) continue;
    await tab.bringToFront();
    const close = tab.locator('[data-testid="authenticity-modal--header-close-button"]');
    if (await close.isVisible()) await close.click();
    if (edits) {
      console.log(await tab.locator('input[data-testid="title--input"]').inputValue(),
        await tab.locator('textarea[data-testid="description--input"]').inputValue());
    }
    await tab.locator('.mp-preview-panel').screenshot({path:join(folder, 'model-' + report.items.length + '.png')});
    await tab.locator('.mp-preview-actions button:visible').click();
    await grid.nth(expected + views - 1).waitFor({timeout:45000});
    await tab.locator('.mp-preview-panel img').first().waitFor({state:'hidden',timeout:30000});
    const final = await sources();
    await Promise.all(receipts);
    item.acceptedTotal = acceptedByTab.get(tab) || 0;
    item.final = new Set(final.filter(Boolean)).size;
    item.positions = originals.map(src => final.indexOf(src) + 1);
    if (edits || phone) await tab.locator('[data-testid="media-upload-grid"],[data-testid="media-select-grid"]').first().screenshot({path:join(folder, 'grid-' + report.items.length + '.png')});
    save();
  }
  report.elapsedMs = Date.now() - started;
  report.uniquePhotoIds = photoIds.size;
  if (phone) {
    report.originalStartSpans = report.groups.map((_, i) => {
      const starts = report.uploads.slice(i*17, (i+1)*17).map(entry => entry.start);
      return Math.max(...starts) - Math.min(...starts);
    });
  }
  report.ok = report.items.length === report.groups.length && report.items.every((i,n) => i.receipts && i.title && i.description &&
    i.acceptedOriginals === report.groups[n] && i.acceptedTotal === report.groups[n]+views &&
    i.final === report.groups[n]+views && i.positions.every((p,j)=>p===j+1)) &&
    report.posts.length === report.groups.reduce((sum,n)=>sum+n+views,0) && report.posts.every(s => s === 200);
  save();
  if (!report.ok) throw Error('Check live results for incomplete uploads, receipt capture or model images');
}

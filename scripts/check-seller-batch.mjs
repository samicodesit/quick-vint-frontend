// Explicit live QA only. Two generations or three with organizer corrections.
// No save/publish, no page injection.
import { join } from 'node:path';
import { statSync, writeFileSync } from 'node:fs';

export async function checkSellerBatch(context, url, output, folder) {
  const started = Date.now();
  const report = { started: new Date().toISOString(), origin: new URL(url).origin, posts: [], items: [] };
  const save = () => writeFileSync(output, JSON.stringify(report, null, 2));
  const edits = process.env.AUTOLISTER_THREE_EDITS === '1';
  const sizes = edits ? [4,4,3] : [4,4];
  const files = edits
    ? [1,2,3,4,5,6,7,8,9,13,14,15].map(n => join(folder, String(n).padStart(2,'0')+'.jpg'))
    : Array.from({length: 8}, (_, i) => join(folder, '0' + (i + 1) + (i % 4 === 3 ? '.webp' : '.jpg')));
  if (!files.every(name => statSync(name).isFile())) throw Error('Approved test images required');
  const popup = await context.newPage();
  const worker = context.serviceWorkers().find(w => w.url().startsWith('chrome-extension://') && w.url().endsWith('/background.js'))
    || await context.waitForEvent('serviceworker', {timeout: 15000, predicate: w => w.url().endsWith('/background.js')});
  await popup.goto('chrome-extension://' + new URL(worker.url()).hostname + '/popup.html');
  await popup.locator('#userEmail').filter({ hasText: /^samicodesit\+ai-style-test@gmail\.com$/i }).waitFor({timeout:15000});
  await popup.close();
  const page = await context.newPage();
  await page.goto(url, {waitUntil:'domcontentloaded'});
  await page.locator('#quickvint-model-toggle[aria-checked="true"]').waitFor({timeout:20000});
  if (page.url().split('?')[0] !== url) throw Error('An authenticated new item page is required');
  const work = [];
  const matches = new Set();
  context.on('page', tab => work.push(tab));
  context.on('console', msg => {
    if (msg.text() === '[AutoLister] Matched all batch upload receipts') matches.add(msg.page());
  });
  context.on('response', r => {
    const target = new URL(r.url());
    if (target.hostname.endsWith(new URL(url).hostname.slice(3)) && target.pathname === '/api/v2/photos' && r.request().method() === 'POST') {
      report.posts.push(r.status());
      save();
    }
  });
  const modal = page.locator('#quickvint-batch-modal');
  await page.locator('#quickvint-phone-btn').click();
  await page.locator('.quickvint-upload-choice-multiple').click();
  const chooser = page.waitForEvent('filechooser');
  await modal.locator('.batch-choose-files').click();
  await (await chooser).setFiles(files);
  await modal.locator('.batch-gallery .batch-photo').nth(files.length-1).waitFor({timeout:60000});
  const gallery = modal.locator('.batch-gallery .batch-photo-wrap:not([hidden]) .batch-photo:not(.marked)');
  const cards = modal.locator('.batch-item-card');
  const group = async (i,indices) => {
    for (const j of indices) await gallery.nth(j).click();
    await modal.locator('.batch-mark-group').click();
    await cards.nth(i).locator('.batch-thumb-chip').nth(indices.length-1).waitFor();
  };
  await group(0,[0,1,2,3]);
  if (edits) {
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
  report.groups = await cards.evaluateAll(rows=>rows.map(row=>row.querySelectorAll('.batch-thumb-chip').length));
  report.postsBeforeStart = report.posts.length;
  save();
  if (report.groups.join() !== sizes.join() || report.postsBeforeStart) throw Error('Check grouping and upload sequence');
  console.log('Starting real batch',report.groups);
  await modal.locator('.batch-start').click();
  await modal.locator('.batch-dismiss,.batch-recovery-resume').first().waitFor({ timeout: 300000 });
  report.completed = await modal.locator('.batch-dismiss').isVisible();
  save();
  if (!report.completed) throw Error('Batch paused, preserve recovery');
  for (const tab of work.filter(t => t.url().split('?')[0] === url)) {
    const grid = tab.locator('[data-testid^="image-wrapper-"] img');
    const sources = () => grid.evaluateAll(imgs => imgs.map(img => img.complete && img.naturalWidth && img.src.startsWith('https:') ? img.src.split('?')[0] : null));
    const originals = await sources();
    const expected = sizes[report.items.length];
    const item = { receipts: matches.has(tab), originals: originals.length,
      title: (await tab.locator('input[data-testid="title--input"]').inputValue()).length,
      description: (await tab.locator('textarea[data-testid="description--input"]').inputValue()).length,
      previews: await tab.locator('.mp-preview-panel img:visible').count() };
    report.items.push(item);
    save();
    if (item.previews !== 2 || originals.length !== expected || originals.includes(null)) continue;
    await tab.bringToFront();
    const close = tab.locator('[data-testid="authenticity-modal--header-close-button"]');
    if (await close.isVisible()) await close.click();
    if (edits) {
      console.log(await tab.locator('input[data-testid="title--input"]').inputValue(),
        await tab.locator('textarea[data-testid="description--input"]').inputValue());
    }
    await tab.locator('.mp-preview-panel').screenshot({path:join(folder, 'model-' + report.items.length + '.png')});
    await tab.locator('.mp-preview-actions button:visible').click();
    await grid.nth(expected+1).waitFor({timeout:45000});
    await tab.locator('.mp-preview-panel img').first().waitFor({state:'hidden',timeout:30000});
    const final = await sources();
    item.final = new Set(final.filter(Boolean)).size;
    item.positions = originals.map(src => final.indexOf(src) + 1);
    if (edits) await tab.locator('[data-testid="media-upload-grid"],[data-testid="media-select-grid"]').first().screenshot({path:join(folder, 'grid-' + report.items.length + '.png')});
    save();
  }
  report.elapsedMs = Date.now() - started;
  report.ok = report.items.length === sizes.length && report.items.every((i,n) => i.receipts && i.title && i.description &&
    i.final === sizes[n]+2 && i.positions.every((p,j)=>p===j+3)) &&
    report.posts.length === sizes.reduce((sum,n)=>sum+n+2,0) && report.posts.every(s => s === 200);
  save();
  if (!report.ok) throw Error('Check live results for incomplete uploads, receipt capture or model images');
}

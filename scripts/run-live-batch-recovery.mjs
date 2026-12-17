// Real Vinted batch recovery test. Never clicks Save or Publish.
import { writeFileSync, readFileSync, existsSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { uploadProof } from "../lib/batch-photo-observer.js";
const { chromium, devices } = createRequire(import.meta.url)(process.env.AUTOLISTER_PLAYWRIGHT_MODULE || "@playwright/test");

const required = (name) => {
  const value = String(process.env[name] || "").trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
};

const userDataDir = required("AUTOLISTER_REAL_BATCH_USER_DATA");
const extensionPath = required("AUTOLISTER_REAL_BATCH_EXTENSION");
const browserExecutable = required("AUTOLISTER_REAL_BATCH_BROWSER");
const outputFile = required("AUTOLISTER_REAL_BATCH_OUTPUT");
const imageOne = required("AUTOLISTER_REAL_BATCH_IMAGE_ONE");
const imageTwo = required("AUTOLISTER_REAL_BATCH_IMAGE_TWO");
const profileDirectory = String(process.env.AUTOLISTER_REAL_BATCH_PROFILE || "Default").trim();
const recoveryOnly = process.env.AUTOLISTER_REAL_BATCH_RECOVERY_ONLY === "1";
const modelPhotosOnly = process.env.AUTOLISTER_REAL_MODEL_PHOTOS_ONLY === "1";
const uploadOnly = process.env.AUTOLISTER_NATIVE_UPLOAD_ONLY === "1";
const sellerBatch = process.env.AUTOLISTER_LIVE_SELLER_BATCH;
const sellerPL = sellerBatch === "pl";
if (sellerBatch && (!["nl","pl","uk"].includes(sellerBatch) || modelPhotosOnly || uploadOnly))
  throw new Error("Choose exactly one live test mode");
const origin = sellerBatch === "uk" ? "https://www.vinted.co.uk" : sellerPL ? "https://www.vinted.pl" : "https://www.vinted.nl";
const createUrl = `${origin}/items/new`;
// UI-only control of the dedicated login tabs. No cookies or sessions are copied.
async function serviceLoginUi(fallbackPage) {
  if (!modelPhotosOnly) return;
  const folder = dirname(outputFile);
  const commandFile = join(folder, 'live-login-command.json');
  let command;
  if (existsSync(commandFile)) {
    command = JSON.parse(readFileSync(commandFile, 'utf8'));
    unlinkSync(commandFile);
  }
  const pages = context.pages();
  const page = Number.isInteger(command?.page) ? pages[command.page] : fallbackPage;
  if (!page) return;
  if (command?.action === 'click') await page.locator(command.selector).click({timeout:10000});
  if (command?.action === 'fill') await page.locator(command.selector).fill(command.value,{timeout:10000});
  if (command?.action === 'front') await page.bringToFront();
  if (command?.action === 'press') await page.locator(command.selector).press(command.key);
  if (command?.action === 'viewport') await page.setViewportSize({width:command.width,height:command.height});
  if (command?.action === 'read') {
    writeFileSync(join(folder,'live-dom.json'),JSON.stringify(await page.locator(command.selector).evaluateAll(es=>es.map(e=>({html:e.outerHTML,rect:e.getBoundingClientRect().toJSON(),display:getComputedStyle(e).display}))),null,2));
  }
  if (command || !existsSync(join(folder,'live-login-state.json'))) {
    const state=[];
    for (const tab of context.pages()) {
      state.push({url:tab.url(),title:await tab.title(),ui:await tab.locator('body').innerText().catch(()=>''),controls:await tab.locator('button,input,a').evaluateAll(es=>es.map(e=>({tag:e.tagName,id:e.id,type:e.type,name:e.name,text:(e.textContent||'').trim().slice(0,120),placeholder:e.getAttribute('placeholder'),aria:e.getAttribute('aria-label')})))});
    }
    writeFileSync(join(folder,'live-login-state.json'),JSON.stringify(state,null,2));
    await page.screenshot({path:join(folder,'live-login.png'),fullPage:true});
  }
}

console.log('Launching the dedicated Chrome profile...');
const context = await chromium.launchPersistentContext(userDataDir, {
  executablePath: browserExecutable,
  headless: false,
  locale: sellerBatch === "uk" ? "en-GB" : sellerPL ? "pl-PL" : "nl-NL",
  timezoneId: "Europe/Amsterdam",
  viewport: { width: 1440, height: 1000 },
  timeout: 60000,
  ignoreDefaultArgs: ['--disable-extensions'],
  args: [
    ...(sellerBatch ? [] : ["--disable-blink-features=AutomationControlled"]),
    `--profile-directory=${profileDirectory}`,
    `--disable-extensions-except=${extensionPath}`,
    `--load-extension=${extensionPath}`,
  ],
});
console.log('Browser connected. Checking extension worker...');
if (sellerBatch) {
  const { checkSellerBatch } = await import("./check-seller-batch.mjs");
  try { await checkSellerBatch(context, createUrl, outputFile, required("AUTOLISTER_SELLER_FIXTURES"),
    { chromium, device: devices["Pixel 7"], browserExecutable }); }
  finally { await context.close(); }
  process.exit(0);
}
if (modelPhotosOnly) {
  const landing = context.pages()[0] || await context.newPage();
  await landing.goto(createUrl, {waitUntil:'domcontentloaded',timeout:60000});
  await landing.bringToFront();
}

const diagnostics = {
  startedAt: new Date().toISOString(),
  mode: uploadOnly ? 'native_upload' : modelPhotosOnly ? 'model_photos' : 'batch_recovery',
  normal: {},
  recovery: {},
  saveOrPublishClicks: 0,
};

// Observe only test uploads. Keep response bodies, IDs and URLs out of the report.
const observations = [];
diagnostics.uploadChecks = [];
const returnedIds = new Set();
const returnedUrls = new Set();
const references = [];
if (uploadOnly) context.on("request", request => {
  const url = new URL(request.url());
  if (!["www.vinted.nl", "core.vinted.nl"].includes(url.hostname) ||
      !url.pathname.startsWith("/api/v2/item_upload/") || references.length >= 30) return;
  const fields = [];
  function collect(value, key = "", depth = 0) {
    if (depth > 6) return;
    if (value && typeof value === "object") {
      for (const [k,v] of Object.entries(value).slice(0,50)) collect(v, key + "." + k, depth+1);
    } else if (/photo|image/i.test(key)) fields.push(String(value));
  }
  try { collect(request.postDataJSON()); } catch {}
  for (const [key,value] of url.searchParams) collect(value, key);
  if (fields.length) references.push({ route:url.pathname.split("/").pop(), fields });
});
context.on("response", response => {
  const url = new URL(response.url());
  if (!url.hostname.endsWith(".vinted.nl") || url.pathname !== "/api/v2/photos" ||
      observations.length >= 20) return;
  const multipart = response.request().headers()["content-type"]?.startsWith("multipart/") || false;
  const row = { status: response.status(), host: url.hostname, multipart, method: response.request().method(),
    path: url.pathname.replace(/\b[\da-f-]{8,}\b/gi, "[id]") };
  diagnostics.uploadChecks.push(row);
  observations.push((async () => {
    const page = response.frame().page();
    const body = await response.json();
    const photo = body?.photo ?? body;
    const id = String(photo?.id ?? "");
    row.idField = /^[1-9]\d*$/.test(id) ? (body.photo ? "photo.id" : "id") : null;
    if (row.idField) returnedIds.add(id);
    row.hasUrl = typeof photo?.url === "string";
    row.successCode = body?.code === 0;
    const urls = [photo?.url, photo?.full_size_url, ...(Array.isArray(photo?.thumbnails) ? photo.thumbnails.map(t => t?.url) : [])]
      .filter(s => typeof s === "string" && s.startsWith("https://"));
    for (const value of urls) returnedUrls.add(value);
    const sample = () => page.evaluate(({ id, urls }) => {
      const grid = document.querySelector('[data-testid="media-upload-grid"],[data-testid="media-select-grid"]');
      const images = [...(grid?.querySelectorAll('[data-testid^="image-wrapper-"] img') || [])];
      const controls = [...document.querySelectorAll('input[type="hidden"][name*="photo"],[data-photo-id],[data-image-id]')];
      return {
        images: images.length,
        previews: images.filter(i => /^(blob|data):/.test(i.currentSrc || i.src)).length,
        matchedId: !!id && controls.some(c => [c.value, c.dataset.photoId, c.dataset.imageId].includes(id)),
        matchedUrl: images.some(i => urls.includes(i.src) || urls.includes(i.currentSrc)),
        matchedSrcset: images.some(i => urls.some(url => i.srcset.split(",").some(entry => entry.trim().split(/\s+/)[0] === url))),
        matchingAttribute: !!id && [...(grid?.querySelectorAll("*") || [])].some(e => [...e.attributes].some(a => a.value === id)),
      };
    }, { id: row.idField ? id : "", urls });
    row.immediate = await sample();
    await page.waitForTimeout(1000);
    row.settled = await sample();
  })().catch(() => { row.incomplete = true; }));
});

const loadedManifest=JSON.parse(readFileSync(join(extensionPath,'manifest.json'),'utf8'));
const expectedId=loadedManifest.key ? createHash('sha256').update(Buffer.from(loadedManifest.key,'base64')).digest('hex').slice(0,32).replace(/[0-9a-f]/g,c=>String.fromCharCode(97+parseInt(c,16))) : null;
let modelRuntimePage;
if(expectedId){
  const wake=await context.newPage();
  await wake.goto(`chrome-extension://${expectedId}/popup.html`);
  modelRuntimePage=wake;
}
const isBatchWorker = w => {
  const url = new URL(w.url());
  return url.protocol === "chrome-extension:" && url.pathname === "/background.js" &&
    (!expectedId || url.hostname === expectedId);
};
let worker =
  modelRuntimePage ||
  context.serviceWorkers().find(isBatchWorker) ||
  (await context.waitForEvent("serviceworker", { predicate:isBatchWorker, timeout:30000 }).catch(async error=>{
    if(!modelPhotosOnly)throw error;
    console.log('Extension startup is blocked. Keeping the Vinted window open for sign-in.');
    const inspect=await context.newPage();await inspect.goto('chrome://extensions');
    await serviceLoginUi(inspect);
    while(true){await serviceLoginUi(context.pages()[0]).catch(()=>{});const ready=context.serviceWorkers().find(w=>!expectedId||new URL(w.url()).hostname===expectedId);if(ready)return ready;await new Promise(r=>setTimeout(r,500));}
  }));

const extensionId = new URL(worker.url()).hostname;
console.log('Extension worker loaded. Checking runtime...');
const preflightPage = await context.newPage();
await preflightPage.goto(`chrome-extension://${extensionId}/popup.html`);
let runtimeInfo;
for (let retry = 0; retry < 10; retry++) {
  runtimeInfo = await preflightPage.evaluate(() =>
    chrome.runtime.sendMessage({ type: "GET_RUNTIME_INFO" }).catch(() => null)
  );
  if (runtimeInfo) break;
  await preflightPage.waitForTimeout(500);
}
if (runtimeInfo?.batchDiagnosticsVersion !== 2) {
  const nextWorker = context.waitForEvent("serviceworker", { timeout: 30000 });
  await stopExtensionWorker(preflightPage);
  const nextRuntimeInfo = preflightPage.evaluate(() =>
    chrome.runtime.sendMessage({ type: "GET_RUNTIME_INFO" })
  );
  worker = await nextWorker;
  runtimeInfo = await nextRuntimeInfo;
}
await preflightPage.close();
if (runtimeInfo?.batchDiagnosticsVersion !== 2) {
  throw new Error("Chrome is executing a stale extension worker.");
}

async function getCurrentWorker() {
  const current = context.serviceWorkers().find(isBatchWorker);
  if (current) worker = current;
  return current || context.waitForEvent("serviceworker", { predicate:isBatchWorker, timeout: 30000 });
}

async function stopExtensionWorker(page) {
  const cdp = await context.newCDPSession(page);
  try {
    const { targetInfos } = await cdp.send("Target.getTargets");
    const target = targetInfos.find((item) =>
      item.type === "service_worker" && item.url.endsWith("/background.js")
    );
    if (!target) throw new Error("Could not find the extension worker target.");
    await cdp.send("Target.closeTarget", { targetId: target.targetId });
  } finally {
    await cdp.detach().catch(() => {});
  }
}

const readExtensionSession = () => worker.evaluate(async () => {
  const { supabaseSession } = await chrome.storage.local.get(["supabaseSession"]);
  return {
    hasToken: Boolean(supabaseSession?.access_token),
    email: supabaseSession?.user?.email || null,
    expiresAt: supabaseSession?.expires_at || null,
  };
});

let extensionSession = await readExtensionSession();
console.log('Extension session present:', extensionSession.hasToken);
if (!extensionSession.hasToken) {
  const extensionId = await worker.evaluate(() => chrome.runtime.id);
  const signInPage = await context.newPage();
  await signInPage.goto(`chrome-extension://${extensionId}/popup.html`);
  console.log("ACTION REQUIRED: Sign into the AutoLister extension in this browser.");
  const deadline = Date.now() + (modelPhotosOnly ? 1800000 : 300000);
  while (!extensionSession.hasToken && Date.now() < deadline) {
    await serviceLoginUi(signInPage);
    await new Promise((resolve) => setTimeout(resolve, 500));
    extensionSession = await readExtensionSession();
  }
  await signInPage.close().catch(() => {});
}
if (!extensionSession.hasToken) throw new Error("AutoLister sign-in was not completed within five minutes.");
diagnostics.extensionAccount = extensionSession.email || null;
if (!modelPhotosOnly && diagnostics.extensionAccount !== "samicodesit+ai-style-test@gmail.com")
  throw new Error("Dedicated batch test account required.");
diagnostics.staleRecoveryDiscarded = modelPhotosOnly || uploadOnly ? false : await worker.evaluate(async () => {
  const key = "quickvintBatchRecovery";
  const recovery = (await chrome.storage.local.get(key))[key];
  if (!recovery) return false;
  if (recovery.sessionId) {
    const v2 = recovery.inputSource === "computer" ? "" : "&v=2&reason=cancelled";
    await fetch(`https://autolister.app/api/phone-upload?action=cleanup${v2}&sessionId=${encodeURIComponent(recovery.sessionId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    }).catch(() => {});
  }
  await chrome.storage.local.remove(key);
  return true;
});

async function dismissDomainModal(page) {
  const modal = page.locator('[data-testid="domain-select-modal--overlay"]');
  if (!(await modal.isVisible().catch(() => false))) return;
  const netherlands = modal.getByText(/Nederland|Netherlands/i).first();
  if (await netherlands.isVisible().catch(() => false)) await netherlands.click();
  else await modal.locator('button[aria-label="Sluiten"], button[aria-label="Close"]').first().click();
  await page.waitForTimeout(800);
}

async function openRealCreatePage() {
  const page = await context.newPage();
  await page.goto(createUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await dismissDomainModal(page);
  if (new URL(page.url()).pathname !== "/items/new") {
    await page.bringToFront();
    diagnostics.ok = false;
    diagnostics.blocker = { reason: 'vinted_auth_required', path: new URL(page.url()).pathname };
    writeFileSync(outputFile, JSON.stringify(diagnostics, null, 2));
    await page.screenshot({path:join(dirname(outputFile),'authentication-required.png'),fullPage:true});
    console.log("ACTION REQUIRED: Sign into Vinted in this browser, then open https://www.vinted.nl/items/new");
  }
  if (modelPhotosOnly) {
    const deadline=Date.now()+1800000;
    while(!await page.locator('input[data-testid="title--input"]').isVisible() && Date.now()<deadline){
      await serviceLoginUi(page);
      await page.waitForTimeout(300);
    }
  }
  await page.locator('input[data-testid="title--input"]').waitFor({ timeout: 300000 });
  await page.locator("#quickvint-phone-btn").waitFor({ timeout: 45000 });
  await page.locator("#quickvint-signin-btn").waitFor({ state: "hidden", timeout: 30000 });
  delete diagnostics.blocker;
  return page;
}

async function prepareTwoItemBatch(page) {
  await page.locator("#quickvint-phone-btn").click();
  await page.locator(".quickvint-upload-choice-multiple").click();
  const modal = page.locator("#quickvint-batch-modal");
  await modal.locator(".batch-computer-files-input").setInputFiles([imageOne, imageTwo]);
  await modal.locator(".batch-title").filter({ hasText: "Organize items" }).waitFor({ timeout: 60000 });
  for (let index = 0; index < 2; index += 1) {
    await modal.locator(".batch-photo-wrap:not([hidden]) .batch-photo").first().click();
    await modal.locator(".batch-mark-group").click();
    await page.waitForTimeout(220);
  }
  const start = modal.locator(".batch-start");
  await start.waitFor({ state: "visible", timeout: 30000 });
  const capacityDeadline = Date.now() + 30000;
  while (await start.isDisabled() && Date.now() < capacityDeadline) {
    await page.waitForTimeout(200);
  }
  if (await start.isDisabled()) {
    throw new Error(`Real batch start button remained disabled: ${(await modal.innerText()).replace(/\s+/g, " ").trim()}`);
  }
  return modal;
}

async function collectReadyWorkPages(sourcePage, expected) {
  await sourcePage.locator("#quickvint-batch-modal .batch-status").filter({
    hasText: `${expected} listings ready`,
  }).waitFor({ timeout: 240000 });
  const workPages = context.pages().filter((page) =>
    page !== sourcePage && new URL(page.url()).origin === origin && new URL(page.url()).pathname === "/items/new"
  );
  if (workPages.length < expected) {
    throw new Error(`Expected ${expected} real Vinted work tabs, found ${workPages.length}.`);
  }
  const results = [];
  for (const page of workPages.slice(-expected)) {
    await page.locator('input[data-testid="title--input"]').waitFor({ timeout: 30000 });
    results.push(await page.evaluate(() => ({
      titleLength: document.querySelector('input[data-testid="title--input"]')?.value?.trim().length || 0,
      descriptionLength: document.querySelector('textarea[data-testid="description--input"]')?.value?.trim().length || 0,
      uploadedPhotoCount: document.querySelectorAll(
        '[data-testid="media-upload-grid"] img, [data-testid="media-select-grid"] img',
      ).length,
      saveButtons: [...document.querySelectorAll("button")].filter((button) =>
        /save|publish|upload|plaatsen|opslaan/i.test(button.textContent || "")
      ).length,
    })));
  }
  if (results.some((item) => !item.titleLength || !item.descriptionLength || !item.uploadedPhotoCount)) {
    throw new Error(`A real work tab was incomplete: ${JSON.stringify(results)}`);
  }
  return results;
}

async function closeOtherVintedCreatePages(keep) {
  for (const page of context.pages()) {
    if (page === keep) continue;
    try {
      const url = new URL(page.url());
      if (url.origin === origin && url.pathname === "/items/new") await page.close();
    } catch {}
  }
}

try {
  await closeOtherVintedCreatePages(null);
  if (uploadOnly && process.env.AUTOLISTER_PHOTO_ACTIONS === "1") {

    const actions = diagnostics.photoActions = [];
    // Only the unreleased analytics event is acknowledged locally. Ordinary
    // events in the same envelope still go to the deployed endpoint.
    await context.route("https://autolister.app/api/events/track", async route => {
      const body = route.request().postDataJSON();
      const tracked = body.events?.filter(e => e.event === "listing_photo_action") || [];
      if (!tracked.length) return route.continue();
      for (const {context: c} of tracked) {
        actions.push({ target:c.target, phase:c.phase, count:c.photoCount, batch:!!c.batchId, item:c.itemIndex });
      }
      const rest = body.events.filter(e => !tracked.includes(e));
      const result = rest.length ? await route.fetch({ postData: { ...body, events: rest } }) : null;
      const response = result ? await result.json() : {};
      await route.fulfill({ json: { ...response, acknowledgedIds: [
        ...(response.acknowledgedIds || []), ...tracked.map(e => e.id),
      ] } });
    });
    const source = await openRealCreatePage();
    const batch = process.env.AUTOLISTER_PHOTO_ACTIONS_BATCH === "1";
    let page = source;
    if (batch) {
      await source.locator("#quickvint-phone-btn").click();
      await source.locator(".quickvint-upload-choice-multiple").click();
      const modal = source.locator("#quickvint-batch-modal");
      await modal.locator(".batch-computer-files-input").setInputFiles([imageOne, imageTwo]);
      await modal.locator(".batch-photo").nth(1).waitFor({timeout:30000});
      await modal.locator(".batch-photo").first().click();
      await modal.locator(".batch-photo").nth(1).click();
      await modal.locator(".batch-mark-group").click();
      const next = context.waitForEvent("page", {timeout:30000});
      await modal.locator(".batch-start").click();
      page = await next;
      await page.waitForURL(createUrl+"*",{timeout:30000});
    }
    const grid = page.locator('[data-testid="media-upload-grid"],[data-testid="media-select-grid"]').first();
    const input = page.locator('input[data-testid="add-photos-input"]').first();
    const photos = grid.locator('[data-testid^="image-wrapper-"] img');
    const edit = grid.getByTestId("media-select-grid-edit-button-0");
    const editor = page.getByTestId("photo-edit-modal");
    const cta = editor.getByTestId("photo-edit-modal-cta");
    const ready = async count => {
      await page.waitForFunction(count => {
        const imgs = [...document.querySelectorAll('[data-testid^="image-wrapper-"] img')];
        return imgs.length === count && imgs.every(img => img.complete && img.naturalWidth && img.src.startsWith("https:"));
      }, count, {timeout:30000});
    };
    const openEditor = async () => {
      await photos.first().hover();
      await edit.click();
      await editor.getByTestId("photo-edit-modal-image").waitFor();
    };
    if (!batch) await input.setInputFiles([imageOne, imageTwo]);
    await ready(2);
    await openEditor();
    await editor.getByTestId("photo-edit-modal-cancel").click();
    if (batch) {
      await source.locator(".batch-dismiss").waitFor({timeout:105000});
      await page.bringToFront();
    }
    await openEditor();
    const before = await photos.first().getAttribute("src");
    await editor.getByTestId("photo-edit-modal-rotate-tab").click();
    await page.waitForTimeout(600);
    await cta.click();
    await page.waitForTimeout(700);
    await cta.click();
    await editor.waitFor({state:"hidden",timeout:10000});
    await page.waitForTimeout(2200);
    await ready(2);
    if (before === await photos.first().getAttribute("src")) throw new Error("Rotate did not change the first photo");
    await openEditor();
    await editor.getByTestId("photo-edit-modal-crop-tab").click();
    const handle = editor.locator(".ReactCrop__drag-handle.ord-se");
    await handle.waitFor({timeout:4000});
    const box = await handle.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    await page.mouse.move(box.x-40,box.y-50,{steps:10});
    await page.mouse.up();
    const preCrop = await photos.first().getAttribute("src");
    await cta.click();
    await page.waitForTimeout(700);
    if (await editor.isVisible()) await cta.click();
    await editor.waitFor({state:"hidden",timeout:10000});
    await page.waitForTimeout(2300);
    await ready(2);
    if (preCrop === await photos.first().getAttribute("src")) throw new Error("Crop did not change the first photo");
    const preOrder = await photos.first().getAttribute("src");
    const warning = page.getByTestId("main-photo-unclear-dialog--overlay");
    const dismissWarning = async () => {
      if (!await warning.isVisible()) return;
      diagnostics.nativePhotoWarning = true;
      await page.keyboard.press("Escape");
      await warning.waitFor({state:"hidden",timeout:3500});
    };
    await dismissWarning();
    const sortable = grid.locator('[aria-roledescription="sortable"]').nth(1);
    await sortable.scrollIntoViewIfNeeded();
    if (preOrder === await photos.first().getAttribute("src")) {
      const first = await sortable.boundingBox(), second = await grid.locator('[aria-roledescription="sortable"]').first().boundingBox();
      const x=first.x+first.width/2, y=first.y+first.height/2;
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.waitForTimeout(200);
      for (const fraction of [.15,.5,1]) {
        await page.mouse.move(x+(second.x-first.x)*fraction, y+(second.y-first.y)*fraction, { steps: 6 });
        await page.waitForTimeout(140);
      }
      await page.waitForTimeout(250);
      await page.mouse.up();
      await page.waitForTimeout(700);
    }
    await dismissWarning();
    if (preOrder !== await photos.nth(1).getAttribute("src")) throw new Error("Photo order unchanged");
    await photos.first().hover();
    await grid.getByTestId("media-select-grid-delete-button-0").click();
    await ready(1);
    await page.waitForTimeout(500);
    await dismissWarning();
    await input.setInputFiles([imageOne]);
    await ready(2);
    await page.waitForTimeout(1200);
    await (await getCurrentWorker()).evaluate(() => AutoListerBackgroundTelemetry.flush());
    const expected = [
      ...batch ? [] : ["file_selected"], "editor_open_clicked", "cancel_clicked",
      "editor_open_clicked", "rotate_clicked", "rotate_apply_clicked", "done_clicked",
      "photo_source_changed_after_edit", "editor_open_clicked", "crop_opened", "crop_apply_clicked",
      "done_clicked", "photo_source_changed_after_edit", "reordered", "remove_clicked", "removed", "file_selected_after_removal",
    ];
    const observed = actions.map(e => e.target).filter(t => t !== "host_main_photo_warning");
    console.log("PHOTO ACTIONS", observed.join(","));
    if (JSON.stringify(observed) !== JSON.stringify(expected) ||
        actions.some(e => e.batch !== batch || (batch && e.item !== 1)) ||
        (diagnostics.nativePhotoWarning && !actions.some(e => e.target === "host_main_photo_warning")))
      throw new Error("Unexpected native photo action sequence or batch attribution");
  } else if (uploadOnly) {
    const page = await openRealCreatePage();
    // Test only. Check whether Vinted preserves the injected File objects through multipart upload.
    function observeTestFiles(uploadProof) {
      const input = document.querySelector('input[data-testid="add-photos-input"]');
      let originals = [];
      let proof;
      const targets = new WeakMap();
      window.addEventListener("change", e => {
        if (e.target !== input) return;
        proof?.invalidate();
        originals = [...input.files];
        proof = originals.length ? uploadProof(originals, location.origin) : null;
      }, true);
      window.testAccepted = () => proof?.accepted() === true;
      window.testFileMatches = [];
      const open = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function(method, url) {
        targets.set(this, { method, url });
        return open.apply(this, arguments);
      };
      const send = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.send = function(body) {
        const target = targets.get(this);
        if (proof && target && body instanceof FormData) {
          const files = [...body.values()].filter(f => f instanceof File);
          const finish = proof.begin(target.method, target.url, files);
          if (finish) {
            window.testFileMatches.push(originals.indexOf(files[0]));
            this.addEventListener("loadend", () => {
              let data;
              try { data = this.responseType === "json" ? this.response : JSON.parse(this.responseText); }
              catch { data = null; }
              finish(this.status, data);
            }, { once:true });
          }
        }
        return send.apply(this, arguments);
      };
    }
    await page.evaluate(`(${observeTestFiles.toString()})(${uploadProof.toString()})`);
    await page.locator('input[data-testid="add-photos-input"]').first().setInputFiles([imageOne, imageTwo]);
    await page.waitForTimeout(10000);
    diagnostics.nativeState = await page.evaluate(() => ({
      fileMatches:window.testFileMatches,
      acceptedByServer:window.testAccepted(),
      images: [...document.querySelectorAll('[data-testid^="image-wrapper-"] img')].map(i => ({
        scheme: new URL(i.currentSrc || i.src).protocol, loaded: i.complete && i.naturalWidth > 0
      })),
      resources: performance.getEntriesByType("resource").filter(e => {
        const u = new URL(e.name);
        return ["fetch","xmlhttprequest"].includes(e.initiatorType) &&
          /photo|upload|media|image/.test(u.pathname) && u.hostname.endsWith(".vinted.nl");
      }).map(e => ({host:new URL(e.name).hostname,kind:e.initiatorType,path:new URL(e.name).pathname.replace(/\b[\da-f-]{8,}\b/gi,"[id]"),status:e.responseStatus}))
    }));
    await Promise.all(observations);
    diagnostics.distinctIds = returnedIds.size;
    diagnostics.references = references.map(({route,fields}) => ({
      route, matched:new Set(fields.filter(id => returnedIds.has(id))).size,
      matchedUrls:new Set(fields.filter(url => returnedUrls.has(url))).size
    }));
    if (diagnostics.nativeState.images.length !== 2 || diagnostics.uploadChecks.length !== 2 ||
        returnedIds.size !== 2 || diagnostics.uploadChecks.some(r => r.status !== 200 || !r.successCode || !r.settled?.matchedUrl))
      throw new Error("Missing native photo evidence");
    if (!diagnostics.nativeState.acceptedByServer) throw new Error("Unverified file receipts");
  } else if (modelPhotosOnly) {
    const { checkLiveModelPhotos } = await import('./live-model-photo-check.mjs');
    diagnostics.modelPhotos = await checkLiveModelPhotos({ context, openRealCreatePage, extensionId, outputFile });
  } else {
  if (!recoveryOnly) {
    const normalSource = await openRealCreatePage();
    const normalModal = await prepareTwoItemBatch(normalSource);
    await normalModal.locator(".batch-start").click();
    diagnostics.normal.workTabs = await collectReadyWorkPages(normalSource, 2);
    diagnostics.normal.readyText = await normalModal.locator(".batch-subtitle").innerText();
    diagnostics.normal.checkpointCleared = !(await (await getCurrentWorker()).evaluate(async () =>
      Boolean((await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery)
    ));
    await closeOtherVintedCreatePages(normalSource);
    await normalSource.close();
  }

  const recoverySource = await openRealCreatePage();
  await getCurrentWorker();
  const recoveryModal = await prepareTwoItemBatch(recoverySource);
  await recoveryModal.locator(".batch-start").click();
  const checkpointStarted = Date.now();
  await (async () => {
    while (Date.now() - checkpointStarted < 180000) {
      const completed = await (await getCurrentWorker()).evaluate(async () =>
        Number((await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery?.completedCount || 0)
      ).catch(() => 0);
      if (completed >= 1) return;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error("The first real recovery-batch item did not checkpoint.");
  })();
  const recoveryWorkPage = context.pages().filter((page) => {
    if (page === recoverySource) return false;
    try {
      const url = new URL(page.url());
      return url.origin === origin && url.pathname === "/items/new";
    } catch {
      return false;
    }
  }).at(-1);
  if (!recoveryWorkPage) throw new Error("The first recovery work tab was not found.");
  const reloadWorker = await getCurrentWorker();
  diagnostics.recovery.beforeReload = await reloadWorker.evaluate(async () => {
    const recovery = (await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery;
    return recovery ? {
      batchId: recovery.batchId,
      completedCount: recovery.completedCount,
      total: recovery.groups?.length,
      status: recovery.status,
      sourceTabId: recovery.sourceTabId,
      currentWorkTabId: recovery.currentWorkTabId,
      lastCompletedWorkTabId: recovery.lastCompletedWorkTabId,
    } : null;
  });
  diagnostics.recovery.workerStoppedAt = new Date().toISOString();
  await stopExtensionWorker(recoverySource);
  const recoveryStart = Date.now();
  await recoverySource.reload({ waitUntil: "domcontentloaded", timeout: 60000 });
  await dismissDomainModal(recoverySource);
  const restartedWorker = await getCurrentWorker();
  diagnostics.recovery.afterReload = await restartedWorker.evaluate(async () => {
    const recovery = (await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery;
    return recovery ? {
      batchId: recovery.batchId,
      completedCount: recovery.completedCount,
      total: recovery.groups?.length,
      status: recovery.status,
      sourceTabId: recovery.sourceTabId,
      currentWorkTabId: recovery.currentWorkTabId,
      lastCompletedWorkTabId: recovery.lastCompletedWorkTabId,
    } : null;
  });
  await recoverySource.locator("#quickvint-batch-modal .batch-title").filter({
    hasText: "Batch paused",
  }).waitFor({ timeout: 20000 }).catch(async (error) => {
    diagnostics.recovery.pageAfterReload = await recoverySource.evaluate(() => ({
      url: location.href,
      batchModal: Boolean(document.querySelector("#quickvint-batch-modal")),
      phoneButton: Boolean(document.querySelector("#quickvint-phone-btn")),
      signInVisible: Boolean(document.querySelector("#quickvint-signin-btn")?.offsetParent),
    }));
    throw error;
  });
  diagnostics.recovery.promptDelayMs = Date.now() - recoveryStart;
  diagnostics.recovery.pausedReadyText = await recoverySource
    .locator("#quickvint-batch-modal .batch-subtitle")
    .innerText();
  const workPages = context.pages().filter((page) => page !== recoverySource && page.url().startsWith(origin));
  diagnostics.recovery.workPageUrls = workPages.map((page) => page.url());
  let nudgePage = null;
  for (const page of workPages) {
    if (await page.locator("#quickvint-batch-recovery-nudge").isVisible().catch(() => false)) {
      nudgePage = page;
      break;
    }
  }
  diagnostics.recovery.automaticNudge = Boolean(nudgePage);
  diagnostics.recovery.routing = await (await getCurrentWorker()).evaluate(async () => {
    const recovery = (await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery;
    const tabs = await chrome.tabs.query({});
    const targetTab = tabs.find((tab) => tab.id === recovery?.lastCompletedWorkTabId) || null;
    return {
      recovery: recovery ? {
        status: recovery.status,
        sourceTabId: recovery.sourceTabId,
        currentWorkTabId: recovery.currentWorkTabId,
        lastCompletedWorkTabId: recovery.lastCompletedWorkTabId,
      } : null,
      targetTab: targetTab ? { id: targetTab.id, url: targetTab.url, status: targetTab.status } : null,
    };
  });
  if (!nudgePage) throw new Error("Recovery nudge did not reach any generated work tab.");
  await nudgePage.bringToFront();
  const recoveryNudge = nudgePage.locator("#quickvint-batch-recovery-nudge");
  await recoveryNudge.getByRole("button", { name: "Return to batch" }).click();
  await recoverySource.waitForFunction(() => document.hasFocus(), null, { timeout: 10000 });
  diagnostics.recovery.returnedToController = true;
  await recoverySource.getByRole("button", { name: /Resume \d+ remaining/ }).click();
  diagnostics.recovery.workTabs = await collectReadyWorkPages(recoverySource, 2);
  diagnostics.recovery.readyText = await recoverySource
    .locator("#quickvint-batch-modal .batch-subtitle")
    .innerText();

  }
  diagnostics.finishedAt = new Date().toISOString();
  diagnostics.ok = true;
} catch (error) {
  diagnostics.finishedAt = new Date().toISOString();
  diagnostics.ok = false;
  diagnostics.error = error?.message || String(error);
  throw error;
} finally {
  await Promise.all(observations);
  writeFileSync(outputFile, JSON.stringify(diagnostics, null, 2));
  const photoOptionsPath = join(dirname(outputFile), 'live-photo-options.json');
  const closeAfterPhotoCheck = modelPhotosOnly && existsSync(photoOptionsPath) && JSON.parse(readFileSync(photoOptionsPath, 'utf8')).closeAfterCheck === true;
  if (modelPhotosOnly && !closeAfterPhotoCheck) {
    console.log('Photo check finished. Keeping the test window open for inspection.');
    while (context.pages().length) {
      const repeat=join(dirname(outputFile),'live-recheck.json');
      if(existsSync(repeat)){
        unlinkSync(repeat);
        try{
          const {checkLiveModelPhotos}=await import(`./live-model-photo-check.mjs?run=${Date.now()}`);
          diagnostics.modelPhotos=await checkLiveModelPhotos({context,openRealCreatePage,extensionId,outputFile});diagnostics.ok=true;delete diagnostics.error;
        }catch(error){diagnostics.ok=false;diagnostics.error=error.message;}
        diagnostics.finishedAt=new Date().toISOString();
        writeFileSync(outputFile,JSON.stringify(diagnostics,null,2));
        console.log('Repeated photo check:',diagnostics.ok?'passed':diagnostics.error);
      }
      await serviceLoginUi(context.pages().find(p=>p.url().includes('/items/new')) || context.pages()[0]).catch(error=>console.log('Inspection:',error.message.split('\n')[0]));
      await new Promise(resolve=>setTimeout(resolve,500));
    }
  } else await context.close();
}

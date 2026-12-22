const { test, expect } = require("@playwright/test");
const { mkdirSync, readFileSync } = require("node:fs");
const path = require("node:path");
const { openBatchJourney, sendFromExtensionContent } = require("./batch-journey");

const photos = ["quickvint-upload-single.jpg", "quickvint-upload-multiple.jpg", "user-model-female.webp"]
  .map((file, index) => ({
    name: "photo-" + index + path.extname(file),
    mimeType: file.endsWith(".webp") ? "image/webp" : "image/jpeg",
    buffer: readFileSync(path.resolve(__dirname, "../../images", file)),
  }));
const groups = [["photo-0.jpg", "photo-1.jpg"], ["photo-2.jpg"]];

for (const scenario of [
  { title:"two accepted native receipts advance only item one", accepted:true },
  { title:"a silent HTTP 429 preserves both groups without using the free draft", status:429,
    warning:"Vinted is limiting uploads. Wait a few minutes before resuming." },
  { title:"a missing second receipt preserves both groups without using the free draft", omitPhoto:1,
    warning:"Vinted hasn't confirmed all photos. Your groups are saved." },
]) test("guest batch with rewrapped previews: " + scenario.title, async () => {
  const flow = await openBatchJourney({
    nativeXhr:true, explicitFilename:true, wrappedPreview:true, keepLocalPreview:true,
    hostPhotoHttpStatus:scenario.status || 200, omitPhoto:scenario.omitPhoto,
  });
  try {
    const { context, controller:page, worker, hostPhotoRequests } = flow;
    await worker.evaluate(() => chrome.storage.local.remove("supabaseSession"));
    await page.setViewportSize({width:1366,height:768});
    await context.route("https://autolister.app/api/phone-upload**", route => {
      const query = new URL(route.request().url()).searchParams;
      if (query.get("action") === "guest-open") return route.fulfill({
        status:201, json:{v:2, status:"open", sessionId:query.get("sessionId")},
      });
      if (!query.has("action")) return route.fulfill({json:{v:2,status:"open",count:0,files:[]}});
      return route.fallback();
    });
    const drafts = [];
    await context.route("https://autolister.app/api/first-draft", route => {
      const request = route.request();
      drafts.push({
        authorized:!!request.headers().authorization,
        photos:request.postDataJSON().photos?.length,
        uploads:hostPhotoRequests.map(upload => upload.status),
      });
      return route.fulfill({json:{
        title:"Cream jumper", description:"Ribbed knit jumper.",
        receipt:"123e4567-e89b-42d3-a456-426614174056",
      }});
    });

    await page.locator("#quickvint-batch-btn").click();
    const modal = page.locator("#quickvint-batch-modal");
    await expect(modal.locator(".batch-subtitle")).toContainText("First item free");
    await modal.locator(".batch-computer-files-input").setInputFiles(photos);
    const tiles = modal.locator(".batch-gallery .batch-photo");
    await expect(tiles).toHaveCount(3);
    await tiles.nth(0).click();
    await tiles.nth(1).click();
    await modal.locator(".batch-mark-group").click();
    await modal.locator(".batch-gallery .batch-photo:not(.marked)").click();
    await modal.locator(".batch-mark-group").click();
    await modal.locator(".batch-start").click();

    const expectedUploads = scenario.omitPhoto === 1 ? 1 : 2;
    await expect.poll(() => hostPhotoRequests.length).toBe(expectedUploads);
    expect(hostPhotoRequests.every(upload => upload.bytes > 0 && upload.status === (scenario.status || 200))).toBe(true);
    const previews = page.locator('.photo-box img[src^="blob:"]');
    await expect(previews).toHaveCount(2);
    const title = page.getByTestId("title--input");
    if (scenario.accepted) {
      await expect(page.locator("#quickvint-toast.paywall")).toContainText("Continue with 1 more item");
      await expect(title).toHaveValue("Cream jumper");
      expect(drafts).toEqual([{authorized:false, photos:2, uploads:[200,200]}]);
    } else {
      const notice = page.locator(".batch-capacity-note[role=alert]");
      await expect(notice).toContainText(scenario.warning, {timeout:18000});
      await expect(notice).toBeVisible();
      expect(drafts).toEqual([]);
      await expect(modal.locator(".batch-start")).toBeEnabled();
      await expect(title).toHaveValue("");
      await expect(page.getByTestId("description--input")).toHaveValue("");
      const evidence = process.env.LISTING_TOUR_EVIDENCE;
      if (evidence) {
        mkdirSync(evidence, {recursive:true});
        await page.evaluate(() => document.fonts.ready);
        const name = scenario.status ? "receipt-limit.png" : "receipt-missing.png";
        await page.screenshot({path:path.join(evidence,name),animations:"disabled"});
      }
    }

    const saved = await sendFromExtensionContent(context, page, {type:"BATCH_PREVIEW_LOAD",ownerId:null});
    expect(saved.ok).toBe(true);
    expect(saved.firstCompleted).toBe(!!scenario.accepted);
    expect(saved.groups.map(group => group.map(photo => photo.name))).toEqual(scenario.accepted ? groups.slice(1) : groups);
    expect(saved.groups.flat().every(photo => photo.dataUrl.startsWith("data:image/jpeg;base64,"))).toBe(true);
    expect(flow.requests.length).toBe(0);
  } finally { await flow.close(); }
});

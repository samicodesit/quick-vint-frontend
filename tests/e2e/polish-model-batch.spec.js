const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");

// Local counterpart of ops/evidence/20261216-batch-comparison.json.
// The original batch had 19 uploads and two model outputs per item. New
// batches default to a front and let the seller opt into a back on each item.
const listing = "https://www.vinted.pl/items/new";
const sizes = [4, 4, 4, 4, 3];
const items = [
  ["Sweter z wełny w kolorze kremowym", "Miękki sweter z długimi rękawami i okrągłym dekoltem."],
  ["Czarna sukienka z krótkim rękawem", "Sukienka o prostym kroju, zapinana z tyłu na zamek."],
  ["Niebieskie dżinsy z wysokim stanem", "Klasyczne spodnie z prostymi nogawkami i pięcioma kieszeniami."],
  ["Zielona kurtka przeciwdeszczowa", "Lekka kurtka z kapturem i dwiema bocznymi kieszeniami."],
  ["Biała koszula z haftowanym kołnierzem", "Koszula z długim rękawem i ozdobnymi guzikami."],
].map(([title, description], i) => ({
  title, description, jobId: `123e4567-e89b-42d3-a456-42661417400${i}`,
}));

async function gallery(page) {
  const photos = page.locator(".photo-box img");
  await expect.poll(() => photos.evaluateAll(images => images.every(img =>
    img.src.startsWith("blob:") && img.complete && img.naturalWidth > 0))).toBe(true);
  return photos.evaluateAll(images => images.map(img => img.src));
}

async function groupAndStart(controller, includeBack) {
  await controller.locator("#quickvint-batch-btn").click();
  const modal = controller.locator("#quickvint-batch-modal");
  await expect(modal.locator(".batch-photo")).toHaveCount(19);
  for (const count of sizes) {
    const remaining = modal.locator(".batch-gallery .batch-photo:not(.marked)");
    for (let i = 0; i < count; i++) await remaining.nth(i).click();
    await modal.locator(".batch-mark-group").click();
  }
  const back = modal.locator("#al-batch-back");
  const cost = modal.locator(".batch-credit-total");
  await expect(back).toBeVisible();
  await expect(back).not.toBeChecked();
  await expect(cost).toHaveText("5 kredytów");
  if (includeBack) {
    await back.check();
    await expect(cost).toHaveText("Do 10 kredytów");
    await back.uncheck();
    await expect(cost).toHaveText("5 kredytów");
    await back.check();
    await expect(cost).toHaveText("Do 10 kredytów");
  }
  await modal.locator(".batch-start").click();
  return modal;
}

for (const [label, includeBack, legacy] of [
  ["one model front per item", false, false],
  ["Back selected for each item", true, false],
  ["queued model pairs", false, true],
]) {
  test(`Polish batch of five with retained native previews and ${label}`, async () => {
    test.setTimeout(120000);
    const slots = includeBack || legacy ? ["primary", "secondary"] : ["primary"];
    const actions = [];
    const receipts = [];
    // Simulate the remaining allowance from distinct generation requests.
    // Polling and retrying an existing model job cannot reserve more credits.
    const reservations = new Map();
    const available = () => 10 - [...reservations.values()].reduce((sum, cost) => sum + cost, 0);
    const f = await openBatchJourney({
      photos: 19, nativeXhr: true, hostPhotoHttpStatus: 200,
      explicitFilename: true, keepLocalPreview: true,
      beforeNavigate: async ({ context, worker }) => {
        await worker.evaluate(() => chrome.storage.local.set({
          selectedLanguage: "pl", selectedTitleLanguage: "pl", selectedDescriptionLanguage: "pl",
          quickvintLanguagePreferenceTouched: true, "modelToolbarSeen:test-user": true,
        }));
        // The journey browser resolves www.vinted.* to its own HTTPS fixture.
        await context.route(listing + "**", route => route.continue());
        await context.route("https://www.vinted.pl/api/v2/photos**", route => route.continue());
        context.on("response", response => {
          if (response.url().startsWith("https://www.vinted.pl/api/v2/photos?"))
            receipts.push([response.request().resourceType(), response.status(),
              Number(new URL(response.url()).searchParams.get("qaIndex"))]);
        });
        await context.route("https://autolister.app/api/user/batch-capacity", route => route.fulfill({json: {
          allowed: available() > 0, available: available(), tier: "pro", requiresPaidBatch: false,
        }}));
        await context.route("https://autolister.app/api/user/model", route => route.fulfill({ json: {
          enabled: true, listingPhotosAvailable: true, model: { state: "ready", gender: "female" },
        } }));
        await context.route("https://storage.test/model/**", route => route.fulfill({
          path: require.resolve("../../images/quickvint-upload-" +
            (route.request().url().endsWith("primary.jpg") ? "single" : "multiple") + ".jpg"),
          contentType: "image/jpeg",
        }));
        await context.route("https://autolister.app/api/listing-model-photos**", route => {
          const request = route.request();
          const body = request.method() === "POST" ? request.postDataJSON() : null;
          const jobId = body ? body.id : new URL(request.url()).searchParams.get("id");
          if (body) actions.push([jobId, body.action]);
          // Reproduce the two recoverable primary failures from the older
          // pair run. Recovery must reuse these jobs without seller retries.
          const photos = slots.map(slot => ({ slot, url: `https://storage.test/model/${jobId}/${slot}.jpg` }));
          if (legacy && [items[2].jobId, items[4].jobId].includes(jobId) &&
              !actions.some(([id, action]) => id === jobId && action === "retry"))
            return route.fulfill({ json: { jobId, status: "failed", canRetry: true,
              autoRecoverable: true, eligible: true, photos: [photos[1]] } });
          return route.fulfill({ json: { jobId, status: "ready", eligible: true, photos,
            ...(legacy ? {} : { expectedPhotos: slots.length }) } });
        });
      },
      generate: ({ route, request, requests }) => {
        reservations.set(request.id, request.body.includeBackPhoto ? 2 : 1);
        const { title, description, jobId } = items[requests.length - 1];
        return route.fulfill({ json: { title, description, modelPhotos: { jobId, status: "queued" } } });
      },
    });
    try {
      await f.controller.goto(listing, { waitUntil: "domcontentloaded" });
      await expect(f.controller.locator("#quickvint-model-toggle")).toHaveAttribute("aria-checked","true");
      const modal = await groupAndStart(f.controller, includeBack);
      await expect(modal.locator(".batch-dismiss")).toBeVisible({timeout: 75000});
      await expect(modal.locator(".batch-subtitle")).toHaveText("5/5 gotowe");
      await expect(modal.locator(".batch-progress-card.done")).toHaveCount(5);
      await expect.poll(() => f.cleanup.length).toBe(1);
      expect(f.commits.size).toBe(5);
      expect(available()).toBe(includeBack ? 0 : 5);
      expect(f.requests).toHaveLength(5);
      expect(f.hostPhotoRequests).toHaveLength(19);
      expect([...receipts].sort((a,b) => a[2] - b[2])).toEqual(
        Array.from({length:19}, (_,i) => ["xhr", 200, i]));
      const pages = f.context.pages().filter(p => p !== f.controller && p.url() === listing);
      expect(pages).toHaveLength(5);
      for (const [i, page] of pages.entries()) {
        const {title, description, jobId} = items[i];
        const body = f.requests[i].body;
        expect(body).toMatchObject({generationMode:"batch", titleLanguageCode:"pl", descriptionLanguageCode:"pl",
          modelPhotosEligible:true, includeBackPhoto:includeBack});
        expect(body.imageUrls).toHaveLength(sizes[i]);
        expect(new Set(JSON.parse(body.modelPhotoSourceKey)).size).toBe(sizes[i]);
        await page.bringToFront();
        await expect(page.locator('[data-testid="title--input"]')).toHaveValue(title);
        await expect(page.locator('[data-testid="description--input"]')).toHaveValue(description);
        await expect(page.locator(".mp-preview-panel img")).toHaveCount(slots.length);
        await expect(page.locator(".mp-retry:visible")).toHaveCount(0);
        const before = await gallery(page);
        expect(before).toHaveLength(sizes[i]);
        await page.locator(".mp-preview-actions button:visible").click();
        await expect(page.locator(".mp-preview-panel img")).toHaveCount(0);
        const after = await gallery(page);
        expect(after.slice(0, sizes[i])).toEqual(before);
        expect(after).toHaveLength(sizes[i] + slots.length);
        expect(new Set(after).size).toBe(after.length);
        const record = await page.evaluate(() => JSON.parse(sessionStorage.getItem("autolisterListingModelPhotosV1")));
        expect(record).toMatchObject({jobId, completed:true, status:"attached"});
        expect(Object.keys(record.slots)).toEqual(slots);
      }
      await expect.poll(() => actions.filter(([,a]) => a === "attached").length).toBe(5);
      expect(actions.filter(([,a]) => a === "attached").map(([id]) => id).sort()).toEqual(items.map(item => item.jobId));
      expect(actions.filter(([,a]) => a !== "attached")).toEqual(legacy
        ? [[items[2].jobId,"retry"],[items[4].jobId,"retry"]] : []);
      expect(f.hostPhotoRequests).toHaveLength(19 + 5 * slots.length);
      // The fixture uses 20 and 21 for front and back native upload receipts.
      expect(receipts.slice(19)).toEqual(items.flatMap(() => slots.map((_,i) => ["xhr", 200, 20 + i])));
      expect(f.hostPhotoRequests.every(r => r.status === 200 && r.bytes > 0)).toBe(true);
      expect(f.requests).toHaveLength(5);
      expect(f.cleanup).toHaveLength(1);
      expect(f.events.filter(e => e.event === "batch_paused")).toEqual([]);
      expect(f.unexpected).toEqual([]);
    } finally { await f.close(); }
  });
}

const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");
const workTabs = flow => flow.context.pages().filter(p => p !== flow.controller && p.url().includes("/items/new"));

test("a rejected first group costs nothing and resume skips the completed second group", async () => {
  const flow = await openBatchJourney({ photos: 4, groupSizes: [2, 2] });
  try {
    await flow.context.addInitScript(() => document.addEventListener("change", e => {
      if (e.target.files?.[0]?.name !== "photo-0.png" || localStorage.failedOnce) return;
      localStorage.failedOnce = "1";
      const error = document.createElement("div");
      error.setAttribute("aria-invalid", "true");
      error.textContent = "Fixture upload rejection";
      document.querySelector('[data-testid="media-upload-grid"]').append(error);
    }, true));
    await flow.start();
    const resume = flow.controller.locator("[data-batch-resume]");
    await expect(resume).toHaveText("Resume 1 remaining", { timeout: 15000 });
    expect(flow.requests.map(r => r.body.imageUrls)).toEqual([flow.files.slice(2).map(f => f.url)]);
    expect(flow.cleanup).toHaveLength(0);
    await expect(flow.controller.getByRole("button", { name: "Review listing 2" })).toBeVisible();
    await flow.restartWorker();
    await flow.controller.reload();
    await expect(flow.controller.getByRole("button", { name: "Review listing 2" })).toBeVisible();
    await resume.click();
    await expect.poll(() => flow.cleanup.length).toBe(1);
    expect(flow.requests.map(r => r.body.imageUrls)).toEqual([flow.files.slice(2),flow.files.slice(0,2)].map(group => group.map(f => f.url)));
    expect(flow.commits.size).toBe(2);
  } finally { await flow.close(); }
});

for (const action of ["close", "reload"]) test(`restore after ${action} reuses text, original photos and the same charge`, async () => {
  const flow = await openBatchJourney();
  try {
    await flow.start();
    await expect.poll(() => flow.cleanup.length).toBe(1);
    await workTabs(flow)[0][action]();
    const restore = flow.controller.getByRole("button", { name: "Restore listing 1" });
    await expect(restore).toBeVisible();
    await flow.restartWorker();
    await restore.click();
    await expect(flow.controller.getByRole("button", { name: "Review listing 1" })).toBeVisible({timeout:15000});
    const pages = workTabs(flow);
    expect(pages).toHaveLength(1);
    await expect(pages[0].locator('[data-testid="title--input"]')).toHaveValue("Item 1");
    await expect(pages[0].locator('[data-testid="description--input"]')).toHaveValue("Generated description");
    await expect(pages[0].locator(".photo-box img")).toHaveCount(2);
    expect(flow.requests).toHaveLength(1);
    expect(flow.cleanup).toHaveLength(1);
  } finally { await flow.close(); }
});

test("keyboard and range selection respect the native photo limit", async () => {
  const flow = await openBatchJourney({ photos: 21 });
  try {
    const page = flow.controller;
    const trigger = page.locator("#quickvint-batch-btn");
    // Keep the first session empty while exercising the source dialog, then
    // return the full photo set on the second session.
    const emptyPoll = route => route.request().method() === "GET"
      ? route.fulfill({ json: { v: 2, status: "open", files: [], count: 0 } })
      : route.fallback();
    await flow.context.route("https://autolister.app/api/phone-upload**", emptyPoll);
    await trigger.click();
    await expect(page.locator("#quickvint-batch-title")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator(".batch-choose-folder")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator(".batch-close")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await flow.context.unroute("https://autolister.app/api/phone-upload**", emptyPoll);
    await trigger.press("Enter");
    const buttons = page.locator(".batch-select-photo");
    await expect(buttons).toHaveCount(21);
    await buttons.first().press("Space");
    await expect(buttons.first()).toHaveAttribute("aria-pressed", "true");
    await page.locator(".batch-photo").last().click({ modifiers: ["Shift"] });
    await expect(page.locator(".batch-mark-group")).toBeDisabled();
    await expect(page.locator(".batch-select-photo[aria-pressed=true]")).toHaveCount(21);
    await buttons.last().press("Enter");
    await expect(page.locator(".batch-mark-group")).toBeEnabled();
    await expect(page.locator(".batch-capacity-note")).toContainText("18");
    expect(flow.requests).toHaveLength(0);
  } finally { await flow.close(); }
});

test("two available drafts preserve the third photo group across reload and top-up", async () => {
  let available = 2;
  const flow = await openBatchJourney({
    photos: 3, groupSizes: [1, 1, 1],
    beforeNavigate: async ({ context }) => context.route("https://autolister.app/api/user/batch-capacity",
      route => route.fulfill({ json: { allowed: available > 0, available } })),
  });
  try {
    flow.controller.once("dialog", dialog => dialog.accept());
    await flow.start();
    const resume = flow.controller.locator("[data-batch-resume]");
    await expect(resume).toHaveText("Resume 1 remaining", {timeout: 20000});
    const saved = await flow.worker.evaluate(async () => (await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery);
    expect(saved.readyItems).toEqual([1, 2]);
    expect(saved.groups.map(g => g[0].url)).toEqual(flow.files.map(f => f.url));
    expect(flow.cleanup).toHaveLength(0);
    available = 0;
    await flow.controller.reload();
    await resume.click();
    await expect(resume).toBeEnabled();
    expect(flow.commits.size).toBe(2);
    available = 1;
    await resume.click();
    await expect.poll(() => flow.cleanup.length).toBe(1);
    expect(flow.commits.size).toBe(3);
    expect(flow.requests.map(r => r.body.imageUrls[0])).toEqual(flow.files.map(f => f.url));
  } finally { await flow.close(); }
});

test("19 originals leave no space for an optional model pair", async () => {
  test.setTimeout(45000);
  const flow = await openBatchJourney({ photos: 19 });
  try {
    await flow.start();
    await expect.poll(() => flow.cleanup.length, { timeout: 25000 }).toBe(1);
    expect(flow.requests).toHaveLength(1);
    expect(flow.requests[0].body.imageUrls).toHaveLength(19);
    expect(flow.requests[0].body.modelPhotosEligible).toBe(false);
  } finally { await flow.close(); }
});

test("expired photos cannot be restored and cannot trigger a new generation", async () => {
  const flow = await openBatchJourney();
  try {
    await flow.start();
    await expect.poll(() => flow.cleanup.length).toBe(1);
    await workTabs(flow)[0].close();
    await flow.worker.evaluate(async () => {
      const now = Date.now;
      Date.now = () => now() + 7 * 3600000;
      try {
        const { quickvintBatchReviews } = await chrome.storage.local.get("quickvintBatchReviews");
        const row = Object.values(quickvintBatchReviews)[0];
        if (await draftCache.read([row.ownerId, "https://www.vinted.com", row.batchId, 1])) throw Error("Expired draft");
      } finally { Date.now = now; }
    });
    expect(flow.requests).toHaveLength(1);
  } finally { await flow.close(); }
});

test("single Generate respects a rejected native upload even with a visible local preview", async () => {
  const flow = await openBatchJourney({ nativeXhr: true, hostPhotoHttpStatus: 415, keepLocalPreview: true });
  try {
    const page = flow.controller;
    const generate = page.locator("#quickvint-gen-btn");
    await expect(generate).toBeVisible();
    await page.locator('[data-testid="add-photos-input"]').setInputFiles({
      name: "photo-0.png", mimeType: "image/png",
      buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=", "base64"),
    });
    await expect.poll(() => flow.hostPhotoRequests.length).toBe(1);
    await expect(page.locator(".photo-box img")).toHaveCount(1);
    await generate.click();
    await expect(page.getByText("Check the photos Vinted couldn’t upload.")).toBeVisible();
    expect(flow.requests).toHaveLength(0);
  } finally { await flow.close(); }
});

test("a native access denial stops the queue before the next item", async () => {
  const flow = await openBatchJourney({ nativeXhr: true, hostPhotoHttpStatus: 403, groupSizes: [1, 1] });
  try {
    await flow.start();
    await expect(flow.controller.locator("[data-batch-resume]")).toBeVisible({ timeout: 15000 });
    expect(flow.hostPhotoRequests).toHaveLength(1);
    expect(flow.requests).toHaveLength(0);
    expect(flow.cleanup).toHaveLength(0);
  } finally { await flow.close(); }
});

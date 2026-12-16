const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");

const xhr = { nativeXhr: true, hostPhotoHttpStatus: 200, keepLocalPreview: true };

test("four accepted files with unchanged previews expose model results and advance exactly once", async () => {
  const jobId = "11111111-2222-4333-8444-555555555555";
  const f = await openBatchJourney({
    ...xhr, photos: 5, groupSizes: [4, 1],
    beforeNavigate: async ({ context }) => {
      await context.route("https://autolister.app/api/listing-model-photos**", route =>
        route.fulfill({ json: { jobId, status: "failed", canRetry: true, eligible: true, photos: [] } }));
    },
    generate: ({ route, requests }) => route.fulfill({ json: {
      title: "Test", description: "Test description",
      ...(requests.length === 1 ? { modelPhotos: { jobId, status: "queued" } } : {}),
    } }),
  });
  try {
    await f.start();
    await expect.poll(() => f.cleanup.length, { timeout: 15000 }).toBe(1);
    const first = f.context.pages().find(p => p !== f.controller && p.url().includes("/items/new"));
    await expect(first.locator(".mp-retry")).toBeVisible();
    expect(await first.locator('.photo-box img[src^="blob:"]').count()).toBe(4);
    expect(f.hostPhotoRequests.length).toBe(5);
    expect(f.commits.size).toBe(2);
    expect(f.requests.length).toBe(2);
    expect(f.unexpected).toEqual([]);
  } finally { await f.close(); }
});

for (const [label, extras] of Object.entries({
  "missing request": { omitPhoto: 2 },
  "duplicate receipt": { repeatPhotoId: true },
  "application error": { photoCode: 1 },
  "silent HTTP rejection": { hostPhotoHttpStatus: 403 },
})) {
  test("retained previews do not authorize cleanup after " + label, async () => {
    const f = await openBatchJourney({ ...xhr, ...extras, photos: 4 });
    try {
      await f.start();
      await expect.poll(() => f.hostPhotoRequests.length).toBe(extras.omitPhoto === 2 ? 3 : 4);
      if (extras.photoCode || extras.hostPhotoHttpStatus === 403) {
        await expect(f.controller.locator(".batch-recovery-resume")).toBeVisible();
        expect(f.requests).toHaveLength(0);
      } else {
        await expect.poll(() => f.requests.length).toBe(1);
        const work = f.context.pages().find(p => p !== f.controller && p.url().includes("/items/new"));
        await expect(work.locator('[data-testid="title--input"]')).toHaveValue("Item 1");
        await work.waitForTimeout(1700);
      }
      expect(f.cleanup).toHaveLength(0);
      expect(await f.worker.evaluate(async () =>
        (await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery.completedCount)).toBe(0);
    } finally { await f.close(); }
  });
}

test("Add model photos accepts both native uploads when every preview stays local", async () => {
  const jobId = "11111111-2222-4333-8444-555555555555";
  const photos = ["primary", "secondary"].map(slot => ({ slot, url: "https://storage.test/" + slot + ".jpg" }));
  const f = await openBatchJourney({
    ...xhr, photos: 4,
    beforeNavigate: async ({ context }) => {
      await context.route("https://autolister.app/api/listing-model-photos**", route =>
        route.fulfill({ json: { jobId, status: "ready", eligible: true, photos } }));
      for (const { slot, url } of photos) {
        const name = slot === "primary" ? "single" : "multiple";
        await context.route(url, route => route.fulfill({
          path: require.resolve("../../images/quickvint-upload-" + name + ".jpg"), contentType: "image/jpeg",
        }));
      }
    },
    generate: ({ route }) => route.fulfill({ json: {
      title: "Test", description: "Test description", modelPhotos: { jobId, status: "queued" },
    } }),
  });
  try {
    await f.start();
    await expect(f.controller.locator(".batch-dismiss")).toBeVisible({ timeout: 15000 });
    const work = f.context.pages().find(p => p !== f.controller && p.url().includes("/items/new"));
    await work.bringToFront();
    await expect(work.locator(".mp-preview-panel img")).toHaveCount(2);
    await work.locator(".mp-preview-actions button:visible").click();
    await expect(work.locator('.photo-box img[src^="blob:"]')).toHaveCount(6, { timeout: 6000 });
    await expect(work.locator(".mp-preview-panel img")).toHaveCount(0);
    expect(f.hostPhotoRequests).toHaveLength(6);
    expect(f.commits.size).toBe(1);
    expect(f.unexpected).toEqual([]);
  } finally { await f.close(); }
});

test("start the next draft after snapshot, recover a failed photo once, drain both tabs before cleanup", async () => {
  test.setTimeout(45000);
  const jobId = "11111111-2222-4333-8444-555555555555";
  let saved = false, finish = false, polls = 0, retries = 0;
  const actions = [];
  const f = await openBatchJourney({
    ...xhr, photos: 5, groupSizes: [4, 1],
    beforeNavigate: async ({ context }) => {
      await context.route("https://autolister.app/api/listing-model-photos**", route => {
        const request = route.request();
        if (request.method() === "POST") {
          const { id, action } = request.postDataJSON();
          actions.push([id, action]);
          if (action === "retry") retries++;
        } else polls++;
        const failed = saved && !retries;
        return route.fulfill({ json: {
          jobId, status: finish ? "skipped" : failed ? "failed" : "generating",
          sourcesReady: saved, needsResume: false, autoRecoverable: failed, canRetry: failed,
          eligible: !finish, photos: [],
        } });
      });
    },
    generate: ({ route, requests }) => route.fulfill({ json: {
      title: "Test", description: "Test description",
      ...(requests.length === 1 ? { modelPhotos: { jobId, status: "queued" } } : {}),
    } }),
  });
  try {
    await f.start();
    await expect.poll(() => polls, { timeout: 12000 }).toBeGreaterThanOrEqual(2);
    expect(f.requests).toHaveLength(1);
    saved = true;
    await expect.poll(() => f.requests.length, { timeout: 12000 }).toBe(2);
    const first = f.context.pages().find(p => p !== f.controller && p.url().includes("/items/new"));
    await expect(first.locator(".mp-retry")).toHaveCount(0);
    const last = f.context.pages().filter(p => p !== f.controller && p.url().includes("/items/new")).at(-1);
    await expect(last.locator('[data-testid="title--input"]')).toHaveValue("Test");
    const stillPolling = polls;
    await expect.poll(() => polls).toBeGreaterThan(stillPolling);
    expect(f.cleanup).toHaveLength(0);
    await expect(f.controller.locator(".batch-dismiss")).toHaveCount(0);
    finish = true;
    await expect.poll(() => f.cleanup.length, { timeout: 12000 }).toBe(1);
    expect(actions).toEqual([[jobId, "retry"]]);
    expect(f.commits.size).toBe(2);
    expect(f.requests.length).toBe(2);
    expect(f.unexpected).toEqual([]);
  } finally { finish = true; await f.close(); }
});

test("a second failed quality check cannot loop or charge the batch again", async () => {
  const jobId = "11111111-2222-4333-8444-555555555555";
  const actions = [];
  const f = await openBatchJourney({
    ...xhr,
    beforeNavigate: async ({ context }) => {
      await context.route("https://autolister.app/api/listing-model-photos**", route => {
        const request = route.request();
        if (request.method() === "POST") actions.push(request.postDataJSON().action);
        return route.fulfill({ json: { jobId, status: "failed", canRetry: actions.length === 0,
          sourcesReady: true, autoRecoverable: actions.length === 0, eligible: true, photos: [] } });
      });
    },
    generate: ({ route }) => route.fulfill({ json: {
      title: "Test", description: "Test description", modelPhotos: { jobId, status: "queued" },
    } }),
  });
  try {
    await f.start();
    await expect.poll(() => f.cleanup.length, { timeout: 15000 }).toBe(1);
    expect(actions).toEqual(["retry"]);
    expect(f.commits.size).toBe(1);
    expect(f.requests).toHaveLength(1);
    expect(f.unexpected).toEqual([]);
  } finally { await f.close(); }
});

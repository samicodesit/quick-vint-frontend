const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");

const xhr = { nativeXhr: true, hostPhotoHttpStatus: 200, keepLocalPreview: true };

// A loaded image remains visible after its temporary handle is released.
// The upload response can arrive before or after this happens.
async function releaseLoadedPreviews({ context }) {
  await context.addInitScript(() => {
    document.addEventListener("load", ({ target }) => {
      if (target instanceof HTMLImageElement && target.closest(".photo-box") && target.src.startsWith("blob:")) {
        URL.revokeObjectURL(target.src);
      }
    }, true);
  });
}

test("three groups of 17 retain upload receipts when multipart recreates each File", async () => {
  test.setTimeout(80000);
  const f = await openBatchJourney({
    ...xhr, photos: 51, explicitFilename: true, groupSizes: [17,17,17],
    beforeNavigate: releaseLoadedPreviews,
  });
  try {
    await f.start();
    await expect.poll(() => f.cleanup.length, { timeout: 30000 }).toBe(1);
    expect(f.commits.size).toBe(3);
    expect(f.hostPhotoRequests).toHaveLength(51);
    expect(f.events.filter(e => e.event === "batch_paused")).toEqual([]);
    expect(f.unexpected).toEqual([]);
  } finally { await f.close(); }
});

test("serialized fetch requests and revoked cloned previews keep their item association", async () => {
  const f = await openBatchJourney({
    ...xhr, photos: 5, nativeXhr: false, explicitFilename: true, requestBody: true,
    wrappedPreview: true, beforeNavigate: releaseLoadedPreviews,
  });
  try {
    await f.start();
    await expect.poll(() => f.cleanup.length, { timeout: 15000 }).toBe(1);
    expect(f.commits.size).toBe(1);
    expect(f.hostPhotoRequests).toHaveLength(5);
    expect(f.unexpected).toEqual([]);
  } finally { await f.close(); }
});

for (const nativeXhr of [true, false]) {
  test(`accepted files survive released previews with ${nativeXhr ? "XHR" : "fetch"} and a full batch`, async () => {
    const f = await openBatchJourney({
      ...xhr, nativeXhr, photos: 15, groupSizes: [4, 4, 3, 4],
      beforeNavigate: releaseLoadedPreviews,
    });
    try {
      await f.start();
      await expect.poll(() => f.cleanup.length, { timeout: 20000 }).toBe(1);
      expect(f.commits.size).toBe(4);
      expect(f.hostPhotoRequests.length).toBe(15);
      expect(f.unexpected).toEqual([]);
      for (const page of f.context.pages().filter(p => p !== f.controller && p.url().includes("/items/new"))) {
        expect(await page.locator(".photo-box img").evaluateAll(images =>
          images.length > 0 && images.every(img => img.src.startsWith("blob:") && img.complete && img.naturalWidth))).toBe(true);
      }
    } finally { await f.close(); }
  });
}

test("reordering retained previews does not discard an original", async () => {
  const f = await openBatchJourney({
    ...xhr, photos: 4, beforeNavigate: releaseLoadedPreviews,
    generate: async ({ route, request, commits }) => {
      const work = f.context.pages().find(p => p !== f.controller && p.url().includes("/items/new"));
      await work.locator(".photo-box").first().evaluate(box => box.parentElement.append(box));
      await route.fulfill({ json: commits.get(request.id) });
    },
  });
  try {
    await f.start();
    await expect.poll(() => f.cleanup.length).toBe(1);
    expect(f.commits.size).toBe(1);
    expect(f.hostPhotoRequests.length).toBe(4);
  } finally { await f.close(); }
});

test("a photo-control click and three accepted files remain separate diagnostic facts", async () => {
  const f = await openBatchJourney({ ...xhr, photos: 4, omitPhoto: 2 });
  try {
    await f.start();
    await expect.poll(() => f.hostPhotoRequests.length).toBe(3);
    const work = f.context.pages().find(p => p !== f.controller && p.url().includes("/items/new"));
    await work.bringToFront();
    await work.locator(".photo-box").first().evaluate(box => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Fixture";
      button.style.cssText = "position:fixed;left:8px;top:80px;z-index:2147483647";
      button.onclick = () => {
        button.setAttribute("aria-invalid", "true");
      };
      box.append(button);
    });
    await work.getByRole("button", { name: "Fixture" }).click({timeout:4000});
    await expect(f.controller.locator(".batch-recovery-resume")).toBeVisible();
    await f.worker.evaluate(() => AutoListerBackgroundTelemetry.flush());
    await expect.poll(() => f.events.find(e => e.event === "batch_paused")?.context).toMatchObject({
      resultStatus: "host_receipts_incomplete", uploadedCount: 3, editSnapshotReason: "grid_button",
    });
    expect(f.cleanup.length).toBe(0);
  } finally { await f.close(); }
});

test("native editor actions on a batch item distinguish cancellation from applied photo changes", async () => {
  const f = await openBatchJourney({ photos: 2 });
  try {
    await f.start();
    await expect.poll(() => f.cleanup.length).toBe(1);
    const work = f.context.pages().find(p => p !== f.controller && p.url().includes("/items/new"));
    await work.bringToFront();
    await work.locator(".photo-box").first().evaluate(box => {
      const edit = document.createElement("button");
      edit.type = "button";
      edit.dataset.testid = "media-select-grid-edit-button-0";
      edit.textContent = "Edit photo";
      edit.style.cssText = "position:fixed;left:8px;top:80px;z-index:2147483647";
      box.append(edit);
      edit.onclick = () => {
        const modal = document.createElement("div");
        modal.dataset.testid = "photo-edit-modal";
        modal.style.cssText = "position:fixed;left:8px;top:150px;z-index:2147483647";
        let applying = false;
        for (const control of ["rotate-tab","crop-tab","cta","cancel"]) {
          const button = document.createElement("button");
          button.type = "button";
          button.dataset.testid = "photo-edit-modal-" + control;
          button.innerText = control;
          button.onclick = () => {
            if (control === "cancel") return modal.remove();
            if (control !== "cta") { applying = true; return; }
            if (applying) { applying = false; return; }
            box.querySelector("img").src = "https://images1.vinted.net/t/edit.png";
            modal.remove();
          };
          modal.append(button);
        }
        document.body.append(modal);
      };
    });
    const edit = work.getByTestId("media-select-grid-edit-button-0");
    const press = name => work.getByTestId("photo-edit-modal-" + name).click({ timeout: 3000 });
    await edit.evaluate(button => button.click());
    await press("cancel");
    await edit.click();
    await press("cancel");
    await edit.click();
    await press("crop-tab");
    await press("cta");
    await press("cta");
    await work.waitForTimeout(350);
    await work.evaluate(() => {
      const dialog = document.createElement("div");
      dialog.dataset.testid = "main-photo-unclear-dialog--overlay";
      document.body.append(dialog);
      dialog.append(document.createElement("div"));
    });
    const actions = () => f.events.filter(e => e.event === "listing_photo_action");
    await expect.poll(async () => {
      await f.worker.evaluate(() => AutoListerBackgroundTelemetry.flush());
      return actions().map(e => e.context.target);
    }).toEqual(["editor_open_clicked", "cancel_clicked", "editor_open_clicked",
      "crop_opened", "crop_apply_clicked", "done_clicked", "photo_source_changed_after_edit", "host_main_photo_warning"]);
    for (const e of actions()) {
      expect(e.context).toMatchObject({ itemIndex: 1, phase: "batch_review", batchId: expect.any(String) });
      expect(JSON.stringify(e)).not.toContain("edit.png");
    }
  } finally { await f.close(); }
});

test("a replacement preview cannot use a different file's receipt", async () => {
  const f = await openBatchJourney({
    ...xhr, photos: 4,
    generate: async ({ route, request, commits }) => {
      const work = f.context.pages().find(p => p !== f.controller && p.url().includes("/items/new"));
      await work.locator(".photo-box img").first().evaluate(async img => {
        const copy = await (await fetch(img.src)).blob();
        img.src = URL.createObjectURL(new File([copy], "replacement.png"));
        await img.decode();
      });
      await route.fulfill({ json: commits.get(request.id) });
    },
  });
  try {
    await f.start();
    await expect.poll(() => f.hostPhotoRequests.length).toBe(4);
    const tab = f.context.pages().find(p => p !== f.controller && p.url().includes("/items/new"));
    await expect(f.controller.locator(".batch-recovery-resume")).toBeVisible();
    await expect(tab.locator('[data-testid="title--input"]')).toHaveValue("");
    expect(f.commits.size).toBe(1);
    expect(f.cleanup.length).toBe(0);
    expect(await f.worker.evaluate(async () =>
      (await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery.completedCount)).toBe(0);
  } finally { await f.close(); }
});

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
  "rate limit": { hostPhotoHttpStatus: 429 },
  "silent HTTP rejection": { hostPhotoHttpStatus: 403 },
})) {
  test("retained previews do not authorize cleanup after " + label, async () => {
    const f = await openBatchJourney({ ...xhr, ...extras, photos: 4 });
    try {
      await f.start();
      await expect.poll(() => f.hostPhotoRequests.length).toBe(extras.omitPhoto === 2 || extras.photoCode || extras.hostPhotoHttpStatus ? 3 : 4);
      await expect(f.controller.locator(".batch-recovery-resume")).toBeVisible({ timeout: 18000 });
      expect(f.requests).toHaveLength(0);
      if (extras.hostPhotoHttpStatus === 429) await expect(f.controller.locator(".batch-status")).toContainText("limiting uploads");
      expect(f.cleanup).toHaveLength(0);
      expect(await f.worker.evaluate(async () =>
        (await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery.completedCount)).toBe(0);
    } finally { await f.close(); }
  });
}

for (const includeBack of [true, false]) test(includeBack
  ? "Add model photos accepts both native uploads when every preview stays local"
  : "Adding only the front model photo in a batch preserves the seller's typing and caret", async () => {
  const jobId = "11111111-2222-4333-8444-555555555555";
  const slots = includeBack ? ["primary", "secondary"] : ["primary"];
  const photos = slots.map(slot => ({ slot, url: "https://storage.test/" + slot + ".jpg" }));
  const f = await openBatchJourney({
    ...xhr, photos: 4,
    beforeNavigate: async ({ context }) => {
      await releaseLoadedPreviews({ context });
      await context.route("https://autolister.app/api/listing-model-photos**", route =>
        route.fulfill({ json: { jobId, status: "ready", eligible: true, expectedPhotos: photos.length, photos } }));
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
    await expect(work.locator(".mp-preview-panel img")).toHaveCount(photos.length);
    const sources = () => work.locator(".photo-box img").evaluateAll(images => images.map(img => img.src));
    const originals = await sources();
    expect(originals).toHaveLength(4);
    await work.evaluate(editTitle => {
      const grid = document.querySelector('[data-testid="media-upload-grid"]');
      const originals = grid.querySelectorAll(".photo-box");
      window.photoInteractions = [];
      for (const type of ["dragstart", "pointerdown", "focusin", "keydown"])
        grid.addEventListener(type, event => {
          if (event.target.closest(".photo-box")) window.photoInteractions.push(type);
        }, true);
      // Exercise Vinted's sortable targets and a seller edit while native
      // confirmation is pending, before another model upload can start.
      grid.addEventListener("change", () => {
        const added = Array.from(grid.querySelectorAll(".photo-box")).at(-1);
        added.setAttribute("aria-roledescription", "sortable");
        added.tabIndex = 0;
        originals[0].before(originals[3]);
        if (editTitle) {
          const title = document.querySelector('[data-testid="title--input"]');
          title.focus();
          title.value = "Seller title";
          title.setSelectionRange(2, 6);
        }
      }, { once: true });
    }, !includeBack);
    await work.locator(".mp-preview-actions button:visible").click();
    await expect(work.locator('.photo-box img[src^="blob:"]')).toHaveCount(4 + photos.length, { timeout: 6000 });
    await expect(work.locator(".mp-preview-panel img")).toHaveCount(0);
    expect((await sources()).slice(0, 4)).toEqual([originals[3], ...originals.slice(0, 3)]);
    expect(await work.evaluate(() => window.photoInteractions)).toEqual([]);
    if (!includeBack) {
      const title = work.locator('[data-testid="title--input"]');
      await expect(title).toBeFocused();
      await expect(title).toHaveValue("Seller title");
      expect(await title.evaluate(input => [input.selectionStart, input.selectionEnd])).toEqual([2, 6]);
    }
    expect(f.hostPhotoRequests).toHaveLength(4 + photos.length);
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

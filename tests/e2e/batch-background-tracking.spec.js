const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");

test("closing progress cannot hide a later host-photo failure from diagnostics", async () => {
  const flow = await openBatchJourney({ rejectHostPhotos: true });
  try {
    await flow.start();
    await expect.poll(() => flow.context.pages().filter(p => p.url().includes("/items/new")).length).toBe(2);
    flow.controller.once("dialog", dialog => dialog.accept());
    await flow.controller.locator(".batch-close").click();
    await expect(flow.controller.locator("#quickvint-batch-modal")).toHaveCount(0);
    const work = flow.context.pages().find(page => page !== flow.controller && page.url().includes("/items/new"));
    await work.locator('[data-testid="media-upload-grid"]').evaluate(grid => {
      const error = document.createElement('div');
      error.setAttribute('aria-invalid', 'true');
      error.textContent = 'Controlled late rejection';
      grid.append(error);
    });

    await expect.poll(async () => (await flow.worker.evaluate(() => chrome.storage.local.get("quickvintBatchRecovery"))).quickvintBatchRecovery?.status).toBe("paused");
    let events;
    await expect.poll(async () => {
      await flow.worker.evaluate(() => AutoListerBackgroundTelemetry.flush());
      const saved = await flow.worker.evaluate(async () => (await chrome.storage.local.get("autolisterTelemetryV2")).autolisterTelemetryV2);
      events = [...flow.events, ...(saved?.events || []).map(entry => entry.event)];
      return events.some(event => event.event === "batch_paused");
    }).toBe(true);
    const paused = events.find(event => event.event === "batch_paused");
    expect(paused).toBeTruthy();
    expect(paused.context.batchId).toBeTruthy();
    expect(paused.context.message).toContain("Vinted could not upload");
    expect(flow.cleanup).toHaveLength(0);
    expect(flow.requests).toHaveLength(0);
    expect(await work.locator('input[type="file"]').evaluate(input => input.files.length)).toBe(2);
  } finally { await flow.close(); }
});

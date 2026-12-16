const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");

test("batch photo rejection retains bounded native HTTP evidence through the actual telemetry queue", async () => {
  // Real browser multipart POSTs to the local vendor fixture. This checks
  // diagnostic delivery, not the historical customer's host-upload cause.
  const flow = await openBatchJourney({ photos: 3, hostPhotoHttpStatus: 403 });
  try {
    await flow.start();
    await expect.poll(async () => {
      await flow.worker.evaluate(() => AutoListerBackgroundTelemetry.flush());
      return flow.events.find(event => event.event === "batch_paused");
    }, { timeout: 15000 }).toBeTruthy();
    const event = flow.events.find(event => event.event === "batch_paused");
    expect(flow.hostPhotoRequests).toHaveLength(3);
    expect(flow.requests).toHaveLength(0);
    expect(flow.hostPhotoRequests.every(request => request.bytes > 0 && request.status === 403)).toBe(true);
    expect(event.context).toMatchObject({
      phase: "host_photo_confirmation",
      errorCode: "HOST_PHOTO_FORM_ERROR",
      expectedPhotoCount: 3,
      confirmedPhotoCount: 0,
      hostPhotoEvidenceVersion: 1,
      loadedPreviewPhotoCount: 3,
      nativePhotoRequestCount: 3,
      nativePhoto4xxCount: 3,
      nativePhotoLastStatus: 403,
      nativePhotoFirstErrorStatus: 403,
      nativePhotoTimingAvailable: true,
    });
    const recovery = await flow.worker.evaluate(async () => (await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery);
    expect(recovery.completedCount).toBe(0);
    expect(recovery.groups[0]).toHaveLength(3);
    expect(flow.cleanup).toHaveLength(0);
    const diagnostic = Object.fromEntries(Object.entries(event.context).filter(([key]) => key.startsWith("nativePhoto") || key.includes("PreviewPhotoCount")));
    expect(Object.values(diagnostic).every(value => typeof value === "number" || typeof value === "boolean")).toBe(true);
    expect(flow.unexpected).toHaveLength(0);
  } finally { await flow.close(); }
});

(function (root) {
  "use strict";
  function photoState(images, expected) {
    const seen = new Set();
    const counts = { visiblePhotoCount: images.length, pendingCount: 0, failedPhotoCount: 0,
      previewPhotoCount: 0, duplicatePhotoCount: 0, unrecognizedPhotoCount: 0 };
    for (const image of images) {
      try {
        const url = new URL(image.currentSrc || image.src);
        if (["blob:", "data:"].includes(url.protocol)) counts.previewPhotoCount++;
        else if (url.protocol !== "https:" || !/(^|\.)vinted\.(net|com)$/.test(url.hostname)) counts.unrecognizedPhotoCount++;
        else if (!image.complete) counts.pendingCount++;
        else if (!(image.naturalWidth > 0)) counts.failedPhotoCount++;
        else if (seen.has(url.origin + url.pathname)) counts.duplicatePhotoCount++;
        else seen.add(url.origin + url.pathname);
      } catch { counts.unrecognizedPhotoCount++; }
    }
    return { confirmed: expected > 0 && seen.size >= expected, count: seen.size, ...counts };
  }
  function isPhotoRequest(entry, since) {
    if (entry.startTime < since || !["fetch", "xmlhttprequest"].includes(entry.initiatorType)) return false;
    try {
      const origin = root.location?.origin;
      const url = new URL(entry.name);
      if (url.pathname === "/images/public/api/v2/images")
        return url.origin === origin.replace("://www.", "://api.");
      return (url.origin === origin || url.origin === origin.replace("://www.", "://core.")) &&
        url.pathname === "/api/v2/photos";
    } catch { return false; }
  }
  // The host can fill the resource buffer before a batch even starts. Keep
  // only bounded status codes for this item's uploads, never request URLs.
  function watchPhotoRequests(since) {
    if (!Number.isFinite(since) || !root.PerformanceObserver) return;
    const statuses = [];
    function record(entries) {
      for (const entry of entries) {
        if (isPhotoRequest(entry, since) && statuses.length < 51) statuses.push(entry.responseStatus);
      }
    }
    try {
      const observer = new root.PerformanceObserver(list => record(list.getEntries()));
      observer.observe({ type: "resource" });
      return {
        read() { record(observer.takeRecords()); return statuses; },
        close() { observer.disconnect(); },
      };
    } catch { /* Older browsers use the timing snapshot. */ }
  }
  // Failure-only observations. Counts never establish that a host upload succeeded.
  function photoFailureEvidence(images, since, capture) {
    const result = { hostPhotoEvidenceVersion: 1, loadedPreviewPhotoCount: 0,
      failedPreviewPhotoCount: 0, pendingPreviewPhotoCount: 0, nativeSrcAttributePhotoCount: 0,
      nativePhotoLastStatus: 0, nativePhotoFirstErrorStatus: 0,
      nativePhotoRequestCount: 0, nativePhoto2xxCount: 0, nativePhoto4xxCount: 0,
      nativePhoto5xxCount: 0, nativePhotoOtherStatusCount: 0, nativePhotoUnknownStatusCount: 0,
      nativePhotoTimingAvailable: false, nativePhotoTimingTruncated: false,
      hostPhotoPreviewTruncated: images.length > 100 };
    for (const image of images.slice(0, 100)) {
      try {
        const displayed = new URL(image.currentSrc || image.src);
        if (["blob:", "data:"].includes(displayed.protocol)) {
          if (!image.complete) result.pendingPreviewPhotoCount++;
          else if (image.naturalWidth > 0) result.loadedPreviewPhotoCount++;
          else result.failedPreviewPhotoCount++;
        }
        const source = new URL(image.src);
        if (source.protocol === "https:" && /(^|\.)vinted\.(net|com)$/.test(source.hostname)) result.nativeSrcAttributePhotoCount++;
      } catch { /* Invalid image metadata must not affect batch control. */ }
    }
    try {
      if (!Number.isFinite(since) || (!capture && !root.performance?.getEntriesByType)) return result;
      const entries = capture ? [] : root.performance.getEntriesByType("resource");
      const statuses = capture ? capture.read() :
        entries.slice(-200).filter(entry => isPhotoRequest(entry, since)).map(entry => entry.responseStatus);
      result.nativePhotoTimingAvailable = true;
      result.nativePhotoTimingTruncated = entries.length > 200 || statuses.length > 50;
      for (const status of statuses.slice(-50)) {
        result.nativePhotoRequestCount++;
        if (Number.isInteger(status) && status >= 100 && status <= 599) {
          result.nativePhotoLastStatus = status;
          if (!result.nativePhotoFirstErrorStatus && status >= 400) result.nativePhotoFirstErrorStatus = status;
        }
        if (!Number.isFinite(status) || status <= 0) result.nativePhotoUnknownStatusCount++;
        else if (status >= 200 && status < 300) result.nativePhoto2xxCount++;
        else if (status >= 400 && status < 500) result.nativePhoto4xxCount++;
        else if (status >= 500 && status < 600) result.nativePhoto5xxCount++;
        else result.nativePhotoOtherStatusCount++;
      }
    } catch { result.nativePhotoTimingAvailable = false; }
    return result;
  }
  // Observation metadata only. No batch control decision reads these values.
  function batchTiming(previous, next, now = Date.now(), options = {}) {
    const old = previous?.diagnostics || {};
    const result = Object.fromEntries(['batchStartedAt', 'batchFinishedAt', 'pauseCount', 'resumeCount',
      'pauseDurationMs', '_pausedAt', 'resumeTrigger', 'automaticRecoveryCount'].filter(key => old[key] !== undefined).map(key => [key, old[key]]));
    result.timingComplete = options.initialize === true || old.timingComplete === true;
    const started = Number(next.createdAt);
    if (!Number.isFinite(started) || started <= 0 || now < started) return { timingComplete: false };
    result.batchStartedAt = new Date(started).toISOString();
    result.pauseCount = Number(old.pauseCount || 0);
    result.resumeCount = Number(old.resumeCount || 0);
    result.pauseDurationMs = Number(old.pauseDurationMs || 0);
    if (options.reattach) {
      result.automaticRecoveryCount = Number(old.automaticRecoveryCount || 0) + 1;
      result.resumeTrigger ||= 'automatic_worker_reattach';
    }
    if (next.status === 'paused' && previous?.status !== 'paused') {
      result.pauseCount++;
      result._pausedAt = now;
    }
    if (options.resume && previous?.status === 'paused' && next.status === 'running') {
      if (Number.isFinite(old._pausedAt)) result.pauseDurationMs += Math.max(0, now - old._pausedAt);
      else result.timingComplete = false;
      delete result._pausedAt;
      result.resumeCount++;
      result.resumeTrigger = 'user_resume';
    }
    if (next.status === 'done') result.batchFinishedAt ||= new Date(now).toISOString();
    const end = result.batchFinishedAt ? Date.parse(result.batchFinishedAt) : now;
    result.recoveryAgeMs = Math.max(0, end - started);
    const pendingPause = next.status === 'paused' && Number.isFinite(result._pausedAt) ? Math.max(0, now - result._pausedAt) : 0;
    if (result.timingComplete) result.activeDurationMs = Math.max(0, result.recoveryAgeMs - result.pauseDurationMs - pendingPause);
    else delete result.activeDurationMs;
    result.recoveredFromPause = next.status === 'done' && result.pauseCount > 0;
    return result;
  }
  function observe({ operationId, expected, gridSelector, imageSelector, fieldsApplied, expectedAccountId }) {
    if (!root.document || !operationId) return () => {};
    let finished = false;
    let reportedError = false;
    const report = (event, context) => { void root.AutoListerTelemetry?.track(event, { operationId, expectedPhotoCount: expected, ...context }, "extension_content", false, expectedAccountId); };
    const check = () => {
      if (finished) return;
      const grid = document.querySelector(gridSelector);
      if (!grid) return;
      const photos = photoState(Array.from(grid.querySelectorAll(imageSelector)), expected);
      const visibleError = Array.from(grid.querySelectorAll('[aria-invalid="true"]')).find((element) => element.getClientRects().length && element.textContent?.trim());
      if (visibleError && !reportedError) {
        reportedError = true;
        report("host_photos_rejected", { errorCode: "HOST_PHOTO_FORM_ERROR", message: visibleError.textContent.trim().slice(0, 500), confirmedPhotoCount: photos.count });
      }
      if (photos.confirmed && !visibleError) {
        report("photos_confirmed", { confirmedPhotoCount: photos.count });
        if (fieldsApplied) report("listing_review", { confirmedPhotoCount: photos.count });
        stop();
      }
    };
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "aria-invalid", "aria-busy"] });
    const timer = setInterval(check, 1000);
    const expiry = setTimeout(stop, 300000);
    function onPageHide() { if (!finished) report("operation_interrupted", { reason: "page_closed_or_reloaded" }); stop(); }
    function stop() { root.removeEventListener("pagehide", onPageHide); finished = true; observer.disconnect(); clearInterval(timer); clearTimeout(expiry); }
    root.addEventListener("pagehide", onPageHide, { once: true });
    check();
    return stop;
  }
  async function confirmFields({ operationId, expectedTitle, expectedDescription, titleInput, descriptionInput, wait, photoCount, gridSelector, imageSelector, expectedAccountId }) {
    let userEdited = false;
    const onInput = (event) => { if (event.isTrusted) userEdited = true; };
    const report = (event, context) => { void root.AutoListerTelemetry?.track(event, { operationId, photoCount, ...context }, "extension_content", false, expectedAccountId); };
    titleInput?.addEventListener("input", onInput);
    descriptionInput?.addEventListener("input", onInput);
    try {
      await wait(expectedTitle, expectedDescription, 2500, 500);
    } catch (error) {
      report(userEdited ? "listing_review" : "fields_apply_failed", userEdited
        ? { reason: "user_edited_during_confirmation", lastConfirmedStage: "generation_received" }
        : { ...error.fieldConfirmation, errorCode: "FIELDS_NOT_CONFIRMED", message: error.message, lastConfirmedStage: "generation_received" });
      return;
    } finally {
      titleInput?.removeEventListener("input", onInput);
      descriptionInput?.removeEventListener("input", onInput);
    }
    report("fields_applied", {});
    report("listing_review", { lastConfirmedStage: "fields_applied" });
    try { observe({ operationId, expected: photoCount, gridSelector, imageSelector, fieldsApplied: true, expectedAccountId }); } catch { /* Observation cannot interrupt listing work. */ }
  }
  const api = { photoState, watchPhotoRequests, photoFailureEvidence, batchTiming, observe, confirmFields };
  root.AutoListerFlowEvidence = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);

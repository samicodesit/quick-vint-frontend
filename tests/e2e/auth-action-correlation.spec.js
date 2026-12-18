const { test, expect } = require("@playwright/test");
const { openBatchJourney, sendFromExtensionContent } = require("./batch-journey");
const fs = require("node:fs");
const path = require("node:path");

const user = { id: "00000000-0000-4000-8000-000000000001", email: "seller@example.invalid" };
const jwt = exp => [
  Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url"),
  Buffer.from(JSON.stringify({ sub: user.id, exp })).toString("base64url"), "local-signature",
].join(".");
const unique = events => [...new Map(events.map(event => [event.id, event])).values()];

test("retained auth originals resume automatically after reconnect and native worker interruption", async () => {
  test.setTimeout(180000);
  const options = { withholdRefreshFailures: true };
  const flow = await authJourney(options);
  try {
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    await flow.worker.evaluate(() => AutoListerTelemetry.flush());
    const original = await flow.worker.evaluate(async () => {
      const saved = await chrome.storage.local.get(["autolisterAuthSessionObservation", "autolisterTelemetryV2"]);
      const operation = saved.autolisterAuthSessionObservation.operationId;
      return structuredClone(saved.autolisterTelemetryV2.events.find(entry =>
        entry.event.event === "token_refresh_failed" && entry.event.context.operationId === operation));
    });
    options.withholdRefreshFailures = false;
    flow.reconnect();
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    const renewedAt = Date.now();
    const pending = await flow.worker.evaluate(async id => {
      const state = (await chrome.storage.local.get("autolisterTelemetryV2")).autolisterTelemetryV2;
      return { version: chrome.runtime.getManifest().version, alarm: await chrome.alarms.get("autolister-telemetry-retry"),
        original: state.events.find(entry => entry.event.id === id), now: Date.now() };
    }, original.event.id);
    expect(pending.alarm.periodInMinutes).toBe(1);
    expect(pending.original.nextAt).toBe(original.nextAt);
    expect(pending.original.nextAt).toBeGreaterThan(pending.now);
    await expect.poll(() => unique(flow.events).some(event => event.event === "auth_session_result" &&
      event.context.operationId === original.event.context.operationId)).toBe(true);
    expect(unique(flow.events).some(event => event.id === original.event.id)).toBe(false);

    // Stop the actual MV3 target. Do not wake it with a message, flush the queue,
    // clear an alarm, edit a deadline or accelerate its clock after this point.
    const cdp = await flow.context.newCDPSession(flow.controller);
    const { targetInfos } = await cdp.send("Target.getTargets");
    const target = targetInfos.find(target => target.type === "service_worker" && target.url === flow.worker.url());
    expect(target).toBeTruthy();
    await cdp.send("Target.closeTarget", { targetId: target.targetId });
    await cdp.detach();
    await expect.poll(() => unique(flow.events).filter(event => event.id === original.event.id).length,
      { timeout: 135000, intervals: [500, 1000] }).toBe(1);
    const deliveredAt = Date.now();
    const delivered = unique(flow.events).find(event => event.id === original.event.id);
    expect(delivered.occurredAt).toBe(original.event.occurredAt);
    expect(delivered.context.analyticsClientId).toBe(original.event.context.analyticsClientId);
    expect(deliveredAt).toBeGreaterThanOrEqual(original.nextAt);
    expect(deliveredAt).toBeLessThan(original.nextAt + 90000);
    expect(flow.requests).toHaveLength(0);
    await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveCount(1);
    console.log(JSON.stringify({ check: "automatic-original-retry", version: pending.version,
      firstEventId: original.event.id, remainingCooldownAtRenewalMs: original.nextAt - renewedAt,
      automaticDeliveryAfterRenewalMs: deliveredAt - renewedAt, attemptsBeforeRenewal: original.attempts,
      originalTimestampPreserved: true, nativeWorkerStopped: true, deadlinesEdited: false,
      generatedRequests: flow.requests.length, retainedPhotos: 1 }));
  } finally { await flow.close(); }
});

for (const overlap of [false, true]) test(`same-owner recovery delivers its network-blocked original during the available connection window (in-flight: ${overlap})`, async () => {
  test.setTimeout(90000);
  let releaseTransport;
  let transportEntered = false;
  const options = { telemetryDisconnected: true,
    ...(overlap ? { telemetryGate: new Promise(resolve => { releaseTransport = resolve; }),
      onHeldFailure: () => { transportEntered = true; } } : {}) };
  const flow = await authJourney(options);
  try {
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    if (overlap) await expect.poll(() => transportEntered).toBe(true);
    else await flow.worker.evaluate(() => AutoListerTelemetry.flush());
    const original = await flow.worker.evaluate(async () => {
      const saved = await chrome.storage.local.get(["autolisterAuthSessionObservation", "autolisterTelemetryV2"]);
      const operation = saved.autolisterAuthSessionObservation.operationId;
      return structuredClone(saved.autolisterTelemetryV2.events.find(entry =>
        entry.event.event === "token_refresh_failed" && entry.event.context.operationId === operation));
    });
    expect(original.nextAt).toBeGreaterThan(Date.now());
    options.telemetryDisconnected = false; flow.reconnect();
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    if (overlap) {
      await expect.poll(() => flow.worker.evaluate(async id => {
        const data = await chrome.storage.local.get("autolisterTelemetryV2");
        return data.autolisterTelemetryV2.events.some(entry => entry.event.id === id && entry.authResumePending);
      }, original.event.id)).toBe(true);
      releaseTransport();
    }
    await flow.worker.evaluate(() => authSessionObserver.drain());
    await expect.poll(() => unique(flow.events).filter(event => event.id === original.event.id).length,
      { timeout: 5000, intervals: [100, 200] }).toBe(1);
    const delivered = unique(flow.events).find(event => event.id === original.event.id);
    expect(Date.now()).toBeLessThan(original.nextAt);
    expect(delivered.occurredAt).toBe(original.event.occurredAt);
    expect(delivered.context.analyticsClientId).toBe(original.event.context.analyticsClientId);
    expect(delivered.context.queueLastFailure).toBe("network");
    expect(delivered.context.queueLastStatus).toBe(0);
    expect(delivered.context.queueSendAttempts).toBeGreaterThan(1);
    expect(delivered.context.queueAgeMs).toBeGreaterThanOrEqual(0);
    console.log(JSON.stringify({ check: "recovery-window-original", eventId: original.event.id,
      queueAgeMs: delivered.context.queueAgeMs, queueSendAttempts: delivered.context.queueSendAttempts,
      queueLastStatus: delivered.context.queueLastStatus, queueLastFailure: delivered.context.queueLastFailure,
      originalTimestampPreserved: delivered.occurredAt === original.event.occurredAt,
      retriedBeforeOldDeadline: true, inFlightRecovery: overlap, generatedRequests: flow.requests.length, retainedPhotos: 1 }));
    expect(flow.requests).toHaveLength(0);
    await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveCount(1);
  } finally { releaseTransport?.(); await flow.close(); }
});

async function authJourney(options = {}) {
  const events = [];
  const authRequests = [];
  let releaseAuth;
  let authGate = options.holdAuth ? new Promise(resolve => { releaseAuth = resolve; }) : Promise.resolve();
  let disconnected = true;
  let rejectRefresh = false;
  const oldAccess = jwt(Math.floor(Date.now() / 1000) + 60);
  const session = { access_token: oldAccess, refresh_token: "local-refresh", expires_at: Math.floor(Date.now() / 1000) + 60, user };
  const renewed = { ...session, access_token: jwt(Math.floor(Date.now() / 1000) + 3600), expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, token_type: "bearer" };
  const flow = await openBatchJourney({ photoPaths: [path.resolve(__dirname, "../../images/quickvint-upload-single.jpg")],
    session: { ...session, expires_at: renewed.expires_at }, generate: ({ route, request, requests, commits }) => {
      if (requests.length <= (options.loseFirstResponses || 0)) return route.abort("connectionreset");
      const rejected = (options.forceFirstGenerate401 && requests.length === 1) ||
        (!options.acceptOld && route.request().headers().authorization === `Bearer ${oldAccess}`);
      return route.fulfill({ status: rejected ? 401 : 200,
        json: rejected ? { error: "Local expired access" } : commits.get(request.id) });
    } });
  await flow.context.route("https://autolister.app/api/events/track", async route => {
    const body = route.request().postDataJSON();
    const disconnected = options.telemetryDisconnected;
    if (disconnected && options.telemetryGate && body.events.some(event => event.event === "token_refresh_failed")) {
      options.onHeldFailure(); await options.telemetryGate;
    }
    if (disconnected) return route.abort("internetdisconnected");
    if (options.originalNetworkFailure && body.events.some(event => event.event === "token_refresh_failed")) return route.abort("internetdisconnected");
    const credentialRejected = body.events.filter(event => options.originalCredentialsFailure && event.event === "token_refresh_failed");
    const accepted = body.events.filter(event => (!options.withholdRefreshFailures || event.event !== "token_refresh_failed") && !credentialRejected.includes(event));
    events.push(...accepted);
    return route.fulfill({ status: accepted.length + credentialRejected.length === body.events.length ? 200 : 503,
      json: { acknowledgedIds: accepted.map(event => event.id), duplicateIds: [],
        rejections: credentialRejected.map(event => ({ id: event.id, reason: "identity_mismatch" })) } });
  });
  // Match the real upload contract: separate upload sessions have distinct URLs.
  await flow.context.route("https://autolister.app/api/phone-upload**", route => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("action") === "cleanup") return route.fulfill({ status: 204 });
    return route.fulfill({ json: { success: true, v: 2, status: "complete", complete: true,
      files: flow.files.map(file => ({ ...file, url: file.url + "?session=" + url.searchParams.get("sessionId") })),
      count: flow.files.length, expectedCount: flow.files.length } });
  });
  await flow.context.route("https://jqloiovdwjaornnfvmyu.supabase.co/**", async route => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith("/auth/")) { authRequests.push(url.pathname); await authGate; }
    if (disconnected && url.pathname.startsWith("/auth/")) return route.abort("internetdisconnected");
    if (options.failOtp && url.pathname.endsWith("/verify")) return route.fulfill({ status: 400, json: { code: "otp_expired", message: "Invalid code" } });
    if (rejectRefresh && url.pathname.endsWith("/token")) return route.fulfill({ status: 400,
      json: { code: "refresh_token_not_found", message: "Invalid Refresh Token: Refresh Token Not Found" } });
    if (url.pathname.endsWith("/verify") || url.pathname.endsWith("/token")) return route.fulfill({ json: renewed });
    if (url.pathname.endsWith("/user")) return route.fulfill({ json: user });
    return route.fulfill({ json: { subscription_status: "active", subscription_tier: "pro", api_calls_this_month: 0, pack_credits: 0 } });
  });
  await flow.controller.locator('[data-testid="add-photos-input"]').setInputFiles(path.resolve(__dirname, "../../images/quickvint-upload-single.jpg"));
  await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveCount(1);
  await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveAttribute("src", /images1.vinted.net/);
  return { ...flow, get worker() { return flow.worker; }, events, authRequests, session,
    releaseAuth: () => releaseAuth?.(), disconnect: () => { disconnected = true; }, reconnect: () => { disconnected = false; },
    holdAuth: () => { authGate = new Promise(resolve => { releaseAuth = resolve; }); },
    rejectRefresh: () => { disconnected = false; rejectRefresh = true; },
    async verifyCode() { return sendFromExtensionContent(flow.context, flow.controller, { type: "VERIFY_EMAIL_OTP", email: user.email, token: "123456" }); } };
}

test("recovery retains first-failure facts when the separate failure receipt remains unavailable", async () => {
  test.setTimeout(90000);
  const flow = await authJourney({ withholdRefreshFailures: true });
  try {
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    await flow.worker.evaluate(() => AutoListerTelemetry.flush());
    const saved = await flow.worker.evaluate(async () => chrome.storage.local.get([
      "autolisterAuthSessionObservation", "autolisterTelemetryV2",
    ]));
    const operationId = saved.autolisterAuthSessionObservation.operationId;
    const original = saved.autolisterTelemetryV2.events.find(entry =>
      entry.event.event === "token_refresh_failed" && entry.event.context.operationId === operationId).event;
    expect(unique(flow.events).filter(event => event.event === "token_refresh_failed")).toHaveLength(0);
    await flow.restartWorker();
    // Finish the restarted worker's offline attempt before testing recovery.
    // Otherwise the next call can join that still-failing attempt.
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    flow.reconnect();
    await expect.poll(() => flow.worker.evaluate(() => tokenRefreshPromise === null)).toBe(true);
    const renewed = await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    expect(renewed?.user?.id).toBe(user.id);
    expect(renewed.access_token).not.toBe(flow.session.access_token);
    await expect.poll(async () => {
      await flow.worker.evaluate(() => AutoListerTelemetry.flush());
      return unique(flow.events).filter(event => event.event === "auth_session_result" &&
        event.context.operationId === operationId).length;
    }).toBe(1);
    const result = unique(flow.events).find(event => event.event === "auth_session_result" &&
      event.context.operationId === operationId);
    expect(result.context.firstFailureClientId).toBe(original.context.analyticsClientId);
    expect(result.context.firstFailureVersion).toBe(original.extensionVersion);
    expect(result.context.firstFailureEvent).toBe(original.event);
    expect(result.context.firstFailureErrorCode).toBe(original.context.errorCode);
    expect(result.context.firstFailureErrorName).toBe(original.context.errorName);
    expect(result.context.firstFailureStatusCode).toBe(original.context.statusCode);
    expect(result.context.firstFailurePhase).toBe(original.context.phase);
    expect(result.context.firstFailureOnline).toBe(original.context.navigatorOnline);
    expect(Number.isFinite(Date.parse(result.context.firstFailureObservedAt))).toBe(true);
    expect(result.context.resultStatus).toBe("silent_renewed");
    expect(result.context.signInRequired).toBe(false);
    expect(unique(flow.events).filter(event => event.event === "token_refresh_failed")).toHaveLength(0);
    expect(flow.requests).toHaveLength(0);
    await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveCount(1);
  } finally { await flow.close(); }
});

test("first auth failure is delivered after offline duplicate pressure and a real worker restart", async () => {
  test.setTimeout(120000);
  const options = { withholdRefreshFailures: true };
  const flow = await authJourney(options);
  try {
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    await flow.worker.evaluate(() => AutoListerTelemetry.flush());
    const original = await flow.worker.evaluate(async () => {
      const saved = await chrome.storage.local.get(["autolisterAuthSessionObservation", "autolisterTelemetryV2"]);
      const op = saved.autolisterAuthSessionObservation.operationId;
      return saved.autolisterTelemetryV2.events.find(entry => entry.event.event === "token_refresh_failed" && entry.event.context.operationId === op).event;
    });
    // Controlled pressure through the loaded worker's real serialized queue.
    // This demonstrates an eviction mechanism, not the historical clients' trigger.
    await flow.worker.evaluate(async original => {
      for (let i = 0; i < 225; i++) {
        const repeated = structuredClone(original);
        repeated.id = crypto.randomUUID(); repeated.context.operationId = crypto.randomUUID();
        await AutoListerBackgroundTelemetry.accept(repeated, "00000000-0000-4000-8000-000000000001", true, false);
      }
    }, original);
    const pressure = await flow.worker.evaluate(async id => {
      const state = (await chrome.storage.local.get("autolisterTelemetryV2")).autolisterTelemetryV2;
      return { retained: state.events.some(entry => entry.event.id === id), bytes: JSON.stringify(state).length,
        drops: state.dropped + state.events.reduce((n, entry) => n + (entry.event.context.queueDropped || 0), 0) };
    }, original.id);
    expect(pressure.retained).toBe(false); expect(pressure.drops).toBeGreaterThan(0);
    expect(pressure.bytes).toBeLessThanOrEqual(524288);
    await flow.restartWorker();
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    options.withholdRefreshFailures = false; flow.reconnect();
    // A joined caller can return before the original caller finishes cleanup.
    // Reconnect first, then drain it so no new offline attempt races this gate.
    await expect.poll(() => flow.worker.evaluate(() => tokenRefreshPromise === null)).toBe(true);
    const renewed = await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    expect(renewed?.user?.id).toBe(user.id);
    await expect.poll(async () => {
      await flow.worker.evaluate(() => authSessionObserver.drain());
      await flow.worker.evaluate(() => AutoListerTelemetry.flush());
      return unique(flow.events).filter(event => event.id === original.id).length;
    }).toBe(1);
    const replay = unique(flow.events).find(event => event.id === original.id);
    expect(replay.occurredAt).toBe(original.occurredAt);
    expect(replay.context.operationId).toBe(original.context.operationId);
    const outcome = unique(flow.events).find(event => event.event === "auth_session_result" && event.context.operationId === original.context.operationId);
    expect(outcome.context.resultStatus).toBe("silent_renewed");
    expect(flow.requests).toHaveLength(0);
    await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveCount(1);
  } finally { await flow.close(); }
});

for (const failureKind of ["network", "credentials"])
for (const laterEpisode of [false, true]) test(`a later ${laterEpisode ? "failure episode" : "ordinary renewal"} retries an older ${failureKind}-blocked original`, async () => {
  test.setTimeout(90000);
  const options = { originalNetworkFailure: failureKind === "network", originalCredentialsFailure: failureKind === "credentials" };
  const flow = await authJourney(options);
  try {
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    await flow.worker.evaluate(() => AutoListerTelemetry.flush());
    const original = await flow.worker.evaluate(async () => (await chrome.storage.local.get("autolisterAuthSessionObservation")).autolisterAuthSessionObservation.original);
    expect(original?.id).toBeTruthy();
    flow.reconnect();
    await expect.poll(() => flow.worker.evaluate(() => tokenRefreshPromise === null)).toBe(true);
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    await expect.poll(() => unique(flow.events).filter(event => event.event === "auth_session_result").length).toBe(1);
    expect(await flow.worker.evaluate(async () => (await chrome.storage.local.get("autolisterAuthSessionObservation")).autolisterAuthSessionObservation)).toBeNull();
    const pending = await flow.worker.evaluate(async id => {
      const state = (await chrome.storage.local.get("autolisterTelemetryV2")).autolisterTelemetryV2;
      return structuredClone(state.events.find(entry => entry.event.id === id));
    }, original.id);
    expect(pending.authOriginal).toBe(true);
    expect(pending.retryCause).toBe(failureKind);
    expect(pending.nextAt).toBeGreaterThan(Date.now() + 30000);
    await flow.restartWorker();
    await expect.poll(() => flow.worker.evaluate(() => tokenRefreshPromise === null)).toBe(true);
    options.originalNetworkFailure = false;
    options.originalCredentialsFailure = false;
    if (laterEpisode) {
      flow.disconnect();
      await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
      await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
      await flow.worker.evaluate(() => authSessionObserver.drain());
      flow.reconnect();
    }
    const refreshesBefore = flow.authRequests.filter(url => url.endsWith("/token")).length;
    const renewedAt = Date.now();
    const session = await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "scheduled_refresh" }));
    expect(session?.user?.id).toBe(user.id);
    await expect.poll(() => flow.authRequests.filter(url => url.endsWith("/token")).length).toBeGreaterThan(refreshesBefore);
    await flow.worker.evaluate(() => authSessionObserver.drain());
    await expect.poll(() => unique(flow.events).filter(event => event.id === original.id).length, { timeout: 5000 }).toBe(1);
    const received = unique(flow.events).find(event => event.id === original.id);
    expect(received.occurredAt).toBe(original.occurredAt);
    expect(received.context.operationId).toBe(original.context.operationId);
    expect(Date.now()).toBeLessThan(pending.nextAt);
    expect(unique(flow.events).filter(event => event.event === "auth_session_result")).toHaveLength(laterEpisode ? 2 : 1);
    expect(flow.requests).toHaveLength(0);
    await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveCount(1);
    console.log(JSON.stringify({ check: "older-original-later-renewal", laterEpisode, failureKind, originalEventId: original.id,
      originalOperationId: original.context.operationId, automaticRetryMs: Date.now() - renewedAt,
      retriedBeforeOldDeadline: true, nativeWorkerRestarted: true, deadlinesEdited: false, generatedRequests: 0, retainedPhotos: 1 }));
  } finally { await flow.close(); }
});

test("later auth renewals remain observable while older first-error originals await collector acknowledgment", async () => {
  test.setTimeout(120000);
  const flow = await authJourney({ withholdRefreshFailures: true });
  try {
    const operations = [];
    for (let round = 0; round < 2; round++) {
      flow.disconnect();
      await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
      await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
      await flow.worker.evaluate(() => authSessionObserver.drain());
      const pending = await flow.worker.evaluate(async () => (await chrome.storage.local.get("autolisterAuthSessionObservation")).autolisterAuthSessionObservation);
      expect(pending?.operationId).toBeTruthy(); operations.push(pending.operationId);
      flow.reconnect();
      await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
      await flow.worker.evaluate(() => authSessionObserver.drain());
      await expect.poll(async () => {
        await flow.worker.evaluate(() => AutoListerTelemetry.flush());
        return unique(flow.events).filter(e => e.event === "auth_session_result").length;
      }).toBe(round + 1);
      expect(await flow.worker.evaluate(async () => (await chrome.storage.local.get("autolisterAuthSessionObservation")).autolisterAuthSessionObservation)).toBeNull();
    }
    expect(new Set(operations).size).toBe(2);
    const originals = await flow.worker.evaluate(async operations => {
      const state = (await chrome.storage.local.get("autolisterTelemetryV2")).autolisterTelemetryV2;
      return state.events.filter(e => e.authOriginal && operations.includes(e.event.context.operationId)).map(e => e.event.id);
    }, operations);
    expect(originals).toHaveLength(2);
    await flow.restartWorker();
    expect(await flow.worker.evaluate(async ids => {
      const state = (await chrome.storage.local.get("autolisterTelemetryV2")).autolisterTelemetryV2;
      return ids.every(id => state.events.some(e => e.event.id === id && e.authOriginal));
    }, originals)).toBe(true);
    expect(unique(flow.events).filter(e => e.event === "token_refresh_failed")).toHaveLength(0);
    expect(flow.requests).toHaveLength(0);
    await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveCount(1);
  } finally { await flow.close(); }
});

test("a throwing diagnostic sanitizer cannot change a successful credential renewal", async () => {
  const flow = await authJourney();
  try {
    flow.reconnect();
    await flow.worker.evaluate(() => { AutoListerTelemetry.sanitize = () => { throw Error("Controlled diagnostic fault"); }; });
    const session = await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    expect(session?.user?.id).toBe(user.id);
    expect(session?.access_token).not.toBe(flow.session.access_token);
    expect(flow.requests).toHaveLength(0);
    await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveCount(1);
  } finally { await flow.close(); }
});

test("failed overlapping sign-in cannot hide a successful SDK renewal", async ({}, testInfo) => {
  const flow = await authJourney({ failOtp: true });
  try {
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    flow.reconnect(); flow.holdAuth();
    const renewal = flow.worker.evaluate(session => supabaseClient.auth.refreshSession({ refresh_token: session.refresh_token }), flow.session);
    const signin = flow.verifyCode();
    await expect.poll(() => flow.worker.evaluate(() => interactiveAuthObservations > 0)).toBe(true);
    flow.releaseAuth();
    await Promise.all([renewal, signin]);
    await expect.poll(async () => {
      await flow.worker.evaluate(() => AutoListerTelemetry.flush());
      return unique(flow.events).filter(e => e.event === "auth_session_result").length;
    }).toBe(1);
    const data = await evidence(testInfo, flow, "background-overlapping-failed-signin");
    expect(data.events.find(e => e.event === "auth_session_result").context.resultStatus).toBe("silent_renewed");
    expect(data.generationRequests).toHaveLength(0);
    expect(data.photos).toBe(1);
  } finally { flow.releaseAuth(); await flow.close(); }
});

test("a confirmed session rejection records required fresh sign-in without generating", async ({}, testInfo) => {
  const flow = await authJourney();
  try {
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    flow.rejectRefresh();
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    expect(await flow.worker.evaluate(async () => (await chrome.storage.local.get("supabaseSession")).supabaseSession)).toBeUndefined();
    await flow.verifyCode();
    await expect.poll(async () => {
      await flow.worker.evaluate(() => AutoListerTelemetry.flush());
      return unique(flow.events).filter(e => e.event === "auth_session_result").length;
    }).toBe(1);
    const data = await evidence(testInfo, flow, "background-required-signin");
    const result = data.events.find(e => e.event === "auth_session_result");
    expect(result.context.resultStatus).toBe("signed_in");
    expect(result.context.signInRequired).toBe(true);
    expect(result.context.reason).toBe("auth_success");
    expect(data.generationRequests).toHaveLength(0);
    expect(data.photos).toBe(1);
  } finally { await flow.close(); }
});

test("ordinary silent renewal adds no session outcome record", async ({}, testInfo) => {
  const flow = await authJourney();
  try {
    flow.reconnect();
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "scheduled_refresh" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    const data = await evidence(testInfo, flow, "background-ordinary-renewal");
    expect(data.events.some(e => e.event === "token_refresh_success")).toBe(true);
    expect(data.events.filter(e => e.event === "auth_session_result")).toEqual([]);
    expect(data.generationRequests).toHaveLength(0);
    expect(data.photos).toBe(1);
  } finally { await flow.close(); }
});

// The title is visible while the local draft is still being saved. Wait for
// the actual terminal auth event before taking a snapshot of the queue.
async function waitForAuthResult(flow, status) {
  await expect.poll(async () => {
    await flow.worker.evaluate(() => AutoListerTelemetry.flush());
    return unique(flow.events).some(event =>
      event.event === "auth_action_result" && event.context.resultStatus === status);
  }).toBe(true);
}

async function evidence(testInfo, flow, name) {
  await flow.worker.evaluate(() => AutoListerTelemetry.flush());
  const data = { scenario: name, extensionVersion: await flow.worker.evaluate(() => chrome.runtime.getManifest().version),
    events: unique(flow.events), generationRequests: flow.requests.map(request => ({ id: request.id, generationAttemptId: request.body.generationAttemptId })),
    photos: await flow.controller.locator('[data-testid="media-upload-grid"] img').count(),
    title: await flow.controller.locator('[data-testid="title--input"]').inputValue(),
    visibleText: (await flow.controller.locator('body').innerText()).slice(-1500) };
  const file = testInfo.outputPath(`${name}.json`); fs.writeFileSync(file, JSON.stringify(data, null, 2));
  if (process.env.AUTH_QA_DIR) {
    fs.mkdirSync(process.env.AUTH_QA_DIR, { recursive: true });
    fs.writeFileSync(path.join(process.env.AUTH_QA_DIR, `${name}-${testInfo.repeatEachIndex}.json`), JSON.stringify(data, null, 2));
  }
  return data;
}

test("a real scheduled refresh failure identifies its background trigger without inventing a blocked action", async ({}, testInfo) => {
  test.setTimeout(110000);
  const flow = await authJourney();
  try {
    await flow.worker.evaluate(session => scheduleTokenRefresh(session), flow.session);
    await expect.poll(async () => {
      await flow.worker.evaluate(() => AutoListerTelemetry.flush());
      return unique(flow.events).filter(event => event.event === "token_refresh_failed").length;
    }, { timeout: 95000, intervals: [1000] }).toBeGreaterThan(0);
    const data = await evidence(testInfo, flow, "scheduled-failure");
    const failure = data.events.find(event => event.event === "token_refresh_failed");
    expect(failure.context.entryPoint).toBe("scheduled_refresh");
    expect(data.events.filter(event => event.event === "auth_action_result")).toEqual([]);
    expect(data.generationRequests).toHaveLength(0);
    expect(data.photos).toBe(1);
  } finally { await flow.close(); }
});

test("extension callback records a fresh sign-in against the pending session rejection", async () => {
  test.setTimeout(90000);
  const flow = await authJourney();
  try {
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    flow.rejectRefresh();
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
    await flow.worker.evaluate(() => authSessionObserver.drain());
    const pending = await flow.worker.evaluate(async () =>
      (await chrome.storage.local.get("autolisterAuthSessionObservation")).autolisterAuthSessionObservation);
    expect(pending.signInRequired).toBe(true);
    await flow.restartWorker();
    await sendFromExtensionContent(flow.context, flow.controller, { type: "AUTH_UPDATED" });
    await flow.worker.evaluate(() => authSessionObserver.drain());
    expect(await flow.worker.evaluate(async () =>
      (await chrome.storage.local.get("autolisterAuthSessionObservation")).autolisterAuthSessionObservation?.outcome)).toBeUndefined();
    // Real callback document, SDK user validation, storage and runtime message.
    // Only the auth provider/collector are controlled fixtures.
    const callback = await flow.context.newPage();
    const extensionId = new URL(flow.worker.url()).hostname;
    const access = jwt(Math.floor(Date.now() / 1000) + 3600);
    await callback.goto(`chrome-extension://${extensionId}/callback.html#access_token=${access}&refresh_token=callback-local-refresh&expires_in=3600&token_type=bearer`);
    await expect.poll(() => flow.worker.evaluate(async () =>
      (await chrome.storage.local.get("supabaseSession")).supabaseSession?.refresh_token)).toBe("callback-local-refresh");
    await expect.poll(async () => {
      await flow.worker.evaluate(() => AutoListerTelemetry.flush());
      return unique(flow.events).some(e => e.event === "auth_success" && e.source === "extension_callback");
    }).toBe(true);
    await expect.poll(async () => {
      await flow.worker.evaluate(() => AutoListerTelemetry.flush());
      return unique(flow.events).filter(e => e.event === "auth_session_result").length;
    }).toBe(1);
    const result = unique(flow.events).find(e => e.event === "auth_session_result");
    expect(result.context.resultStatus).toBe("signed_in");
    expect(result.context.reason).toBe("auth_success");
    expect(result.context.operationId).toBe(pending.operationId);
    expect(result.context.signInRequired).toBe(true);
    expect(result.context.firstFailureErrorCode).toBe(pending.firstFailure.firstFailureErrorCode);
    expect(flow.requests).toHaveLength(0);
    await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveCount(1);
  } finally { await flow.close(); }
});

for (const outcome of ["silent_renewed", "signed_in", "sdk_renewed", "handoff_signed_in"]) {
  test(`background failure survives a worker restart and records ${outcome} without generating`, async ({}, testInfo) => {
    test.setTimeout(90000);
    const flow = await authJourney();
    try {
      await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
      await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
      await flow.worker.evaluate(() => AutoListerTelemetry.flush());
      const failure = unique(flow.events).find(e => e.event === "token_refresh_failed");
      expect(failure).toBeTruthy();
      await flow.worker.evaluate(() => authSessionObserver.drain());
      if (outcome === "signed_in" || outcome === "handoff_signed_in") {
        // Keep renewal disconnected until the voluntary sign-out and restart
        // finish. Otherwise a legitimate usage refresh can win before sign-in.
        await flow.context.route("https://jqloiovdwjaornnfvmyu.supabase.co/auth/v1/logout**", route => route.fulfill({ status: 204 }));
        await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: {
          ...session, expires_at: Math.floor(Date.now() / 1000) + 3600,
        } }), flow.session);
        const signedOut = await sendFromExtensionContent(flow.context, flow.controller, { type: "SIGN_OUT" });
        expect(signedOut.ok).toBe(true);
        await expect.poll(() => flow.worker.evaluate(async () => (await chrome.storage.local.get("supabaseSession")).supabaseSession)).toBeUndefined();
      }
      if (outcome !== "sdk_renewed") await flow.restartWorker();
      flow.reconnect();
      if (outcome === "signed_in") {
        // A real successful OTP handler, SDK request and session persistence.
        // Explicit sign-out prevents an unrelated SDK auto-renewal racing
        // this fresh sign-in. It must not be labelled required sign-in.
        await flow.verifyCode();
      } else if (outcome === "handoff_signed_in") {
        await flow.context.route("https://autolister.app/auth/callback", route => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Local callback</title>" }));
        const callback = await flow.context.newPage();
        await callback.goto("https://autolister.app/auth/callback");
        const extensionId = new URL(flow.worker.url()).hostname;
        const response = await callback.evaluate(({ extensionId, session }) => new Promise(resolve =>
          chrome.runtime.sendMessage(extensionId, { type: "AUTH_HANDOFF", session, closeDelayMs: 500 }, resolve)), {
          extensionId, session: { access_token: jwt(Math.floor(Date.now() / 1000) - 60), refresh_token: "local-refresh" },
        });
        expect(response.ok).toBe(true);
      } else if (outcome === "sdk_renewed") {
        await flow.worker.evaluate(session => supabaseClient.auth.refreshSession({ refresh_token: session.refresh_token }), flow.session);
      } else {
        // Let the restarted worker finish its initial restore before testing a fresh renewal.
        await expect.poll(() => flow.worker.evaluate(() => tokenRefreshPromise === null)).toBe(true);
        const renewed = await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "startup_restore" }));
        expect(renewed?.access_token).toBeTruthy();
        expect(renewed.access_token).not.toBe(flow.session.access_token);
      }
      await expect.poll(async () => {
        await flow.worker.evaluate(() => AutoListerTelemetry.flush());
        return unique(flow.events).filter(e => e.event === "auth_session_result").length;
      }).toBe(1);
      const data = await evidence(testInfo, flow, `background-${outcome}`);
      const result = data.events.find(e => e.event === "auth_session_result");
      expect(result.context.operationId).toBe(failure.context.operationId);
      expect(result.context.resultStatus).toBe(outcome.includes("signed_in") ? "signed_in" : "silent_renewed");
      expect(result.context.reason).toBe(outcome.includes("signed_in") ? "auth_success" : "token_refresh_success");
      expect(result.context.signInRequired).toBe(false);
      expect(result.context.analyticsClientId).toBe(failure.context.analyticsClientId);
      expect(result.context.firstFailureClientId).toBe(failure.context.analyticsClientId);
      expect(result.context.firstFailureVersion).toBe(failure.extensionVersion);
      expect(result.context.firstFailureEvent).toBe("token_refresh_failed");
      expect(result.context.firstFailureErrorCode).toBe(failure.context.errorCode);
      expect(data.generationRequests).toHaveLength(0);
      expect(data.photos).toBe(1);
    } finally { await flow.close(); }
  });
}

test("a real Generate action reports its auth block and same-input recovery with the same action ID", async ({}, testInfo) => {
  test.setTimeout(90000);
  const flow = await authJourney();
  try {
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    await flow.controller.locator("#quickvint-gen-btn").click();
    await expect.poll(() => flow.requests.length, { timeout: 35000 }).toBe(1);
    await expect(flow.controller.locator("#quickvint-gen-btn")).toHaveText(/Waiting for connection/);
    await expect(flow.controller.getByRole("button", { name: /Sign in to enable AI Tools/ })).toHaveCount(0);
    const blocked = await evidence(testInfo, flow, "action-blocked");
    const result = blocked.events.find(event => event.event === "auth_action_result" && event.context.resultStatus === "blocked");
    expect(result, "actual unauthorized Generate result needs an auth action record").toBeTruthy();
    const failure = blocked.events.find(event => event.event === "token_refresh_failed" &&
      event.context.operationId === result.context.authRefreshOperationId);
    expect(failure, "the Generate result must reference its actual failed refresh, including a joined refresh").toBeTruthy();
    expect(result.context.generationAttemptId).toBe(flow.requests[0].body.generationAttemptId);
    expect(blocked.photos).toBe(1);
    if (process.env.AUTH_QA_DIR) await flow.controller.screenshot({ path: path.join(process.env.AUTH_QA_DIR, `blocked-${testInfo.repeatEachIndex}.png`) });
    flow.reconnect();
    await flow.restartWorker();
    await expect(flow.controller.locator('[data-testid="title--input"]')).toHaveValue("Item 1");
    await waitForAuthResult(flow, "recovered");
    const recovered = await evidence(testInfo, flow, "action-recovered");
    const recovery = recovered.events.find(event => event.event === "auth_action_result" && event.context.resultStatus === "recovered");
    expect(recovery).toBeTruthy();
    expect(recovery.context.operationId).toBe(result.context.operationId);
    expect(recovery.context.attempt).toBe(2);
    expect(typeof recovery.context.authRefreshOperationId).toBe("string");
    expect(recovered.generationRequests).toHaveLength(2);
    expect(flow.requests[1].body.imageUrls).toEqual(flow.requests[0].body.imageUrls);
    expect(recovered.photos).toBe(1);
    if (process.env.AUTH_QA_DIR) {
      await expect(flow.controller.locator("#quickvint-toast.visible")).toHaveCount(0, { timeout: 10000 });
      await flow.controller.screenshot({ path: path.join(process.env.AUTH_QA_DIR, `recovered-${testInfo.repeatEachIndex}.png`) });
    }
  } finally { await evidence(testInfo, flow, "action-final"); await flow.close(); }
});

test("a user action joining a background refresh links to that one refresh", async ({}, testInfo) => {
  test.setTimeout(90000);
  const flow = await authJourney({ holdAuth: true });
  try {
    await flow.worker.evaluate(async session => {
      await chrome.storage.local.set({ supabaseSession: session });
      void refreshTokenWithRetry(3, { entryPoint: "scheduled_refresh" });
    }, flow.session);
    await expect.poll(() => flow.authRequests.length).toBeGreaterThan(0);
    await flow.controller.locator("#quickvint-gen-btn").click();
    // The worker has accepted the real content message and joined the existing promise.
    await expect.poll(async () => {
      await flow.worker.evaluate(() => AutoListerTelemetry.flush());
      return flow.events.some(event => event.event === "auth_action_result" && event.context.resultStatus === "refresh_joined");
    }).toBe(true);
    flow.releaseAuth();
    await expect.poll(() => flow.requests.length, { timeout: 35000 }).toBe(1);
    await expect(flow.controller.locator("#quickvint-gen-btn")).toHaveText(/Waiting for connection/);
    await expect(flow.controller.getByRole("button", { name: /Sign in to enable AI Tools/ })).toHaveCount(0);
    const data = await evidence(testInfo, flow, "shared-refresh");
    const starts = data.events.filter(event => event.event === "token_refresh_start" && event.context.entryPoint === "scheduled_refresh");
    expect(starts).toHaveLength(1);
    expect(starts[0].context.entryPoint).toBe("scheduled_refresh");
    expect(data.events.some(event => event.event === "token_refresh_start" && event.context.entryPoint === "access_token_request")).toBe(false);
    const blocked = data.events.find(event => event.event === "auth_action_result" && event.context.resultStatus === "blocked");
    expect(blocked.context.authRefreshOperationId).toBe(starts[0].context.operationId);
    expect(data.photos).toBe(1);
  } finally { flow.releaseAuth(); await flow.close(); }
});

test("success with changed photos cannot recover the earlier blocked action", async ({}, testInfo) => {
  test.setTimeout(90000);
  const flow = await authJourney();
  try {
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    await flow.controller.locator("#quickvint-gen-btn").click();
    await expect(flow.controller.locator("#quickvint-gen-btn")).toHaveText(/Waiting for connection/, { timeout: 35000 });
    await evidence(testInfo, flow, "changed-input-blocked");
    await flow.controller.locator('[data-testid="media-upload-grid"] .photo-box').evaluateAll(boxes => boxes.forEach(box => box.remove()));
    await flow.controller.locator('[data-testid="add-photos-input"]').setInputFiles(path.resolve(__dirname, "../../images/quickvint-upload-multiple.jpg"));
    await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveAttribute("src", /images1.vinted.net/);
    flow.reconnect();
    await expect(flow.controller.locator("#quickvint-gen-btn")).toBeEnabled();
    await flow.controller.locator("#quickvint-gen-btn").click();
    await expect(flow.controller.locator('[data-testid="title--input"]')).toHaveValue("Item 2");
    const data = await evidence(testInfo, flow, "changed-input-success");
    expect(flow.requests[1].body.imageUrls).not.toEqual(flow.requests[0].body.imageUrls);
    expect(data.events.some(event => event.event === "auth_action_result" && event.context.resultStatus === "blocked")).toBe(true);
    expect(data.events.some(event => event.event === "auth_action_result" && event.context.resultStatus === "recovered")).toBe(false);
    expect(data.photos).toBe(1);
  } finally { await flow.close(); }
});

for (const joinUsageRefresh of [false, true]) test(`a failed refresh is not a blocked action when the retained access still completes Generate (held usage refresh: ${joinUsageRefresh})`, async ({}, testInfo) => {
  test.setTimeout(90000);
  const flow = await authJourney({ acceptOld: true });
  try {
    // An unrelated background failure may already be in the same event batch.
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "scheduled_refresh" }));
    await flow.worker.evaluate(() => AutoListerTelemetry.flush());
    const authRequestsBeforeJoin = flow.authRequests.length;
    if (joinUsageRefresh) flow.holdAuth();
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    if (joinUsageRefresh) {
      await flow.worker.evaluate(() => { void refreshTokenWithRetry(1, { entryPoint: "usage_count" }); });
      await expect.poll(() => flow.authRequests.length).toBeGreaterThan(authRequestsBeforeJoin);
    }
    await flow.controller.locator("#quickvint-gen-btn").click();
    if (joinUsageRefresh) {
      await expect.poll(async () => {
        await flow.worker.evaluate(() => AutoListerTelemetry.flush());
        return unique(flow.events).some(event => event.event === "auth_action_result" &&
          event.context.resultStatus === "refresh_joined");
      }).toBe(true);
      flow.releaseAuth();
    }
    await expect(flow.controller.locator('[data-testid="title--input"]')).toHaveValue("Item 1", { timeout: 35000 });
    await expect.poll(async () => {
      await flow.worker.evaluate(() => AutoListerTelemetry.flush());
      return unique(flow.events).some(event => event.event === "token_refresh_failed");
    }).toBe(true);
    await waitForAuthResult(flow, "succeeded");
    const data = await evidence(testInfo, flow, "retained-access-success");
    const result = data.events.find(event => event.event === "auth_action_result" && event.context.resultStatus === "succeeded");
    expect(result).toBeTruthy();
    const failure = data.events.find(event => event.event === "token_refresh_failed" &&
      event.context.operationId === result.context.authRefreshOperationId);
    expect(failure, "match the Generate action, not an unrelated background failure").toBeTruthy();
    expect(result.context.authRefreshOperationId).toBe(failure.context.operationId);
    if (failure.context.parentOperationId) {
      expect(failure.context.parentOperationId).toBe(result.context.operationId);
    } else {
      // A usage refresh can start before Generate reaches the worker. Its
      // failure belongs to the action only through an explicit joined record.
      expect(data.events.some(event => event.event === "auth_action_result" &&
        event.context.operationId === result.context.operationId &&
        event.context.resultStatus === "refresh_joined" &&
        event.context.authRefreshOperationId === failure.context.operationId)).toBe(true);
    }
    expect(data.events.some(event => event.event === "token_refresh_failed" &&
      event.context.entryPoint === "scheduled_refresh" && event.context.operationId !== failure.context.operationId)).toBe(true);
    expect(result.context.generationAttemptId).toBe(flow.requests[0].body.generationAttemptId);
    expect(data.events.some(event => ["blocked", "recovered"].includes(event.context.resultStatus))).toBe(false);
    expect(data.generationRequests).toHaveLength(1);
    expect(data.photos).toBe(1);
  } finally { flow.releaseAuth(); await flow.close(); }
});

test("unavailable telemetry cannot change auth, Generate output or retained photos", async () => {
  test.setTimeout(90000);
  const flow = await authJourney({ forceFirstGenerate401: true });
  try {
    flow.reconnect();
    const generationStatuses = [];
    flow.context.on("response", response => { if (response.url().endsWith("/api/generate")) generationStatuses.push(response.status()); });
    await flow.context.route("https://autolister.app/api/events/track", route => route.abort("internetdisconnected"));
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    // CI caught the normal usage refresh winning before Generate. Complete it
    // explicitly, then require the selected API rejection and identical replay.
    await flow.worker.evaluate(() => refreshTokenWithRetry(1, { entryPoint: "usage_count" }));
    expect(await flow.worker.evaluate(() => getStoredSession().then(session => session.access_token))).not.toBe(flow.session.access_token);
    await flow.controller.locator("#quickvint-gen-btn").click();
    await expect(flow.controller.locator('[data-testid="title--input"]')).toHaveValue("Item 1", { timeout: 35000 });
    expect(flow.requests).toHaveLength(2);
    expect(generationStatuses).toEqual([401, 200]);
    expect(flow.requests[1].id).toBe(flow.requests[0].id);
    expect(flow.requests[1].rawBody).toBe(flow.requests[0].rawBody);
    await expect(flow.controller.locator('[data-testid="media-upload-grid"] img')).toHaveCount(1);
    await expect(flow.controller.getByRole("button", { name: /Sign in to enable AI Tools/ })).toHaveCount(0);
  } finally { await flow.close(); }
});

test("an auth-blocked uncertain replay records the generation ID from the saved HTTP payload", async ({}, testInfo) => {
  test.setTimeout(90000);
  const flow = await authJourney({ loseFirstResponses: 2 });
  try {
    await flow.controller.locator("#quickvint-gen-btn").click();
    await expect.poll(() => flow.requests.length).toBe(2);
    await expect(flow.controller.locator("#quickvint-gen-btn")).toBeEnabled();
    await flow.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), flow.session);
    await flow.controller.locator("#quickvint-gen-btn").click();
    await expect(flow.controller.locator("#quickvint-gen-btn")).toHaveText(/Waiting for connection/, { timeout: 35000 });
    const data = await evidence(testInfo, flow, "uncertain-replay-blocked");
    expect(flow.requests).toHaveLength(3);
    expect(flow.requests[2].id).toBe(flow.requests[0].id);
    expect(flow.requests[2].rawBody).toBe(flow.requests[0].rawBody);
    const result = data.events.find(event => event.event === "auth_action_result" && event.context.resultStatus === "blocked");
    expect(result.context.generationAttemptId).toBe(flow.requests[2].body.generationAttemptId);
    const failure = data.events.find(event => event.event === "generate_error" && event.context.statusCode === 401);
    expect(failure.context.parentOperationId).toBe(result.context.operationId);
    flow.reconnect();
    await expect(flow.controller.locator('[data-testid="title--input"]')).not.toHaveValue("");
    await waitForAuthResult(flow, "recovered");
    const recovered = await evidence(testInfo, flow, "uncertain-replay-recovered");
    const recovery = recovered.events.find(event => event.event === "auth_action_result" && event.context.resultStatus === "recovered");
    expect(recovery.context.operationId).toBe(result.context.operationId);
    expect(recovery.context.generationAttemptId).toBe(flow.requests[3].body.generationAttemptId);
    expect(recovered.generationRequests).toHaveLength(4);
    expect(recovered.photos).toBe(1);
  } finally { await flow.close(); }
});

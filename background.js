// --- IMPORTS & INITIALIZATION ---
importScripts("lib/batch-credits.js", "lib/draft-cache.js", "lib/batch-preview-store.js", "lib/guest-checkout.js", "lib/supabase.js", "lib/telemetry-registry.js", "lib/telemetry-core.js", "lib/telemetry-client.js", "lib/telemetry-background.js", "lib/telemetry-flow.js", "lib/auth-session-observer.js");

// Observation only: one bounded pending failure, independent of auth decisions.
const AUTH_SESSION_OBSERVATION_KEY = "autolisterAuthSessionObservation";
const authSessionObserver = AutoListerAuthSessions.createObserver({
  load: async () => (await chrome.storage.local.get(AUTH_SESSION_OBSERVATION_KEY))[AUTH_SESSION_OBSERVATION_KEY],
  save: value => chrome.storage.local.set({ [AUTH_SESSION_OBSERVATION_KEY]: value }),
  clientInfo: async () => {
    const safe = AutoListerTelemetry.sanitize?.({ analyticsClientId: await getAnalyticsClientId(),
      extensionVersion: chrome.runtime.getManifest().version }) || {};
    return { clientId: safe.analyticsClientId, version: safe.extensionVersion };
  },
  emitOriginal: async (original, owner, authResumeId) =>
    AutoListerBackgroundTelemetry.accept(structuredClone(original), owner, true, false, true, authResumeId),
  resumeOriginals: (owner, reference) => AutoListerBackgroundTelemetry.resumeAuthOriginals(owner, reference),
  emit: async (outcome, owner) => {
    AutoListerTelemetry.setAccount(owner);
    const prepared = AutoListerTelemetry.prepare("auth_session_result", outcome.context, "extension_background");
    prepared.event.id = outcome.id;
    prepared.event.occurredAt = outcome.occurredAt;
    return AutoListerBackgroundTelemetry.accept(prepared.event, owner, true, false);
  },
});
function observeAuthSession(event, owner) {
  try {
    if (event.event === "token_refresh_success" && !event.context.operationId) event.context.operationId = crypto.randomUUID();
    const context = globalThis.AutoListerTelemetry?.sanitize?.(event.context) || {
      operationId: event.context?.operationId, entryPoint: event.context?.entryPoint,
      reason: event.context?.reason,
    };
    void authSessionObserver.observe({ ...event, context }, owner);
  } catch { /* Observation cannot fail or delay authentication. */ }
}
let interactiveAuthObservations = 0;
let interactiveAuthObservation;
async function observeInteractiveAuth(work) {
  const observation = { previous: interactiveAuthObservation, renewals: [], settled: false, failed: false };
  interactiveAuthObservation = observation;
  interactiveAuthObservations++;
  try {
    const result = await work();
    observation.failed = Boolean(result?.error || !result?.data?.session);
    return result;
  } catch (error) {
    observation.failed = true;
    throw error;
  } finally {
    observation.settled = true;
    interactiveAuthObservations--;
    while (interactiveAuthObservation?.settled) interactiveAuthObservation = interactiveAuthObservation.previous;
    if (observation.failed) for (const renewal of observation.renewals) observeAuthSession(renewal.event, renewal.owner);
  }
}
void chrome.storage.local.get("supabaseSession").then(({ supabaseSession }) =>
  authSessionObserver.resume(supabaseSession?.user?.id)).catch(() => {});

const ANALYTICS_CLIENT_ID_KEY = "analyticsClientId";
const ACCOUNT_EMAIL_STORAGE_KEY = "accountEmail";
const USER_USAGE_SNAPSHOT_STORAGE_KEY = "quickvintUserUsageSnapshot";
const BATCH_RECOVERY_STORAGE_KEY = "quickvintBatchRecovery";
const BATCH_CHECKOUT_KEY = "quickvintBatchCheckout";
const BATCH_GENERATION_REQUEST_KEY = "quickvintBatchGenerationRequest";
const BATCH_REVIEW_STORAGE_KEY = "quickvintBatchReviews";
const BATCH_RECOVERY_TTL_MS = 6 * 60 * 60 * 1000;
let batchGenerationRequestQueue = Promise.resolve();
let batchReviewQueue = Promise.resolve();
let batchCheckpointQueue = Promise.resolve();
let batchRecoveryQueue = Promise.resolve();
let batchRecoveryControlQueue = Promise.resolve();
let tabJobAdmissionQueue = Promise.resolve();
let batchStopEpoch = 0;
let analyticsClientIdPromise;

function createAnalyticsClientId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `cid_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

async function getAnalyticsClientId() {
  if (!analyticsClientIdPromise) analyticsClientIdPromise = (async () => {
    const data = await chrome.storage.local.get(ANALYTICS_CLIENT_ID_KEY);
    if (data[ANALYTICS_CLIENT_ID_KEY]) return data[ANALYTICS_CLIENT_ID_KEY];
    const analyticsClientId = createAnalyticsClientId();
    await chrome.storage.local.set({ [ANALYTICS_CLIENT_ID_KEY]: analyticsClientId });
    return analyticsClientId;
  })().catch((error) => { analyticsClientIdPromise = null; throw error; });
  return analyticsClientIdPromise;
}

function normalizeEmail(email) {
  return typeof email === "string" && email.includes("@")
    ? email.trim().toLowerCase()
    : "";
}

async function setAutolisterUninstallUrl() {
  const extensionVersion = chrome.runtime.getManifest().version;
  const analyticsClientId = await getAnalyticsClientId();
  const session = await getStoredSession();
  const params = new URLSearchParams({
    version: extensionVersion,
    cid: analyticsClientId,
  });
  if (session?.user?.id) {
    params.set("uid", session.user.id);
  }
  const uninstallUrl = `https://autolister.app/uninstall?${params.toString()}`;

  chrome.runtime.setUninstallURL(uninstallUrl, () => {
    if (chrome.runtime.lastError) {
      console.warn(
        "Failed to set AutoLister uninstall URL:",
        chrome.runtime.lastError.message,
      );
    }
  });
}

// Use the same markets for first run and the listing content script.
function vintedMatches() {
  return chrome.runtime.getManifest().content_scripts.find(script => script.js.includes("content.js")).matches;
}

function vintedPage(url) {
  let page;
  try { page = new URL(url); } catch { return null; }
  if (page.protocol !== "https:" || page.port || page.username || page.password) return null;
  const pattern = "*://*." + page.hostname.replace(/^www\./, "") + "/*";
  return vintedMatches().includes(pattern) ? page : null;
}

function localVintedHost() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const europeanMarkets = {
    Vienna: "at", Brussels: "be", Prague: "cz", Berlin: "de", Busingen: "de",
    Copenhagen: "dk", Madrid: "es", Helsinki: "fi", Paris: "fr", Athens: "gr",
    Zagreb: "hr", Budapest: "hu", Dublin: "ie", Rome: "it", Vilnius: "lt",
    Luxembourg: "lu", Amsterdam: "nl", Lisbon: "pt", Bucharest: "ro", Warsaw: "pl",
    Stockholm: "se", Bratislava: "sk", London: "co.uk",
  };
  let market;
  if (zone.startsWith("Europe/")) market = europeanMarkets[zone.slice(7)];
  else if (zone.startsWith("Australia/")) market = "com.au";
  else if (/^America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Adak|Juneau|Sitka|Nome|Yakutat|Metlakatla|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)$/.test(zone) || zone === "Pacific/Honolulu") market = "com";
  else if (zone === "Atlantic/Canary" || zone === "Africa/Ceuta") market = "es";
  else if (zone === "Atlantic/Azores" || zone === "Atlantic/Madeira") market = "pt";
  if (!market) {
    try {
      const locale = new Intl.Locale(navigator.language || "en");
      const region = locale.region || (locale.language === "pt" ? "PT" : locale.maximize().region);
      market = region === "GB" ? "co.uk" : region === "AU" ? "com.au" : region?.toLowerCase();
    } catch { market = "com"; }
  }
  return vintedPage("https://www.vinted." + market)?.hostname || "www.vinted.com";
}

async function openFirstListing() {
  let host;
  try {
    const tabs = await chrome.tabs.query({ url: vintedMatches(), windowType: "normal" });
    for (const tab of tabs) {
      const page = vintedPage(tab.url);
      if (!page) continue;
      host = page.hostname;
      if (tab.active) break;
    }
  } catch { /* Tab access can be restricted by the browser. */ }
  // Never navigate an existing tab, which might already contain a draft.
  return chrome.tabs.create({ url: "https://" + (host || localVintedHost()) + "/items/new" });
}

chrome.runtime.onInstalled.addListener((details) => {
  setAutolisterUninstallUrl().catch(() => {});
  if (details.reason === "install") return openFirstListing().catch(() => {});
});

setAutolisterUninstallUrl().catch(() => {});

// --- CONSTANTS ---
const SUPABASE_URL = "https://jqloiovdwjaornnfvmyu.supabase.co";
const SUPABASE_ANON_KEY =
  "sb_publishable_bMOM9asa8-6UQtk8g9ZHBg_-bSjuJDW";
const API_BASE = "https://autolister.app";
function getTelemetryEndpoint() { return `${API_BASE}/api/events/track`; }
const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000; // 5 minutes
const MIN_REFRESH_DELAY_MS = 60 * 1000; // 1 minute
const FREE_LIFETIME_LIMIT = 1;
const CHECKOUT_TIERS = new Set(["starter", "pro", "business"]);
const PAID_BILLING_STATUSES = new Set([
  "active",
  "trialing",
  "canceling",
  "past_due",
  "unpaid",
]);
const CURRENT_TIER_LIMITS = {
  free: { daily: FREE_LIFETIME_LIMIT, monthly: FREE_LIFETIME_LIMIT },
  starter: { daily: 10, monthly: 75 },
  pro: { daily: 25, monthly: 250 },
  business: { daily: 60, monthly: 600 },
};
const LEGACY_TIER_LIMITS = {
  free: CURRENT_TIER_LIMITS.free,
  starter: { daily: 15, monthly: 300 },
  pro: { daily: 40, monthly: 800 },
  business: { daily: null, monthly: 1500 },
};
const BATCH_ITEM_REVIEW_SETTLE_MS = 900;
const SUPPORTED_LANGUAGE_CODES = new Set([
  "en", "fr", "cz", "da", "nl", "de", "el", "hr", "fi", "hu",
  "it", "lt", "pl", "pt", "ro", "es", "sk", "sv",
]);

// --- STATE ---
// Bound auth network I/O, including the response body, before Chrome's
// service-worker fetch deadline. Other Supabase and product requests retain
// their existing transport. Abort the actual fetch rather than abandoning it.
async function boundedSupabaseFetch(input, options) {
  const url = new URL(typeof input === "string" ? input : input?.url || String(input));
  if (url.origin !== SUPABASE_URL || !url.pathname.startsWith("/auth/v1/")) {
    return fetch(input, options);
  }
  const controller = new AbortController();
  const callerSignal = options?.signal || input?.signal;
  const forwardAbort = () => controller.abort(callerSignal.reason);
  if (callerSignal?.aborted) forwardAbort();
  else callerSignal?.addEventListener("abort", forwardAbort, { once: true });
  const timeout = setTimeout(() => controller.abort(Object.assign(
    new Error("Authentication request timed out"), { name: "AbortError" },
  )), 20000);
  try {
    const response = await fetch(input, { ...options, signal: controller.signal });
    const body = await response.arrayBuffer();
    const complete = new Response(body.byteLength ? body : null, {
      status: response.status, statusText: response.statusText, headers: response.headers,
    });
    for (const key of ["url", "redirected", "type"])
      Object.defineProperty(complete, key, { value: response[key] });
    return complete;
  } finally {
    clearTimeout(timeout);
    callerSignal?.removeEventListener("abort", forwardAbort);
  }
}
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: { fetch: boundedSupabaseFetch },
  // Background renewal is scheduled below and shared by credential requests.
  // A separate SDK timer can rotate while the coordinator restores old tokens.
  auth: { autoRefreshToken: false },
});
let tokenRefreshPromise = null;
let tokenRefreshTimeout = null;
let requestedSignOuts = 0;
let activeTabJob = null;

// Guest drafts are never cached. The worker admits one tab at a time and
// retains just the receipt and its handoff state across worker restarts.
let firstDraftRequest;
let firstDraftClaim;
const firstDraftUrl = API_BASE + "/api/first-draft";
const validReceipt = value => typeof value === "string" &&
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);

function firstDraftSender(sender) {
  if (sender?.id !== chrome.runtime.id || sender.frameId !== 0 ||
      !Number.isInteger(sender.tab?.id) || sender.tab.id < 0) return false;
  const page = vintedPage(sender.url);
  const tab = vintedPage(sender.tab.url);
  return !!page && !!tab && page.origin === tab.origin && (!sender.origin || sender.origin === page.origin) &&
    /^\/items\/new\/?$/.test(page.pathname) && /^\/items\/new\/?$/.test(tab.pathname);
}

function firstDraftPhoto(value) {
  return typeof value === "string" && value.length >= 16 && value.length <= 3200000 &&
    value.length % 4 === 0 && value.startsWith("/9j/") &&
    /^[a-zA-Z0-9+/]+={0,2}$/.test(value) && atob(value.slice(-8)).endsWith("\xff\xd9");
}

async function batchPreviewRequest(message, sender) {
  if (!firstDraftSender(sender)) return { ok: false, error: "invalid_sender" };
  if (message.type !== "BATCH_PREVIEW_CLEAR") {
    const saved = (await chrome.storage.local.get(BATCH_RECOVERY_STORAGE_KEY))[BATCH_RECOVERY_STORAGE_KEY];
    if (activeTabJob || (saved?.status === "running" && saved.expiresAt > Date.now()))
      return { ok: false, error: "batch_running" };
  }
  return batchPreviewStore.handle(message, sender.tab.id, new URL(sender.url).origin);
}

function firstDraftPreferences(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return undefined;
  const preferences = {};
  for (const key of ["titleLanguage", "descriptionLength"]) {
    if (typeof input[key] === "string") preferences[key] = input[key];
  }
  for (const key of ["useEmojis", "useHashtags", "useBulletPoints", "includeFront"]) {
    if (typeof input[key] === "boolean") preferences[key] = input[key];
  }
  return preferences;
}

let openingGuestBatch = false;
async function openGuestBatchFirstTab(message, sender) {
  const failed = error => ({ ok: false, used: false, error });
  if (!firstDraftSender(sender) || message.ownerId !== null || !validReceipt(message.revision))
    return failed("invalid_request");
  if (openingGuestBatch || firstDraftRequest) return failed("batch_running");
  openingGuestBatch = true;
  try {
    const request = { type: "BATCH_PREVIEW_LOAD", revision: message.revision, ownerId: null };
    const eligible = async () => {
      const { firstDraftReceipt, supabaseSession } = await chrome.storage.local.get(["firstDraftReceipt", "supabaseSession"]);
      return !firstDraftReceipt && !supabaseSession?.access_token && !firstDraftRequest;
    };
    if (!await eligible()) return failed("guest_unavailable");
    const preview = await batchPreviewRequest(request, sender);
    if (!preview.ok || !preview.groups?.length) return failed(preview.error || "preview_changed");
    const tab = await createBatchWorkTab({ sourceTabId: sender.tab.id });
    await waitForBatchTabReady(tab.id);
    // Both tabs can navigate, sign in, or change the grouping while the
    // marketplace loads. Revalidate before handing off any photo bytes.
    const [source, target] = await Promise.all([getTabIfPresent(sender.tab.id), getTabIfPresent(tab.id)]);
    if (!source || !target || !firstDraftSender({ ...sender, tab: source }) ||
        !firstDraftSender({ ...sender, tab: target })) return failed("listing_changed");
    const latest = await batchPreviewRequest(request, sender);
    if (!latest.ok || !latest.groups?.length) return failed(latest.error || "preview_changed");
    if (!await eligible()) return failed("guest_unavailable");
    if (!(await sendTabMessage(tab.id, { type: "BATCH_EMPTY_TAB" }))?.ok) return failed("listing_changed");
    // A disconnected reply can still mean the free listing was used.
    // Never dispatch a second generation automatically.
    const result = await sendTabMessage(tab.id, { type: "GUEST_BATCH_FIRST_ITEM", group: latest.groups[0] });
    if (typeof result?.ok !== "boolean") return failed("result_unknown");
    return { ok: result.ok, used: result.used === true, ...(result.error ? { error: result.error } : {}) };
  } catch {
    return failed("result_unknown");
  } finally {
    openingGuestBatch = false;
  }
}

async function createFirstDraft({ photos, language, preferences }, sender) {
  const failed = { ok: false, status: 503 };
  const limited = { ok: false, status: 429 };
  const used = { ...limited, used: true };
  const signedIn = { ok: false, status: 401 };
  if (!firstDraftSender(sender) || !SUPPORTED_LANGUAGE_CODES.has(language) ||
      !Array.isArray(photos) || !photos.length || photos.length > 10 ||
      !photos.every(firstDraftPhoto) || photos.reduce((sum, photo) => sum + photo.length, 0) > 3200000)
    return failed;
  if (firstDraftRequest) return limited;
  const request = firstDraftRequest = { interrupted: false };
  // While the streamed response is open, recheck the account before the
  // worker goes idle. Never keep a timer alive after the request finishes.
  const checkSession = setInterval(async () => {
    try {
      if ((await getStoredSession())?.access_token) request.interrupted = true;
    } catch { request.interrupted = true; }
  }, 20000);
  try {
    const { supabaseSession, firstDraftReceipt } = await chrome.storage.local.get(["supabaseSession", "firstDraftReceipt"]);
    if (supabaseSession?.access_token) return signedIn;
    if (firstDraftReceipt) return used;
    const response = await fetch(firstDraftUrl, {
      method: "POST", cache: "no-store", credentials: "omit", redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photos, language, preferences: firstDraftPreferences(preferences) }),
      signal: AbortSignal.timeout(120000),
    });
    if (response.status === 429) {
      const reason = await response.json().catch(() => null);
      return reason?.used === true ? used : limited;
    }
    if (!response.ok) return failed;
    const { title, description, receipt, front, trackingId } = await response.json();
    if (!validReceipt(receipt) || typeof title !== "string" || !title.trim() || title.length > 200 ||
        typeof description !== "string" || !description.trim() || description.length > 2400) return failed;
    // Do not hand a late guest result to an account selected in another tab.
    const changed = (await getStoredSession())?.access_token || request.interrupted;
    await chrome.storage.local.set({ firstDraftReceipt: changed ? { settled: true } : { receipt } });
    if (changed) return signedIn;
    return {
      ok: true, title, description,
      ...(validReceipt(trackingId) && trackingId !== receipt ? { trackingId } : {}),
      ...(firstDraftPhoto(front) && front.length <= 2700000 ? { front } : {}),
    };
  } finally {
    clearInterval(checkSession);
    firstDraftRequest = null;
  }
}

async function settleFirstDraft(session) {
  const owner = session?.user?.id;
  if (!owner || !session.access_token) return true;
  if (firstDraftRequest) firstDraftRequest.interrupted = true;
  if (firstDraftClaim) {
    if (firstDraftClaim.owner === owner) return firstDraftClaim.promise;
    await firstDraftClaim.promise;
    return settleFirstDraft(session);
  }
  const promise = claimFirstDraft(owner).catch(() => false).finally(() => { firstDraftClaim = null; });
  firstDraftClaim = { owner, promise };
  return promise;
}

async function claimFirstDraft(owner) {
  const { firstDraftReceipt: record, supabaseSession } = await chrome.storage.local.get(["firstDraftReceipt", "supabaseSession"]);
  if (!record || record.settled || (record.owner && record.owner !== owner)) return true;
  if (!validReceipt(record.receipt)) return false;
  const { receipt } = record;
  // Bind before the network call. Retry only for the account that first signed in.
  if (!record.owner) await chrome.storage.local.set({ firstDraftReceipt: { receipt, owner } });
  if (supabaseSession?.user?.id !== owner) return false;
  for (let attempt = 0; attempt < 2; attempt++) {
    const current = await ensureValidToken({}, {
      expectedUserId: owner, allowUsable: true, forceRefresh: attempt === 1,
    });
    if (!current?.access_token || current.user?.id !== owner) return false;
    const response = await fetch(firstDraftUrl, {
      method: "POST", cache: "no-store", credentials: "omit", redirect: "error",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + current.access_token },
      body: JSON.stringify({ receipt }), signal: AbortSignal.timeout(8000),
    });
    if (response.status === 401) continue;
    if (!response.ok || typeof (await response.json()).claimed !== "boolean") return false;
    // "false" indicates an expired or previously claimed receipt. Both are terminal.
    await chrome.storage.local.set({ firstDraftReceipt: { settled: true } });
    return true;
  }
  return false;
}

// Include callback.html's direct session write, even if its acknowledgement
// message is interrupted or another account signs in before profile loading.
chrome.storage.onChanged?.addListener((changes, area) => {
  const change = changes.supabaseSession;
  if (area !== "local" || !change || change.newValue?.user?.id === change.oldValue?.user?.id) return;
  void chrome.storage.session?.remove(BATCH_CHECKOUT_KEY);
  if (change.newValue?.access_token) void settleFirstDraft(change.newValue);
});

// Website source data travels separately from auth. Never change the OAuth
// redirect or wait for analytics before completing sign-in.
const FIRST_TOUCH_KEY = "autolister.first_touch.v1";
const ATTRIBUTION_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;
let attributionClaimInFlight = false;
let attributionStorageQueue = Promise.resolve();

function sanitizeFirstTouch(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const source = typeof value.source === "string" ? value.source.trim().toLowerCase() : "";
  const media = ["organic_social", "paid_social", "referral", "search", "email", "direct", "unknown"];
  const captured = typeof value.capturedAt === "string" ? Date.parse(value.capturedAt) : NaN;
  if (!/^[a-z0-9][a-z0-9._-]{0,79}$/.test(source) || !media.includes(value.medium) ||
      !Number.isFinite(captured) || captured > Date.now() + 5 * 60 * 1000 ||
      captured < Date.now() - ATTRIBUTION_MAX_AGE_MS) return null;
  const slug = input => typeof input === "string"
    ? input.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || null
    : null;
  const host = typeof value.referrerHost === "string" ? value.referrerHost.trim().toLowerCase().replace(/\.$/, "") : "";
  const referrerHost = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host) &&
    !/(^|\.)(autolister\.app|localhost|local|internal)$/.test(host) ? host : null;
  const attribution = { source, medium: value.medium, campaign: slug(value.campaign), content: slug(value.content),
    capturedAt: new Date(captured).toISOString(), referrerHost };
  // Both the installed bridge and an already-open store return tab reach here.
  // The website and claim API own the page catalog. Never forward a URL.
  const { landingPageId } = value;
  if (source === "google" && value.medium === "search" &&
      (referrerHost === "google.com" || referrerHost === "www.google.com") &&
      value.campaign == null && value.content == null &&
      Number.isInteger(landingPageId) && landingPageId > 0 && landingPageId < 1000) {
    attribution.landingPageId = landingPageId;
  }
  return attribution;
}

function withAttributionStorage(task) {
  const result = attributionStorageQueue.catch(() => {}).then(task);
  attributionStorageQueue = result;
  return result;
}

function isAttributionBridgeSender(sender) {
  try {
    return new URL(sender?.url || "").origin === "https://autolister.app" &&
      (!sender.origin || sender.origin === "https://autolister.app") &&
      (sender.frameId === undefined || sender.frameId === 0);
  } catch { return false; }
}

async function captureWebsiteAttribution(raw, sender) {
  if (!isAttributionBridgeSender(sender)) return { ok: false, error: "invalid_sender" };
  const attribution = sanitizeFirstTouch(raw);
  if (!attribution) return { ok: false, error: "invalid_attribution" };
  await withAttributionStorage(async () => {
    const data = await chrome.storage.local.get(FIRST_TOUCH_KEY);
    if (sanitizeFirstTouch(data[FIRST_TOUCH_KEY]?.attribution)) return;
    await chrome.storage.local.set({ [FIRST_TOUCH_KEY]: { attribution } });
  });
  void claimStoredFirstTouch().catch(() => {});
  return { ok: true };
}

async function claimStoredFirstTouch() {
  const data = await chrome.storage.local.get([FIRST_TOUCH_KEY, "supabaseSession"]);
  const session = data.supabaseSession;
  const record = data[FIRST_TOUCH_KEY];
  if (!record) return false;
  const attribution = sanitizeFirstTouch(record.attribution);
  if (!attribution) {
    await withAttributionStorage(async () => {
      const current = (await chrome.storage.local.get(FIRST_TOUCH_KEY))[FIRST_TOUCH_KEY];
      if (JSON.stringify(current) === JSON.stringify(record)) await chrome.storage.local.remove(FIRST_TOUCH_KEY);
    });
    return false;
  }
  const userId = session?.user?.id;
  if (!userId || !session.access_token || record.claimed ||
      (record.userId && record.userId !== userId) || attributionClaimInFlight) return false;
  attributionClaimInFlight = true;
  try {
    const pending = { attribution, userId };
    const bound = await withAttributionStorage(async () => {
      const current = await chrome.storage.local.get([FIRST_TOUCH_KEY, "supabaseSession"]);
      if (current.supabaseSession?.user?.id !== userId ||
          JSON.stringify(current[FIRST_TOUCH_KEY]) !== JSON.stringify(record)) return false;
      // Bind before sending, so failures or account changes cannot assign this
      // browser source to a second account. This never changes the auth session.
      if (!record.userId) await chrome.storage.local.set({ [FIRST_TOUCH_KEY]: pending });
      return true;
    });
    if (!bound) return false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(`${API_BASE}/api/attribution/claim`, {
        method: "POST", credentials: "omit", signal: controller.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ attribution }),
      });
      if (!response.ok) return false;
      await withAttributionStorage(async () => {
        const current = (await chrome.storage.local.get(FIRST_TOUCH_KEY))[FIRST_TOUCH_KEY];
        // Chrome storage can reorder object keys. Compare canonical source
        // values, rather than the serialized order of a newly created object.
        if (current?.userId === userId && !current.claimed &&
            JSON.stringify(sanitizeFirstTouch(current.attribution)) === JSON.stringify(attribution)) {
          await chrome.storage.local.set({ [FIRST_TOUCH_KEY]: { ...pending, claimed: true } });
        }
      });
      return true;
    } catch { return false; }
    finally { clearTimeout(timeout); }
  } finally { attributionClaimInFlight = false; }
}

// --- SESSION & TOKEN MANAGEMENT ---

/**
 * Retrieves the Supabase session from local storage.
 * @returns {Promise<object|null>} The session object or null.
 */
async function getStoredSession() {
  const result = await chrome.storage.local.get(["supabaseSession"]);
  return result.supabaseSession || null;
}

/**
 * Stores the Supabase session in local storage and schedules the next token refresh.
 * @param {object|null} session - The Supabase session object.
 */
async function setStoredSession(session, { activateGuest = false, checkoutEmail } = {}) {
  const values = { supabaseSession: session };
  if (activateGuest && session?.user?.is_anonymous) {
    values[ACCOUNT_EMAIL_STORAGE_KEY] = null;
    // Popup display only. Never use Stripe's unverified address for auth,
    // account recovery, a billing portal, or the user's verified profile.
    values.guestCheckoutIdentity = checkoutEmail ? { ownerId: session.user.id, email: checkoutEmail } : null;
    values.userProfile = null;
    values[USER_USAGE_SNAPSHOT_STORAGE_KEY] = null;
  }
  const email = session?.user?.is_anonymous ? null : normalizeEmail(session?.user?.email);
  if (email) values[ACCOUNT_EMAIL_STORAGE_KEY] = email;
  await chrome.storage.local.set(values);
  if (session?.expires_at) {
    scheduleTokenRefresh(session);
  }
}

/**
 * Checks if a session token is within the refresh margin.
 * @param {object} session - The Supabase session object.
 * @returns {boolean} True if the token is near expiry.
 */
function isTokenNearExpiry(session) {
  if (!session?.expires_at) return false;
  const expiresAt = session.expires_at * 1000;
  const now = Date.now();
  return expiresAt <= now + TOKEN_REFRESH_MARGIN_MS;
}

/**
 * Schedules a token refresh before the current token expires.
 * @param {object} session - The Supabase session object.
 */
function scheduleTokenRefresh(session) {
  if (tokenRefreshTimeout) clearTimeout(tokenRefreshTimeout);
  if (!session?.expires_at) return;

  const expiresAt = session.expires_at * 1000;
  const now = Date.now();
  const refreshIn = expiresAt - now - TOKEN_REFRESH_MARGIN_MS;

  const timeout = Math.max(refreshIn, MIN_REFRESH_DELAY_MS);
  tokenRefreshTimeout = setTimeout(() => refreshTokenWithRetry(3, { entryPoint: "scheduled_refresh" }), timeout);
}

/**
 * Refreshes the authentication token with exponential backoff retry logic.
 * @returns {Promise<object|null>} The new session object or null on failure.
 */
let tokenRefreshDiagnostic;
function isRejectedRefreshSession(error) {
  return error?.name === "AuthSessionMissingError" ||
    ["refresh_token_not_found", "refresh_token_already_used", "session_not_found", "session_expired"].includes(error?.code) ||
    (error?.status === 400 && /Invalid Refresh Token|refresh_token_not_found/i.test(error.message || ""));
}
async function refreshTokenWithRetry(maxRetries = 3, diagnostic = {}) {
  if (tokenRefreshPromise) {
    diagnostic.authRefreshOperationId = tokenRefreshDiagnostic?.operationId;
    observeAuthAction(diagnostic, "refresh_joined");
    return tokenRefreshPromise;
  }
  const telemetryOperation = crypto.randomUUID();
  tokenRefreshDiagnostic = { operationId: telemetryOperation };
  diagnostic.authRefreshOperationId = telemetryOperation;
  const trackRefresh = (event, context = {}) => {
    // Prepare a failure once so its bounded journal and normal queue refer to
    // the same real event. Auth work never awaits diagnostic storage or I/O.
    if (tokenRefreshDiagnostic?.ownerId && ["token_refresh_failed", "token_refresh_expired"].includes(event)) {
      try {
        const owner = tokenRefreshDiagnostic?.ownerId;
        AutoListerTelemetry.setAccount(owner);
        const prepared = AutoListerTelemetry.prepare(event, {
          operationId: telemetryOperation, entryPoint: diagnostic.entryPoint || "unspecified",
          parentOperationId: diagnostic.parentOperationId, target: diagnostic.target,
          navigatorOnline: globalThis.navigator?.onLine, ...context,
        }, "extension_background");
        observeAuthSession(prepared.event, owner);
        void AutoListerBackgroundTelemetry.accept(prepared.event, owner, prepared.critical, false).catch(() => {});
        return;
      } catch { /* Fall through to the existing fail-open telemetry path. */ }
    }
    observeAuthSession({ event, id: `${telemetryOperation}:${event}`, context: {
      operationId: telemetryOperation, entryPoint: diagnostic.entryPoint || "unspecified",
      navigatorOnline: globalThis.navigator?.onLine,
      ...context,
    } }, tokenRefreshDiagnostic?.ownerId);
    void globalThis.AutoListerTelemetry?.track(event, {
    operationId: telemetryOperation, entryPoint: diagnostic.entryPoint || "unspecified",
    parentOperationId: diagnostic.parentOperationId, target: diagnostic.target,
    navigatorOnline: globalThis.navigator?.onLine, ...context,
  }, "extension_background"); };
  const refreshStartedAt = Date.now();
  let retryAfterFailure = false;
  let rejectionConfirmed = false;
  let refreshPhase = "load_session";
  const refreshErrorContext = (error) => ({
    stage: "authenticating",
    phase: refreshPhase,
    elapsedMs: Date.now() - refreshStartedAt,
    errorCode: error?.code || "REFRESH_RETRIES_EXHAUSTED",
    errorName: error?.name,
    message: error?.message,
    stack: error?.stack,
    statusCode: error?.status,
  });
  tokenRefreshPromise = (async () => {
    let lastRefreshError;
    let attempts = 0;
    let renewalNeeded = true;
    try {
      const session = await getStoredSession();
      if (!session?.refresh_token) return null;
      tokenRefreshDiagnostic.ownerId = session.user?.id;
      renewalNeeded = !diagnostic.restoreOnly || isTokenNearExpiry(session);
      const sameOwner = async () => (await getStoredSession())?.user?.id === session.user?.id;
      const handleRefreshRejection = async (rejectedToken, error, attempts) => {
        const latest = await getStoredSession();
        if (!latest || latest.user?.id !== session.user?.id) return null;
        // An interactive sign-in can replace the credentials while a refresh
        // is pending, even if the user signed in to the same account.
        if (latest.refresh_token && latest.refresh_token !== session.refresh_token &&
            latest.refresh_token !== rejectedToken) {
          return latest.access_token && latest.expires_at * 1000 > Date.now() ? latest : null;
        }
        rejectionConfirmed = true;
        trackRefresh("token_refresh_expired", { ...refreshErrorContext(error), attempts });
        await handleSignOut({ clearAccountEmail: false });
        return null;
      };

      if (renewalNeeded) trackRefresh("token_refresh_start");
      refreshPhase = "restore_session";
      const restored = await supabaseClient.auth.setSession({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      });
      if (!(await sameOwner())) {
        if (restored.error) throw restored.error;
        return null;
      }
      if (restored.error) {
        if (isRejectedRefreshSession(restored.error)) {
          return await handleRefreshRejection(session.refresh_token, restored.error, attempts);
        }
        // An expired access JWT is recoverable with the refresh token. The
        // server can reject it before the local clock considers it expired.
        const accessTokenExpired = restored.error.code === "bad_jwt" &&
          restored.error.status === 403 && /token is expired/i.test(restored.error.message || "");
        if (!accessTokenExpired) throw restored.error;
      }

      // Restoring an expired JWT can already renew it. Reading the SDK
      // session also consumes its near-expiry renewal before a forced refresh,
      // so refreshSession cannot rotate twice using an outdated token.
      let restoredSession = restored.data?.session;
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        attempts = attempt;
        refreshPhase = "refresh_session";
        let result;
        if (restoredSession) {
          const current = await supabaseClient.auth.getSession();
          if (!(await sameOwner())) return null;
          if (current.error) result = current;
          else {
            restoredSession = current.data?.session || restoredSession;
            if (!isTokenNearExpiry(restoredSession) &&
                (diagnostic.restoreOnly || restoredSession.access_token !== session.access_token)) {
              await setStoredSession(restoredSession);
              if (restoredSession.access_token !== session.access_token) trackRefresh("token_refresh_success");
              return restoredSession;
            }
          }
        }
        // SDK session reads can renew too. Their transient failures belong
        // to the existing retry loop, with the same rejection safeguards.
        const refreshToken = restoredSession?.refresh_token || session.refresh_token;
        const { data, error } = result || await supabaseClient.auth.refreshSession({
          refresh_token: refreshToken,
        });
        if (!(await sameOwner())) {
          if (error) throw error;
          return null;
        }

        if (!error && data.session) {
          refreshPhase = "persist_session";
          await setStoredSession(data.session);
          trackRefresh("token_refresh_success");
          return data.session;
        }

        lastRefreshError = error;
        console.warn(`Token refresh attempt ${attempt} failed:`, error?.message);
        if (isRejectedRefreshSession(error)) {
          return await handleRefreshRejection(refreshToken, error, attempts);
        }

        if (attempt < maxRetries) {
          await new Promise((res) => setTimeout(res, 1000 * 2 ** attempt));
        }
      }
      retryAfterFailure = true;
      trackRefresh("token_refresh_failed", { ...refreshErrorContext(lastRefreshError), reason: "retries_exhausted", attempts });
      console.error("Token refresh failed after all retries.");
      return null;
    } catch (error) {
      retryAfterFailure = !rejectionConfirmed;
      if (renewalNeeded) trackRefresh("token_refresh_failed", { ...refreshErrorContext(error), reason: "refresh_exception", attempts });
      console.error("Unexpected error during token refresh:", error);
      return null;
    }
  })();

  try {
    return await tokenRefreshPromise;
  } finally {
    // Keep no-click recovery after a transient failure. Reuse the existing
    // scheduler and its one-minute floor, using only the current owner's session.
    if (retryAfterFailure && tokenRefreshDiagnostic?.ownerId) {
      try {
        const latest = await getStoredSession();
        if (!requestedSignOuts && latest?.user?.id === tokenRefreshDiagnostic.ownerId &&
            latest.refresh_token && latest.expires_at) scheduleTokenRefresh(latest);
      } catch (error) {
        console.warn("Unable to reschedule token refresh:", error);
      }
    }
    tokenRefreshPromise = null;
    tokenRefreshDiagnostic = null;
  }
}

/**
 * Ensures the current session token is valid, refreshing it if necessary.
 * @returns {Promise<object|null>} A valid session object or null.
 */
async function ensureValidToken(diagnostic = {}, options = {}) {
  const session = await getStoredSession();
  if (!session) return null;
  diagnostic.ownerId = session.user?.id;
  if (options.expectedUserId && session.user?.id !== options.expectedUserId) {
    diagnostic.accountChanged = true;
    return null;
  }

  if (options.allowUsable && !options.forceRefresh && session.access_token &&
      session.expires_at * 1000 > Date.now() + 30000) {
    if (isTokenNearExpiry(session)) void refreshTokenWithRetry(3, diagnostic);
    return session;
  }
  if (options.forceRefresh || isTokenNearExpiry(session)) {
    let renewed = await refreshTokenWithRetry(3, diagnostic);
    // A forced API-401 retry can join startup's restore-only operation.
    // Restoring the unchanged rejected token does not satisfy that retry.
    if (options.forceRefresh && renewed?.access_token === session.access_token) {
      renewed = await refreshTokenWithRetry(3, diagnostic);
    }
    const current = await getStoredSession();
    if (current && current.user?.id !== diagnostic.ownerId) {
      diagnostic.accountChanged = true;
      return null;
    }
    if (!current) return null;
    if (renewed) return renewed;
    if (!options.allowUsable) return current;
    // A failed renewal is not a rejected session. Never hand Generate an
    // expired token, or the token its API request already rejected.
    diagnostic.renewalPending = Boolean(current.refresh_token);
    return null;
  }
  return session;
}

function authRequestDiagnostic(message, entryPoint) {
  const context = message?.authContext;
  const parentOperationId = typeof context?.operationId === "string" && /^[a-z\d_-]{1,120}$/i.test(context.operationId)
    ? context.operationId : undefined;
  const target = ["generate", "phone_session_open", "offer_claim", "offer_dismiss"].includes(context?.entryPoint)
    ? context.entryPoint : undefined;
  return { entryPoint, ...(parentOperationId && target ? { parentOperationId, target } : {}) };
}

function observeAuthAction(diagnostic, resultStatus) {
  if (!diagnostic.parentOperationId || !diagnostic.authRefreshOperationId) return;
  try {
    void globalThis.AutoListerTelemetry?.track("auth_action_result", {
      operationId: diagnostic.parentOperationId, authRefreshOperationId: diagnostic.authRefreshOperationId,
      entryPoint: diagnostic.target, resultStatus,
    }, "extension_background", false, diagnostic.ownerId || null);
  } catch { /* This observation cannot change the credential response. */ }
}

/**
 * Creates a Supabase client instance with the user's access token.
 * @param {string} accessToken
 * @returns {object} A Supabase client instance.
 */
function createAuthenticatedClient(accessToken) {
  if (!accessToken) {
    throw new Error("Access token is required.");
  }
  return supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

function normalizeTier(tier) {
  const map = {
    unlimited_monthly: "starter",
    unlimited_annual: "starter",
    starter: "starter",
    pro: "pro",
    business: "business",
    free: "free",
  };

  return map[tier] || "free";
}

function getUsageLimits(profile) {
  const tier =
    PAID_BILLING_STATUSES.has(profile?.subscription_status)
      ? normalizeTier(profile?.subscription_tier)
      : "free";
  const source =
    tier !== "free" && profile?.is_legacy_plan
      ? LEGACY_TIER_LIMITS
      : CURRENT_TIER_LIMITS;

  const baseLimits = source[tier] || CURRENT_TIER_LIMITS.free;
  const hasActiveCustomLimits = Boolean(
    profile?.custom_limit_expires_at &&
      new Date(profile.custom_limit_expires_at) > new Date(),
  );
  const customDaily =
    hasActiveCustomLimits && Number(profile?.custom_daily_limit) > 0
      ? Number(profile.custom_daily_limit)
      : null;
  const customMonthly =
    hasActiveCustomLimits && Number(profile?.custom_monthly_limit) > 0
      ? Number(profile.custom_monthly_limit)
      : null;

  return {
    tier,
    isLegacy: tier !== "free" && Boolean(profile?.is_legacy_plan),
    isCustomPlan: tier !== "free" && hasActiveCustomLimits,
    limits: {
      ...baseLimits,
      ...(profile?.seller_interval && ["pro","starter"].includes(tier) ? {daily:null,monthly:tier==="starter"?(profile.seller_interval==="annual"?30:25):(profile.seller_interval==="annual"?275:250)} : {}),
      ...(customDaily !== null ? { daily: customDaily } : {}),
      ...(customMonthly !== null ? { monthly: customMonthly } : {}),
    },
  };
}

// --- DATA FETCHING & STATE SYNCHRONIZATION ---

/**
 * Fetches the user's profile and stores it in chrome.storage.local.
 * This is the single source of truth for the user's profile data.
 */
async function updateAndStoreUserProfile() {
  const session = await ensureValidToken({ entryPoint: "profile_update" });
  if (!session?.access_token) return;
  await settleFirstDraft(session);
  void claimStoredFirstTouch().catch(() => {});

  try {
    const authClient = createAuthenticatedClient(session.access_token);
    const {
      data: { user },
      error: userError,
    } = await authClient.auth.getUser();
    if (userError || !user) throw userError || new Error("User not found.");

    const anonymous = session.user?.is_anonymous === true;
    const { data: profile, error: profileError } = await authClient
      .from("profiles")
      .select(
        (anonymous ? "" : "email, ") + "subscription_status, api_calls_this_month, subscription_tier, current_period_end, is_legacy_plan, free_trial_limit, seller_interval, seller_reset_at, free_lifetime_generations_used, pack_credits, custom_daily_limit, custom_monthly_limit, custom_limit_expires_at",
      )
      .eq("id", user.id)
      .single();

    if (profileError) throw profileError;

    if ((await getStoredSession())?.user?.id !== session.user?.id || (anonymous && session.user.id !== user.id)) return;
    if (anonymous && profile) delete profile.email;
    const accountEmail = anonymous ? null : normalizeEmail(user.email) || normalizeEmail(profile?.email);
    await chrome.storage.local.set({
      userProfile: profile,
      ...(accountEmail ? { [ACCOUNT_EMAIL_STORAGE_KEY]: accountEmail } : {}),
    });
    await setAutolisterUninstallUrl();
  } catch (error) {
    console.error("Failed to update and store user profile:", error);
  }
}

/**
 * Fetches current usage, current limits, and available top-up credits.
 * @returns {Promise<object>}
 */
async function fetchUserUsageCount() {
  const session = await ensureValidToken({ entryPoint: "usage_count" });
  await settleFirstDraft(session);
  if (!session?.access_token) {
    return {
      daily: 0,
      monthly: 0,
      tier: "free",
      isLegacy: false,
      limits: CURRENT_TIER_LIMITS.free,
      freeLifetimeUsed: 0,
      freeLifetimeLimit: FREE_LIFETIME_LIMIT,
      packCredits: 0,
    };
  }

  try {
    const authClient = createAuthenticatedClient(session.access_token);
    const {
      data: { user },
      error: userError,
    } = await authClient.auth.getUser();
    if (userError || !user) throw userError || new Error("User not found.");

    const { data: profile, error: profileError } = await authClient
      .from("profiles")
      .select(
        "subscription_status, subscription_tier, api_calls_this_month, current_period_end, is_legacy_plan, free_trial_limit, seller_interval, seller_reset_at, free_lifetime_generations_used, pack_credits, custom_daily_limit, custom_monthly_limit, custom_limit_expires_at",
      )
      .eq("id", user.id)
      .single();
    if (profileError) throw profileError;

    const monthly = profile?.seller_interval==="annual"&&Date.parse(profile.seller_reset_at)<=Date.now()&&Date.parse(profile.current_period_end)>Date.now()?0:
      typeof profile?.api_calls_this_month === "number"
        ? profile.api_calls_this_month
        : 0;
    const entitlement = getUsageLimits(profile);
    const freeLifetimeUsed = Math.max(
      0,
      Number(profile?.free_lifetime_generations_used || 0),
    );
    const packCredits = Math.max(0, Number(profile?.pack_credits || 0));

    const { data: limit, error: limitError } = await authClient
      .from("rate_limits")
      .select("count")
      .eq("user_id", user.id)
      .eq("window_type", "day")
      .gte("expires_at", new Date().toISOString())
      .order("count", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (limitError) throw limitError;

    const usage = {
      daily: entitlement.tier === "free" ? null : limit?.count || 0,
      monthly: entitlement.tier === "free" ? null : monthly,
      tier: entitlement.tier,
      isLegacy: entitlement.isLegacy,
      isCustomPlan: entitlement.isCustomPlan,
      limits: entitlement.limits,
      freeLifetimeUsed,
      freeLifetimeLimit: profile?.free_trial_limit ?? FREE_LIFETIME_LIMIT,
      packCredits,
      fetchedAt: Date.now(),
    };
    await chrome.storage.local.set({ [USER_USAGE_SNAPSHOT_STORAGE_KEY]: usage });
    return usage;
  } catch (error) {
    console.error("Failed to fetch user day count:", error);
    return {
      daily: 0,
      monthly: 0,
      tier: "free",
      isLegacy: false,
      limits: CURRENT_TIER_LIMITS.free,
      freeLifetimeUsed: 0,
      freeLifetimeLimit: FREE_LIFETIME_LIMIT,
      packCredits: 0,
    };
  }
}

/**
 * Signs the user out and clears all local session data.
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
async function handleSignOut({ clearAccountEmail = true } = {}) {
  if (tokenRefreshTimeout) clearTimeout(tokenRefreshTimeout);
  requestedSignOuts++;
  try {
    const { error } = await supabaseClient.auth.signOut({ scope: "local" });
    if (error) throw error;
    if (clearAccountEmail) {
      await chrome.storage.local.remove([ACCOUNT_EMAIL_STORAGE_KEY]);
    }
    return { ok: true };
  } catch (err) {
    return { error: err.message };
  } finally {
    requestedSignOuts--;
  }
}

async function getStoredCheckoutEmail(session) {
  if (session?.user?.is_anonymous) return null;
  const sessionEmail = normalizeEmail(session?.user?.email);
  if (sessionEmail) return sessionEmail;

  const stored = await chrome.storage.local.get([
    ACCOUNT_EMAIL_STORAGE_KEY,
    "userProfile",
  ]);
  return (
    normalizeEmail(stored[ACCOUNT_EMAIL_STORAGE_KEY]) ||
    normalizeEmail(stored.userProfile?.email)
  );
}

async function getBillingPortal({ email, expectedUserId }) {
  try {
    const expectedEmail = normalizeEmail(email);
    if (!expectedEmail) return null;
    const session = await ensureValidToken(
      { entryPoint: "billing_portal" },
      { allowUsable: true, expectedUserId },
    );
    if (!session?.access_token || !session.user?.id || session.user.is_anonymous ||
        normalizeEmail(session.user.email) !== expectedEmail) return null;

    const response = await fetch(`${API_BASE}/api/stripe/create-portal`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.access_token}` },
      signal: AbortSignal.timeout(7500),
    });
    if (!response.ok) return null;
    const { url } = await response.json();
    const portal = new URL(url);
    if (portal.origin !== "https://billing.stripe.com" || portal.username || portal.password) return null;
    const currentUser = (await getStoredSession())?.user;
    if (currentUser?.id !== session.user.id || normalizeEmail(currentUser.email) !== expectedEmail) return null;
    return { url: portal.href };
  } catch {
    return null;
  }
}

async function createCheckout(message = {}) {
  const session = await ensureValidToken({ entryPoint: "checkout" });
  if (message.expectedAccountId && session?.user?.id !== message.expectedAccountId) {
    return {ok:false,reason:"account_changed",error:"Account changed. Reopen pricing."};
  }
  const email = await getStoredCheckoutEmail(session);
  if (!email) {
    return {
      ok: false,
      reason: "no_checkout_email",
      error: "Please sign in again before checkout.",
    };
  }

  const checkoutType = message.checkoutType;
  const isCreditPack = checkoutType === "credit_pack";
  if (!isCreditPack && checkoutType !== "subscription") {
    return { ok: false, error: "Unsupported checkout type." };
  }

  const tier = normalizeTier(message.tier);
  if (!isCreditPack && !CHECKOUT_TIERS.has(tier)) {
    return { ok: false, error: "Unsupported plan." };
  }

  const endpoint = isCreditPack
    ? `${API_BASE}/api/stripe/create-credit-checkout`
    : `${API_BASE}/api/stripe/create-checkout`;
  const body = {
    email,
    source: message.source || "extension_background",
  };
  if (!isCreditPack) {
    body.tier = tier;
    if (tier === "pro" && message.source === "extension_paywall" && message.offerToken && !message.interval) {
      body.offerToken = message.offerToken;
    } else {
      body.interval = message.interval === "annual" ? "annual" : "monthly";
      body.catalog = "seller_v2";
    }
  } else {
    body.packId = message.packId ?? "credits_10";
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok || !payload.url) {
      return {
        ok: false,
        status: response.status,
        error: payload.error || "Unable to open the payment page.",
      };
    }

    if (message.expectedAccountId && (await getStoredSession())?.user?.id !== message.expectedAccountId)
      return {ok:false,reason:"account_changed",error:"Account changed. Reopen pricing."};
    return { ok: true, url: payload.url };
  } catch (err) {
    console.error("[Background] Checkout exception:", err);
    return {
      ok: false,
      error: "Connection issue. Please try again.",
    };
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function createBatchWorkTab(job) {
  const source = await getTabIfPresent(job.sourceTabId);
  if (!source?.url) throw new Error("The batch tab was closed. Your source photos are still saved.");
  const url = new URL(source.url);
  if (url.protocol !== "https:" || !/(^|\.)vinted\.[a-z.]+$/i.test(url.hostname) ||
      (job.checkoutOrigin && (source.pendingUrl || job.checkoutOrigin !== url.origin))) {
    throw new Error("Keep the batch tab on Vinted while listings are prepared.");
  }
  url.pathname = "/items/new";
  url.search = "";
  url.hash = "";
  const previous = await getTabIfPresent(job.lastCompletedWorkTabId);
  const anchor = previous?.windowId === source.windowId ? previous : source;
  return new Promise((resolve, reject) => {
    chrome.tabs.create({
      url: url.toString(), active: false, openerTabId: source.id,
      ...(Number.isInteger(source.windowId) ? { windowId: source.windowId } : {}),
      ...(Number.isInteger(anchor?.index) ? { index: anchor.index + 1 } : {}),
    }, (tab) => {
      const error = chrome.runtime.lastError;
      if (error || !tab?.id) {
        reject(new Error(error?.message || "Could not open a Vinted listing tab."));
        return;
      }
      resolve(tab);
    });
  });
}

function createActiveTab(url) {
  return new Promise((resolve, reject) => {
    chrome.tabs.create({ url, active: true }, (tab) => {
      const error = chrome.runtime.lastError;
      if (error || !tab?.id) {
        reject(new Error(error?.message || "Could not open Vinted edit tab."));
        return;
      }
      resolve(tab);
    });
  });
}

function waitForTabComplete(tabId, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    let done = false;
    const timeout = setTimeout(() => {
      if (done) return;
      done = true;
      chrome.tabs.onUpdated.removeListener(onUpdated);
      reject(new Error("Duplicated Vinted tab did not finish loading in time."));
    }, timeoutMs);

    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      resolve();
    };

    const onUpdated = (updatedTabId, changeInfo) => {
      if (updatedTabId === tabId && changeInfo.status === "complete") {
        finish();
      }
    };

    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.tabs.get(tabId, (tab) => {
      const error = chrome.runtime.lastError;
      if (error) {
        finish();
        return;
      }
      if (tab?.status === "complete") finish();
    });
  });
}

function sendTabMessage(tabId, message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (response) => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
        return;
      }
      resolve(response);
    });
  });
}

function getTabIfPresent(tabId) {
  return new Promise((resolve) => {
    if (!Number.isInteger(tabId)) return resolve(null);
    chrome.tabs.get(tabId, (tab) => {
      const error = chrome.runtime.lastError;
      resolve(error ? null : tab || null);
    });
  });
}

function activateTab(tabId) {
  return new Promise((resolve, reject) => {
    chrome.tabs.update(tabId, { active: true }, (tab) => {
      const error = chrome.runtime.lastError;
      if (error || !tab) reject(new Error(error?.message || "Could not open the batch tab."));
      else resolve(tab);
    });
  });
}

async function waitForBatchTabReady(tabId, timeoutMs = 30000) {
  const startedAt = Date.now();
  let lastError = null;

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await sendTabMessage(tabId, { type: "BATCH_PING" });
      if (response?.ok) return;
    } catch (err) {
      lastError = err;
    }

    await sleep(250);
  }

  throw new Error(
    lastError?.message || "Duplicated Vinted tab was not ready in time.",
  );
}

async function waitForWardrobeRewriteTabReady(tabId, itemId, timeoutMs = 30000) {
  const startedAt = Date.now();
  let lastError = null;

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await sendTabMessage(tabId, {
        type: "WARDROBE_REWRITE_PING",
        itemId,
      });
      if (response?.ok) return;
    } catch (err) {
      lastError = err;
    }

    await sleep(250);
  }

  throw new Error(lastError?.message || "Vinted edit tab was not ready in time.");
}

async function notifyBatchProgress(job, payload) {
  if (!job?.sourceTabId) return false;
  // Capture before yielding: the runner advances this job object in place.
  const message = { type: "BATCH_PROGRESS", ownerId: job.ownerId, batchId: job.batchId,
    sourceTabId: job.sourceTabId, itemIndex: job.currentItemIndex,
    generationAttemptId: job.currentGenerationAttemptId || null,
    stopRevision: Number(job.stopRevision || 0), checkpointStatus: job.status,
    discardRequested: job.discardRequested === true,
    inputSource: job.inputSource, reason: job.reason || null, createdAt: job.createdAt,
    readyItems: readyBatchItems(job), deferredItems: job.deferredItems || [],
    diagnostics: batchEvidenceContext(job), ...payload };
  const [session, records] = await Promise.all([
    getStoredSession(), chrome.storage.local.get([BATCH_RECOVERY_STORAGE_KEY, BATCH_REVIEW_STORAGE_KEY]),
  ]).catch(() => []);
  const receipt = records?.[BATCH_REVIEW_STORAGE_KEY]?.[message.batchId];
  const current = message.status === "done" && receipt?.completion?.status === "done" && Number(receipt.expiresAt) > Date.now()
    ? receipt.completion : records?.[BATCH_RECOVERY_STORAGE_KEY];
  if (session?.user?.id !== message.ownerId || !current ||
      current.ownerId !== message.ownerId || current.batchId !== message.batchId ||
      current.sourceTabId !== message.sourceTabId || current.status !== message.checkpointStatus ||
      (current.discardRequested === true) !== message.discardRequested ||
      Number(current.stopRevision || 0) !== message.stopRevision ||
      Number(current.currentItemIndex || 0) !== Number(message.itemIndex || 0) ||
      (current.currentGenerationAttemptId || null) !== message.generationAttemptId) return false;
  if (isBatchCreditPause(current) && session.user.is_anonymous && current.checkoutOrigin &&
      current.completedCount > 0 && current.completedCount < current.groups.length) {
    message.offerTopUp = await guestCheckout.canTopUp(current).catch(() => false);
  }
  if (!["done", "paused", "failed"].includes(payload.status)) {
    void globalThis.AutoListerTelemetry?.track(payload.status === "waiting" ? "batch_worker_waiting" : "batch_worker_progress", { batchId: job.batchId, generationAttemptId: job.currentGenerationAttemptId, reason: payload.reason, inputSource: job.inputSource, phase: payload.status, itemIndex: payload.itemIndex, completedCount: job.completedCount, total: payload.total }, "extension_background", false, job.ownerId);
  }
  let timeout;
  try {
    // A suspended controller cannot hold generation or terminal cleanup.
    const response = await Promise.race([
      sendTabMessage(message.sourceTabId, message),
      new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error("Progress controller unavailable")), 1000); }),
    ]);
    if (response?.ok && response.showingPlans && receipt?.ownerId === job.ownerId)
      await focusBatchPlans(receipt, current);
    return response?.ok === true;
  } catch {
    // A closed controller is an interruption, not a host crash. Keep terminal
    // evidence even when its content-script tracking call can no longer run.
    if (["done", "paused", "failed"].includes(payload.status)) {
      void globalThis.AutoListerTelemetry?.track(message.reason === "user_stopped" ? "batch_cancelled"
        : isBatchCreditPause(job) ? "batch_recovery_available" : `batch_${payload.status}`, { ...message.diagnostics, batchId: job.batchId, generationAttemptId: job.currentGenerationAttemptId, itemIndex: job.currentItemIndex, inputSource: job.inputSource, reason: message.reason, message: payload.message, completedCount: job.completedCount, total: payload.total }, "extension_background", false, job.ownerId);
    }
    return false;
  } finally { clearTimeout(timeout); }
}

function getBatchWorkTabIds(job) {
  return [...new Set([job?.currentWorkTabId, job?.lastCompletedWorkTabId])]
    .filter((tabId) => Number.isInteger(tabId) && tabId !== job?.sourceTabId);
}

function isBatchCreditPause(job) {
  return job.status === "paused" && !job.discardRequested &&
    ["free_lifetime_limit","batch_capacity_reached"].includes(job.reason);
}

function batchRecoveryStatus(job) {
  if (isBatchCreditPause(job)) return "credits";
  return job.discardRequested ? "discard_pending" : job.status;
}

async function notifyBatchRecoveryNudge(job) {
  if ((await getStoredSession())?.user?.id !== job.ownerId) return;
  await Promise.allSettled(getBatchWorkTabIds(job).map((tabId) =>
    sendTabMessage(tabId, {
      type: "SHOW_BATCH_RECOVERY_NUDGE",
      ownerId: job.ownerId,
      batchId: job.batchId,
      status: batchRecoveryStatus(job),
      includeBackPhoto: job.includeBackPhoto === true,
    }),
  ));
}

async function clearBatchRecoveryNudges(job) {
  if ((await getStoredSession())?.user?.id !== job.ownerId) return;
  await Promise.allSettled(getBatchWorkTabIds(job).map(tabId => sendTabMessage(tabId, {
    type: "CLEAR_BATCH_RECOVERY_NUDGE", ownerId: job.ownerId, batchId: job.batchId,
  })));
}

chrome.tabs.onRemoved?.addListener((tabId) => {
  void (async () => {
    const job = await getStoredBatchRecovery();
    if (job?.sourceTabId === tabId && ["paused", "expired"].includes(job.status)) {
      await notifyBatchRecoveryNudge(job);
    }
  })().catch(error => console.debug("Batch return control unavailable:", error));
});

function notifyWardrobeRewriteProgress(job, payload) {
  if (!job?.sourceTabId) return;
  job.telemetryOperationId ||= createAnalyticsClientId();
  const event = payload.status === "failed" ? "wardrobe_rewrite_failed" : payload.status === "done" ? "wardrobe_rewrite_done" : "wardrobe_rewrite_progress";
  void globalThis.AutoListerTelemetry?.track(event, { operationId: job.telemetryOperationId, mode: "wardrobe_rewrite", phase: payload.status, itemIndex: payload.itemIndex || payload.current, total: payload.total, completedCount: payload.completedCount, reason: payload.reason, errorCode: payload.errorCode, message: payload.message }, "extension_background");
  chrome.tabs.sendMessage(job.sourceTabId, {
    type: "WARDROBE_REWRITE_PROGRESS",
    ...payload,
  });
}

async function getStoredBatchRecovery() {
  const stored = (await chrome.storage.local.get(BATCH_RECOVERY_STORAGE_KEY))[
    BATCH_RECOVERY_STORAGE_KEY
  ];
  if (
    !stored ||
    stored.version !== 1 ||
    stored.kind !== "batch" ||
    !stored.batchId ||
    !Array.isArray(stored.groups)
  ) {
    return null;
  }
  if (Number(stored.expiresAt || 0) <= Date.now()) {
    await removeBatchRecoveryIfCurrent(stored);
    return null;
  }
  return stored;
}

function removeBatchRecoveryIfCurrent(job) {
  const operation = batchRecoveryQueue.then(async () => {
    const latest = (await chrome.storage.local.get(BATCH_RECOVERY_STORAGE_KEY))[BATCH_RECOVERY_STORAGE_KEY];
    if (!latest) return true;
    if (latest.batchId !== job.batchId || latest.ownerId !== job.ownerId) return false;
    await chrome.storage.local.remove(BATCH_RECOVERY_STORAGE_KEY);
    return true;
  });
  batchRecoveryQueue = operation.catch(() => {});
  return operation;
}

function batchEvidenceContext(job) {
  try { return globalThis.AutoListerTelemetry?.sanitize?.(job.diagnostics || {}) || {}; }
  catch { return {}; }
}

function persistBatchRecovery(job, updates = {}, options = {}) {
  const operation = batchRecoveryQueue.then(async () => {
    const latest = (await chrome.storage.local.get(BATCH_RECOVERY_STORAGE_KEY))[BATCH_RECOVERY_STORAGE_KEY];
    const changed = () => Object.assign(new Error("This batch changed. Your photos are still saved."), { code: "BATCH_STATE_CHANGED" });
    if (!options.initialize) {
      if (!latest || latest.batchId !== job.batchId || latest.ownerId !== job.ownerId) throw changed();
      // A Stop accepted during an asynchronous Resume invalidates the older
      // intent, including its later metadata, progress and terminal writes.
      if (!options.stopIntent && Number(latest.stopRevision || 0) !== Number(options.expectedStopRevision ?? job.stopRevision ?? 0)) {
        throw Object.assign(new Error("Batch stopped."), { code: "BATCH_STATE_CHANGED", stopped: true });
      }
      if (latest.discardRequested && (options.stopIntent || (!job.discardRequested && !updates.discardRequested))) throw changed();
      const proposedStatus = updates.status || job.status;
      if (latest.status === "paused" && ["running", "done"].includes(proposedStatus) && !options.resume) throw changed();
      if (latest.status === "done" && proposedStatus !== "done") throw changed();
      if (!options.stopIntent && (Number(latest.completedCount || 0) > Math.max(Number(job.completedCount || 0), Number(updates.completedCount || 0)) ||
          Number(latest.currentItemIndex || 0) > Math.max(Number(job.currentItemIndex || 0), Number(updates.currentItemIndex || 0)))) throw changed();
    }
    if (options.stopIntent) {
      // Stop changes the latest batch status, never the old snapshot's routing,
      // photo URLs or completed count while another control is being rebound.
      const stored = await writeBatchRecovery(latest, { ...updates, stopRevision: Number(latest.stopRevision || 0) + 1 }, options);
      Object.assign(job, stored);
      return stored;
    }
    return writeBatchRecovery(job, updates, options);
  });
  batchRecoveryQueue = operation.catch(() => {});
  return operation;
}

async function writeBatchRecovery(job, updates, options = {}) {
  const stored = {
    version: 1,
    kind: "batch",
    batchId: job.batchId,
    ownerId: job.ownerId || null,
    sourceTabId: job.sourceTabId,
    sessionId: job.sessionId,
    inputSource: job.inputSource || "phone",
    groups: job.groups,
    firstCompleted: job.firstCompleted === true,
    ...(job.checkoutOrigin ? {checkoutOrigin:job.checkoutOrigin} : {}),
    includeBackPhoto: job.includeBackPhoto === true,
    trialBatch: job.trialBatch === true,
    capacityEnd: job.capacityEnd ?? job.groups.length,
    readyItems: readyBatchItems(job),
    deferredItems: job.deferredItems || [],
    completedCount: Math.max(0, Number(job.completedCount || 0)),
    currentItemIndex: Math.max(0, Number(job.currentItemIndex || 0)),
    currentGenerationAttemptId: job.currentGenerationAttemptId || null,
    currentWorkTabId: Number.isInteger(job.currentWorkTabId)
      ? job.currentWorkTabId
      : null,
    lastCompletedWorkTabId: Number.isInteger(job.lastCompletedWorkTabId)
      ? job.lastCompletedWorkTabId
      : null,
    status: job.status || "running",
    message: job.message || null,
    reason: job.reason || null,
    hadIssues: job.hadIssues === true,
    discardRequested: job.discardRequested === true,
    stopRevision: Number(job.stopRevision || 0),
    createdAt: Number(job.createdAt || Date.now()),
    updatedAt: Date.now(),
    expiresAt: Number(job.expiresAt || Date.now() + BATCH_RECOVERY_TTL_MS),
    ...updates,
  };
  try {
    stored.diagnostics = { ...stored.diagnostics, ...AutoListerFlowEvidence.batchTiming(job, stored, stored.updatedAt, options) };
  } catch { /* Diagnostic metadata cannot prevent the existing checkpoint. */ }
  let reboundReview = null;
  const save = async (records = null) => {
    const values = { [BATCH_RECOVERY_STORAGE_KEY]: stored };
    const review = records?.[job.batchId];
    if (review?.ownerId === job.ownerId) {
      review.sourceTabId = stored.sourceTabId;
      values[BATCH_REVIEW_STORAGE_KEY] = records;
      reboundReview = review;
    }
    if (stored.status === "done") {
      // Completion belongs to this batch even after a later batch replaces the
      // active recovery slot. Store no photos, generated text or credentials.
      const next = review?.ownerId === stored.ownerId ? review : {
        ownerId: stored.ownerId, batchId: stored.batchId, sourceTabId: stored.sourceTabId,
        total: stored.groups.length, tabs: [], expiresAt: stored.expiresAt,
      };
      next.completion = {
        ownerId: stored.ownerId, batchId: stored.batchId, sourceTabId: stored.sourceTabId,
        status: "done", checkpointStatus: "done", current: stored.completedCount,
        total: stored.groups.length, currentItemIndex: stored.currentItemIndex,
        itemIndex: stored.currentItemIndex, currentGenerationAttemptId: stored.currentGenerationAttemptId,
        generationAttemptId: stored.currentGenerationAttemptId, stopRevision: stored.stopRevision,
        discardRequested: stored.discardRequested, inputSource: stored.inputSource,
        reason: "completed", createdAt: stored.createdAt,
      };
      records[stored.batchId] = next;
      values[BATCH_REVIEW_STORAGE_KEY] = Object.fromEntries(Object.entries(records).slice(-10));
    }
    // Recovery controls and Back to batch must see the same controller.
    await chrome.storage.local.set(values);
    Object.assign(job, stored);
  };
  if (stored.status === "done" || (Number.isInteger(updates.sourceTabId) && updates.sourceTabId !== job.sourceTabId)) {
    await mutateBatchReviews(save);
  } else await save();
  if (reboundReview) void notifyBatchReview(reboundReview).catch(error => console.debug("Batch navigation unavailable:", error));
  return stored;
}

function publicBatchRecovery(job) {
  return {
    ownerId: job.ownerId,
    generationAttemptId: job.currentGenerationAttemptId || null,
    itemIndex: job.currentItemIndex,
    batchId: job.batchId,
    sessionId: job.sessionId,
    inputSource: job.inputSource,
    groups: job.groups,
    firstCompleted: job.firstCompleted === true,
    includeBackPhoto: job.includeBackPhoto === true,
    readyItems: readyBatchItems(job),
    deferredItems: job.deferredItems || [],
    completedCount: Math.max(0, Number(job.completedCount || 0)),
    total: job.groups.length,
    status: job.status,
    message: job.message || null,
    reason: job.reason || null,
    hadIssues: job.hadIssues === true,
    discardRequested: job.discardRequested === true,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    expiresAt: job.expiresAt,
  };
}

async function getTabJobHeartbeat(message, sender) {
  if (!["batch", "wardrobe-rewrite"].includes(message?.kind)) {
    return { ok: false, active: false, error: "Invalid tab job heartbeat." };
  }
  const sourceTabId = sender?.tab?.id;
  if (!Number.isInteger(sourceTabId) || sourceTabId <= 0) {
    return { ok: false, active: false, error: "Invalid tab job heartbeat." };
  }
  const accountId = message.kind === "batch" ? (await getStoredSession())?.user?.id : null;
  if (message.kind === "batch" && (!accountId || (activeTabJob?.kind === "batch" && activeTabJob.ownerId !== accountId))) {
    return { ok: true, active: false };
  }
  if (message.kind === "batch" && message.batchId) {
    const receipt = (await chrome.storage.local.get(BATCH_REVIEW_STORAGE_KEY))[BATCH_REVIEW_STORAGE_KEY]?.[message.batchId];
    if (receipt?.ownerId === accountId && receipt.sourceTabId === sourceTabId &&
        Number(receipt.expiresAt) > Date.now() && receipt.completion?.status === "done") {
      return { ok: true, active: false, completion: receipt.completion };
    }
  }
  const active =
    activeTabJob?.kind === message.kind &&
    activeTabJob.sourceTabId === sourceTabId &&
    (!message.batchId || activeTabJob.batchId === message.batchId);
  if (active || message.kind !== "batch") return { ok: true, active };

  const recovery = await getStoredBatchRecovery();
  if (!recovery || recovery.ownerId !== accountId || recovery.sourceTabId !== sourceTabId ||
      (message.batchId && recovery.batchId !== message.batchId)) {
    return { ok: true, active: false };
  }
  if (recovery.status === "running") {
    if (!activeTabJob) {
      reattachRunningBatch(recovery);
    }
    return { ok: true, active: activeTabJob?.batchId === recovery.batchId };
  }
  return {
    ok: true,
    active: false,
    recoverable: true,
    recovery: publicBatchRecovery(recovery),
  };
}

function reattachRunningBatch(job) {
  activeTabJob = job;
  try {
    job.diagnostics = { ...job.diagnostics, ...AutoListerFlowEvidence.batchTiming(job, job, Date.now(), { reattach: true }) };
  } catch { /* Observation cannot prevent worker recovery. */ }
  void globalThis.AutoListerTelemetry?.track("batch_worker_progress", {
    ...batchEvidenceContext(job),
    batchId: job.batchId, generationAttemptId: job.currentGenerationAttemptId,
    itemIndex: job.currentItemIndex, phase: "worker_reattached", reason: "service_worker_restarted",
  }, "extension_background", false, job.ownerId);
  runBatchGenerationJob(job);
}

async function cleanupBatchUploadSession(job, reason = "completed") {
  if (!job?.sessionId) return false;
  const v2 = job.inputSource !== "computer";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(
      `${API_BASE}/api/phone-upload?action=cleanup${v2 ? `&v=2&reason=${encodeURIComponent(reason)}` : ""}&sessionId=${encodeURIComponent(job.sessionId)}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      },
    );
    if (!response.ok) throw new Error(`Upload cleanup failed (HTTP ${response.status}).`);
    return true;
  } catch (err) {
    console.warn("[Background] Batch cleanup failed:", err);
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

// Older saved batches always completed in order.
function readyBatchItems(job) {
  return job.readyItems || Array.from({ length: job.completedCount || 0 }, (_, i) => i + 1);
}

function remainingBatchPlan(job, available = Infinity) {
  const ready = new Set(readyBatchItems(job));
  return AutoListerBatchCredits.plan(job.groups.filter((_, i) => !ready.has(i + 1)), job.includeBackPhoto, available);
}

function affordableBatchItems(job, capacity) {
  if (!capacity?.allowed || !(capacity.available > 0)) return 0;
  if (!job.includeBackPhoto) return Math.floor(capacity.available);
  if (capacity.requiresPaidBatch) return 0;
  return remainingBatchPlan(job, capacity.available).count;
}

function canBuyBatchCredits(capacity) {
  return capacity?.allowed === true ||
    ["free_lifetime_limit", "monthly_limit", "daily_limit"].includes(capacity?.reason);
}

function outOfBatchCredits(capacity) {
  return capacity?.allowed === false && capacity.available === 0 && canBuyBatchCredits(capacity);
}

async function runBatchGenerationJob(job) {
  const { groups } = job;
  let activeItemIndex = job.currentItemIndex || 0;
  let photoFailure;
  const offersByCampaign = new Map();

  await notifyBatchProgress(job, {
    status: job.currentWorkTabId && job.message ? "waiting" : "queued",
    message: job.message || undefined,
    reason: job.reason || undefined,
    current: job.completedCount,
    total: groups.length,
  });

  try {
    for (let index = 0; index < groups.length; index += 1) {
      if (readyBatchItems(job).includes(index + 1) || job.deferredItems?.includes(index + 1)) continue;
      // Only a Back batch can have unused reservations. Its last affordable
      // tab settles the pending photos before we check for returned credits.
      let backCapacity;
      if (job.includeBackPhoto && job.completedCount >= job.capacityEnd &&
          !job.stopRequested && !job.deferredItems?.length && job.completedCount) {
        const check = await getBatchCapacity();
        if (!check.ok || !canBuyBatchCredits(check.capacity))
          throw Error(check.error || check.capacity?.message || "Could not check the remaining credits.");
        backCapacity = check.capacity;
        job.capacityEnd = job.completedCount + affordableBatchItems(job, backCapacity);
      }
      if (job.completedCount >= job.capacityEnd) {
        // A planned credit boundary is recoverable. An actual photo failure
        // or a seller stop takes precedence over opening checkout.
        if (photoFailure) throw photoFailure;
        if (job.stopRequested || job.deferredItems?.length || !job.completedCount)
          throw Error("Batch paused. Resume to retry the remaining items.");
        const reason = job.trialBatch ? "free_lifetime_limit" : "batch_capacity_reached";
        const message = job.includeBackPhoto ? "Add credits to continue with back photos." :
          "No drafts left. Add credits to resume the remaining items.";
        await persistBatchRecovery(job, {status:"paused", reason, message});
        await notifyBatchRecoveryNudge(job);
        // A partial start is a spending limit, not proof the account is empty.
        // Keep the saved queue if a top-up arrived or usage cannot be verified.
        let offer = backCapacity;
        if (!offer && !job.trialBatch) {
          const user = (await getStoredSession())?.user;
          if (user?.id === job.ownerId && !user.is_anonymous) {
            const check = await getBatchCapacity().catch(() => null);
            if (check?.ok && outOfBatchCredits(check.capacity)) offer = check.capacity;
          }
        }
        await notifyBatchProgress(job, {status:"paused", current:job.completedCount,
          total:groups.length, reason, message, ...(offer && {
            offerTopUp: true, creditTier: offer.tier, remainingCredits: remainingBatchPlan(job).total,
          })});
        return;
      }
      activeItemIndex = index + 1;
      if (job.stopRequested || (await getStoredSession())?.user?.id !== job.ownerId) {
        throw new Error(job.stopRequested ? "Batch stopped. Your photos are saved." : "Sign in with the account that started this batch before continuing.");
      }
      const retainedWorkTabId = job.currentItemIndex === activeItemIndex && Number.isInteger(job.currentWorkTabId)
        ? job.currentWorkTabId : null;
      const retainedWorkTab = retainedWorkTabId ? await getTabIfPresent(retainedWorkTabId) : null;
      const retainedWaiting = retainedWorkTab && ["network_wait", "photo_download_wait", "generation_pending", "host_fields_hidden"].includes(job.reason);
      if (retainedWorkTabId && !retainedWorkTab) throw new Error("The listing tab was closed. Your photos are saved. Resume when ready.");
      await persistBatchRecovery(job, {
        status: "running",
        message: retainedWaiting ? job.message : null,
        reason: retainedWaiting ? job.reason : null,
        currentItemIndex: activeItemIndex,
        currentGenerationAttemptId: retainedWorkTabId ? job.currentGenerationAttemptId : null,
        currentWorkTabId: retainedWorkTabId,
      });
      if (!retainedWorkTab) await notifyBatchProgress(job, {
        status: "opening_tab",
        current: index + 1,
        total: groups.length,
        itemIndex: index + 1,
      });

      if (job.stopRequested) throw new Error("Batch stopped. Your photos are saved.");
      const workTab = retainedWorkTab || await createBatchWorkTab(job);
      await persistBatchRecovery(job, { currentWorkTabId: workTab.id });
      if (!retainedWorkTab) await recordBatchWorkStart(job, index + 1, workTab.id).catch(error => {
        console.debug("Batch navigation unavailable:", error);
      });
      await waitForBatchTabReady(workTab.id);
      if (job.stopRequested) throw new Error("Batch stopped. Your photos are saved.");

      if (!retainedWorkTab) await notifyBatchProgress(job, {
        status: "tab_ready",
        current: index + 1,
        total: groups.length,
        itemIndex: index + 1,
      });

      await notifyBatchProgress(job, {
        status: retainedWaiting ? "waiting" : "generating",
        message: retainedWaiting ? job.message : undefined,
        reason: retainedWaiting ? job.reason : undefined,
        current: retainedWaiting ? job.completedCount : index + 1,
        total: groups.length,
        itemIndex: index + 1,
      });

      if (job.stopRequested) throw new Error("Batch stopped. Your photos are saved.");
      const result = await sendTabMessage(workTab.id, {
        type: "RUN_BATCH_ITEM",
        finalItem: job.completedCount + 1 === groups.length,
        settleForCredits: job.includeBackPhoto && job.completedCount + 1 >= job.capacityEnd,
        includeBackPhoto: job.includeBackPhoto === true && AutoListerBatchCredits.wantsBack(groups[index], true),
        ownerId: job.ownerId,
        batchId: job.batchId,
        itemIndex: index + 1,
        totalItems: groups.length,
        firstCompleted: job.firstCompleted === true,
        generationAttemptId: job.currentGenerationAttemptId || null,
        files: groups[index],
      }).catch(async error => {
        // The work tab can disappear after its durable acknowledgement.
        await batchCheckpointQueue;
        const saved = await getStoredBatchRecovery();
        if (saved?.batchId === job.batchId && saved.ownerId === job.ownerId &&
            saved.lastCompletedWorkTabId === workTab.id && readyBatchItems(saved).includes(index + 1)) return { ok: true };
        throw error;
      });

      if (!result?.ok) {
        const error = new Error(
          result?.error || `Listing ${index + 1} could not be generated.`,
        );
        try { error.batchEvidence = globalThis.AutoListerTelemetry?.sanitize?.(result?.diagnostics || {}); } catch { /* Diagnostic only. */ }
        // Only move past an isolated upload failure. A saved request must
        // stay pinned until this exact item has reconciled with the API.
        if (!job.stopRequested && result.photoFailure && !result.uploadBlocked &&
            !(await chrome.storage.local.get(BATCH_GENERATION_REQUEST_KEY))[BATCH_GENERATION_REQUEST_KEY]) {
          photoFailure = error;
          // A deferred one-credit group cannot lend its slot to a two-credit
          // group. Preserve the existing upload recovery path and reprice on resume.
          if (job.includeBackPhoto && !AutoListerBatchCredits.wantsBack(groups[index], true))
            job.capacityEnd = Math.max(job.completedCount, job.capacityEnd - 1);
          await persistBatchRecovery(job, {
            deferredItems: [...(job.deferredItems || []), activeItemIndex],
            hadIssues: true, currentWorkTabId: null, diagnostics: { ...job.diagnostics, ...error.batchEvidence },
          });
          void globalThis.AutoListerTelemetry?.track("batch_worker_progress", {
            ...error.batchEvidence, batchId: job.batchId, phase: "photo_deferred", itemIndex: activeItemIndex,
            completedCount: job.completedCount, total: groups.length,
          }, "extension_background", false, job.ownerId);
          continue;
        }
        throw error;
      }
      const checkpoint = await markBatchItemComplete({
        batchId: job.batchId,
        itemIndex: index + 1,
        workTabId: workTab.id,
      });
      if (!checkpoint?.ok) throw new Error(checkpoint?.error || "Could not save this listing's completion. Your source photos are still saved.");


      if (Array.isArray(result.offers)) {
        result.offers.forEach((offer) => {
          if (offer?.campaignKey && !offersByCampaign.has(offer.campaignKey)) {
            offersByCampaign.set(offer.campaignKey, offer);
          }
        });
      }

      await notifyBatchProgress(job, {
        status: "item_done",
        current: index + 1,
        total: groups.length,
        itemIndex: index + 1,
      });

      if (job.completedCount + (job.deferredItems?.length || 0) < groups.length && job.completedCount < job.capacityEnd) {
        await notifyBatchProgress(job, {
          status: "waiting",
          current: index + 1,
          total: groups.length,
          itemIndex: index + 1,
          delayMs: BATCH_ITEM_REVIEW_SETTLE_MS,
        });
        await sleep(BATCH_ITEM_REVIEW_SETTLE_MS);
      }
    }

    if (job.completedCount !== groups.length) {
      throw photoFailure || new Error("Vinted hasn't confirmed all photos. Resume to retry the remaining items.");
    }

    // The last item checkpoints its count and terminal status atomically before
    // releasing the exact request or source photos. No second terminal write
    // may turn a completed batch into an interruption.
    await notifyBatchProgress(job, {
      status: "done",
      reason: "completed",
      current: groups.length,
      total: groups.length,
      offers: Array.from(offersByCampaign.values()),
    });
    // Listing completion is already durable. Housekeeping cannot hold the
    // ready UI or the next explicit Start. Conditional cleanup below cannot
    // remove a newer batch or its exact request.
    if (activeTabJob === job) activeTabJob = null;
    await cleanupBatchUploadSession(job);
    const requestCleared = await clearBatchGenerationRequest(job).catch(() => false);
    if (requestCleared) await removeBatchRecoveryIfCurrent(job).catch(error => {
      // A retained done checkpoint is safe to show and does not block a new
      // batch. Failure to remove it must not report a generation failure.
      console.debug("Completed batch checkpoint retained:", error);
    });
  } catch (err) {
    if (err.code === "BATCH_STATE_CHANGED") return;
    if (!job.stopRequested) console.error("[Background] Batch generation failed:", err);
    if (job.stopRequested && job.status === "paused") return;
    const paused = await persistBatchRecovery(job, {
      diagnostics: { ...job.diagnostics, ...err.batchEvidence },
      status: "paused",
      message: err.message || "Batch generation stopped.",
      reason: job.stopRequested ? "user_stopped" : "generation_error",
      hadIssues: true,
      currentItemIndex: activeItemIndex,
      currentWorkTabId: job.currentWorkTabId,
    }).catch(error => {
      if (error.code === "BATCH_STATE_CHANGED") return null;
      throw error;
    });
    if (!paused) return;
    if (!job.stopRequested) await notifyBatchRecoveryNudge(job);
    await notifyBatchProgress(job, {
      status: "paused",
      current: job.completedCount,
      total: groups.length,
      itemIndex: activeItemIndex,
      message: err.message || "Batch generation stopped.",
      reason: job.stopRequested ? "user_stopped" : "generation_error",
    });
  } finally {
    if (activeTabJob === job) activeTabJob = null;
  }
}

async function savedBatchStartBlock(ownerId, sourceTabId) {
  const saved = await getStoredBatchRecovery();
  if (!saved?.ownerId) return null;
  if (saved.status === "done") {
    const cleared = await clearBatchGenerationRequest(saved).catch(() => false);
    return cleared ? null : { ok: false, code: "batch_cleanup_failed",
      error: "Could not clear the completed batch. Try again." };
  }
  const owned = saved.ownerId === ownerId;
  return { ok: false, code: "saved_batch_exists", error: owned
    ? saved.discardRequested ? "Finish discarding the previous batch before starting another one."
      : "Resume or discard your saved batch before starting another one."
    : "Another account has a saved batch in this browser. Finish it with that account before starting another batch.",
    ...(owned && saved.sourceTabId === sourceTabId ? { recovery: publicBatchRecovery(saved) } : {}) };
}

async function startBatchGeneration(message, sender) {
  if (activeTabJob) {
    return {
      ok: false,
      error: activeTabJob.kind === "batch"
        ? "A batch is already running."
        : "Another tab job is already running.",
    };
  }

  const sourceTabId = sender?.tab?.id;
  if (!sourceTabId) {
    return { ok: false, error: "Could not find the current Vinted tab." };
  }
  const owner = (await getStoredSession())?.user;
  const ownerId = owner?.id;
  if (!ownerId) return { ok: false, error: "Please sign in before starting a batch." };
  if (message.expectedOwnerId !== undefined && message.expectedOwnerId !== ownerId)
    return {ok:false, error:"Your account changed. Reopen Batch."};
  const savedBlock = await savedBatchStartBlock(ownerId, sourceTabId);
  if (savedBlock) return savedBlock;

  let groups = Array.isArray(message.groups)
    ? message.groups.filter((group) => Array.isArray(group) && group.length > 0)
    : [];
  if (groups.some(group => group.length > 20)) return { ok: false, error: "Choose up to 20 photos per item." };
  if (!groups.length) {
    return { ok: false, error: "No grouped photos were provided." };
  }

  const capacityResult = await getBatchCapacity();
  if (!capacityResult.ok) {
    return {
      ok: false,
      error: capacityResult.error || "Could not check generation capacity.",
    };
  }

  const capacity = capacityResult.capacity || {};
  const available = Math.max(0, Math.floor(Number(capacity.available || 0)));
  if (!capacity.allowed || available <= 0) {
    return {
      ok: false,
      error: capacity.message || "You cannot generate more listings right now.",
    };
  }

  const requestedCount = groups.length;
  const includeBackPhoto = message.includeBackPhoto === true && !owner.is_anonymous;
  const startCount = affordableBatchItems({ groups, includeBackPhoto }, capacity);
  if (startCount <= 0) return { ok:false, error:"Check your credits before starting this batch." };

  if (activeTabJob) {
    return {
      ok: false,
      error: activeTabJob.kind === "batch"
        ? "A batch is already running."
        : "Another tab job is already running.",
    };
  }

  return withTabJobAdmission(async () => {
    if ((await getStoredSession())?.user?.id !== ownerId) return { ok: false, error: "Your account changed. Start the batch again when ready." };
    await batchCheckpointQueue;
    const finalSavedBlock = await savedBatchStartBlock(ownerId, sourceTabId);
    if (finalSavedBlock) return finalSavedBlock;
    if (activeTabJob) return { ok: false, error: "Another tab job is already running." };
    const job = {
      kind: "batch",
      ownerId,
      batchId: typeof message.batchId === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(message.batchId)
        ? message.batchId : createAnalyticsClientId(),
      sourceTabId,
      sessionId: message.sessionId,
      inputSource: message.inputSource === "computer" ? "computer" : "phone",
      groups,
      firstCompleted: message.firstCompleted === true,
      ...(message.fromCheckout || owner.is_anonymous ? {checkoutOrigin:new URL(sender.url).origin} : {}),
      trialBatch: capacity.requiresPaidBatch === true,
      includeBackPhoto,
      capacityEnd: Math.min(startCount, requestedCount),
      completedCount: 0,
      currentItemIndex: 0,
      currentWorkTabId: null,
      lastCompletedWorkTabId: null,
      status: "running",
      reason: null,
      hadIssues: false,
      createdAt: Date.now(),
      expiresAt: Date.now() + BATCH_RECOVERY_TTL_MS,
    };

    activeTabJob = job;
    try {
      await persistBatchRecovery(job, {}, { initialize: true });
    } catch (error) {
      if (activeTabJob === job) activeTabJob = null;
      return { ok: false, error: "Could not save this batch for recovery." };
    }
    // Once the checkpoint is durable a disappearing content script cannot
    // leave a second copy of this exact preview waiting for another start.
    if (message.previewRevision && validReceipt(message.previewRevision)) {
      await guestCheckout.admitted(job);
      await batchPreviewStore.handle({
        type:"BATCH_PREVIEW_CLEAR", ownerId, revision:message.previewRevision,
      }, sourceTabId, new URL(sender.url).origin).catch(() => {});
    }
    runBatchGenerationJob(job);
    return {
      ok: true,
      batchId: job.batchId,
      inputSource: job.inputSource,
      requestedCount,
      startedCount: job.capacityEnd,
      limited: job.capacityEnd < requestedCount,
    };
  });
}

function markBatchItemComplete(message, sender = null) {
  const result = batchCheckpointQueue.then(() => completeBatchItemCheckpoint(message, sender));
  batchCheckpointQueue = result.catch(() => {});
  return result.catch(error => ({ ok: false, error: error?.message || "Could not save this listing's completion. Your photos are still saved." }));
}

async function completeBatchItemCheckpoint(message, sender) {
  const job = await getStoredBatchRecovery();
  const itemIndex = Math.floor(Number(message?.itemIndex || 0));
  const completedWorkTabId = Number.isInteger(sender?.tab?.id)
    ? sender.tab.id
    : Number.isInteger(message?.workTabId) ? message.workTabId : null;
  const accountId = (await getStoredSession())?.user?.id;
  if (job && (!accountId || job.ownerId !== accountId)) {
    return { ok: false, error: "Sign in with the account that started this batch before continuing." };
  }
  if (job && !["running", "done"].includes(job.status)) return { ok: false, error: "Batch paused. Your photos are saved." };
  if (
    !job ||
    message?.batchId !== job.batchId ||
    itemIndex < 1 ||
    itemIndex > job.groups.length
  ) {
    return { ok: false, error: "Batch checkpoint is unavailable." };
  }
  if (readyBatchItems(job).includes(itemIndex)) {
    if (itemIndex !== job.currentItemIndex || completedWorkTabId !== job.lastCompletedWorkTabId) {
      return { ok: false, error: "This listing is no longer the active batch item." };
    }
    await clearBatchGenerationRequest(job).catch(() => false);
    return { ok: true, completedCount: job.completedCount, total: job.groups.length };
  }
  if (completedWorkTabId !== job.currentWorkTabId || itemIndex !== job.currentItemIndex) {
    return { ok: false, error: "Only the active listing tab can confirm this batch item." };
  }
  const readyItems = [...readyBatchItems(job), itemIndex];
  const completedCount = readyItems.length;
  const isActive = activeTabJob?.kind === "batch" && activeTabJob.batchId === job.batchId;
  const autoContinue = !activeTabJob && job.status === "running" && completedCount < job.groups.length;
  await persistBatchRecovery(job, {
    completedCount, readyItems,
    currentItemIndex: itemIndex,
    currentWorkTabId: null,
    lastCompletedWorkTabId: completedWorkTabId,
    status: completedCount === job.groups.length
      ? "done"
      : isActive || autoContinue ? "running" : "paused",
    reason: completedCount === job.groups.length
      ? "completed"
      : isActive || autoContinue ? null : "service_worker_restarted",
    hadIssues: job.hadIssues === true || !isActive,
  });
  if (isActive) Object.assign(activeTabJob, { completedCount, readyItems, currentWorkTabId: null });
  if (isActive) activeTabJob.lastCompletedWorkTabId = completedWorkTabId;
  if (isActive && completedCount === job.groups.length) {
    activeTabJob.status = "done";
    activeTabJob.reason = "completed";
  }
  if (completedCount === job.groups.length) {
    void globalThis.AutoListerTelemetry?.track("batch_complete", { ...batchEvidenceContext(job), batchId: job.batchId, generationAttemptId: job.currentGenerationAttemptId, itemIndex, completedCount, total: job.groups.length }, "extension_background", false, job.ownerId);
  }
  await recordBatchReviewCompletion(job, itemIndex, completedWorkTabId).catch(error => {
    console.debug("Batch review navigation unavailable:", error);
  });
  // Completion is already durable. A housekeeping failure must not turn the
  // generated result into a failure. Keep its proof until cleanup can finish.
  await clearBatchGenerationRequest(job).catch(() => false);
  if (!isActive && completedCount === job.groups.length) {
    void cleanupBatchUploadSession(job);
    await notifyBatchProgress(job, { status: "done", current: completedCount, total: job.groups.length, reason: "completed" });
  }
  if (autoContinue) {
    activeTabJob = job;
    runBatchGenerationJob(job);
  } else if (!isActive && completedCount < job.groups.length) {
    await notifyBatchRecoveryNudge(job);
  }
  return { ok: true, completedCount, total: job.groups.length };
}

function getBatchFileKey(file) {
  return String(file?.path || file?.name || "");
}

function mutateBatchReviews(operation) {
  const result = batchReviewQueue.then(async () => {
    const stored = (await chrome.storage.local.get(BATCH_REVIEW_STORAGE_KEY))[BATCH_REVIEW_STORAGE_KEY] || {};
    const records = Object.fromEntries(Object.entries(stored).filter(([, record]) => Number(record?.expiresAt) > Date.now()));
    return operation(records);
  });
  batchReviewQueue = result.catch(() => {});
  return result;
}

function publicBatchReview(record) {
  return { ownerId: record.ownerId, batchId: record.batchId, total: record.total, readyCount: record.tabs.filter(Number.isInteger).length,
    firstCompleted: record.firstCompleted === true,
    missing: record.missing || [], textReady: record.textReady,
    readyItems: record.tabs.map((tabId, index) => Number.isInteger(tabId) ? index + 1 : null).filter(Boolean),
    following: record.following !== false, pauseReason: record.pauseReason || null };
}

async function notifyBatchReview(record) {
  if ((await getStoredSession())?.user?.id !== record.ownerId) return;
  await Promise.allSettled([...new Set([record.sourceTabId, record.currentWorkTabId, ...record.tabs])].filter(Number.isInteger).map(tabId =>
    sendTabMessage(tabId, { type: "BATCH_REVIEW_STATE", state: publicBatchReview(record),
      itemIndex: record.tabs.indexOf(tabId) + 1 }),
  ));
}

async function recordBatchWorkStart(job, itemIndex, tabId) {
  let record = await mutateBatchReviews(async records => {
    const old = records[job.batchId];
    const next = old?.ownerId === job.ownerId ? old : {
      batchId: job.batchId, ownerId: job.ownerId, sourceTabId: job.sourceTabId,
      firstCompleted: job.firstCompleted === true,
      total: job.groups.length, tabs: [], following: true, expiresAt: job.expiresAt,
    };
    next.textReady = null;
    next.currentWorkTabId = tabId;
    next.currentItemIndex = itemIndex;
    records[job.batchId] = next;
    const bounded = Object.fromEntries(Object.entries(records).slice(-10));
    await chrome.storage.local.set({ [BATCH_REVIEW_STORAGE_KEY]: bounded });
    return next;
  });
  await notifyBatchReview(record);
  await followBatchTab(record, job, tabId);
}

// A Stripe tab can put auto-follow on hold. At the credit boundary, return
// only from the last generated form, never from another tab or an edit.
async function focusBatchPlans(record, job) {
  const last = job.lastCompletedWorkTabId;
  const eligible = r => r?.ownerId === job.ownerId && r.sourceTabId === job.sourceTabId &&
    (r.following || r.pauseReason === "other_tab") && r.tabs.includes(last);
  if (!isBatchCreditPause(job) || !Number.isInteger(last) || !eligible(record)) return;
  const foreground = async () => {
    const [tab, source] = await Promise.all([getTabIfPresent(last), getTabIfPresent(job.sourceTabId)]);
    return tab?.active && !tab.pendingUrl && isBatchCreateTab(tab) && isBatchCreateTab(source) &&
      !source.pendingUrl && source.windowId === tab.windowId && (await chrome.windows.get(tab.windowId)).focused;
  };
  if (!await foreground()) return;
  const allowed = await sendTabMessage(last, {type:"CAN_BATCH_AUTO_FOLLOW", batchId:job.batchId});
  if (!allowed?.ok) return;
  const live = await getStoredBatchRecovery();
  if (!live || live.batchId !== job.batchId || live.updatedAt !== job.updatedAt ||
      !isBatchCreditPause(live) || !eligible(await mutateBatchReviews(records => records[job.batchId])) ||
      (await getStoredSession())?.user?.id !== job.ownerId || !await foreground()) return;
  await activateTab(job.sourceTabId);
}

async function followBatchTab(record, job, tabId) {
  if (!record.following) return;
  const active = await new Promise(resolve => chrome.tabs.query({ active: true, lastFocusedWindow: true }, tabs => resolve(tabs?.[0] || null)));
  if (active?.id !== record.sourceTabId && !record.tabs.includes(active?.id)) {
    record = await mutateBatchReviews(async records => {
      const latest = records[job.batchId];
      if (!latest) return record;
      latest.following = false; latest.pauseReason = "other_tab";
      await chrome.storage.local.set({ [BATCH_REVIEW_STORAGE_KEY]: records });
      return latest;
    });
    await notifyBatchReview(record);
    return;
  }
  const allowed = await sendTabMessage(active.id, { type: "CAN_BATCH_AUTO_FOLLOW", batchId: job.batchId }).catch(() => null);
  if (!allowed?.ok) {
    record = await mutateBatchReviews(async records => {
      const latest = records[job.batchId];
      if (!latest) return record;
      latest.following = false; latest.pauseReason = "editing";
      await chrome.storage.local.set({ [BATCH_REVIEW_STORAGE_KEY]: records });
      return latest;
    });
    await notifyBatchReview(record);
    return;
  }
  // Recheck a concurrently delivered edit/pause before changing focus.
  const latest = await mutateBatchReviews(records => records[job.batchId]);
  const stillActive = await new Promise(resolve => chrome.tabs.query({ active: true, lastFocusedWindow: true }, tabs => resolve(tabs?.[0]?.id)));
  if (latest?.following && stillActive === active.id && (await getStoredSession())?.user?.id === job.ownerId) await activateTab(tabId);
}

// Earlier tabs may finish their own model previews while the next listing
// starts. Drain them outside the checkpoint queue so Stop remains responsive.
// Only tabs with a durable source snapshot can have advanced while pending.
async function waitForEarlierBatchPhotos(message, sender) {
  const ownerId = (await getStoredSession())?.user?.id;
  const record = await mutateBatchReviews(records => records[message.batchId]);
  if (!ownerId || !record || record.ownerId !== ownerId || record.currentItemIndex !== message.itemIndex ||
      record.currentWorkTabId !== sender?.tab?.id) return;
  await Promise.allSettled(record.tabs.map(async (tabId, index) => {
    if (!Number.isInteger(tabId) || tabId === sender.tab.id) return;
    const tab = await getTabIfPresent(tabId);
    if (!tab || tab.discarded || tab.frozen) return;
    // A suspended tab cannot render previews. Its private job survives.
    let onChange;
    const suspended = new Promise(resolve => {
      onChange = (id, info) => {
        if (id === tabId && (info.frozen || info.discarded)) resolve();
      };
      chrome.tabs.onUpdated.addListener(onChange);
    });
    try {
      await Promise.race([suspended, sendTabMessage(tabId, {
        type: "WAIT_BATCH_MODEL_PREVIEWS", batchId: message.batchId, ownerId, itemIndex: index + 1,
      })]);
    } finally { chrome.tabs.onUpdated.removeListener(onChange); }
  }));
}

async function recordBatchReviewCompletion(job, itemIndex, tabId) {
  const record = await mutateBatchReviews(async records => {
    const next = records[job.batchId];
    if (!next || next.ownerId !== job.ownerId) return null;
    next.tabs[itemIndex - 1] = tabId;
    next.missing = (next.missing || []).filter(index => index !== itemIndex);
    if (next.currentWorkTabId === tabId) { next.currentWorkTabId = null; next.textReady = null; }
    await chrome.storage.local.set({ [BATCH_REVIEW_STORAGE_KEY]: records });
    return next;
  });
  if (record) await notifyBatchReview(record);
}

async function draftAction(message, sender) {
  const owner = (await getStoredSession())?.user?.id;
  if (!owner || owner !== message.owner || !isBatchCreateTab(sender.tab) ||
      sender.frameId !== 0 || !sender.url || new URL(sender.url).origin !== new URL(sender.tab.url).origin) return { ok: false };
  const origin = new URL(sender.url).origin;
  const batch = message.batchId;
  const key = [owner, origin, batch || "single", batch ? message.itemIndex : 0];
  if (batch) {
    const review = await mutateBatchReviews(records => records[batch]);
    if (review?.ownerId !== owner || review.currentItemIndex !== message.itemIndex ||
        review.currentWorkTabId !== sender.tab.id || message.type !== "CACHE_DRAFT") return { ok: false };
  }
  if (message.type === "CACHE_DRAFT") {
    const { files, title, description, jobId } = message;
    if (!files?.length || files.length > 20 || !files.every(file => /^data:image\/[\w.+-]+;base64,/.test(file.data))) return { ok: false };
    await draftCache.save(key, { files, title, description, jobId, owner, origin, tabId: sender.tab.id });
    return { ok: true };
  }
  const draft = await draftCache.read(key);
  if (!draft || (draft.tabId !== sender.tab.id && isBatchCreateTab(await getTabIfPresent(draft.tabId)))) return { ok: false };
  if (message.type === "FORGET_DRAFT") {
    await draftCache.discard(owner, origin, "single");
    return { ok: true };
  }
  return { ok: true, draft: message.type === "READ_DRAFT" ? draft : undefined };
}

async function invalidateReviewTab(tabId) {
  const changed = await mutateBatchReviews(async records => {
    const affected = Object.values(records).filter(row => row.tabs.includes(tabId));
    if (!affected.length) return [];
    for (const row of affected) {
      row.missing ||= [];
      const index = row.tabs.indexOf(tabId) + 1;
      if (!row.missing.includes(index)) row.missing.push(index);
    }
    await chrome.storage.local.set({ [BATCH_REVIEW_STORAGE_KEY]: records });
    return affected;
  });
  for (const record of changed) await notifyBatchReview(record);
}
chrome.tabs.onRemoved?.addListener(id => void invalidateReviewTab(id).catch(() => {}));
chrome.tabs.onUpdated?.addListener((id, change) => {
  if (change.status === "loading" || change.discarded) void invalidateReviewTab(id).catch(() => {});
});

const restoringDrafts = new Set();
async function openReviewDraft(message, sender, targetId, state) {
  const { batchId, itemIndex } = message;
  const owner = state.ownerId;
  const origin = new URL(sender.url).origin;
  const key = [owner, origin, batchId, itemIndex];
  const lock = JSON.stringify(key);
  if (restoringDrafts.has(lock)) return { ok: false, error: "Already restoring this draft." };
  restoringDrafts.add(lock);
  try {
    let tab = await getTabIfPresent(targetId);
    if (isBatchCreateTab(tab) && new URL(tab.url).origin === origin) {
      const present = await sendTabMessage(tab.id, { type: "CHECK_DRAFT", batchId, itemIndex, owner }).catch(() => null);
      if (present?.ok) {
        await activateTab(tab.id);
        return { ok: true };
      }
      if (!present?.empty) tab = null;
    } else tab = null;
    await invalidateReviewTab(targetId);
    const draft = await draftCache.read(key);
    if (!draft) return { ok: false, error: "This draft is no longer available on this device." };
    if (!tab) tab = await createBatchWorkTab({ sourceTabId: sender.tab.id });
    await waitForBatchTabReady(tab.id);
    if ((await getStoredSession())?.user?.id !== owner || new URL((await getTabIfPresent(tab.id)).url).origin !== origin)
      return { ok: false, error: "The account or listing changed." };
    await activateTab(tab.id);
    const restored = await sendTabMessage(tab.id, { type: "RESTORE_DRAFT", draft, batchId, itemIndex });
    if (!restored?.ok) return { ok: false, error: restored?.error || "Could not restore this item." };
    await recordBatchReviewCompletion({ ownerId: owner, batchId }, itemIndex, tab.id);
    return { ok: true };
  } finally { restoringDrafts.delete(lock); }
}

async function batchReviewAction(message, sender) {
  const accountId = (await getStoredSession())?.user?.id;
  let targetId = null;
  const result = await mutateBatchReviews(async records => {
    const record = records[message.batchId];
    const callerId = sender?.tab?.id;
    if (!record || record.ownerId !== accountId ||
        (callerId !== record.sourceTabId && callerId !== record.currentWorkTabId && !record.tabs.includes(callerId))) {
      return { ok: false, error: "This batch is unavailable for this tab and account." };
    }
    if (message.type === "SET_BATCH_FOLLOW") {
      record.following = message.following === true;
      record.pauseReason = record.following ? null : message.reason === "editing" ? "editing" : "manual";
      await chrome.storage.local.set({ [BATCH_REVIEW_STORAGE_KEY]: records });
      await notifyBatchReview(record);
      if (record.following) targetId = record.currentWorkTabId || record.tabs.filter(Number.isInteger).at(-1) || null;
    } else if (message.type === "FOCUS_BATCH_REVIEW") {
      targetId = message.target === "controller" ? record.sourceTabId
        : record.textReady && record.textReady === message.itemIndex ? record.currentWorkTabId
        : record.tabs[Number(message.itemIndex) - 1];
      if (!Number.isInteger(targetId)) return { ok: false, error: "That listing is still being prepared." };
      record.following = false; record.pauseReason = "manual";
      await chrome.storage.local.set({ [BATCH_REVIEW_STORAGE_KEY]: records });
      await notifyBatchReview(record);
    }
    return { ok: true, state: publicBatchReview(record) };
  });
  if (result.ok && Number.isInteger(targetId)) {
    if (message.type === "FOCUS_BATCH_REVIEW" && message.target !== "controller")
      return openReviewDraft(message, sender, targetId, result.state).catch(() => ({
        ok: false, error: "Could not open this draft. Check the listing tab and try again.",
      }));
    if (!await getTabIfPresent(targetId)) return { ok: false, error: "This listing tab was closed. Your other listing tabs are still open." };
    await activateTab(targetId);
  }
  return result;
}

async function refreshBatchRecoveryGroups(job) {
  const v2Query = job.inputSource === "computer" ? "" : "&v=2&includeUrls=1&fromOrder=0";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(
      `${API_BASE}/api/phone-upload?sessionId=${encodeURIComponent(job.sessionId)}${v2Query}&t=${Date.now()}`,
      { signal: controller.signal },
    );
    if (!response.ok) throw Object.assign(new Error(response.status === 410
      ? "This saved upload expired. Start a new batch with your original photos."
      : response.status === 404 ? "This saved upload could not be found. Use your original photos to start a new batch."
        : `Could not check saved photos (HTTP ${response.status}). Please try again.`), { expired: response.status === 410 });
    const data = await response.json();
    const files = Array.isArray(data?.files) ? data.files : [];
    const byKey = new Map(files.map((file) => [getBatchFileKey(file), file]));
    const groups = job.groups.map((group) =>
      group.map((oldFile) => byKey.get(getBatchFileKey(oldFile))),
    );
    if (!files.length || groups.some((group) => group.some((file) => !file))) {
      throw new Error("Could not load every saved photo. Please try again before starting a new batch.");
    }
    return groups;
  } catch (error) {
    if (controller.signal.aborted) throw new Error("Checking saved photos timed out. Try again.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function getBatchRecovery(sender) {
  return getBatchRecoveryForTab(sender).catch(() => ({ ok: false, error: "Could not restore the saved batch. Try again." }));
}

function isBatchCreateTab(tab) {
  return [tab?.url, tab?.pendingUrl].some(value => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && /(^|\.)vinted\.[a-z.]+$/i.test(url.hostname) && /^\/items\/new\/?$/.test(url.pathname);
    } catch { return false; }
  });
}

function restoreBatchControllerIfOrphaned(job, sender, accountId) {
  const callerId = sender?.tab?.id;
  if (!Number.isInteger(callerId) || callerId <= 0 || !isBatchCreateTab(sender?.tab)) return job;

  return withTabJobAdmission(() => {
    // Claim the existing controller under the same queue as checkpoint writes.
    // This cannot race a second fresh tab or restore a stale completion count.
    const operation = batchRecoveryQueue.then(async () => {
      const latest = (await chrome.storage.local.get(BATCH_RECOVERY_STORAGE_KEY))[BATCH_RECOVERY_STORAGE_KEY];
      if (!latest || latest.batchId !== job.batchId || latest.ownerId !== accountId ||
          latest.status === "done" || Number(latest.expiresAt || 0) <= Date.now()) return latest || null;
      if ((await getStoredSession())?.user?.id !== accountId) return null;
      const ids = [...new Set([latest.sourceTabId, ...getBatchWorkTabIds(latest)])];
      const tabs = await Promise.all(ids.map(getTabIfPresent));
      if (tabs.some(isBatchCreateTab)) return latest;
      if ((await getStoredSession())?.user?.id !== accountId) return null;

      const matchesActive = () => activeTabJob?.kind === "batch" &&
        activeTabJob.batchId === latest.batchId && activeTabJob.ownerId === accountId;
      if (matchesActive()) activeTabJob.stopRequested = true;
      batchStopEpoch++;
      const restored = await writeBatchRecovery(latest, {
        sourceTabId: callerId,
        status: latest.status === "running" ? "paused" : latest.status,
        reason: latest.status === "running" ? "tabs_closed" : latest.reason || "tabs_closed",
        message: latest.status === "running" ? "Batch interrupted." : latest.message || "Batch interrupted.",
        hadIssues: true,
        stopRevision: Number(latest.stopRevision || 0) + 1,
      });
      if (matchesActive()) { activeTabJob.stopRequested = true; activeTabJob = null; }
      return restored;
    });
    batchRecoveryQueue = operation.catch(() => {});
    return operation;
  });
}

async function getBatchRecoveryForTab(sender) {
  let job = await getStoredBatchRecovery();
  const accountId = (await getStoredSession())?.user?.id;
  if (!job || !accountId || job.ownerId !== accountId) return { ok: true, recovery: null,
    savedBatchBlocked: Boolean(job?.ownerId && job.status !== "done") };
  const sourceTabId = sender?.tab?.id;
  if (job.sourceTabId !== sourceTabId) job = await restoreBatchControllerIfOrphaned(job, sender, accountId);
  if (!job || job.ownerId !== accountId) return { ok: true, recovery: null };
  if (job.sourceTabId !== sourceTabId) {
    if (job.status === "done") return { ok: true, recovery: null, nudge: false };
    return {
      ok: true,
      recovery: null,
      nudge: ["paused", "expired"].includes(job.status) && getBatchWorkTabIds(job).includes(sourceTabId),
      recoveryStatus: batchRecoveryStatus(job),
      includeBackPhoto: job.includeBackPhoto === true,
      ownerId: job.ownerId,
      batchId: job.batchId,
    };
  }
  if (job.status === "running" && activeTabJob?.batchId !== job.batchId) {
    if (!activeTabJob) {
      reattachRunningBatch(job);
    }
  }
  const review = await mutateBatchReviews(records => records[job.batchId]);
  return { ok: true, recovery: { ...publicBatchRecovery(job),
    review: review?.ownerId === accountId ? publicBatchReview(review) : undefined } };
}

function withBatchRecoveryControl(operation, { cancelOnStop = false } = {}) {
  // Capture arrival order before waiting behind another recovery request.
  const stopEpoch = batchStopEpoch;
  const result = batchRecoveryControlQueue.then(() => cancelOnStop && stopEpoch !== batchStopEpoch
    ? { ok: false, stopped: true, error: "Batch stopped." }
    : operation());
  batchRecoveryControlQueue = result.catch(() => {});
  return result;
}

// Only admission is serialized. Capacity checks, running work and Stop never
// wait behind a long-running job or a recovery metadata request.
function withTabJobAdmission(operation) {
  const result = tabJobAdmissionQueue.then(operation);
  tabJobAdmissionQueue = result.catch(() => {});
  return result;
}

function focusBatchRecovery(sender, batchId) {
  return withBatchRecoveryControl(() => focusBatchRecoveryIntent(sender, batchId));
}

async function focusBatchRecoveryIntent(sender, batchId) {
  const job = await getStoredBatchRecovery();
  const accountId = (await getStoredSession())?.user?.id;
  const callerTabId = sender?.tab?.id;
  const review = batchId && job?.batchId === batchId && isBatchCreditPause(job) &&
    (await chrome.storage.local.get(BATCH_REVIEW_STORAGE_KEY))[BATCH_REVIEW_STORAGE_KEY]?.[batchId];
  const reviewedTab = review?.ownerId === accountId && Number.isInteger(callerTabId) &&
    review?.tabs?.includes(callerTabId) && isBatchCreateTab(sender.tab);
  if (
    !job ||
    (batchId && job.batchId !== batchId) ||
    !accountId || job.ownerId !== accountId ||
    !["paused", "expired"].includes(job.status) ||
    (!reviewedTab && !getBatchWorkTabIds(job).includes(callerTabId))
  ) {
    return { ok: false, error: "Batch recovery is unavailable from this tab." };
  }

  const existingSource = await getTabIfPresent(job.sourceTabId);
  if (isBatchCreateTab(existingSource)) {
    await activateTab(existingSource.id);
    sendTabMessage(existingSource.id, {
      type: "SHOW_BATCH_RECOVERY",
      showPlans: !!reviewedTab && isBatchCreditPause(job),
      recovery: publicBatchRecovery(job),
    }).catch(() => {});
    return { ok: true, sourceTabId: existingSource.id, recreated: false };
  }

  let createUrl;
  try {
    const callerUrl = new URL(sender.tab.url);
    if (
      callerUrl.protocol !== "https:" ||
      !/(^|\.)vinted\.[a-z.]+$/i.test(callerUrl.hostname)
    ) {
      throw new Error("Invalid Vinted tab.");
    }
    callerUrl.pathname = "/items/new";
    callerUrl.search = "";
    callerUrl.hash = "";
    createUrl = callerUrl.toString();
  } catch {
    return { ok: false, error: "Could not open the batch tab." };
  }

  const sourceTab = await createActiveTab(createUrl);
  await persistBatchRecovery(job, { sourceTabId: sourceTab.id, hadIssues: true });
  await waitForBatchTabReady(sourceTab.id);
  await sendTabMessage(sourceTab.id, {
    type: "SHOW_BATCH_RECOVERY",
    recovery: publicBatchRecovery(job),
  });
  return { ok: true, sourceTabId: sourceTab.id, recreated: true };
}

function resumeBatchGeneration(message, sender) {
  return withBatchRecoveryControl(() => resumeBatchGenerationIntent(message, sender), { cancelOnStop: true })
    .catch(error => ({ ok: false, stopped: error.stopped === true, error: error.message || "Could not resume this batch." }));
}

async function resumeBatchGenerationIntent(message, sender) {
  if (activeTabJob) return { ok: false, error: "Another batch is already running." };
  const job = await getStoredBatchRecovery();
  if (!job) return { ok: false, error: "This saved batch is no longer available." };
  if (!job.ownerId || job.ownerId !== (await getStoredSession())?.user?.id) {
    return { ok: false, error: "Sign in with the account that started this batch before continuing." };
  }
  if (message.batchId !== job.batchId || (sender?.tab?.id !== job.sourceTabId && !getBatchWorkTabIds(job).includes(sender?.tab?.id))) {
    return { ok: false, error: "This saved batch is no longer available from this control." };
  }
  if (message.checkoutUpdatedAt !== undefined) {
    if (job.updatedAt !== message.checkoutUpdatedAt || job.status !== "paused" ||
        job.sourceTabId !== sender.tab.id || !job.completedCount || !isBatchCreditPause(job))
      return {ok:false, error:"The saved batch changed. Reopen Batch."};
    job.checkoutOrigin = new URL(sender.url).origin;
  }
  if (job.discardRequested) return { ok: false, discardPending: true,
    error: "Finish discarding this batch.", recovery: publicBatchRecovery(job) };
  const resumeStopRevision = Number(job.stopRevision || 0);
  if (job.completedCount >= job.groups.length) {
    return {
      ok: true,
      done: true,
      batchId: job.batchId,
      inputSource: job.inputSource,
      recovery: publicBatchRecovery(job),
    };
  }
  if (job.completedCount >= job.capacityEnd || (job.includeBackPhoto && job.deferredItems?.length && !job.currentGenerationAttemptId)) {
    const { capacity, error } = await getBatchCapacity();
    const count = affordableBatchItems(job, capacity);
    if (!count) return {
      ok: false, error: error || capacity?.message || "Add credits to resume the remaining items.",
      creditTier: capacity?.tier,
      remainingCredits: job.includeBackPhoto ? remainingBatchPlan(job).total : undefined,
      creditPause: (job.includeBackPhoto ? canBuyBatchCredits(capacity) : outOfBatchCredits(capacity)) &&
        job.completedCount > 0 &&
        !job.deferredItems?.length && isBatchCreditPause(job),
    };
    job.trialBatch = capacity.requiresPaidBatch === true;
    job.capacityEnd = job.completedCount + count;
  }
  await persistBatchRecovery(job, { hadIssues: true });
  try {
    job.groups = await refreshBatchRecoveryGroups(job);
  } catch (error) {
    const expired = error.expired === true;
    await persistBatchRecovery(job, {
      status: expired ? "expired" : "paused",
      message: error.message,
      reason: expired ? "recovery_files_expired" : "recovery_check_failed",
    });
    return {
      ok: false,
      expired,
      batchId: job.batchId,
      inputSource: job.inputSource,
      error: error.message,
    };
  }
  return withTabJobAdmission(async () => {
    if (activeTabJob) return { ok: false, error: "Another tab job is already running." };
    if ((await getStoredSession())?.user?.id !== job.ownerId) return { ok: false, error: "Sign in with the account that started this batch before continuing." };
    if (activeTabJob) return { ok: false, error: "Another tab job is already running." };
    activeTabJob = job;
    try {
      await clearBatchRecoveryNudges(job);
      const pending = (await chrome.storage.local.get(BATCH_GENERATION_REQUEST_KEY))[BATCH_GENERATION_REQUEST_KEY];
      const pinned = pending?.batchId === job.batchId && !isCompletedBatchGenerationRequest(pending, job);
      const first = job.groups.findIndex((_, i) => !readyBatchItems(job).includes(i + 1)) + 1;
      const next = pinned ? pending.itemIndex : first;
      const reusable = next === job.currentItemIndex && job.currentWorkTabId &&
        await sendTabMessage(job.currentWorkTabId, { type: "BATCH_EMPTY_TAB", batchId: job.batchId }).catch(() => null);
      await persistBatchRecovery(job, {
        deferredItems: pinned ? (job.deferredItems || []) : [],
        currentItemIndex: next, currentGenerationAttemptId: null,
        status: "running",
        message: null,
        reason: null,
        sourceTabId: sender?.tab?.id || job.sourceTabId,
        currentWorkTabId: reusable?.ok ? job.currentWorkTabId : null,
      }, { resume: true, expectedStopRevision: resumeStopRevision });
    } catch (error) {
      if (activeTabJob === job) activeTabJob = null;
      throw error;
    }
    if (message.checkoutUpdatedAt !== undefined && job.checkoutOrigin &&
        (await getStoredSession())?.user?.is_anonymous) await guestCheckout.admitted(job);
    runBatchGenerationJob(job);
    return {
      ok: true,
      batchId: job.batchId,
      inputSource: job.inputSource,
      completedCount: job.completedCount,
      total: job.groups.length,
      diagnostics: batchEvidenceContext(job),
    };
  });
}

function discardBatchRecovery(message, sender) {
  return withBatchRecoveryControl(() => discardBatchRecoveryIntent(message, sender), { cancelOnStop: true });
}

async function discardBatchRecoveryIntent(message, sender) {
  const job = await getStoredBatchRecovery();
  const accountId = (await getStoredSession())?.user?.id;
  const callerId = sender?.tab?.id;
  // Closing an older completed overview never discards a newer active batch.
  if (message.batchId && job?.batchId !== message.batchId) {
    const record = (await chrome.storage.local.get(BATCH_REVIEW_STORAGE_KEY))[BATCH_REVIEW_STORAGE_KEY]?.[message.batchId];
    if (accountId && record?.ownerId === accountId && record.sourceTabId === callerId &&
        Number(record.expiresAt) > Date.now() && record.completion?.status === "done") return { ok: true };
  }
  if (!job) return { ok: true };
  if (!accountId || job.ownerId !== accountId || message.batchId !== job.batchId ||
      (callerId !== job.sourceTabId && !getBatchWorkTabIds(job).includes(callerId))) {
    return { ok: false, error: "This batch is unavailable for this tab and account." };
  }
  if (activeTabJob?.kind === "batch") {
    return { ok: false, error: "The batch is still running." };
  }
  if (job.status !== "done") await persistBatchRecovery(job, {
    discardRequested: true, reason: "discard_pending", message: "Discard not finished.",
  });
  if (job.status !== "done" && !await cleanupBatchUploadSession(job, "cancelled")) {
    return incompleteBatchDiscard(job, "Could not finish discarding. Try again.");
  }
  const requestCleared = await clearBatchGenerationRequest(job, { discard: true }).catch(() => false);
  if (!requestCleared) return incompleteBatchDiscard(job, "Could not clear the saved batch. Try again.");
  const removed = await removeBatchRecoveryIfCurrent(job).catch(() => false);
  if (!removed) return incompleteBatchDiscard(job, "Could not clear the saved batch. Try again.");
  await clearBatchRecoveryNudges(job);
  if (job.status !== "done" && sender.url)
    await draftCache.discard(accountId, new URL(sender.url).origin, job.batchId).catch(() => {});
  return { ok: true };
}

async function incompleteBatchDiscard(job, error) {
  if (job.status === "done") return { ok: false, error };
  await persistBatchRecovery(job, { reason: "discard_pending", message: error }).catch(() => {});
  await notifyBatchRecoveryNudge(job);
  return { ok: false, error, discardPending: true, recovery: publicBatchRecovery(job) };
}

function mutateBatchGenerationRequest(operation) {
  const result = batchGenerationRequestQueue.then(operation);
  batchGenerationRequestQueue = result.catch(() => {});
  return result;
}

function isCompletedBatchGenerationRequest(pending, job) {
  return pending?.accountId === job.ownerId && pending.batchId === job.batchId &&
    readyBatchItems(job).includes(Number(pending.itemIndex));
}

function clearBatchGenerationRequest(job, { discard = false } = {}) {
  return mutateBatchGenerationRequest(async () => {
    const pending = (await chrome.storage.local.get(BATCH_GENERATION_REQUEST_KEY))[BATCH_GENERATION_REQUEST_KEY];
    if (!pending) return true;
    if (pending.accountId !== job.ownerId || pending.batchId !== job.batchId) return false;
    if (!discard && !isCompletedBatchGenerationRequest(pending, job)) return false;
    // Retry only this local, idempotent removal. Never replay generation or
    // discard another account's or an unfinished item's prepared request.
    await chrome.storage.local.remove(BATCH_GENERATION_REQUEST_KEY).catch(() =>
      chrome.storage.local.remove(BATCH_GENERATION_REQUEST_KEY));
    return true;
  });
}

async function batchGenerationRequest(message, sender, save = false) {
  return mutateBatchGenerationRequest(async () => {
    const job = await getStoredBatchRecovery();
    const accountId = (await getStoredSession())?.user?.id;
    const itemIndex = Math.floor(Number(message?.itemIndex));
    if (!job || job.status !== "running" || !accountId || job.ownerId !== accountId || message.userId !== accountId ||
        message.batchId !== job.batchId || sender?.tab?.id !== job.currentWorkTabId ||
        itemIndex !== job.currentItemIndex || readyBatchItems(job).includes(itemIndex)) {
      return { ok: false, error: "This batch item is no longer active for the signed-in account." };
    }
    let pending = (await chrome.storage.local.get(BATCH_GENERATION_REQUEST_KEY))[BATCH_GENERATION_REQUEST_KEY];
    if (pending && (Number(pending.expiresAt) <= Date.now() || isCompletedBatchGenerationRequest(pending, job))) {
      await chrome.storage.local.remove(BATCH_GENERATION_REQUEST_KEY);
      pending = null;
    }
    if (pending && (pending.accountId !== accountId || pending.batchId !== job.batchId || pending.itemIndex !== itemIndex)) {
      return { ok: false, error: "A different saved generation must be reviewed before continuing." };
    }
    if (save) {
      const request = message.request;
      if (!request || typeof request.requestId !== "string" || !request.requestId || request.requestId.length > 128 ||
          typeof request.requestBodyJson !== "string" || new TextEncoder().encode(request.requestBodyJson).length > 4 * 1024 * 1024) {
        return { ok: false, error: "Could not save the generation request safely. Your photos are still saved." };
      }
      let body;
      try { body = JSON.parse(request.requestBodyJson); } catch { return { ok: false, error: "Invalid generation request." }; }
      if (body?.generationMode !== "batch" || !Array.isArray(body.imageUrls) || !body.imageUrls.length || body.imageUrls.length > 20) {
        return { ok: false, error: "Invalid batch generation request." };
      }
      if (pending && (pending.requestId !== request.requestId || pending.requestBodyJson !== request.requestBodyJson) &&
          !(message.replaceDefinitive === true && message.previousRequestId === pending.requestId)) {
        return { ok: false, error: "The saved generation request changed. Your photos are still saved." };
      }
      pending = {
        accountId, batchId: job.batchId, itemIndex,
        requestId: request.requestId, requestBodyJson: request.requestBodyJson,
        payloadFallback: request.payloadFallback || null,
        createdAt: pending?.createdAt || Date.now(), expiresAt: job.expiresAt,
      };
      await chrome.storage.local.set({ [BATCH_GENERATION_REQUEST_KEY]: pending });
      if (job.currentGenerationAttemptId !== body.generationAttemptId) {
        await persistBatchRecovery(job, { currentGenerationAttemptId: body.generationAttemptId });
        if (activeTabJob?.batchId === job.batchId) activeTabJob.currentGenerationAttemptId = body.generationAttemptId;
        void globalThis.AutoListerTelemetry?.track("batch_item_started", { batchId: job.batchId, generationAttemptId: body.generationAttemptId, itemIndex }, "extension_background", false, job.ownerId);
      }
    }
    return { ok: true, request: pending || null };
  }).catch(() => ({ ok: false, error: "Could not save or read this generation safely. Your photos are still saved." }));
}

function validateWardrobeRewriteRequest(message, sender, available) {
  const sourceTabId = sender?.tab?.id;
  const sourceUrl = sender?.tab?.url || sender?.url;
  if (!Number.isInteger(sourceTabId) || sourceTabId <= 0 || !sourceUrl) {
    return { ok: false, error: "Could not find the current Vinted tab." };
  }

  let source;
  try {
    source = new URL(sourceUrl);
  } catch (err) {
    return { ok: false, error: "Could not verify the current Vinted tab." };
  }
  if (source.protocol !== "https:") {
    return { ok: false, error: "Wardrobe rewrites require a secure Vinted tab." };
  }

  const items = Array.isArray(message.items) ? message.items : [];
  if (!items.length) return { ok: false, error: "No wardrobe items were provided." };
  if (items.length > available) {
    return { ok: false, error: "Selected items exceed your available listings." };
  }
  if (!["replace", "review"].includes(message.applyMode)) {
    return { ok: false, error: "Unsupported rewrite mode." };
  }
  if (
    !SUPPORTED_LANGUAGE_CODES.has(message.titleLanguageCode) ||
    !SUPPORTED_LANGUAGE_CODES.has(message.descriptionLanguageCode)
  ) {
    return { ok: false, error: "Unsupported language." };
  }
  if (
    message.descriptionFooterIncluded !== undefined &&
    typeof message.descriptionFooterIncluded !== "boolean"
  ) {
    return { ok: false, error: "Unsupported saved note preference." };
  }

  const ids = new Set();
  for (const item of items) {
    const itemId = item?.id;
    if (typeof itemId !== "string" || !/^\d+$/.test(itemId) || ids.has(itemId)) {
      return { ok: false, error: "Wardrobe items must have unique numeric IDs." };
    }
    ids.add(itemId);

    try {
      const editUrl = new URL(item.editUrl);
      if (
        editUrl.protocol !== "https:" ||
        editUrl.origin !== source.origin ||
        editUrl.pathname !== `/items/${itemId}/edit` ||
        editUrl.search ||
        editUrl.hash
      ) {
        return { ok: false, error: "Wardrobe item edit URLs are invalid." };
      }
    } catch (err) {
      return { ok: false, error: "Wardrobe item edit URLs are invalid." };
    }
  }

  return { ok: true, sourceTabId, items };
}

async function sendWardrobeRewriteItem(tabId, message) {
  let loadingObserved = false;
  const onUpdated = (updatedTabId, changeInfo) => {
    if (updatedTabId === tabId && changeInfo.status === "loading") loadingObserved = true;
  };
  // Observe only this in-flight edit tab. Do not infer a navigation from a
  // generic port failure, or replay a generation whose result may be charged.
  chrome.tabs.onUpdated.addListener(onUpdated);
  try {
    return await sendTabMessage(tabId, message);
  } catch (error) {
    if (/message (?:channel|port) closed|receiving end does not exist|no tab with id/i.test(error.message || "")) {
      const state = await new Promise(resolve => {
        chrome.tabs.get(tabId, tab => {
          const lookupError = chrome.runtime.lastError;
          resolve({
            tab: lookupError ? null : tab,
            closed: /no tab with id/i.test(lookupError?.message || ""),
          });
        });
      });
      error.errorCode = "WARDROBE_MESSAGE_CHANNEL_CLOSED";
      error.reason = state.closed ? "work_tab_closed" : state.tab && loadingObserved
        ? "work_tab_loading" : "message_channel_closed";
    }
    throw error;
  } finally {
    chrome.tabs.onUpdated.removeListener(onUpdated);
  }
}

async function runWardrobeRewriteJob(job) {
  let activeItemIndex = 0;
  let completedCount = 0;

  notifyWardrobeRewriteProgress(job, {
    status: "queued",
    current: 0,
    total: job.items.length,
  });

  try {
    for (let index = 0; index < job.items.length; index += 1) {
      const item = job.items[index];
      activeItemIndex = index + 1;
      notifyWardrobeRewriteProgress(job, {
        status: "opening_tab",
        current: activeItemIndex,
        total: job.items.length,
        itemIndex: activeItemIndex,
        itemId: item.id,
      });

      const workTab = await createActiveTab(item.editUrl);
      await waitForTabComplete(workTab.id);
      await waitForWardrobeRewriteTabReady(workTab.id, item.id);

      notifyWardrobeRewriteProgress(job, {
        status: "tab_ready",
        current: activeItemIndex,
        total: job.items.length,
        itemIndex: activeItemIndex,
        itemId: item.id,
      });
      notifyWardrobeRewriteProgress(job, {
        status: "generating",
        current: activeItemIndex,
        total: job.items.length,
        itemIndex: activeItemIndex,
        itemId: item.id,
      });

      const result = await sendWardrobeRewriteItem(workTab.id, {
        type: "RUN_WARDROBE_REWRITE_ITEM",
        itemId: item.id,
        itemIndex: activeItemIndex,
        totalItems: job.items.length,
        applyMode: job.applyMode,
        titleLanguageCode: job.titleLanguageCode,
        descriptionLanguageCode: job.descriptionLanguageCode,
        descriptionFooterIncluded: job.descriptionFooterIncluded,
      });
      if (!result?.ok) {
        throw new Error(result?.error || `Listing ${activeItemIndex} could not be rewritten.`);
      }

      completedCount = activeItemIndex;
      notifyWardrobeRewriteProgress(job, {
        status: "item_done",
        current: activeItemIndex,
        total: job.items.length,
        itemIndex: activeItemIndex,
        itemId: item.id,
      });
      if (index < job.items.length - 1) {
        await sleep(BATCH_ITEM_REVIEW_SETTLE_MS);
      }
    }

    notifyWardrobeRewriteProgress(job, {
      status: "done",
      current: job.items.length,
      total: job.items.length,
    });
  } catch (err) {
    console.error("[Background] Wardrobe rewrite failed:", err);
    notifyWardrobeRewriteProgress(job, {
      status: "failed",
      current: activeItemIndex,
      total: job.items.length,
      itemIndex: activeItemIndex,
      completedCount,
      reason: err.reason,
      errorCode: err.errorCode,
      message: err.message || "Wardrobe rewrite stopped.",
    });
  } finally {
    if (activeTabJob === job) activeTabJob = null;
  }
}

async function startWardrobeRewrite(message, sender) {
  if (activeTabJob) {
    return { ok: false, error: "Another tab job is already running." };
  }

  const capacityResult = await getBatchCapacity();
  if (!capacityResult.ok) {
    return {
      ok: false,
      error: capacityResult.error || "Could not check generation capacity.",
    };
  }

  const capacity = capacityResult.capacity || {};
  const available = Math.max(0, Math.floor(Number(capacity.available || 0)));
  if (!capacity.allowed || available <= 0) {
    return {
      ok: false,
      error: capacity.message || "You cannot generate more listings right now.",
    };
  }

  const request = validateWardrobeRewriteRequest(message, sender, available);
  if (!request.ok) return request;

  return withTabJobAdmission(async () => {
    const saved = await getStoredBatchRecovery();
    if (activeTabJob || saved?.status === "running") {
      return { ok: false, error: "Another tab job is already running." };
    }
    const job = {
      kind: "wardrobe-rewrite",
      sourceTabId: request.sourceTabId,
      items: request.items,
      applyMode: message.applyMode,
      titleLanguageCode: message.titleLanguageCode,
      descriptionLanguageCode: message.descriptionLanguageCode,
      descriptionFooterIncluded: message.descriptionFooterIncluded !== false,
    };
    activeTabJob = job;
    runWardrobeRewriteJob(job);
    return { ok: true, startedCount: job.items.length };
  });
}

async function getBatchCapacity() {
  let session = await ensureValidToken({ entryPoint: "batch_capacity" });
  if (!await settleFirstDraft(session)) return { ok: false, status: 503, reason: "service_unavailable" };
  if (!session?.access_token) {
    return {
      ok: false,
      status: 401,
      reason: "auth_required",
      error: "Please sign in again before generating.",
    };
  }

  try {
    let response;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      response = await fetch(`${API_BASE}/api/user/batch-capacity`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "X-Autolister-Extension-Version": chrome.runtime.getManifest().version,
        },
      });
      if (response.status !== 401 || attempt === 1) break;
      session = await refreshTokenWithRetry(3, { entryPoint: "batch_capacity_unauthorized" });
      if (!session?.access_token) break;
    }
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        reason: response.status === 401 ? "auth_required" : "service_unavailable",
        error: payload.error || "Could not check generation capacity.",
      };
    }

    // An older API can mark every packless account as a one-item trial.
    // Normalize once so the organizer, worker and saved batch agree.
    if (payload.requiresPaidBatch && (payload.limits?.freeLifetime > 1 || payload.available > 1)) {
      payload.requiresPaidBatch = false;
    }
    return { ok: true, capacity: payload };
  } catch (err) {
    console.error("[Background] Batch capacity exception:", err);
    return {
      ok: false,
      reason: "service_unavailable",
      error: "Connection issue. Please try again.",
    };
  }
}

// --- EVENT LISTENERS ---

function isAllowedExternalSender(sender) {
  if (sender?.origin) return sender.origin === "https://autolister.app";
  try {
    return sender?.url
      ? new URL(sender.url).origin === "https://autolister.app"
      : false;
  } catch (err) {
    return false;
  }
}

function isAllowedAuthHandoffSender(sender) {
  try {
    const url = sender?.url ? new URL(sender.url) : null;
    if (url) {
      return (
        url.origin === "https://autolister.app" &&
        url.pathname === "/auth/callback"
      );
    }
  } catch (err) {
    return false;
  }
  return false;
}

function buildPublicUserProfileResponse(supabaseSession, userProfile) {
  const user = supabaseSession?.user || null;
  return {
    installed: true,
    signedIn: Boolean(user),
    user: user
      ? {
          id: user.id || null,
          email: user.email || null,
        }
      : null,
    profile: userProfile
      ? {
          subscription_tier: userProfile.subscription_tier || "free",
          subscription_status: userProfile.subscription_status || "free",
          credits_balance: userProfile.credits_balance || 0,
        }
      : null,
  };
}

async function trackAuthHandoffSuccess(session, authEvent = "auth_handoff") {
  if (!session?.user?.id) return;
  observeAuthSession({ event: "auth_success",
    context: { reason: authEvent } }, session.user.id);
  try {
    const prepared = globalThis.AutoListerTelemetry?.prepare("auth_success", { reason: authEvent }, "extension_external_auth");
    if (prepared) void globalThis.AutoListerBackgroundTelemetry?.accept(prepared.event, session.user.id, false, true).catch(() => {});
  } catch { /* Telemetry cannot delay or fail authentication. */ }
}

async function acceptExternalAuthHandoff(rawSession) {
  const accessToken =
    typeof rawSession?.access_token === "string" ? rawSession.access_token : "";
  const refreshToken =
    typeof rawSession?.refresh_token === "string"
      ? rawSession.refresh_token
      : "";
  if (!accessToken || !refreshToken) {
    return { ok: false, error: "invalid_session" };
  }

  const previousSession = await getStoredSession();
  const { data, error } = await observeInteractiveAuth(() => supabaseClient.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  }));
  if (error || !data?.session) {
    if (previousSession) await setStoredSession(previousSession);
    return {
      ok: false,
      error: error?.message || "session_set_failed",
    };
  }

  await setStoredSession(data.session);
  if (typeof guestCheckout !== "undefined") void guestCheckout.recover(data.session.user?.id);
  await updateAndStoreUserProfile();
  await trackAuthHandoffSuccess(data.session);
  return { ok: true };
}

async function verifyEmailOtp({ email, token }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const normalizedToken = String(token || "").replace(/\D/g, "");
  if (!normalizedEmail.includes("@") || normalizedToken.length !== 6) {
    return { ok: false, error: "invalid_otp" };
  }

  const { data, error } = await observeInteractiveAuth(() => supabaseClient.auth.verifyOtp({
    email: normalizedEmail,
    token: normalizedToken,
    type: "email",
  }));
  if (error || !data?.session) {
    return {
      ok: false,
      error: error?.message || "otp_verification_failed",
    };
  }

  await setStoredSession(data.session);
  if (typeof guestCheckout !== "undefined") void guestCheckout.recover(data.session.user?.id);
  await updateAndStoreUserProfile();
  await trackAuthHandoffSuccess(data.session, "email_otp");
  return {
    ok: true,
    email: data.session.user?.email || normalizedEmail,
  };
}

function closeHandoffTab(sender, delayMs = 0) {
  const tabId = sender?.tab?.id;
  if (typeof tabId !== "number") return;
  const close = () => {
    try {
      chrome.tabs.remove(tabId, () => {
        if (chrome.runtime.lastError) {
          console.debug(
            "Could not close callback tab:",
            chrome.runtime.lastError.message,
          );
        }
      });
    } catch (error) {
      console.debug("Could not close callback tab:", error);
    }
  };
  const delay = Math.min(Math.max(Number(delayMs) || 0, 0), 5000);
  if (delay > 0) {
    setTimeout(close, delay);
  } else {
    close();
  }
}

// Associate the hosted checkout with the exact paused member batch. The
// success page is a return signal. Capacity is checked again by the worker.
chrome.tabs.onUpdated?.addListener((tabId, change) => {
  if (!change.url) return;
  void (async () => {
    const item = (await chrome.storage.session.get(BATCH_CHECKOUT_KEY))[BATCH_CHECKOUT_KEY];
    if (item?.tabId !== tabId) return;
    if (!isBatchCreateTab({url:change.url}) || new URL(change.url).origin !== item.origin)
      await chrome.storage.session.remove(BATCH_CHECKOUT_KEY);
  })().catch(() => {});
});
async function rememberBatchCheckout(message, sender, url) {
  const checkout = new URL(url);
  const sessionId = checkout.pathname.match(/^\/[cg]\/pay\/(cs_[a-zA-Z0-9_]+)\/?$/)?.[1];
  if (!sessionId || checkout.origin !== "https://checkout.stripe.com") return;
  if (message.previewRevision) {
    if (!firstDraftSender(sender) || !validReceipt(message.previewRevision) || !message.expectedAccountId) return;
    const saved = await batchPreviewRequest({type:"BATCH_PREVIEW_LOAD", ownerId:message.expectedAccountId,
      revision:message.previewRevision},sender);
    if (!saved?.firstCompleted || saved.revision !== message.previewRevision || saved.ownerId !== message.expectedAccountId)
      return;
    await chrome.storage.session.set({[BATCH_CHECKOUT_KEY]:{
      sessionId, previewRevision:message.previewRevision, ownerId:saved.ownerId, tabId:sender.tab.id,
      origin:new URL(sender.url).origin, expires:Date.now()+30*60*1000,
    }});
    return;
  }
  const job = await getStoredBatchRecovery();
  if (!job || job.batchId !== message.resumeBatchId ||
      job.sourceTabId !== sender.tab?.id || job.ownerId !== message.expectedAccountId ||
      !job.completedCount || !isBatchCreditPause(job)) return;
  await chrome.storage.session.set({[BATCH_CHECKOUT_KEY]:{
    sessionId, batchId:job.batchId, ownerId:job.ownerId, tabId:job.sourceTabId,
    updatedAt:job.updatedAt, origin:new URL(sender.url).origin, expires:Date.now()+30*60*1000,
  }});
}

// A signed-out batch has an ordered preview, not yet a running member job.
// Only the specific fulfilled receipt can authorize that preview to start.
async function confirmedPreviewPayment(pending) {
  const session = await getStoredSession();
  if (!session?.access_token || session.user?.id !== pending.ownerId || !session.user.email_confirmed_at ||
      !session.user.email || !validReceipt(pending.previewRevision)) return false;
  const response = await fetch(API_BASE + "/api/stripe/verify-session?session_id=" + encodeURIComponent(pending.sessionId), {
    cache:"no-store", credentials:"omit", redirect:"error", signal:AbortSignal.timeout(10000),
  });
  if (!response.ok) return false;
  const receipt = await response.json();
  return receipt.valid === true && receipt.fulfilled === true && !receipt.guest_checkout &&
    receipt.session?.id === pending.sessionId &&
    normalizeEmail(receipt.session.customer_email) === normalizeEmail(session.user.email);
}

async function returnToMemberBatch(sender) {
  if (sender.frameId !== 0 || !sender.tab || !sender.url) return false;
  const url = new URL(sender.url);
  const ids = url.searchParams.getAll("session_id");
  if (url.origin !== "https://autolister.app" || !/^\/success\/?$/.test(url.pathname) ||
      ids.length !== 1 || url.searchParams.has("preview") || url.searchParams.has("dev")) return false;
  const pending = (await chrome.storage.session.get(BATCH_CHECKOUT_KEY))[BATCH_CHECKOUT_KEY];
  if (!pending || pending.sessionId !== ids[0] || pending.expires <= Date.now()) return false;
  const tab = await getTabIfPresent(pending.tabId);
  if (!isBatchCreateTab(tab) || tab.pendingUrl || new URL(tab.url).origin !== pending.origin) return false;
  const {capacity} = await getBatchCapacity();
  if (!capacity?.allowed || capacity.requiresPaidBatch || !(capacity.available > 0)) return false;
  if (pending.previewRevision) {
    if (!await confirmedPreviewPayment(pending)) return false;
  } else {
    const {recovery} = await getBatchRecovery({tab});
    if (!recovery || !affordableBatchItems(recovery, capacity) || recovery.batchId !== pending.batchId || recovery.ownerId !== pending.ownerId ||
        recovery.updatedAt !== pending.updatedAt || recovery.status !== "paused" || recovery.discardRequested) return false;
  }
  const source = await getTabIfPresent(tab.id);
  if (!isBatchCreateTab(source) || source.pendingUrl || new URL(source.url).origin !== pending.origin) return false;
  const active = await activateTab(tab.id);
  if (!isBatchCreateTab(active) || active.pendingUrl || new URL(active.url).origin !== pending.origin) return false;
  const latest = (await chrome.storage.session.get(BATCH_CHECKOUT_KEY))[BATCH_CHECKOUT_KEY];
  if (latest?.sessionId !== pending.sessionId || (await getStoredSession())?.user?.id !== pending.ownerId) return false;
  await chrome.storage.session.remove(BATCH_CHECKOUT_KEY);
  const received = await sendTabMessage(tab.id, {type:"BATCH_CHECKOUT_RETURN",
    ...(pending.previewRevision ? {previewRevision:pending.previewRevision} : {}),
    origin:pending.origin, ownerId:pending.ownerId, batchId:pending.batchId, updatedAt:pending.updatedAt});
  if (!received?.ok) return false;
  if (sender.tab.openerTabId === tab.id && sender.tab.id !== tab.id) {
    const receipt = await getTabIfPresent(sender.tab.id);
    if (receipt?.url === sender.url && !receipt.pendingUrl) closeHandoffTab(sender);
  }
  return true;
}

async function notifyVintedTabsCheckoutFulfilled() {
  try {
    const tabs = await chrome.tabs.query({
      url: [
        "*://*.vinted.at/*",
        "*://*.vinted.be/*",
        "*://*.vinted.cz/*",
        "*://*.vinted.de/*",
        "*://*.vinted.dk/*",
        "*://*.vinted.es/*",
        "*://*.vinted.fi/*",
        "*://*.vinted.fr/*",
        "*://*.vinted.gr/*",
        "*://*.vinted.hr/*",
        "*://*.vinted.hu/*",
        "*://*.vinted.ie/*",
        "*://*.vinted.it/*",
        "*://*.vinted.lt/*",
        "*://*.vinted.lu/*",
        "*://*.vinted.nl/*",
        "*://*.vinted.pt/*",
        "*://*.vinted.ro/*",
        "*://*.vinted.pl/*",
        "*://*.vinted.se/*",
        "*://*.vinted.sk/*",
        "*://*.vinted.co.uk/*",
        "*://*.vinted.com.au/*",
        "*://*.vinted.com/*",
      ],
    });

    await Promise.allSettled(
      tabs.map((tab) =>
        tab.id
          ? chrome.tabs.sendMessage(tab.id, { type: "CHECKOUT_FULFILLED" })
          : Promise.resolve(),
      ),
    );
  } catch (error) {
    console.debug("Could not notify Vinted tabs after checkout:", error);
  }
}

async function openActionPopup() {
  try {
    await chrome.action.openPopup();
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "Unable to open extension popup.",
    };
  }
}

async function openAuthTab() {
  try {
    await chrome.tabs.create({
      url: chrome.runtime.getURL("popup.html?source=vinted_signin_fallback"),
      active: true,
    });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "Unable to open AutoLister sign-in.",
    };
  }
}

chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  if (!isAllowedExternalSender(sender)) {
    return false;
  }

  if (message?.type === "PING") {
    sendResponse({ installed: true });
    return false;
  }
  if (message?.type === "GUEST_CHECKOUT_RETURN" || message?.type === "GUEST_CHECKOUT_CANCEL") {
    guestCheckout.focusReturn(message, sender).then(sendResponse, () => sendResponse({ ok: false }));
    return true;
  }

  // Tabs already open during installation do not receive the content script.
  if (message?.type === "CAPTURE_ATTRIBUTION") {
    captureWebsiteAttribution(message.attribution, sender).then(sendResponse,
      () => sendResponse({ ok: false, error: "attribution_storage_unavailable" }));
    return true;
  }

  if (message?.type === "GET_BILLING_PORTAL") {
    if (!sender.url || !/^https:\/\/autolister\.app\/(?:(?:fr|de|nl|pl|es|it|pt|el)\/)?pricing\/?(?:[?#]|$)/.test(sender.url)) return false;
    getBillingPortal(message).then(sendResponse);
    return true;
  }

  if (message?.type === "GET_USER_PROFILE") {
    chrome.storage.local.get(["supabaseSession", "userProfile"], (data) => {
      sendResponse(
        buildPublicUserProfileResponse(data.supabaseSession, data.userProfile),
      );
    });
    return true;
  }

  if (
    message?.type === "OPEN_SIGNIN_POPUP" ||
    message?.type === "OPEN_POPUP"
  ) {
    openActionPopup().then(sendResponse);
    return true;
  }

  if (message?.type === "AUTH_HANDOFF") {
    if (!isAllowedAuthHandoffSender(sender)) return false;
    acceptExternalAuthHandoff(message.session).then((response) => {
      sendResponse(response);
      if (response?.ok) closeHandoffTab(sender, message.closeDelayMs);
    });
    return true;
  }

  if (message?.type === "CHECKOUT_FULFILLED") {
    updateAndStoreUserProfile()
      .then(() => returnToMemberBatch(sender))
      .then(resumed => resumed || notifyVintedTabsCheckoutFulfilled())
      .then(() => sendResponse({ ok: true }))
      .catch((error) =>
        sendResponse({
          ok: false,
          error: error?.message || "Unable to refresh profile.",
        }),
      );
    return true;
  }

  return false;
});

/**
 * Main message handler for requests from other parts of the extension.
 */
const listingTourClaims = new Map();
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // The durable telemetry listener owns these acknowledgements. A second reply
  // here would win the race before storage or server acceptance completes.
  if (["AUTOLISTER_TELEMETRY", "AUTOLISTER_TELEMETRY_FLUSH"].includes(message?.type)) return false;
  (async () => {
    switch (message.type) {
      case "GUEST_CHECKOUT_FIELD":
      case "GUEST_CHECKOUT_START":
      case "GUEST_CHECKOUT_STATUS":
        sendResponse(await guestCheckout.handle(message, sender));
        break;
      case "GUEST_BATCH_FIRST_TAB":
        sendResponse(await openGuestBatchFirstTab(message, sender));
        break;
      case "BATCH_PREVIEW_SAVE":
      case "BATCH_PREVIEW_LOAD":
      case "BATCH_PREVIEW_ADVANCE":
      case "BATCH_PREVIEW_CLEAR":
        sendResponse(await batchPreviewRequest(message, sender)
          .catch(() => ({ ok: false, error: "preview_unavailable" })));
        break;
      case "CREATE_FIRST_DRAFT":
        sendResponse(await createFirstDraft(message, sender).catch(() => ({ ok: false, status: 503 })));
        break;
      case "CLAIM_LISTING_TOUR": {
        const expected = message.expectedUserId;
        if (sender.id !== chrome.runtime.id || typeof expected !== "string" || !expected ||
          (expected === "guest" && !firstDraftSender(sender)) ||
          (listingTourClaims.get(expected) || 0) > Date.now()) {
          sendResponse({ ok: true, claimed: false });
          break;
        }
        // Reserve synchronously before storage reads, across tabs and origins.
        // The short lease expires if the page cannot render its introduction.
        listingTourClaims.set(expected, Date.now() + 5000);
        try {
          const key = "listingTourV1:" + expected;
          const data = await chrome.storage.local.get(["supabaseSession", key]);
          const session = data.supabaseSession;
          const claimed = !data[key] && (expected === "guest"
            ? !session?.access_token
            : session?.user?.id === expected && Boolean(session?.access_token));
          if (!claimed) listingTourClaims.delete(expected);
          sendResponse({ ok: true, claimed });
        } catch {
          listingTourClaims.delete(expected);
          sendResponse({ ok: false, claimed: false });
        }
        break;
      }
      case "LISTING_PHOTO_REQUEST":
      case "USER_MODEL_REQUEST": {
        const listingPhotos = message.type === "LISTING_PHOTO_REQUEST";
        const createPhotos = listingPhotos && message.method === "POST" && message.action === "create";
        if (listingPhotos && (createPhotos ? !Array.isArray(message.sources) || !message.sources.length || message.sources.length > 20 || message.sources.some(s => typeof s !== 'string' || s.length > 14000000) : !/^[0-9a-f-]{36}$/i.test(message.id || "") || !["GET", "POST"].includes(message.method) || (message.method === "POST" && !["resume", "retry", "cancel", "attached", "attachment_failed", "order_failed", "capacity"].includes(message.action)))) {
          sendResponse({ ok: false, status: 400, error: "Invalid photo request." }); break;
        }
        if (sender.id !== chrome.runtime.id || !message.expectedUserId || !["GET", "POST", "PATCH"].includes(message.method)) {
          sendResponse({ ok: false, status: 400, error: "Invalid model request." });
          break;
        }
        try {
          const expected = message.expectedUserId;
          let result;
          for (let attempt = 0; attempt < 2; attempt++) {
            const session = await ensureValidToken({}, { allowUsable: true, forceRefresh: attempt === 1, expectedUserId: expected });
            if (!session || session.user?.id !== expected) throw new Error("Sign in to the same account to open your model.");
            if ((createPhotos || message.body?.action === "create") && !await settleFirstDraft(session)) {
              sendResponse({ ok: false, status: 503 });
              return;
            }
            const endpoint = listingPhotos ? `/api/listing-model-photos${message.method === "GET" ? "?id=" + encodeURIComponent(message.id) : ""}` : "/api/user/model";
            result = await fetch(`${API_BASE}${endpoint}`, {
              method: message.method,
              headers: {
                Authorization: `Bearer ${session.access_token}`,
                "Content-Type": "application/json",
                "X-Autolister-Client": "extension",
                ...(listingPhotos ? { "X-Autolister-Photo-Mode": "single-v1" } : {}),
              },
              ...(message.method !== "GET" ? { body: JSON.stringify(createPhotos ? { action: "create", sources: message.sources, sourceKey: message.sourceKey } : listingPhotos ? { id: message.id, action: message.action } : message.body) } : {}),
              signal: AbortSignal.timeout(15000),
            });
            if (result.status !== 401) break;
          }
          const data = await result.json();
          if ((await getStoredSession())?.user?.id !== expected) throw new Error("Your account changed. Reopen your model.");
          sendResponse(result.ok ? { ok: true, data } : { ok: false, status: result.status, code: data.code, error: data.error });
        } catch (error) { sendResponse({ ok: false, error: error.message || "Your model could not be loaded." }); }
        break;
      }
      case "CAPTURE_ATTRIBUTION":
        try { sendResponse(await captureWebsiteAttribution(message.attribution, sender)); }
        catch { sendResponse({ ok: false, error: "attribution_storage_unavailable" }); }
        break;

      case "GET_USER_PROFILE":
        const { supabaseSession, userProfile } = await chrome.storage.local.get(
          ["supabaseSession", "userProfile"],
        );
        sendResponse({
          user: supabaseSession?.user || null,
          profile: userProfile || null,
        });
        break;

      case "GET_BILLING_PORTAL":
        sendResponse(sender.id === chrome.runtime.id ? await getBillingPortal(message) : null);
        break;

      case "GET_ACCESS_TOKEN":
        const accessDiagnostic = authRequestDiagnostic(message, "access_token_request");
        let session = await ensureValidToken(accessDiagnostic, {
          allowUsable: true, forceRefresh: message.forceRefresh === true,
          expectedUserId: message.expectedUserId,
        });
        if (session?.user?.id && (message.expectedUserId || message.authContext?.entryPoint === "generate")) {
          // A receipt claim can refresh credentials, or the seller can switch
          // accounts while it is in flight. Never pass on the stale token.
          const settled = await settleFirstDraft(session);
          const current = await getStoredSession();
          if (current?.user?.id !== session.user.id) {
            sendResponse({ accountChanged: true });
            break;
          }
          if (!settled) {
            sendResponse({ renewalPending: true, userId: session.user.id });
            break;
          }
          session = current;
        }
        observeAuthAction(accessDiagnostic, session?.access_token ? "credentials_returned" : "credentials_unavailable");
        sendResponse(
          session
            ? {
                access_token: session.access_token,
                expires_at: session.expires_at,
                userId: session.user?.id || null,
                ...(accessDiagnostic.parentOperationId && session.user?.id === accessDiagnostic.ownerId && accessDiagnostic.authRefreshOperationId
                  ? { authRefreshOperationId: accessDiagnostic.authRefreshOperationId } : {}),
              }
            : accessDiagnostic.accountChanged ? { accountChanged: true }
              : accessDiagnostic.renewalPending ? {
                  renewalPending: true, userId: accessDiagnostic.ownerId,
                  ...(accessDiagnostic.authRefreshOperationId ? { authRefreshOperationId: accessDiagnostic.authRefreshOperationId } : {}),
                } : null,
        );
        break;

      case "GET_VALID_SESSION":
        const validSession = await ensureValidToken({ entryPoint: "valid_session_request" });
        sendResponse(
          validSession?.user?.email
            ? {
                ok: true,
                email: validSession.user.email,
                userId: validSession.user.id || null,
                expires_at: validSession.expires_at || null,
              }
            : { ok: false, reason: "no_session" },
        );
        break;

      case "GET_USER_USAGE_COUNT":
        const usageCount = await fetchUserUsageCount();
        sendResponse(usageCount);
        break;

      case "AUTH_UPDATED":
        let freshLoginOwner;
        // The extension callback stores its session directly, outside the
        // background OTP/HTTPS handoff paths that already record fresh sign-in.
        if (sender.id === chrome.runtime.id &&
            sender.url?.split(/[?#]/, 1)[0] === chrome.runtime.getURL("callback.html")) {
          try {
            const callbackSession = await getStoredSession();
            if (callbackSession?.access_token && callbackSession.user?.id) {
              if (callbackSession.user.id === message.loginOwner)
                freshLoginOwner = callbackSession.user.id;
              observeAuthSession({ event: "auth_success", context: { reason: "auth_success" } }, callbackSession.user.id);
            }
          } catch { /* Observation cannot fail authentication or profile loading. */ }
        }
        if (typeof guestCheckout !== "undefined") void guestCheckout.recover(freshLoginOwner);
        await updateAndStoreUserProfile();
        sendResponse({ ok: true });
        break;

      case "VERIFY_EMAIL_OTP":
        sendResponse(await verifyEmailOtp(message));
        break;

      case "SIGN_OUT":
        const result = await handleSignOut();
        sendResponse(result);
        break;

      case "OPEN_POPUP":
        sendResponse(await openActionPopup());
        break;

      case "OPEN_AUTH_TAB":
        sendResponse(await openAuthTab());
        break;

      case "GET_FREE_LIMIT_PRO_PRICE": {
        const session = await ensureValidToken({ entryPoint: "free_limit_price" });
        if (!session?.access_token || session.user?.id !== message.expectedAccountId) {
          sendResponse({ ok: false });
          break;
        }
        const response = await fetch(
          `${API_BASE}/api/user/limit-followup-offer?surface=extension_paywall`,
          {
            headers: { Authorization: `Bearer ${session.access_token}` },
            signal: AbortSignal.timeout(10000),
          },
        );
        const quote = response.ok ? await response.json() : {};
        sendResponse({ ...quote, ok: response.ok && typeof quote.eligible === "boolean" });
        break;
      }
      case "CREATE_CHECKOUT": {
        const checkout = await createCheckout(message);
        if (checkout.ok && (message.resumeBatchId || message.previewRevision))
          await rememberBatchCheckout(message, sender, checkout.url).catch(() => {});
        sendResponse(checkout);
        break;
      }

      case "QUICKVINT_TAB_JOB_HEARTBEAT":
        sendResponse(await getTabJobHeartbeat(message, sender));
        break;

      case "GET_RUNTIME_INFO":
        sendResponse({ ok: true, batchDiagnosticsVersion: 2, draftRecovery: 2 });
        break;

      case "GET_BATCH_RECOVERY":
        sendResponse(await getBatchRecovery(sender));
        break;

      case "FOCUS_BATCH_RECOVERY":
        sendResponse(await focusBatchRecovery(sender, message.batchId));
        break;

      case "RESUME_BATCH_GENERATION":
        sendResponse(await resumeBatchGeneration(message, sender));
        break;

      case "STOP_BATCH_GENERATION": {
        const job = activeTabJob?.kind === "batch" ? activeTabJob : await getStoredBatchRecovery();
        const accountId = (await getStoredSession())?.user?.id;
        if (!job || !accountId || job.ownerId !== accountId || job.batchId !== message.batchId ||
            (job.sourceTabId !== sender?.tab?.id && !getBatchWorkTabIds(job).includes(sender?.tab?.id))) {
          sendResponse({ ok: false, error: "This batch is unavailable for this tab and account." });
          break;
        }
        if (job.discardRequested) {
          sendResponse({ ok: false, error: "Finish discarding this batch." });
          break;
        }
        job.stopRequested = true;
        batchStopEpoch++;
        if (activeTabJob?.kind === "batch" && activeTabJob.batchId === job.batchId) activeTabJob.stopRequested = true;
        const stoppedWork = job.currentWorkTabId
          ? sendTabMessage(job.currentWorkTabId, { type: "STOP_BATCH_ITEM", batchId: job.batchId }).catch(() => {})
          : Promise.resolve();
        let savedStop = true;
        await persistBatchRecovery(job, { status: "paused", reason: "user_stopped", message: "Batch stopped. Your photos are saved." }, { stopIntent: true }).catch(() => { savedStop = false; });
        if (activeTabJob?.kind === "batch" && activeTabJob.batchId === job.batchId) activeTabJob.stopRequested = true;
        await stoppedWork;
        if (!savedStop) {
          sendResponse({ ok: false, error: "Could not save the stop. Keep this tab open and try Stop again." });
          break;
        }
        await notifyBatchProgress(job, { status: "paused", current: job.completedCount, total: job.groups.length, reason: "user_stopped", message: "Batch stopped. Your photos are saved." });
        sendResponse({ ok: true });
        break;
      }

      case "MARK_BATCH_ITEM_COMPLETE":
        if (message.awaitEarlierPhotos === true) {
          await waitForEarlierBatchPhotos(message, sender).catch(() => {
            console.debug("Batch review tabs unavailable.");
          });
        }
        sendResponse(await markBatchItemComplete(message, sender));
        break;

      case "GET_BATCH_GENERATION_REQUEST":
        sendResponse(await batchGenerationRequest(message, sender));
        break;

      case "BATCH_TEXT_READY": {
        const owner = (await getStoredSession())?.user?.id;
        const review = await mutateBatchReviews(async records => {
          const row = records[message.batchId];
          if (!owner || row?.ownerId !== owner || row.currentWorkTabId !== sender.tab?.id ||
              row.currentItemIndex !== message.itemIndex) return;
          row.textReady = message.itemIndex;
          await chrome.storage.local.set({ [BATCH_REVIEW_STORAGE_KEY]: records });
          return row;
        });
        if (review) await notifyBatchReview(review);
        sendResponse({ ok: !!review });
        break;
      }
      case "BATCH_ITEM_WAITING": {
        const job = await getStoredBatchRecovery();
        const accountId = (await getStoredSession())?.user?.id;
        if (!job || job.status !== "running" || activeTabJob?.stopRequested || !accountId || job.ownerId !== accountId || job.batchId !== message.batchId ||
            job.currentWorkTabId !== sender?.tab?.id || job.currentItemIndex !== message.itemIndex ||
            job.currentGenerationAttemptId !== message.generationAttemptId) {
          sendResponse({ ok: false });
          break;
        }
        const saved = await persistBatchRecovery(job, { reason: message.reason, message: message.message }).catch(() => null);
        if (!saved) { sendResponse({ ok: false }); break; }
        await notifyBatchProgress(job, { status: "waiting", current: job.completedCount, itemIndex: job.currentItemIndex,
          total: job.groups.length, reason: message.reason, message: message.message });
        sendResponse({ ok: true });
        break;
      }

      case "SAVE_BATCH_GENERATION_REQUEST":
        sendResponse(await batchGenerationRequest(message, sender, true));
        break;

      case "CACHE_DRAFT":
      case "READ_DRAFT":
      case "HAS_DRAFT":
      case "FORGET_DRAFT":
        sendResponse(await draftAction(message, sender).catch(() => ({ ok: false })));
        break;

      case "SET_BATCH_FOLLOW":
      case "FOCUS_BATCH_REVIEW":
        sendResponse(await batchReviewAction(message, sender));
        break;

      case "DISCARD_BATCH_RECOVERY":
        sendResponse(await discardBatchRecovery(message, sender));
        break;

      case "START_BATCH_GENERATION": {
        const batchStart = await startBatchGeneration(message, sender);
        sendResponse(batchStart);
        break;
      }

      case "START_WARDROBE_REWRITE": {
        const wardrobeStart = await startWardrobeRewrite(message, sender);
        sendResponse(wardrobeStart);
        break;
      }

      case "GET_BATCH_CAPACITY": {
        const capacity = await getBatchCapacity();
        sendResponse(capacity);
        break;
      }

      case "PROXY_FETCH":
        // Callers own retries. Only metadata and explicit photo downloads opt
        // into a deadline, so unrelated proxy requests retain their contract.
        let metadataTimer;
        let phoneMetadata = false;
        let photoDownload = false;
        try {
          const url = new URL(message.url);
          phoneMetadata = url.origin === API_BASE && url.pathname === "/api/phone-upload" &&
            ["prepare", "complete"].includes(url.searchParams.get("action")) && message.options?.method === "POST";
          photoDownload = message.isBlob === true && message.options?.method === "GET";
          let fetchOptions = message.options;
          if ((phoneMetadata || photoDownload) && Number.isFinite(message.timeoutMs) && message.timeoutMs > 0) {
            const controller = new AbortController();
            metadataTimer = setTimeout(() => controller.abort(), Math.min(phoneMetadata ? 10000 : 30000, message.timeoutMs));
            fetchOptions = { ...fetchOptions, signal: controller.signal };
          }
          const response = await fetch(message.url, fetchOptions);
          const metadataHeaders = phoneMetadata || photoDownload ? { retryAfter: response.headers.get("retry-after") } : {};

          if (!response.ok) {
            let data = null;
            try {
              const contentType = response.headers.get("content-type");
              data = contentType?.includes("application/json")
                ? await response.json()
                : await response.text();
            } catch (error) {
              // Keep the HTTP status when the error body is unreadable.
            }
            sendResponse({
              ok: false,
              status: response.status,
              data,
              error: data?.error || `HTTP ${response.status}`,
              ...metadataHeaders,
            });
            return;
          }

          if (message.isBlob) {
            const blob = await response.blob();

            if (blob.size === 0) {
              sendResponse({ ok: false, error: "Empty blob received" });
              return;
            }

            const reader = new FileReader();
            reader.onloadend = () => {
              sendResponse({
                ok: true,
                status: response.status,
                data: reader.result,
              });
            };
            reader.onerror = () => {
              sendResponse({ ok: false, error: "Failed to read blob" });
            };
            reader.readAsDataURL(blob);
            return;
          }

          let data;
          const contentType = response.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            data = await response.json();
          } else {
            data = await response.text();
          }
          sendResponse({ ok: true, status: response.status, data, ...metadataHeaders });
        } catch (err) {
          console.error("[Background] Fetch exception:", err);
          sendResponse({ ok: false, error: err.toString(), ...((phoneMetadata || photoDownload) && err.name === "AbortError" ? { code: "PHONE_REQUEST_TIMEOUT", retryable: true } : {}) });
        } finally {
          if (metadataTimer) clearTimeout(metadataTimer);
        }
        break;

      default:
        sendResponse({ error: "Unknown message type" });
        break;
    }
  })();
  return true; // Keep message channel open for async response
});

/**
 * Listens for Supabase auth state changes to keep storage and profile in sync.
 */
supabaseClient.auth.onAuthStateChange((event, session) => {
  const sdkRenewal = event === "TOKEN_REFRESHED" && !tokenRefreshPromise
    ? { interactive: interactiveAuthObservation } : null;
  (async () => {
    try {
      // The SDK also emits SIGNED_OUT for some provider failures (HTTP 500).
      // Only our explicit sign-out or confirmed refresh rejection may clear
      // the saved product session. USER_DELETED remains authoritative.
      if (event === "SIGNED_OUT" && !requestedSignOuts) return;
      // An old in-flight renewal cannot sign out or overwrite the account
      // selected while its network request was pending.
      const refreshingOwnerId = tokenRefreshDiagnostic?.ownerId;
      if (refreshingOwnerId && (await getStoredSession())?.user?.id !== refreshingOwnerId) return;
      // The SDK also renews outside our explicit coordinator. A late renewal
      // must not restore a logged-out or previously selected account.
      if (event === "TOKEN_REFRESHED" &&
          session?.user?.id !== (await getStoredSession())?.user?.id) return;
      if (event === "SIGNED_OUT" || event === "USER_DELETED") {
        if (tokenRefreshTimeout) clearTimeout(tokenRefreshTimeout);
        const keysToRemove = ["supabaseSession", "userProfile"];
        if (event === "USER_DELETED") keysToRemove.push(ACCOUNT_EMAIL_STORAGE_KEY);
        await chrome.storage.local.remove(keysToRemove);
        await setAutolisterUninstallUrl();
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        await setStoredSession(session);
        if (sdkRenewal && session?.user?.id) {
          const renewal = { event: { event: "token_refresh_success", context: { entryPoint: "sdk_refresh" } }, owner: session.user.id };
          if (!sdkRenewal.interactive || (sdkRenewal.interactive.settled && sdkRenewal.interactive.failed)) observeAuthSession(renewal.event, renewal.owner);
          else if (!sdkRenewal.interactive.settled) sdkRenewal.interactive.renewals.push(renewal);
        }
        await updateAndStoreUserProfile();
      } else if (session) {
        await setStoredSession(session);
        await setAutolisterUninstallUrl();
      }
    } catch (e) {
      console.error("Error in onAuthStateChange handler:", e);
    }
  })();
});

/**
 * Clean up the refresh timer when the service worker is about to go idle.
 */
chrome.runtime.onSuspend.addListener(() => {
  if (tokenRefreshTimeout) {
    clearTimeout(tokenRefreshTimeout);
  }
});

// --- STARTUP LOGIC ---

/**
 * Initializes the service worker on startup.
 */
async function init() {
  const session = await getStoredSession();
  if (session) {
    const restored = await refreshTokenWithRetry(3, { entryPoint: "startup_restore", restoreOnly: true });
    const current = await getStoredSession();
    // A failed validation of a still-usable token must not lose its existing
    // refresh schedule, or schedule an account that has since signed out.
    if (!restored && current?.user?.id === session.user?.id && current && !isTokenNearExpiry(current)) {
      scheduleTokenRefresh(current);
    }
  }
}

init();

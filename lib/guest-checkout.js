// Only this worker handles guest checkout session IDs. The listing receives
// a Stripe URL for an explicit Start and flags for subsequent status checks.
const guestCheckout = (() => {
  const key = batchPreviewStore.checkoutKey;
  const recoverKey = "autolisterGuestPurchaseToVerify";
  const resumeKey = "autolisterGuestPurchaseResume";
  const packKey = "autolisterGuestPack";
  const handoffKey = "autolisterPaidBatchHandoff";
  const returnKey = "autolisterConfirmedReturn";
  function checkoutSession(id) {
    // importScripts loads this file before the worker defines API_BASE.
    const live = chrome.runtime.id === "mommklhpammnlojjobejddmidmdcalcl" &&
      API_BASE === "https://" + "autolister.app";
    return typeof id === "string" && (live
      ? /^cs_live_[a-zA-Z0-9]{1,220}$/
      : /^cs_test_[a-zA-Z0-9]{1,220}$/).test(id);
  }
  const anonymousOwner = (session, id) => Boolean(id && session?.access_token &&
    session.user?.is_anonymous === true && session.user.id === id && !session.user.email && !session.user.phone);
  const actionLifetime = 30 * 60 * 1000;
  const fieldKey = tabId => "autolisterGuestField:" + tabId;
  const challengeKey = tabId => "autolisterSubscriptionCode:" + tabId;
  const deviceKey = () => Array.from(crypto.getRandomValues(new Uint8Array(32)),
    byte => byte.toString(16).padStart(2, "0")).join("");
  let accountRevision = 0;
  const fail = error => ({ ok: false, error });
  function isCheckoutFrame(sender) {
    if (!sender?.url) return false;
    const url = new URL(sender.url);
    const tabId = sender.tab?.id;
    const page = vintedPage(sender.tab?.url);
    if (sender.id !== chrome.runtime.id || !Number.isInteger(sender.frameId) || sender.frameId <= 0 ||
        !Number.isInteger(tabId) || tabId < 0 || !page || !/^\/items\/new\/?$/.test(page.pathname) ||
        url.protocol !== "chrome-extension:" || url.host !== chrome.runtime.id ||
        url.pathname !== "/lib/checkout-field.html" || url.username || url.password ||
        (sender.origin && sender.origin !== "chrome-extension://" + chrome.runtime.id)) return false;
    return true;
  }
  async function field(message, sender) {
    if (!isCheckoutFrame(sender) || typeof message.email !== "string") return fail("invalid_request");
    const tabId = sender.tab.id;
    const page = vintedPage(sender.tab.url);
    const email = message.email.trim().toLowerCase();
    const valid = email.length <= 254 &&
      /^(?!\.)(?!.*\.\.)[a-z0-9_'+.\-]*[a-z0-9_+\-]@(?:[a-z0-9][a-z0-9\-]*\.)+[a-z]{2,}$/.test(email);
    if (!valid || (await getStoredSession())?.access_token) {
      await chrome.storage.session.remove(fieldKey(tabId));
      return { ok: true, valid: false };
    }
    await chrome.storage.session.set({ [fieldKey(tabId)]: { origin: page.origin, email } });
    return { ok: true, valid: true };
  }
  // Only an isolated-world listing can issue the capability. Deliver it directly
  // to our frame, never through an attribute, URL or the listing window.
  async function subscriptionCode(message, sender) {
    const register = message.type === "GUEST_CHECKOUT_FRAME";
    if (!(register ? firstDraftSender(sender) : isCheckoutFrame(sender)) ||
        !validReceipt(message.nonce)) return fail("invalid_request");
    const tabId = sender.tab.id;
    const origin = new URL(sender.tab.url).origin;
    const id = challengeKey(tabId);
    const revision = accountRevision;
    const stored = await chrome.storage.session.get([id, key, fieldKey(tabId)]);
    const prior = stored[id];
    if (register && message.close) {
      if (prior?.nonce === message.nonce) await chrome.storage.session.remove(id);
      return {ok:true};
    }
    if (stored[key]?.sessionId || stored[key]?.starting) return fail("checkout_pending");
    if ((await getStoredSession())?.access_token) return fail("account_changed");
    if (register) {
      await chrome.storage.session.set({[id]:{nonce:message.nonce, origin, expires:Date.now()+900000}});
      return {ok:true};
    }
    if (!prior || prior.origin !== origin || prior.nonce !== message.nonce || !(prior.expires > Date.now()))
      return fail("invalid_request");
    const email = stored[fieldKey(tabId)]?.email;
    if (!email || stored[fieldKey(tabId)].origin !== origin || message.email !== email)
      return fail("invalid_request");
    if (message.type === "GUEST_CHECKOUT_EMAIL") {
      if (prior.email === email && prior.sentAt + 60000 > Date.now()) return fail("cooldown");
      const response = await fetch(API_BASE + "/api/auth/magic-link", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({email}),
        redirect:"error", credentials:"omit", signal:AbortSignal.timeout(15000),
      });
      if (!response.ok) return fail("send_failed");
      await chrome.storage.session.set({[id]:{...prior, email, sentAt:Date.now(), frameId:sender.frameId,
        documentId:sender.documentId, expires:Date.now()+900000}});
      return {ok:true};
    }
    if (prior.email !== email || prior.frameId !== sender.frameId || prior.documentId !== sender.documentId ||
        typeof message.token !== "string" || !/^\d{6}$/.test(message.token)) return fail("invalid_request");
    // A late verification must not replace another account. The shared SDK
    // writes to storage on SIGNED_IN, so verify in a non-persisting client.
    const {auth} = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global:{fetch:boundedSupabaseFetch},
      auth:{persistSession:false, autoRefreshToken:false, detectSessionInUrl:false},
    });
    const {data,error} = await auth.verifyOtp({email,token:message.token,type:"email"});
    const session = data?.session;
    if (error || !session?.access_token || !session.refresh_token || !session.user?.id ||
        session.user.is_anonymous || !session.user.email_confirmed_at ||
        session.user.email?.trim().toLowerCase() !== email) return fail("invalid_code");
    const tab = await getTabIfPresent(tabId);
    if (!currentListing({origin,tabId},tab) || tab.pendingUrl ||
        (await getStoredSession())?.access_token || revision !== accountRevision)
      return fail("account_changed");
    await setStoredSession(session);
    await chrome.storage.session.remove(id);
    await chrome.storage.session.remove(fieldKey(tabId));
    void updateAndStoreUserProfile().catch(() => {});
    void trackAuthHandoffSuccess(session, "email_otp").catch(() => {});
    return {ok:true};
  }
  const status = (record, error, claimed = false) => ({
    ok: true, pending: Boolean(record?.sessionId), paid: claimed || record?.paid === true, claimed,
    ...(error ? { error } : {}),
  });
  function selection({ checkoutType, tier, interval, packId }) {
    if (checkoutType === "subscription" && ["starter", "pro"].includes(tier) &&
        ["monthly", "annual"].includes(interval)) return { checkoutType, tier, interval };
    if (checkoutType === "credit_pack" && ["credits_10", "credits_30"].includes(packId))
      return { checkoutType, packId };
    return null;
  }
  function stripeUrl(value) {
    try {
      const url = new URL(value);
      return url.origin === "https://checkout.stripe.com" && !url.username && !url.password;
    } catch { return false; }
  }
  async function post(body, token) {
    const response = await fetch(API_BASE + "/api/stripe/guest-checkout", {
      method: "POST", cache: "no-store", credentials: "omit", redirect: "error",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
      body: JSON.stringify(body), signal: AbortSignal.timeout(20000),
    });
    const data = await response.json();
    if (response.ok) return body.action === "claim" ? { claimed: data?.claimed === true } : data;
    if (["start","topup"].includes(body.action) && response.status === 409 && data?.code === "purchase_exists")
      return fail("purchase_exists");
    if (body.action === "claim" || body.action === "topup") {
      if (response.status === 401) return { error: "sign_in_required" };
      if (data?.code === "email_mismatch") return { error: "account_mismatch" };
      if (data?.code === "device_mismatch") return { error: "account_mismatch" };
      if (data?.code === "subscription_conflict") return { error: "subscription_conflict" };
    }
    throw Error("unavailable");
  }

  async function claim(record, expected, targetTabId = record?.tabId) {
    if (!expected) return status(record);
    if ((await getStoredSession())?.user?.id !== expected) return status(record, "account_changed");
    if (record?.verifiedOwner && record.verifiedOwner !== expected) return status(record, "account_mismatch");
    if (!record?.verifiedOwner) {
      const body = record ? { action: "claim", sessionId: record.sessionId } : { action: "claim" };
      for (let attempt = 0; attempt < 2; attempt++) {
        const session = await ensureValidToken({ entryPoint: "checkout" }, {
          expectedUserId: expected, allowUsable: true, forceRefresh: attempt === 1,
        });
        if (!session?.access_token || session.user?.id !== expected) return status(record, "sign_in_required");
        const result = await post(body, session.access_token);
        if (result?.error === "sign_in_required" && !attempt) continue;
        if (result?.claimed !== true) return status(record, result?.error || "unavailable");
        break;
      }
    }
    if (record && targetTabId === null) {
      // Payment was verified before a replacement listing existed. Keep
      // the original revision private until a matching tab requests it.
      await chrome.storage.session.set({ [key]: { ...record, verifiedOwner: expected } });
    } else if (record) {
      if (targetTabId !== record.tabId) {
        const target = await getTabIfPresent(targetTabId);
        if (!currentListing({ ...record, tabId: targetTabId }, target) ||
            await getTabIfPresent(record.tabId)) return status(null, "listing_changed");
      }
      if (record.plan.checkoutType === "credit_pack" && anonymousOwner(record.activation, expected) &&
          record.verifiedOwner === expected) {
        // Persist the proof before releasing the checkout. Never copy the
        // email or provisional auth session into a repeat purchase.
        await chrome.storage.session.set({ [packKey]: {
          ownerId: expected, deviceKey: record.deviceKey, sessionId: record.sessionId,
        } });
      }
      if (targetTabId === record.tabId) await rememberReturn(record, expected);
      if (targetTabId === record.tabId && record.continuation === "batch" &&
          record.verifiedOwner === expected && anonymousOwner(record.activation, expected) &&
          !record.claimed && validReceipt(record.previewRevision))
        await saveHandoff(record, expected, {continuation:"batch", previewRevision:record.previewRevision});
      await batchPreviewStore.finishCheckout(record, expected, targetTabId);
    }
    // Device-only access can later be restored under a verified email login.
    if (!record?.activation || record.activation.user.id !== expected)
      await chrome.storage.local.remove(recoverKey);
    if ((await getStoredSession())?.user?.id !== expected) return status(null, "account_changed");
    return status(null, null, true);
  }

  // A checkout email is never an authentication credential. Create a new
  // identity only after confirmed payment, isolated from the normal SDK.
  async function activate(record, targetTabId, revision) {
    if (!record.deviceKey || (!record.activation && (record.claimed || record.verifiedOwner)))
      return status(record, "sign_in_required");
    const stillGuest = async () => !(await getStoredSession())?.access_token && revision === accountRevision;
    if (!await stillGuest()) return status(record, "account_changed");
    const auth = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { fetch: boundedSupabaseFetch },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }).auth;
    for (let attempt = 0; attempt < 2; attempt++) {
      const previous = record.activation;
      if (!previous || attempt || previous.expires_at * 1000 <= Date.now() + 30000) {
        const { data, error } = previous
          ? await auth.refreshSession({ refresh_token: previous.refresh_token })
          : await auth.signInAnonymously({ options: { data: {
              // Signup needs proof of a paid pack. Only the worker knows
              // the original random key required for the separate claim.
              pack_proof: Array.from(new Uint8Array(await crypto.subtle.digest(
                "SHA-256", new TextEncoder().encode(record.deviceKey)
              )), byte => byte.toString(16).padStart(2, "0")).join(""),
            } } });
        const session = data?.session;
        if (error || !session?.access_token || !session.refresh_token || !session.user?.id ||
            session.user.is_anonymous !== true || session.user.email || session.user.phone ||
            (previous && session.user.id !== previous.user.id)) return status(record, "unavailable");
        // A lost claim response must retry with the exact same user. Keep
        // these provisional credentials private to the extension worker.
        record.activation = session;
        await chrome.storage.session.set({ [key]: record });
      }
      if (!await stillGuest()) return status(record, "account_changed");
      if (record.verifiedOwner) break;
      const result = await post({
        action: "claim", sessionId: record.sessionId, deviceKey: record.deviceKey,
      }, record.activation.access_token);
      if (result?.error === "sign_in_required" && !attempt) continue;
      if (result?.claimed !== true) {
        await cancelAction(record);
        return status(record, result?.error || "unavailable");
      }
      record.verifiedOwner = record.activation.user.id;
      await chrome.storage.session.set({ [key]: record });
      break;
    }
    if (!record.verifiedOwner || record.verifiedOwner !== record.activation.user.id ||
        !await stillGuest()) return status(record, "account_changed");
    await setStoredSession(record.activation, { activateGuest: true });
    const result = await claim(record, record.verifiedOwner, targetTabId);
    if (!result.claimed) return result;
    await updateAndStoreUserProfile().catch(() => {});
    return { ...result, ownerId: record.verifiedOwner };
  }

  // Keep the original selection for duplicate Start checks, even after it
  // stops being safe to run automatically. Never send it to the API.
  async function cancelAction(record) {
    if (record?.actionAt === undefined) return;
    delete record.actionAt;
    await chrome.storage.session.set({ [key]: record });
  }
  async function withBatchAction(record, revision, result) {
    // Ordinary status polls never replay a completed checkout.
    const { continuation, actionAt, previewRevision } = record;
    if (!result.claimed || !result.ownerId || continuation !== "batch" ||
        !Number.isFinite(actionAt) || record.claimed || !validReceipt(previewRevision))
      return result;
    try {
      const tab = await getTabIfPresent(record.tabId);
      if (!currentListing(record, tab) || tab.pendingUrl) return result;
      const auth = await getStoredSession();
      const age = Date.now() - actionAt;
      // Only our own transition from signed out to the new anonymous
      // account may have fired while completing this claim.
      if (accountRevision <= revision + 1 && age >= 0 && age < actionLifetime && auth?.access_token &&
          auth.user?.id === result.ownerId && auth.user.is_anonymous === true)
        return { ...result, continuation, previewRevision };
    } catch { /* Claim succeeded even if the listing is already gone. */ }
    return result;
  }

  // Bridge a listing reload between verified payment and durable job admission.
  // Never store credentials or extend the original seller action's lifetime.
  async function saveHandoff(record, ownerId, action) {
    const {tabId, origin, actionAt} = record;
    if (!Number.isFinite(actionAt) || Date.now() - actionAt >= actionLifetime) return;
    await chrome.storage.session.set({[handoffKey]: {tabId, origin, actionAt, ownerId, ...action}});
  }
  async function restoreHandoff(tabId, origin, session) {
    const entry = (await chrome.storage.session.get(handoffKey))[handoffKey];
    if (!entry || entry.tabId !== tabId || entry.origin !== origin ||
        !anonymousOwner(session,entry.ownerId)) return null;
    const age = Date.now() - entry.actionAt;
    const job = await getStoredBatchRecovery();
    if (!(age >= 0 && age < actionLifetime) ||
        (entry.continuation === "topup" ? !samePause(job, entry, entry) : job && job.status !== "done")) {
      await chrome.storage.session.remove(handoffKey);
      return null;
    }
    const tab = await getTabIfPresent(tabId);
    if (!currentListing(entry,tab) || tab.pendingUrl ||
        !anonymousOwner(await getStoredSession(), entry.ownerId)) return null;
    const {ownerId, continuation, previewRevision, batchId, updatedAt} = entry;
    return {...status(null,null,true),ownerId,continuation,
      ...(continuation === "batch" ? {previewRevision} : {batchId,updatedAt})};
  }
  async function admitted(job) {
    const entry = (await chrome.storage.session.get(handoffKey))[handoffKey];
    if (!entry || job.ownerId !== entry.ownerId || job.sourceTabId !== entry.tabId ||
        (entry.continuation === "topup" && job.batchId !== entry.batchId)) return;
    await chrome.storage.session.remove(handoffKey);
  }

  async function paymentStatus(sessionId) {
    const state = await post({ action: "status", sessionId });
    if (typeof state?.paid !== "boolean" || typeof state.expired !== "boolean") throw Error("unavailable");
    return state;
  }
  async function refresh(record) {
    // The worker can stop after reserving a request, before obtaining a
    // checkout URL. No link was issued. Release the queue for a retry.
    if (record?.starting && !record.sessionId) {
      delete record.starting;
      await chrome.storage.session.set({ [key]: record });
    }
    if (!record?.sessionId || record.paid) return record;
    const state = await paymentStatus(record.sessionId);
    if (state.paid) {
      record.paid = true;
      record.claimed = state.claimed === true;
      delete record.url;
      await chrome.storage.session.set({ [key]: record });
    } else if (state.expired) {
      await batchPreviewStore.finishCheckout(record, null);
      await chrome.storage.local.remove(recoverKey);
      return null;
    }
    return record;
  }
  // Single top-ups never reserve a preview or authorize a generation.
  function samePause(job, pack, pending) {
    return !!job && job.ownerId === pack.ownerId && job.sourceTabId === pending.tabId &&
      job.checkoutOrigin === pending.origin && job.batchId === pending.batchId &&
      job.updatedAt === pending.updatedAt && isBatchCreditPause(job);
  }
  async function matchesPause(pack, pending) {
    return samePause(await getStoredBatchRecovery(), pack, pending);
  }
  const validPack = (pack, session) => anonymousOwner(session,pack?.ownerId) &&
    checkoutSession(pack.sessionId) && /^[0-9a-f]{64}$/.test(pack.deviceKey);
  async function canTopUp(job) {
    if (!job || !isBatchCreditPause(job) || !validReceipt(job.batchId) ||
        !Number.isInteger(job.sourceTabId) || !Number.isFinite(job.updatedAt)) return false;
    const pack = (await chrome.storage.session.get(packKey))[packKey];
    if (!validPack(pack,await getStoredSession()) || pack.ownerId !== job.ownerId ||
        (pack.batchId === job.batchId && pack.updatedAt === job.updatedAt) ||
        (pack.topup && !samePause(job,pack,pack.topup))) return false;
    const tab = await getTabIfPresent(job.sourceTabId);
    return currentListing({tabId:job.sourceTabId,origin:job.checkoutOrigin},tab) && !tab.pendingUrl;
  }
  async function repeatCheckout(pack, message, sender, plan, revision) {
    const tabId = sender.tab.id, origin = new URL(sender.url).origin;
    const { ownerId, deviceKey, sessionId: previousSessionId } = pack;
    const single = message.singleTopUp === true;
    const eligible = pending => pending.single === true ? !pending.batchId : matchesPause(pack,pending);
    let pending = pack.topup;
    if (pending && (pending.tabId !== tabId || pending.origin !== origin ||
        (plan && ((pending.single === true) !== single || pending.batchId !== message.resumeBatchId ||
          Object.keys(plan).some(field => plan[field] !== pending.plan[field])))))
      return plan ? fail("checkout_pending") : status(null);
    const waiting = error => pending?.sessionId ? {
      ...status(pending,error), topupPending:true,
      ...(pending.single ? {singleTopUp:true} : {batchId:pending.batchId}),
      ...(pending.returned ? {confirming:true} : {}),
      pendingCheckoutType:pending.plan.checkoutType,
      ...(pending.plan.checkoutType === "credit_pack" ? {pendingPackId:pending.plan.packId}
        : {pendingTier:pending.plan.tier, pendingInterval:pending.plan.interval}),
    } : status(null,error);
    const current = async () => {
      const tab = await getTabIfPresent(tabId);
      return currentListing({tabId,origin}, tab) && !tab.pendingUrl &&
        anonymousOwner(await getStoredSession(), ownerId) && revision === accountRevision;
    };
    async function authenticated(body) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const session = await ensureValidToken({entryPoint:"checkout"}, {
          expectedUserId:ownerId, allowUsable:true, forceRefresh:attempt === 1,
        });
        if (!anonymousOwner(session, ownerId) || !await current()) return fail("account_changed");
        const result = await post(body, session.access_token);
        if (result?.error !== "sign_in_required" || attempt) return result;
      }
    }
    try {
      if (!await current()) return plan ? fail("account_changed") : status(null);
      if (pending?.sessionId && !pending.paid) {
        const state = await paymentStatus(pending.sessionId);
        if (!await current()) return plan ? fail("account_changed") : status(null,"account_changed");
        if (state.paid) {
          pending.paid = true;
          delete pending.url;
          await chrome.storage.session.set({[packKey]:pack});
        } else if (state.expired) {
          delete pack.topup;
          pending = null;
          await chrome.storage.session.set({[packKey]:pack});
        }
      }
      if (!plan) {
        if (!pending?.paid) return waiting();
        const result = await authenticated({action:"claim", sessionId:pending.sessionId, deviceKey});
        if (!result?.claimed) return await current() ? waiting(result?.error || "unavailable") : status(null,"account_changed");
        const { batchId, updatedAt, actionAt, sessionId } = pending;
        await rememberReturn(pending, ownerId);
        if (!pending.single && await matchesPause(pack, pending))
          await saveHandoff(pending, ownerId, {continuation:"topup",batchId,updatedAt});
        // Only the latest verified pack may authorize a repeat purchase.
        if (pending.plan.checkoutType === "subscription") await chrome.storage.session.remove(packKey);
        else await chrome.storage.session.set({[packKey]:{ownerId,deviceKey,sessionId,
          ...(pending.single ? {} : {batchId,updatedAt})}});
        await updateAndStoreUserProfile().catch(() => {});
        const matching = !pending.single && await matchesPause(pack, pending).catch(() => false);
        if (!await current()) return status(null, "account_changed");
        const claimed = {...status(null,null,true),ownerId};
        if (pending.single) return {...claimed,singleTopUp:true};
        const age = Date.now() - actionAt;
        if (age >= 0 && age < actionLifetime && matching)
          return {...claimed, continuation:"topup", batchId, updatedAt};
        return {...claimed, settledBatchId:batchId};
      }
      if (pending?.paid || pending?.returned) return fail("already_paid");
      if (!pending && single) {
        // SQL checks the same paid device and empty ledger again under lock.
        const {capacity} = await getBatchCapacity();
        if (!await current() || !capacity || capacity.available !== 0 ||
            capacity.reason !== "free_lifetime_limit") return fail("already_paid");
        pending = { tabId, origin, single:true, plan, requestId:crypto.randomUUID() };
      }
      if (!pending) {
        const job = await getStoredBatchRecovery();
        if (!Number.isFinite(job?.updatedAt)) return fail("batch_changed");
        if (pack.batchId === message.resumeBatchId && pack.updatedAt === job.updatedAt)
          return fail("already_paid");
        pending = { tabId, origin, batchId:message.resumeBatchId, updatedAt:job.updatedAt,
          plan, requestId:crypto.randomUUID(), actionAt:Date.now() };
      }
      if (!await eligible(pending)) return fail("batch_changed");
      if (!pending.sessionId) {
        // Reserve before the request, including if its response is lost.
        pack.topup = pending;
        await chrome.storage.session.set({[packKey]:pack});
        const result = await authenticated({action:"topup", ...plan, requestId:pending.requestId,
          previousSessionId, deviceKey});
        if (result?.error) return fail(result.error);
        if (!checkoutSession(result?.sessionId) || result.sessionId === previousSessionId ||
            typeof result.url !== "string" || !stripeUrl(result.url)) return fail("unavailable");
        pending.sessionId = result.sessionId;
        pending.url = result.url;
        await chrome.storage.session.set({[packKey]:pack});
      }
      if (!await eligible(pending) || !await current()) return fail("batch_changed");
      return {ok:true, url:pending.url};
    } catch {
      if (plan) return fail("unavailable");
      return await current().catch(() => false) ? waiting("unavailable") : status(null);
    }
  }
  async function process(message, sender) {
    if (message.type === "GUEST_CHECKOUT_FIELD") return field(message, sender);
    if (["GUEST_CHECKOUT_FRAME","GUEST_CHECKOUT_EMAIL","GUEST_CHECKOUT_CODE"].includes(message.type))
      return subscriptionCode(message, sender).catch(() => fail("unavailable"));
    const revision = accountRevision;
    const start = message.type === "GUEST_CHECKOUT_START";
    const plan = start && selection(message);
    const { continuation } = message;
    if (!firstDraftSender(sender) || (start && !plan)) return fail("invalid_request");
    if (start && continuation !== undefined && continuation !== "batch") return fail("invalid_request");
    const tabId = sender.tab.id, origin = new URL(sender.url).origin;
    let record = (await chrome.storage.session.get(key))[key];
    try {
      const session = await getStoredSession();
      const ownerId = session?.access_token ? session.user?.id : null;
      if (!start && message.ownerId !== undefined && message.ownerId !== ownerId)
        return status(null, "account_changed");
      const single = start && message.singleTopUp === true;
      const repeat = start && (single || message.resumeBatchId !== undefined);
      if (repeat && ((single ? message.resumeBatchId !== undefined || !ownerId ||
          message.expectedAccountId !== ownerId : !validReceipt(message.resumeBatchId)) ||
          continuation !== undefined || message.email !== undefined)) return fail("invalid_request");
      if (repeat || (!start && !record && session?.user?.is_anonymous)) {
        const pack = (await chrome.storage.session.get(packKey))[packKey];
        if (!record && validPack(pack,session) && (repeat || pack.topup))
          return await repeatCheckout(pack,message,sender,plan,revision);
        if (repeat) return fail("account_changed");
        if (message.restoreCheckout === true) {
          const action = await restoreHandoff(tabId,origin,session);
          if (action) return action;
        }
      }
      if (start && session?.access_token) return fail("account_changed");
      if (!start && !record?.sessionId && ownerId) {
        const resume = (await chrome.storage.session.get(resumeKey))[resumeKey];
        if (resume?.expires > Date.now() && resume.ownerId === ownerId && resume.tabId === tabId && resume.origin === origin) {
          await chrome.storage.session.remove(resumeKey);
          return status(null, null, true);
        }
      }
      if (record && (record.tabId !== tabId || record.origin !== origin)) {
        if (!start) {
          if (origin !== record.origin || !record.sessionId ||
              await getTabIfPresent(record.tabId)) return status(null);
          // Neither another tab nor a mismatched account may infer a
          // purchase or access the original queue from a status response.
          try {
            const pending = await refresh(record);
            if (!pending?.paid) return status(null);
            const result = ownerId ? await claim(pending, ownerId, tabId) : await activate(pending, tabId, revision);
            return result.claimed ? result : status(null);
          } catch { return status(null); }
        }
        if (record.sessionId && await refresh(record)) return fail("checkout_pending");
        record = null;
      }
      record = await refresh(record);
      if (!start) {
        if (!record?.paid) {
          if (!ownerId && record?.sessionId && record.continuation === "batch" && record.remaining > 0)
            return { ...status(record), remaining: record.remaining, pendingInterval: record.plan.interval || "once",
              pendingPackId: record.plan.packId, pendingTier: record.plan.tier };
          return status(record);
        }
        if (ownerId) return await claim(record, ownerId);
        const result = await activate(record, tabId, revision);
        return await withBatchAction(record, revision, result);
      }
      if (record?.paid) return fail("already_paid");
      const input = (await chrome.storage.session.get(fieldKey(tabId)))[fieldKey(tabId)];
      const email = input?.origin === origin ? input.email : record?.sessionId ? record.email : null;
      if (!email) return fail("email_required");
      if (record && (record.email !== email || record.continuation !== continuation ||
          Object.keys(plan).some(field => plan[field] !== record.plan[field]))) {
        // A request ID alone has never yielded a payment link to the seller.
        if (record.sessionId) return fail("checkout_pending");
        record = null;
      }
      if (!record) {
        record = { tabId, origin, plan, email, requestId: crypto.randomUUID(), deviceKey: deviceKey() };
        if (continuation) Object.assign(record, { continuation, actionAt: Date.now() });
      }
      if (!record.sessionId) {
        // Reserve before issuing the request so login cannot bind the photos
        // while checkout is opening. A retry uses the same server key.
        await batchPreviewStore.reserveCheckout(record);
        delete record.starting;
        let refused = false;
        try {
          const result = await post({ action: "start", ...plan, requestId: record.requestId,
            email, deviceKey: record.deviceKey });
          if (result?.error === "purchase_exists") {
            refused = true;
            // This attempt never produced a payment link. Release its queue
            // so ordinary login can restore the existing purchase and groups.
            await batchPreviewStore.finishCheckout(record, null);
            await chrome.storage.session.set({ [resumeKey]: { tabId, origin, expires: Date.now() + 86400000 } });
            return fail("purchase_exists");
          }
          if (!checkoutSession(result?.sessionId) ||
              typeof result.url !== "string" || !stripeUrl(result.url))
            return fail("unavailable");
          record.sessionId = result.sessionId;
          record.url = result.url;
        } finally {
          if (!refused) await chrome.storage.session.set({ [key]: record });
        }
        await chrome.storage.session.remove(resumeKey);
      }
      if (!(await chrome.storage.local.get(recoverKey))[recoverKey]) {
        // Only a boolean survives a browser restart. A subsequent verified
        // login can recover paid credit, never a closed tab's private photos.
        await chrome.storage.local.set({ [recoverKey]: true });
      }
      await chrome.storage.session.remove(fieldKey(tabId));
      if ((await getStoredSession())?.access_token) return fail("account_changed");
      return stripeUrl(record.url) ? { ok: true, url: record.url } : fail("unavailable");
    } catch {
      return start ? fail("unavailable") : status(record, "unavailable");
    }
  }
  // One checkout across all tabs. A second click cannot create another
  // session until the first is confirmed expired or claimed by the API.
  let tail = Promise.resolve();
  function run(action) {
    const result = tail.then(action).catch(() => fail("unavailable"));
    tail = result.then(() => {});
    return result;
  }
  function currentListing(record, tab) {
    const page = vintedPage(tab?.url);
    return tab?.id === record.tabId && page?.origin === record.origin && /^\/items\/new\/?$/.test(page.pathname);
  }
  // The status poll can settle the purchase before Stripe redirects. Keep
  // only a short-lived navigation target, never a second generation action.
  async function rememberReturn({sessionId, tabId, origin}, ownerId) {
    await chrome.storage.session.set({[returnKey]: {
      sessionId, tabId, origin, ownerId, expires: Date.now() + 120000,
    }}).catch(() => {});
  }
  async function focusReturn(message, sender) {
    const success = new URL(sender.url);
    const ids = success.searchParams.getAll("session_id");
    if (sender.frameId !== 0 || !sender.tab || success.origin !== "https://autolister.app" ||
        !/^\/success\/?$/.test(success.pathname) || ids.length !== 1 || ids[0] !== message.sessionId)
      return { ok: false };
    const stored = await chrome.storage.session.get([key,packKey,returnKey]);
    const pack = stored[packKey];
    const pending = stored[key] || pack?.topup;
    const record = pending || stored[returnKey];
    if (!record?.sessionId || record.sessionId !== message.sessionId) return { ok: false };
    if (!pending && (!(record.expires > Date.now()) ||
        (await getStoredSession())?.user?.id !== record.ownerId)) return { ok:false };
    if (record === pack?.topup && (!anonymousOwner(await getStoredSession(), pack.ownerId) ||
        (!record.single && !await matchesPause(pack,record)))) return { ok:false };
    const tab = await getTabIfPresent(record.tabId);
    if (!currentListing(record, tab) || tab.pendingUrl) return { ok: false };
    const active = await activateTab(record.tabId);
    if (!currentListing(record, active) || active.pendingUrl) return { ok: false };
    if (record === pack?.topup) {
      // A reload between the return and the webhook must not offer Pay
      // again. Only the API can confirm payment or release an expired link.
      record.returned = true;
      await chrome.storage.session.set({[packKey]:pack});
    }
    await chrome.windows.update(active.windowId, { focused: true });
    // The success page is just a navigation signal. No page data is relayed.
    if (pending) {
      const received = await sendTabMessage(active.id, { type: "GUEST_CHECKOUT_RETURN" }).catch(() => null);
      if (!received?.ok) return { ok: false };
    } else await chrome.storage.session.remove(returnKey);
    // Authorize closing only the payment window opened from this exact listing.
    // A manually opened receipt or an unrelated tab must remain untouched.
    return { ok: true, closeCheckout: sender.tab.openerTabId === active.id && sender.tab.id !== active.id };
  }
  function recover(loginOwner) {
    return run(async () => {
      const auth = await getStoredSession();
      if (!auth?.access_token || !auth.user?.id || auth.user.is_anonymous) return;
      if (loginOwner) {
        if (loginOwner !== auth.user.id || !auth.user.email_confirmed_at || !auth.user.email) return;
      } else if (!(await chrome.storage.local.get(recoverKey))[recoverKey]) return;
      let record = (await chrome.storage.session.get(key))[key];
      if (record?.starting && !record.sessionId) await refresh(record);
      if (record?.sessionId) {
        if (await getTabIfPresent(record.tabId)) return;
        record = await refresh(record);
        if (!record?.paid) return;
      }
      const deferPhotos = record?.previewRevision && record.sessionId;
      const result = await claim(record?.sessionId ? record : null, auth.user.id, deferPhotos ? null : undefined);
      if (!result.claimed) return;
      await updateAndStoreUserProfile();
      const resume = (await chrome.storage.session.get(resumeKey))[resumeKey];
      if (!record?.sessionId && resume?.expires > Date.now() &&
          currentListing(resume, await getTabIfPresent(resume.tabId))) {
        await chrome.storage.session.set({ [resumeKey]: { ...resume, ownerId:auth.user.id } });
        void sendTabMessage(resume.tabId, { type:"GUEST_CHECKOUT_RETURN" }).catch(() => {});
      }
    });
  }
  // Reloading the controller keeps the choice. Leaving its listing or
  // changing identity revokes only automatic generation, never a paid claim.
  async function cancelActions(tabId, change, nextOwner) {
    const stored = await chrome.storage.session.get([key,packKey,returnKey,handoffKey]);
    const recent = stored[returnKey];
    if (recent && (recent.expires <= Date.now() ||
        (tabId === undefined && (await getStoredSession())?.user?.id !== recent.ownerId) ||
        (tabId === recent.tabId && (!change || (change.url && !currentListing(recent, {id:tabId,url:change.url}))))))
      await chrome.storage.session.remove(returnKey);
    const left = record => {
      if (record?.actionAt === undefined) return false;
      if (tabId === undefined) return true;
      if (record.tabId !== tabId) return false;
      return !change || (change.url && !currentListing(record, {id:tabId,url:change.url}));
    };
    const handoff = stored[handoffKey];
    if (left(handoff) && (tabId !== undefined || handoff.ownerId !== nextOwner))
      await chrome.storage.session.remove(handoffKey);
    if (left(stored[key])) await cancelAction(stored[key]);
    const pack = stored[packKey];
    if (left(pack?.topup)) {
      delete pack.topup.actionAt;
      await chrome.storage.session.set({[packKey]:pack});
    }
  }
  chrome.storage.onChanged?.addListener((changes, area) => {
    const auth = changes.supabaseSession;
    if (area !== "local" || !auth || auth.newValue?.user?.id === auth.oldValue?.user?.id) return;
    accountRevision++;
    // A login followed by logout cannot restore an older seller action.
    void run(() => cancelActions(undefined, undefined, auth.newValue?.user?.id));
    // All three interactive auth paths write the session, including the
    // extension callback. A refresh or startup restore keeps the same owner.
    if (auth.newValue?.access_token && auth.newValue.user?.id) void recover(auth.newValue.user.id);
  });
  chrome.runtime.onStartup?.addListener(recover);
  const clearField = (tabId, change) => void run(async () => {
    await chrome.storage.session.remove(fieldKey(tabId));
    await chrome.storage.session.remove(challengeKey(tabId));
    await cancelActions(tabId, change);
  });
  chrome.tabs.onRemoved.addListener(tabId => clearField(tabId));
  chrome.tabs.onUpdated?.addListener((tabId, change) => {
    if (change.url || change.status === "loading") clearField(tabId, change);
  });
  return {
    handle: (message, sender) => run(() => process(message, sender)),
    focusReturn: (message, sender) => run(() => focusReturn(message, sender)),
    admitted: job => run(() => admitted(job)),
    canTopUp,
  };
})();

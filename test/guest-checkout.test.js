const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");

const script = fs.readFileSync("background.js", "utf8");
const workerCode = [
  script.slice(script.indexOf("function vintedMatches"), script.indexOf("function localVintedHost")),
  script.slice(script.indexOf("function firstDraftSender"), script.indexOf("function firstDraftPhoto")),
  script.slice(script.indexOf("let openingGuestBatch"), script.indexOf("async function createFirstDraft")),
  script.slice(script.indexOf("function isBatchCreditPause"), script.indexOf("function batchRecoveryStatus")),
  fs.readFileSync("lib/batch-preview-store.js", "utf8"),
  fs.readFileSync("lib/guest-checkout.js", "utf8"),
  "({ ...guestCheckout, openGuestBatchFirstTab })",
].join("\n");
const origin = "https://www.vinted.co.uk";
const url = origin + "/items/new";
const sender = { id: "extension", frameId: 0, documentId: "listing-one", url, origin, tab: { id: 8, url } };
const start = { type: "GUEST_CHECKOUT_START", checkoutType: "subscription", tier: "starter", interval: "annual" };
const pack = { type: start.type, checkoutType: "credit_pack", packId: "credits_10" };
const status = { type: "GUEST_CHECKOUT_STATUS" };
const checkout = { url: "https://checkout.stripe.com/c/pay/cs_test_example", sessionId: "cs_test_example" };
const unpaid = { paid: false, expired: false };
const paid = { paid: true, expired: false };
const signedIn = { user: { id: "buyer" }, access_token: "unit-test-only" };
const fieldSender = { ...sender, frameId: 2, url: "chrome-extension://extension/lib/checkout-field.html",
  origin: "chrome-extension://extension" };
const email = "guest@example.invalid";
const field = { type: "GUEST_CHECKOUT_FIELD", email };
const guest = { user: { id: "anonymous", is_anonymous: true }, access_token: "isolated",
  refresh_token: "unit-refresh", expires_at: 4000000000 };

function harness(responses = []) {
  const saved = {"autolisterGuestField:8":{origin,email}}, persistent = {}, focused = [], sent = [];
  const event = { addListener() {} };
  let recover, onUpdate, onRemove, onLogin;
  const requests = [];
  const state = {
    chrome: {
      runtime: { id: sender.id, getManifest: () => require("../manifest.json"),
        onStartup: { addListener(fn) { recover = fn; } } },
      tabs: { onRemoved: { addListener(fn) { onRemove = fn; } },
        onUpdated: { addListener(fn) { onUpdate = fn; } } }, alarms: {onAlarm:event},
      windows: { update: async id => { focused.push(id); } },
      storage: {
        onChanged: { addListener(fn) { onLogin = fn; } },
        session: {
          async get() { return structuredClone(saved); },
          async set(values) {
            Object.assign(saved, structuredClone(values));
            const rec = saved.autolisterGuestCheckout;
            if (rec) rec.plan = Object.fromEntries(Object.entries(rec.plan).reverse());
          },
          async remove(key) { delete saved[key]; },
        },
        local: { get: async () => ({ ...persistent, supabaseSession: state.auth, firstDraftReceipt: state.receipt }),
          set: async value => Object.assign(persistent, value), remove: async key => { delete persistent[key]; } },
      },
    },
    API_BASE: "https://unit.invalid", crypto: webcrypto, TextEncoder, URL, AbortSignal,
    SUPABASE_URL: "https://auth.invalid", SUPABASE_ANON_KEY: "unit", boundedSupabaseFetch() {},
    signups: 0, refreshes: 0,
    supabase: { createClient(url, key, options) {
      state.options = options.auth;
      return {auth:{
        async signInAnonymously(input) {
          const proof = require("node:crypto").createHash("sha256").update(saved.autolisterGuestCheckout.deviceKey).digest("hex");
          assert.equal(input.options.data.pack_proof, proof);
          state.signups++; return {data:{session:state.guest || guest}}; },
        async refreshSession() {
          state.refreshes++;
          return {data:{session:{...guest, access_token:"isolated-renewed"}}};
        },
      }};
    } },
    setStoredSession: async (session, options) => {
      if (session.user.is_anonymous) assert.equal(options.activateGuest, true);
      state.displayEmail = options.checkoutEmail;
      state.auth = session;
    },
    trackAuthHandoffSuccess:async () => {},
    getStoredSession: async () => state.auth,
    ensureValidToken: async (_, settings) => settings.forceRefresh ? { ...state.auth, access_token: "renewed" } : state.auth,
    async fetch(endpoint, options) {
      requests.push({ endpoint, ...options, body: JSON.parse(options.body) });
      const response = responses.shift();
      if (!response) throw Error("offline");
      if (typeof response === "function") return response(state);
      return Response.json(response, { status: response.status || 200 });
    },
    firstDraftRequest: null,
    validReceipt: value => value === "revision" || value === batchId,
    getStoredBatchRecovery: async () => state.job,
    batchPreviewRequest: async () => ({ ok: true, groups: [["first"], ["second"]] }),
    createBatchWorkTab: async () => ({ id: 9 }),
    waitForBatchTabReady: async () => {},
    getTabIfPresent: async id => ({ id, url }),
    activateTab: async id => ({ id, url, windowId: 13 }),
    sendTabMessage: async (id, message) => { sent.push({id, ...message}); return {ok:true}; },
    updateAndStoreUserProfile: async () => {},
  };
  const load = () => vm.runInNewContext(workerCode, { ...state });
  let api = load();
  return { state, requests, saved, persistent, focused, sent, recover: () => recover(), restart() { api = load(); },
    login(session, explicit = true) {
      const oldValue = state.auth;
      state.auth = session;
      onLogin({supabaseSession:{oldValue,newValue:session}}, "local");
      if (explicit && session?.user?.id) void api.recover(session.user.id);
    },
    navigate: (change = {status:"loading"}) => onUpdate(8, change), close: () => onRemove(8),
    focusReturn: (message, seller) => api.focusReturn(message, seller),
    canTopUp: (job = state.job) => api.canTopUp(job),
    call: (message, from = sender) => api.handle(message, from),
    first: () => api.openGuestBatchFirstTab({ revision: "revision", ownerId: null }, sender) };
}

const batchId = "12222222-3333-4444-8555-666666666666";
const topup = {...pack, tier:"credit_pack",resumeBatchId:batchId};
const second = {url:"https://checkout.stripe.com/c/pay/cs_test_second",sessionId:"cs_test_second"};
const confirmedClaim = {claimed:true};
const paused = {batchId, updatedAt:123, status:"paused", completedCount:10, ownerId:guest.user.id,
  sourceTabId:8, checkoutOrigin:origin, reason:"batch_capacity_reached"};
const waiting = {ok:true,claimed:false,pending:true,paid:false,topupPending:true,
  batchId,pendingCheckoutType:"credit_pack",pendingPackId:"credits_10"};
async function purchased(responses, option = pack) {
  const h = harness([checkout,paid,confirmedClaim,...responses]);
  await h.call(option);
  assert.equal((await h.call(status)).ownerId,guest.user.id);
  h.state.job = {...paused};
  h.restart();
  return h;
}

test("repeat checkout stays with the anonymous pack and paused controller, with one claim after reload",async()=>{
  const h = await purchased([second,unpaid,unpaid,unpaid,paid,confirmedClaim]);
  assert.equal(await h.canTopUp(),true);
  const deviceKey = h.requests[0].body.deviceKey;
  assert.deepEqual(h.saved.autolisterGuestPack,{ownerId:guest.user.id,deviceKey,sessionId:checkout.sessionId});
  const starts = await Promise.all([h.call(topup),h.call(topup)]);
  assert.ok(starts.every(response=>response.url===second.url));
  assert.equal(await h.canTopUp(),true);
  assert.equal(h.saved.autolisterGuestCheckout,undefined);
  assert.equal((await h.call({...topup,packId:"credits_30"})).error,"checkout_pending");
  h.navigate();
  h.restart();
  const reloaded = {...sender,documentId:"reloaded"};
  assert.deepEqual({...await h.call(status,reloaded)},waiting);
  assert.equal((await h.call(topup,reloaded)).url,second.url);
  const success = "https://autolister.app/success?session_id="+second.sessionId;
  assert.deepEqual({...await h.focusReturn(second,{frameId:0,url:success,tab:{id:99,openerTabId:8}})},
    {ok:true,closeCheckout:true});
  assert.deepEqual(h.sent,[{id:8,type:"GUEST_CHECKOUT_RETURN"}]);
  const [first,duplicate] = await Promise.all([h.call(status,reloaded),h.call(status,reloaded)]);
  assert.deepEqual({...first},{ok:true,claimed:true,pending:false,paid:true,ownerId:guest.user.id,
    continuation:"topup",batchId,updatedAt:123});
  assert.equal(duplicate.claimed,false);
  assert.equal(await h.canTopUp(),false);
  assert.equal((await h.call(topup)).error,"already_paid");
  const posted = h.requests.filter(r=>r.body.action==="topup");
  assert.equal(posted.length,1);
  assert.match(posted[0].body.requestId,/^[0-9a-f-]{36}$/);
  assert.deepEqual(posted[0].body,{action:"topup",requestId:posted[0].body.requestId,deviceKey,
    previousSessionId:checkout.sessionId,checkoutType:"credit_pack",packId:"credits_10"});
  assert.deepEqual(h.requests.at(-1).body,{action:"claim",sessionId:second.sessionId,deviceKey});
  assert.equal(posted[0].headers.Authorization,"Bearer isolated");
  assert.equal(h.requests.at(-1).headers.Authorization,"Bearer isolated");
  assert.equal(h.state.signups,1);
  assert.deepEqual(h.persistent,{});
  assert.deepEqual(h.saved.autolisterGuestPack,{ownerId:guest.user.id,deviceKey,sessionId:second.sessionId,batchId,updatedAt:123});
});

test("a returned checkout cannot reopen after reload while the webhook is delayed",async()=>{
  const h = await purchased([second,unpaid,unpaid,paid,confirmedClaim]);
  await h.call(topup);
  const success = "https://autolister.app/success?session_id="+second.sessionId;
  await h.focusReturn(second,{frameId:0,url:success,tab:{id:99,openerTabId:8}});
  h.restart();
  assert.deepEqual({...await h.call(status)},{...waiting,confirming:true});
  assert.equal((await h.call(topup)).error,"already_paid");
  const result = await h.call(status);
  assert.equal(result.claimed,true);
  assert.equal(result.continuation,"topup");
  assert.equal(h.requests.filter(req=>req.body.action==="topup").length,1);
});

test("a spent pack can upgrade to one subscription with no second identity or repeated checkout",async()=>{
  for (const [tier,interval] of [["starter","annual"],["pro","monthly"]]) {
    const h = await purchased([second,unpaid,unpaid,paid,confirmedClaim]);
    const selected = {...start,tier,interval,resumeBatchId:batchId};
    assert.equal((await h.call(selected)).url,second.url);
    const request = h.requests.at(-1);
    assert.deepEqual(request.body,{action:"topup",checkoutType:"subscription",tier,interval,
      deviceKey:h.requests[0].body.deviceKey,previousSessionId:checkout.sessionId,requestId:request.body.requestId});
    assert.equal(request.headers.Authorization,"Bearer isolated");
    h.restart();
    assert.equal(await h.canTopUp(),true);
    assert.equal((await h.call(topup)).error,"checkout_pending");
    assert.equal((await h.call({...selected,interval:interval==="annual" ? "monthly":"annual"})).error,"checkout_pending");
    assert.deepEqual({...await h.call(status)},{ok:true,claimed:false,pending:true,paid:false,
      topupPending:true,batchId,pendingCheckoutType:"subscription",pendingTier:tier,pendingInterval:interval});
    assert.equal((await h.call(selected)).url,second.url);
    assert.deepEqual({...await h.call(status)},{ok:true,claimed:true,pending:false,paid:true,
      ownerId:guest.user.id,continuation:"topup",batchId,updatedAt:123});
    assert.deepEqual(h.requests.at(-1).body,{action:"claim",sessionId:second.sessionId,deviceKey:h.requests[0].body.deviceKey});
    assert.equal(h.requests.filter(req=>req.body.action==="topup").length,1);
    assert.equal(h.state.signups,1);
    assert.equal(await h.canTopUp(),false);
    assert.equal((await h.call(status)).claimed,false);
    assert.equal((await h.call(topup)).ok,false);
  }
});

test("repeat retries keep the UUID and device through lost replies, authorization refresh, and delayed settlement",async()=>{
  const h = await purchased([null,{status:401},second,null,paid,null,{status:401},confirmedClaim,
    {url:"https://checkout.stripe.com/c/pay/cs_test_third",sessionId:"cs_test_third"}]);
  assert.equal((await h.call(topup)).error,"unavailable");
  h.restart();
  assert.equal((await h.call(topup)).url,second.url);
  assert.deepEqual(h.requests[3].body,h.requests[4].body);
  assert.deepEqual(h.requests[3].body,h.requests[5].body);
  assert.equal(h.requests[5].headers.Authorization,"Bearer renewed");
  assert.deepEqual({...await h.call(status)},{...waiting,error:"unavailable"});
  assert.deepEqual({...await h.call(status)},{...waiting,paid:true,error:"unavailable"});
  h.restart();
  assert.equal((await h.call(topup)).error,"already_paid");
  assert.equal((await h.call(status)).continuation,"topup");
  assert.equal(h.requests.at(-1).headers.Authorization,"Bearer renewed");
  assert.deepEqual(h.requests.at(-1).body,h.requests.at(-3).body);
  h.state.job.updatedAt++;
  assert.equal(await h.canTopUp(),true);
  assert.equal((await h.call({...topup,packId:"credits_30"})).ok,true);
  assert.equal(h.requests.at(-1).body.previousSessionId,second.sessionId);
  assert.notEqual(h.requests.at(-1).body.requestId,h.requests[3].body.requestId);
  assert.equal(h.requests.at(-1).body.deviceKey,h.requests[0].body.deviceKey);
  assert.equal(h.state.signups,1);
});

test("repeat checkout refuses foreign accounts, wrong market and changed paused jobs without disclosing a purchase",async()=>{
  const h = await purchased([second,paid,confirmedClaim]);
  h.state.getTabIfPresent = async id => id===8 ? {id,url} : null;
  h.restart();
  for (const patch of [{ownerId:"another"},{checkoutOrigin:"https://www.vinted.fr"},{sourceTabId:9},
    {status:"running"},{discardRequested:true},{batchId:"another"},{reason:"user_stopped"},{updatedAt:null}]) {
    h.state.job = {...paused,...patch};
    assert.equal(await h.canTopUp(),false,JSON.stringify(patch));
    assert.equal((await h.call(topup)).ok,false);
  }
  h.state.job = {...paused};
  for (const patch of [{email},{continuation:"batch"},{resumeBatchId:"invalid"},{...start,tier:"business"}])
    assert.equal((await h.call({...topup,...patch})).error,"invalid_request");
  assert.equal(h.requests.length,3);
  assert.equal((await h.call(topup)).url,second.url);
  const other = {...sender,tab:{id:9,url}};
  assert.equal((await h.call(status,other)).pending,false);
  assert.equal((await h.call(topup,other)).ok,false);
  for (const auth of [signedIn,{...guest,user:{...guest.user,id:"other"}},null]) {
    h.state.auth=auth;
    assert.equal(await h.canTopUp(),false);
    assert.equal((await h.call(status)).pending,false);
    assert.equal((await h.call(topup)).ok,false);
  }
  assert.equal(h.requests.length,4);
  h.state.auth=guest;
  h.state.job.updatedAt++;
  assert.equal(await h.canTopUp(),false);
  const settled=await h.call(status);
  assert.equal(settled.claimed,true);
  assert.equal(settled.continuation,undefined);
  const subscriber=await purchased([],start);
  assert.equal(await subscriber.canTopUp(),false);
  assert.equal((await subscriber.call(topup)).ok,false);
});

test("repeat claims settle without automatically starting stale or interrupted work",async()=>{
  for (const reason of ["changed_account","left_listing","too_late","pause_changed"]) {
    const h=await purchased([second,paid,()=> {
      if (reason==="pause_changed") h.state.job.updatedAt++;
      return Response.json(confirmedClaim);
    }]);
    await h.call(topup);
    if (reason==="changed_account") { h.login(signedIn); h.login(guest); }
    if (reason==="left_listing") h.navigate({url:origin+"/items/42/edit"});
    if (reason==="too_late") h.saved.autolisterGuestPack.topup.actionAt = Date.now()-1800000;
    const result = await h.call(status);
    assert.equal(result.claimed,true,reason);
    assert.equal(result.continuation,undefined,reason);
    assert.equal(result.settledBatchId,batchId,reason);
    assert.equal((await h.call(status)).claimed,false);
  }
  const h=await purchased([second,current=>{
    current.auth=signedIn;
    return Response.json(paid);
  }]);
  await h.call(topup);
  const state=await h.call(status);
  assert.equal(state.error,"account_changed");
  assert.equal(state.pendingPackId,undefined);
  assert.equal(h.requests.filter(req=>req.body.action==="claim").length,1);
});

test("unpaid expiry releases the repeat link while paid wins over expiry and conflicts fail closed",async()=>{
  const h=await purchased([second,{paid:false,expired:true},second,{paid:true,expired:true},confirmedClaim]);
  await h.call(topup);
  assert.equal((await h.call(status)).pending,false);
  assert.equal(await h.canTopUp(),true);
  assert.equal((await h.call(topup)).url,second.url);
  assert.notEqual(h.requests[3].body.requestId,h.requests[5].body.requestId);
  assert.equal((await h.call(status)).continuation,"topup");
  for (const response of [{status:409,code:"purchase_exists"},{status:403,code:"device_mismatch"},
    checkout,{...second,sessionId:"cs_live_bad"},{...second,url:"https://elsewhere.invalid/"}]) {
    const refused=await purchased([response]);
    assert.equal((await refused.call(topup)).ok,false);
    assert.equal((await refused.call(status)).pending,false);
    assert.equal(refused.state.signups,1);
  }
});

test("guest checkout accepts only supported products on a guest top-level listing", async () => {
  const h = harness();
  for (const patch of [{ tier: "business" }, { interval: "yearly" }, { ...pack, packId: "credits_20" }])
    assert.equal((await h.call({ ...start, ...patch })).error, "invalid_request");
  for (const patch of [{ frameId: 2 }, { url: origin + "/items/45/edit" }, { id: "other" }])
    assert.equal((await h.call(start, { ...sender, ...patch })).ok, false);
  h.state.auth = signedIn;
  assert.equal((await h.call(start)).ok, false);
  assert.equal(h.requests.length, 0);
});

const verified={...signedIn,user:{id:"buyer",email,email_confirmed_at:"2026-01-02"},refresh_token:"fixture-only"};

test("verified batch handoff requires the exact fulfilled purchase, owner and preview, and consumes it once",async()=>{
  const saved={}, actions=[];
  const customer={id:checkout.sessionId,customer_email:email};
  const receipt={valid:true,fulfilled:true,session:customer};
  let payment=receipt;
  const tab={id:8,url};
  const checkoutSender={frameId:0,tab:{id:99},url:"https://autolister.app/success?session_id="+checkout.sessionId};
  const api=vm.runInNewContext([
    script.slice(script.indexOf("async function rememberBatchCheckout"),script.indexOf("async function notifyVintedTabsCheckoutFulfilled")),
    "({rememberBatchCheckout,returnToMemberBatch})",
  ].join("\n"),{
    API_BASE:"https://unit.invalid", BATCH_CHECKOUT_KEY:"pending", AbortSignal,URL,
    chrome:{storage:{session:{
      async set(value){Object.assign(saved,value);}, async get(){return saved;},async remove(key){delete saved[key];},
    }}},
    getTabIfPresent:async()=>tab, activateTab:async()=>tab, isBatchCreateTab:t=>t.url===url,
    firstDraftSender:s=>s===sender,validReceipt:r=>r===batchId,
    batchPreviewRequest:async()=>({firstCompleted:true,revision:batchId,ownerId:"buyer"}),
    getStoredSession:async()=>verified, normalizeEmail:value=>value?.toLowerCase(),
    getBatchCapacity:async()=>({capacity:{allowed:true,available:25}}),
    fetch:async endpoint=>{
      assert.equal(endpoint,"https://unit.invalid/api/stripe/verify-session?session_id="+checkout.sessionId);
      return Response.json(payment);
    },
    sendTabMessage:async(id,message)=>{actions.push({id,message});return {ok:true};},
  });
  await api.rememberBatchCheckout({previewRevision:batchId,expectedAccountId:"other"},sender,checkout.url);
  assert.equal(saved.pending,undefined);
  await api.rememberBatchCheckout({previewRevision:batchId,expectedAccountId:"buyer"},sender,checkout.url);
  assert.equal(saved.pending.previewRevision,batchId);
  for (const patch of [{valid:false},{fulfilled:false},{guest_checkout:true},
    {session:{...customer,id:"other"}},{session:{...customer,customer_email:"other@example.invalid"}}]) {
    payment={...receipt,...patch};
    assert.equal(await api.returnToMemberBatch(checkoutSender),false);
  }
  assert.equal(actions.length,0);
  payment=receipt;
  assert.equal(await api.returnToMemberBatch(checkoutSender),true);
  assert.equal(await api.returnToMemberBatch(checkoutSender),false);
  assert.equal(actions.length,1);
  assert.equal(actions[0].id,8);
  assert.equal(actions[0].message.previewRevision,batchId);
  assert.equal(actions[0].message.ownerId,"buyer");
});

test("only subscriptions use a protected email, never one supplied by the listing", async () => {
  for (const product of [pack, start, {...start,tier:"pro",interval:"monthly"}]) {
    const h = harness([checkout]);
    const subscription=product.checkoutType==="subscription";
    assert.equal((await h.call({...product,email:"other@example.invalid",deviceKey:"page",requestId:"page"})).url, checkout.url);
    const {type,...plan}=product;
    const {requestId,deviceKey,...request}=h.requests[0].body;
    assert.deepEqual(request,{action:"start",...plan,direct:true,...(subscription ? {email} : {})});
    assert.match(deviceKey,/^[0-9a-f]{64}$/);
    assert.match(requestId,/^[0-9a-f-]{36}$/);
    assert.equal(h.saved.autolisterGuestCheckout.email,subscription ? email : undefined);
  }
});

test("private input accepts only its own extension frame, clears invalid values and navigation", async () => {
  const h = harness([checkout]);
  const input = value => h.call({ ...field, email: value }, fieldSender);
  assert.equal((await input("")).valid, false);
  for (const patch of [{frameId:0}, {id:"wrong"}, {origin}, {url:"chrome-extension://extension/popup.html"},
    {tab:{id:8,url:origin+"/items/43/edit"}}]) {
    assert.equal((await h.call(field, { ...fieldSender, ...patch })).ok, false);
  }
  assert.equal((await h.call({ ...start, email })).error, "email_required");
  assert.equal((await input(email)).valid, true);
  assert.equal((await input("invalid")).valid, false);
  assert.equal((await h.call(start)).error, "email_required");
  await input(email);
  h.navigate();
  assert.equal((await h.call(start)).error, "email_required");
  await input(email);
  h.close();
  assert.equal((await h.call(start)).error, "email_required");
  assert.deepEqual({ ...await input(" GUEST@Example.invalid ") }, {ok:true,valid:true});
  assert.equal((await h.call({ ...start, email:"spoof" })).url, checkout.url);
  assert.equal(h.requests[0].body.email, email);
  assert.equal(h.saved["autolisterGuestField:8"], undefined);
  assert.deepEqual(h.persistent, {});
});

test("retrying a pre-upgrade order keeps the original address and idempotency key", async () => {
  const h=harness([null,checkout]);
  await h.call(pack);
  delete h.saved.autolisterGuestCheckout.direct;
  h.saved.autolisterGuestCheckout.email=email;
  h.restart();
  assert.equal((await h.call({...pack,email:"other@example.invalid"})).url,checkout.url);
  const {direct,...order}=h.requests[0].body;
  assert.deepEqual(h.requests[1].body,{...order,email});
});

test("anonymous subscription claims once and never enables a new plan or a device pack top-up",async()=>{
  const h=harness([checkout,unpaid,paid,{claimed:true}]);
  await h.call({...start,continuation:"batch"});
  h.saved.autolisterGuestCheckout.previewRevision="revision";
  assert.equal((await h.call(status)).claimed,false);
  const [first,again]=await Promise.all([h.call(status),h.call(status)]);
  assert.equal(first.continuation,"batch");
  assert.equal(first.previewRevision,"revision");
  assert.equal(again.claimed,false);
  assert.equal(h.saved.autolisterGuestPack,undefined);
  assert.equal((await h.call(start)).error,"account_changed");
  assert.equal((await h.call({...pack,singleTopUp:true,expectedAccountId:guest.user.id})).error,"account_changed");
  assert.deepEqual(h.requests.map(r=>r.body.action),["start","status","status","claim"]);
});

test("duplicate purchase is reported without navigation or leaking a private response", async () => {
  const h = harness([{ status:409, code:"purchase_exists", email }]);
  assert.deepEqual({...await h.call(start)}, {ok:false,error:"purchase_exists"});
  assert.equal(h.state.signups, 0);
  assert.equal(h.saved.autolisterGuestCheckout, undefined);
  assert.equal((await h.call(status)).pending,false);
});

const confirmed = { ...signedIn, user:{...signedIn.user,email,email_confirmed_at:"2026-01-01T00:00:00.000Z"} };

test("verified login checks once across refresh and worker wakes, skipping unverified sessions", async () => {
  const h = harness([{claimed:true}]);
  await h.recover();
  h.login(guest);
  await h.call(status);
  h.login({ ...signedIn, user:{id:"unconfirmed",email} });
  await h.call(status);
  assert.equal(h.requests.length,0);
  h.login(confirmed);
  await h.call(status);
  h.login({...confirmed,access_token:"refreshed"},false);
  await h.call(status);
  h.restart();
  await h.recover();
  assert.equal(h.requests.length,1);
  assert.deepEqual(h.requests[0].body,{action:"claim"});
  assert.equal(h.requests[0].headers.Authorization,"Bearer unit-test-only");
});

test("a restored session only retries its exact local order, once across worker wakes", async () => {
  const h = harness([checkout,unpaid,paid,{claimed:true}]);
  await h.call(pack);
  h.state.getTabIfPresent = async () => null;
  h.restart();
  h.login(confirmed, false);
  await Promise.all([h.recover(),h.recover()]);
  h.restart();
  await h.recover();
  assert.deepEqual(h.requests.map(r=>r.body.action),["start","status"]);
  h.saved.autolisterGuestRecoveryCheck.until = 0;
  await h.recover();
  assert.deepEqual(h.requests.map(r=>r.body.action),["start","status","status","claim"]);
  assert.deepEqual(h.requests.at(-1).body,{action:"claim",sessionId:checkout.sessionId});
  assert.equal(h.requests.at(-1).headers.Authorization,"Bearer unit-test-only");
});

test("an unrelated pending order cannot block a fresh verified sign-in from finding paid receipts",async()=>{
  const h = harness([checkout,{claimed:true}]);
  await h.call(pack);
  h.login(confirmed);
  await h.recover();
  assert.deepEqual(h.requests.map(r=>r.body.action),["start","claim"]);
  assert.deepEqual(h.requests.at(-1).body,{action:"claim"});
  assert.equal(h.saved.autolisterGuestCheckout.sessionId,checkout.sessionId);
  assert.equal(h.saved.autolisterGuestCheckout.verifiedOwner,undefined);
});

test("direct Start freezes only a valid, unbound free draft receipt across retries", async () => {
  for (const draft of [{receipt:batchId},{receipt:"not-valid"},{receipt:batchId,owner:"other"},{settled:true}]) {
    const h = harness([null,checkout,paid,{claimed:true,checkoutEmail:email}]);
    h.state.receipt = draft;
    assert.equal((await h.call({...pack,draftReceipt:"untrusted"})).error,"unavailable");
    h.state.receipt = null;
    const result = await h.call(pack);
    assert.equal(result.url,checkout.url);
    assert.deepEqual(h.requests[0].body,h.requests[1].body);
    assert.equal(h.requests[0].body.draftReceipt,draft.receipt === batchId && !draft.owner ? batchId : undefined);
    const reply = await h.call(status);
    assert.equal(reply.claimed,true);
    assert.equal(JSON.stringify(reply).includes(email),false);
    assert.equal(h.state.auth.user.email,undefined);
    assert.equal(h.state.displayEmail,email);
    assert.ok(h.requests.slice(2).every(r=>!r.body.draftReceipt));
  }
});

test("disabled recovery endpoint never interrupts login or leaves a checkout pending", async () => {
  const h = harness([{status:404,code:"checkout_unavailable"}]);
  h.login(confirmed);
  assert.deepEqual({...await h.call(status)},{ok:true,claimed:false,pending:false,paid:false});
  assert.equal(h.state.auth.user.id,confirmed.user.id);
  assert.equal(h.requests.length,1);
});

test("refused checkout resumes only its source tab once after verified recovery", async () => {
  const h = harness([{status:409,code:"purchase_exists"},{claimed:true}]);
  assert.equal((await h.call({...start, continuation:"batch"})).error,"purchase_exists");
  h.restart();
  h.login(confirmed);
  assert.equal((await h.call(status,{...sender,tab:{id:99,url}})).claimed,false);
  assert.deepEqual(h.sent,[{id:8,type:"GUEST_CHECKOUT_RETURN"}]);
  assert.deepEqual({...await h.call(status)}, {ok:true,paid:true,claimed:true,pending:false});
  assert.equal((await h.call(status)).claimed,false);
  assert.equal(h.requests.length,2);
  assert.deepEqual(h.requests[1].body,{action:"claim"});
});

test("only explicit supported choices bind to a purchase and changing one cannot repurpose an open link", async () => {
  const h = harness([checkout, unpaid, unpaid, paid, {claimed:true}]);
  for (const continuation of ["", "post", "generate", "phone", null, true, ["batch"]])
    assert.equal((await h.call({...pack, continuation})).error, "invalid_request");
  assert.equal(h.requests.length, 0);
  const selected = {...pack, continuation:"batch", previewRevision:"spoof"};
  assert.equal((await h.call(selected)).url, checkout.url);
  assert.equal(h.saved.autolisterGuestCheckout.previewRevision, undefined);
  h.saved.autolisterGuestCheckout.previewRevision = "revision";
  h.state.setStoredSession = async session => h.login(session);
  h.restart();
  assert.equal((await h.call(pack)).error,"checkout_pending");
  assert.equal((await h.call(selected)).url, checkout.url);
  const [first, second] = await Promise.all([
    h.call({...status, continuation:"phone", previewRevision:"spoof"}), h.call(status),
  ]);
  assert.deepEqual({...first},{ok:true,claimed:true,paid:true,pending:false,ownerId:guest.user.id,
    continuation:"batch",previewRevision:"revision"});
  assert.equal(second.claimed, false);
  assert.equal(second.continuation, undefined);
  h.restart();
  assert.equal((await h.call(status)).continuation, undefined);
  assert.equal(h.requests.filter(req => req.body.action === "claim").length, 1);
  for (const req of h.requests) {
    for (const key of ["continuation", "actionAt", "documentId", "previewRevision"])
      assert.equal(Object.hasOwn(req.body, key), false);
  }
});

test("a plain purchase cannot gain an automatic action on retry or status", async () => {
  const h = harness([checkout,unpaid,paid,{claimed:true}]);
  await h.call(start);
  assert.equal((await h.call({...start,continuation:"batch"})).error,"checkout_pending");
  h.saved.autolisterGuestCheckout.previewRevision = "revision";
  assert.deepEqual({...await h.call({...status,continuation:"batch"})},
    {ok:true,claimed:true,paid:true,pending:false,ownerId:guest.user.id});
});

test("only a reserved batch can resume after a reload of the original listing tab", async () => {
  for (const revision of ["revision",null,"invalid"]) {
    const h = harness([checkout,paid,{claimed:true}]);
    await h.call({...start,continuation:"batch"});
    // The preview store supplies the revision privately during reservation.
    h.saved.autolisterGuestCheckout.previewRevision = revision;
    h.navigate();
    const result = await h.call(status, {...sender,documentId:"listing-two"});
    assert.equal(result.claimed,true);
    assert.equal(result.continuation,revision === "revision" ? "batch" : undefined);
    assert.equal(result.previewRevision,revision === "revision" ? revision : undefined);
  }
});

test("another listing, market, expired choice or recovered tab cannot trigger an action", async () => {
  for (const reason of ["other_market","not_listing","too_late","another_tab","left_batch"]) {
    const h = harness([checkout,paid,{claimed:true}]);
    await h.call({...start,continuation:"batch"});
    h.saved.autolisterGuestCheckout.previewRevision = "revision";
    let from = sender;
    if (reason==="other_market") h.state.getTabIfPresent = async id => ({id,url:"https://www.vinted.fr/items/new"});
    if (reason==="not_listing") h.state.getTabIfPresent = async id => ({id,url:origin+"/items/42/edit"});
    if (reason==="too_late") h.saved.autolisterGuestCheckout.actionAt = Date.now() - 1800000;
    if (reason==="another_tab") {
      h.state.getTabIfPresent = async id => id===8 ? null : {id,url};
      from = {...sender,tab:{id:20,url}};
    }
    if (reason==="left_batch") {
      h.navigate({url:origin+"/items/42/edit"});
      await h.call({...status,ownerId:"other"});
    }
    h.restart();
    const result = await h.call(status,from);
    assert.equal(result.claimed,true,reason);
    assert.equal(result.continuation,undefined,reason);
    assert.equal(result.previewRevision,undefined,reason);
  }
});

test("a verified login, intervening account or refused claim cannot replay an earlier action", async () => {
  for (const reason of ["verified","logged_out","refused","switched_late","switched_back"]) {
    const h = harness([checkout,...(reason==="verified" ? [{claimed:false}] : []),
      paid,...(reason==="refused" ? [{status:403,code:"device_mismatch"}] : []),{claimed:true}]);
    if (reason==="switched_late" || reason==="switched_back") {
      h.state.updateAndStoreUserProfile = async () => {
        h.login(confirmed);
        if (reason==="switched_back") h.login(guest);
      };
      h.restart();
    }
    await h.call({...pack, continuation:"batch"});
    h.saved.autolisterGuestCheckout.previewRevision = "revision";
    if (reason==="verified") h.login(confirmed);
    if (reason==="logged_out") { h.login(confirmed); h.login(null); }
    if (reason==="refused") assert.equal((await h.call(status)).error,"account_mismatch");
    const result = await h.call(status);
    assert.equal(result.claimed,true,reason);
    assert.equal(result.continuation,undefined,reason);
    assert.equal(result.previewRevision,undefined,reason);
  }
});

test("concurrent checkout and worker restart reuse one open plan and isolate the originating tab", async () => {
  const h = harness([checkout, unpaid, unpaid, unpaid, unpaid]);
  const results = await Promise.all([h.call(start), h.call(start)]);
  assert.ok(results.every(result => result.url === checkout.url));
  h.restart();
  assert.equal((await h.call(start)).url, checkout.url);
  assert.equal((await h.call(pack)).error, "checkout_pending");
  const other = { ...sender, tab: { ...sender.tab, id: 4 } };
  assert.equal((await h.call(start, other)).ok, false);
  assert.equal((await h.call(status, other)).pending, false);
  assert.deepEqual(h.requests.map(r => r.body.action), ["start", "status", "status", "status", "status"]);
  for (const request of h.requests) {
    assert.equal(request.endpoint, "https://unit.invalid/api/stripe/guest-checkout");
    assert.equal(request.method, "POST");
    assert.equal(request.credentials, "omit");
    assert.equal(request.redirect, "error");
    assert.equal(request.headers.Authorization, undefined);
  }
});

test("lost start response reuses the request UUID and an expired session permits a new purchase", async () => {
  const h = harness([null, checkout, { paid: false, expired: true }, checkout]);
  assert.equal((await h.call(pack)).ok, false);
  h.saved.autolisterGuestCheckout.starting = true;
  h.restart();
  assert.equal((await h.call(status)).pending,false);
  assert.equal(h.saved.autolisterGuestCheckout.starting,undefined);
  assert.equal((await h.call({ ...pack, email: "private", sessionId: "spoof" })).url, checkout.url);
  const first = h.requests[0].body;
  assert.deepEqual(first, h.requests[1].body);
  assert.deepEqual(Object.keys(first).sort(), ["action", "checkoutType", "deviceKey", "direct", "packId", "requestId"]);
  assert.match(first.deviceKey, /^[0-9a-f]{64}$/);
  assert.match(first.requestId, /^[0-9a-f-]{36}$/);
  await h.call(field,fieldSender);
  assert.equal((await h.call(start)).url, checkout.url);
  assert.notEqual(h.requests[3].body.requestId, first.requestId);
});

test("untrusted checkout destinations cannot escape or redirect the worker", async () => {
  for (const url of ["https://checkout.stripe.com.evil.invalid", "https://name@checkout.stripe.com",
    "https://checkout.stripe.com:1234/", "http://checkout.stripe.com/", "javascript:alert(1)"]) {
    const h = harness([{ ...checkout, url }]);
    assert.equal((await h.call(start)).ok, false);
  }
  const h = harness([{ ...checkout, sessionId: "cs_live_unexpected" }, checkout]);
  assert.equal((await h.call(start)).ok, false);
  assert.equal((await h.call(pack)).ok, true);
});

test("only the exact direct checkout popup can release an unpaid order on cancel",async()=>{
  for (const order of [start,pack]) {
    const h=harness([checkout,{expired:false},{expired:true}]);
    await h.call(order);
    const url="https://autolister.app/cancel?session_id="+checkout.sessionId;
    const from={url,frameId:0,tab:{id:99,openerTabId:8}};
    const cancel={type:"GUEST_CHECKOUT_CANCEL",sessionId:checkout.sessionId};
    for (const patch of [{url:url+"&session_id=other"},{url:url.replace("cancel","success")},
      {url:url.replace("autolister.app","other.invalid")},{frameId:2},{tab:{id:99,openerTabId:9}}])
      assert.equal((await h.focusReturn(cancel,{...from,...patch})).ok,false);
    assert.equal(h.requests.length,1);
    assert.equal((await h.focusReturn(cancel,from)).ok,false);
    assert.ok(h.saved.autolisterGuestCheckout);
    assert.deepEqual(h.requests[1].body,{action:"cancel",sessionId:checkout.sessionId,deviceKey:h.requests[0].body.deviceKey});
    assert.equal((await h.focusReturn(cancel,from)).ok,true);
    assert.equal(h.saved.autolisterGuestCheckout,undefined);
    assert.deepEqual(h.sent,[{id:8,type:"GUEST_CHECKOUT_CANCEL"}]);
    assert.equal((await h.focusReturn(cancel,from)).ok,false);
    assert.equal(h.requests.length,3);
  }
});

test("success return only focuses the matching listing, never grants or relays checkout fields", async () => {
  const h = harness([checkout]);
  await h.call(start);
  const success = "https://autolister.app/success?session_id=" + checkout.sessionId;
  const sender = { url: success, frameId: 0, tab: { id: 21, url: success } };
  for (const bad of [success + "&session_id=other", success.replace("success", "pricing"),
    success.replace("autolister.app", "other.invalid"), success.replace("example", "other")])
    assert.equal((await h.focusReturn(checkout, { ...sender, url: bad })).ok, false);
  assert.equal((await h.focusReturn({sessionId:"other"}, sender)).ok, false);
  assert.equal((await h.focusReturn(checkout, { ...sender, frameId: 3 })).ok, false);
  assert.equal(h.sent.length, 0);
  assert.deepEqual({...await h.focusReturn(checkout, sender)}, {ok:true, closeCheckout:false});
  assert.deepEqual(h.sent, [{ id: 8, type: "GUEST_CHECKOUT_RETURN" }]);
  assert.deepEqual(h.focused, [13]);
  const opened = {...sender, tab: {...sender.tab, openerTabId:8}};
  assert.deepEqual({...await h.focusReturn(checkout, opened)}, {ok:true, closeCheckout:true});
  h.state.sendTabMessage = async () => ({ok:false});
  h.restart();
  assert.equal((await h.focusReturn(checkout, opened)).ok,false);
  h.state.sendTabMessage = async () => { throw Error("listing closed"); };
  h.restart();
  assert.equal((await h.focusReturn(checkout, opened)).ok,false);
  assert.equal(h.requests.length, 1);
  h.state.getTabIfPresent = async id => ({id, url:"https://www.vinted.fr/items/new"});
  h.restart();
  assert.equal((await h.focusReturn(checkout, sender)).ok, false);
});

test("closed checkout recovery requires the source to be gone, same market and verified claim", async () => {
  const h = harness([checkout, paid, {status:403,code:"email_mismatch"}, { claimed:true }]);
  await h.call(pack);
  h.state.auth = signedIn;
  const next = { ...sender, tab: { id: 12, url } };
  assert.equal((await h.call(status, next)).pending, false);
  h.state.getTabIfPresent = async id => id === 8 ? null : {id, url};
  h.restart();
  const fr = "https://www.vinted.fr";
  const other = { ...next, origin:fr, url: fr+"/items/new", tab:{id:12,url:fr+"/items/new"} };
  assert.equal((await h.call(status, other)).pending, false);
  assert.equal(h.requests.length, 1);
  assert.deepEqual({...await h.call(status, next)}, {ok:true, paid:false, pending:false, claimed:false});
  h.state.auth = { user:{ id:"verified" }, access_token:"verified" };
  assert.equal((await h.call(status, next)).claimed, true);
  assert.equal(h.saved.autolisterGuestCheckout, undefined);
});

test("an old unpaid marker after browser restart never sweeps other devices' purchases", async () => {
  const h = harness([checkout, {claimed:true}]);
  await h.call(pack);
  assert.deepEqual(h.persistent, {});
  h.persistent.autolisterGuestPurchaseToVerify = true;
  delete h.saved.autolisterGuestCheckout;
  h.restart();
  h.login(confirmed,false);
  await h.call({...status,ownerId:confirmed.user.id,restoreCheckout:true});
  await h.recover();
  assert.equal(h.requests.length,1);
  h.login(confirmed);
  await h.recover();
  assert.equal(h.requests.length,2);
  assert.deepEqual(h.requests[1].body, {action:"claim"});
  assert.equal(h.requests[1].headers.Authorization, "Bearer unit-test-only");
});

test("paid checkout blocks another start and survives a mismatch until verified claim", async () => {
  const h = harness([checkout, paid, { status: 403, code: "email_mismatch", email: "private" },
    { status: 401 }, { claimed: true }]);
  await h.call(start);
  assert.equal((await h.call(pack)).error, "already_paid");
  h.state.auth = signedIn;
  assert.equal((await h.call({ ...status, ownerId: null })).error, "account_changed");
  assert.equal(h.requests.length, 2);
  const mismatch = await h.call({ ...status, sessionId: "spoof" });
  assert.deepEqual({ ...mismatch }, { ok: true, pending: true, paid: true, claimed: false, error: "account_mismatch" });
  h.restart();
  assert.deepEqual({ ...await h.call(status) }, { ok: true, pending: false, paid: true, claimed: true });
  assert.equal((await h.call(status)).pending, false);
  for (const req of h.requests.slice(2)) assert.deepEqual(req.body, { action: "claim", sessionId: checkout.sessionId });
  assert.equal(h.requests[2].headers.Authorization, "Bearer unit-test-only");
  assert.equal(h.requests[4].headers.Authorization, "Bearer renewed");
});

test("confirmed paid purchase alone starts isolated auth and activates only after the claim", async () => {
  const h = harness([checkout, unpaid, paid, current => {
    assert.equal(current.auth, undefined);
    return Response.json({claimed:true});
  }]);
  await h.call(pack);
  assert.equal((await h.call(status)).paid, false);
  assert.equal(h.state.signups, 0);
  const [result, stale] = await Promise.all([h.call({...status,ownerId:null}), h.call({...status,ownerId:null})]);
  assert.deepEqual({...result}, {ok:true,paid:true,pending:false,claimed:true,ownerId:guest.user.id});
  assert.equal(stale.error, "account_changed");
  assert.equal(h.state.signups, 1);
  assert.deepEqual({...h.state.options}, {persistSession:false,autoRefreshToken:false,detectSessionInUrl:false});
  assert.equal(h.state.auth.user.id, guest.user.id);
  const claim = h.requests[3];
  assert.deepEqual(claim.body, {action:"claim",sessionId:checkout.sessionId,deviceKey:h.requests[0].body.deviceKey});
  assert.equal(claim.headers.Authorization, "Bearer isolated");
  assert.equal(h.saved.autolisterGuestCheckout, undefined);
  assert.deepEqual(h.persistent,{});
  await h.recover();
  assert.equal(h.requests.length, 4);
});

test("the bundled Supabase SDK uses only the anonymous signup endpoint with no checkout email", async () => {
  const h = harness([checkout, paid, {claimed:true}]);
  const calls = [];
  const deny = async () => { throw Error("unexpected network request"); };
  const globals = { fetch:deny, URL, URLSearchParams, Headers, Response, Request, AbortController,
    setTimeout, clearTimeout, setInterval, clearInterval, TextEncoder, TextDecoder, console };
  globals.self = globals;
  vm.runInNewContext(fs.readFileSync("lib/supabase.js", "utf8"), globals);
  h.state.supabase = globals.supabase;
  h.state.boundedSupabaseFetch = async (endpoint, options) => {
    calls.push({ endpoint, method: options.method, body: JSON.parse(options.body) });
    return Response.json({ ...guest, token_type:"bearer", expires_in:3600 });
  };
  h.restart();
  await h.call(start);
  assert.equal((await h.call(status)).ownerId, guest.user.id);
  assert.deepEqual(calls, [{endpoint:"https://auth.invalid/auth/v1/signup",method:"POST",
    body:{ data:{pack_proof:require("node:crypto").createHash("sha256").update(h.requests[0].body.deviceKey).digest("hex")}, gotrue_meta_security:{} }}]);
});

test("lost anonymous claim reuses its isolated user on restart and refreshes the same identity once", async () => {
  const h = harness([checkout, paid, null, {status:401}, {claimed:true}]);
  await h.call(start);
  assert.equal((await h.call(status)).error, "unavailable");
  assert.equal(h.state.auth, undefined);
  h.restart();
  assert.equal((await h.call(status)).claimed, true);
  assert.equal(h.state.signups, 1);
  assert.equal(h.state.refreshes, 1);
  assert.equal(h.state.auth.access_token, "isolated-renewed");
  assert.deepEqual(h.requests[2].body, h.requests[4].body);
});

test("unexpected identities and device mismatches never activate a paid account", async () => {
  for (const patch of [{is_anonymous:false}, {email}, {phone:"+10000000000"}, {}]) {
    const h = harness([checkout, paid, {status:403,code:"device_mismatch"}]);
    h.state.guest = {...guest,user:{...guest.user,...patch}};
    await h.call(start);
    const answer = await h.call(status);
    assert.equal(answer.claimed, false);
    assert.equal(h.state.auth, undefined);
    assert.equal(h.requests.length, Object.keys(patch).length ? 2 : 3);
  }
});

test("sign-in during anonymous claim never overwrites the new account", async () => {
  const h = harness([checkout, paid, current => {
    current.auth = signedIn;
    return Response.json({claimed:true});
  }]);
  await h.call(start);
  assert.equal((await h.call(status)).error, "account_changed");
  assert.equal(h.state.auth.user.id, signedIn.user.id);
  assert.equal((await h.call(status)).error, "account_mismatch");
  assert.equal(h.requests.length, 3);
});

test("guest batch dispatches only the first item once, including on an uncertain reply", async () => {
  for (const lost of [false, true]) {
    const h = harness();
    const sent = [];
    h.state.sendTabMessage = async (id, message) => {
      assert.equal(id, 9);
      if (message.type === "BATCH_EMPTY_TAB") return { ok: true };
      sent.push(message);
      if (lost) throw Error("disconnected");
      return { ok: true, used: true };
    };
    h.restart();
    const [result, duplicate] = await Promise.all([h.first(), h.first()]);
    assert.equal(result.ok, !lost);
    assert.equal(duplicate.ok, false);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].type, "GUEST_BATCH_FIRST_ITEM");
    assert.deepEqual(sent[0].group, ["first"]);
  }
});

test("guest batch stops if sign-in, a used receipt or a filled work tab intervenes", async () => {
  for (const reason of ["auth", "receipt", "edited"]) {
    const h = harness();
    h.state.waitForBatchTabReady = async () => {
      if (reason === "auth") h.state.auth = signedIn;
      if (reason === "receipt") h.state.receipt = { settled: true };
    };
    const sent = [];
    h.state.sendTabMessage = async (_, {type}) => { sent.push(type); return { ok: false }; };
    h.restart();
    assert.equal((await h.first()).ok, false);
    assert.ok(!sent.includes("GUEST_BATCH_FIRST_ITEM"));
  }
});

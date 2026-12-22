const { closeInstallTab } = require("./isolated-install");
const { chromium, expect, test } = require("@playwright/test");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn, execFileSync } = require("node:child_process");
const https = require("node:https");

async function launchJourneyBrowser(profile, extensionPath, options) {
  const args = [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`,
    `--host-resolver-rules=MAP www.vinted.* 127.0.0.1:${options.hostPort}, MAP storage.test 127.0.0.1:${options.hostPort}, MAP images1.vinted.net 127.0.0.1:${options.hostPort}, MAP * ~NOTFOUND, EXCLUDE localhost`,
    "--ignore-certificate-errors", "--no-proxy-server"];
  if (!options.realVisibility) {
    const context = await chromium.launchPersistentContext(profile, {
      channel: "chromium", headless: options.headless !== false, offline: true, args, hasTouch: options.hasTouch,
    });
    return { context, close: () => context.close() };
  }
  // Starting headed Chrome on a cold runner has its own budget. Keep the
  // normal application and assertion deadlines once the browser is ready.
  const info = process.env.TEST_WORKER_INDEX === undefined ? undefined : test.info();
  const originalTimeout = info?.timeout;
  const started = Date.now();
  const startupBudgetMs = 45_000;
  if (originalTimeout) info.setTimeout(originalTimeout + startupBudgetMs);
  try {
    for (let attempt = 1; attempt <= 2; attempt++) {
      const chromeProfile = fs.mkdtempSync(path.join(profile, "chrome-"));
      try {
        return await launchNativeFocusBrowser(chromeProfile, args);
      } catch (error) {
        if (attempt === 2) throw error;
        console.warn("Retrying headed Chrome before the batch fixture starts:", error.cause?.message.split("\n")[0]);
      }
    }
  } finally {
    if (originalTimeout) info.setTimeout(originalTimeout + Math.min(Date.now() - started, startupBudgetMs));
  }
}

// Keep Chrome's native inactive-tab visibility. Playwright's normal launch
// overrides focus in every tab and would invalidate background-tab assertions.
async function launchNativeFocusBrowser(profile, args) {
  const child = spawn(chromium.executablePath(), [
    "--no-sandbox", "--no-first-run", "--no-default-browser-check",
    "--disable-background-networking", "--disable-dev-shm-usage", "--password-store=basic",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`, ...args, "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  const childExited = new Promise(resolve => child.once("exit", resolve));
  let startupStderr = "";
  child.stderr.on("data", chunk => { startupStderr = (startupStderr + chunk.toString()).slice(-4096); });
  let browser;
  try {
    const portFile = path.join(profile, "DevToolsActivePort");
    const deadline = Date.now() + 19_000;
    await expect.poll(() => fs.existsSync(portFile), { timeout: 12_000 }).toBe(true);
    const [port, endpoint] = fs.readFileSync(portFile, "utf8").trim().split("\n");
    // The debugging port opens before onInstalled creates the local-market tab.
    // Attaching mid-navigation can strand CDP waiting for its initial frame.
    // Wait for the loopback document to commit before Playwright attaches.
    await expect.poll(async () => {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(1000) });
      const targets = await response.json();
      return targets.some(target => target.type === "page" && target.title === "Fixture initializing");
    }, { intervals: [50, 100, 200], timeout: Math.max(1, deadline - Date.now()) }).toBe(true);
    browser = await chromium.connectOverCDP(`ws://127.0.0.1:${port}${endpoint}`, {
      noDefaults: true, timeout: Math.max(1, deadline - Date.now()),
    });
    const context = browser.contexts()[0];
    return { context, async close() {
      if (child.exitCode === null && child.signalCode === null) {
        const exited = new Promise(resolve => child.once("exit", resolve));
        const deadline = setTimeout(() => child.kill("SIGTERM"), 3000);
        try {
          // Closing a CDP connection alone can leave Chrome and profile writers
          // alive. Ask the actual browser to exit before removing its profile.
          const cdp = await browser.newBrowserCDPSession();
          await cdp.send("Browser.close").catch(() => {});
          await exited;
        } finally { clearTimeout(deadline); }
      }
      await browser.close().catch(() => {});
    } };
  } catch (error) {
    await browser?.close().catch(() => {});
    const deadline = setTimeout(() => child.kill("SIGKILL"), 3000);
    try {
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
      await childExited;
    } finally { clearTimeout(deadline); }
    throw new Error(`Journey Chromium startup failed: ${error.message}\nExit: ${child.exitCode}; signal: ${child.signalCode}\n${startupStderr.trim() || "No stderr captured"}`, { cause: error });
  }
}

// Real MV3 worker/content/storage/tabs. All external services are local fixtures.
// Model commits below are a server replay model, not paid generation or billing.
async function openBatchJourney(options = {}) {
  const extensionPath = process.env.AUTOLISTER_EXTENSION_PATH
    ? path.resolve(process.env.AUTOLISTER_EXTENSION_PATH)
    : path.resolve(__dirname, "../..");
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "autolister-batch-qa-"));
  const tlsDirectory = path.join(profile, "qa-tls");
  fs.mkdirSync(tlsDirectory);
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=www.vinted.com",
    "-keyout", path.join(tlsDirectory, "key.pem"), "-out", path.join(tlsDirectory, "cert.pem")], { stdio: "ignore" });
  // tabs.create can navigate before CDP request interception attaches. A real
  // loopback HTTPS fixture keeps that first request local too. External hosts
  // remain DNS-blocked; the generated certificate is disposable test data.
  let listingHtml = () => "<!doctype html><title>Fixture initializing</title>";
  let localPhotoResponse = null;
  const hostPhotoRequests = [];
  const hostServer = https.createServer({ key: fs.readFileSync(path.join(tlsDirectory, "key.pem")), cert: fs.readFileSync(path.join(tlsDirectory, "cert.pem")) }, (request, response) => {
    const host = String(request.headers.host || "").split(":")[0];
    if (["storage.test", "images1.vinted.net"].includes(host)) {
      if (request.url === "/held.png" && options.holdWorkResource) return;
      const photo = localPhotoResponse?.(`https://${host}${request.url}`);
      if (photo) { response.writeHead(photo.status, { "Content-Type": photo.contentType, "Access-Control-Allow-Origin": "*" }); response.end(photo.body); }
      else { response.writeHead(503); response.end(); }
    } else if (options.hostPhotoHttpStatus && request.url?.startsWith("/api/v2/photos")) {
      let bytes = 0;
      request.on("data", chunk => { bytes += chunk.length; });
      request.on("end", () => {
        const index = Number(new URL(request.url, "https://www.vinted.com").searchParams.get("qaIndex"));
        hostPhotoRequests.push({ bytes, status: options.hostPhotoHttpStatus });
        response.writeHead(options.hostPhotoHttpStatus, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ code: options.photoCode ?? 0, id: options.repeatPhotoId ? 1 : index+1, url: `https://images1.vinted.net/t/qa-${index}.png` }));
      });
    } else if (request.url?.startsWith("/items/new")) {
      response.writeHead(200, { "Content-Type": "text/html" }); response.end(listingHtml());
    } else { response.writeHead(404); response.end(); }
  });
  await new Promise(resolve => hostServer.listen(0, "127.0.0.1", resolve));
  async function closeHostServer() { hostServer.closeAllConnections(); await new Promise(resolve => hostServer.close(resolve)); }
  let browser;
  try {
  let unpacked = extensionPath;
  if (options.sandboxCheckout) {
    // The distributed manifest pins the store ID even when loaded unpacked.
    // Give only this disposable profile a separate ID, leaving the code intact.
    unpacked = path.join(profile, "sandbox-extension");
    fs.mkdirSync(unpacked);
    const manifest = JSON.parse(fs.readFileSync(path.join(extensionPath, "manifest.json"), "utf8"));
    delete manifest.key;
    fs.writeFileSync(path.join(unpacked, "manifest.json"), JSON.stringify(manifest));
    for (const name of fs.readdirSync(extensionPath)) {
      if (["_locales", "icons", "images", "lib"].includes(name) || /\.(js|html)$/.test(name))
        fs.cpSync(path.join(extensionPath, name), path.join(unpacked, name), { recursive: true });
    }
  }
  browser = await launchJourneyBrowser(profile, unpacked, { ...options, hostPort: hostServer.address().port });
  const { context } = browser;
  const isExtensionWorker = worker => worker.url().startsWith("chrome-extension://") && worker.url().endsWith("/background.js");
  let worker = context.serviceWorkers().find(isExtensionWorker) || await context.waitForEvent("serviceworker", isExtensionWorker);
  await expect.poll(() => worker.evaluate(() => Boolean(globalThis.chrome?.storage?.local))).toBe(true);
  await closeInstallTab(worker);
  const fixtureExpiry = Math.floor(Date.now() / 1000) + 3600;
  const fixtureUser = { id: "test-user", email: "seller@example.invalid" };
  const fixtureSession = options.session || {
    access_token: [Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url"),
      Buffer.from(JSON.stringify({ sub: fixtureUser.id, exp: fixtureExpiry })).toString("base64url"), "local-signature"].join("."),
    refresh_token: "local-test-refresh", expires_at: fixtureExpiry, user: fixtureUser,
  };
  const requests = [];
  const commits = new Map();
  const events = [];
  const eventRequests = [];
  const cleanup = [];
  const unexpected = [];
  const heldResources = [];
  let loads = 0;
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=", "base64");
  const files = Array.from({ length: options.photoPaths?.length || options.photos || 2 }, (_, index) => ({
    name: `photo-${index}${options.photoPaths ? path.extname(options.photoPaths[index]) : ".png"}`,
    path: `qa-session/photo-${index}${options.photoPaths ? path.extname(options.photoPaths[index]) : ".png"}`, order: index,
    url: `https://storage.test/photo-${index}${options.photoPaths ? path.extname(options.photoPaths[index]) : ".png"}`,
  }));
  function photoResponse(url) {
    const index = Number(new URL(url).pathname.match(/(?:photo-|qa-)(\d+)/)?.[1] || 0);
    const filePath = options.photoPaths?.[index];
    const bytes = options.explicitFilename ? Buffer.concat([png, Buffer.from([index])]) : png;
    return { status: 200, contentType: filePath ? "image/jpeg" : "image/png", body: filePath ? fs.readFileSync(filePath) : bytes };
  }
  localPhotoResponse = photoResponse;
  let fixture = fs.readFileSync(path.join(__dirname, "../fixtures/vinted-listing.html"), "utf8")
    .replace(/\n        <div class="photo-box">[\s\S]*?\n        <\/div>(?=\n      <\/section>)/, "");
  if (options.localPreview) fixture = fixture
    .replace("<title>Fake Vinted Listing</title>", "<title>AutoLister local flow preview</title>")
    .replace("<body>", '<body><aside style="max-width:776px;margin:0 auto 20px;padding:14px 16px;border:1px solid #d4c8f5;border-radius:10px;background:#eee8ff;color:#40286e;font:14px/1.5 system-ui"><strong>LOCAL PREVIEW</strong> · Real extension and tabs. Photos, marketplace page and AI responses are local fixtures. Nothing is published or charged.</aside>')
    .replace(".photo-box {", '[data-testid="media-upload-grid"] { display:flex; flex-wrap:wrap; gap:12px; margin-bottom:24px; } [data-testid="add-photos-input"] { flex-basis:100%; } .photo-box {');
  fixture = fixture.replace("</body>", `<script>
    window.__photoInputChanges = 0;
    document.querySelector('[data-testid="add-photos-input"]').addEventListener('change', event => {
      window.__photoInputChanges++;
      if (${Boolean(options.hostNoticeMessage)}) {
        const notice = document.createElement('div'); notice.setAttribute('role', 'alert');
        notice.textContent = ${JSON.stringify(options.hostNoticeMessage || "")};
        document.querySelector('[data-testid="media-upload-grid"]').append(notice);
      }
      if (${Boolean(options.rejectHostPhotos)}) {
        if (${Boolean(options.hostRejectMessage)}) {
          const error = document.createElement('div'); error.setAttribute('role', 'alert'); error.setAttribute('aria-invalid', 'true');
          error.textContent = ${JSON.stringify(options.hostRejectMessage || "")};
          document.querySelector('[data-testid="media-upload-grid"]').append(error);
        }
        return;
      }
      for (const [index, file] of Array.from(event.target.files).entries()) {
        const box = document.createElement('div'); box.className = 'photo-box';
        const image = document.createElement('img'); image.className = 'web_ui__Image__content';
        image.alt = 'Uploaded photo ' + (index + 1);
        image.src = URL.createObjectURL(${Boolean(options.wrappedPreview)} ? new File([file],file.name) : file);
        if (${Number(options.hostImageElementDelay || 0)}) setTimeout(() => box.append(image), ${Number(options.hostImageElementDelay || 0)});
        else box.append(image);
        document.querySelector('[data-testid="media-upload-grid"]').append(box);
        const photoKey = file.name.endsWith('-primary.jpg') ? 20
          : file.name.endsWith('-secondary.jpg') ? 21 : Number(file.name.split('-').pop().split('.')[0]);
        if (${Boolean(options.hostPhotoHttpStatus)}) {
          const body = new FormData();
          if (${Boolean(options.explicitFilename)}) body.append('file', file, file.name);
          else body.append('file', file);
          if (${Boolean(options.nativeXhr)}) {
            const xhr = new XMLHttpRequest();
            xhr.open('POST','/api/v2/photos?qaIndex=' + photoKey);
            xhr.onload = () => {
              const result = JSON.parse(xhr.responseText);
              if (xhr.status === 200 && result.code === 0 && !${Boolean(options.keepLocalPreview)})
                setTimeout(() => { image.src = result.url; }, ${Number(options.hostPhotoDelay || 0)});
            };
            if (index !== ${Number(options.omitPhoto ?? -1)}) xhr.send(body);
          } else {
            const url = '/api/v2/photos?qaIndex=' + photoKey;
            const init = { method: 'POST', body };
            const upload = ${Boolean(options.requestBody)} ? fetch(new Request(url, init)) : fetch(url, init);
            upload.then(async response => {
              if (response.ok) {
                const result = await response.json();
                if (!${Boolean(options.keepLocalPreview)}) image.src = result.url;
              }
              else if (!document.querySelector('[data-native-fixture-error]')) {
                const error = document.createElement('div'); error.dataset.nativeFixtureError = 'true';
                error.setAttribute('aria-invalid', 'true'); error.textContent = 'Controlled native photo rejection';
                document.querySelector('[data-testid="media-upload-grid"]').append(error);
              }
            }).catch(() => {});
          }
        } else setTimeout(() => { image.src = 'https://images1.vinted.net/t/qa-' + photoKey + '.png'; }, ${Number(options.hostPhotoDelay || 0)});
      }
    });
  </script></body>`);
  listingHtml = () => {
    const isWorkTab = loads++ > 0;
    let html = fixture;
    if (isWorkTab && options.fileInputDelay) html = html.replace("</body>", `<script>
      const pendingInput = document.querySelector('input[type="file"]');
      const photoGrid = pendingInput.parentNode; pendingInput.remove();
      setTimeout(() => { photoGrid.prepend(pendingInput); window.__fileInputReady = true; }, ${Number(options.fileInputDelay)});
    </script></body>`);
    return options.holdWorkResource && isWorkTab ? html.replace("</body>", '<img src="https://storage.test/held.png"></body>') : html;
  };
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (["chrome-extension:", "blob:", "data:"].includes(url.protocol)) return route.continue();
    unexpected.push(url.origin);
    return route.abort();
  });
  await context.route("https://www.vinted.com/items/new**", route => {
    return route.fulfill({ status: 200, contentType: "text/html",
      body: listingHtml() });
  });
  await context.route("https://storage.test/**", route => {
    if (route.request().url().endsWith("/held.png")) {
      heldResources.push(route);
      return new Promise(() => {});
    }
    return route.fulfill(photoResponse(route.request().url()));
  });
  await context.route("https://images1.vinted.net/**", route => route.fulfill(photoResponse(route.request().url())));
  if (options.hostPhotoHttpStatus) await context.route("https://www.vinted.com/api/v2/photos**", route => route.continue());
  // The general batch fixture represents a usable signed-in session. Keep its
  // normal SDK reads local too; auth-specific journeys override these routes.
  await context.route("https://jqloiovdwjaornnfvmyu.supabase.co/**", async route => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === "/auth/v1/user") {
      // An in-flight SDK request can outlive the worker deliberately stopped
      // by the recovery test. Only use the original fixture for its own token.
      const user = await worker.evaluate(async () =>
        (await chrome.storage.local.get("supabaseSession")).supabaseSession?.user
      ).catch(error => {
        if (!error.message.includes("Service worker restarted") ||
            route.request().headers().authorization !== `Bearer ${fixtureSession.access_token}`) throw error;
        return fixtureSession.user;
      });
      return route.fulfill({ json: user || fixtureSession.user });
    }
    if (pathname === "/rest/v1/profiles") return route.fulfill({ json: {
      subscription_status: "active", subscription_tier: "pro", api_calls_this_month: 0, pack_credits: 0,
    } });
    if (pathname === "/rest/v1/rate_limits") return route.fulfill({ json: { count: 0 } });
    unexpected.push(pathname); return route.abort();
  });
  await context.route("https://autolister.app/**", async route => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/events/track") {
      const body = route.request().postDataJSON(); events.push(...(body.events || [body]));
      eventRequests.push({ accountToken: route.request().headers().authorization, events: body.events || [body] });
      return route.fulfill({ status: 204 });
    }
    if (url.pathname === "/api/user/batch-capacity") return route.fulfill({
      status: 200, contentType: "application/json", body: JSON.stringify({ allowed: true, available: 10 }),
    });
    if (url.pathname === "/api/phone-upload") {
      if (url.searchParams.get("action") === "cleanup") {
        cleanup.push(url.searchParams.get("reason")); return route.fulfill({ status: 204 });
      }
      return route.fulfill({ status: url.searchParams.get("action") === "open" ? 201 : 200,
        contentType: "application/json", body: JSON.stringify({ success: true, v: 2, status: "complete", complete: true,
          files: options.refreshUrls && requests.length ? files.map(file => ({ ...file, url: file.url + "?signature=refreshed" })) : files,
          count: files.length, expectedCount: files.length }),
      });
    }
    if (url.pathname === "/api/generate") {
      const request = { id: route.request().headers()["x-autolister-request-id"], body: route.request().postDataJSON(), rawBody: route.request().postData() };
      requests.push(request);
      if (!commits.has(request.id)) commits.set(request.id, { title: `Item ${commits.size + 1}`, description: "Generated description", measurementAdvice: "" });
      if (options.generate) return options.generate({ route, request, requests, commits });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(commits.get(request.id)) });
    }
    // Test-only account and usage calls may be made by normal initialization.
    if (url.pathname.startsWith("/api/user")) return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    unexpected.push(url.pathname); return route.abort();
  });
  await worker.evaluate(session => chrome.storage.local.set({
    supabaseSession: session,
    userProfile: { subscription_status: "active", subscription_tier: "pro", api_calls_this_month: 0, pack_credits: 0 },
    selectedLanguage: "en", selectedTitleLanguage: "en", selectedDescriptionLanguage: "en", tone: "standard", descriptionLength: "long", useBulletPoints: true,
  }), fixtureSession);
  await context.setOffline(false);
  const controller = await context.newPage();
  if (options.beforeNavigate) await options.beforeNavigate({ context, worker, controller });
  await controller.goto("https://www.vinted.com/items/new", { waitUntil: "domcontentloaded" });
  await expect(controller.locator(options.readySelector || "#quickvint-phone-btn")).toBeVisible();
  const sourceTabId = await worker.evaluate(async () => (await chrome.tabs.query({})).find(tab => tab.url?.includes("/items/new")).id);
  return {
    context, get worker() { return worker; }, controller, sourceTabId, requests, commits, events, eventRequests, cleanup, unexpected, files, hostPhotoRequests,
    async restartWorker(beforeWake) {
      const cdp = await context.newCDPSession(controller);
      const versions = new Map();
      cdp.on("ServiceWorker.workerVersionUpdated", ({ versions: updated }) => updated.forEach(version => versions.set(version.versionId, version)));
      await cdp.send("ServiceWorker.enable");
      await expect.poll(() => [...versions.values()].some(version => version.scriptURL === worker.url() && version.runningStatus === "running")).toBe(true);
      const version = [...versions.values()].find(version => version.scriptURL === worker.url() && version.runningStatus === "running");
      await worker.evaluate(() => { globalThis.__qaBeforeWorkerRestart = true; });
      const { targetInfos } = await cdp.send("Target.getTargets");
      const target = targetInfos.find(target => target.type === "service_worker" && target.url === version.scriptURL);
      if (!target) throw new Error("Extension worker target was not found");
      await cdp.send("Target.closeTarget", { targetId: target.targetId });
      if (beforeWake) await beforeWake();
      const response = await sendFromExtensionContent(context, controller, { type: "QUICKVINT_TAB_JOB_HEARTBEAT", kind: "batch" });
      await expect.poll(async () => {
        const candidate = context.serviceWorkers().find(isExtensionWorker);
        try {
          if (!candidate || await candidate.evaluate(() => globalThis.__qaBeforeWorkerRestart === true)) return false;
          worker = candidate;
          return true;
        } catch { return false; }
      }).toBe(true);
      await cdp.detach();
      return response;
    },
    async start() {
      await controller.locator("#quickvint-batch-btn").click();
      const modal = controller.locator("#quickvint-batch-modal");
      await expect(modal.locator(".batch-photo")).toHaveCount(files.length);
      for (const count of options.groupSizes || [files.length]) {
        const available = await modal.locator('.batch-gallery .batch-photo:not(.marked)').all();
        if (available.length < count) throw new Error("Insufficient fixture photos for group");
        for (const photo of available.slice(0, count)) await photo.click();
        await modal.locator(".batch-mark-group").click();
      }
      await modal.locator(".batch-start").click();
    },
    async close() {
      for (const route of heldResources) await route.abort().catch(() => {});
      // Stop fixture routing before closing the worker a handler may read.
      // Errors from requests cancelled by teardown are not product failures.
      await context.unrouteAll({ behavior: "ignoreErrors" });
      await browser.close();
      await closeHostServer();
      const resolved = fs.realpathSync(profile);
      if (path.dirname(resolved) !== os.tmpdir() || !path.basename(resolved).startsWith("autolister-batch-qa-")) throw new Error("Unexpected QA profile");
      // Chrome's final profile writes can briefly outlive its parent process.
      fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    },
  };
  } catch (error) {
    await browser?.close();
    await closeHostServer();
    try {
      if (path.dirname(profile) === os.tmpdir() && path.basename(profile).startsWith("autolister-batch-qa-")) fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], `${error.message}\nQA profile cleanup also failed: ${cleanupError.message}`);
    }
    throw error;
  }
}

module.exports = { openBatchJourney };

async function sendFromExtensionContent(context, page, message) {
  const cdp = await context.newCDPSession(page);
  const worlds = [];
  cdp.on("Runtime.executionContextCreated", ({ context }) => worlds.push(context));
  try {
    await cdp.send("Runtime.enable");
    for (const world of worlds.filter(world => !world.auxData?.isDefault)) {
      const probe = await cdp.send("Runtime.evaluate", { contextId: world.id, expression: "Boolean(globalThis.chrome?.runtime?.id)", returnByValue: true });
      if (!probe.result.value) continue;
      const result = await cdp.send("Runtime.evaluate", { contextId: world.id,
        expression: `chrome.runtime.sendMessage(${JSON.stringify(message)})`, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
      return result.result.value;
    }
    throw new Error("Loaded extension content world was not found");
  } finally { await cdp.detach(); }
}

module.exports.sendFromExtensionContent = sendFromExtensionContent;

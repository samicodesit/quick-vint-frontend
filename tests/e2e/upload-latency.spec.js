const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");

const picker = '[data-testid="add-photos-input"]';
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=", "base64");
const photo = index => ({ name: `item-${index}.png`, mimeType: "image/png", buffer: png });

// The deployed upload POST stores bytes and returns metadata. A separate GET
// signs them; treating POST as if it always contained a URL hides retry bugs.
async function installStorage(journey, fail = () => false) {
  const stored = new Map();
  const writes = [];
  let lists = 0;
  await journey.context.route("https://autolister.app/api/phone-upload**", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.searchParams.get("action") === "cleanup") return route.fulfill({ json: {} });
    if (req.method() === "GET") {
      lists++;
      const files = Array.from(stored, ([path, { order }]) => ({
        order, name: `${order}-upload.jpg`, path, url: `https://storage.test/${path}`,
      }));
      return route.fulfill({ json: { files } });
    }
    const body = req.postDataBuffer().toString("latin1");
    const order = Number(body.match(/name="uploadOrder"\r\n\r\n(\d+)/)[1]);
    const file = body.match(/filename="([^"]+)"/)[1];
    const path = `${url.searchParams.get("sessionId")}/${order}.jpg`;
    writes.push(order);
    if (fail(order)) return route.fulfill({ status: 400, json: { error: "Fixture storage failure" } });
    stored.set(path, { file, order });
    return route.fulfill({ json: { files: [{ order, name: `${order}-upload.jpg`, path }] } });
  });
  return { writes, stored, get lists() { return lists; } };
}

test("deleting a middle original and appending a photo preserves each stored file", async () => {
  const j = await openBatchJourney();
  try {
    const storage = await installStorage(j);
    await j.controller.setInputFiles(picker, [0, 1, 2].map(photo));
    await expect.poll(() => storage.lists).toBe(1);
    await j.controller.locator(".photo-box").nth(1).evaluate(node => node.remove());
    await j.controller.setInputFiles(picker, photo(3));
    await j.controller.locator("#quickvint-gen-btn").click();
    await expect.poll(() => j.requests.length).toBe(1);
    const files = j.requests[0].body.imageUrls.map(url => storage.stored.get(new URL(url).pathname.slice(1)).file);
    expect(files).toEqual(["item-0.jpg", "item-2.jpg", "item-3.jpg"]);
  } finally { await j.close(); }
});

test("retries missing storage writes without sending accepted files again", async () => {
  const j = await openBatchJourney();
  try {
    let fail = true;
    const storage = await installStorage(j, order => order === 1 && fail);
    await j.controller.setInputFiles(picker, [0, 1, 2].map(photo));
    await expect.poll(() => j.events.some(event => event.event === "manual_upload_storage_error")).toBe(true);
    fail = false;
    await j.controller.locator("#quickvint-gen-btn").click();
    await expect.poll(() => j.requests.length).toBe(1);
    expect([...storage.writes].sort()).toEqual([0, 1, 1, 2]);
  } finally { await j.close(); }
});

test("file inputs outside the listing's media picker never stage photos", async () => {
  const j = await openBatchJourney();
  try {
    const storage = await installStorage(j);
    await j.controller.evaluate(() => {
      const form = document.createElement("form");
      form.innerHTML = '<input name="photos" type="file" id="unrelated">';
      document.body.append(form);
    });
    await j.controller.setInputFiles("#unrelated", photo(0));
    await j.controller.evaluate(() => history.pushState({}, "", "/settings/profile"));
    await j.controller.setInputFiles(picker, photo(1));
    await j.controller.waitForTimeout(300);
    expect(storage.writes).toEqual([]);
  } finally { await j.close(); }
});

for (const mode of ["single", "multiple"]) {
  test(`uses the signed ${mode} QR wave from the first ready poll`, async () => {
    const j = await openBatchJourney();
    try {
      const calls = [];
      await j.context.route("https://autolister.app/api/phone-upload**", route => {
        const url = new URL(route.request().url());
        if (url.searchParams.has("action")) return route.fulfill({ status: 201, json: { success: true } });
        calls.push(url.searchParams);
        const files = url.searchParams.has("readyUrlsFromOrder") ? j.files : j.files.map(({ url, ...file }) => file);
        return route.fulfill({ json: { files, count: 2, expectedCount: 2, complete: false } });
      });
      await j.controller.locator("#quickvint-phone-btn").click();
      await j.controller.locator(`.quickvint-upload-choice-${mode}`).click();
      const photos = mode === "single" ? ".photo-box" : ".batch-gallery .batch-photo";
      await expect(j.controller.locator(photos)).toHaveCount(2);
      expect(calls.some(params => params.get("readyUrlsFromOrder") === "0")).toBe(true);
      expect(calls.some(params => params.has("includeUrls"))).toBe(false);
    } finally { await j.close(); }
  });
}

test("prior account storage URLs cannot reach another seller's generation", async () => {
  const j = await openBatchJourney();
  try {
    const storage = await installStorage(j);
    await j.controller.setInputFiles(picker, photo(0));
    await expect.poll(() => storage.lists).toBe(1);
    await j.worker.evaluate(async () => {
      const {supabaseSession} = await chrome.storage.local.get("supabaseSession");
      const user = { ...supabaseSession.user, id: "another-fixture-owner" };
      const payload = btoa(JSON.stringify({ sub: user.id, exp: supabaseSession.expires_at })).replace(/=/g, "");
      await chrome.storage.local.set({ supabaseSession: {
        ...supabaseSession, user, access_token: `header.${payload}.local`,
      } });
    });
    await expect.poll(() => j.controller.locator("#quickvint-gen-btn").isEnabled()).toBe(true);
    await j.controller.locator("#quickvint-gen-btn").click();
    await expect.poll(() => j.requests.length).toBe(1);
    const oldUrls = [...storage.stored.keys()].map(path => `https://storage.test/${path}`);
    expect(j.requests[0].body.imageUrls.filter(url => oldUrls.includes(url))).toEqual([]);
  } finally { await j.close(); }
});

test("signed-out marketplace photo selections remain local to the extension", async () => {
  const j = await openBatchJourney();
  try {
    const storage = await installStorage(j);
    await j.worker.evaluate(() => chrome.storage.local.remove("supabaseSession"));
    await expect(j.controller.locator("#quickvint-gen-btn")).toBeHidden();
    await j.controller.setInputFiles(picker, photo(0));
    await j.controller.waitForTimeout(300);
    expect(storage.writes).toEqual([]);
  } finally { await j.close(); }
});

test("a QR poll completing after navigation never injects into a different listing", async () => {
  const j = await openBatchJourney();
  let sawPoll = false;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  try {
    await j.context.route("https://autolister.app/api/phone-upload**", async route => {
      if (new URL(route.request().url()).searchParams.has("action")) return route.fulfill({ status: 201, json: { success: true } });
      sawPoll = true;
      await gate;
      return route.fulfill({ json: { files: j.files, count: 2, expectedCount: 2, complete: true } });
    });
    await j.controller.locator("#quickvint-phone-btn").click();
    await j.controller.locator(".quickvint-upload-choice-single").click();
    await expect.poll(() => sawPoll).toBe(true);
    await j.controller.evaluate(() => {
      history.pushState({}, "", "/items/10001/edit");
      const old = document.querySelector('[data-testid="media-upload-grid"]');
      const grid = old.cloneNode(true);
      old.replaceWith(grid);
      window.received = 0;
      grid.addEventListener("change", event => { window.received += event.target.files.length; });
    });
    release();
    await j.controller.waitForTimeout(300);
    expect(await j.controller.evaluate(() => window.received)).toBe(0);
  } finally { release(); await j.close(); }
});

for (const mode of ["single", "multiple"]) {
  test(`a malformed ${mode} QR wave waits for a consistent listing and signing response`, async () => {
    const j = await openBatchJourney();
    try {
      let phase = "gapped";
      let signedReads = 0;
      let gapSeen = false;
      await j.context.route("https://autolister.app/api/phone-upload**", route => {
        const url = new URL(route.request().url());
        if (url.searchParams.has("action")) return route.fulfill({ status: 201, json: { success: true } });
        const signing = url.searchParams.has("includeUrls");
        const files = j.files.map((file, i) => ({
          ...file,
          order: i === 1 && (phase === "gapped" || (phase === "badSignature" && signing)) ? 2 : i,
        }));
        if (signing) signedReads++;
        if (phase === "gapped") gapSeen = true;
        const rows = phase === "valid" || signing ? files : files.map(({ url, ...metadata }) => metadata);
        return route.fulfill({ json: { expectedCount: 2, count: 2, files: rows, complete: false } });
      });
      const photos = j.controller.locator(mode === "single" ? ".photo-box" : ".batch-gallery .batch-photo");
      await j.controller.locator("#quickvint-phone-btn").click();
      await j.controller.locator(`.quickvint-upload-choice-${mode}`).click();
      await expect.poll(() => gapSeen).toBe(true);
      await expect(photos).toHaveCount(0);
      expect(signedReads).toBe(0);
      phase = "badSignature";
      await expect.poll(() => signedReads).toBe(1);
      await expect(photos).toHaveCount(0);
      phase = "valid";
      await expect(photos).toHaveCount(2);
      expect(signedReads).toBe(1);
    } finally { await j.close(); }
  });
}

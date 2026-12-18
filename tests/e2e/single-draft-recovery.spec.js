const { test, expect } = require("@playwright/test");
const { openBatchJourney, sendFromExtensionContent } = require("./batch-journey");
const title = '[data-testid="title--input"]',
  desc = '[data-testid="description--input"]';
async function selectOne(page) {
  await expect(page.locator("#quickvint-gen-btn")).toBeVisible();
  await page.locator('[data-testid="add-photos-input"]').setInputFiles({
    name: "photo-0.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await page.locator("#quickvint-gen-btn").click();
}
test("manual reload, refuse edited form, recover on empty form, forget after restart", async () => {
  const flow = await openBatchJourney({ nativeXhr: true, hostPhotoHttpStatus: 200 });
  try {
    const p = flow.controller;
    await selectOne(p);
    await expect(p.locator(title)).toHaveValue("Item 1");
    const read = () => sendFromExtensionContent(flow.context, p, { type: "HAS_DRAFT", owner: "test-user" });
    await expect.poll(async () => (await read()).ok).toBe(true);
    await p.reload();
    const restore = p.locator("[data-restore]");
    await expect(restore).toBeVisible();
    await p.locator(title).fill("My text");
    await restore.click();
    await expect(p.getByText("Open an empty listing to restore this draft.")).toBeVisible();
    await expect(p.locator(title)).toHaveValue("My text");
    expect(flow.hostPhotoRequests.length).toBe(1);
    await p.reload();
    await restore.click();
    await expect(p.locator(title)).toHaveValue("Item 1");
    await expect(p.locator(desc)).toHaveValue("Generated description");
    expect(flow.requests.length).toBe(1);
    expect(flow.hostPhotoRequests.length).toBe(2);
    await p.reload();
    await p.locator("[data-forget]").click();
    await expect(restore).toHaveCount(0);
    await flow.restartWorker();
    expect((await read()).ok).toBe(false);
    expect(flow.requests.length).toBe(1);
  } finally {
    await flow.close();
  }
});
test("manual response cannot overwrite a seller edit", async () => {
  let done;
  const wait = new Promise((resolve) => {
    done = resolve;
  });
  const flow = await openBatchJourney({
    nativeXhr: true,
    hostPhotoHttpStatus: 200,
    generate: async ({ route, request, commits }) => {
      await wait;
      return route.fulfill({ json: commits.get(request.id) });
    },
  });
  try {
    const p = flow.controller;
    await selectOne(p);
    await expect.poll(() => flow.requests.length).toBe(1);
    await p.locator(desc).fill("Seller original");
    done();
    await expect(p.locator("#quickvint-gen-btn")).toBeEnabled();
    await expect(p.locator(desc)).toHaveValue("Seller original");
    await expect(p.locator(title)).toHaveValue("");
    expect(flow.requests.length).toBe(1);
  } finally {
    done();
    await flow.close();
  }
});
test("account switch never hands the next user a cached draft", async () => {
  const flow = await openBatchJourney({ nativeXhr: true, hostPhotoHttpStatus: 200 });
  try {
    const p = flow.controller;
    await selectOne(p);
    await expect(p.locator(title)).toHaveValue("Item 1");
    const get = (owner) => sendFromExtensionContent(flow.context, p, { type: "READ_DRAFT", owner });
    await expect.poll(async () => (await get("test-user")).ok).toBe(true);
    await flow.worker.evaluate(async () => {
      const { supabaseSession: s } = await chrome.storage.local.get("supabaseSession");
      await chrome.storage.local.set({
        supabaseSession: { ...s, user: { id: "other", email: "other@example.invalid" } },
      });
    });
    for (const owner of ["other", "test-user"]) expect(await get(owner)).toEqual({ ok: false });
  } finally {
    await flow.close();
  }
});

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");

const worker = fs.readFileSync("background.js", "utf8");
const controls = vm.runInNewContext([
  worker.slice(worker.indexOf("function vintedMatches"), worker.indexOf("function localVintedHost")),
  worker.slice(worker.indexOf("function firstDraftSender"), worker.indexOf("function firstDraftPreferences")),
  fs.readFileSync("lib/batch-preview-store.js", "utf8"),
  "({ ...batchPreviewStore, firstDraftSender })",
].join("\n"), {
  crypto: webcrypto, atob, URL,
  chrome: {
    runtime: { id: "extension", getManifest: () => require("../manifest.json"), onStartup: { addListener() {} } },
    storage: { onChanged: { addListener() {} } },
    tabs: { onRemoved: { addListener() {} } },
    alarms: { onAlarm: { addListener() {} } },
  },
});
const dataUrl = "data:image/jpeg;base64," +
  Buffer.from([255, 216, 255, 1, 1, 1, 1, 1, 1, 1, 255, 217]).toString("base64");
const photo = { name: "original.jpg", dataUrl };
const groups = [[photo], [{ ...photo, name: "second.jpg" }]];
function queue() {
  let record;
  return (type, owner, payload = {}, now = 0) => controls.update(
    { type: "BATCH_PREVIEW_" + type, ...payload }, owner, record, now,
    value => { record = structuredClone(value); }, () => { record = null; });
}

test("batch preview accepts bounded JPEG groups only", () => {
  assert.ok(controls.valid(groups));
  assert.ok(controls.valid([Array(20).fill(photo)]));
  for (const invalid of [[], [[]], [[photo], Array(20).fill(photo)], [[null]],
    [[{ ...photo, dataUrl: "https://example.com/image.jpg" }]],
    [[{ ...photo, dataUrl: dataUrl.slice(0, -4) }]],
    [[{ ...photo, dataUrl: dataUrl + "A".repeat(2000000) }]]])
    assert.equal(controls.valid(invalid), false);
});

test("batch preview accepts only the extension's top Vinted new-listing tab", () => {
  const url = "https://www.vinted.co.uk/items/new";
  const sender = { url, id: "extension", frameId: 0, tab: { id: 8, url } };
  assert.equal(controls.firstDraftSender(sender), true);
  for (const mismatched of [{ id: "other" }, { frameId: 1 }, { url: url.replace("new", "44/edit") },
    { url: url.replace(".co.uk", ".com") }, { tab: { id: 8, url: "https://autolister.app/" } }])
    assert.equal(controls.firstDraftSender({ ...sender, ...mismatched }), false);
});

test("guest photos stay bound to the first signed-in account", () => {
  const request = queue();
  const saved = request("SAVE", null, { groups, ownerId: null });
  assert.equal(saved.remaining, 2);
  assert.equal(request("LOAD", "first").groups.length, 2);
  for (const ownerId of [null, "other"]) {
    assert.equal(request("LOAD", ownerId).groups, null);
    for (const operation of ["ADVANCE", "CLEAR", "SAVE"])
      assert.equal(request(operation, ownerId, { ownerId, groups }).ok, false);
  }
  assert.equal(request("LOAD", "first").revision, saved.revision);
  assert.equal(request("SAVE", "first", { ownerId: null, groups }).ok, false);
});

test("pending checkout blocks lazy ownership, reads and writes even after a mismatched user signs out", () => {
  const record = { groups, revision: "saved", ownerId: null, expires: 1000 };
  for (const ownerId of ["other", null]) {
    const request = action => controls.update({ type: "BATCH_PREVIEW_" + action, ownerId, groups },
      ownerId, record, 10, assert.fail, assert.fail, true);
    assert.equal(request("LOAD").groups, null);
    for (const action of ["SAVE", "ADVANCE", "CLEAR"])
      assert.equal(request(action).error, "checkout_pending");
  }
});

test("stale advances and clears cannot drop another group", () => {
  const request = queue();
  const {revision} = request("SAVE", null, { groups, ownerId: null });
  assert.equal(request("LOAD", null).firstCompleted, false);
  const next = request("ADVANCE", null, {revision});
  assert.equal(request("LOAD", null).firstCompleted, true);
  assert.equal(next.remaining, 1);
  assert.equal(request("ADVANCE", null, {revision}).ok, false);
  assert.equal(request("CLEAR", null, {revision}).ok, false);
  assert.equal(request("LOAD", null).groups[0][0].name, "second.jpg");
  assert.equal(request("ADVANCE", null, {revision: next.revision}).remaining, 0);
  assert.equal(request("LOAD", null).groups, null);
});

test("advance and sign-in preserve the original expiry, paid handoff can discard immediately", () => {
  const request = queue();
  request("SAVE", null, { groups, ownerId: null });
  request("ADVANCE", null, {}, 6000);
  const ttl = 24 * 3600000;
  assert.equal(request("LOAD", "first", {}, ttl - 1).groups.length, 1);
  assert.equal(request("LOAD", "first", {}, ttl - 1).firstCompleted, true);
  assert.equal(request("LOAD", "first", {}, ttl).groups, null);
  const {revision} = request("SAVE", "first", { groups, ownerId: "first" }, ttl);
  assert.equal(request("CLEAR", "first", { revision }, ttl).ok, true);
  assert.equal(request("LOAD", "first", {}, ttl).groups, null);
});

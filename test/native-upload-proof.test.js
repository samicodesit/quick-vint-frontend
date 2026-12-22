const test = require("node:test");
const assert = require("node:assert/strict");
const { uploadProof } = require("../lib/batch-photo-observer.js");
const origin = "https://www.vinted.pl";
const endpoint = "https://core.vinted.pl/api/v2/photos";
const receipt = id => ({ id, code: 0, url: "https://images1.vinted.net/t/" + id });
const a = {}, b = {};
const begin = (proof, file) => proof.begin("POST", endpoint, [file]);

const file = bytes => new File([bytes], "same.jpg", { type: "image/jpeg" });
const imageEndpoint = "https://api.vinted.pl/images/public/api/v2/images";
const image = { result: "success", type: "item", id: "01_abc12_" + "Z".repeat(24) };
test("item image IDs and legacy URLs both bind to the exact original selection", async () => {
  const first = file("ab"), second = file("cd");
  const proof = uploadProof([first, second], origin);
  const finish = proof.begin("POST", imageEndpoint, [file("ab")]);
  begin(proof, second)(200, receipt(1));
  assert.equal(proof.accepted(), false);
  await finish(200, image);
  assert.deepEqual(proof.images(), ["vinted-image:" + image.id, receipt(1).url]);
});
test("image receipts reject cross-market routes, duplicates and mismatched responses", () => {
  for (const bad of [image, { ...image, id: "" }, { ...image, id: "http://example.org" },
    { ...image, id: image.id.replace("01", "02"), type: "avatar" },
    { ...image, id: image.id.replace("01", "02"), result: "error" }, receipt(2)]) {
    const proof = uploadProof([a,b], origin);
    proof.begin("POST", imageEndpoint, [a])(200, image);
    proof.begin("POST", imageEndpoint, [b])(200, bad);
    assert.equal(proof.accepted(), false);
  }
  const proof = uploadProof([a], origin);
  assert.equal(proof.begin("POST", imageEndpoint.replace(".pl", ".nl"), [a]), undefined);
  assert.equal(proof.begin("POST", imageEndpoint.replace("api.", "www."), [a]), undefined);
  begin(proof,a)(200,image);
  assert.equal(proof.accepted(), false);
  proof.begin("POST", imageEndpoint, [a])(429, image);
  assert.equal(proof.rejected(), true);
});
test("wrapped files match by content even with equal sizes, repeated names and reversed completion", async () => {
  const p = uploadProof([file("ab"), file("cd")], "https://www.vinted.co.uk");
  const send = value => p.begin("POST", "https://core.vinted.co.uk/api/v2/photos", [value]);
  const first = send(file("ab"));
  const second = send(file("cd"));
  await second(200, receipt(2));
  assert.equal(p.accepted(), false);
  await first(200, receipt(1));
  assert.deepEqual(p.images(), [receipt(1).url, receipt(2).url]);
});

test("same-size substitution, ambiguous copies, and two receipts for one file cannot fill other slots", async () => {
  for (const [originals, values] of [
    [["ab"], ["ac"]], [["ab", "ab"], ["ab", "ab"]], [["ab","cd"], ["ab","ab"]],
  ]) {
    const p = uploadProof(originals.map(file), origin);
    for (const [i, value] of values.entries()) await begin(p,file(value))?.(200, receipt(i+1));
    assert.equal(p.accepted(), false);
  }
});

test("a slow match cannot override a newer acceptance, rejection or disposal", async () => {
  for (const status of [200,403,0]) {
    const original = file("ab");
    const p = uploadProof([original], origin);
    const finish = begin(p, file("ab"));
    begin(p,original)(status, receipt(2));
    if (!status) p.invalidate();
    assert.equal(p.accepted(), false);
    await finish(200, receipt(1));
    assert.equal(p.rejected(), status === 403);
    assert.deepEqual(p.images(), status === 200 ? [receipt(2).url] : null);
  }
});

test("out of order acceptance needs a receipt for each selected file", () => {
  const p = uploadProof([a,b], origin);
  const first = begin(p,a);
  begin(p,b)(200, receipt(2));
  assert.equal(p.accepted(), false);
  first(200, receipt(1));
  assert.equal(p.accepted(), true);
  p.invalidate();
  assert.equal(p.accepted(), false);
});

test("new attempts supersede late responses and replacements invalidate the set", () => {
  const p = uploadProof([a], origin);
  const late = begin(p,a);
  begin(p,a)(403, receipt(1));
  late(200, receipt(1));
  assert.equal(p.rejected(), true);
  assert.equal(p.accepted(), false);
  const retry = begin(p,a);
  assert.equal(p.rejected(), false);
  retry(200, receipt(1));
  assert.equal(p.accepted(), true);
  begin(p,{});
  assert.equal(p.accepted(), false);
});

test("duplicates, wrong hosts, bad status, invalid IDs and application errors fail closed", () => {
  for (const bad of [receipt(1), {...receipt(1), id:2}, {...receipt(2), code:1},
    {...receipt(2), url:"https://vinted.net.invalid/x"}, receipt(0), null, {}]) {
    const p = uploadProof([a,b],origin);
    begin(p,a)(200, receipt(1));
    begin(p,b)(200, bad);
    assert.equal(p.accepted(), false);
  }
  const p = uploadProof([a],origin);
  assert.equal(p.begin("POST", endpoint.replace(".pl",".nl"), [a]), undefined);
  assert.equal(p.begin("GET", endpoint, [a]), undefined);
  begin(p,a)(500, receipt(2));
  assert.equal(p.accepted(), false);
});

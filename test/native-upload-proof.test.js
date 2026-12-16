const test = require("node:test");
const assert = require("node:assert/strict");
const { uploadProof } = require("../lib/batch-photo-observer.js");
const origin = "https://www.vinted.pl";
const endpoint = "https://core.vinted.pl/api/v2/photos";
const receipt = id => ({ id, code: 0, url: "https://images1.vinted.net/t/" + id });
const a = {}, b = {};
const begin = (proof, file) => proof.begin("POST", endpoint, [file]);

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

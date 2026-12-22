const test = require("node:test");
const assert = require("node:assert/strict");
const { plan, wantsBack } = require("../lib/batch-credits");

const groups = [2, 18, 19, 20].map(size => Array(size));

test("Back defaults off and an older saved job spends one credit per item", () => {
  for (const choice of [undefined, false, "true"]) {
    assert.deepEqual(plan(groups, choice, 3), { count: 3, total: 4 });
  }
});

test("Back reserves pairs in order without skipping ahead to a cheaper item", () => {
  assert.deepEqual(groups.map(group => wantsBack(group, true)), [true, true, false, false]);
  for (const [available, count] of [0, 0, 1, 1, 2, 3, 4].entries()) {
    assert.deepEqual(plan(groups, true, available), { count, total: 6 });
  }
  assert.deepEqual(plan(groups.slice(2), true, 1), { count: 1, total: 2 });
});

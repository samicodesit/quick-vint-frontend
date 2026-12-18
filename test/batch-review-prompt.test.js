const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const background = fs.readFileSync(path.join(root, "background.js"), "utf8");
test("successful batches leave the seller on the listing review controls", () => {
  assert.doesNotMatch(background, /SHOW_BATCH_REVIEW_PROMPT/);
  assert.match(background, /FOCUS_BATCH_REVIEW/);
});

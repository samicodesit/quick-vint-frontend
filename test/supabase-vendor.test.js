const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

test("the extension ships the Supabase browser bundle from its locked dependency", () => {
  const root = path.resolve(__dirname, "..");
  const vendor = fs.readFileSync(path.join(root, "lib/supabase.js"));
  const installed = fs.readFileSync(path.join(
    root, "node_modules/@supabase/supabase-js/dist/umd/supabase.js",
  ));
  assert.equal(vendor.equals(installed), true);
});

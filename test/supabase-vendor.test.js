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

test("all extension auth entry points share one publishable Supabase key", () => {
  const root = path.resolve(__dirname, "..");
  const keys = ["background.js", "callback.js", "popup.js"].map((file) => {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    const match = source.match(/\bconst SUPABASE_ANON_KEY\s*=\s*["']([^"']+)["']/);
    assert.ok(match?.[1].startsWith("sb_publishable_"), `${file} must use a publishable key`);
    return match[1];
  });
  assert.equal(new Set(keys).size, 1, "The extension auth clients must use the same key");
});

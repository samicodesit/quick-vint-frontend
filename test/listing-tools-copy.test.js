const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  vm = require("node:vm"),
  fs = require("node:fs"),
  path = require("node:path");
test("listing tour and settings copy cover every model locale without empty strings", () => {
  const context = vm.createContext({ navigator: { languages: ["en"] } });
  for (const file of ["shared-ui-copy.js", "user-model-copy.js", "listing-tools-copy.js"])
    vm.runInContext(
      fs.readFileSync(path.join(__dirname, "../lib", file), "utf8"),
      context,
    );
  const model = context.AutoListerModelCopy,
    listing = context.AutoListerListingCopy;
  for (const code of Object.keys(model.copy)) {
    model.setLocale(code);
    const locale = model.getLocale();
    assert.ok(listing.copy[locale], locale);
    assert.deepEqual(
      Object.keys(listing.copy[locale]).sort(),
      Object.keys(listing.copy.en).sort(),
    );
    for (const [key, value] of Object.entries(listing.copy[locale])) {
      assert.ok(value.trim(), locale + key);
      assert.equal(listing.text(key), value);
      assert.ok(!value.includes("\u2014"));
      assert.deepEqual(value.match(/\{\w+\}/g), listing.copy.en[key].match(/\{\w+\}/g), locale + key);
    }
    const local = listing.copy[locale];
    assert.ok(local.photoAction.includes(local.Phone) && local.photoAction.includes(local.Batch), locale);
    assert.ok(local["Select Generate to fill in the title and description. Review both before you post."].includes(local.Generate), locale);
    assert.ok(!local["Free draft"].toLowerCase().split(" ").includes(local.Generate.toLowerCase()), locale);
    assert.ok(local["Payment confirmed. Click Generate to continue."].includes(local.Generate), locale);
    assert.ok(local["Payment received. Open Batch to resume when credits appear."].includes(local.Batch), locale);
    for (const key of ["Confirming payment…", "Already paid? Sign in", "Scan with your camera app",
      "Keep the phone page open.", "Expires in 15 minutes.", "Enter a valid email address."]) {
      if (locale !== "en") assert.notEqual(local[key], key, locale);
    }
  }
  assert.equal(listing.text("Checkout email", {}, "cz"), listing.text("Checkout email", {}, "cs-CZ"));
  assert.equal(listing.text("Continue with {n} more items", { n: 3 }, "fr-FR"), "Continuer avec 3 articles de plus");
  assert.equal(listing.text("Continue with {n} more items", { n: 4 }, "unsupported"), "Continue with 4 more items");
});

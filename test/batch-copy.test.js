const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const browser = vm.createContext({});
for (const name of ["shared-ui-copy","user-model-copy","batch-copy"])
  vm.runInContext(fs.readFileSync(path.join(root,"lib",name+".js"),"utf8"),browser);
const { copy, locale, text } = browser.AutoListerBatchCopy;

test("batch copy covers the complete extension language catalog with matching placeholders", () => {
  assert.equal(copy.en.freeButton, "Try free");
  assert.match(copy.en.firstFree, /^First item free\./);
  const expected = Object.keys(browser.AutoListerSharedUiCopy.billing).map(code => code === "cz" ? "cs" : code);
  assert.deepEqual(Object.keys(copy).sort(),expected.sort());
  const fields = value => Array.from(value.matchAll(/\{(\w+)\}/g),m => m[1]).sort();
  for (const language of expected) {
    browser.AutoListerModelCopy.setLocale(language);
    assert.equal(locale(),language);
    assert.deepEqual(Object.keys(copy[language]),Object.keys(copy.en));
    for (const [key,value] of Object.entries(copy[language])) {
      const label = language+"."+key;
      assert.ok(value.trim(),label);
      assert.deepEqual(fields(value),fields(copy.en[key]),label);
      assert.doesNotMatch(text(key,{n:2,total:5,credits:4}),/[{}<>]|undefined/,label);
    }
    if (language !== "en") {
      for (const key of ["organize","partial","backPartial","freeButton","firstFree","creditPause","resume","finished"])
        assert.notEqual(copy[language][key],copy.en[key],language+"."+key);
    }
  }
});

test("batch copy loads before the listing script and supplies the referenced keys", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root,"manifest.json")));
  const scripts = manifest.content_scripts.find(script => script.js.includes("content.js")).js;
  assert.ok(scripts.includes("lib/batch-copy.js"));
  assert.ok(scripts.indexOf("lib/batch-copy.js") < scripts.indexOf("content.js"));
  const source = fs.readFileSync(path.join(root,"content.js"),"utf8");
  for (const [,key] of source.matchAll(/batchText\("([^"]+)"/g)) assert.ok(copy.en[key],key);
});

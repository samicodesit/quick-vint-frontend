const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const { projects, workers } = require("../playwright.gate.config");

test("the release requires every browser group and each spec runs once", () => {
  const ci = readFileSync(".github/workflows/ci.yml", "utf8");
  const release = readFileSync(".github/workflows/chrome-web-store-release.yml", "utf8");
  const groups = ci.match(/group: \[([^\]]+)\]/)[1].split(/,\s*/);
  assert.deepEqual(groups.sort(), projects.map(p => p.name).sort());
  assert.match(ci, /--project=\$\{\{ matrix\.group \}\}/);
  assert.match(ci, /verify:\s+needs: browser/);
  assert.match(release, /checks:[\s\S]*?uses: \.\/\.github\/workflows\/ci\.yml/);
  assert.match(release, /release:\s+if:[^\n]+\s+needs: checks/);
  assert.equal(workers, 1);
  for (const file of readdirSync("tests/e2e", { recursive: true })) {
    if (!/\.(spec|test)\.[jt]sx?$/.test(file)) continue;
    const path = "/" + file.replaceAll("\\", "/");
    const matches = projects.filter(project => project.testMatch
      ? project.testMatch.test(path)
      : !project.testIgnore.some(pattern => pattern.test(path)));
    assert.equal(matches.length, 1, file);
  }
});

const { expect } = require("@playwright/test");

// First-run navigation can start before Playwright has attached routes.
const localOnlyArgs = [
  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
  "--no-proxy-server",
];

// Only call on a disposable, freshly installed profile, before creating any
// test listings. A failed navigation still has its original URL in chrome.tabs.
async function closeInstallTab(worker) {
  await expect.poll(() => worker.evaluate(async () => {
    const tabs = await chrome.tabs.query({});
    const firstRun = tabs.find(tab =>
      /^https:\/\/www\.vinted\.[a-z.]+\/items\/new$/.test(tab.pendingUrl || tab.url),
    );
    if (!firstRun) return false;
    await chrome.tabs.remove(firstRun.id);
    return true;
  }), { message: "close the automatic first listing before creating the fixture" }).toBe(true);
}

module.exports = { closeInstallTab, localOnlyArgs };

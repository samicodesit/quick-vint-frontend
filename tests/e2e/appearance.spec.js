const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");

test("fresh installs and previous control assignments both use the redesign", async () => {
  const fixture = await openBatchJourney();
  try {
    const site = await fixture.context.newPage();
    await site.route("https://autolister.app/appearance-test", route =>
      route.fulfill({ contentType: "text/html", body: "<title>Appearance fixture</title>" }),
    );
    await site.goto("https://autolister.app/appearance-test");
    const popup = await fixture.context.newPage();
    await popup.goto(new URL("popup.html", fixture.worker.url()).href);
    const generate = fixture.controller.locator("#quickvint-gen-btn");
    const nativeTitle = fixture.controller.locator('[data-testid="title--input"]');
    const before = await nativeTitle.evaluate(el => getComputedStyle(el).backgroundColor);
    const assertAppearance = async () => {
      await expect(generate).toHaveCSS("background-image",
        "linear-gradient(115deg, rgb(17, 19, 21) 15%, rgb(27, 77, 62) 100%)");
      await expect(nativeTitle).toHaveCSS("background-color", before);
      expect(await popup.locator("html").evaluate(el =>
        getComputedStyle(el).getPropertyValue("--autolister-arch-action").trim())).toBe("#111315");
    };
    await assertAppearance();
    await site.evaluate(() => { document.documentElement.dataset.autolisterAppearance = "a"; });
    await fixture.worker.evaluate(() => chrome.storage.local.set({ archAppearance: false }));
    await popup.reload();
    await assertAppearance();
    expect(fixture.requests).toHaveLength(0);
  } finally {
    await fixture.close();
  }
});

test("the redesign hides the August notice for a signed-out seller with an unread update", async () => {
  const fixture = await openBatchJourney({
    readySelector: '[data-testid="title--input"]',
    beforeNavigate: async ({ worker }) => worker.evaluate(async () => {
      await chrome.storage.local.remove(["supabaseSession", "userProfile"]);
      await chrome.storage.local.set({ archAppearance: false });
    }),
  });
  try {
    const notice = fixture.controller.locator("#quickvint-release-update-widget");
    await expect(notice).toBeAttached();
    await expect(notice).toBeHidden();
  } finally {
    await fixture.close();
  }
});

test("links a recorded homepage exposure to Chrome on the first-party origin", async () => {
  const fixture = await openBatchJourney();
  try {
    const site = await fixture.context.newPage();
    await site.route("https://autolister.app/appearance-test", route =>
      route.fulfill({ contentType: "text/html", body: "<title>Homepage fixture</title>" }),
    );
    await site.goto("https://autolister.app/appearance-test");
    const clientId = "fa212f2c-5fbe-4c0c-bee3-a12e0164bb24";
    const enrolledAt = Date.now();
    const stored = () => fixture.worker.evaluate(async () =>
      (await chrome.storage.local.get("homepageVisit")).homepageVisit,
    );
    await site.evaluate(({clientId, enrolledAt}) => {
      localStorage.setItem("autolister.landing-redesign.v1", JSON.stringify({ id: "landing-redesign-v1", variant: "a", enrolledAt }));
      localStorage.setItem("autolister.web-client.v1", clientId);
      localStorage.setItem("autolister.landing-redesign.v1.exposed", "1");
      document.dispatchEvent(new Event("autolister:homepage-exposure"));
    }, {clientId, enrolledAt});
    await expect.poll(stored).toEqual({ clientId, enrolledAt });
    await fixture.start();
    await expect.poll(() => fixture.requests[0]?.body.analyticsClientId).toBe(clientId);
    await expect.poll(() => fixture.cleanup.length).toBe(1);
    expect(fixture.requests).toHaveLength(1);
    await site.evaluate(() => {
      localStorage.removeItem("autolister.landing-redesign.v1.exposed");
      document.dispatchEvent(new Event("autolister:homepage-exposure"));
    });
    await expect.poll(stored).toBeNull();
    expect(fixture.requests).toHaveLength(1);
  } finally {
    await fixture.close();
  }
});

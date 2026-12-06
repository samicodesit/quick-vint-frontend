const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");

test("homepage appearance follows the first-party site across open extension controls", async () => {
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
    const initial = await generate.evaluate(el => getComputedStyle(el).backgroundImage);
    for (const variant of ["b", "a"]) {
      await site.evaluate(value => { document.documentElement.dataset.autolisterAppearance = value; }, variant);
      await expect.poll(() => popup.locator("html").evaluate(el =>
        el.hasAttribute("data-autolister-arch-controls"))).toBe(variant === "b");
      const image = () => generate.evaluate(el => getComputedStyle(el).backgroundImage);
      if (variant === "b") await expect.poll(image).toContain("rgb(17, 19, 21)");
      else await expect.poll(image).toBe(initial);
      expect(await nativeTitle.evaluate(el => getComputedStyle(el).backgroundColor)).toBe(before);
    }
    expect(fixture.requests).toHaveLength(0);
  } finally {
    await fixture.close();
  }
});

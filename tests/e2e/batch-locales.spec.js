const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");
const fs = require("node:fs");
const path = require("node:path");

for (const [locale, title, initial, paired, start] of [
  ["pl","Grupowanie przedmiotów","3 kredyty","Do 6 kredytów","Rozpocznij serię"],
  ["fr","Organiser les articles","3 crédits","Jusqu’à 6 crédits","Lancer le lot"],
  ["de","Artikel gruppieren","3 Credits","Bis zu 6 Credits","Stapel starten"],
]) test("batch grouping and paired model credit estimate follow "+locale+" preferences", async () => {
  const site = process.env.AUTOLISTER_API_PATH;
  const flow = await openBatchJourney({
    photos:3,
    photoPaths:site && ["coat","boots","trainers"].map(item => path.join(site,"public/generator-examples",item+".jpg")),
    beforeNavigate:async ({worker,context}) => {
      await worker.evaluate(language => chrome.storage.local.set({
        selectedLanguage:language,selectedTitleLanguage:language,selectedDescriptionLanguage:language,
        quickvintLanguagePreferenceTouched:true,"modelToolbarSeen:test-user":true,
      }),locale);
      await context.route("https://autolister.app/api/user/model", route => route.fulfill({json:{
        enabled:true, listingPhotosAvailable:true, model:{state:"ready",gender:"female"},
      }}));
      await context.route("https://autolister.app/api/user/batch-capacity", route =>
        route.fulfill({json:{allowed:true,available:3,tier:"pro",requiresPaidBatch:false}}));
    },
  });
  try {
    const page = flow.controller;
    await page.setViewportSize({width:1366,height:768});
    await expect(page.locator("#quickvint-model-toggle")).toHaveAttribute("aria-checked","true");
    await page.locator("#quickvint-batch-btn").click();
    const modal = page.locator("#quickvint-batch-modal");
    await expect(modal.locator(".batch-title")).toHaveText(title);
    await expect(modal.locator(".batch-gallery .batch-photo")).toHaveCount(3);
    for (let n=0; n<3; n++) {
      await modal.locator(".batch-gallery .batch-photo:not(.marked)").first().click();
      await modal.locator(".batch-mark-group").click();
    }
    const cost = modal.locator(".batch-credit-total");
    await expect(cost).toHaveText(initial);
    await modal.locator("#al-batch-back").check();
    await expect(cost).toHaveText(paired);
    await expect(modal.locator(".batch-start")).toHaveText(start);
    const warning = modal.locator(".batch-capacity-note");
    await expect(warning).toBeVisible();
    await expect(warning).not.toContainText("items with back photos");
    expect(flow.requests.length).toBe(0);
    if (process.env.LISTING_TOUR_EVIDENCE) {
      const directory = process.env.LISTING_TOUR_EVIDENCE;
      fs.mkdirSync(directory,{recursive:true});
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path:path.join(directory,"batch-back-"+locale+".png"),animations:"disabled"});
    }
  } finally { await flow.close(); }
});

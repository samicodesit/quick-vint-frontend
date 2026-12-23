const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");
require("../../lib/shared-ui-copy.js");
require("../../lib/listing-tools-copy.js");

test("guest phone upload and direct checkout use the toolbar language, including Czech and narrow screens", async () => {
  const f = await openBatchJourney({ session: {} });
  try {
    const p = f.controller;
    await p.setViewportSize({ width: 375, height: 850 });
    await f.context.route("https://autolister.app/api/phone-upload**", route => {
      const query = new URL(route.request().url()).searchParams;
      if (query.get("action") === "cleanup") return route.fallback();
      return route.fulfill({ json: {
        v: 2, success: true, sessionId: query.get("sessionId"), status: "open", count: 0, files: [],
      } });
    });

    const catalog = globalThis.AutoListerListingCopy.copy;
    const pick = async locale => {
      const code = locale === "cs" ? "cz" : locale;
      await f.worker.evaluate(value => chrome.storage.local.set({
        selectedLanguage: value, selectedTitleLanguage: value, selectedDescriptionLanguage: value,
        quickvintLanguagePreferenceTouched: true,
      }), code);
      await expect(p.locator(".al-listing-tools")).toHaveAttribute("lang", locale);
      await expect(p.locator("#quickvint-phone-btn")).toHaveText(catalog[locale].Phone);
      await expect(p.locator("#quickvint-batch-btn")).toHaveText(catalog[locale].Batch);
    };

    await pick("fr");
    await expect(p.locator("#quickvint-gen-btn")).toContainText("Brouillon gratuit");
    await p.locator("#quickvint-phone-btn").click();
    const modal = p.locator("#quickvint-phone-modal");
    await expect(modal.locator(".subtitle")).toHaveText("Scannez avec l’appareil photo");
    await expect(modal.locator(".instruction")).toHaveText("Expire dans 15 minutes.");
    await expect(modal.locator(".generate-btn")).toContainText("Générer");
    await modal.locator(".close-x").click();
    await f.worker.evaluate(() => chrome.storage.local.set({ firstDraftReceipt: { settled: true } }));
    await expect(p.locator("#quickvint-gen-btn")).not.toContainText("Brouillon gratuit");

    const plans = p.locator("#quickvint-toast.paywall");
    for (const [locale, copy] of Object.entries(catalog)) {
      await pick(locale);
      await p.locator("#quickvint-batch-btn").click();
      await expect(plans.locator(".al-existing-account")).toHaveText(copy["Already paid? Sign in"]);
      await expect(plans.locator("iframe,input")).toHaveCount(0);
      const pay = plans.locator(".seller-submit");
      await expect(pay).toBeEnabled();
      expect(await pay.evaluate(button => button.getBoundingClientRect().bottom <= innerHeight), locale).toBe(true);
      await plans.locator(".al-interval[value=monthly]").click();
      const field=plans.frameLocator(".al-checkout-field").getByRole("textbox");
      await expect(field).toBeVisible();
      await expect(plans.locator(".al-checkout-field")).toHaveAttribute("title",copy["Checkout email"]);
      const input=await field.evaluate(element=>({
        locale:document.documentElement.lang, fits:element.getBoundingClientRect().bottom<=innerHeight,
      }));
      expect(input).toEqual({locale,fits:true});
      await plans.locator(".paywall-close").click();
      await expect(plans).not.toBeVisible();
    }
  } finally {
    await f.close();
  }
});

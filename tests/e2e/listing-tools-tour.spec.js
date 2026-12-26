const { test, expect } = require("@playwright/test");
const { openBatchJourney, sendFromExtensionContent } = require("./batch-journey");
const fs = require("node:fs"),
  path = require("node:path");
const evidence = process.env.LISTING_TOUR_EVIDENCE;

for (const width of [1024, 375]) {
test(`automatic introduction appears once without an invitation, focus theft or scrolling at ${width}px`, async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await p.setViewportSize({ width, height: 850 });
    await realisticFixture(p);
    await p.locator("#quickvint-more-btn").focus();
    const scroll = await p.evaluate(() => scrollY);
    const tour = p.locator("#quickvint-listing-tour");
    await expect(tour).toBeVisible();
    await expect(p.locator(".al-tour-invitation")).toHaveCount(0);
    await expect(p.locator("#quickvint-more-btn")).toBeFocused();
    expect(await p.evaluate(() => scrollY)).toBe(scroll);
    await shot(p, `${width === 375 ? "mobile" : "desktop"}-automatic-tour`);
    await expect.poll(() => f.worker.evaluate(async () =>
      (await chrome.storage.local.get("listingTourV1:test-user"))["listingTourV1:test-user"],
    )).toBe(true);
    await tour.getByRole("button", { name: "Skip", exact: true }).click();
    await p.reload();
    await expect(p.locator("#quickvint-gen-btn")).toBeVisible();
    await p.waitForTimeout(1200);
    await expect(tour).toHaveCount(0);
    await expect(p.locator(".al-tour-invitation")).toHaveCount(0);
    await replay(p);
    await expect(tour).toBeVisible();
    expect(f.requests).toHaveLength(0);
  } finally {
    await f.close();
  }
});
}

test("starting to type before introduction readiness suppresses late automatic guidance", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await p.locator('[data-testid="title--input"]').fill("My item");
    await p.waitForTimeout(1500);
    await expect(p.locator("#quickvint-listing-tour")).toHaveCount(0);
    await expect(p.locator(".al-tour-invitation")).toHaveCount(0);
    await expect(p.locator('[data-testid="title--input"]')).toHaveValue("My item");
    await replay(p);
    await expect(p.locator("#quickvint-listing-tour")).toBeVisible();
    expect(f.requests).toHaveLength(0);
  } finally {
    await f.close();
  }
});

test("Help replay works immediately before the first tour polling tick", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await replay(p);
    await expect(p.locator("#quickvint-listing-tour")).toBeVisible();
    expect(f.requests).toHaveLength(0);
  } finally {
    await f.close();
  }
});

test("a conflicting dialog defers the introduction without consuming it", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await p.evaluate(() => {
      const dialog = document.createElement("dialog");
      dialog.id = "fixture-dialog";
      dialog.textContent = "Existing dialog";
      document.body.append(dialog);
      dialog.showModal();
    });
    await p.waitForTimeout(1200);
    await expect(p.locator("#quickvint-listing-tour")).toHaveCount(0);
    expect(await f.worker.evaluate(async () =>
      (await chrome.storage.local.get("listingTourV1:test-user"))["listingTourV1:test-user"],
    )).toBeUndefined();
    await p.evaluate(() => document.getElementById("fixture-dialog").remove());
    await expect(p.locator("#quickvint-listing-tour")).toBeVisible();
    expect(f.requests).toHaveLength(0);
  } finally {
    await f.close();
  }
});

test("an untouched edit page never starts guidance but still supports Help replay", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await p.evaluate(() => history.replaceState({}, "", "/items/123/edit"));
    await p.waitForTimeout(1200);
    await expect(p.locator("#quickvint-listing-tour")).toHaveCount(0);
    await expect(p.locator(".al-tour-invitation")).toHaveCount(0);
    expect(await f.worker.evaluate(async () =>
      (await chrome.storage.local.get("listingTourV1:test-user"))["listingTourV1:test-user"],
    )).toBeUndefined();
    await replay(p);
    await expect(p.locator("#quickvint-listing-tour")).toBeVisible();
    expect(f.requests).toHaveLength(0);
  } finally {
    await f.close();
  }
});

test("pending optional model data neither blocks the tour nor becomes a tour target", async () => {
  const f = await openBatchJourney();
  let release;
  const ready = new Promise(resolve => { release = resolve; });
  try {
    const p = f.controller;
    await f.context.route("https://autolister.app/api/user/model", async route => {
      await ready;
      await route.fulfill({ json: { enabled: false, model: null, invitationState: "seen" } });
    });
    await f.worker.evaluate(() => chrome.storage.local.remove("listingTourV1:test-user"));
    await p.reload();
    const tour = p.locator("#quickvint-listing-tour");
    await expect(tour.locator("strong")).toHaveText("Add photos");
    await replay(p);
    await expect(tour).toContainText("1 / 2");
    await tour.getByRole("button", { name: "Next", exact: true }).click();
    await expect(tour).toContainText("2 / 2");
    await expect(tour.getByRole("button", { name: "Done", exact: true })).toBeVisible();
    await expect(p.locator("#quickvint-model-control.al-tour-target")).toHaveCount(0);
    expect(f.requests).toHaveLength(0);
  } finally {
    release();
    await f.close();
  }
});

test("lifecycle: signing in from an untouched listing still starts its introduction", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    const session = await f.worker.evaluate(async () =>
      (await chrome.storage.local.get("supabaseSession")).supabaseSession);
    await f.worker.evaluate(() => chrome.storage.local.set({ supabaseSession: null }));
    await expect(p.locator("#quickvint-signin-btn")).not.toHaveAttribute("hidden","");
    await p.locator("#quickvint-more-btn").click();
    await p.locator("#quickvint-signin-btn").click();
    await f.worker.evaluate(session => chrome.storage.local.set({ supabaseSession: session }), session);
    await expect(p.locator("#quickvint-listing-tour")).toBeVisible();
    expect(f.requests).toHaveLength(0);
  } finally { await f.close(); }
});

test("lifecycle: Escape after a passive introduction preserves focus outside the tour", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await p.locator("#quickvint-more-btn").focus();
    await expect(p.locator("#quickvint-listing-tour")).toBeVisible();
    await p.locator('[data-testid="title--input"]').focus();
    await p.keyboard.press("Escape");
    await expect(p.locator("#quickvint-listing-tour")).toHaveCount(0);
    await expect(p.locator('[data-testid="title--input"]')).toBeFocused();
  } finally { await f.close(); }
});

test("lifecycle: an active automatic tour closes when navigation changes to another listing route", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await expect(p.locator("#quickvint-listing-tour")).toBeVisible();
    await p.evaluate(() => history.pushState({}, "", "/items/123/edit"));
    await expect(p.locator("#quickvint-listing-tour")).toHaveCount(0);
    await replay(p);
    await expect(p.locator("#quickvint-listing-tour")).toBeVisible();
  } finally { await f.close(); }
});

test("lifecycle: concurrent automatic introduction claims grant only one account-matched sender", async () => {
  const f = await openBatchJourney();
  try {
    await f.controller.locator('[data-testid="title--input"]').fill("My item");
    const message = { type: "CLAIM_LISTING_TOUR", expectedUserId: "test-user" };
    const replies = await Promise.all([
      sendFromExtensionContent(f.context, f.controller, message),
      sendFromExtensionContent(f.context, f.controller, message),
    ]);
    expect(replies.filter(reply => reply.claimed)).toHaveLength(1);
    const wrong = await sendFromExtensionContent(f.context, f.controller, {
      ...message, expectedUserId: "another-user",
    });
    expect(wrong.claimed).toBe(false);
    await f.worker.evaluate(() => chrome.storage.local.set({ "listingTourV1:test-user": true }));
    const seen = await sendFromExtensionContent(f.context, f.controller, message);
    expect(seen.claimed).toBe(false);
    expect(f.requests).toHaveLength(0);
  } finally { await f.close(); }
});

for (const width of [1024, 375]) {
  test(`Writing style and Help follow sign-in state at ${width}px`, async () => {
    const f = await openBatchJourney();
    try {
      const p = f.controller;
      await p.setViewportSize({ width, height: 850 });
      const session = await f.worker.evaluate(async () =>
        (await chrome.storage.local.get("supabaseSession")).supabaseSession,
      );
      for (const id of ["style", "more"])
        await expect(p.locator(`#quickvint-${id}-btn`)).toBeVisible();
      await f.worker.evaluate(() =>
        chrome.storage.local.set({ supabaseSession: null }),
      );
      await expect(p.locator("#quickvint-signin-btn")).not.toHaveAttribute("hidden","");
      await realisticFixture(p);
      const gen = p.locator("#quickvint-gen-btn");
      await expect(gen).toContainText("Free draft");
      await expect(p.locator("#quickvint-model-control")).toBeVisible();
      for (const id of ["style", "more"])
        await expect(p.locator(`#quickvint-${id}-btn`)).toBeVisible();
      await shot(p, `signed-out-${width}`);
      await p.reload();
      await expect(gen).toContainText("Free draft");
      await p.locator("#quickvint-more-btn").click();
      await expect(p.locator("#quickvint-signin-btn")).toBeVisible();
      await p.keyboard.press("Escape");
      await f.worker.evaluate((session) =>
        chrome.storage.local.set({ supabaseSession: session }), session,
      );
      for (const id of ["style", "more"])
        await expect(p.locator(`#quickvint-${id}-btn`)).toBeVisible();
      expect(f.requests).toHaveLength(0);
    } finally {
      await f.close();
    }
  });
}

test("localized toolbar layout stays within its form at desktop and phone widths", async () => {
  const f = await openBatchJourney();
  const layouts = [];
  try {
    const p = f.controller;
    await expect(p.locator("#quickvint-model-control")).toBeVisible();
    await p.addStyleTag({
      content:
        "body{padding:12px}main{max-width:560px;padding:0}button{box-sizing:border-box}",
    });
    for (const width of [1024, 375]) {
      await p.setViewportSize({ width, height: 900 });
      for (const locale of [
        "en",
        "nl",
        "fr",
        "de",
        "es",
        "it",
        "pl",
        "pt",
        "cz",
        "da",
        "el",
        "hr",
        "fi",
        "hu",
        "lt",
        "ro",
        "sk",
        "sv",
      ]) {
        await f.worker.evaluate(
          (locale) =>
            chrome.storage.local.set({
              selectedDescriptionLanguage: locale,
              quickvintLanguagePreferenceTouched: true,
            }),
          locale,
        );
        await expect(p.locator(".al-listing-tools")).toHaveAttribute(
          "lang",
          locale === "cz" ? "cs" : locale,
        );
        const layout = await p
          .locator(".quickvint-primary-tools")
          .evaluate((e) => {
            const r = e.getBoundingClientRect(),
              children = [...e.children]
                .filter((e) => e.getClientRects().length)
                .map((e) => {
                  const b = e.getBoundingClientRect();
                  return {
                    id: e.id,
                    left: b.left,
                    right: b.right,
                    top: b.top,
                    bottom: b.bottom,
                    scroll: e.scrollWidth,
                    client: e.clientWidth,
                  };
                });
            return { left: r.left, right: r.right, children };
          });
        layouts.push({ width, locale, ...layout });
        for (const c of layout.children) {
          expect(c.left, locale).toBeGreaterThanOrEqual(layout.left - 1);
          expect(c.right, locale).toBeLessThanOrEqual(layout.right + 1);
        }
      }
    }
  } finally {
    fs.writeFileSync(
      "/tmp/listing-tools-layouts.json",
      JSON.stringify(layouts, null, 2),
    );
    await f.close();
  }
});

test("Help shows its actions and all new controls follow the existing UI language without reload", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await expect(p.locator("#quickvint-model-control")).toBeVisible();
    await expect(p.locator("#quickvint-more-btn")).toHaveText("Help");
    await p.locator("#quickvint-more-btn").click();
    const panel = p
      .locator("dialog.al-tools-panel")
      .filter({ has: p.locator("#quickvint-tour-replay") });
    await expect(panel).toBeVisible();
    const feedbackIcon = await panel
      .locator("#quickvint-report-btn svg")
      .boundingBox();
    expect(feedbackIcon.width).toBe(16);
    expect(feedbackIcon.height).toBe(16);
    for (const name of ["Quick tour", "Show tips", "Send feedback", "Hide controls"])
      await expect(
        panel.getByRole("button", { name, exact: true }),
      ).toBeVisible();
    await f.worker.evaluate(() =>
      chrome.storage.local.set({
        selectedTitleLanguage: "nl",
        selectedDescriptionLanguage: "fr",
        quickvintLanguagePreferenceTouched: true,
      }),
    );
    await expect(panel).toHaveAttribute("aria-label", "Aide");
    await expect(p.locator("#quickvint-more-btn")).toHaveText("Aide");
    await expect(p.locator("#quickvint-gen-btn .label")).toHaveText("Générer");
    await expect(
      panel.getByRole("button", { name: "Visite rapide", exact: true }),
    ).toBeVisible();
    await expect(p.locator("#quickvint-model-btn")).toHaveAttribute(
      "aria-label",
      "Votre mannequin",
    );
    await p.keyboard.press("Escape");
    await p.locator("#quickvint-style-btn").click();
    await expect(
      p.locator("#quickvint-description-length-toggle"),
    ).toHaveAttribute("aria-label", "Longueur de la description");
    await expect(
      p.locator("#quickvint-description-footer-edit-btn"),
    ).toHaveAttribute("aria-label", "Modifier la note du vendeur");
    await expect(p.locator('[data-format="bullets"]')).toHaveAttribute(
      "aria-label",
      "Liste à puces",
    );
    await f.worker.evaluate(() =>
      chrome.storage.local.set({ selectedDescriptionLanguage: "de" }),
    );
    await expect(p.locator("#quickvint-style-btn")).toHaveText("Schreibstil");
    await expect(p.locator("#quickvint-gen-btn .label")).toHaveText(
      "Generieren",
    );
    await expect(
      p.locator("#quickvint-description-length-toggle"),
    ).toHaveAttribute("aria-label", "Beschreibungslänge");
    await expect(p.locator("#quickvint-emoji-toggle")).toHaveAttribute(
      "title",
      "Emojis",
    );
    await p.keyboard.press("Escape");
    await replay(p);
    await p
      .locator("#quickvint-listing-tour")
      .getByRole("button", { name: "Weiter", exact: true })
      .focus();
    await f.worker.evaluate(() =>
      chrome.storage.local.set({ selectedDescriptionLanguage: "nl" }),
    );
    await expect(p.locator("#quickvint-listing-tour")).toHaveAttribute(
      "lang",
      "nl",
    );
    await expect(
      p
        .locator("#quickvint-listing-tour")
        .getByRole("button", { name: "Volgende", exact: true }),
    ).toBeFocused();
    await p
      .locator("#quickvint-listing-tour")
      .getByRole("button", { name: "Volgende", exact: true })
      .click();
    await expect(p.locator("#al-tour-copy")).toHaveText(
      "Maak gratis je AI-model. De foto van de voorkant is inbegrepen. Een foto van de achterkant kost 1 extra credit.",
    );
    await p
      .locator("#quickvint-listing-tour")
      .getByRole("button", { name: "Volgende", exact: true })
      .click();
    expect(f.requests).toHaveLength(0);
  } finally {
    await f.close();
  }
});

test("model preview and toggle retain their real handlers and the thumb stays inside its track", async () => {
  const f = await openBatchJourney();
  let enabled = false;
  try {
    await f.context.route("https://autolister.app/api/user/model", (route) => {
      if (route.request().method() === "PATCH")
        enabled = route.request().postDataJSON().enabled;
      return route.fulfill({
        json: {
          enabled,
          listingPhotosAvailable: true,
          invitationState: "seen",
          model: {
            state: "ready",
            imageUrl: "https://storage.test/photo-0.png",
          },
        },
      });
    });
    const p = f.controller;
    await p.reload();
    await expect(p.locator("#quickvint-model-toggle")).toBeVisible();
    await p.locator("#quickvint-model-toggle").click();
    await expect(p.locator("#quickvint-model-toggle")).toHaveAttribute(
      "aria-checked",
      "true",
    );
    const fits = await p.locator("#quickvint-model-toggle").evaluate((e) => {
      const t = e
          .querySelector(".quickvint-toggle-switch")
          .getBoundingClientRect(),
        k = e.querySelector(".quickvint-toggle-knob").getBoundingClientRect();
      return (
        k.left >= t.left &&
        k.right <= t.right &&
        k.top >= t.top &&
        k.bottom <= t.bottom
      );
    });
    expect(fits).toBe(true);
    expect(enabled).toBe(true);
    await p.locator("#quickvint-model-btn").click();
    await expect(p.locator("dialog.um-modal")).toBeVisible();
    await p.keyboard.press("Escape");
    await expect(p.locator("dialog.um-modal")).toHaveCount(0);
    expect(f.requests).toHaveLength(0);
  } finally {
    await f.close();
  }
});

test("hidden drop overlays never anchor photo tools or become their parent", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await p.setViewportSize({ width: 1024, height: 850 });
    await realisticFixture(p);
    await p.evaluate(() => {
      const grid = document.querySelector('[data-testid="media-upload-grid"]');
      const drop = document.createElement("div");
      drop.dataset.testid = "dropzone";
      grid.before(drop);
      drop.append(grid);
      const overlay = document.createElement("div");
      overlay.dataset.testid = "dropzone-overlay";
      overlay.style.cssText =
        "position:absolute;visibility:hidden;top:0;left:0";
      overlay.innerHTML = "<h2><span>Drop files here</span></h2>";
      drop.prepend(overlay);
      dispatchEvent(new Event("resize"));
    });
    await expect(p.locator("#quickvint-phone-btn")).toBeVisible();
    await expect
      .poll(() =>
        p.locator("#quickvint-phone-btn").evaluate((e) => {
          const heading = document
              .querySelector(".fixture-photos")
              .getBoundingClientRect(),
            b = e.getBoundingClientRect();
          return Math.abs(
            (b.top + b.bottom) / 2 - (heading.top + heading.bottom) / 2,
          );
        }),
      )
      .toBeLessThan(2);
    expect(
      await p
        .locator("#quickvint-phone-btn")
        .evaluate((e) => Boolean(e.closest('[data-testid="dropzone"]'))),
    ).toBe(false);
    await p.waitForTimeout(1200);
    await expect(p.locator("#quickvint-phone-btn")).toBeVisible();
    await p.locator("#quickvint-phone-btn").click();
    await expect(p.locator("#quickvint-phone-modal")).toBeVisible();
  } finally {
    await f.close();
  }
});

async function finishAutomaticTour(page) {
  await expect(page.locator("#quickvint-listing-tour")).toBeVisible();
  await page
    .locator("#quickvint-listing-tour")
    .getByRole("button", { name: "Skip", exact: true })
    .click();
}
async function replay(page) {
  await page.locator("#quickvint-more-btn").click();
  await page.locator("#quickvint-tour-replay").click();
}
async function realisticFixture(page) {
  await page.addStyleTag({
    content: `
    body{background:white;padding:24px 12px;margin:0;color:#172126;font:14px Arial,sans-serif}
    main{max-width:560px;padding:0;margin:0 auto}
    label{margin-bottom:16px}
    input,textarea{border:1px solid #bac2c5;border-radius:4px;padding:12px;background:white;font:16px Arial;min-height:44px}
    textarea{height:126px;min-height:126px}
    [data-testid="media-upload-grid"]{border:1px solid #e2e5e7;border-radius:4px;height:220px;margin-bottom:44px;position:relative;padding:22px}
    [data-testid="media-upload-grid"]:before{content:"Upload photos";color:#007f87;border:1px solid #007f87;padding:12px 20px;border-radius:4px;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}
    [data-testid="add-photos-input"]{opacity:0;position:absolute;inset:0;width:100%;height:100%;cursor:pointer}
    .photo-box{display:none}
    .fixture-photos{font-size:16px;font-weight:600;margin:0 0 22px;min-height:40px;display:flex;align-items:center}
    .fixture-title{font-size:18px;font-weight:600;margin:0 0 28px}
    @media(max-width:600px){body{padding:18px 12px} [data-testid="media-upload-grid"]{height:180px;margin-bottom:36px}}
  `,
  });
  await page.evaluate(() => {
    const main = document.querySelector("main"),
      grid = document.querySelector('[data-testid="media-upload-grid"]'),
      bar = document.querySelector("#quickvint-photo-tools");
    const section = document.createElement("section"),
      heading = document.createElement("h2");
    heading.className = "fixture-photos";
    heading.textContent = "Photos";
    section.append(heading, bar, grid);
    main.prepend(section);
    const title = document.createElement("h2");
    title.className = "fixture-title";
    title.textContent = "About your item";
    section.after(title);
    document.querySelector('[data-testid="title--input"]').placeholder =
      "Tell buyers what you’re selling";
    document.querySelector('[data-testid="description--input"]').placeholder =
      "Tell buyers about your item";
    dispatchEvent(new Event("resize"));
  });
}
async function shot(page, name) {
  if (!evidence) return;
  fs.mkdirSync(evidence, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.screenshot({
    path: path.join(evidence, name + ".png"),
    fullPage: false,
    animations: "disabled",
  });
}
test("photo arrows follow both upload actions through scroll, resize, touch and keyboard replay", async () => {
  const f = await openBatchJourney({ session: {}, hasTouch: true });
  try {
    const p = f.controller;
    await realisticFixture(p);
    await p.addStyleTag({ content: "body {padding-top:120px; min-height:1600px}" });
    const tour = p.locator("#quickvint-listing-tour");
    const next = tour.getByRole("button", {name:"Next"});
    await expect(tour).toBeVisible();
    for (const width of [1440,1024,768,601,390,375,320]) {
      await p.setViewportSize({width,height:720});
      await p.evaluate(y => scrollTo(0,y), width % 2 ? 80 : 40);
      await expect.poll(() => p.evaluate(() => {
        const box = s => document.querySelector(s).getBoundingClientRect();
        const a = box("#quickvint-photo-tools"), t = box("#quickvint-listing-tour");
        const grid = box('[data-testid="media-upload-grid"]');
        const x = grid.left + grid.width/2, y = grid.top + grid.height/2;
        const paths = [...document.querySelectorAll(".al-hint-arrows path")];
        const tips = paths.map(el=>el.getPointAtLength(el.getTotalLength()-9));
        return paths.length===2 && !document.querySelector(".al-tour-spotlight") &&
          tips.some(pt=>(pt.x>=a.left && pt.x<=a.right && Math.abs(pt.y-a.bottom)<10) ||
            (pt.y>=a.top && pt.y<=a.bottom && Math.abs(pt.x-a.left)<10)) &&
          t.left>=7 && t.right<=innerWidth-7 && t.bottom<=innerHeight &&
          (t.right<x-66 || t.left>x+66 || t.bottom<y-21 || t.top>y+21);
      })).toBe(true);
    }
    await tour.getByRole("button",{name:"Skip"}).tap();
    await p.locator("#quickvint-more-btn").click();
    await p.getByRole("button", {name:"Show tips",exact:true}).click();
    await expect(tour.locator("#al-tour-copy")).toHaveText("Upload from this device, send from your phone or list in batches.");
    await expect(tour.locator("#al-tour-copy")).toBeVisible();
    await expect(tour.locator(".al-hint-mark")).toBeVisible();
    await expect(tour.locator(".al-hint-mark")).toHaveAttribute("alt", "");
    await tour.getByRole("button",{name:"Skip"}).tap();
    await replay(p);
    await expect(p.locator(".al-tour-target #quickvint-phone-btn")).toBeVisible();
    await expect(p.locator(".al-tour-target #quickvint-batch-btn")).toBeVisible();
    await next.tap();
    await expect(tour).toContainText("2 / 3");
    await next.tap();
    await expect(tour).toContainText("3 / 3");
    await tour.getByRole("button",{name:"Done"}).tap();
    await expect(p.locator(".al-tour-spotlight")).toHaveCount(0);
    await p.locator("#quickvint-more-btn").press("Enter");
    await p.locator("#quickvint-tour-replay").press("Enter");
    await expect(next).toBeFocused();
    await p.keyboard.press("Enter");
    await expect(tour).toContainText("2 / 3");
    await p.keyboard.press("Escape");
    await expect(p.locator(".al-tour-spotlight")).toHaveCount(0);
    expect(f.requests).toHaveLength(0);
  } finally { await f.close(); }
});

for (const [action, target] of [
  ["model", "dialog.um-modal[open]"],
]) test("guest sign-in resumes " + action + " on the same listing", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    const session = await f.worker.evaluate(async () => (await chrome.storage.local.get("supabaseSession")).supabaseSession);
    await f.worker.evaluate(() => chrome.storage.local.remove("supabaseSession"));
    await expect(p.locator("#quickvint-gen-btn")).toContainText("Free draft");
    await f.context.route("https://autolister.app/api/user/model", route =>
      route.fulfill({ json: {enabled:false,model:null,invitationState:"seen"} }));
    const title = p.locator('[data-testid="title--input"]');
    await title.fill("Keep this title");
    await p.locator("#quickvint-model-btn").click();
    await expect(p.locator(target)).toHaveCount(0);
    await f.worker.evaluate(session => chrome.storage.local.set({supabaseSession:session}), session);
    await expect(p.locator(target)).toBeVisible();
    await expect(title).toHaveValue("Keep this title");
    await expect(p.locator("#quickvint-gen-btn")).not.toContainText("Free draft");
    expect(f.requests).toHaveLength(0);
  } finally { await f.close(); }
});

for (const fromToolbar of [false,true]) test("guest QR sends the first phone photos to one free draft without login via " + (fromToolbar ? "toolbar" : "modal"), async () => {
  const f = await openBatchJourney({session:{},photos:1});
  try {
    const p=f.controller;
    await p.setViewportSize({width:1366,height:768});
    await realisticFixture(p);
    let session, payload, ready=false, complete=false;
    let phoneBytes;
    await f.context.route("https://flagcdn.com/w40/gb.png", route => process.env.AUTOLISTER_API_PATH
      ? route.fulfill({path:path.join(process.env.AUTOLISTER_API_PATH,"public/app/flags/gb.svg"),contentType:"image/svg+xml"})
      : route.abort());
    await f.context.route("https://autolister.app/api/phone-upload**", async route => {
      const req=route.request(), query=new URL(req.url()).searchParams;
      if (query.get("action")==="guest-open") {
        expect(query.get("mode")).toBe("single");
        expect(req.headers().authorization).toBeUndefined();
        session=query.get("sessionId");
        return route.fulfill({status:201,json:{success:true,v:2,status:"open",sessionId:session}});
      }
      expect(query.get("sessionId")).toBe(session);
      if (query.get("action")==="complete") {
        expect(req.postDataJSON()).toEqual({expectedCount:1,orders:[0]});
        complete=true;
        return route.fulfill({json:{v:2,success:true,complete:true,status:"complete"}});
      }
      if (query.get("action")==="cleanup") {
        expect(complete).toBe(true);
        return route.fallback();
      }
      if (!ready) return route.fulfill({json:{v:2,status:"open",count:0,files:[]}});
      return route.fulfill({json:{v:2,status:"uploading",complete:false,files:f.files,expectedCount:1,count:1}});
    });
    await f.context.route("https://autolister.app/api/first-draft", route => {
      payload=route.request().postDataJSON();
      return route.fulfill({json:{title:"Phone draft",description:"From my phone",receipt:"123e4567-e89b-42d3-a456-426614174038"}});
    });
    await p.locator("#quickvint-phone-btn").click();
    const modal=p.locator("#quickvint-phone-modal");
    await expect(modal.locator("#qr-code")).toBeVisible();
    const qrUrl=await modal.locator("#qr-code").getAttribute("data-upload-url");
    expect(qrUrl).toBe("https://autolister.app/phone-upload?s="+session+"&v=2");
    await expect(modal.locator(".generate-btn")).toContainText("Free draft");
    await expect(modal.locator(".generate-btn")).toBeDisabled();
    if (!fromToolbar) await shot(p,"guest-qr");
    await p.setViewportSize({width:375,height:812});
    if (!fromToolbar) await shot(p,"guest-qr-narrow");
    // Load the exact QR destination, including the phone page's uploader.
    // Only storage and HTTP responses are fixtures.
    if (process.env.AUTOLISTER_API_PATH) {
      const phone=await f.context.newPage();
      const api=process.env.AUTOLISTER_API_PATH;
      await phone.setViewportSize({width:390,height:844});
      await phone.route("**/*",async route=>{
        const request=route.request(), url=new URL(request.url());
        if(url.pathname==="/phone-upload") return route.fulfill({path:path.join(api,"src/pages/phone-upload.html")});
        if(url.pathname==="/phone-upload-runtime.js") return route.fulfill({path:path.join(api,"public/phone-upload-runtime.js")});
        if(url.pathname==="/phone-upload-recovery.js") return route.fulfill({path:path.resolve(__dirname,"../../lib/phone-upload-recovery.js")});
        if(url.pathname!=="/api/phone-upload") return route.fulfill({body:"",contentType:"application/javascript"});
        expect(url.searchParams.get("sessionId")).toBe(session);
        const action=url.searchParams.get("action");
        if(action==="status") return route.fulfill({json:{status:"open",maxPhotos:20,expiresAt:new Date(Date.now()+900000).toISOString()}});
        if(action==="prepare") return route.fulfill({json:{success:true}});
        const form=await new Response(request.postDataBuffer(),{headers:request.headers()}).formData();
        phoneBytes=Buffer.from(await form.get("file").arrayBuffer());
        return route.fulfill({json:{success:true,files:[{size:phoneBytes.length}]}});
      });
      await phone.goto(qrUrl);
      if (!fromToolbar) {
        await expect(phone.locator(".session-expiry-hint")).toContainText("Expires at");
        await shot(phone,"phone-picker");
      }
      await phone.locator("#fileInput").setInputFiles(process.env.FIRST_DRAFT_QA_PHOTO || path.resolve(__dirname,"../../images/user-model-female.webp"));
      await expect.poll(()=>phoneBytes?.length || 0).toBeGreaterThan(0);
      await f.context.route("https://storage.test/photo-0.png", route=>route.fulfill({body:phoneBytes,contentType:"image/jpeg"}));
      await p.bringToFront();
    }
    ready=true;
    await expect(modal.locator(".status")).toContainText("ready to generate");
    await expect(modal.locator(".generate-btn")).toBeEnabled();
    if (!fromToolbar) {
      await shot(p,"guest-qr-ready-narrow");
      await p.setViewportSize({width:1366,height:768});
      await shot(p,"guest-qr-ready");
    }
    if (fromToolbar) {
      await modal.locator(".close-btn").click();
      await expect.poll(()=>f.cleanup).toContain("completed");
      await expect(p.locator("#quickvint-gen-btn")).toHaveClass(/al-cued/);
      await p.locator("#quickvint-gen-btn").click();
    } else await modal.locator(".generate-btn").click();
    await expect(p.getByTestId("title--input")).toHaveValue("Phone draft");
    await expect(p.locator("#quickvint-gen-btn")).not.toContainText("Free draft");
    await expect(p.locator("img[alt='Uploaded photo 1']")).toHaveCount(1);
    expect(payload.photos).toHaveLength(1);
    expect(complete).toBe(true);
    expect(f.requests).toHaveLength(0);
    expect(f.events.some(e=>e.event.startsWith("signin_"))).toBe(false);
    await expect.poll(()=>f.cleanup).toContain("completed");
  } finally {await f.close();}
});

for (const mode of ["phone","batch","gen"]) test("spent guest sees plans before sign-in for "+mode, async () => {
  const f = await openBatchJourney({session:{}});
  try {
    const p=f.controller;
    await f.worker.evaluate(()=>chrome.storage.local.set({firstDraftReceipt:{settled:true}}));
    await expect(p.locator("#quickvint-gen-btn")).not.toContainText("Free draft");
    await p.getByTestId("title--input").fill("My listing");
    await p.locator("#quickvint-"+mode+"-btn").click();
    const plans = p.locator("#quickvint-toast.paywall");
    await expect(plans.locator(".al-interval[value=once]")).toHaveAttribute("aria-pressed","true");
    await expect(plans.locator(".seller-submit")).toHaveAccessibleName(/10 credits/);
    await expect(p.locator(".al-existing-account")).toBeVisible();
    const initialHeight = await plans.evaluate(el => el.offsetHeight);
    for (const interval of ["monthly", "annual"]) {
      await plans.locator(".al-interval[value="+interval+"]").click();
      await expect(plans).toContainText("Starter");
      await expect(plans.locator(".seller-submit")).toBeEnabled();
      await expect(plans.frameLocator(".al-checkout-field").getByRole("textbox")).toBeVisible();
      expect(await plans.evaluate(el => el.offsetHeight)).toBe(initialHeight);
    }
    await plans.locator(".al-interval[value=once]").click();
    await expect(plans.locator("iframe")).not.toBeVisible();
    await expect(plans.locator(".seller-submit")).toHaveAccessibleName(/10 credits/);
    await expect(p.locator("#quickvint-batch-modal,#quickvint-phone-modal")).toHaveCount(0);
    await expect(p.getByTestId("title--input")).toHaveValue("My listing");
    expect(f.events.some(e=>e.event.startsWith("signin_"))).toBe(false);
    expect(f.requests).toHaveLength(0);
  } finally {await f.close();}
});

test("guest selects an annual plan and goes to Stripe with email only on a trusted click", async () => {
  const f = await openBatchJourney({session:{}});
  try {
    const p=f.controller;
    await p.setViewportSize({width:1366,height:768});
    await realisticFixture(p);
    const checkouts=[];
    const sessionId="cs_live_subscription";
    let cancelled;
    await f.context.route("https://autolister.app/api/stripe/guest-checkout", route=>{
      const body=route.request().postDataJSON();
      if(body.action==="status") return route.fulfill({json:{paid:false,expired:false}});
      if(body.action==="cancel") {
        cancelled=body;
        return route.fulfill({json:{expired:true}});
      }
      checkouts.push(body);
      return route.fulfill({json:{url:"https://checkout.stripe.com/c/pay/"+sessionId,sessionId}});
    });
    await f.context.route("https://checkout.stripe.com/**",route=>route.fulfill({body:"Test checkout"}));
    await f.worker.evaluate(()=>chrome.storage.local.set({firstDraftReceipt:{settled:true}}));
    await expect(p.locator("#quickvint-gen-btn")).not.toContainText("Free draft");
    await p.getByTestId("title--input").fill("My listing");
    await p.locator("#quickvint-gen-btn").click();
    const plans=p.locator("#quickvint-toast.paywall");
    const annual=plans.locator(".al-interval[value=annual]");
    await annual.click();
    await plans.locator(".al-row[value=pro]").click();
    const field=plans.frameLocator(".al-checkout-field").getByRole("textbox");
    await expect(field).toBeVisible();
    await expect(annual).toHaveAttribute("aria-pressed","true");
    await expect(plans.locator(".al-row[value=pro]")).toHaveAttribute("aria-pressed","true");
    await expect(p.getByTestId("title--input")).toHaveValue("My listing");
    const pay=plans.locator(".seller-submit");
    await pay.evaluate(button=>button.click());
    await shot(p,"direct-extension");
    await pay.click();
    await expect(plans.getByRole("alert")).toContainText("valid email");
    await field.fill("buyer@example.com");
    await expect(plans.getByRole("alert")).toHaveCount(0);
    expect(await plans.innerHTML()).not.toContain("buyer@example.com");
    expect(checkouts).toHaveLength(0);
    const [popup]=await Promise.all([p.waitForEvent("popup"),pay.click()]);
    await expect(popup).toHaveURL("https://checkout.stripe.com/c/pay/"+sessionId);
    expect(checkouts).toHaveLength(1);
    expect(checkouts[0]).toMatchObject({action:"start",direct:true,checkoutType:"subscription",tier:"pro",interval:"annual"});
    expect(checkouts[0].email).toBe("buyer@example.com");
    const site=process.env.AUTOLISTER_API_PATH;
    if (site) {
      const cancel=fs.readFileSync(path.join(site,"src/pages/cancel.html"),"utf8")
        .replace("mommklhpammnlojjobejddmidmdcalcl",new URL(f.worker.url()).hostname);
      await popup.route("https://autolister.app/**",route=>{
        const url=new URL(route.request().url());
        if (url.pathname==="/cancel") return route.fulfill({contentType:"text/html",body:cancel});
        if (url.pathname==="/api/stripe/verify-session") return route.fulfill({json:{valid:false}});
        return route.abort();
      });
      const closed=popup.waitForEvent("close",{timeout:10000});
      await popup.goto("https://autolister.app/cancel?session_id="+sessionId,{waitUntil:"commit"});
      await closed;
      expect(cancelled).toEqual({action:"cancel",sessionId,deviceKey:checkouts[0].deviceKey});
      await expect(plans).not.toBeVisible();
      await expect(p.getByTestId("title--input")).toHaveValue("My listing");
      expect(f.requests).toHaveLength(0);
    }
    expect(f.events.some(e=>e.event.startsWith("signin_"))).toBe(false);
  } finally {await f.close();}
});

test("duplicate payment is blocked before Stripe with a recovery action", async () => {
  const f=await openBatchJourney({session:{}});
  try {
    const p=f.controller;
    await p.setViewportSize({width:1366,height:768});
    await realisticFixture(p);
    let starts=0;
    await f.context.route("https://autolister.app/api/stripe/guest-checkout", route=>{
      const body=route.request().postDataJSON();
      if(body.action==="start") starts++;
      return route.fulfill({status:409,json:{code:"purchase_exists"}});
    });
    await f.worker.evaluate(()=>chrome.storage.local.set({firstDraftReceipt:{settled:true}}));
    await expect(p.locator("#quickvint-gen-btn")).not.toContainText("Free draft");
    const trigger=p.locator("#quickvint-batch-btn");
    await trigger.press("Enter");
    const plans=p.locator("#quickvint-toast.paywall");
    await expect(plans.locator(".seller-submit")).toBeVisible();
    await p.keyboard.press("Escape");
    await expect(plans).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await trigger.click();
    const pay=plans.locator(".seller-submit");
    await pay.press("Enter");
    await expect(plans.getByRole("alert")).toContainText("restore a purchase");
    await expect(plans.locator(".al-existing-account")).toBeVisible();
    expect(starts).toBe(1);
    await p.keyboard.press("Escape");
    await expect(plans).not.toBeVisible();
    expect(f.requests).toHaveLength(0);
  } finally {await f.close();}
});

test("guest can retry temporary limits and only a spent allowance shows plans", async () => {
  const f = await openBatchJourney({session:{}});
  try {
    const p = f.controller;
    let attempts = 0;
    await f.context.route("https://autolister.app/api/first-draft", route =>
      route.fulfill({status:429,json:++attempts === 1 ? {signIn:true} : {signIn:true,used:true}}));
    await p.locator('[data-testid="add-photos-input"]').setInputFiles(path.resolve(__dirname,"../../images/user-model-female.webp"));
    await expect(p.locator('img[alt="Uploaded photo 1"]')).toHaveAttribute("src",/^https:/);
    const generate = p.locator("#quickvint-gen-btn");
    await generate.click();
    await expect(p.locator(".al-guest-result")).toContainText("Try again");
    await expect(generate).toContainText("Free draft");
    await generate.click();
    await expect(p.locator("#quickvint-toast.paywall .seller-submit")).toHaveAccessibleName(/10 credits/);
    await p.keyboard.press("Escape");
    await expect(generate).not.toContainText("Free draft");
    await generate.click();
    await expect.poll(() => f.events.some(e => e.event === "generate_blocked")).toBe(true);
    expect(attempts).toBe(2);
  } finally { await f.close(); }
});

test("native guest creates one free draft in the same Vinted tab and keeps it through sign-in", async () => {
  const f = await openBatchJourney({session:{}, readySelector:"#quickvint-gen-btn",hostPhotoDelay:10000});
  try {
    const p=f.controller;
    const calls=[];
    const receipt="123e4567-e89b-42d3-a456-426614174001";
    const trackingId="123e4567-e89b-42d3-a456-426614174002";
    await f.context.route("https://autolister.app/api/first-draft",async route=>{
      const data=route.request().postDataJSON();
      calls.push(data);
      if(data.receipt) return route.fulfill({json:{claimed:true}});
      await route.fulfill({json:{title:"Olive green field jacket",description:"Olive green jacket with four front pockets and a contrast collar.",receipt,trackingId}});
    });
    await p.setViewportSize({width:1024,height:900});
    await realisticFixture(p);
    const trial=p.locator("#quickvint-gen-btn");
    const tour=p.locator("#quickvint-listing-tour");
    await expect(trial).toContainText("Free draft");
    await expect(tour.locator("strong")).toHaveText("Add photos");
    await shot(p,"native-tour");
    await p.setViewportSize({width:375,height:812});
    await shot(p,"native-tour-narrow");
    await p.setViewportSize({width:1024,height:900});
    await replay(p);
    await tour.getByRole("button",{name:"Next"}).click();
    await expect(tour).toContainText("Your model is optional");
    await shot(p,"native-tour-model");
    await tour.getByRole("button",{name:"Next"}).click();
    await expect(tour).toContainText("Generate, then review");
    await shot(p,"native-tour-generate");
    await tour.getByRole("button",{name:"Skip"}).click();
    await expect(tour).toBeHidden();
    await replay(p);
    await expect(tour).toBeVisible();
    await p.keyboard.press("Escape");
    await p.mouse.click(15,35);
    await shot(p,"native-guest");
    await p.setViewportSize({width:390,height:844});
    await shot(p,"native-guest-mobile");
    await p.setViewportSize({width:1024,height:900});
    await trial.click();
    await expect(p.locator(".al-guest-result")).toContainText("Add photos");
    expect(calls).toHaveLength(0);
    const photo=process.env.FIRST_DRAFT_QA_PHOTO || path.resolve(__dirname,"../../images/user-model-female.webp");
    await expect(p.locator("#quickvint-phone-btn")).toHaveAccessibleName("Phone");
    await expect(p.locator("#quickvint-batch-btn")).toHaveAccessibleName("Batch");
    await expect(p.locator(".quickvint-upload-local")).toHaveCount(0);
    const [file]=await Promise.all([p.waitForEvent("filechooser"),p.getByTestId("add-photos-input").click()]);
    await file.setFiles(photo);
    await expect(p.locator("img[alt='Uploaded photo 1']")).toHaveCount(1);
    await p.addStyleTag({content:'.photo-box{display:block}.photo-box img{height:142px;width:112px;object-fit:cover;border-radius:6px}[data-testid=media-upload-grid]:before{display:none}'});
    await p.locator("#quickvint-model-toggle").click();
    await expect(p.locator("#al-back-option input")).toBeDisabled();
    await p.locator("#quickvint-style-btn").click();
    const style=p.getByRole("dialog",{name:"Writing style"});
    await style.locator('[data-length="short"]').click();
    await expect(style.locator('[data-length="short"]')).toHaveAttribute("aria-pressed","true");
    await shot(p,"native-style");
    await p.keyboard.press("Escape");
    await expect(p.locator("#quickvint-model-toggle")).toHaveAttribute("aria-checked","true");
    await trial.click();
    await expect(p.locator('[data-testid="title--input"]')).toHaveValue("Olive green field jacket");
    await expect(p.locator('[data-testid="description--input"]')).toHaveValue(/Olive green jacket/);
    await expect(trial).toBeVisible();
    await expect(trial).not.toContainText("Free draft");
    expect(calls[0].preferences).toMatchObject({descriptionLength:"short",includeFront:true});
    await shot(p,"native-result");
    await p.setViewportSize({width:390,height:844});
    await shot(p,"native-result-mobile");
    expect(new URL(p.url()).pathname).toBe("/items/new");
    expect(calls).toHaveLength(1);
    expect(calls[0].photos[0]).toMatch(/^\/9j\//);
    const guestSteps = () => f.events.filter(e => e.event === "first_draft_step");
    await expect.poll(guestSteps).toEqual([
      expect.objectContaining({context:expect.objectContaining({entryPoint:"filled",workspaceItemId:trackingId})}),
    ]);
    const title=p.locator('[data-testid="title--input"]');
    await title.fill("Olive hunting jacket");
    await title.press("Tab");
    await expect.poll(() => guestSteps().at(-1)?.context).toMatchObject({
      entryPoint:"changed", workspaceItemId:trackingId,
      titleChanged:true, descriptionChanged:false, count:1,
    });
    await title.fill("Olive green field jacket");
    await title.press("Tab");
    await expect.poll(() => guestSteps().at(-1)?.context).toMatchObject({
      entryPoint:"changed", workspaceItemId:trackingId,
      titleChanged:false, descriptionChanged:false, count:2,
    });
    expect(JSON.stringify(guestSteps())).not.toMatch(/Olive|contrast collar|426614174001/);
    await f.worker.evaluate(()=>chrome.storage.local.set({supabaseSession:{user:{id:"test-user"},access_token:"fixture",expires_at:Math.floor(Date.now()/1000)+3600}}));
    await expect.poll(()=>calls.at(-1)).toEqual({receipt});
    await expect(p.locator('[data-testid="title--input"]')).toHaveValue("Olive green field jacket");
    await expect(p.locator("#quickvint-signin-btn")).toHaveJSProperty("hidden",true);
    await replay(p);
    await expect(tour).toContainText("1 / 3");
    await tour.getByRole("button",{name:"Skip"}).click();
    await expect.poll(() => f.events.some(e => e.event === "listing_tour_skipped")).toBe(true);
  } finally {await f.close();}
});

test("guest retry preserves intervening edits and offers the front without replacing originals", async () => {
  const f = await openBatchJourney({ session: {},readySelector:"#quickvint-gen-btn" });
  try {
    const p=f.controller;
    let attempts=0, release;
    const pending = new Promise(resolve=>{release=resolve;});
    await f.context.route("https://autolister.app/api/first-draft",async route=>{
      const data=route.request().postDataJSON();
      attempts++;
      if (attempts===1) return route.fulfill({status:503,json:{signIn:true}});
      await pending;
      return route.fulfill({json:{title:"Second draft",description:"A jacket",front:data.photos[0],receipt:"123e4567-e89b-42d3-a456-426614174002"}});
    });
    const gen=p.locator("#quickvint-gen-btn");
    const title=p.locator('[data-testid="title--input"]');
    await p.locator('[data-testid="add-photos-input"]').setInputFiles(path.resolve(__dirname,"../../images/user-model-female.webp"));
    await expect(p.locator('img[alt="Uploaded photo 1"]')).toHaveAttribute("src",/^https:/);
    await p.locator("#quickvint-model-toggle").click();
    await gen.click();
    await expect(p.locator(".al-guest-result")).toContainText("Try again");
    await expect(gen).toContainText("Free draft");
    await gen.click();
    await expect.poll(()=>attempts).toBe(2);
    await title.fill("My own title");
    release();
    await expect(p.locator(".al-guest-result")).toContainText("Second draft");
    await expect(title).toHaveValue("My own title");
    await expect(p.locator(".al-guest-result a")).toHaveAttribute("download","autolister-front.jpg");
    await expect(p.locator('img[alt^="Uploaded photo"]')).toHaveCount(1);
    await p.reload();
    await expect(gen).toBeVisible();
    await expect(gen).not.toContainText("Free draft");
    await expect(gen).toHaveAccessibleName(/^Generate$/);
    await expect(gen.locator(".al-gen-cost")).toBeHidden();
    expect(await f.worker.evaluate(async () => (await chrome.storage.local.get("firstDraftReceipt")).firstDraftReceipt))
      .toEqual({receipt:"123e4567-e89b-42d3-a456-426614174002"});
    await gen.click();
    await expect.poll(() => f.events.some(e => e.event === "generate_blocked" && e.context?.reason === "signed_out")).toBe(true);
    expect(attempts).toBe(2);
  } finally {await f.close();}
});

test("automatic tour is dismissible, remembered, replayable and never generates", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await p.setViewportSize({ width: 1440, height: 1000 });
    await realisticFixture(p);
    await expect(p.locator("#quickvint-model-control")).toBeVisible();
    await expect(p.locator(".um-modal")).toHaveCount(0);
    await expect(p.locator(".al-tour-invitation")).toHaveCount(0);
    await expect(p.locator("#quickvint-listing-tour strong")).toHaveText("Add photos");
    await shot(p, "desktop-tour-photos");
    await replay(p);
    await p
      .locator("#quickvint-listing-tour")
      .getByRole("button", { name: "Next", exact: true })
      .click();
    await expect(p.locator("#quickvint-listing-tour")).toContainText(
      "Your model is optional",
    );
    await shot(p, "desktop-tour-model");
    await p.keyboard.press("Escape");
    await expect(p.locator("#quickvint-listing-tour")).toHaveCount(0);
    await p.reload();
    await expect(p.locator("#quickvint-more-btn")).toBeVisible();
    await expect
      .poll(() =>
        f.worker.evaluate(() =>
          chrome.storage.local.get("listingTourV1:test-user"),
        ),
      )
      .toEqual({ "listingTourV1:test-user": true });
    await p.waitForTimeout(1200);
    await expect(p.locator(".al-tour-invitation")).toHaveCount(0);
    await expect(p.locator("#quickvint-model-control")).toBeVisible();
    await realisticFixture(p);
    await replay(p);
    await p
      .locator("#quickvint-listing-tour")
      .getByRole("button", { name: "Next", exact: true })
      .click();
    await p
      .locator("#quickvint-listing-tour")
      .getByRole("button", { name: "Next", exact: true })
      .click();
    await expect(p.locator("#quickvint-listing-tour")).toContainText(
      "Generate, then review",
    );
    await shot(p, "desktop-tour-generate");
    await p
      .locator("#quickvint-listing-tour")
      .getByRole("button", { name: "Done", exact: true })
      .click();
    await shot(p, "desktop-ready");
    expect(f.requests).toHaveLength(0);
    await expect(p.locator('[data-testid="title--input"]')).toHaveValue("");
    await expect(p.locator('[data-testid="description--input"]')).toHaveValue(
      "",
    );
  } finally {
    await f.close();
  }
});
test("writing preferences persist, dialogs contain keyboard focus and fit narrow screens", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await finishAutomaticTour(p);
    await expect(p.locator("#quickvint-model-control")).toBeVisible();
    await p.setViewportSize({ width: 375, height: 667 });
    await realisticFixture(p);
    await shot(p, "mobile-ready");
    await p.locator("#quickvint-style-btn").click();
    const dialog = p.getByRole("dialog", {
      name: "Writing style",
      exact: true,
    });
    await expect(dialog).toBeVisible();
    await dialog.locator('[data-length="short"]').click();
    await expect
      .poll(() =>
        f.worker.evaluate(() => chrome.storage.local.get("descriptionLength")),
      )
      .toEqual({ descriptionLength: "short" });
    await expect(dialog.locator('[data-length="short"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await shot(p, "mobile-writing-style");
    const box = await dialog.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(667);
    for (let i = 0; i < 15; i++) {
      await p.keyboard.press("Tab");
      expect(
        await dialog.evaluate((d) => d.contains(document.activeElement)),
      ).toBe(true);
    }
    await p.keyboard.press("Escape");
    await expect(p.locator("#quickvint-style-btn")).toBeFocused();
    await replay(p);
    await shot(p, "mobile-tour");
    await p
      .locator("#quickvint-listing-tour")
      .getByRole("button", { name: "Skip", exact: true })
      .click();
    await p.locator("#quickvint-phone-btn").click();
    await expect(p.locator("#quickvint-phone-modal")).toBeVisible();
    expect(f.requests).toHaveLength(0);
  } finally {
    await f.close();
  }
});
test("edit pages have replay without automatic guidance and account changes dismiss an active tour", async () => {
  const f = await openBatchJourney();
  try {
    const p = f.controller;
    await finishAutomaticTour(p);
    await replay(p);
    await f.worker.evaluate(() =>
      chrome.storage.local.set({ supabaseSession: null }),
    );
    await expect(p.locator("#quickvint-listing-tour")).toHaveCount(0);
    await f.worker.evaluate(() =>
      chrome.storage.local.set({
        supabaseSession: {
          access_token: "local",
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: { id: "second-user" },
        },
      }),
    );
    await expect(p.locator("#quickvint-more-btn")).toBeVisible();
    await p.waitForTimeout(1200);
    await expect(p.locator("#quickvint-listing-tour")).toHaveCount(0);
    await p.evaluate(() => history.pushState({}, "", "/items/123/edit"));
    await p.waitForTimeout(1200);
    await expect(p.locator(".al-tour-invitation")).toHaveCount(0);
    await replay(p);
    await expect(p.locator("#quickvint-listing-tour")).toBeVisible();
  } finally {
    await f.close();
  }
});

for (const source of ["computer", "phone", "occupied"]) test("guest batch saves groups and pays after item one via "+source, async () => {
  const photo=process.env.FIRST_DRAFT_QA_PHOTO || path.resolve(__dirname,"../../images/quickvint-upload-single.jpg");
  const second=path.resolve(__dirname,"../../images/quickvint-upload-multiple.jpg");
  const photoPaths=[photo,second];
  if (source==="phone") photoPaths.push(path.resolve(__dirname,"../../images/quickvint-upload-single.jpg"));
  const total=photoPaths.length;
  const f=await openBatchJourney({photoPaths,generate:({route})=>
    route.fulfill({json:{title:"Clothing bundle with trainers",description:"A mix of clothes and accessories.",measurementAdvice:""}})});
  try {
    const p=f.controller;
    const user={id:"paid-browser", is_anonymous:true, aud:"authenticated", role:"authenticated"};
    const exp=Math.floor(Date.now()/1000)+3600;
    const token=[{alg:"HS256",typ:"JWT"},{sub:user.id,exp,is_anonymous:true}].map(obj=>
      Buffer.from(JSON.stringify(obj)).toString("base64url")).join(".")+".local-signature";
    const sessionId="cs_live_local";
    let signups=0, deviceKey, paid=false;
    await f.context.route("https://jqloiovdwjaornnfvmyu.supabase.co/auth/v1/signup**", route=>{
      expect(paid).toBe(true);
      expect(route.request().postDataJSON().email).toBeUndefined();
      signups++;
      return route.fulfill({json:{user,access_token:token,refresh_token:"fixture-refresh",expires_at:exp,expires_in:3600,token_type:"bearer"}});
    });
    await f.worker.evaluate(()=>chrome.storage.local.remove("supabaseSession"));
    await p.setViewportSize({width:1366,height:768});
    await realisticFixture(p);
    const uploadedStyle={content:'.photo-box{display:block;border:0;width:112px;height:142px}.photo-box img{height:142px;width:112px;object-fit:cover;border-radius:6px}[data-testid=media-upload-grid]:has(img):before{display:none}'};
    await p.addStyleTag(uploadedStyle);
    if (source==="occupied") await p.getByTestId("title--input").fill("Already written");
    let requests=0, claimed=false;
    const actions=[];
    await f.context.route("https://autolister.app/api/phone-upload**", route=>{
      const query=new URL(route.request().url()).searchParams;
      if (query.get("action")==="guest-open") {
        expect(query.get("mode")).toBe("batch");
        expect(route.request().headers().authorization).toBeUndefined();
        return route.fulfill({status:201,json:{success:true,v:2,status:"open",sessionId:query.get("sessionId")}});
      }
      if (claimed && !query.get("action")) {
        expect(query.has("v")).toBe(false);
        const headers={"access-control-allow-origin":"*"};
        return route.fulfill({headers,json:{files:f.files.slice(1).map((file,order)=>({...file,order}))}});
      }
      if (source!=="phone" && !query.get("action") && !claimed)
        return route.fulfill({json:{v:2,status:"open",count:0,files:[]}});
      return route.fallback();
    });
    await f.context.route("https://autolister.app/api/first-draft", route=>{
      const payload=route.request().postDataJSON();
      if (payload.receipt) return route.fulfill({json:{claimed:true}});
      expect(payload.photos.length).toBe(1);
      requests++;
      return route.fulfill({json:{title:"Olive jacket",description:"Green field jacket with four pockets.",
        receipt:"123e4567-e89b-42d3-a456-426614174056"}});
    });
    await f.context.route("https://autolister.app/api/stripe/guest-checkout", route=>{
      const request=route.request(), payload=request.postDataJSON();
      actions.push(payload.action);
      if (payload.action==="start") {
        expect(payload.email).toBe(source==="phone"?"buyer@example.com":undefined);
        expect(payload.direct).toBe(true);
        expect(payload).toMatchObject(source==="phone"
          ? {checkoutType:"subscription",tier:"starter",interval:"annual"}
          : {checkoutType:"credit_pack",packId:"credits_10"});
        expect(payload.deviceKey).toMatch(/^[a-f0-9]{64}$/);
        deviceKey=payload.deviceKey;
        expect(request.headers().authorization).toBeUndefined();
        return route.fulfill({json:{url:"https://checkout.stripe.com/c/pay/"+sessionId,sessionId}});
      }
      expect(payload.sessionId).toBe(sessionId);
      if (payload.action==="status") return route.fulfill({json:{paid,expired:false}});
      expect(payload.action).toBe("claim");
      expect(request.headers().authorization).toBe("Bearer "+token);
      expect(payload.deviceKey).toBe(deviceKey);
      claimed=true;
      return route.fulfill({json:{claimed:true}});
    });
    await f.context.route("https://checkout.stripe.com/**", route=>route.fulfill({body:"Local checkout fixture"}));
    await p.locator("#quickvint-batch-btn").click();
    const modal=p.locator("#quickvint-batch-modal");
    if (source!=="phone") {
      await expect(modal.locator(".batch-subtitle")).toContainText("First item free");
      await modal.locator(".batch-computer-files-input").setInputFiles([photo,second]);
    }
    await expect(modal.locator(".batch-gallery .batch-photo")).toHaveCount(total);
    for(let i=0;i<total;i++) {
      await modal.locator(".batch-gallery .batch-photo:not(.marked)").first().click();
      await modal.locator(".batch-mark-group").click();
    }
    await expect(modal.locator(".batch-start")).toHaveText("Try free");
    if (source==="computer") await shot(p,"batch-grouped");
    expect(requests).toBe(0);
    await modal.locator(".batch-start").click();
    const plans=p.locator("#quickvint-toast.paywall");
    await expect(plans).toContainText("Continue with "+(total-1)+" more item",{timeout:15000});
    expect(requests).toBe(1);
    expect(f.requests).toHaveLength(0);
    await expect(p.getByTestId("title--input")).toHaveValue(source==="occupied"?"Already written":"Olive jacket");
    expect(f.events.some(e=>e.event.startsWith("signin_"))).toBe(false);
    if (source==="occupied") return;
    if (source==="phone") {
      await plans.locator(".al-interval[value=annual]").click();
      const field=plans.frameLocator(".al-checkout-field").getByRole("textbox");
      await plans.locator(".seller-submit").click();
      await expect(plans.getByRole("alert")).toContainText("valid email");
      await field.fill("buyer@example.com");
      await expect(plans.getByRole("alert")).toHaveCount(0);
    } else await expect(plans.locator("iframe,input")).toHaveCount(0);
    if (source==="computer") await shot(p,"batch-plans");
    expect(actions).not.toContain("start");
    const [popup]=await Promise.all([p.waitForEvent("popup"),plans.locator(".seller-submit").click()]);
    await expect(popup).toHaveURL(/checkout.stripe.com/);
    expect(actions).toContain("start");
    const site=process.env.AUTOLISTER_API_PATH;
    if (site) {
      // Render the actual confirmation page and use this profile's unpacked extension ID.
      const id=new URL(f.worker.url()).hostname;
      const success=fs.readFileSync(path.join(site,"src/pages/success.html"),"utf8")
        .replace("mommklhpammnlojjobejddmidmdcalcl",id);
      await popup.route("https://autolister.app/**", route=>{
        const url=new URL(route.request().url());
        if (url.pathname==="/success") return route.fulfill({contentType:"text/html",body:success});
        if (url.pathname==="/api/stripe/verify-session") return route.fulfill({json:{valid:true,guest_checkout:true,fulfilled:false}});
        return route.abort();
      });
      const closed = popup.waitForEvent("close",{timeout:10000});
      await popup.goto("https://autolister.app/success?session_id="+sessionId, {waitUntil:"commit"});
      await closed;
      await expect.poll(()=>p.evaluate(()=>document.visibilityState)).toBe("visible");
      await expect(p.getByTestId("title--input")).toHaveValue("Olive jacket");
      await expect(plans.getByRole("status")).toHaveText("Confirming payment…");
      await expect(plans.locator(".seller-submit,.al-checkout-field")).toHaveCount(0);
      expect(signups).toBe(0);
      if (source==="computer") await shot(p,"confirming");
      else {
        await p.reload();
        await expect(plans.getByRole("status")).toHaveText("Confirming payment…");
        await expect(plans.locator(".seller-submit,iframe")).toHaveCount(0);
        expect(signups).toBe(0);
      }
    }
    paid=true;
    if (!site && source==="phone") await p.reload();
    await p.bringToFront();
    // Returning from checkout must start the next item without another click.
    await expect.poll(()=>f.requests.length,{timeout:15000}).toBeGreaterThanOrEqual(1);
    await expect(plans.locator(".al-verify")).toHaveCount(0);
    expect(signups).toBe(1);
    expect(actions.filter(a=>a==="start")).toHaveLength(1);
    expect(f.events.some(e=>e.event.startsWith("signin_"))).toBe(false);
    if (!site) await popup.close();
    expect(actions.filter(a=>a==="claim")).toHaveLength(1);
    expect(requests).toBe(1);
    await expect(modal.locator(".batch-title")).toHaveText("Drafts ready to review",{timeout:15000});
    const labels=f.files.slice(1).map((_,i)=>"Listing "+(i+2));
    if (source==="computer") labels.unshift("Listing 1");
    await expect(modal.locator(".batch-progress-meta strong")).toHaveText(labels);
    await expect(modal.locator(".batch-subtitle")).toHaveText(total+"/"+total+" ready");
    const tabs=f.context.pages().filter(tab=>tab!==p && tab.url().includes("/items/new"));
    expect(tabs).toHaveLength(total-1);
    for (const [i,tab] of tabs.entries()) {
      await expect(tab.locator("#quickvint-batch-tab-status")).toContainText("Listing "+(i+2)+" of "+total);
      expect(f.requests[i].body.imageUrls).toEqual([f.files[i+1].url]);
    }
    const next=tabs.at(-1);
    await expect.poll(()=>next.evaluate(()=>document.visibilityState)).toBe("visible");
    if (source==="computer") {
      await next.setViewportSize({width:1366,height:768});
      await realisticFixture(next);
      await next.addStyleTag(uploadedStyle);
      await shot(next,"next-item");
      await next.getByRole("button",{name:"Back to batch"}).click();
      await expect.poll(()=>p.evaluate(()=>document.visibilityState)).toBe("visible");
      await shot(p,"batch-resume");
      await modal.getByRole("button",{name:"Review listing 1"}).click();
      await expect(p.getByTestId("title--input")).toHaveValue("Olive jacket");
    }
    expect(f.requests).toHaveLength(total-1);
    const saved=await sendFromExtensionContent(f.context,p,{type:"BATCH_PREVIEW_LOAD"});
    expect(saved.groups).toBeNull();
    expect(requests).toBe(1);
  } finally {await f.close();}
});

for (const mode of ["automatically","after reload","from a saved batch"]) test("signed-in free batch stops after one and resumes " + mode, async () => {
  const f=await openBatchJourney({groupSizes:[1,1],photoPaths:[
    path.resolve(__dirname,"../../images/quickvint-upload-single.jpg"),
    path.resolve(__dirname,"../../images/quickvint-upload-multiple.jpg"),
  ]});
  try {
    let paid=false;
    await f.controller.setViewportSize({width:1366,height:768});
    await realisticFixture(f.controller);
    await f.context.route("https://autolister.app/api/user/batch-capacity", route=>
      route.fulfill({json:paid ? {allowed:true,available:25,requiresPaidBatch:false,tier:"starter"}
        : f.requests.length ? {allowed:false,available:0,tier:"free",requiresPaidBatch:true,reason:"free_lifetime_limit"}
        : {allowed:true,available:1,requiresPaidBatch:true,tier:"free"}}));
    await f.start();
    const p=f.controller;
    await expect(p.locator("#quickvint-toast.paywall")).toBeVisible({timeout:15000});
    expect(f.requests).toHaveLength(1);
    expect(f.requests[0].body.imageUrls[0]).toContain("photo-0");
    if (mode!=="from a saved batch") {
      await expect.poll(()=>p.evaluate(()=>document.visibilityState)).toBe("visible");
      await f.context.route("https://autolister.app/api/stripe/create-checkout", route=>
        route.fulfill({json:{url:"https://checkout.stripe.com/c/pay/cs_test_batch#local"}}));
      await f.context.route("https://checkout.stripe.com/**", route=>route.fulfill({body:"Local checkout fixture"}));
      await f.context.route("https://autolister.app/success**", route=>route.fulfill({contentType:"text/html",body:"Local success"}));
      const [popup]=await Promise.all([p.waitForEvent("popup"),p.locator(".seller-submit").click()]);
      await expect(popup).toHaveURL(/checkout.stripe.com/);
      const id=new URL(f.worker.url()).hostname;
      const success=async session=>{
        await popup.goto("https://autolister.app/success?session_id="+session);
        await popup.evaluate(({id,session})=>{
          const reply=chrome.runtime.sendMessage(id,{type:"CHECKOUT_FULFILLED"});
          if (session==="cs_test_unrelated") return reply;
        },{id,session});
      };
      paid=true;
      await success("cs_test_unrelated");
      await expect(p.locator("#quickvint-toast.paywall")).toBeVisible();
      const first=f.context.pages().find(tab=>tab!==p && tab.url().includes("/items/new"));
      await expect(first.locator('[role="alertdialog"]')).toHaveCount(0);
      await expect(first.locator("#quickvint-batch-tab-status")).toContainText("Batch paused.");
      if (mode==="automatically" && evidence) {
        await first.setViewportSize({width:1366,height:768});
        await realisticFixture(first);
        await first.addStyleTag({content:'.photo-box{display:block;border:0;width:112px;height:142px}.photo-box img{height:142px;width:112px;object-fit:cover;border-radius:6px}[data-testid=media-upload-grid]:has(img):before{display:none}'});
        await shot(first,"credit-pause");
        await shot(p,"member-plans");
      }
      expect(f.requests).toHaveLength(1);
      if (mode==="after reload") {
        await p.reload();
        await expect(p.locator(".batch-recovery-resume")).toBeVisible();
      }
      const closed=popup.waitForEvent("close",{timeout:12000});
      if (process.env.AUTOLISTER_API_PATH) {
        const html=fs.readFileSync(path.join(process.env.AUTOLISTER_API_PATH,"src/pages/success.html"),"utf8")
          .replace("mommklhpammnlojjobejddmidmdcalcl",id);
        await popup.route("https://autolister.app/**", route=>{
          const url=new URL(route.request().url());
          if (url.pathname==="/success") return route.fulfill({contentType:"text/html",body:html});
          if (url.pathname==="/api/stripe/verify-session")
            return route.fulfill({json:{valid:true,fulfilled:true,fulfillment_type:"subscription",session:{tier:"starter"}}});
          return route.abort();
        });
        await popup.goto("https://autolister.app/success?session_id=cs_test_batch",{waitUntil:"commit"});
      } else await success("cs_test_batch");
      await closed;
    } else {
      await p.keyboard.press("Escape");
      paid=true;
      await p.locator("#quickvint-batch-btn").click();
      await p.locator(".batch-recovery-resume").click({timeout:4500});
    }
    await expect.poll(()=>f.requests.length,{timeout:10000}).toBe(2);
    expect(f.requests[1].body.imageUrls[0]).toContain("photo-1");
    await expect(p.locator(".batch-title")).toHaveText("Drafts ready to review");
    if (mode!=="from a saved batch") {
      const second=f.context.pages().filter(tab=>tab!==p && tab.url().includes("/items/new")).at(-1);
      await expect(second.locator("#quickvint-batch-tab-status")).toContainText("Listing 2 of 2");
      await expect.poll(()=>second.evaluate(()=>document.visibilityState)).toBe("visible");
      expect(f.requests).toHaveLength(2);
    }
  } finally {await f.close();}
});

test("a paid phone batch preserves ten groups through a three-credit pause and a failed balance check", async () => {
  test.setTimeout(120000);
  let balance=3;
  const f=await openBatchJourney({photos:10,groupSizes:Array(10).fill(1)});
  try {
    await f.context.route("https://autolister.app/api/user/batch-capacity", route=>
      balance===null ? route.fulfill({status:503,json:{error:"Could not check credits."}})
        : route.fulfill({json:{allowed:balance>0,available:balance,tier:"starter",requiresPaidBatch:false}}));
    const page=f.controller;
    page.once("dialog", dialog=>dialog.accept());
    await f.start();
    const resume=page.locator("[data-batch-resume]");
    await expect(resume).toHaveText("Resume 7 remaining",{timeout:30000});
    await expect(page.locator(".batch-status")).toContainText("Your batch is saved");
    expect(f.requests).toHaveLength(3);
    const tabs=f.context.pages().filter(tab=>tab!==page && tab.url().includes("/items/new"));
    expect(tabs).toHaveLength(3);
    for (const tab of tabs) {
      await expect(tab.locator("#quickvint-batch-tab-status")).toContainText("Batch paused.");
      await expect(tab.locator('[role="alertdialog"],[data-follow]')).toHaveCount(0);
    }
    const last=tabs.at(-1);
    await last.getByTestId("title--input").fill("Seller edit");
    await last.getByRole("button",{name:"Back to batch"}).click();
    await expect.poll(()=>page.evaluate(()=>document.visibilityState)).toBe("visible");
    await expect(resume).toBeEnabled();
    await expect(page.locator("#quickvint-toast.paywall")).toHaveCount(0);
    expect(f.events.filter(e=>e.event==="batch_paused")).toHaveLength(0);
    balance=null;
    await resume.click();
    await expect(page.locator(".batch-status")).toContainText("Could not check credits");
    expect(f.requests).toHaveLength(3);
    expect(f.cleanup).toHaveLength(0);
    balance=7;
    await resume.click();
    await expect(page.locator(".batch-title")).toHaveText("Drafts ready to review",{timeout:60000});
    expect(f.requests.map(r=>r.body.imageUrls[0])).toEqual(f.files.map(file=>file.url));
    await expect(last.getByTestId("title--input")).toHaveValue("Seller edit");
    await expect(last.locator("#quickvint-batch-tab-status")).not.toContainText("Batch paused.");
  } finally {await f.close();}
});

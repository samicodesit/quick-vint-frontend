const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");
const fs = require("node:fs");
const path = require("node:path");

for (const outcome of ["accepted", "rejected", "editing", "reordered"]) {
  test(`guest model front preserves originals when ${outcome}`, async () => {
    const f = await openBatchJourney({ session: {}, readySelector: "#quickvint-gen-btn" });
    try {
      const page = f.controller;
      let requests = 0;
      await f.context.route("https://autolister.app/api/first-draft", route => {
        const { preferences, photos } = route.request().postDataJSON();
        requests++;
        expect(preferences.includeFront).toBe(true);
        return route.fulfill({ json: {
          title: "Green field jacket", description: "Four front pockets",
          front: photos[0], receipt: "123e4567-e89b-42d3-a456-426614174003",
        } });
      });
      const input = page.locator('[data-testid="add-photos-input"]');
      const photos = page.locator(".photo-box img");
      const buffer = fs.readFileSync(path.resolve(__dirname, "../../images/user-model-female.webp"));
      await input.setInputFiles([0, 1].map(n => ({name: `original-${n}.webp`, mimeType: "image/webp", buffer})));
      await expect(photos.nth(1)).toHaveAttribute("src", /qa-1.png$/);
      const order = () => photos.evaluateAll(list => list.map(img => new URL(img.src).pathname));
      const originals = ["/t/qa-0.png", "/t/qa-1.png"];
      expect(await order()).toEqual(originals);
      await page.evaluate(outcome => {
        const grid = document.querySelector('[data-testid="media-upload-grid"]');
        grid.addEventListener("change", event => {
          if (outcome === "rejected") {
            event.stopImmediatePropagation();
            const error = document.createElement("div");
            error.setAttribute("aria-invalid", "true");
            error.textContent = "Upload failed";
            grid.append(error);
          }
        }, true);
        grid.addEventListener("change", () => {
          for (const box of grid.querySelectorAll(".photo-box")) {
            box.setAttribute("aria-roledescription", "sortable");
            box.tabIndex = 0;
          }
          if (outcome === "editing") document.querySelector('[data-testid="title--input"]').focus();
        });
        // Only a drop on the first photo changes the host's order.
        let moving;
        grid.addEventListener("pointerdown", e => {
          moving = e.target.closest(".photo-box");
          if (outcome === "reordered" && moving) {
            const [a, b] = grid.querySelectorAll(".photo-box");
            b.after(a);
          }
        });
        document.addEventListener("pointerup", e => {
          if (!moving) return;
          const first = grid.querySelector(".photo-box");
          const rect = first.getBoundingClientRect();
          if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
            first.before(moving);
            grid.querySelectorAll(".photo-box").forEach(box => box.replaceWith(box.cloneNode(true)));
            window.hostSorted = true;
          }
          moving = null;
        });
      }, outcome);
      await page.locator("#quickvint-model-toggle").click();
      await page.locator("#quickvint-gen-btn").click();
      const status = page.locator(".al-guest-result");
      await expect(status.locator('a[download="autolister-front.jpg"]')).toHaveAttribute("href", /^data:image\/jpeg;base64,\/9j\//);
      await expect(page.locator('[data-testid="title--input"]')).toHaveValue("Green field jacket");
      await expect(page.locator('[data-testid="description--input"]')).toHaveValue("Four front pockets");
      expect(requests).toBe(1);
      expect(await page.evaluate(() => Boolean(window.hostSorted))).toBe(outcome === "accepted");
      if (outcome === "accepted") {
        expect(await order()).toEqual(["/t/qa-20.png", ...originals]);
        await expect(status).not.toContainText("Review it before posting");
      } else {
        if (outcome === "reordered") originals.reverse();
        expect(await order()).toEqual(outcome === "rejected" ? originals : [...originals, "/t/qa-20.png"]);
        if (outcome === "editing") await expect(page.locator('[data-testid="title--input"]')).toBeFocused();
        await expect(status).not.toContainText("Review it before posting");
      }
    } finally { await f.close(); }
  });
}

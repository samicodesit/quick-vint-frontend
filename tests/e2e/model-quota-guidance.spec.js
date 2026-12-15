const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");

test("model quota recovery survives the worker message in toolbar and settings", async () => {
  const fixture = await openBatchJourney();
  const creates = [];
  let response = {
    status: 429,
    code: "free_lifetime_limit",
    error: "Free listing limit reached. Upgrade your plan or buy a one-time credit pack.",
  };
  try {
    await fixture.context.route("https://autolister.app/api/user/model", (route) => {
      const body = route.request().postDataJSON();
      if (body?.action === "create") {
        creates.push(body);
        return route.fulfill({ status: response.status, json: response });
      }
      return route.fulfill({ json: { enabled: false, invitationState: "dismissed", model: null } });
    });
    const toolbar = fixture.controller;
    await toolbar.locator("#quickvint-listing-tour").getByRole("button", { name: "Skip", exact: true }).click();
    await toolbar.locator("#quickvint-model-btn").click();
    const id = new URL(fixture.worker.url()).hostname;
    const popup = await fixture.context.newPage();
    await popup.goto(`chrome-extension://${id}/popup.html`);
    await popup.locator("#settingsToggleBtn").click();
    await popup.locator("#userModelButton").click();
    for (const page of [toolbar, popup]) {
      for (const name of ["Female", "Brown", "Average", "Medium tan"])
        await page.getByRole("radio", { name, exact: true }).check();
      const submit = page.getByRole("button", { name: "Create and enable", exact: true });
      await submit.click();
      await expect(page.locator(".um-error")).toHaveText("Choose a plan or buy one-time credits to continue.");
      await expect(page.getByRole("radio", { name: "Brown", exact: true })).toBeChecked();
      // Other denials keep their established recovery. Never render raw server details.
      response = { status: 429, code: "burst_limit", error: "private server detail" };
      await submit.click();
      await expect(page.locator(".um-error")).toHaveText("Please wait before trying again.");
      response = { status: 403, code: "free_lifetime_limit", error: "private server detail" };
      await submit.click();
      await expect(page.locator(".um-error")).toHaveText("Model creation is unavailable for this account.");
      response = { status: 429, code: "free_lifetime_limit", error: "private server detail" };
    }
    expect(creates).toHaveLength(6);
    expect(fixture.requests).toHaveLength(0);
    expect(creates.every(body => body.preferences.hair === "brown")).toBe(true);
  } finally {
    await fixture.close();
  }
});

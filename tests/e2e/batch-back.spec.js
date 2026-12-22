const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");
const fs = require("node:fs");
const path = require("node:path");

async function returnFromCheckout(popup, worker, sessionId) {
  const site = process.env.AUTOLISTER_API_PATH;
  const id = new URL(worker.url()).hostname;
  const html = site
    ? fs.readFileSync(path.join(site,"src/pages/success.html"),"utf8").replace("mommklhpammnlojjobejddmidmdcalcl",id)
    : `<script>chrome.runtime.sendMessage("${id}",{type:"CHECKOUT_FULFILLED"})</script>`;
  await popup.route("https://autolister.app/**", route => {
    const url = new URL(route.request().url());
    if (url.pathname === "/success") return route.fulfill({contentType:"text/html",body:html});
    if (url.pathname === "/api/stripe/verify-session" && url.searchParams.get("session_id") === sessionId)
      return route.fulfill({json:{valid:true,fulfilled:true,fulfillment_type:"credit_pack",session:{credit_pack:{credits:10}}}});
    return route.abort();
  });
  const closed = popup.waitForEvent("close",{timeout:12000});
  await popup.goto("https://autolister.app/success?session_id="+sessionId,{waitUntil:"commit"});
  await closed;
}

for (const {title,tier,skipFirst,checkoutPath = "c"} of [
  {title:"Pro batch keeps Back selected through two one-credit pauses and automatically resumes both times",tier:"pro"},
  {title:"member with pack credits can reopen all plans and continue Back after /g/pay/ checkout",tier:"free",checkoutPath:"g"},
  {title:"skipped model job returns a credit before deciding whether the next Back pair can run",tier:"pro",skipFirst:true},
]) test(title, async () => {
  test.setTimeout(80000);
  const totalItems = skipFirst ? 2 : 3;
  const sessionId = "cs_test_pairBatch";
  const checkout = `https://checkout.stripe.com/${checkoutPath}/pay/${sessionId}`;
  let credits = 3, checkoutCount = 0, refunded = false;
  const debits = [];
  const flow = await openBatchJourney({
    photos:totalItems,
    beforeNavigate:async ({context,worker}) => {
      const profile = {subscription_status:tier==="free"?"free":"active",subscription_tier:tier,
        api_calls_this_month:0,pack_credits:tier==="free"?credits:0};
      await worker.evaluate(userProfile =>
        chrome.storage.local.set({"modelToolbarSeen:test-user":true,userProfile}), profile);
      await context.route("https://jqloiovdwjaornnfvmyu.supabase.co/rest/v1/profiles**", route =>
        route.fulfill({json:{...profile,pack_credits:tier==="free"?credits:0}}));
      await context.route("https://autolister.app/api/user/model", route => route.fulfill({json:{
        enabled:true, listingPhotosAvailable:true, invitationState:"created", model:{state:"ready",gender:"female"},
      }}));
      await context.route("https://autolister.app/api/user/batch-capacity", route => {
        expect(route.request().headers().authorization).toMatch(/^Bearer /);
        return route.fulfill({json:{allowed:credits>0, available:credits, tier, requiresPaidBatch:false}});
      });
      await context.route("https://autolister.app/api/listing-model-photos**", route => {
        const jobId = new URL(route.request().url()).searchParams.get("id");
        if (skipFirst && jobId.endsWith("001")) {
          if (!refunded) {
            expect(credits).toBe(1);
            refunded = true;
            credits++;
          }
          return route.fulfill({json:{jobId,status:"skipped",eligible:false,photos:[]}});
        }
        const photos = ["primary","secondary"].map(slot => ({
          slot, url:"https://storage.test/model/"+jobId+"/"+slot+".jpg",
        }));
        return route.fulfill({json:{jobId,status:"ready",expectedPhotos:2,eligible:true,photos}});
      });
      await context.route("https://storage.test/model/**", route => route.fulfill({
        path:require.resolve("../../images/quickvint-upload-"+(route.request().url().endsWith("primary.jpg") ? "single" : "multiple")+".jpg"),
        contentType:"image/jpeg",
      }));
      await context.route("https://autolister.app/api/stripe/create-credit-checkout", route => {
        expect(route.request().postDataJSON().packId).toBe("credits_10");
        checkoutCount++;
        return route.fulfill({json:{url:checkout+(checkoutCount === 1 ? "" : "2")}});
      });
      await context.route("https://checkout.stripe.com/**", route => route.fulfill({body:"Local checkout fixture"}));
    },
    generate:({route, request, requests}) => {
      expect(request.body).toMatchObject({generationMode:"batch",modelPhotosEligible:true,includeBackPhoto:true});
      expect(credits).toBeGreaterThanOrEqual(2);
      credits -= 2;
      debits.push(credits);
      const jobId = "123e4567-e89b-42d3-a456-42661417400"+requests.length;
      return route.fulfill({json:{title:"Item "+requests.length,description:"Draft with two model photos",
        modelPhotos:{jobId,status:"queued",expectedPhotos:2}}});
    },
  });
  try {
    const {controller:page, worker, requests, files} = flow;
    await expect(page.locator("#quickvint-model-toggle")).toHaveAttribute("aria-checked","true");
    const batch = page.locator("#quickvint-batch-btn");
    await batch.click();
    const modal = page.locator("#quickvint-batch-modal");
    await expect(modal.locator(".batch-gallery .batch-photo")).toHaveCount(totalItems);
    for (let i=0; i<totalItems; i++) {
      await modal.locator(".batch-gallery .batch-photo:not(.marked)").first().click();
      await modal.locator(".batch-mark-group").click();
    }
    const back = modal.locator("#al-batch-back");
    const total = modal.locator(".batch-credit-total");
    await expect(back).toBeVisible();
    await expect(back).not.toBeChecked();
    await expect(total).toHaveText(totalItems+" credits");
    await back.check();
    await expect(total).toHaveText("Up to "+(2*totalItems)+" credits");
    const start = modal.locator(".batch-start");
    await expect(start).toHaveText("Start batch");
    await expect(modal.locator(".batch-capacity-note")).toContainText("3 credits cover 1 of "+totalItems);
    const prompt = page.waitForEvent("dialog",{timeout:5000});
    const clicked = start.click();
    const dialog = await prompt;
    const confirmation = dialog.message();
    await dialog.accept();
    await clicked;
    expect(dialog.type()).toBe("confirm");
    expect(confirmation).toContain("1 of "+totalItems);

    const plans = page.locator("#quickvint-toast.paywall");
    if (skipFirst) {
      await expect(modal.locator(".batch-subtitle")).toHaveText("2/2 ready",{timeout:25000});
      await expect(modal.locator(".batch-dismiss")).toBeVisible();
      await expect(plans).toBeHidden();
      expect(refunded).toBe(true);
      expect(debits).toEqual([1,0]);
      expect(checkoutCount).toBe(0);
      expect(requests.map(r => r.body.imageUrls)).toEqual(files.map(file => [file.url]));
      expect(flow.commits.size).toBe(2);
      await expect.poll(() => flow.cleanup.length).toBe(1);
      return;
    }
    await expect(plans).toContainText("Continue with 2 more items",{timeout:25000});
    await expect(plans).toContainText("Up to 4 credits with back photos");
    expect(debits).toEqual([1]);
    expect(checkoutCount).toBe(0);
    const saved = await worker.evaluate(async () =>
      (await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery);
    expect(saved).toMatchObject({ownerId:"test-user",status:"paused",completedCount:1,includeBackPhoto:true});
    expect(saved.groups.map(group => group[0].url)).toEqual(files.map(file => file.url));
    expect(flow.cleanup).toHaveLength(0);
    await plans.locator(".paywall-close").click();
    await expect(plans).toBeHidden();
    if (!await modal.isVisible()) await batch.click();
    await expect(modal.locator(".batch-status")).toHaveText("Add credits to continue with back photos.");
    await modal.locator("[data-batch-resume]").click();
    await expect(plans).toContainText("Up to 4 credits with back photos");
    await expect(plans.locator(".al-checkout-field")).toHaveCount(0);
    expect(requests.length).toBe(1);
    if (tier === "free") {
      await expect(plans.locator(".al-interval")).toHaveCount(3);
      await plans.locator(".al-interval[value=once]").click();
    } else await expect(plans.locator(".al-interval")).toHaveCount(0);
    const [popup] = await Promise.all([page.waitForEvent("popup"),plans.locator(".seller-submit").click()]);
    await expect(popup).toHaveURL(checkout);
    expect(checkoutCount).toBe(1);
    // The capacity API is authoritative, regardless of the advertised pack size.
    const repeat = tier === "pro";
    credits = repeat ? 3 : 5;
    await returnFromCheckout(popup,worker,sessionId);
    if (repeat) {
      await expect(plans).toContainText("Continue with 1 more item",{ timeout: 25000 });
      await expect(plans).toContainText("Up to 2 credits with back photos");
      expect(debits).toEqual([1,1]);
      expect(checkoutCount).toBe(1);
      expect(flow.cleanup).toHaveLength(0);
      const [next] = await Promise.all([page.waitForEvent("popup"),plans.locator(".seller-submit").click()]);
      await expect(next).toHaveURL(checkout+"2");
      expect(checkoutCount).toBe(2);
      credits = 11;
      await returnFromCheckout(next, worker, sessionId+"2");
    }
    await expect(modal.locator(".batch-title")).toHaveText("Drafts ready to review",{timeout:30000});
    await expect(modal.locator(".batch-subtitle")).toHaveText("3/3 ready");
    await expect.poll(() => flow.cleanup.length).toBe(1);
    expect(checkoutCount).toBe(repeat ? 2 : 1);
    expect(debits).toEqual(repeat ? [1,1,9] : [1,3,1]);
    expect(requests.map(r => r.body.imageUrls)).toEqual(files.map(file => [file.url]));
    expect(flow.commits.size).toBe(3);
    const tabs = flow.context.pages().filter(tab => tab!==page && tab.url().includes("/items/new"));
    expect(tabs.length).toBe(3);
    for (const [i, tab] of tabs.entries()) {
      await tab.bringToFront();
      await expect(tab.getByTestId("title--input")).toHaveValue("Item "+(i+1));
      await expect(tab.locator(".mp-preview-panel img")).toHaveCount(2);
    }
  } finally { await flow.close(); }
});

test("Back is local to one batch and respects keyboard, touch and the last credit", async () => {
  let available = 4;
  const flow = await openBatchJourney({
    photos: 2, hasTouch: true,
    beforeNavigate: async ({ context }) => {
      await context.route("https://autolister.app/api/user/model", route => route.fulfill({ json: {
        enabled: true, listingPhotosAvailable: true, model: { state: "ready", gender: "female" },
      } }));
      await context.route("https://autolister.app/api/user/batch-capacity", route =>
        route.fulfill({ json: { allowed: true, available, tier: "pro" } }));
    },
  });
  try {
    const page = flow.controller;
    const batch = page.locator("#quickvint-batch-btn");
    const modal = page.locator("#quickvint-batch-modal");
    const back = modal.locator("#al-batch-back");
    const total = modal.locator(".batch-credit-total");
    const single = page.locator("#al-back-option input");
    await expect(single).toBeEnabled();
    await single.check();
    async function group() {
      const photos = modal.locator(".batch-gallery .batch-photo");
      await expect(photos).toHaveCount(2);
      await expect(back).toBeHidden();
      await photos.first().click();
      await photos.last().click();
      await modal.locator(".batch-mark-group").click();
      await expect(total).toHaveText("1 credit");
      await expect(back).not.toBeChecked();
    }
    await batch.press("Enter");
    await group();
    await modal.locator(".batch-start").press("Shift+Tab");
    await expect(back).toBeFocused();
    await page.keyboard.press("Space");
    await expect(total).toHaveText("Up to 2 credits");
    await back.tap();
    await expect(total).toHaveText("1 credit");
    await modal.locator(".batch-back-name").click();
    await expect(back).toBeChecked();
    page.once("dialog", dialog => dialog.accept());
    await page.keyboard.press("Escape");
    await expect(batch).toBeFocused();
    await expect(single).toBeChecked();
    await batch.tap();
    await group();
    await expect(back).toBeEnabled();
    page.once("dialog", dialog => dialog.accept());
    await modal.locator(".batch-close").tap();
    await expect(modal).toBeHidden();
    available = 1;
    await batch.click();
    await group();
    await expect(back).toBeDisabled();
    await expect(modal.locator(".batch-back-cost")).toHaveText("Needs 2 credits");
    await expect(modal.locator(".batch-start")).toBeEnabled();
    expect(flow.requests).toHaveLength(0);
  } finally { await flow.close(); }
});

test("Back skips groups without two free photo slots and counts the others in upload order", async () => {
  test.setTimeout(60000);
  const flow = await openBatchJourney({
    photos: 21,
    beforeNavigate: async ({ context }) => {
      await context.route("https://autolister.app/api/user/model", route => route.fulfill({ json: {
        enabled: true, listingPhotosAvailable: true, model: { state: "ready", gender: "female" },
      } }));
      await context.route("https://autolister.app/api/user/batch-capacity", route =>
        route.fulfill({ json: { allowed: true, available: 3, tier: "pro" } }));
    },
  });
  try {
    const page = flow.controller;
    const modal = page.locator("#quickvint-batch-modal");
    await page.locator("#quickvint-batch-btn").click();
    await expect(modal.locator(".batch-photo")).toHaveCount(21);
    for (const count of [19, 2]) {
      const remaining = modal.locator(".batch-gallery .batch-photo:not(.marked)");
      for (let i = 0; i < count; i++) await remaining.nth(i).click();
      await modal.locator(".batch-mark-group").click();
    }
    await modal.locator("#al-batch-back").check();
    await expect(modal.locator(".batch-credit-total")).toHaveText("Up to 3 credits");
    await expect(modal.locator(".batch-start")).toHaveText("Generate 2 listings");
    await modal.locator(".batch-start").click();
    await expect.poll(() => flow.cleanup.length, { timeout: 35000 }).toBe(1);
    expect(flow.requests.map(({ body }) =>
      [body.imageUrls.length, body.modelPhotosEligible, body.includeBackPhoto]
    )).toEqual([[19, false, false], [2, true, true]]);
    expect(flow.commits.size).toBe(2);
  } finally { await flow.close(); }
});

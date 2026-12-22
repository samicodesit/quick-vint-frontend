const { test, expect } = require("@playwright/test");
const { openBatchJourney } = require("./batch-journey");

async function confirmPartial(page, start, accept, message) {
  const prompt = page.waitForEvent("dialog", {timeout:5000});
  const click = start.click();
  const dialog = await prompt;
  const actual = {type:dialog.type(), message:dialog.message()};
  if (accept) await dialog.accept();
  else await dialog.dismiss();
  await click;
  expect(actual).toEqual({type:"confirm",message});
}

for (const {title, available, polish, unavailable} of [
  {title:"existing five-draft trial offers the first three of four without a forced upgrade", available:3},
  {title:"the last of five trial drafts opens plans after the confirmed partial batch", available:1},
  {title:"an unavailable balance keeps the saved batch without opening checkout", available:1, unavailable:true},
  {title:"Polish member resumes the saved batch after partial credits and a reload", available:2, polish:true},
]) test(title, async () => {
  test.setTimeout(60000);
  const total = available+1;
  let credits = available;
  const profile = polish
    ? {subscription_tier:"starter", subscription_status:"active", api_calls_this_month:23, pack_credits:0}
    : {subscription_tier:"free", subscription_status:"free", api_calls_this_month:0, pack_credits:0,
      free_trial_limit:5, free_lifetime_generations_used:5-available};
  const flow = await openBatchJourney({
    photos:total,
    beforeNavigate:async ({context,worker}) => {
      await worker.evaluate(({profile,language}) => chrome.storage.local.set({
        userProfile:profile, selectedLanguage:language, selectedTitleLanguage:language,
        selectedDescriptionLanguage:language, quickvintLanguagePreferenceTouched:true,
      }), {profile,language:polish ? "pl" : "en"});
      await context.route("https://jqloiovdwjaornnfvmyu.supabase.co/rest/v1/profiles**", route =>
        route.fulfill({json:profile}));
      await context.route("https://autolister.app/api/user/batch-capacity", route => {
        expect(route.request().headers().authorization).toMatch(/^Bearer /);
        return route.fulfill({json:{
          tier:profile.subscription_tier, allowed:credits>0, available:credits,
          // Simulate the old API flag on the last free listing too.
          requiresPaidBatch: !polish && available === 1,
          limits:polish ? {monthly:25} : {freeLifetime:5},
          ...(!credits ? {reason:unavailable ? "service_unavailable" : polish ? "monthly_limit" : "free_lifetime_limit"} : {}),
        }});
      });
    },
    generate:({route,requests}) => {
      expect(route.request().headers()["x-autolister-photo-mode"]).toBe("single-v1");
      expect(credits).toBeGreaterThan(0);
      credits--;
      return route.fulfill({json:{title:"Item "+requests.length,description:"Draft description",measurementAdvice:""}});
    },
  });
  try {
    const {controller:page, worker, requests, files} = flow;
    const savedBatch = () => worker.evaluate(async () =>
      (await chrome.storage.local.get("quickvintBatchRecovery")).quickvintBatchRecovery);
    const trigger = page.locator("#quickvint-batch-btn");
    await expect(trigger).toHaveAccessibleName(polish ? "Seria" : "Batch");
    await trigger.click();
    const modal = page.locator("#quickvint-batch-modal");
    await expect(modal.locator(".batch-gallery .batch-photo")).toHaveCount(total);
    for (let i=0; i<total; i++) {
      await modal.locator(".batch-gallery .batch-photo:not(.marked)").first().click();
      await modal.locator(".batch-mark-group").click();
    }
    const start = modal.locator(".batch-start");
    const label = polish ? "Utwórz pierwsze 2 z 3" : "Generate first "+available+" of "+total;
    const message = polish
      ? "Teraz możesz utworzyć 2 z 3 ofert. Pozostałe grupy zachowamy do wznowienia."
      : "Generate "+available+" of "+total+" now. The remaining group will stay in this batch.";
    await expect(start).toHaveText(label);
    await expect(modal.locator(".batch-capacity-note")).toHaveText(message);
    await confirmPartial(page,start,false,message);
    await expect(start).toBeEnabled();
    await expect(start).toHaveText(label);
    await expect(modal.locator(".batch-gallery .batch-photo.marked")).toHaveCount(total);
    expect(await savedBatch()).toBeFalsy();
    expect(requests.length).toBe(0);
    expect(credits).toBe(available);
    expect(flow.cleanup).toHaveLength(0);

    await confirmPartial(page,start,true,message);
    const plans = page.locator("#quickvint-toast.paywall.batch-checkout");
    if (!unavailable) {
      await expect(plans).toBeVisible({timeout:30000});
      await expect(plans.locator(".al-interval")).toHaveCount(polish ? 0 : 3);
      await expect(plans.locator(".al-checkout-field")).toHaveCount(0);
      expect(credits).toBe(0);
      expect((await savedBatch()).completedCount).toBe(available);
      await plans.locator(".paywall-close").click();
      await trigger.click();
    }
    const resume = modal.locator("[data-batch-resume]");
    await expect(resume).toHaveText(polish ? "Wznów (1)" : "Resume 1 remaining",{timeout:30000});
    await expect(modal.locator(".batch-status")).toHaveText(polish
      ? "Brak kredytów. Twoje oferty są zapisane." : "Out of credits. Your batch is saved.");
    await expect(page.locator("#quickvint-toast.paywall")).toBeHidden();
    expect(credits).toBe(0);
    expect(requests.map(r => r.body.imageUrls)).toEqual(files.slice(0,available).map(file => [file.url]));
    const saved = await savedBatch();
    expect(saved).toMatchObject({ownerId:"test-user",status:"paused",completedCount:available});
    expect(saved.groups.map(group => group[0].url)).toEqual(files.map(file => file.url));
    expect(flow.cleanup).toHaveLength(0);
    const tabs = flow.context.pages().filter(tab => tab!==page && tab.url().includes("/items/new"));
    expect(tabs.length).toBe(available);
    for (const tab of tabs) {
      await expect(tab.locator("#quickvint-batch-tab-status")).toContainText(polish
        ? "Wstrzymano. Brak kredytów." : "Batch paused. Out of credits.");
      await expect(tab.locator('[role="alertdialog"], #quickvint-toast.paywall, [data-follow]')).toHaveCount(0);
    }
    await tabs.at(-1).getByRole("button",{name:polish ? "Wróć do listy" : "Back to batch"}).click();
    await expect.poll(() => page.evaluate(() => document.visibilityState)).toBe("visible");
    await expect(resume).toBeEnabled();
    await expect(page.locator("#quickvint-toast.paywall")).toBeHidden();
    if (!polish) return;

    await resume.click();
    await expect(plans).toBeVisible();
    expect(requests.length).toBe(available);
    await plans.locator(".paywall-close").click();
    await page.reload();
    await expect(modal.locator(".batch-title")).toHaveText("Oferty wstrzymane");
    await expect(modal.locator(".batch-subtitle")).toHaveText("2/3 gotowe");
    await expect(resume).toHaveText("Wznów (1)");
    expect((await savedBatch()).batchId).toBe(saved.batchId);
    credits = 1;
    await resume.click();
    await expect(modal.locator(".batch-title")).toHaveText("Oferty do sprawdzenia",{timeout:15000});
    await expect(modal.locator(".batch-subtitle")).toHaveText("3/3 gotowe");
    await expect(modal.getByRole("button",{name:"Sprawdź ofertę 3"})).toBeVisible();
    await expect(modal.locator(".batch-dismiss")).toHaveText("Gotowe");
    await expect.poll(() => flow.cleanup.length).toBe(1);
    expect(requests.map(r => r.body.imageUrls)).toEqual(files.map(file => [file.url]));
    expect(flow.commits.size).toBe(total);
    expect(credits).toBe(0);
  } finally { await flow.close(); }
});

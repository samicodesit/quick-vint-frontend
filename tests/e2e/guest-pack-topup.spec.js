const { test, expect } = require("@playwright/test");
const { openBatchJourney, sendFromExtensionContent } = require("./batch-journey");
const fs = require("node:fs");
const path = require("node:path");

const site = process.env.AUTOLISTER_API_PATH;
const evidence = process.env.LISTING_TOUR_EVIDENCE;
const photos = [
  ["Cream jumper", path.resolve(__dirname, "../../images/quickvint-upload-single.jpg")],
  ["Clothing bundle", path.resolve(__dirname, "../../images/quickvint-upload-multiple.jpg")],
];
if (site) {
  for (const item of ["coat", "boots", "trainers"])
    photos.push([item, path.join(site, "public/generator-examples", item + ".jpg")]);
  for (const item of ["jeans", "dress", "book", "knitwear"])
    photos.push([item, path.join(site, "public/home-listings/optimized", item + "-360.webp")]);
}
const items = Array.from({length:20}, (_, index) => {
  const [name, photo] = photos[index % photos.length];
  return {title:name[0].toUpperCase() + name.slice(1) + " " + (index + 1), photo};
});

async function styleListing(page) {
  if (!evidence) return;
  await page.addStyleTag({content:`
    body{background:white;padding:24px 12px;color:#172126;font:14px Arial,sans-serif}
    main{max-width:560px;padding:0}
    input,textarea{border:1px solid #bac2c5;border-radius:4px;padding:12px;font:16px Arial;min-height:44px}
    textarea{min-height:126px}
    [data-testid=media-upload-grid]{border:1px solid #e2e5e7;border-radius:4px;height:176px;margin-bottom:44px;position:relative;padding:16px}
    [data-testid=media-upload-grid]:not(:has(img)):before{content:"Upload photos";color:#007f87;border:1px solid #007f87;padding:12px 20px;border-radius:4px;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}
    [data-testid=add-photos-input]{opacity:0;position:absolute;inset:0;width:100%;height:100%}
    .photo-box{border:0;width:112px;height:142px}
    .photo-box img{border-radius:6px}
    main h2{font-size:16px;min-height:40px;display:flex;align-items:center}
  `});
  await page.evaluate(() => {
    const main = document.querySelector("main");
    const section = document.createElement("section");
    section.innerHTML = "<h2>Photos</h2>";
    section.append(document.querySelector("#quickvint-photo-tools"),document.querySelector("[data-testid=media-upload-grid]"));
    main.prepend(section);
    section.insertAdjacentHTML("afterend", "<h2>About your item</h2>");
    dispatchEvent(new Event("resize"));
  });
}

async function capture(page, name) {
  if (!evidence) return;
  fs.mkdirSync(evidence, {recursive:true});
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({path:path.join(evidence,name+".png"), animations:"disabled"});
}

async function checkoutReturn(popup, worker, sessionId) {
  const id = new URL(worker.url()).hostname;
  // The standalone extension suite can still exercise the external message
  // when the companion web checkout is not present.
  const html = site
    ? fs.readFileSync(path.join(site,"src/pages/success.html"),"utf8").replace("mommklhpammnlojjobejddmidmdcalcl", id)
    : `<script>chrome.runtime.sendMessage("${id}",{type:"GUEST_CHECKOUT_RETURN",sessionId:"${sessionId}"},
        reply => { if (reply?.ok) window.close() });</script>`;
  await popup.route("https://autolister.app/**", route => {
    const url = new URL(route.request().url());
    if (url.pathname === "/success") return route.fulfill({contentType:"text/html",body:html});
    if (url.pathname === "/api/stripe/verify-session")
      return route.fulfill({json:{valid:true,guest_checkout:true,fulfilled:false}});
    return route.abort();
  });
  const closed = popup.waitForEvent("close",{timeout:10000});
  await popup.goto("https://autolister.app/success?session_id="+sessionId,{waitUntil:"commit"});
  await closed;
}

for (const topup of ["pack","subscription"]) test("guest phone batch runs 1 free, 10 paid and 9 more after a "+topup+" top-up", async () => {
  test.setTimeout(180000);
  const user = {id:"paid-browser", is_anonymous:true, aud:"authenticated", role:"authenticated"};
  const exp = Math.floor(Date.now()/1000)+3600;
  const token = [{alg:"HS256",typ:"JWT"},{sub:user.id,exp,is_anonymous:true}].map(obj =>
    Buffer.from(JSON.stringify(obj)).toString("base64url")).join(".")+".local-signature";
  const bearer = "Bearer "+token;
  const payments = [];
  let credits = 0, signups = 0, free = 0, deviceKey, subscribed = false;
  const sandboxCheckout = topup === "subscription";
  const flow = await openBatchJourney({
    sandboxCheckout, session:{}, photoPaths:items.map(item => item.photo),
    generate:({route, request, requests}) => {
      expect(route.request().headers().authorization).toBe(bearer);
      expect(credits).toBeGreaterThan(0);
      const index = requests.length;
      expect(request.body.imageUrls).toEqual([flow.files[index].url]);
      credits--;
      return route.fulfill({json:{title:items[index].title, description:"Draft for item "+(index+1), measurementAdvice:""}});
    },
  });
  try {
    const {context, worker, controller:page, requests, files} = flow;
    expect(new URL(worker.url()).hostname === "mommklhpammnlojjobejddmidmdcalcl").toBe(!sandboxCheckout);
    await page.setViewportSize({width:1366,height:768});
    await styleListing(page);
    await context.route("https://jqloiovdwjaornnfvmyu.supabase.co/auth/v1/signup**", route => {
      expect(payments[0].paid).toBe(true);
      expect(route.request().postDataJSON().email).toBeUndefined();
      signups++;
      return route.fulfill({json:{user,access_token:token,refresh_token:"fixture-refresh",expires_at:exp,expires_in:3600,token_type:"bearer"}});
    });
    await context.route("https://jqloiovdwjaornnfvmyu.supabase.co/rest/v1/profiles**", route =>
      route.fulfill({json:subscribed
        ? {subscription_status:"active",subscription_tier:"starter",api_calls_this_month:25-credits,pack_credits:0}
        : {subscription_status:"inactive",subscription_tier:"free",api_calls_this_month:0,pack_credits:credits}}));
    await context.route("https://autolister.app/api/user/batch-capacity", route => {
      expect(route.request().headers().authorization).toBe(bearer);
      return route.fulfill({json:{allowed:credits>0,available:credits,tier:subscribed?"starter":"free",requiresPaidBatch:false}});
    });
    await context.route("https://autolister.app/api/phone-upload**", route => {
      const query = new URL(route.request().url()).searchParams;
      if (query.get("action") === "guest-open") {
        expect(query.get("mode")).toBe("batch");
        expect(route.request().headers().authorization).toBeUndefined();
        return route.fulfill({status:201,json:{success:true,v:2,status:"open",sessionId:query.get("sessionId")}});
      }
      if (payments[0]?.claimed && !query.has("action"))
        return route.fulfill({headers:{"access-control-allow-origin":"*"},
          json:{files:files.slice(1).map((file,order)=>({...file,order}))}});
      return route.fallback();
    });
    await context.route("https://autolister.app/api/first-draft", route => {
      const request = route.request(), payload = request.postDataJSON();
      if (payload.receipt) return route.fulfill({json:{claimed:true}});
      expect(request.headers().authorization).toBeUndefined();
      expect(payload.photos.length).toBe(1);
      free++;
      return route.fulfill({json:{title:items[0].title,description:"Cream ribbed jumper.",
        receipt:"123e4567-e89b-42d3-a456-426614174056"}});
    });
    await context.route("https://autolister.app/api/stripe/guest-checkout", route => {
      const request = route.request(), auth = request.headers().authorization, body = request.postDataJSON();
      if (body.action === "start" || body.action === "topup") {
        const subscription = body.action === "topup" && topup === "subscription";
        if (subscription) {
          expect(body).toMatchObject({checkoutType:"subscription",tier:"starter",interval:"monthly"});
          expect(body.packId).toBeUndefined();
        } else {
          expect(body).toMatchObject({checkoutType:"credit_pack",packId:"credits_10"});
          expect(body.interval).toBeUndefined();
        }
        expect(body.requestId).toMatch(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
        expect(credits).toBe(0);
        if (body.action === "start") {
          expect(payments.length).toBe(0);
          expect(auth).toBeUndefined();
          expect(body.email).toBe("buyer@example.com");
          expect(body.deviceKey).toMatch(/^[a-f0-9]{64}$/);
          deviceKey = body.deviceKey;
        } else {
          expect(payments.length).toBe(1);
          expect(auth).toBe(bearer);
          expect(body.email).toBeUndefined();
          expect(body.previousSessionId).toBe(payments[0].sessionId);
          expect(body.deviceKey).toBe(deviceKey);
          expect(body.requestId).not.toBe(payments[0].requestId);
        }
        const sessionId = (sandboxCheckout ? "cs_test_pack" : "cs_live_pack")+(payments.length+1);
        payments.push({sessionId,requestId:body.requestId,subscription,paid:false,claimed:false,polls:0});
        return route.fulfill({json:{sessionId,url:"https://checkout.stripe.com/c/pay/"+sessionId}});
      }
      const payment = payments.find(p => p.sessionId === body.sessionId);
      expect(payment).toBeDefined();
      if (body.action === "status") {
        payment.polls++;
        return route.fulfill({json:{paid:payment.paid,expired:false,claimed:payment.claimed}});
      }
      expect(body.action).toBe("claim");
      expect(auth).toBe(bearer);
      expect(body.deviceKey).toBe(deviceKey);
      expect(payment.paid).toBe(true);
      expect(payment.claimed).toBe(false);
      payment.claimed = true;
      subscribed = payment.subscription;
      credits += subscribed ? 25 : 10;
      return route.fulfill({json:{claimed:true}});
    });
    await context.route("https://checkout.stripe.com/**", route => route.fulfill({body:"Local checkout fixture"}));

    await page.locator("#quickvint-batch-btn").click();
    const modal = page.locator("#quickvint-batch-modal");
    await expect(modal.locator(".batch-gallery .batch-photo")).toHaveCount(20);
    for (let i=0; i<items.length; i++) {
      await modal.locator(".batch-gallery .batch-photo:not(.marked)").first().click();
      await modal.locator(".batch-mark-group").click();
    }
    await expect(modal.locator(".batch-start")).toHaveText("Try free");
    await modal.locator(".batch-start").click();

    const plans = page.locator("#quickvint-toast.paywall");
    const reloadController = async () => {
      await page.reload();
      await expect(page.locator("#quickvint-batch-btn")).toBeVisible();
      await styleListing(page);
    };
    const expectConfirming = async () => {
      const status = plans.getByRole("status");
      await expect(status).toHaveText("Confirming payment…");
      await expect(status).toBeVisible();
      await expect(plans.locator(".seller-submit:enabled,.al-checkout-field")).toHaveCount(0);
    };
    const popups = [];
    page.on("popup", popup => popups.push(popup));
    for (const [index, remaining] of [19,9].entries()) {
      await expect(plans).toContainText("Continue with "+remaining+" more items",{timeout:index ? 75000 : 15000});
      await expect(page.getByTestId("title--input")).toHaveValue(items[0].title);
      expect(free).toBe(1);
      expect(requests.length).toBe(index*10);
      expect(credits).toBe(0);
      const packTab = plans.locator(".al-interval[value=once]");
      if (!sandboxCheckout) {
        if (index) await expect(plans.locator(".al-interval")).toHaveCount(0);
        else await expect(packTab).toHaveAttribute("aria-pressed","true");
        await expect(plans.locator(".seller-submit")).toHaveAccessibleName(/10 credits/);
      } else if (index) {
        await expect(packTab).toHaveAttribute("aria-pressed","true");
        await plans.locator(".al-interval[value=monthly]").click();
      } else await packTab.click();
      if (!index) {
        const preview = await sendFromExtensionContent(context,page,{type:"BATCH_PREVIEW_LOAD",ownerId:null});
        expect(preview.groups.map(group => group.map(photo => photo.name))).toEqual(
          files.slice(1).map((_,i) => ["photo-"+(i+1)+".jpg"]));
        const field = plans.frameLocator(".al-checkout-field").getByRole("textbox");
        await expect(field).toBeVisible();
        if (topup === "pack") await capture(page,"first-pack-plans");
        for (const invalid of ["","missing-at-sign"]) {
          await field.fill(invalid);
          await plans.locator(".seller-submit").click();
          await expect(plans.getByRole("alert")).toContainText("valid email");
          expect(popups.length).toBe(0);
          expect(payments.length).toBe(0);
        }
        await field.fill("buyer@example.com");
        await expect(plans.getByRole("alert")).toHaveCount(0);
      } else {
        await expect(plans.locator(".al-checkout-field,input[type=email]")).toHaveCount(0);
        await capture(page,"topup-"+topup+"-plans");
      }
      const [popup] = await Promise.all([page.waitForEvent("popup"), plans.locator(".seller-submit").dblclick()]);
      await expect(popup).toHaveURL(/checkout\.stripe\.com/);
      expect(payments.length).toBe(index+1);
      const payment = payments[index];
      if (index && topup === "pack") await reloadController();
      const polls = payment.polls;
      await checkoutReturn(popup, worker, payment.sessionId);
      // The success redirect precedes the webhook. No draft may start on a redirect alone.
      await expectConfirming();
      if (index && topup === "pack") {
        await reloadController();
        await expectConfirming();
      }
      if (index) await capture(page,"topup-"+topup+"-confirming");
      await expect.poll(() => payment.polls).toBeGreaterThan(polls);
      expect(requests.length).toBe(index*10);
      expect(payment.claimed).toBe(false);
      expect(signups).toBe(index);
      payment.paid = true;
      await expect.poll(() => payment.claimed,{timeout:15000}).toBe(true);
      expect(signups).toBe(1);
      await expect.poll(() => requests.length,{timeout:20000}).toBeGreaterThan(index*10);
    }

    await expect(modal.locator(".batch-title")).toHaveText("Drafts ready to review",{timeout:75000});
    await expect(modal.locator(".batch-subtitle")).toHaveText("20/20 ready");
    const labels = files.slice(1).map((_,i) => "Listing "+(i+2));
    // The local host fixture does not restore its unsaved fields across a reload.
    if (topup === "subscription") {
      labels.unshift("Listing 1");
      await expect(page.getByTestId("title--input")).toHaveValue(items[0].title);
    }
    await expect(modal.locator(".batch-progress-meta strong")).toHaveText(labels);
    await page.bringToFront();
    await capture(page,"topup-"+topup+"-ready");
    const tabs = context.pages().filter(tab => tab!==page && tab.url().includes("/items/new"));
    expect(tabs.length).toBe(19);
    for (const [i, tab] of tabs.entries()) {
      await expect(tab.getByTestId("title--input")).toHaveValue(items[i+1].title);
      await expect(tab.locator("#quickvint-batch-tab-status")).toContainText("Listing "+(i+2)+" of 20");
    }
    expect(requests.map(r => r.body.imageUrls)).toEqual(files.slice(1).map(file => [file.url]));
    expect(new Set(requests.map(r => r.id)).size).toBe(19);
    expect(free).toBe(1);
    expect(popups.length).toBe(2);
    expect(payments.length).toBe(2);
    expect(signups).toBe(1);
    expect(flow.events.some(e => e.event.startsWith("signin_"))).toBe(false);
    expect(await worker.evaluate(async () => (await chrome.storage.local.get("supabaseSession")).supabaseSession.user.id)).toBe(user.id);
    expect(await sendFromExtensionContent(context,page,{type:"GET_BATCH_CAPACITY"})).toMatchObject({
      ok:true, capacity:{allowed:true,available:topup === "pack" ? 1 : 16},
    });
  } finally { await flow.close(); }
});

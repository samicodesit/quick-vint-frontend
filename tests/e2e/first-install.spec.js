const { chromium, expect, test } = require("@playwright/test");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const https = require("node:https");
const path = require("node:path");

const cases = [
  { title: "first install without any Vinted tab leads directly to a free listing" },
  { title: "install opens one local-market create tab and leaves the seller's draft intact", existing:true },
  { title: "second listing waits for manual Generate after guest checkout and uses the new native photo", second:true },
];
for (const {title, existing, second} of cases) test(title, async ({}, info) => {
  const extension = path.resolve(process.env.AUTOLISTER_EXTENSION_PATH || path.join(__dirname, "../.."));
  const fixture = fs.readFileSync(path.join(__dirname, "../fixtures/vinted-listing-current.html"), "utf8")
    .replace("</body>", `<script>
      const photo = document.querySelector(".photo-box");
      photo.remove();
      document.querySelector("#native-photo-input").onchange = e => {
        photo.querySelector("img").src = URL.createObjectURL(e.target.files[0]);
        document.querySelector(".native-photo-upload").before(photo);
      };
      document.querySelector(".native-footer").onclick = () => window.posted = true;
    </script></body>`);
  const key = info.outputPath("key.pem");
  const cert = info.outputPath("cert.pem");
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
    "-subj", "/CN=www.vinted.be", "-keyout", key, "-out", cert], { stdio: "ignore" });
  // tabs.create may navigate before Playwright has attached routes to the tab.
  const visits = [];
  const server = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) },
    (request, response) => {
      if (request.headers["sec-fetch-dest"] === "document") visits.push(request.url);
      response.writeHead(200, { "Content-Type": "text/html" });
      response.end(fixture);
    });
  fs.unlinkSync(key);
  fs.unlinkSync(cert);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  let context;
  try {
    // Load the real unpacked extension only after opening the seller's pages.
    context = await chromium.launchPersistentContext("", {
      channel: "chromium", headless: true, ignoreDefaultArgs: ["--disable-extensions"],
      locale: "en-US", env: {...process.env, TZ:"Europe/London"},
      viewport:second ? {width:1366,height:768} : {width:1024,height:900},
      args: ["--enable-unsafe-extension-debugging", "--ignore-certificate-errors", "--no-proxy-server",
        `--host-resolver-rules=MAP www.vinted.be 127.0.0.1:${server.address().port}, MAP www.vinted.co.uk 127.0.0.1:${server.address().port}, MAP * ~NOTFOUND`],
    });
    const pricing = context.pages()[0];
    if (process.env.AUTOLISTER_API_PATH) {
      await context.route("https://flagcdn.com/w40/gb.png", route => route.fulfill({
        path: path.join(process.env.AUTOLISTER_API_PATH,"public/app/flags/gb.svg"),
        contentType:"image/svg+xml",
      }));
    }
    await pricing.route("https://autolister.app/pricing", route => route.fulfill({
      contentType: "text/html", body: "<body>Pricing</body>",
    }));
    await pricing.goto("https://autolister.app/pricing");
    const listingUrl = existing ? "https://www.vinted.be/items/new" : "https://www.vinted.co.uk/items/new";
    const draft = existing ? await context.newPage() : null;
    if (draft) {
      await draft.goto(listingUrl + "?draft=23");
      await draft.getByTestId("title--input").fill("Handwritten seller title");
    }

    const cdp = await context.browser().newBrowserCDPSession();
    const [landing, { id }] = await Promise.all([
      context.waitForEvent("page"),
      cdp.send("Extensions.loadUnpacked", { path: extension }),
    ]);
    await expect(landing).toHaveURL(listingUrl);
    await expect(landing.locator("#quickvint-gen-btn")).toContainText("Free draft");
    const hint = landing.locator("#quickvint-listing-tour");
    await expect(hint.locator("strong")).toHaveText("Add photos");
    // This first-slot picker sits immediately below the hint. Only the
    // Phone/Batch controls have room for an arrow. The picker must stay usable.
    await expect(landing.locator(".al-hint-arrows path")).toHaveCount(1);
    await landing.locator(".native-photo-upload").click({trial:true});
    await expect(landing.locator(".al-tour-spotlight")).toHaveCount(0);
    await expect(landing.locator("#quickvint-phone-btn")).toHaveAccessibleName("Phone");
    await expect(landing.locator("#quickvint-batch-btn")).toHaveAccessibleName("Batch");
    await expect(hint.getByRole("button",{name:"Next"})).toHaveCount(0);
    if (second) {
      await secondListing({context, landing, listingUrl, extension, id});
      expect(visits).toEqual(["/items/new", "/items/new", "/items/new"]);
      return;
    }
    if (!draft) {
      expect(context.pages().map(page => page.url())).toEqual(["https://autolister.app/pricing",listingUrl]);
      const evidence = process.env.LISTING_TOUR_EVIDENCE;
      const tour = landing.locator("#quickvint-listing-tour");
      const capture = async (step) => {
        if (!evidence) return;
        fs.mkdirSync(evidence,{recursive:true});
        for (const width of [1366]) {
          await landing.setViewportSize({width,height:768});
          await landing.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations === 1).map(a => a.finished.catch(()=>{}))));
          await landing.evaluate(async () => {
            await document.fonts.ready;
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          });
          await landing.screenshot({path:path.join(evidence,"install-"+step+"-"+width+".png")});
        }
      };
      const cue = landing.locator("#quickvint-phone-btn");
      await expect(cue).toHaveCSS("animation-name","al-button-cue");
      await landing.emulateMedia({reducedMotion:"reduce"});
      await expect(cue).toHaveCSS("animation-name","none");
      await landing.emulateMedia({reducedMotion:"no-preference"});
      await capture("photos");
      const payloads = [];
      await context.route("https://autolister.app/api/first-draft", route => {
        payloads.push(route.request().postDataJSON());
        return route.fulfill({json:{receipt:"123e4567-e89b-42d3-a456-426614174051",
          title:"Olive jacket",description:"Green field jacket with four pockets."}});
      });
      await context.route("https://autolister.app/api/phone-upload**", route => {
        const query = new URL(route.request().url()).searchParams;
        if (query.get("action") === "guest-open") {
          expect(query.get("mode")).toBe("batch");
          return route.fulfill({status:201,json:{v:2,sessionId:query.get("sessionId"),status:"open"}});
        }
        return route.fulfill({json:{v:2,status:"open",count:0,files:[]}});
      });
      const batch = landing.locator("#quickvint-batch-btn");
      await batch.click();
      await expect(tour).toBeHidden();
      await expect(landing.locator(".batch-subtitle")).toContainText("First item free");
      await expect(landing.locator(".batch-qr img")).toBeVisible();
      await capture("batch");
      await landing.keyboard.press("Escape");
      await expect(batch).toBeFocused();
      const [picker] = await Promise.all([landing.waitForEvent("filechooser"),landing.locator(".native-photo-upload").click()]);
      await picker.setFiles(process.env.FIRST_DRAFT_QA_PHOTO || path.join(extension,"images/user-model-female.webp"));
      await expect(landing.locator(".photo-box img")).toBeVisible();
      await expect(hint).toHaveClass(/al-generate-hint/);
      await expect(landing.locator("#quickvint-gen-btn")).toHaveClass(/al-cued/);
      await expect(landing.locator(".al-hint-arrows path")).toHaveCount(1);
      await expect(landing.locator("#quickvint-gen-btn")).toHaveCSS("animation-name","al-button-cue");
      await capture("generate");
      expect(payloads).toHaveLength(0);
      await landing.locator("#quickvint-gen-btn").click();
      await expect(hint).toBeHidden();
      await expect(landing.getByTestId("title--input")).toHaveValue("Olive jacket");
      await expect(landing.getByTestId("description--input")).toHaveValue("Green field jacket with four pockets.");
      expect(payloads).toHaveLength(1);
      await expect(landing.locator(".al-guest-result")).toHaveCount(0);
      await landing.getByTestId("description--input").evaluate(el=>el.scrollIntoView({block:"center"}));
      await capture("draft");
      expect(payloads[0]).toMatchObject({language:"en",preferences:{includeFront:false,titleLanguage:"en"}});
      expect(await landing.evaluate(() => Boolean(window.posted))).toBe(false);
      expect(visits).toEqual(["/items/new"]);
      return;
    }
    const [nativePicker] = await Promise.all([landing.waitForEvent("filechooser"),landing.locator(".native-photo-upload").click()]);
    await nativePicker.setFiles(process.env.FIRST_DRAFT_QA_PHOTO || path.join(extension,"images/user-model-female.webp"));
    await expect(hint).toHaveClass(/al-generate-hint/);
    // A compact toolbar still fits below a 390px grid. Model a taller
    // gallery and verify the actual offscreen precondition for the jump.
    await landing.addStyleTag({content:'[data-testid="media-upload-grid"] {min-height:100vh}'});
    await landing.setViewportSize({width:1366,height:768});
    const generate = landing.locator("#quickvint-gen-btn");
    await expect(generate).not.toBeInViewport();
    await expect(hint.locator(".al-hint-jump")).toBeVisible();
    await expect(hint.locator(".al-hint-jump")).toHaveText("Go to Generate");
    if (process.env.LISTING_TOUR_EVIDENCE) {
      fs.mkdirSync(process.env.LISTING_TOUR_EVIDENCE,{recursive:true});
      await landing.screenshot({path:path.join(process.env.LISTING_TOUR_EVIDENCE,"install-short.png")});
    }
    await hint.locator(".al-hint-jump").click();
    await expect(generate).toBeInViewport({ratio:1});
    await expect(generate).toBeFocused();
    await expect(landing.getByTestId("title--input")).toHaveValue("");
    await landing.keyboard.press("Escape");
    await expect(hint).toHaveCount(0);
    await expect(draft.getByTestId("title--input")).toHaveValue("Handwritten seller title");
    expect(visits).toEqual(["/items/new?draft=23", "/items/new"]);
    expect(context.pages().map(page => page.url())).toEqual([
      "https://autolister.app/pricing", listingUrl + "?draft=23", listingUrl,
    ]);

    await pricing.bringToFront();
    const firstTouch = {
      source: "google", medium: "search", campaign: "seller", content: null,
      capturedAt: new Date().toISOString(), referrerHost: null,
    };
    const captured = await pricing.evaluate(({ id, firstTouch }) =>
      chrome.runtime.sendMessage(id, { type: "CAPTURE_ATTRIBUTION", attribution: firstTouch }),
      { id, firstTouch });
    expect(captured).toEqual({ ok: true });
    const stored = await context.serviceWorkers()[0].evaluate(() =>
      chrome.storage.local.get("autolister.first_touch.v1"));
    expect(stored["autolister.first_touch.v1"]).toEqual({ attribution: firstTouch });
  } finally {
    await context?.close();
    server.close();
  }
});

async function uploadNative(page, filename) {
  const [picker] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.locator(".native-photo-upload").click(),
  ]);
  await picker.setFiles(filename);
  const image = page.locator(".photo-box img");
  await expect(image).toBeVisible();
  await image.evaluate(img => img.decode());
  return image.getAttribute("src");
}

async function secondListing({context, landing, listingUrl, extension, id}) {
  expect(id).toBe("mommklhpammnlojjobejddmidmdcalcl");
  const sessionId = "cs_live_local";
  const storedPhoto = {name:"000000-manual.jpg",path:"fixture/000000-manual.jpg",url:"https://storage.test/manual.jpg",order:0};
  const first = {title:"Olive jacket", description:"Green field jacket with four pockets."};
  const second = {title:"Cream ribbed jumper", description:"Cream ribbed jumper with a crew neck and long sleeves."};
  const receipt = "123e4567-e89b-42d3-a456-426614174051";
  const user = {id:"paid-browser", is_anonymous:true, aud:"authenticated", role:"authenticated"};
  const exp = Math.floor(Date.now()/1000)+3600;
  const token = [{alg:"HS256",typ:"JWT"},{sub:user.id,exp,is_anonymous:true}].map(obj =>
    Buffer.from(JSON.stringify(obj)).toString("base64url")).join(".")+".local-signature";
  const calls = [];
  let deviceKey, paid = false, claimed = false, expectedPhoto;
  await context.route("https://jqloiovdwjaornnfvmyu.supabase.co/**", route => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === "/auth/v1/signup") {
      expect(paid).toBe(true);
      expect(route.request().postDataJSON().email).toBeUndefined();
      calls.push("anonymous");
      return route.fulfill({json:{user,access_token:token,refresh_token:"fixture-refresh",expires_at:exp,expires_in:3600,token_type:"bearer"}});
    }
    if (pathname === "/auth/v1/user") return route.fulfill({json:user});
    if (pathname === "/rest/v1/profiles") return route.fulfill({json:{
      subscription_status:"inactive", subscription_tier:"free", api_calls_this_month:0, pack_credits:claimed ? 10 : 0,
    }});
    if (pathname === "/rest/v1/rate_limits") return route.fulfill({json:{count:0}});
    return route.abort();
  });
  await context.route("https://autolister.app/api/**", route => {
    const request = route.request(), pathname = new URL(request.url()).pathname;
    const auth = request.headers().authorization;
    if (pathname === "/api/phone-upload") {
      if (new URL(request.url()).searchParams.get("action") === "cleanup") return route.fulfill({status:204});
      return route.fulfill({json:{success:true, count:1,expectedCount:1,complete:true,files:[storedPhoto]}});
    }
    if (pathname === "/api/first-draft") {
      const body = request.postDataJSON();
      if (body.receipt) {
        expect(body.receipt).toBe(receipt);
        return route.fulfill({json:{claimed:true}});
      }
      expect(auth).toBeUndefined();
      expect(body.photos.length).toBe(1);
      calls.push("free");
      return route.fulfill({json:{...first,receipt}});
    }
    if (pathname === "/api/stripe/guest-checkout") {
      const body = request.postDataJSON();
      if (body.action === "start") {
        expect(auth).toBeUndefined();
        expect(body).not.toHaveProperty("email");
        expect(body.draftReceipt).toBe(receipt);
        expect(body.direct).toBe(true);
        expect(body.deviceKey).toMatch(/^[a-f0-9]{64}$/);
        expect(body).toMatchObject({checkoutType:"credit_pack",packId:"credits_10"});
        deviceKey = body.deviceKey;
        calls.push("checkout");
        return route.fulfill({json:{url:"https://checkout.stripe.com/c/pay/"+sessionId,sessionId}});
      }
      expect(body.sessionId).toBe(sessionId);
      if (body.action === "status") return route.fulfill({json:{paid,expired:false,claimed}});
      expect(body.action).toBe("claim");
      expect(paid).toBe(true);
      expect(auth).toBe("Bearer "+token);
      expect(body.deviceKey).toBe(deviceKey);
      calls.push("claim");
      claimed = true;
      return route.fulfill({json:{claimed:true,checkoutEmail:"seller@example.com"}});
    }
    if (pathname === "/api/generate") {
      calls.push("generate");
      expect(claimed).toBe(true);
      expect(auth).toBe("Bearer "+token);
      const photos = request.postDataJSON().imageUrls;
      expect(photos.length).toBe(1);
      expect(photos[0] === expectedPhoto, "paid request uses the current native upload").toBe(true);
      return route.fulfill({json:{...second,measurementAdvice:""}});
    }
    if (pathname === "/api/events/track") return route.fulfill({status:204});
    if (pathname === "/api/user/batch-capacity")
      return route.fulfill({json:{allowed:claimed,available:claimed ? 10 : 0,tier:"free",requiresPaidBatch:false}});
    if (pathname.startsWith("/api/user")) return route.fulfill({json:{}});
    return route.abort();
  });
  await context.route("https://checkout.stripe.com/**", route => route.fulfill({body:"Local checkout fixture"}));

  const firstSrc = await uploadNative(landing, process.env.FIRST_DRAFT_QA_PHOTO || path.join(extension,"images/user-model-female.webp"));
  await landing.locator("#quickvint-gen-btn").click();
  await expect(landing.getByTestId("title--input")).toHaveValue(first.title);
  await expect(landing.getByTestId("description--input")).toHaveValue(first.description);

  const page = await context.newPage();
  await page.goto(listingUrl);
  const generate = page.locator("#quickvint-gen-btn");
  await expect(generate).toBeVisible();
  await expect(generate).not.toContainText("Free draft");
  const secondSrc = await uploadNative(page, path.join(extension,"images/quickvint-upload-single.jpg"));
  // Compare the entire JPEG against Chrome's encoding of this particular upload.
  expectedPhoto = await page.locator(".photo-box img").evaluate(img => {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d").drawImage(img, 0, 0);
    return canvas.toDataURL("image/jpeg", .8);
  });
  const capture = async name => {
    const evidence = process.env.LISTING_TOUR_EVIDENCE;
    if (!evidence) return;
    fs.mkdirSync(evidence, {recursive:true});
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({path:path.join(evidence,"second-"+name+".png"),animations:"disabled"});
  };
  await generate.click();
  const plans = page.locator("#quickvint-toast.paywall");
  await expect(plans.locator("iframe,input")).toHaveCount(0);
  await expect(plans.locator(".seller-submit")).toBeVisible();
  await capture("paywall");
  expect(calls).toEqual(["free"]);
  const [popup] = await Promise.all([page.waitForEvent("popup"),plans.locator(".seller-submit").click()]);
  await expect(popup).toHaveURL(/checkout.stripe.com/);
  expect(calls).toEqual(["free","checkout"]);
  const title = page.getByTestId("title--input"), description = page.getByTestId("description--input");
  paid = true;
  const site = process.env.AUTOLISTER_API_PATH;
  if (site) {
    const success = fs.readFileSync(path.join(site,"src/pages/success.html"),"utf8")
      .replace("mommklhpammnlojjobejddmidmdcalcl",id);
    await popup.route("https://autolister.app/**", route => {
      const url = new URL(route.request().url());
      if (url.pathname === "/success") return route.fulfill({contentType:"text/html",body:success});
      if (url.pathname === "/api/stripe/verify-session")
        return route.fulfill({json:{valid:true,guest_checkout:true,fulfilled:false}});
      return route.abort();
    });
    const closed = popup.waitForEvent("close",{timeout:10000});
    await popup.goto("https://autolister.app/success?session_id="+sessionId,{waitUntil:"commit"});
    await closed;
  } else {
    await popup.close();
    await page.bringToFront();
  }
  await expect.poll(() => claimed,{timeout:15000}).toBe(true);
  await expect(plans).toBeHidden();
  await expect(page.locator("#quickvint-toast")).toContainText("Click Generate");
  await expect(generate).toBeEnabled();
  await expect(title).toHaveValue("");
  await expect(description).toHaveValue("");
  expect(calls).toEqual(["free","checkout","anonymous","claim"]);
  await generate.click();
  await expect(title).toHaveValue(second.title);
  await expect(description).toHaveValue(second.description);
  if (process.env.LISTING_TOUR_EVIDENCE) {
    await expect(page.locator("#quickvint-toast")).toBeHidden();
    await page.locator(".photo-section").evaluate(el => window.scrollBy(0,el.getBoundingClientRect().top-24));
    await capture("result");
  }
  await expect(landing.getByTestId("title--input")).toHaveValue(first.title);
  await expect(landing.getByTestId("description--input")).toHaveValue(first.description);
  await expect(landing.locator(".photo-box img")).toHaveAttribute("src",firstSrc);
  await expect(page.locator(".photo-box img")).toHaveAttribute("src",secondSrc);
  for (const tab of [landing,page]) expect(await tab.evaluate(() => Boolean(window.posted))).toBe(false);
  expect(calls).toEqual(["free","checkout","anonymous","claim","generate"]);
  const account = await context.newPage();
  await account.goto("chrome-extension://"+id+"/popup.html");
  await expect(account.locator("#userEmail")).toHaveText("seller@example.com");
  await expect(account.locator("#planName")).toHaveText("Credit pack");
  await expect(account.locator("#monthlyCallsUsed")).toHaveText("10");
  await expect(account.locator("#dailyProgressBar")).toBeHidden();
  await expect(account.locator("#emailInput")).toBeHidden();
  await account.close();

  const fresh = await context.newPage();
  await fresh.goto(listingUrl);
  const action = fresh.locator("#quickvint-gen-btn");
  await expect(action).toContainText("Generate");
  expectedPhoto = storedPhoto.url;
  await uploadNative(fresh, path.join(extension,"images/quickvint-upload-single.jpg"));
  await action.click();
  await expect(fresh.getByTestId("title--input")).toHaveValue(second.title);
  expect(calls).toEqual(["free","checkout","anonymous","claim","generate","generate"]);
  expect(await fresh.evaluate(() => Boolean(window.posted))).toBe(false);
}

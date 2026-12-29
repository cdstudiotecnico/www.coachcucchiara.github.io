const assert = require("node:assert/strict");
const { chromium, devices } = require("playwright");
const base = process.env.SMOKE_URL || "http://127.0.0.1:4173";
const origin = new URL(base).origin;

const {plan,csv}=require("../js/pace-card.js");
let count=0;
for (const distance of [1,5,10,15,21.0975,30,42.195,50,73.43,100])
for (const target of [6213,12601,14400,25851,172799])
for (const mode of ["km1","km5","mi1","mi5"])
for (const basis of ["gun","net"])
for (const delay of [0,61,3600])
for (const strategy of [-4,-2,0,2,4]) {
  const race=plan({distance,target,mode,basis,delay,strategy});
  const mid=race.rows.find(x=>x.isHalf);
  assert.equal(race.rows.filter(x=>x.isHalf).length,1);
  assert.equal(mid.net,race.first);
  assert.equal(mid.delta,race.first-race.uniformHalf);
  assert.equal(race.first+race.second,race.net);
  assert.equal(race.rows.at(-1)[basis],target);
  assert.equal(race.rows.reduce((sum,x)=>sum+x.segment,0),race.net);
  assert.ok(race.rows.every(x=>x.segment>=0 && x.gun===x.net+delay && (strategy!==0 || x.delta===0)));
  const lines=csv(race).split("\r\n");
  assert.equal(+lines[race.rows.indexOf(mid)+1].split(";")[1],race.first);
  count++;
}
console.log(count+" race plans checked");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const blockedPosts = [];
  try {
    const context = await browser.newContext(devices["iPhone 13"]);
    await context.route("**/*", route => {
      const request = route.request();
      if (!["GET", "HEAD"].includes(request.method())) {
        blockedPosts.push(request.method());
        return route.abort();
      }
      return new URL(request.url()).origin === origin ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    await page.goto(base, { waitUntil: "load" });
    const panel = page.locator("#cd-consent");
    const reject = panel.getByRole("button", { name: "Rifiuta tutti" });
    await reject.click();
    assert.equal(await panel.isVisible(), false);
    await page.getByRole("button", { name: "Preferenze cookie" }).click();
    await panel.getByRole("checkbox", { name: /Misurazione pubblicitaria Google Ads/ }).waitFor();
    await reject.click();

    const menu = page.getByRole("button", { name: "Apri menu" });
    await menu.click();
    const open = page.getByRole("button", { name: "Chiudi menu" });
    assert.equal(await open.getAttribute("aria-expanded"), "true");
    const navigation = page.locator("#menu-coach");
    await navigation.getByRole("link", { name: "Metodo", exact: true }).click();
    await page.waitForURL(url => url.hash === "#works");
    assert.equal(await menu.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    const book = page.getByRole("link", { name: "Scopri il libro e le edizioni" });
    assert.equal(await book.getAttribute("href"), "libro.html");
    await page.locator("#intro").getByRole("link", { name: "Inizia il tuo percorso" }).click();
    await page.waitForURL(url => url.pathname === "/candidatura-coaching.html");
    await page.locator("#coachingForm #coaching-nome").waitFor();
    await page.locator("#coaching-peso").fill("70.5");
    assert.ok(await page.locator("#coaching-peso").evaluate(el=>el.validity.valid));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    // No form submission. Use a fresh local session to exercise a change in a second tab.
    await page.evaluate(() => localStorage.removeItem('cd_consent_v1'));
    await page.goto(new URL('/candidatura-coaching.html', base).href, { waitUntil: 'load' });
    const formCookies = page.locator('#cd-consent');
    await formCookies.waitFor({state:'visible'});
    const notice = formCookies.locator('a[href="privacy.html"]');
    assert.equal(await notice.getAttribute('target'), '_blank');
    assert.match(await notice.getAttribute('rel'), /noopener/);
    const oldDoc = await page.locator('form #coaching-nome').elementHandle();
    const otherPage = await context.newPage();
    await otherPage.goto(new URL('/privacy.html', base).href, {waitUntil:'load'});
    await otherPage.locator('#cd-consent [data-action="reject"]').click();
    await page.locator('#cd-consent[hidden]').waitFor({state:'attached', timeout:5000});
    assert.equal(await oldDoc.evaluate(el => el.isConnected), true, 'Form must stay open');
    await otherPage.close();
    await oldDoc.dispose();
    assert.equal(await page.locator("#coaching-altezza").getAttribute("step"), "any");
    assert.equal(await page.locator("#coachingForm [required]").count(), 24);

    await page.goto(base + "/libro.html", { waitUntil: "load" });
    const cover = page.locator(".hero-image img");
    assert.match(await cover.evaluate(img => img.currentSrc), /book-it-cover-\d+\.webp$/);
    assert.ok(await cover.evaluate(img => img.complete && img.naturalWidth > 0));
    for (const [file,lang] of [["libro","it"],["libro-fr","fr"],["libro-en","en"]]) {
      await page.goto(base+"/"+file+".html", {waitUntil:"load"});
      const data=JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
      assert.equal(data.inLanguage,lang);
      assert.equal(data.image,await page.locator('meta[property="og:image"]').getAttribute("content"));
      assert.ok(data.image.endsWith(await page.locator(".hero-image img").getAttribute("src")));
      assert.equal(await page.locator('a.amazon-button[href="#"]').count(),0);
      assert.equal(await page.locator('a.amazon-button[href^="https://"]').count(),5);
      assert.ok(await page.locator(".hero-image img").evaluate(img=>img.naturalWidth>0));
    }
    // Retired publication archive: verify no menu/sitemap entry or served page.
    await page.goto(base, { waitUntil: "load" });
    await page.getByRole("button", { name: "Apri menu" }).click();
    assert.equal(await page.locator('#menu-coach a[href*="pubblicazioni"]').count(),0);
    assert.equal(await page.locator("#menu-coach").getByRole("link", {name:"Pubblicazioni",exact:true}).count(),0);
    const retired=await page.request.get(base+"/pubblicazioni.html");
    assert.ok([404,410].includes(retired.status()),"Retired archive still served");
    const map=await page.request.get(base+"/sitemap.xml");
    assert.ok(map.ok());
    assert.ok(!(await map.text()).includes("/pubblicazioni.html"),"Retired archive in sitemap");
    await page.goto(base, { waitUntil: "load" });
    for (const width of [901,1024,1280,1440]) {
      await page.setViewportSize({width,height:900});
      assert.equal(await page.locator('#menu-coach a[href*="pubblicazioni"]').count(),0);
      const end=await page.locator("#menu-coach").getByRole("link",{name:"Contatti",exact:true}).boundingBox();
      assert.ok(end && end.x+end.width<=width,"Last menu link outside "+width+"px viewport");
    }
    await page.setViewportSize(devices["iPhone 13"].viewport);
    console.log("Retired archive: no navigation/sitemap link, URL absent, desktop menu intact");
    // Pace Card: dedicated page, mathematical scenarios and privacy-preserving outputs.
    await page.goto(base, { waitUntil: "load" });
    await page.getByRole("button", { name: "Apri menu" }).click();
    await page.locator("#menu-coach").getByRole("link", { name: "Pace Card", exact: true }).click();
    await page.waitForURL(url => url.pathname === "/pace-card.html");
    await page.locator("#net").waitFor();
    await page.locator("#distance").selectOption("21.0975");
    await page.locator("#h").fill("1");
    await page.locator("#m").fill("43");
    await page.locator("#s").fill("33");
    assert.equal(await page.locator("#first").textContent(),"51:47");
    assert.equal(await page.locator("#rows tr.mid td").first().textContent(),"51:47");
    await page.locator("#distance").selectOption("10");
    await page.locator("#h").fill("0");
    await page.locator("#m").fill("50");
    await page.locator("#s").fill("0");
    assert.equal(await page.locator("#net").textContent(),"50:00");
    assert.equal(await page.locator("#rows tr").count(),2);
    assert.equal(await page.locator("#rows tr.mid td").first().textContent(),"25:00");
    assert.equal(await page.locator("#rows tr.finish td").first().textContent(),"50:00");
    await page.locator("#delay").fill("60");
    assert.equal(await page.locator("#gun").textContent(),"51:00");
    await page.locator("#basis").selectOption("gun");
    assert.equal(await page.locator("#net").textContent(),"49:00");
    assert.equal(await page.locator("#gun").textContent(),"50:00");
    await page.locator("#strategy").selectOption("-2");
    assert.notEqual(await page.locator("#first").textContent(),await page.locator("#second").textContent());
    await page.locator("#split").selectOption("mi1");
    assert.match(await page.locator("#avg").textContent(),/ \/mi$/);
    await page.locator("#lang").click();
    assert.equal(await page.locator("html").getAttribute("lang"),"en");
    assert.match(await page.locator("#coachLink").textContent(),/paid Running Coaching/);
    await page.setViewportSize({width:320,height:740});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.locator("#distance").selectOption("custom");
    await page.locator("#custom").fill("0");
    assert.equal(await page.locator("#result").isVisible(),false);
    assert.equal(await page.locator("#error").isVisible(),true);
    await page.locator("#custom").fill("42.195");
    assert.equal(await page.locator("#result").isVisible(),true);
    const download=page.waitForEvent("download");
    await page.locator("#download").click();
    const card=await download;
    assert.equal(card.suggestedFilename(),"silence-run-pace-card.csv");
    const content=require("node:fs").readFileSync(await card.path(),"utf8");
    assert.ok(content.includes("42.195;2940;3000;"));
    await page.emulateMedia({media:"print"});
    assert.equal(await page.locator(".controls").isVisible(),false);
    assert.equal(await page.locator("#result").isVisible(),true);
    await page.emulateMedia({media:"screen"});
    console.log("Pace Card: menu, math, two clocks, strategy, miles, language, 320px, input, CSV and print CSS");
    assert.deepEqual(blockedPosts, []);
    console.log("Mobile: menu e ancoraggio, cookie, candidatura (senza invio), copertina WebP");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

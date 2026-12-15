const assert = require("node:assert/strict");
const { chromium, devices } = require("playwright");
const base = process.env.SMOKE_URL || "http://127.0.0.1:4173";
const origin = new URL(base).origin;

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
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    await page.goto(base + "/libro.html", { waitUntil: "load" });
    const cover = page.locator(".hero-image img");
    assert.match(await cover.evaluate(img => img.currentSrc), /book-it-cover-\d+\.webp$/);
    assert.ok(await cover.evaluate(img => img.complete && img.naturalWidth > 0));
    assert.deepEqual(blockedPosts, []);
    console.log("Mobile: menu e ancoraggio, cookie, candidatura (senza invio), copertina WebP");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

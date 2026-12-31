import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1280]) {
    const p = await browser.newPage({ viewport: { width, height: 800 } });
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    p.setDefaultTimeout(15000);
    let privateCount = 0;
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== "s1n1ster.top") return r.abort();
      if (u.pathname.startsWith("/api/private")) privateCount++;
      return r.continue();
    });
    await p.goto("https://s1n1ster.top/", { waitUntil: "domcontentloaded" });
    await p.waitForSelector("#login-email");
    await p.click("#login");
    await p.waitForSelector("body:not(.locked)");
    await p.click(".desktop-icon[data-open=garden]");
    await p.waitForSelector(".g-pot");
    assert.equal(privateCount, 0);
    assert.deepEqual(errors, []);
    console.log(
      width,
      "production guest login and Garden passed, no private requests",
    );
    await p.close();
  }
} finally {
  await browser.close();
}

import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 375, height: 812 }
        : { width: 1366, height: 860 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    page.setDefaultTimeout(4000);
    await page.route(/^https:/, (r) => r.abort());
    await page.goto("http://127.0.0.1:4173/");
    await page.click("#login");
    await page.waitForSelector("body:not(.locked)");
    const icon = page.locator(".desktop-icon[data-open=garden]");
    if (mobile) await icon.tap();
    else await icon.click();
    await page.click('[data-slot="1"]');
    await page.click("[data-do=plant]");
    await page.waitForSelector('[data-slot="1"][data-id]');
    await page.click("#g-nav [data-v=图鉴]");
    const sheet = page.locator("#g-sheet");
    assert.equal(await sheet.locator(".g-entry").count(), 8);
    assert.equal(await sheet.locator(".g-entry-stats").count(), 2);
    assert.match(
      await sheet.locator(".g-entry-stats").first().innerText(),
      /培养 1 · 盛开 0/,
    );
    assert.ok(
      await sheet
        .locator("article")
        .evaluate((e) => e.scrollWidth === e.clientWidth),
    );
    await sheet.screenshot({
      path: "evidence/catalog-" + (mobile ? "phone" : "desktop") + ".png",
    });
    assert.ok(
      await sheet
        .locator(".g-entry-intro")
        .first()
        .evaluate((e) => e.clientWidth > 160),
    );
    const palette = await sheet
      .locator(".g-entry canvas")
      .evaluateAll((nodes) =>
        nodes.map((c) => {
          const pixels = c.getContext("2d").getImageData(0, 0, 48, 52).data;
          const colors = new Set();
          for (let i = 0; i < pixels.length; i += 4)
            if (pixels[i + 3] === 255)
              colors.add(pixels.slice(i, i + 3).join(","));
          return colors.size;
        }),
      );
    assert.equal(palette.length, 8);
    assert.ok(
      palette.slice(0, 2).every((n) => n > 5) &&
        palette.slice(2).every((n) => n === 1),
    );
    await page.click("#g-sheet [data-do=close]");
    await page.click('[data-slot="1"]');
    await page.click("[data-do=pin]");
    await page.click("[data-minimize=garden]");
    const widget = page.locator("#g-widget");
    for (const action of ["water", "open"])
      assert.equal(
        (await widget.locator("[data-do=" + action + "]").boundingBox()).height,
        22,
      );
    await widget.screenshot({
      path: "evidence/widget-" + (mobile ? "phone" : "desktop") + ".png",
    });
    await widget.locator("[data-do=water]").click();
    await widget.locator("[data-do=open]").click();
    await page.waitForSelector("#garden");
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("garden.guest.v1")).waterings,
      ),
      1,
    );
    await page.click("[data-minimize=garden]");
    const close = widget.locator("[data-do=hide]");
    await close.hover();
    assert.equal(
      await close
        .locator("path")
        .evaluate((path) => getComputedStyle(path).opacity),
      "1",
    );
    await widget.screenshot({ path: "evidence/widget-hover.png" });
    await close.click();
    await widget.waitFor({ state: "hidden" });
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("garden.guest.v1")).pots.length,
      ),
      2,
    );
    console.log(mobile ? "phone" : "desktop", "passed");
  }
} finally {
  await browser.close();
}

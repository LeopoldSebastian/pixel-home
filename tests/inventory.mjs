import { chromium } from "playwright";
import { fresh } from "../src/rules.js";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const phone of [false, true]) {
    const p = await browser.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1366, height: 860 },
      isMobile: phone,
      hasTouch: phone,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(4000);
    await p.route(/^https:/, (r) => r.abort());
    await p.goto("http://127.0.0.1:4173");
    const s = fresh(Math.floor(Date.now() / 1000));
    s.coins = 1500 * 60;
    s.sun = 6000;
    s.bag[1] = 0;
    await p.evaluate(
      (s) => localStorage.setItem("garden.guest.v1", JSON.stringify(s)),
      s,
    );
    await p.reload();
    await p.click("#login");
    await p.waitForSelector("body:not(.locked)");
    if (phone) await p.tap("[data-open=garden].desktop-icon");
    else await p.click("[data-open=garden].desktop-icon");
    const open = (name) => p.click('#g-nav [data-v="' + name + '"]');
    const group = (name) => p.click('#g-categories [data-v="' + name + '"]');
    const click = (action) =>
      p
        .locator('#g-sheet [data-do="' + action + '"]')
        .first()
        .click();
    const saved = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("garden.guest.v1")));
    const shot = async (name) => {
      const sheet = p.locator("#g-sheet");
      await sheet.screenshot({
        path: "evidence/" + name + (phone ? "-phone" : "-desktop") + ".png",
      });
      assert.ok(
        await sheet.evaluate((el) =>
          [
            el,
            el.querySelector("article"),
            ...el.querySelectorAll(".g-stock"),
          ].every((b) => b.scrollWidth <= b.clientWidth + 1),
        ),
        name,
      );
      assert.ok(
        await sheet.evaluate((el) =>
          Array.from(el.querySelectorAll(".g-thumb img")).every(
            (i) => i.naturalWidth === 24,
          ),
        ),
      );
    };
    await open("背包");
    await click("panel");
    await shot("store");
    await click("buy");
    await p
      .getByText(/持有 1/)
      .first()
      .waitFor();
    assert.equal((await saved()).bag[0], 1);
    await p.click('[data-do=buy][data-v="1"]');
    await p.click('[data-do=buy][data-v="2"]');
    await group("用品");
    await shot("supplies");
    await click("food");
    await click("box");
    await click("decor");
    await p.getByText("已点亮").waitFor();
    assert.equal((await saved()).food, 2);
    await group("设备");
    await p.locator("#g-toast").waitFor({ state: "hidden", timeout: 5500 });
    await shot("devices");
    await click("device");
    await p.getByText("洒水器 Lv.1").waitFor();
    await click("expand");
    await p.getByText("12 盆 → 18 盆").waitFor();
    assert.equal((await saved()).level, 1);
    await open("背包");
    await shot("bag");
    await group("物资");
    await shot("resources");
    await click("boost");
    await p.getByText(/加速中/).waitFor();
    await click("panel");
    await p.locator("[data-do=food]").waitFor();
    await open("背包");
    await click("sow");
    await p.waitForSelector('[data-slot="1"][data-id]');
    await open("背包");
    await group("挂件");
    await shot("pins");
    await click("widget");
    await p.locator("#g-sheet").getByText("隐藏", { exact: true }).waitFor();
    await group("统计");
    await shot("metrics");
    assert.equal((await saved()).pin, 1);
    if (!phone) {
      await p.locator("#window-garden").evaluate((w) => {
        w.style.width = "310px";
        w.style.height = "340px";
      });
      await open("商店");
      await shot("compact-store");
      await group("设备");
      await shot("compact-devices");
      await open("背包");
      await shot("compact-bag");
    }
    assert.deepEqual(errors, []);
    console.log(
      phone ? "phone" : "desktop",
      "inventory 7 categories, purchases, boost, planting and pin passed",
    );
    await p.close();
  }
} finally {
  await browser.close();
}

import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh } from "../src/rules.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const phone of [false, true]) {
    const p = await browser.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1366, height: 860 },
      hasTouch: phone,
      isMobile: phone,
    });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route(/^https:/, (r) => r.abort());
    await p.goto("http://127.0.0.1:4173");
    const s = fresh(Math.floor(Date.now() / 1000));
    s.badges[0] = s.badges[1] = s.at;
    await p.evaluate(
      (s) => localStorage.setItem("garden.guest.v1", JSON.stringify(s)),
      s,
    );
    await p.reload();
    await p.click("#login");
    await p.waitForSelector("body:not(.locked)");
    const icon = p.locator(".desktop-icon[data-open=garden]");
    if (!phone) {
      const a = await icon.boundingBox();
      await p.mouse.move(a.x + 20, a.y + 20);
      await p.mouse.down();
      await p.mouse.move(a.x + 40, a.y + 26, { steps: 3 });
      await p.mouse.up();
      assert.ok(!(await p.locator("#window-garden").isVisible()));
      await p.waitForTimeout(400);
      await icon.click();
    } else await icon.tap();
    await p.locator(".g-pot").first().waitFor();
    const open = (name) => p.click('#g-nav [data-v="' + name + '"]');
    const group = (name) => p.click('#g-categories [data-v="' + name + '"]');
    const shot = async (name) => {
      const el = p.locator("#g-sheet");
      await el.screenshot({
        path: "evidence/" + name + (phone ? "-phone" : "-desktop") + ".png",
      });
      assert.ok(
        await el.evaluate((n) =>
          [
            n,
            n.querySelector("article"),
            ...n.querySelectorAll(".g-stock"),
          ].every((e) => e.scrollWidth <= e.clientWidth + 1),
        ),
        name,
      );
    };
    const pins = p.locator("#g-award-wall button");
    assert.equal(await pins.count(), 2);
    await p
      .locator("#g-map")
      .screenshot({
        path: "evidence/wall-" + (phone ? "phone" : "desktop") + ".png",
      });
    await pins.first().click();
    assert.equal(await p.locator(".g-award.earned").count(), 2);
    await group("全部");
    await shot("awards");
    const icons = await p
      .locator(".g-award img")
      .evaluateAll((nodes) => nodes.map((n) => n.src));
    assert.equal(new Set(icons).size, 6);
    assert.equal(
      await p
        .locator(".g-award.locked .g-thumb")
        .evaluateAll(
          (nodes) =>
            nodes.filter((n) =>
              getComputedStyle(n).filter.includes("grayscale"),
            ).length,
        ),
      4,
    );
    await group("已解锁");
    assert.equal(await p.locator(".g-award").count(), 2);
    await group("未解锁");
    assert.equal(await p.locator(".g-award").count(), 4);
    await open("伙伴");
    const read = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("garden.guest.v1")));
    const before = await read();
    await p.click('[data-do=feed][data-v="2"]');
    await p.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem("garden.guest.v1")).pets[2].love === 3,
    );
    const after = await read();
    assert.equal(before.coins - after.coins + after.base - before.base, 180);
    assert.deepEqual(
      after.pets.map((p) => p.love),
      before.pets.map((p, i) => p.love + (i === 2 ? 3 : 0)),
    );
    await shot("feeding");
    if (!phone) {
      await p.locator("#window-garden").evaluate((w) => {
        w.style.width = "310px";
        w.style.height = "340px";
      });
      await shot("narrow-feeding");
      await open("成就");
      await shot("narrow-awards");
      s.badges.fill(s.at);
      await p.evaluate(
        (s) => localStorage.setItem("garden.guest.v1", JSON.stringify(s)),
        s,
      );
      await p.reload();
      await p.click("#login");
      await p.waitForSelector("body:not(.locked)");
      await icon.click();
      await p.locator(".g-pot").first().waitFor();
      await open("成就");
      await shot("earned");
      await p.click("#g-sheet [data-do=close]");
      assert.equal(await pins.count(), 6);
      await p.locator("#g-map").screenshot({ path: "evidence/wall-six.png" });
      await p.setViewportSize({ width: 546, height: 744 });
      await p.waitForTimeout(300);
      await p.locator("#g-map").screenshot({ path: "evidence/wall-546.png" });
      await open("成就");
      assert.equal(await p.locator(".g-award.earned").count(), 6);
    }
    assert.deepEqual(errors, []);
    console.log(
      phone ? "phone" : "desktop",
      "single click, badge art and filters, feeding passed",
    );
    await p.close();
  }
} finally {
  await browser.close();
}

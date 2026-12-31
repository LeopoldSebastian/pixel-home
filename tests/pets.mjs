import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh } from "../src/rules.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e.message);
    });
    await p.route(/^https:/, (r) => r.abort());
    await p.goto("http://127.0.0.1:4173");
    const old = fresh(Math.floor(Date.now() / 1000));
    old.pets.length = 2;
    old.pets[0].love = 17;
    await p.evaluate(
      (s) => localStorage.setItem("garden.guest.v1", JSON.stringify(s)),
      old,
    );
    await p.reload();
    await p.click("#login");
    await p.waitForSelector("body:not(.locked)");
    const saved = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("garden.guest.v1")));
    assert.equal((await saved()).pets.length, 7);
    assert.equal((await saved()).pets[0].love, 17);
    const cat = "[data-companion=cat] button";
    const picker = p.locator("#pet-picker");
    await p.click("#pet-toggle");
    await picker.waitFor();
    for (const i of [1, 3, 4, 5, 6])
      await picker.locator('[data-index="' + i + '"]').selectOption("3");
    await p.waitForTimeout(500);
    await picker.screenshot({
      path: "evidence/partners-" + (mobile ? "phone" : "desktop") + ".png",
    });
    await picker.locator("button").click();
    assert.equal(await p.locator("#desktop>.pet-corner:visible").count(), 7);
    await p.screenshot({
      path: "evidence/team-" + (mobile ? "phone" : "desktop") + ".png",
    });
    const center = async (selector) => {
      const b = await p.locator(selector).boundingBox();
      return { x: b.x + b.width * 0.5, y: b.y + b.height * 0.6 };
    };
    const client = await p.context().newCDPSession(p);
    async function dragTo(selector, end) {
      const start = await center(selector);
      if (mobile)
        await client.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [start],
        });
      else {
        await p.mouse.move(start.x, start.y);
        await p.mouse.down();
      }
      for (const t of [0.2, 0.5, 0.75, 1]) {
        const x = start.x + (end.x - start.x) * t,
          y = start.y + (end.y - start.y) * t;
        if (mobile)
          await client.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x, y }],
          });
        else await p.mouse.move(x, y);
      }
      await p.waitForSelector("#pet-portal button");
      if (mobile)
        await client.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      else await p.mouse.up();
      await p.waitForTimeout(500);
    }
    const card = p.locator("#pet-card");
    async function inspect() {
      if (mobile) {
        await client.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [await center(cat)],
        });
        await p.waitForTimeout(660);
        await client.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } else await p.locator(cat).click({ button: "right" });
      await card.waitFor();
      assert.equal(await card.locator("strong").textContent(), "橘猫");
    }
    if (!mobile) {
      await p.hover(cat);
      await p.waitForTimeout(780);
      assert.equal(await card.isVisible(), false);
    }
    await inspect();
    assert.equal(await card.locator("progress").getAttribute("value"), "0");
    await card.locator(".meal").click();
    await card.locator('progress[value="3"]').waitFor();
    await card.screenshot({
      path: "evidence/pet-card-" + (mobile ? "phone" : "desktop") + ".png",
    });
    await p.screenshot({
      path: "evidence/affection" + (mobile ? "-phone" : "") + ".png",
    });
    await card.locator("header button").click();
    if (!mobile) {
      await p.click(".desktop-icon[data-open=garden]");
      await p.waitForSelector(".g-pot");
      const b = await p.locator("#g-map").boundingBox();
      await dragTo(cat, { x: b.x + 100, y: b.y + 190 });
    } else await dragTo(cat, await center(".desktop-icon[data-open=garden]"));
    await p.waitForSelector("#g-map " + cat);
    assert.equal((await saved()).pets[2].mode, 4);
    await inspect();
    assert.equal(await card.locator("progress").getAttribute("value"), "3");
    await p.keyboard.press("Escape");
    await card.waitFor({ state: "hidden" });
    assert.ok(await p.locator("#window-garden").isVisible());
    await dragTo(cat, mobile ? { x: 195, y: 22 } : { x: 175, y: 630 });
    await p.waitForSelector("#desktop>" + cat);
    assert.equal((await saved()).pets[2].mode, 3);
    assert.equal((await saved()).pets[2].love, 3);
    await inspect();
    await card.locator(".stroke").click();
    await p.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem("garden.guest.v1")).pets[2].love === 4,
    );
    assert.equal(await p.locator(".pet-corner").count(), 7);
    assert.deepEqual(errors, []);
    console.log(
      "migration, picker, seven visible, portal both ways",
      mobile,
      "pass",
    );
    await p.close();
  }
} finally {
  await browser.close();
}

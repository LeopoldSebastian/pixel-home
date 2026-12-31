import { chromium } from "playwright";
import { fresh, goal } from "../src/rules.js";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 860 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    p.setDefaultTimeout(3500);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route(/^https:/, (r) => r.abort());
    await p.goto("http://127.0.0.1:4173");
    const s = fresh(Math.floor(Date.now() / 1000));
    s.online = 75;
    s.pots[0].age = 75;
    s.pets.forEach((x, i) => {
      x.mode = i < 2 ? 2 : 0;
      x.love = 10;
    });
    await p.evaluate(
      (s) => localStorage.setItem("garden.guest.v1", JSON.stringify(s)),
      s,
    );
    await p.reload();
    await p.click("#login");
    await p.waitForSelector("body:not(.locked)");
    const client = await p.context().newCDPSession(p);
    async function drag(selector, dx, dy) {
      const node = await p.locator(selector).elementHandle();
      const box = await node.boundingBox();
      const start = {
        x: box.x + box.width * 0.43,
        y: box.y + box.height * 0.55,
      };
      if (mobile)
        await client.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [start],
        });
      else {
        await p.mouse.move(start.x, start.y);
        await p.mouse.down();
      }
      let max = 0;
      for (const t of [0.35, 0.65, 1]) {
        const x = start.x + dx * t,
          y = start.y + dy * t;
        if (mobile)
          await client.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x, y }],
          });
        else await p.mouse.move(x, y);
        await p.waitForTimeout(35);
        const b = await node.boundingBox();
        max = Math.max(
          max,
          Math.hypot(b.x - box.x - dx * t, b.y - box.y - dy * t),
        );
      }
      console.log(selector, "max error", max.toFixed(2));
      assert.ok(max < 3);
      await p.waitForTimeout(220);
      if (mobile)
        await client.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      else await p.mouse.up();
    }
    await p.waitForTimeout(550);
    await drag("#desktop>.pet-corner.second button", mobile ? -40 : -380, -170);
    await drag(
      "#desktop>.pet-corner[data-companion=naiwa] button",
      mobile ? -205 : -420,
      mobile ? 35 : -65,
    );
    const win = p.locator("#window-garden");
    await p.click("#start");
    await p.waitForTimeout(300);
    const menu = p.locator("#start-menu");
    assert.equal(await menu.locator("button canvas").count(), 9);
    await menu.screenshot({
      path: "evidence/launcher-" + (mobile ? "phone" : "desktop") + ".png",
    });
    await p.click("#start-apps [data-open=garden]");
    await win.waitFor();
    if (!mobile) {
      await p.click("#start");
      await p.waitForSelector("#start-apps button.running[data-open=garden]");
      await p.keyboard.press("Escape");
      assert.ok(await win.isVisible());
    }
    await p.click("[data-close=garden]");
    const icon = p.locator(".desktop-icon[data-open=garden]");
    if (mobile) await icon.tap();
    else await icon.click();
    await p.waitForSelector("#g-map .pet-corner.second");
    const resize = async (w, h) => {
      await win.evaluate(
        (e, [w, h]) => {
          e.style.width = w + "px";
          e.style.height = h + "px";
        },
        [w, h],
      );
      await p.waitForTimeout(150);
    };
    if (!mobile) await resize(540, 465);
    const shot = async (name) => {
      await p.waitForTimeout(120);
      await win.screenshot({
        path: "evidence/" + name + (mobile ? "-touch" : "-window") + ".png",
      });
    };
    await p.waitForTimeout(520);
    await shot("fit");
    await drag("#g-map .pet-corner[data-companion=naiwa] button", 45, -70);
    await drag("#g-map .pet-corner.second button", -40, -60);
    await p.click("footer [data-v=浇水]");
    await p.hover('[data-slot="0"]');
    if (!mobile) assert.equal(await p.locator("#g-cursor").isVisible(), true);
    await p.click('[data-slot="0"]');
    await p.waitForSelector(".g-care.action-0 img");
    await p.waitForTimeout(220);
    await shot("pour");
    await p.waitForTimeout(700);
    await p.click("footer [data-v=浇水]");
    await p.click('[data-slot="0"]');
    const check = async () => {
      const size = await p
        .locator("#g-sheet article")
        .evaluate((e) => [
          e.scrollHeight - e.clientHeight,
          e.scrollWidth - e.clientWidth,
        ]);
      assert.ok(
        size.every((n) => n <= 1),
        JSON.stringify(size),
      );
    };
    await check();
    assert.equal(
      await p
        .locator(
          "#g-sheet [data-do=water], #g-sheet [data-do=fertilize], #g-sheet [data-do=trim]",
        )
        .count(),
      0,
    );
    assert.equal(await p.locator("#g-sheet meter").count(), 4);
    await shot("plant");
    const potPixels = () =>
      p.locator('[data-slot="0"] canvas').evaluate((c) => {
        const ctx = c.getContext("2d");
        return [
          [14, 35, 20, 7],
          [16, 42, 16, 7],
        ].map((rect) => Array.from(ctx.getImageData(...rect).data));
      });
    const normal = await potPixels();
    await p.click("#g-sheet [data-do=priority]");
    const marked = p.locator(".g-pot[data-priority]");
    await marked.waitFor();
    assert.equal(await marked.getAttribute("data-mark"), "");
    const halo = () =>
      marked
        .locator("canvas")
        .evaluate((c) => c.getContext("2d").getImageData(12, 39, 1, 1).data[3]);
    const alpha = await halo();
    assert.deepEqual(await potPixels(), normal);
    assert.ok(alpha > 0 && alpha < 255);
    await p.click("#g-sheet [data-do=close]");
    await p.locator("#g-map").screenshot({
      path: "evidence/gold-" + (mobile ? "phone" : "desktop") + ".png",
    });
    await marked.screenshot({
      path: "evidence/priority-" + (mobile ? "phone" : "desktop") + ".png",
    });
    await marked.click();
    await p.getByText("取消重点", { exact: true }).click();
    await marked.waitFor({ state: "detached" });
    assert.equal(
      await p
        .locator('[data-slot="0"] canvas')
        .evaluate((c) => c.getContext("2d").getImageData(12, 39, 1, 1).data[3]),
      0,
    );
    await p.click("#g-sheet [data-do=pin]");
    await p.click("#g-sheet [data-do=close]");
    await p.click("#g-time");
    await check();
    const [minus, plus, countdown, up] = await Promise.all(
      ["-5", "5", "custom", "up"].map((v) =>
        p.locator('#g-sheet button[data-v="' + v + '"]').boundingBox(),
      ),
    );
    assert.equal(minus.y, plus.y);
    assert.equal(countdown.y, up.y);
    assert.ok(countdown.y > plus.y && Math.abs(countdown.width - up.width) < 1);
    await shot("focus");
    await p.click('[data-do=step][data-v="5"]');
    assert.equal(await p.inputValue("#g-min"), "20");
    await p.click("[data-v=custom]");
    await p.waitForSelector("#g-clock");
    await check();
    await shot("running");
    await p.click("[data-do=pause]");
    await p.click("[data-do=pause]");
    await p.click("[data-do=end]");
    await p.click("[data-do=confirmEnd]");
    await p.click("[data-do=history]");
    await p.click("[data-do=back]");
    await check();
    if (!mobile) {
      await resize(310, 340);
      await check();
      await p.click("[data-do=close]");
      await p.click('[data-slot="0"]');
      await check();
    }
    assert.equal(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem("garden.guest.v1")).waterings,
      ),
      1,
    );
    assert.deepEqual(errors, []);
    console.log("controls passed", mobile);
    await p.close();
  }
} finally {
  await browser.close();
}

import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const phone of [false, true]) {
    const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 720 };
    const page = await browser.newPage({ viewport, hasTouch: phone, isMobile: phone });
    const errors = [];
    page.setDefaultTimeout(5500);
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route(/^https:/, (r) => r.abort());
    const t = Date.parse("2026-12-28T02:00:00Z");
    const setTime = (seconds) => page.clock.setFixedTime(new Date(t + seconds * 1000));
    const save = () => page.evaluate(() => JSON.parse(localStorage.getItem("garden.guest.v1")));
    const click = (selector) => phone ? page.tap(selector) : page.click(selector);
    const guest = async () => {
      await click("#login");
      await page.waitForSelector("body:not(.locked)");
    };
    const shot = (name) => page.screenshot({
      path: "evidence/" + name + (phone ? "-phone" : "-desktop") + ".png",
      animations: "disabled",
    });
    const open = (id) => click(".desktop-icon[data-open=" + id + "]");
    const focus = () => page.evaluate(() => document.activeElement.id);
    const checkIcons = async () => {
      const hits = await page.locator(".desktop-icon").evaluateAll((icons) => icons.map((icon) => {
        const r = icon.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return icon.contains(hit) || [icon.dataset.open, hit?.outerHTML.slice(0, 90)];
      }));
      assert.deepEqual(hits, Array(9).fill(true), JSON.stringify([page.viewportSize(), hits]));
    };
    await setTime(0);
    await page.goto("http://127.0.0.1:4173/");
    await guest();
    assert.equal(await page.getAttribute("#music-toggle", "aria-pressed"), "false");
    await checkIcons();
    if (phone) {
      for (const [width, height] of [
        [375, 667], [320, 568], [844, 390], [667, 375], [viewport.width, viewport.height],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction(([w, h]) =>
          document.documentElement.clientWidth === w && document.documentElement.clientHeight === h,
          [width, height],
        );
        // Let the resize handler place the icons before checking their hit targets.
        await page.evaluate(() => new Promise(requestAnimationFrame));
        assert.equal(await page.evaluate(() => innerWidth), width, "desktop fits the viewport");
        assert.ok(await page.locator("#power").evaluate((b) => b.getBoundingClientRect().right <= innerWidth));
        await checkIcons();
        if (width === 844) await shot("landscape");
      }
    } else {
      await open("profile");
      await click("#app-shortcuts [data-open=clock]");
      await click("[data-minimize=clock]");
      assert.equal(await focus(), "window-profile");
      await page.keyboard.press("Escape");
      await page.waitForSelector("#window-profile.hidden", { state: "attached" });
      await page.locator("#power").press("ArrowUp");
      await page.waitForSelector("#power-logout:focus");
      await page.keyboard.press("ArrowDown");
      assert.equal(await focus(), "power-sleep");
      await page.keyboard.press("Escape");
      assert.equal(await focus(), "power");
    }
    await click("#power");
    await page.waitForSelector("#power-menu:popover-open");
    await shot("power");
    await click("#power-sleep");
    await page.waitForSelector("#sleep-screen[open]");
    await page.screenshot({ path: "evidence/sleep-" + (phone ? "phone" : "desktop") + ".png" });
    assert.equal(await save(), null);
    if (phone) await click("#wake");
    else await page.keyboard.press("Enter");
    await page.waitForSelector("body:not(.sleeping,.locked)");
    assert.equal(await page.isVisible("#power-menu"), false);
    await open("garden");
    await page.waitForSelector(".g-pot");
    if (phone) {
      assert.equal(await page.isVisible("[data-maximize=garden]"), false);
      const width = await page.locator("#garden footer button").first().evaluate((b) => b.offsetWidth);
      assert.ok(width >= 44);
    }
    await click('[data-slot="1"]');
    await click("[data-do=plant]");
    await page.waitForSelector('[data-slot="1"][data-id]');
    await click('[data-slot="5"]');
    await page.waitForSelector("[data-do=seedshop]");
    assert.ok((await page.locator("#g-sheet").boundingBox()).height < 300);
    await shot("seed-empty");
    await click("[data-do=seedshop]");
    assert.match(await page.innerText("#g-heading"), /6 号盆/);
    assert.equal(await page.isDisabled('[data-do=buy][data-v="3"]'), true);
    assert.match(await page.innerText("#g-sheet"), /还差 45/);
    assert.equal(await page.innerText("#g-sync"), "游客 · 已保存");
    await shot("seed-shop");
    await click('[data-do=buy][data-v="0"]');
    await page.waitForSelector(".g-stash");
    assert.equal((await save()).coins, 120);
    await click(".g-stash button");
    assert.equal((await save()).bag[0], 1);
    await click('[data-slot="5"]');
    await page.keyboard.press("Enter");
    await page.waitForSelector('[data-slot="5"][data-id]');
    assert.deepEqual((await save()).pots.map((p) => p.pos), [0, 1, 5]);
    assert.equal(await page.getAttribute(".g-pot:focus", "data-slot"), "5");
    await click("#g-time");
    await click("[data-v=tomato]");
    await page.waitForSelector("#g-clock");
    await setTime(23);
    await click("[data-minimize=garden]");
    await page.waitForSelector("#focus-task");
    assert.equal(await page.innerText("#focus-task"), "专注 24:37");
    await shot("focus-task");
    await open("clock");
    await page.fill("#timer-minutes", "0");
    await page.fill("#timer-seconds", "5");
    await click("#timer-start");
    await click("#power");
    await click("#power-sleep");
    await page.waitForSelector("#sleep-screen[open]");
    await page.waitForFunction(() => localStorage.getItem("garden.guest.v1.closed") === "1");
    await setTime(103);
    assert.equal(await page.isVisible("#clock-alert"), false);
    assert.equal((await save()).timer.elapsed, 23);
    if (phone) await click("#wake");
    else await page.keyboard.press("Escape");
    await page.waitForSelector("#clock-alert");
    await click("#clock-dismiss");
    await page.waitForSelector("#window-clock.active");
    assert.equal(await page.innerText("#focus-task"), "专注 24:37");
    await click("#focus-task");
    await page.waitForSelector("#g-clock");
    assert.equal(await page.innerText("#g-clock"), "24:37");
    await setTime(108);
    await click("[data-do=pause]");
    await click("[data-minimize=garden]");
    await page.waitForSelector("#focus-task");
    assert.equal(await page.innerText("#focus-task"), "暂停 24:32");
    await click("#focus-task");
    await click("[data-do=end]");
    await page.waitForSelector("#g-elapsed");
    assert.equal(await page.innerText("#g-elapsed"), "00:28");
    await shot("focus-end");
    await page.keyboard.press("Escape");
    assert.equal(await page.isVisible("#g-clock"), true);
    await click("[data-do=end]");
    await click("[data-do=confirmEnd]");
    await page.waitForSelector("#g-min");
    assert.equal((await save()).history[0].seconds, 28);
    assert.equal((await save()).history[0].complete, false);
    await click("[data-minimize=garden]");
    await click("#timer-start");
    await click("#power");
    await click("#power-logout");
    await page.waitForSelector("#logout-dialog[open]");
    await shot("logout");
    await setTime(114);
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    assert.equal(await page.isVisible("#clock-alert"), false);
    await page.keyboard.press("Escape");
    await page.waitForSelector("#clock-dismiss:focus");
    await click("#clock-dismiss");
    await page.waitForSelector("#window-clock.active");
    assert.equal(await page.isVisible("#logout-dialog"), false);
    await click("#power");
    await click("#power-logout");
    await click('#logout-dialog [value="logout"]');
    await page.waitForSelector("body.locked #login");
    await guest();
    assert.equal(await page.isVisible(".window.active"), false);
    assert.equal((await save()).pots[2].pos, 5);
    assert.deepEqual(errors, []);
    console.log(viewport, "power, wake, garden, ordinary timer, focus, cancel and logout passed");
    await page.close();
  }
} finally {
  await browser.close();
}

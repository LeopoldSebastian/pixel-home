import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const phone of [false, true]) {
    const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 720 };
    const page = await browser.newPage({
      viewport, isMobile: phone, hasTouch: phone, timezoneId: "America/Los_Angeles",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.setDefaultTimeout(5500);
    await page.route(/^https:/, (r) => r.abort());
    // Exercise the in-page path used by browsers without element fullscreen.
    if (phone) await page.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
    const tap = (selector) => phone ? page.tap(selector) : page.click(selector);
    const shot = (name) => page.screenshot({
      path: "evidence/watch-" + name + (phone ? "-phone" : "-desktop") + ".png",
      animations: "disabled",
    });
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("garden.guest.v1")));
    const hint = () => page.textContent("#watch-tomato span");
    const checkLayout = async () => {
      const result = await page.evaluate(() => {
        const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
        const face = rect(".watch-face");
        const tools = rect("#watch-tools");
        const digits = rect("#watch-digits");
        const hint = rect("#watch-tomato");
        const date = rect("#watch-date");
        return {
          fitted: [tools, digits, hint, date].every((box) =>
            box.left >= face.left - 1 && box.right <= face.right + 1 &&
            box.top >= face.top - 1 && box.bottom <= face.bottom + 1),
          separated: digits.bottom < tools.top && tools.bottom < hint.top,
          size: [face.width, face.height],
        };
      });
      assert.ok(result.fitted && result.separated, JSON.stringify(result));
    };
    await page.clock.install({ time: new Date("2026-12-28T02:59:15Z") });
    await page.goto("http://127.0.0.1:4173/");
    await tap("#login");
    await page.waitForSelector("body:not(.locked)");
    await tap(".desktop-icon[data-open=watch]");
    await page.waitForSelector("#watch-digits");
    assert.equal(await page.getAttribute("#watch-time", "datetime"), "10:59");
    assert.match(await page.innerText("#watch-date"), /星期一.*北京时间/);
    assert.equal(await page.isVisible("#watch-tomato"), false);
    assert.equal(await state(), null);
    await shot("day");
    // Waking at the same time tomorrow must still refresh the Beijing date.
    await tap("#power");
    await tap("#power-sleep");
    await page.waitForSelector("#sleep-screen[open]");
    await page.clock.fastForward(24 * 60 * 60 * 1000);
    await tap("#wake");
    await page.waitForSelector("#window-watch.active");
    assert.equal(await page.getAttribute("#watch-time", "datetime"), "10:59");
    assert.match(await page.innerText("#watch-date"), /12月29日.*星期二.*北京时间/);
    assert.equal(await state(), null);
    await page.clock.fastForward(60000);
    await page.waitForSelector('#watch-time[datetime="11:00"]');
    await page.selectOption("#watch-scene", "dusk");
    await tap("#watch-seconds");
    assert.match(await page.getAttribute("#watch-time", "datetime"), /^11:00:\d{2}$/);
    await tap("#watch-focus");
    await page.waitForSelector("#watch-tomato:not([hidden])");
    assert.equal((await state()).timer.mode, "tomato");
    await page.clock.fastForward(66000);
    await page.waitForFunction(() => document.querySelector("#watch-tomato").textContent.includes("23 分"));
    await checkLayout();
    await shot("dusk");
    await page.selectOption("#watch-scene", "night");
    await tap("#watch-seconds");
    await tap("#watch-full");
    await page.waitForSelector("#window-watch:is(.immersive,:fullscreen)");
    await checkLayout();
    assert.deepEqual(await page.locator("#window-watch").boundingBox(), { x: 0, y: 0, ...viewport });
    await tap("#watch-focus");
    await page.waitForFunction(() => document.querySelector("#watch-tomato").textContent.includes("暂停"));
    const paused = await hint();
    await page.clock.fastForward(9000);
    assert.equal(await hint(), paused);
    await page.waitForSelector("#window-watch.watch-idle");
    if (phone) await page.tap("#watch-digits");
    else await page.mouse.move(10, 10);
    await tap("#watch-focus");
    await page.waitForFunction(() => document.querySelector("#watch-tomato").textContent.includes("还有"));
    await page.clock.fastForward(5000);
    await page.waitForSelector("#window-watch.watch-idle");
    await shot("full");
    if (phone) {
      for (const [width, height] of [[320,568], [568,320], [844,390], [390,844]]) {
        await page.setViewportSize({ width, height });
        await page.evaluate(() => new Promise(requestAnimationFrame));
        await checkLayout();
      }
      await tap("#watch-full");
    } else {
      await page.keyboard.press("Escape");
    }
    await page.waitForSelector("#window-watch:not(.immersive):not(:fullscreen):not(.hidden)");
    await tap("[data-minimize=watch]");
    await tap("#focus-task");
    await page.waitForSelector("#g-clock");
    const gardenSeconds = (await page.innerText("#g-clock")).split(":").map(Number);
    const watchSeconds = (await hint()).match(/\d+/g).map(Number);
    assert.deepEqual(gardenSeconds, watchSeconds);
    await tap("[data-do=pause]");
    await page.waitForFunction(() => document.querySelector("#watch-tomato").textContent.includes("已暂停"));
    await tap("[data-minimize=garden]");
    await tap("#start");
    await tap("#start-apps [data-open=watch]");
    const before = await hint();
    await tap("#power");
    await tap("#power-sleep");
    await page.waitForSelector("#sleep-screen[open]");
    await page.clock.fastForward(60000);
    await tap("#wake");
    await page.waitForSelector("#window-watch.active");
    assert.equal(await hint(), before);
    await tap("#watch-focus");
    await page.waitForFunction(() => document.querySelector("#watch-tomato").textContent.includes("还有"));
    // Advance in confirmed intervals shorter than the garden lease.
    for (let i = 0; i < 12; i++) {
      const stamp = (await state()).at;
      await page.clock.fastForward(120000);
      await page.waitForFunction((old) =>
        JSON.parse(localStorage.getItem("garden.guest.v1")).at > old, stamp);
    }
    await page.waitForFunction(() => document.querySelector("#watch-tomato").textContent.includes("休息"));
    assert.equal((await state()).history[0].complete, true);
    await page.reload();
    await tap("#login");
    await page.waitForSelector("body:not(.locked)");
    await tap(".desktop-icon[data-open=watch]");
    assert.equal(await page.inputValue("#watch-scene"), "night");
    assert.match(await hint(), /休息/);
    assert.deepEqual(errors, []);
    console.log(viewport, "pixel clock, full screen, focus, sleep, break, and reload passed");
    await page.close();
  }
} finally {
  await browser.close();
}

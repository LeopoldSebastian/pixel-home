import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.setDefaultTimeout(3500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(/^https:/, (r) => r.abort());
    await page.goto("http://127.0.0.1:4173/");
    await page.click("#login");
    await page.waitForSelector("body:not(.locked)");
    const shot = async (name) => {
      await page.waitForTimeout(400);
      await page.screenshot({
        path: "evidence/" + name + (mobile ? "-phone" : "-desktop") + ".png",
      });
    };
    await shot(process.argv[2] || "home");
    if (process.argv[2] === "before") continue;
    const icon = page.locator(".desktop-icon[data-open=garden]");
    if (mobile) await icon.tap();
    else await icon.click();
    const win = page.locator("#window-garden");
    await win.waitFor();
    await shot("garden");
    const xy = async (i) => {
      const box = await page.locator('[data-slot="' + i + '"]').boundingBox();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const a = await xy(0),
      b = await xy(3);
    if (mobile) {
      const client = await page.context().newCDPSession(page);
      await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [a],
      });
      await page.waitForTimeout(410);
      await client.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [b],
      });
      await page.waitForSelector('#g-room[data-drop="3"]');
      await page
        .locator("#g-map")
        .screenshot({ path: "evidence/drop-phone.png" });
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } else {
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
      await page.mouse.move(b.x, b.y, { steps: 5 });
      await page.mouse.up();
    }
    await page.waitForSelector('[data-slot="3"][data-id="1"]');
    await page.waitForTimeout(450);
    await page.click('[data-slot="1"]');
    await page.click("[data-do=plant]");
    await page.waitForSelector('[data-id="2"].g-pot');
    await page.click('[data-slot="1"]');
    await page.click("[data-do=pin]");
    await page.click("[data-minimize=garden]");
    await page.click("#g-widget [data-do=water]");
    await page.click("#g-widget [data-do=open]");
    await page.reload();
    await page.click("#login");
    await page.waitForSelector("body:not(.locked)");
    await page.click("#g-widget [data-do=open]");
    await page.waitForSelector('[data-id="2"].g-pot');
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("garden.guest.v1")).waterings,
      ),
      1,
    );
    await page.click("#g-nav [data-v=设置]");
    const download = page.waitForEvent("download");
    await page.click("[data-do=export]");
    const file = await (await download).path();
    await page.fill("#g-name", "雨后");
    await page.click("[data-do=profile]");
    page.on("dialog", (d) => d.accept());
    await page.setInputFiles("#g-file", file);
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("garden.guest.v1")).nick === "园丁",
    );
    await page.click("[data-do=restore]");
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("garden.guest.v1")).nick === "雨后",
    );
    console.log(
      "plant, drag, pin, water, reload, export, import and restore",
      mobile,
      errors,
    );
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}

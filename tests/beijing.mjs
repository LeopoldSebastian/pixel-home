import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 546, height: 744 },
    timezoneId: "America/Los_Angeles",
  });
  await page.route(/^https:/, (r) => r.abort());
  await page.clock.install({ time: new Date("2026-12-28T02:59:58Z") });
  await page.clock.pauseAt(new Date("2026-12-28T02:59:59Z"));
  await page.goto("http://127.0.0.1:4173");
  const check = async (time, greeting) => {
    assert.equal(await page.innerText("#beijing-time"), time);
    assert.equal(await page.innerText("#scene-label"), greeting);
  };
  await check("10:59", "早上好");
  await page.clock.fastForward(1500);
  await check("11:00", "中午好");
  await page.clock.resume();
  await page.click("#login");
  await page.waitForSelector("body:not(.locked)");
  await page.waitForTimeout(550);
  const labels = await page.locator(".desktop-icon small").allTextContents();
  assert.deepEqual(
    labels,
    await page.locator("#app-shortcuts button").allTextContents(),
  );
  assert.deepEqual(
    labels,
    await page
      .locator(".desktop-icon")
      .evaluateAll((nodes) => nodes.map((b) => b.getAttribute("aria-label"))),
  );
  assert.ok(
    labels.includes("clock") &&
      labels.includes("weather") &&
      labels.every((x) => !x.endsWith(".app")),
  );
  console.log(labels);
  await page.screenshot({ path: "evidence/beijing.png" });
  await page
    .locator(".wallpaper-caption")
    .screenshot({ path: "evidence/time-label.png" });
  for (const width of [546, 390, 1440]) {
    await page.setViewportSize({ width, height: 744 });
    const sizes = await page.evaluate(() =>
      [".beijing-clock small", "#scene-label", "#beijing-time"].map((sel) =>
        parseFloat(getComputedStyle(document.querySelector(sel)).fontSize),
      ),
    );
    assert.ok(sizes[0] < sizes[1] && sizes[1] < sizes[2]);
    console.log(width, sizes);
  }
  console.log(
    "Beijing clock and greeting across 11:00 in Los Angeles timezone passed",
  );
} finally {
  await browser.close();
}

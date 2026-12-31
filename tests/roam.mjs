import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh } from "../src/rules.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.route(/^https:/, (r) => r.abort());
  await page.goto("http://127.0.0.1:4173/");
  const s = fresh(Math.floor(Date.now() / 1000));
  s.pets.forEach((p, i) => (p.mode = i === 2 ? 3 : i === 3 ? 4 : 0));
  await page.evaluate(
    (s) => localStorage.setItem("garden.guest.v1", JSON.stringify(s)),
    s,
  );
  await page.reload();
  await page.click("#login");
  await page.click(".desktop-icon[data-open=garden]");
  await page.waitForSelector(".g-pot");
  const map = page.locator("#g-map"),
    dog = page.locator("[data-companion=dog]");
  const bounds = await map.boundingBox();
  const drag = async (x, y) => {
    const box = await dog.locator("button").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 10 });
    const held = await dog.locator("button").boundingBox();
    assert.ok(
      Math.abs(held.x + held.width / 2 - x) < 2 &&
        Math.abs(held.y + held.height / 2 - y) < 2,
    );
    await page.mouse.up();
    await page.waitForTimeout(750);
  };
  const bed = await page.locator('[data-slot="1"]').boundingBox();
  const x = bed.x + bed.width / 2,
    y = bed.y + 0.81 * bed.height;
  await drag(x + 10, y);
  assert.equal(await dog.getAttribute("data-bed"), "1");
  const b = await dog.boundingBox();
  assert.ok(Math.abs(b.x + b.width / 2 - x) < 2);
  await map.screenshot({ path: "evidence/perch.png" });
  const freeX = bounds.x + bounds.width * 0.12,
    freeY = bounds.y + bounds.height * 0.76;
  await drag(freeX, freeY);
  assert.equal(await dog.getAttribute("data-bed"), null);
  const free = await dog.boundingBox();
  assert.ok(
    Math.abs(free.x + free.width / 2 - freeX) < 2 &&
      Math.abs(free.y + free.height / 2 - freeY) < 2,
  );
  const planted = page.locator('[data-slot="0"]');
  const pot = await planted.boundingBox();
  const px = pot.x + pot.width / 2,
    py = pot.y + pot.height * 0.81;
  await drag(px, py);
  assert.equal(await dog.getAttribute("data-play"), "left");
  await map.screenshot({ path: "evidence/playing.png" });
  await page.mouse.click(px, py);
  await page.waitForSelector('#g-sheet[data-page="盆栽"]:visible');
  await page.click("#g-sheet [data-do=close]");
  await page.click('footer [data-v="浇水"]');
  await page.mouse.click(px, py);
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem("garden.guest.v1")).waterings === 1,
  );
  await page.click('footer [data-v="浇水"]');
  await page.mouse.move(px, py);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 7 });
  await page.mouse.up();
  await page.waitForSelector('[data-slot="1"][data-id="1"]');
  assert.equal(await dog.getAttribute("data-play"), null);
  assert.equal(await dog.getAttribute("data-bed"), "0");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(px, py, { steps: 7 });
  await page.mouse.up();
  await page.waitForSelector('[data-slot="0"][data-id="1"]');
  assert.equal(await dog.getAttribute("data-play"), "left");
  console.log(
    "Plant and pet sharing, inspection, watering, moving away and back passed",
  );
  console.log("pointer alignment, stand visit, free floor passed");
  await page.mouse.move(1, 1);
  await page.clock.install();
  await page.reload();
  await page.click("#login");
  await page.click(".desktop-icon[data-open=garden]");
  await page.waitForSelector(".g-pot");
  await page.evaluate(() => {
    Math.random = () => 0.1;
  });
  await page.clock.fastForward(22000);
  assert.equal(await page.locator(".pet-corner.sleep:not(.hidden)").count(), 2);
  await page.evaluate(() => {
    Math.random = () => 0.52;
  });
  const cat = page.locator("[data-companion=cat]");
  const start = await cat.boundingBox();
  const startDog = await dog.boundingBox();
  await page.clock.fastForward(25000);
  await page.clock.fastForward(8000);
  assert.ok((await dog.getAttribute("data-bed")) !== null);
  await page.clock.fastForward(10000);
  const end = await cat.boundingBox();
  const endDog = await dog.boundingBox();
  const moved = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  console.log(
    "Idle travel in CSS pixels",
    Math.round(moved(start, end)),
    Math.round(moved(startDog, endDog)),
  );
  assert.ok(moved(start, end) > 15 && moved(startDog, endDog) > 15);
  await page.evaluate(() => {
    Math.random = () => 0.7;
  });
  await page.clock.fastForward(16000);
  assert.equal(await dog.getAttribute("data-bed"), null);
  assert.deepEqual(errors, []);
  console.log("idle sleep, waking, autonomous visit and departure passed");
} finally {
  await browser.close();
}

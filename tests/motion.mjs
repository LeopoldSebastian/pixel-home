import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(4000);
  await p.route(/^https:/, (r) => r.abort());
  await p.goto("http://127.0.0.1:4173/");
  await p.click("#login");
  await p.click(".desktop-icon[data-open=garden]");
  await p.waitForSelector('[data-slot="0"][data-id="1"]');
  const center = async (i) => {
    const box = await p.locator('[data-slot="' + i + '"]').boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const a = await center(0),
    b = await center(3);
  await p.mouse.move(...a);
  await p.mouse.down();
  const target = () => p.locator("#g-room").getAttribute("data-drop");
  const picture = () => p.locator("#g-room").evaluate((c) => c.toDataURL());
  const initial = await picture();
  await p.mouse.move(...(await center(2)), { steps: 5 });
  assert.equal(await target(), "2");
  assert.notEqual(await picture(), initial);
  const edge = await p.locator('[data-slot="3"]').boundingBox();
  await p.mouse.move(b[0], edge.y + edge.height * 1.03);
  assert.equal(await target(), "3");
  await p.mouse.move(2, 2);
  assert.equal(await target(), "");
  assert.equal(await picture(), initial);
  await p.mouse.move(b[0] + 15, b[1] + 7, { steps: 10 });
  assert.equal(await target(), "3");
  await p.locator("#g-map").screenshot({ path: "evidence/drop.png" });
  await p.evaluate(() => {
    navigator.locks.request(
      "garden.guest.v1",
      () => new Promise((resolve) => (window.unlock = resolve)),
    );
    window.points = [];
    function sample() {
      const box = document
        .querySelector('.g-pot[data-id="1"]')
        .getBoundingClientRect();
      window.points.push([box.x + box.width / 2, box.y + box.height / 2]);
      if (!window.done) requestAnimationFrame(sample);
    }
    sample();
  });
  await p.waitForFunction(() => !!window.unlock);
  await p.mouse.up();
  assert.equal(await target(), "");
  await p.waitForTimeout(650);
  await p.evaluate(() => window.unlock());
  await p.waitForSelector('[data-slot="3"][data-id="1"]');
  await p.waitForTimeout(150);
  const points = await p.evaluate(() => {
    window.done = true;
    return window.points;
  });
  const distance = points.map(([x, y]) => Math.hypot(x - b[0], y - b[1]));
  assert.ok(
    points.length > 5 && Math.max(...distance) < 20 && distance.at(-1) < 1,
  );
  console.log(
    "Delayed save, frames sampled",
    points.length,
    "max offset from target",
    Math.max(...distance).toFixed(2),
    "final",
    distance.at(-1),
  );
  await p.click('[data-slot="1"]');
  await p.click("[data-do=plant]");
  await p.waitForSelector('[data-slot="1"][data-id="2"]');
  await p.mouse.move(...b);
  await p.mouse.down();
  await p.mouse.move(...(await center(1)), { steps: 8 });
  assert.equal(await target(), "");
  await p.mouse.up();
  await p.waitForTimeout(350);
  assert.deepEqual(
    await p.evaluate(() =>
      JSON.parse(localStorage.getItem("garden.guest.v1")).pots.map(
        (p) => p.pos,
      ),
    ),
    [3, 1],
  );
  console.log("occupied slot rollback passed");
} finally {
  await browser.close();
}

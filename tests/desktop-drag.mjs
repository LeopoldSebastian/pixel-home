import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh } from "../src/rules.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1000, height: 740 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route(/^https:/, (r) => r.abort());
  await p.goto("http://127.0.0.1:4173");
  const s = fresh(Math.floor(Date.now() / 1000));
  s.pets.forEach((pet, i) => (pet.mode = i === 2 ? 3 : 0));
  await p.evaluate(
    (s) => localStorage.setItem("garden.guest.v1", JSON.stringify(s)),
    s,
  );
  await p.reload();
  await p.click("#login");
  await p.waitForSelector("body:not(.locked)");
  const pet = p.locator("[data-companion=cat] button");
  const grab = async () => {
    const b = await pet.boundingBox();
    await p.mouse.move(b.x + 29, b.y + 51);
    await p.mouse.down();
  };
  await p.evaluate(() => {
    window.addEventListener(
      "gotpointercapture",
      (e) => {
        window.capture = e.target;
        window.pid = e.pointerId;
      },
      true,
    );
  });
  await grab();
  await p.mouse.move(660, 350, { steps: 12 });
  await p.evaluate(() => window.capture.releasePointerCapture(window.pid));
  let max = 0;
  for (let i = 1; i <= 18; i++) {
    const x = 660 - 18 * i,
      y = 350 + 9 * i;
    await p.mouse.move(x, y);
    if (i === 8) await p.setViewportSize({ width: 980, height: 740 });
    await p.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => r())),
    );
    const box = await pet.boundingBox();
    max = Math.max(max, Math.hypot(box.x + 29 - x, box.y + 51 - y));
  }
  console.log("max pointer drift after forced capture loss and resize", max);
  assert.ok(max < 2);
  await p.waitForTimeout(220);
  await p.mouse.up();
  const at = async (x, y) => {
    const b = await pet.boundingBox();
    assert.ok(
      Math.hypot(b.x + 29 - x, b.y + 51 - y) < 2,
      JSON.stringify({ b, x, y }),
    );
  };
  await at(336, 512);
  await grab();
  await p.mouse.move(588, 300, { steps: 10 });
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await p.mouse.up();
  await at(588, 300);
  await grab();
  await p.mouse.move(499, 260, { steps: 12 });
  await p.mouse.up();
  await p.waitForTimeout(60);
  await p.evaluate(() => {
    document.addEventListener(
      "pointerdown",
      (e) => {
        const b = e.target
          .closest("[data-companion=cat] button")
          ?.getBoundingClientRect();
        if (b) window.regrab = [e.clientX - b.left, e.clientY - b.top];
      },
      { capture: true, once: true },
    );
  });
  await grab();
  const [dx, dy] = await p.evaluate(() => window.regrab);
  await p.mouse.move(558, 431, { steps: 12 });
  await p.waitForTimeout(230);
  await p.mouse.up();
  await at(558 - dx + 29, 431 - dy + 51);
  assert.equal(await p.locator("#pet-portal").count(), 0);
  assert.deepEqual(errors, []);
  console.log("focus loss, re-grab during glide and stationary release passed");
} finally {
  await browser.close();
}

import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, seed, act, goal } from "../src/rules.js";
import { validate } from "../src/schema.js";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { processRequest } from "../server/garden.js";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [],
  url = "http://127.0.0.1:4173/",
  key = "garden.guest.v1";
const now = () => Math.floor(Date.now() / 1000);
async function setup(mobile = false) {
  const p = await browser.newPage({
    viewport: mobile
      ? { width: 375, height: 812 }
      : { width: 1366, height: 880 },
    hasTouch: mobile,
    isMobile: mobile,
  });
  p.on("pageerror", (e) => console.error(e.message) || errors.push(e.message));
  p.setDefaultTimeout(4000);
  await p.route(/^https:/, (r) => r.abort());
  await p.goto(url);
  return p;
}
async function start(p) {
  await p.click("#login");
  await p.waitForSelector("body:not(.locked)");
  if (p.viewportSize().width < 520)
    await p.tap(".desktop-icon[data-open=garden]");
  else await p.click(".desktop-icon[data-open=garden]");
  await p.waitForSelector(".g-pot");
}
const panel = (p, x) => p.click('#g-nav [data-v="' + x + '"]');
const shot = async (p, name) => {
  await p.waitForTimeout(600);
  await p.screenshot({ path: "evidence/" + name + ".png" });
};
try {
  for (const mobile of [false, true]) {
    const p = await setup(mobile);
    const s = fresh(now());
    s.level = 5;
    s.badges.fill(s.at);
    s.pets.forEach((x) => (x.mode = 2));
    for (let pos = 1; pos < 48; pos++) {
      seed(s, pos % 8, s.at);
      act(s, { type: "plant", pos, value: pos % 8 }, s.at);
    }
    s.pots.forEach((x, i) => {
      x.growth = goal(x.kind);
      s.book[x.kind].mature++;
      if (i % 4 === 0) {
        x.growth /= 2;
        s.book[x.kind].mature--;
      }
    });
    s.decor = true;
    s.pin = 1;
    s.priority = 3;
    await p.evaluate(
      ([key, s]) => localStorage.setItem(key, JSON.stringify(s)),
      [key, validate(s)],
    );
    await p.reload();
    await start(p);
    assert.equal(await p.locator(".g-pot").count(), 48);
    const pins = p.locator("#g-award-wall button");
    assert.equal(await pins.count(), 6);
    await p.waitForTimeout(550);
    assert.deepEqual(
      await pins.evaluateAll((buttons) =>
        buttons.map((b) => {
          const r = b.getBoundingClientRect();
          const hit = document.elementFromPoint(
            r.x + r.width / 2,
            r.y + r.height / 2,
          );
          return (
            b.contains(hit) || [
              hit?.className,
              hit?.id,
              hit?.parentElement?.dataset?.companion,
              r.x,
              r.y,
            ]
          );
        }),
      ),
      Array(6).fill(true),
    );
    assert.equal(await p.locator("#g-map .pet-corner").count(), 7);
    const marked = p.locator(".g-pot[data-priority]");
    await marked.waitFor();
    assert.equal(await marked.getAttribute("data-mark"), "");
    const halo = () =>
      marked
        .locator("canvas")
        .evaluate((c) => c.getContext("2d").getImageData(12, 39, 1, 1).data[3]);
    const alpha = await halo();
    assert.ok(alpha > 0 && alpha < 255);
    await marked.screenshot({
      path: "evidence/priority-full-" + (mobile ? "phone" : "desktop") + ".png",
    });
    await shot(p, "full-" + (mobile ? "phone" : "desktop"));
    await p.locator("#g-map").screenshot({
      path: "evidence/dense-" + (mobile ? "phone" : "desktop") + ".png",
    });
    await p.click('[data-slot="47"]');
    await p.waitForSelector("#g-sheet .g-intro");
    assert.ok(
      await p
        .locator("#g-sheet article")
        .evaluate((e) => e.scrollHeight <= e.clientHeight + 1),
    );
    await p.waitForSelector("[data-do=archive]");
    await p.locator("#g-sheet").screenshot({
      path: "evidence/mature-" + (mobile ? "phone" : "desktop") + ".png",
    });
    await p.click("[data-do=close]");
    await panel(p, "背包");
    await p.click("[data-do=sow]");
    assert.match(await p.innerText("#g-toast"), /满园/);
    await p.click("[data-do=close]");
    if (!mobile) {
      await p.click("[data-maximize=garden]");
      await p.click("[data-maximize=garden]");
      await p.click("#g-full");
      await p.waitForFunction(() => !!document.fullscreenElement);
      await p.click("#g-full");
      await p.waitForFunction(() => !document.fullscreenElement);
      const handle = p.locator("#window-garden .se");
      await handle.waitFor({ state: "visible" });
      const grip = await handle.boundingBox();
      await p.mouse.move(grip.x + 6, grip.y + 6);
      await p.mouse.down();
      await p.mouse.move(grip.x - 460, grip.y - 80);
      await p.mouse.up();
      assert.ok((await p.locator("#window-garden").boundingBox()).width < 450);
      await shot(p, "narrow");
    }
    await panel(p, "伙伴");
    await p.selectOption('[data-petmode="1"]', "0");
    await p.waitForSelector(".pet-corner.second.hidden", { state: "attached" });
    await panel(p, "设置");
    await p.selectOption("#g-city", "2");
    await p.waitForFunction(() =>
      document.querySelector("#g-forecast")?.textContent.includes("不可用"),
    );
    await p.click("[data-do=close]");
    await p.click("#g-time");
    await p.click("[data-v=tomato]");
    await p.click("[data-do=pause]");
    await p.click("[data-do=end]");
    await p.click("[data-do=confirmEnd]");
    await p.click("[data-close=garden]");
    await p.close();
    console.log("48, window, pets, weather failure, timer", mobile);
  }
  const bad = await setup();
  await bad.evaluate((k) => localStorage.setItem(k, "{bad"), key);
  await bad.reload();
  await bad.click("#login");
  await bad.click(".desktop-icon[data-open=garden]");
  await bad.waitForSelector("#g-sync");
  assert.match(await bad.innerText("#g-sync"), /损坏/);
  assert.equal(await bad.evaluate((k) => localStorage.getItem(k), key), "{bad");
  await bad.click("[data-close=garden]");
  for (const id of ["weather", "music", "clock", "about", "profile"]) {
    await bad.click(".desktop-icon[data-open=" + id + "]");
    await bad.click("[data-close=" + id + "]");
  }
  await bad.close();
  console.log("corrupt save preserved, original apps");
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync("migrations/0001_garden.sql", "utf8"));
  const db = {
    prepare: (q) => ({
      bind: (...a) => ({
        first: () => sql.prepare(q).get(...a),
        run: () => ({ meta: sql.prepare(q).run(...a) }),
      }),
    }),
    batch: (b) => b.map((x) => x.run()),
  };
  const cloud = await setup();
  let offline = false;
  const transport = async (route) => {
    if (offline) return route.abort();
    const result = await processRequest(
      db,
      "test",
      route.request().postDataJSON(),
      now(),
    );
    return route.fulfill({ status: result.status, json: result.body || {} });
  };
  await cloud.route("**/api/private/save", transport);
  await start(cloud);
  await cloud.goto(url + "?garden=login");
  await cloud.click("#g-confirm [data-do=local]");
  await cloud.waitForSelector("body:not(.locked)");
  await cloud.click(".desktop-icon[data-open=garden]");
  await cloud.waitForFunction(
    () => document.querySelector("#g-sync").textContent === "已同步",
  );
  await panel(cloud, "商店");
  offline = true;
  await cloud.click('[data-do=buy][data-v="0"]');
  await cloud.waitForFunction(() =>
    document.querySelector("#g-sync").textContent.includes("待同步"),
  );
  offline = false;
  await cloud.evaluate(() => window.dispatchEvent(new Event("online")));
  await cloud.waitForFunction(
    () => document.querySelector("#g-sync").textContent === "已同步",
  );
  assert.equal(
    JSON.parse(sql.prepare("SELECT snapshot FROM gardens").get().snapshot)
      .bag[0],
    1,
  );
  const phone = await setup(true);
  await phone.route("**/api/private/save", transport);
  await phone.goto(url + "?garden=login");
  await phone.click("#g-confirm [data-do=cloud]");
  await phone.waitForSelector("body:not(.locked)");
  await phone.click(".desktop-icon[data-open=garden]");
  await phone.waitForFunction(
    () => document.querySelector("#g-sync").textContent === "已同步",
  );
  await panel(phone, "背包");
  assert.match(await phone.innerText("#g-sheet"), /雏菊 × 1/);
  await phone.close();
  await cloud.evaluate(() => localStorage.removeItem("garden.account"));
  await cloud.goto(url + "?garden=login");
  await cloud.waitForSelector("#g-confirm");
  const before = sql.prepare("SELECT revision FROM gardens").get().revision;
  await cloud.click("#g-confirm [data-do=cancel]");
  await cloud.waitForSelector("#boot-status:text('已取消邮箱登录')");
  assert.equal(await cloud.locator("body.locked").count(), 1);
  assert.equal(
    sql.prepare("SELECT revision FROM gardens").get().revision,
    before,
  );
  console.log("local login transport, migration, network retry, cancel");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

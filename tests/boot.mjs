import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1280]) {
    let n = 0;
    const p = await browser.newPage({
      viewport: { width, height: width === 390 ? 740 : 800 },
    });
    const url = "http://127.0.0.1:4173/";
    await p.route(/^https:/, (r) => r.abort());
    await p.route("**/api/private/save", (r) => {
      n++;
      return r.fulfill({ status: 403, json: {} });
    });
    await p.goto(url);
    await p.evaluate(() => localStorage.setItem("garden.account", "old"));
    await p.reload();
    await p.getByRole("button", { name: /游客登录/ }).waitFor();
    await p.screenshot({ path: "evidence/boot-" + width + ".png" });
    await p.click("#login-email");
    assert.match(await p.innerText("#boot-status"), /本地预览/);
    await p.click("#login");
    await p.waitForSelector("body:not(.locked)");
    await p.click(".desktop-icon[data-open=garden]");
    await p.waitForSelector(".g-pot");
    assert.equal(n, 0);
    await p.goto(url + "?garden=login");
    await p.waitForFunction(() =>
      document.querySelector("#boot-status").textContent.includes("无权限"),
    );
    assert.equal(await p.locator("body.locked").count(), 1);
    await p.click("#login");
    await p.waitForSelector("body:not(.locked)");
    assert.equal(n, 1);
    console.log(
      width,
      "guest isolated, denied email stays locked, guest retry passed",
    );
    await p.close();
  }
} finally {
  await browser.close();
}

import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:4173");
  const url = await page.evaluate(async () => {
    const { drawCritter } = await import("/critters.js");
    const sheet = document.createElement("canvas"),
      tile = document.createElement("canvas");
    sheet.width = 1000;
    sheet.height = 720;
    tile.width = 40;
    tile.height = 48;
    const ctx = sheet.getContext("2d"),
      c = tile.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#527377";
    ctx.fillRect(0, 0, 1000, 720);
    ["cat", "dog", "bunny", "hamster", "penguin"].forEach((kind, i) => {
      [10, 2, 0].forEach((f, j) => {
        c.clearRect(0, 0, 40, 48);
        drawCritter(c, kind, f, j === 1, j === 2);
        ctx.drawImage(tile, i * 200, j * 240, 200, 240);
      });
    });
    const ears = (frame) => {
      c.clearRect(0, 0, 40, 48);
      drawCritter(c, "dog", frame, false);
      return [0, 20].map((x) => c.getImageData(x, 0, 20, 14).data.join(","));
    };
    const idle = ears(10),
      right = ears(32),
      left = ears(36);
    if (
      idle[0] !== right[0] ||
      idle[1] === right[1] ||
      idle[0] === left[0] ||
      idle[1] !== left[1]
    )
      throw Error("Expected independent ear motion");
    return sheet.toDataURL();
  });
  const { writeFile } = await import("node:fs/promises");
  await writeFile(
    "evidence/portraits.png",
    Buffer.from(url.split(",")[1], "base64"),
  );
} finally {
  await browser.close();
}

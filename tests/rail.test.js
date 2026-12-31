import test from "node:test";
import assert from "node:assert/strict";
import { fitGarden } from "../src/greenhouse.js";
import { config } from "../src/rules.js";
test("Rear edges of all six stand layouts stay inside both greenhouse rails", () => {
  const previous = globalThis.document;
  try {
    for (const [clientWidth, clientHeight] of [
      [310, 298],
      [390, 760],
      [540, 423],
      [868, 645],
      [1440, 810],
      [1280, 360],
    ]) {
      globalThis.document = {
        getElementById: () => ({
          offsetWidth: Math.min(60, Math.max(40, 0.08 * clientWidth)),
        }),
        querySelector: (selector) => ({
          offsetHeight: selector.includes("footer") ? 42 : 48,
        }),
      };
      for (const count of config.slots) {
        const { roof, points, size } = fitGarden(
          { clientWidth, clientHeight },
          count,
        );
        const sy = Math.min(1, roof / 76);
        for (const [x, y] of points) {
          const top =
            Math.round(y) - Math.round((Math.round(size / 2) * 13) / 23);
          const sill =
            (Math.max(0, Math.round(roof - 76)) +
              79 +
              Math.abs(Math.round(x) - 160) * 0.46) *
            sy;
          assert.ok(
            top - sill >= 3.99,
            JSON.stringify({
              clientWidth,
              clientHeight,
              count,
              x,
              y,
              top,
              sill,
            }),
          );
        }
      }
    }
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
});

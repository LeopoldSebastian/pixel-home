import test from "node:test";
import assert from "node:assert/strict";
import { fresh, act, settle, seed, stage } from "../src/rules.js";
const run = (s, n) => {
  while (n > 0) {
    settle(s, s.at + Math.min(n, 60));
    n -= 60;
  }
};
test("6 pots, 10 normal + 25 focus, break", () => {
  const s = fresh(1700000000);
  s.pots[0].growth = 0;
  for (let pos = 1; pos < 6; pos++) {
    seed(s, 0, s.at);
    act(s, { type: "plant", value: 0, pos }, s.at);
  }
  run(s, 600);
  act(s, { type: "start", value: "tomato" }, s.at);
  run(s, 1500);
  assert.ok(s.pots.every((p) => p.growth === 51000));
  assert.equal(s.spent, 5100);
  assert.equal(s.sun, 0);
  assert.equal(s.base, 3600);
  assert.equal(s.bonus, 20);
  run(s, 300);
  assert.equal(s.timer, null);
  assert.equal(s.base, 3900);
});
test("40 focus minutes, offline, pin, dry and resume", () => {
  const s = fresh(1700000000),
    p = s.pots[0];
  p.growth = 0;
  p.water = 0;
  act(s, { type: "pin", id: 1 }, s.at);
  run(s, 60);
  assert.equal(s.sun, 60);
  assert.equal(p.growth, 0);
  act(s, { type: "water", id: s.pin }, s.at);
  assert.equal(s.waterings, 1);
  act(s, { type: "start", value: "up" }, s.at);
  run(s, 2399);
  assert.equal(stage(p), 4);
  const before = structuredClone(s);
  settle(s, s.at + 2592000);
  assert.deepEqual({ ...s, at: before.at, notice: before.notice }, before);
  run(s, 1);
  assert.equal(stage(p), 5);
});

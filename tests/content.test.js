import test from "node:test";
import assert from "node:assert/strict";
import { fresh, config as C, stage, goal, seed, act } from "../src/rules.js";
import { advance, apply, visit } from "../src/game.js";
import { validate } from "../src/schema.js";
const t = 1700000000;
function run(s, n) {
  while (n > 0) {
    advance(s, s.at + Math.min(n, 60));
    n -= 60;
  }
  validate(s);
}
test("economy, level and full garden", () => {
  const s = fresh(t),
    op = { type: "expand" };
  assert.throws(() => apply(s, op, t));
  assert.deepEqual(s, fresh(t));
  s.coins = 500 * 60;
  apply(s, op, t);
  assert.equal(s.coins, 0);
  assert.equal(C.slots[s.level], 12);
  assert.deepEqual(s.pots, fresh(t).pots);
  s.coins = 30000 * 60;
  for (let i = 2; i <= 5; i++) apply(s, op, t);
  for (let pos = 1; pos < 48; pos++) {
    seed(s, 0, t);
    apply(s, { type: "plant", value: 0, pos }, t);
  }
  apply(s, { type: "buy", value: 0 }, t);
  const before = structuredClone(s);
  assert.throws(() => apply(s, { type: "move", value: 1, id: 1 }, t));
  assert.throws(() => apply(s, { type: "plant", value: 0, pos: 48 }, t));
  assert.deepEqual(s, before);
  run(s, 60);
  assert.equal(s.bag[0], 1);
});
test("coverage, shared rewards, frog and snowman", () => {
  const s = fresh(t);
  visit(s, t);
  visit(s, t);
  assert.equal(s.bonus, 10);
  s.pets[1].mode = 2;
  s.devices = [1, 1];
  s.pots[0].water = 2;
  run(s, 1);
  assert.equal(s.food, 0);
  assert.ok(s.pots[0].food > 89);
  assert.equal(s.waterings, 1);
  s.devices = [0, 0];
  s.pots[0].water = 0;
  run(s, 599);
  assert.equal(s.waterings, 2);
  assert.equal(s.base, 600);
  assert.ok(s.pots[0].water > 89.99);
});
test("pause, resume, break, achievements and maturity once", () => {
  const s = fresh(t);
  apply(s, { type: "start", value: "deep" }, t);
  run(s, 60);
  apply(s, { type: "pause" }, s.at);
  run(s, 60);
  assert.equal(s.total, 60);
  apply(s, { type: "pause" }, s.at);
  run(s, 2940);
  assert.equal(s.timer.rest, true);
  assert.equal(s.book[0].mature, 1);
  run(s, 600);
  assert.equal(s.timer, null);
  assert.ok(s.badges[0]);
  assert.equal(s.bonus, 15);
  apply(s, { type: "archive", id: 1 }, s.at);
  validate(s);
  assert.equal(s.book[0].mature, 1);
});
test("box, mutation, additive boosts and schema rejection", () => {
  const s = fresh(t);
  s.coins = 6000;
  apply(s, { type: "box" }, t, () => 0.9999);
  assert.equal(s.bag[6], 1);
  s.priority = 1;
  s.pots[0].food = 90;
  const before = s.pots[0].growth;
  run(s, 60);
  assert.equal(s.pots[0].growth - before, 1020);
  s.pots[0].growth = goal(0) - 1;
  const orig = Math.random;
  try {
    Math.random = () => 0;
    run(s, 1);
  } finally {
    Math.random = orig;
  }
  assert.equal(s.mutations, 1);
  for (const patch of [
    { email: "bad" },
    { bag: [] },
    { pin: 3 },
    { level: 6 },
    { coins: -1 },
    { nick: "<script>" },
    { timer: {} },
  ])
    assert.throws(() => validate({ ...s, ...patch }));
});
test("30 complete days, threshold badges, unique mature instances", () => {
  const s = fresh(t);
  for (let i = 0; i < 30; i++) {
    advance(s, t + i * 86400);
    apply(s, { type: "start", value: "custom", minutes: 1 }, s.at);
    run(s, 60);
  }
  assert.equal(s.streak, 30);
  assert.ok(s.badges[4]);
  assert.equal(s.bag[7], 1);
  for (let i = 0; i < 50; i++) {
    if (i) {
      seed(s, 0, s.at);
      apply(s, { type: "plant", value: 0, pos: 0 }, s.at);
    }
    s.pots[0].growth = goal(0) - 1;
    run(s, 1);
    apply(s, { type: "archive", id: i + 1 }, s.at);
  }
  assert.ok(s.badges[5]);
  assert.equal(s.bag[7], 2);
});

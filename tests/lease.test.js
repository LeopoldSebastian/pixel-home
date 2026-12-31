import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, goal, act } from "../src/rules.js";
import { apply, advance, visit } from "../src/game.js";
import { validate } from "../src/schema.js";
const t = 1700000000;
test("180s lease accepted, 181s frozen including active focus", () => {
  const s = fresh(t);
  apply(s, { type: "start", value: "up" }, t);
  advance(s, t + 180);
  assert.equal(s.total, 180);
  const b = structuredClone(s);
  advance(s, s.at + 181);
  assert.deepEqual({ ...s, at: b.at, notice: b.notice }, b);
  advance(s, s.at + 120);
  assert.equal(s.total, 300);
  validate(s);
});
test("focus time thresholds award once, custom completion and pause", () => {
  const s = fresh(t);
  for (const [i, hours] of [
    [1, 10],
    [2, 100],
    [3, 1000],
  ]) {
    s.total = s.online = hours * 3600 - 1;
    s.days = {};
    for (let n = s.total, j = 0; n > 0; n -= 86400, j++)
      s.days[new Date((t - 86400 * j) * 1000).toISOString().slice(0, 10)] =
        Math.min(n, 86400);
    if (!s.timer) apply(s, { type: "start", value: "up" }, s.at);
    advance(s, s.at + 1);
    assert.ok(s.badges[i]);
  }
  assert.equal(s.bag[4], 1);
  assert.equal(s.bag[7], 1);
});
test("dry after 150 minutes, fertilizer expires, priority and boost", () => {
  const s = fresh(t);
  s.pots[0].kind = 7;
  s.pets[0].mode = 0;
  apply(s, { type: "fertilize", id: 1 }, s.at);
  for (let i = 0; i < 150; i++) advance(s, s.at + 60);
  const p = s.pots[0],
    before = p.growth;
  assert.equal(p.food, 0);
  assert.equal(p.water, 0);
  for (let i = 0; i < 10; i++) advance(s, s.at + 60);
  assert.equal(p.growth, before);
  assert.equal(s.sun, 600);
  apply(s, { type: "boost" }, s.at);
  apply(s, { type: "water", id: 1 }, s.at);
  advance(s, s.at + 60);
  assert.equal(p.growth - before, 1200);
});

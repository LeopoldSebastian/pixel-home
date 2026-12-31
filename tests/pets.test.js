import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh } from "../src/rules.js";
import { apply, advance } from "../src/game.js";
import { validate } from "../src/schema.js";
test("legacy companion migration and independent settings", () => {
  const s = fresh(1700000000);
  s.pets = [
    { mode: 4, love: 50, last: 1 },
    { mode: 0, love: 77, last: 2 },
  ];
  const old = structuredClone(s.pets);
  validate(s);
  validate(s);
  assert.equal(s.pets.length, 7);
  assert.deepEqual(s.pets.slice(0, 2), old);
  for (let id = 0; id < 7; id++) apply(s, { type: "pet", id, value: 3 }, s.at);
  advance(s, s.at + 60);
  assert.equal(s.base, 60);
  apply(s, { type: "petting", id: 6 }, s.at);
  assert.equal(s.pets[6].love, 1);
  assert.equal(s.pets[5].love, 0);
  assert.throws(() => apply(s, { type: "pet", id: 7, value: 3 }, s.at));
  assert.throws(() => validate({ ...s, pets: s.pets.slice(0, 4) }));
});

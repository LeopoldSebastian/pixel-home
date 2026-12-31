import { config as C, int, goal, fresh, stage } from "./rules.js";
const date = (x) =>
  typeof x === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(x) &&
  Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString().startsWith(x);
const list = (x, n) => Array.isArray(x) && x.length === n;
const plain = (x) => x && Object.getPrototypeOf(x) === Object.prototype;
const keys = (x, ref) =>
  plain(x) &&
  Object.keys(x).length === Object.keys(ref).length &&
  Object.keys(ref).every((k) => Object.hasOwn(x, k));
const flag = (x) => typeof x === "boolean";
export const safeName = (x) =>
  typeof x === "string" && /^[\p{L}\p{N} _·-]{1,16}$/u.test(x) && !!x.trim();
export function validate(s) {
  const ok = (x) => {
    if (!x) throw Error("存档格式或数值异常，未覆盖原件");
  };
  const ref = fresh(1);
  ok(
    keys(s, ref) &&
      s.v === C.version &&
      int(s.at, 253402214400) &&
      s.at > 0 &&
      Number.isInteger(s.zone) &&
      Math.abs(s.zone) <= 840,
  );
  for (const k of [
    "serial",
    "online",
    "sun",
    "spent",
    "coins",
    "base",
    "bonus",
    "waterings",
    "food",
    "total",
    "streak",
    "mutations",
  ])
    ok(int(s[k], 1e12));
  ok(
    int(s.level, 5) &&
      int(s.city, C.cities.length - 1) &&
      int(s.avatar, 7) &&
      safeName(s.nick) &&
      flag(s.quiet) &&
      flag(s.decor) &&
      int(s.boost, C.boostSeconds),
  );
  ok(
    typeof s.notice === "string" &&
      s.notice.length <= 150 &&
      ((!s.login && s.login === "") || date(s.login)) &&
      (s.lastDay === "" || date(s.lastDay)),
  );
  ok(
    list(s.devices, 2) &&
      s.devices.every((n) => int(n, 4)) &&
      (list(s.pets, 2) || list(s.pets, C.companions.length)) &&
      s.pets.every(
        (p) =>
          keys(p, ref.pets[0]) &&
          int(p.mode, 4) &&
          int(p.love) &&
          int(p.last, s.at),
      ),
  );
  ok(list(s.badges, C.badges.length) && s.badges.every((n) => int(n, s.at)));
  ok(
    list(s.bag, C.plants.length) &&
      s.bag.every((x) => int(x, 1e9)) &&
      list(s.book, s.bag.length),
  );
  ok(Array.isArray(s.pots) && s.pots.length <= C.slots[s.level]);
  const ids = new Set(),
    positions = new Set();
  for (const p of s.pots) {
    ok(
      keys(p, ref.pots[0]) &&
        int(p.id, s.serial) &&
        p.id > 0 &&
        !ids.has(p.id) &&
        int(p.pos, C.slots[s.level] - 1) &&
        !positions.has(p.pos),
    );
    ok(
      int(p.kind, s.bag.length - 1) &&
        safeName(p.name) &&
        int(p.date, s.at) &&
        int(p.growth, goal(p.kind)) &&
        int(p.age, s.online) &&
        flag(p.trim),
    );
    for (const k of ["water", "food", "health"])
      ok(Number.isFinite(p[k]) && p[k] >= 0 && p[k] <= 100);
    ids.add(p.id);
    positions.add(p.pos);
  }
  for (const id of [s.pin, s.priority]) ok(id === 0 || ids.has(id));
  s.book.forEach((b, i) => {
    const pots = s.pots.filter((p) => p.kind === i);
    ok(
      keys(b, ref.book[0]) &&
        int(b.first, s.at) &&
        int(b.count, s.serial) &&
        int(b.mature, b.count) &&
        b.mature >= pots.filter((p) => stage(p) === 5).length &&
        b.count === b.mature + pots.filter((p) => stage(p) !== 5).length &&
        (!(b.count + s.bag[i]) || b.first),
    );
  });
  ok(s.book.reduce((n, b) => n + b.count, 0) === s.serial);
  ok(
    plain(s.days) &&
      Object.entries(s.days).every(([k, n]) => date(k) && int(n, 86400)) &&
      Object.values(s.days).reduce((a, b) => a + b, 0) === s.total &&
      s.total <= s.online,
  );
  const mode = (m) => typeof m === "string" && Object.hasOwn(C.modes, m);
  ok(
    Array.isArray(s.history) &&
      s.history.length <= 1000 &&
      s.history.every(
        (h) =>
          keys(h, { end: 0, seconds: 0, mode: "", complete: false }) &&
          int(h.end, s.at) &&
          int(h.seconds, s.total) &&
          mode(h.mode) &&
          flag(h.complete),
      ),
  );
  const a = s.timer;
  if (a !== null) {
    ok(
      keys(a, { mode: "", rest: false, paused: false, limit: 0, elapsed: 0 }) &&
        mode(a.mode) &&
        flag(a.rest) &&
        flag(a.paused) &&
        int(a.limit, 86400) &&
        int(a.elapsed, s.online) &&
        (!a.limit || a.elapsed < a.limit),
    );
    ok(
      a.mode === "custom"
        ? !a.rest && a.limit > 0 && a.limit % 60 === 0
        : a.limit === C.modes[a.mode][+a.rest] * 60 && (!a.rest || a.limit),
    );
  }
  // V1.0–1.1 only stored the two original companions.
  if (s.pets.length === 2) {
    const disabled = s.pets.every((p) => !p.mode);
    for (const p of ref.pets.slice(2))
      s.pets.push({ ...p, mode: disabled ? 0 : p.mode });
  }
  return s;
}

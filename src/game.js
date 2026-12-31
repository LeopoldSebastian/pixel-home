import {
  act,
  settle,
  config as C,
  day,
  reward,
  pay,
  seed,
  care,
  check,
  int,
  stage,
} from "./rules.js";
import { safeName } from "./schema.js";
export function visit(s, t) {
  const d = day(s, t);
  if (s.login !== d) {
    s.login = d;
    reward(s, C.login);
    if (!s.notice.includes("冻结")) s.notice = "今日首次登录 +10 金币";
  }
}
function awards(s, t) {
  const list = [
    s.history.some((h) => h.complete),
    s.total >= 36000,
    s.total >= 360000,
    s.total >= 3600000,
    s.streak >= 30,
    s.book.reduce((n, b) => n + b.mature, 0) >= 50,
  ];
  list.forEach((ok, i) => {
    if (ok && !s.badges[i]) {
      s.badges[i] = t;
      if (i === 1) seed(s, 4, t);
      if (i >= 3) seed(s, 7, t);
      s.notice = "获得徽章 · " + C.badges[i];
    }
  });
}
const hooks = {
  before(s, p) {
    if (
      p.water < C.trigger &&
      p.pos < (C.coverage[s.devices[0] - 1] || 0) &&
      (s.online - 1) % C.interval[s.devices[0] - 1] === 0
    )
      care(s, p, false, true);
    if (
      p.food < C.trigger &&
      s.food &&
      (s.online - 1) % C.interval[s.devices[1] - 1] === 0 &&
      p.pos < (C.coverage[s.devices[1] - 1] || 0)
    )
      care(s, p, true, true);
    if (
      p.water < C.trigger &&
      s.pets[0].mode &&
      s.online % C.frogEvery === 0 &&
      !s._frog
    ) {
      care(s, p, false, true);
      s._frog = true;
      s.notice = "奶蛙为" + p.name + "浇了水";
    }
  },
  mature(s, p, t, rng) {
    if (s.priority === p.id && p.food > 0 && rng() < C.mutation) {
      seed(s, 7, t);
      s.mutations++;
      s.notice = "变异成功 · 获得极光玫瑰";
    }
    awards(s, t);
  },
  tick(s, t) {
    delete s._frog;
    if (s.online % 1800 === 0) for (const p of s.pets) if (p.mode) p.love++;
    if (
      (s.total % 36000 === 0 &&
        s.total &&
        s.timer &&
        !s.timer.paused &&
        !s.timer.rest) ||
      s.history[0]?.end === t
    )
      awards(s, t);
  },
  action(s, { type, id, value: v, avatar }, t, rng) {
    switch (type) {
      case "buy":
        check(int(v, 3));
        pay(s, C.plants[v][4]);
        seed(s, v, t);
        s.notice = "已放入背包 · " + C.plants[v][0];
        break;
      case "food":
        pay(s, C.fertilizer);
        s.food++;
        break;
      case "decor":
        check(!s.decor);
        pay(s, C.decor);
        s.decor = true;
        break;
      case "box": {
        pay(s, C.box);
        let n = rng() * 100;
        const k = C.pool[C.odds.findIndex((x) => (n -= x) < 0)];
        seed(s, k, t);
        s.notice = "开出 · " + C.plants[k][0];
        break;
      }
      case "device":
        check(int(v, 1) && s.devices[v] < 4);
        pay(s, C.device[s.devices[v]]);
        s.devices[v]++;
        break;
      case "expand":
        check(s.level < 5);
        pay(s, C.expand[s.level + 1]);
        s.level++;
        break;
      case "boost":
        check(!s.boost && s.sun >= 60 * C.boostCost, "阳光不足或正在加速");
        s.sun -= 60 * C.boostCost;
        s.spent += 60 * C.boostCost;
        s.boost = C.boostSeconds;
        break;
      case "city":
        check(int(v, C.cities.length - 1));
        s.city = v;
        break;
      case "profile":
        check(safeName(v) && int(avatar, 7), "昵称限 1–16 个字母、汉字或数字");
        s.nick = v;
        s.avatar = avatar;
        break;
      case "quiet":
        s.quiet = !s.quiet;
        break;
      case "switch":
        check(int(v, 1));
        s.pets.forEach((p, i) => (p.mode = i === v ? 1 : 0));
        break;
      case "pet":
        check(int(id, C.companions.length - 1) && int(v, 4));
        s.pets[id].mode = v;
        break;
      case "petting":
      case "feed": {
        check(int(id, C.companions.length - 1));
        const p = s.pets[id];
        if (type === "feed") {
          pay(s, C.feed);
          p.love += 3;
        } else if (t - p.last >= 60) {
          p.last = t;
          p.love++;
        }
        break;
      }
      default:
        check(false);
    }
  },
};
export const advance = (s, t) => settle(s, t, hooks);
export function apply(s, o, t, rng) {
  act(s, o, t, hooks, rng);
  awards(s, t);
  return s;
}

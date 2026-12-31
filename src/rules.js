// v1. Durations in seconds. Sun and coins use sixtieths, growth uses tenths of a second.
export const config = {
  version: 1,
  beat: 60,
  lease: 180,
  slots: [6, 12, 18, 24, 36, 48],
  expand: [0, 500, 1500, 3000, 6000, 10000],
  hours: [2, 6, 15, 30, 60, 100],
  rarity: ["普通·白", "优良·绿", "稀有·蓝", "史诗·紫", "传说·金", "隐藏·彩"],
  stages: ["种子", "发芽", "幼苗", "成长", "开花", "盛开"],
  threshold: [0, 0.05, 0.15, 0.4, 0.8, 1],
  waterSeconds: 90,
  foodSeconds: 36,
  priority: 5,
  fertile: 2,
  starter: 0.15,
  login: 10,
  tomato: 20,
  modes: { tomato: [25, 5], deep: [50, 10], custom: [0, 0], up: [0, 0] },
  plants: [
    ["雏菊", 0, "#fff9d7", "小小白花，傍晚收拢花瓣。", 8, 15],
    ["珊瑚郁金香", 0, "#ff846a", "朝阳里透着杏色的杯盏。", 10, 18],
    ["柠檬向日葵", 1, "#ffd34a", "追着最亮的那束光。", 45, 35],
    ["铃兰", 1, "#bdf8cb", "绿叶下挂着一串小铃铛。", 55, 40],
    ["星蓝绣球", 2, "#81b6ff", "细碎的星光聚成一簇。", 0, 75],
    ["紫藤", 3, "#c298fa", "紫色花瀑垂落架边。", 0, 120],
    ["金莲", 4, "#ffb437", "金色花心在夜里依旧明亮。", 0, 220],
    ["极光玫瑰", 5, "#ff92d8", "在悉心照料下留下彩色的种子。", 0, 360],
  ],
  boostCost: 10,
  boostSeconds: 300,
  box: 80,
  odds: [50, 30, 12, 6, 2],
  pool: [2, 3, 4, 5, 6],
  mutation: 0.05,
  fertilizer: 6,
  device: [80, 180, 450, 950],
  coverage: [3, 6, 12, 48],
  interval: [30, 15, 5, 1],
  trigger: 30,
  refill: 90,
  companions: [
    ["naiwa", "奶蛙"],
    ["snowman", "小雪人"],
    ["cat", "橘猫"],
    ["dog", "柯基"],
    ["bunny", "垂耳兔"],
    ["hamster", "仓鼠"],
    ["penguin", "小企鹅"],
  ],
  frogEvery: 600,
  snow: 0.8,
  feed: 3,
  decor: 35,
  badges: [
    "初次萌芽",
    "辛勤园丁",
    "百时花园",
    "时间的馈赠",
    "日夜耕耘",
    "森林之主",
  ],
  cities: [
    ["关闭"],
    ["南京", 32.06, 118.8],
    ["上海", 31.23, 121.47],
    ["北京", 39.9, 116.4],
    ["广州", 23.13, 113.26],
    ["深圳", 22.54, 114.06],
    ["哈尔滨", 45.8, 126.53],
    ["成都", 30.57, 104.07],
    ["东京", 35.68, 139.69],
  ],
};
const C = config;
export function check(ok, msg = "无效操作") {
  if (!ok) throw Error(msg);
}
export const int = (x, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(x) && x >= 0 && x <= max;
export const goal = (k) => C.hours[C.plants[k][1]] * 36000;
export function stage(p) {
  return C.threshold.findLastIndex((t) => p.growth >= goal(p.kind) * t);
}
export const day = (s, t) =>
  new Date((t + s.zone * 60) * 1000).toISOString().slice(0, 10);
export function seed(s, k, t) {
  s.bag[k]++;
  s.book[k].first ||= t;
}
function plant(s, k, pos, t) {
  check(int(k, C.plants.length - 1) && s.bag[k] > 0, "没有这种种子");
  check(
    int(pos, C.slots[s.level] - 1) && !s.pots.some((p) => p.pos === pos),
    "盆位已占用",
  );
  s.bag[k]--;
  s.book[k].count++;
  s.pots.push({
    id: ++s.serial,
    kind: k,
    name: C.plants[k][0],
    pos,
    date: t,
    growth: 0,
    water: 100,
    food: 0,
    health: 100,
    age: 0,
    trim: false,
  });
}
export function fresh(t, zone = 480, pet = "naiwa") {
  const s = {
    v: C.version,
    zone,
    at: t,
    online: 0,
    serial: 0,
    level: 0,
    sun: 0,
    spent: 0,
    coins: 0,
    base: 0,
    bonus: 0,
    bag: C.plants.map(() => 0),
    book: C.plants.map(() => ({ first: 0, count: 0, mature: 0 })),
    pots: [],
    pin: 0,
    priority: 0,
    waterings: 0,
    food: 1,
    timer: null,
    history: [],
    days: {},
    total: 0,
    streak: 0,
    lastDay: "",
    login: "",
    boost: 0,
    devices: [0, 0],
    decor: false,
    pets: C.companions.map(([name]) => ({
      mode: name === pet ? 1 : name === "cat" ? 3 : name === "dog" ? 4 : 0,
      love: 0,
      last: 0,
    })),
    badges: C.badges.map(() => 0),
    city: 0,
    nick: "园丁",
    avatar: 0,
    quiet: false,
    notice: "欢迎来到温室",
    mutations: 0,
  };
  seed(s, 0, t);
  seed(s, 1, t);
  plant(s, 0, 0, t);
  s.pots[0].growth = goal(0) * C.starter;
  return s;
}
export const find = (s, id) => s.pots.find((p) => p.id === id);
export function reward(s, n) {
  s.coins += n * 60;
  s.bonus += n;
}
export function pay(s, n) {
  check(s.coins >= 60 * n, "金币不足");
  s.coins -= 60 * n;
}
function finish(s, t, complete) {
  const a = s.timer;
  if (!a.rest && a.elapsed) {
    const d = day(s, t);
    s.history.unshift({ end: t, seconds: a.elapsed, mode: a.mode, complete });
    s.history.length = Math.min(s.history.length, 1000);
    if (complete) {
      if (s.lastDay !== d) {
        s.streak = day(s, t - 86400) === s.lastDay ? s.streak + 1 : 1;
        s.lastDay = d;
      }
      if (a.mode === "tomato") reward(s, C.tomato);
      for (const pet of s.pets) if (pet.mode) pet.love += 5;
      s.notice = "专注完成" + (a.mode === "tomato" ? " · 额外 +20 金币" : "");
    }
  }
  const rest = C.modes[a.mode][1] * 60;
  s.timer =
    complete && rest && !a.rest
      ? { mode: a.mode, rest: true, paused: false, elapsed: 0, limit: rest }
      : null;
}
export function care(s, p, food, auto = false) {
  if (food) {
    check(s.food > 0, "肥料不足");
    check(p.food < 100, "肥力已满");
    s.food--;
    p.food = auto ? C.refill : 100;
  } else {
    p.water = auto ? C.refill : 100;
    s.waterings++;
  }
  p.health = 100;
}
export function settle(s, now, hooks = {}, rng = Math.random) {
  const dt = now - s.at;
  if (dt <= 0) return;
  if (dt > C.lease) {
    s.at = now;
    s.notice = "超过 180 秒未确认，期间进度已冻结";
    return;
  }
  for (let t = s.at + 1; t <= now; t++) {
    const a = s.timer,
      focus = a && !a.rest && !a.paused,
      rate = focus ? 3 : 1;
    s.online++;
    s.base += focus ? 2 : 1;
    s.coins += focus ? 2 : 1;
    s.sun += rate;
    if (focus) {
      const d = day(s, t);
      s.days[d] = (s.days[d] || 0) + 1;
      s.total++;
    }
    let growing = false;
    for (const p of s.pots) {
      p.age++;
      if (stage(p) === 5) continue;
      hooks.before?.(s, p, t);
      if (p.water > 0) {
        growing = true;
        p.growth = Math.min(
          goal(p.kind),
          p.growth +
            rate *
              (10 +
                (s.priority === p.id ? C.priority : 0) +
                (p.food > 0 ? C.fertile : 0) +
                (s.boost ? 10 : 0)),
        );
        p.water = Math.max(
          0,
          p.water - (s.pets[1].mode ? C.snow : 1) / C.waterSeconds,
        );
        if (p.water < 1e-8) p.water = 0;
        if (stage(p) === 5) {
          const b = s.book[p.kind];
          if (!b.mature++) reward(s, C.plants[p.kind][5]);
          s.notice = p.name + " 盛开了！";
          hooks.mature?.(s, p, t, rng);
        }
      }
      p.food = Math.max(0, p.food - 1 / C.foodSeconds);
      if (p.food < 1e-8) p.food = 0;
      p.health = p.water > 0 ? 100 : 70;
    }
    if (growing) {
      s.sun -= rate;
      s.spent += rate;
    }
    if (s.boost) s.boost--;
    if (a && !a.paused && ++a.elapsed === a.limit) finish(s, t, true);
    hooks.tick?.(s, t);
  }
  s.at = now;
}
export function act(s, o, t, hooks = {}, rng = Math.random) {
  const { type, id, value } = o,
    p = find(s, id);
  switch (type) {
    case "plant":
      plant(s, value, o.pos, t);
      break;
    case "move":
      check(
        p &&
          int(value, C.slots[s.level] - 1) &&
          !s.pots.some((x) => x.pos === value),
        "请移到空盆位",
      );
      p.pos = value;
      break;
    case "pin":
    case "priority":
      check(p || id === 0);
      s[type] = id;
      break;
    case "water":
    case "fertilize":
      check(p);
      care(s, p, type === "fertilize");
      break;
    case "trim":
      check(p);
      p.trim = !p.trim;
      break;
    case "archive":
      check(p && stage(p) === 5, "仅盛开后可收藏");
      s.pots.splice(s.pots.indexOf(p), 1);
      if (s.pin === id) s.pin = 0;
      if (s.priority === id) s.priority = 0;
      break;
    case "start":
      check(
        !s.timer && Object.hasOwn(C.modes, value) && typeof value === "string",
      );
      if (value === "custom")
        check(int(o.minutes, 1440) && o.minutes > 0, "请输入 1–1440 分钟");
      s.timer = {
        mode: value,
        rest: false,
        paused: false,
        elapsed: 0,
        limit: (value === "custom" ? o.minutes : C.modes[value][0]) * 60,
      };
      break;
    case "pause":
      check(s.timer);
      s.timer.paused = !s.timer.paused;
      break;
    case "end":
      check(s.timer);
      finish(s, t, s.timer.mode === "up");
      break;
    default:
      check(hooks.action, "未知操作");
      hooks.action(s, o, t, rng);
  }
  return s;
}

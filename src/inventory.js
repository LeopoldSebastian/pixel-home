import { config as C, stage, goal } from "./rules.js";
import { plantArt } from "./greenhouse.js";
import { itemIcon } from "./garden-tools.js";

export const categories = {
  成就: ["全部", "已解锁", "未解锁"],
  商店: ["种子", "用品", "设备"],
  背包: ["种子", "物资", "挂件", "统计"],
};

const pot = (kind, id = "") =>
  `<canvas width="48" height="52" data-kind="${kind}" data-pot="${id}" aria-hidden="true"></canvas>`;
const row = (icon, name, detail, action = "") => `<div class="g-stock">
  <span class="g-thumb">${icon}</span>
  <div><strong>${name}</strong><small>${detail}</small></div>
  ${action}</div>`;
const quantity = (n) => ` <em>× ${n}</em>`;
const meta = (k) => {
  const rarity = C.plants[k][1];
  return C.rarity[rarity].split("·")[0] + " · " + C.hours[rarity] + " 小时";
};
const note = (text) => `<p class="g-stock-note">${text}</p>`;
const state = (text) => `<span class="g-stock-state">${text}</span>`;

export function inventory(tab, category, s, btn) {
  const coins = Math.floor(s.coins / 60);
  const price = (action, n, v = "", label = "购买") => {
    const shortfall = action === "buy" && coins < n;
    const reason = shortfall ? "，还差 " + (n - coins) + " 金币" : "";
    return `<button class="g-price" data-do="${action}" data-v="${v}" aria-label="${label}，${n} 金币${reason}" ${shortfall ? "disabled" : ""}>${itemIcon("金币")}${n}</button>`;
  };
  const { slots, plants } = C;
  if (tab === "商店") {
    if (category === "种子")
      return plants
        .slice(0, 4)
        .map(([name, , , , cost], i) =>
          row(
            pot(i),
            name,
            meta(i) + " · 持有 " + s.bag[i] +
              (coins < cost ? `<span class="g-shortfall"> · 还差 ${cost - coins}</span>` : ""),
            price("buy", cost, i, "购买" + name),
          ),
        )
        .join("");
    if (category === "用品")
      return [
        row(
          itemIcon("施肥"),
          "肥料",
          "每袋补满一盆肥力",
          price("food", C.fertilizer),
        ),
        row(
          itemIcon("彩灯"),
          "温室彩灯",
          "永久装饰",
          s.decor ? state("已点亮") : price("decor", C.decor),
        ),
        row(
          itemIcon("盲盒"),
          "种子盲盒",
          "随机获得一颗种子",
          price("box", C.box),
        ),
        '<div class="g-odds"><strong>盲盒概率</strong>' +
          C.pool
            .map((k, i) => `<span>${plants[k][0]} <b>${C.odds[i]}%</b></span>`)
            .join("") +
          "</div>",
      ].join("");
    return (
      s.devices
        .map((level, i) => {
          const name = i ? "施肥器" : "洒水器";
          const range = (n) =>
            "前" +
            Math.min(slots[s.level], C.coverage[n - 1]) +
            "盆 · 每" +
            C.interval[n - 1] +
            "秒";
          const next = level < C.device.length;
          const detail =
            (level ? range(level) : "购入后 " + range(1)) +
            (level && next ? "<br>升级后 " + range(level + 1) : "") +
            (i && !s.food ? " · 缺肥料" : "");
          return row(
            itemIcon(name),
            name + (level ? " Lv." + level : ""),
            detail,
            next
              ? price(
                  "device",
                  C.device[level],
                  i,
                  (level ? "升级" : "购买") + name,
                )
              : state("满级"),
          );
        })
        .join("") +
      row(
        itemIcon("扩建"),
        "温室扩建",
        slots[s.level] +
          " 盆" +
          (slots[s.level + 1] ? " → " + slots[s.level + 1] + " 盆" : ""),
        slots[s.level + 1]
          ? price("expand", C.expand[s.level + 1])
          : state("已满级"),
      ) +
      note(
        "设备永久有效。在线时水分或肥力低于 " +
          C.trigger +
          " 自动补至 " +
          C.refill +
          "，施肥每次消耗一袋。各级覆盖前 3、6、12 盆和全园。",
      )
    );
  }
  switch (category) {
    case "种子":
      return (
        s.bag
          .map((n, k) =>
            n
              ? row(
                  pot(k),
                  plants[k][0] + quantity(n),
                  meta(k),
                  btn("sow", "种植", k),
                )
              : "",
          )
          .join("") ||
        `<div class="g-stock-empty">${itemIcon("背包")}<strong>还没有种子</strong>${btn("panel", "去商店", "商店")}</div>`
      );
    case "物资":
      return (
        row(
          itemIcon("施肥"),
          "肥料" + quantity(s.food),
          "在花园选择施肥工具",
          '<button data-do="panel" data-v="商店" data-group="用品">补货</button>',
        ) +
        row(
          itemIcon("阳光"),
          "阳光" + quantity(Math.floor(s.sun / 60)),
          C.boostCost + " 阳光加速 " + C.boostSeconds / 60 + " 分钟",
          s.boost ? state("加速中 " + s.boost + "s") : btn("boost", "加速"),
        )
      );
    case "挂件":
      return (
        s.pots
          .slice()
          .sort((a, b) => a.pos - b.pos)
          .map((p) =>
            row(
              pot(p.kind, p.id),
              p.name,
              "第 " + (p.pos + 1) + " 盆 · " + C.stages[stage(p)],
              btn("widget", s.pin === p.id ? "隐藏" : "固定", p.id),
            ),
          )
          .join("") || note("种下植物后，就能把它固定在桌面。")
      );
    case "统计":
      return (
        row(
          itemIcon("阳光"),
          "阳光",
          "产出 / 消耗",
          state(
            Math.floor((s.spent + s.sun) / 60) +
              " / " +
              Math.floor(s.spent / 60),
          ),
        ) +
        row(
          itemIcon("金币"),
          "金币",
          "基础 / 额外",
          state(Math.floor(s.base / 60) + " / " + s.bonus),
        ) +
        row(itemIcon("浇水"), "浇水", "累计次数", state(s.waterings))
      );
  }
}

export function drawStock(article, s) {
  for (const canvas of article.querySelectorAll(".g-thumb canvas")) {
    const id = Number(canvas.dataset.pot),
      kind = Number(canvas.dataset.kind);
    const plant = id
      ? s.pots.find((p) => p.id === id)
      : { kind, growth: goal(kind), trim: false };
    plantArt(canvas, plant, !!id && id === s.priority);
  }
}

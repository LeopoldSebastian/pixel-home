import { loveBar } from "./affection.js";
import { badge } from "./badges.js";
import { itemIcon } from "./garden-tools.js";
import { petPortrait } from "./pet.js";
import { config as C, day } from "./rules.js";
export const avatars = ["🌱", "🌷", "🌻", "🌿", "🫐", "🍇", "🌙", "🌈"];
export const names = C.companions.map(([, name]) => name);
export function panels(tab, s, btn, line, category) {
  const options = (items, value) =>
    items
      .map(
        (x, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === value ? "selected" : "") +
          ">" +
          x +
          "</option>",
      )
      .join("");
  switch (tab) {
    case "图鉴":
      return (
        line(
          "已收集 " +
            s.book.filter((b) => b.first).length +
            " / " +
            C.plants.length,
          "隐藏变异 " + s.mutations,
        ) +
        s.book
          .map((b, k) => {
            const [name, r, color, intro, , bonus] = C.plants[k];
            const stats = b.first
              ? `<div class="g-entry-stats">
                   <span>首次获得 ${day(s, b.first)}</span>
                   <span>培养 ${b.count} · 盛开 ${b.mature}</span>
                 </div>`
              : "";
            return `<div class="g-entry">
              <canvas width="48" height="52" data-kind="${k}" role="img" aria-label="${b.first ? name + "盛开形态" : "未收集植物剪影"}"></canvas>
              <div class="g-entry-title">
                <strong style="--flower:${color}">${b.first ? name : "？？？"}</strong>
                <span>${C.rarity[r]} · ${C.hours[r]}h</span>
              </div>
              ${
                b.first
                  ? `<div class="g-entry-intro">${intro}</div>
                <div class="g-entry-foot"><span>首次盛开 +${bonus} 金币</span>${stats}</div>`
                  : '<div class="g-entry-unknown">尚未发现</div>'
              }
            </div>`;
          })
          .join("") +
        "重点培养且有肥力的植物在盛开时有 5% 概率变异。"
      );
    case "成就": {
      const hours = Math.floor(s.total / 3600);
      const blooms = s.book.reduce((n, b) => n + b.mature, 0);
      const goals = [
        ["首次完成专注", 0, 1, "次"],
        ["累计专注 10 小时", hours, 10, "小时"],
        ["累计专注 100 小时", hours, 100, "小时"],
        ["累计专注 1000 小时", hours, 1000, "小时"],
        ["连续专注 30 天", s.streak, 30, "天"],
        ["累计盛开 50 株", blooms, 50, "株"],
      ];
      return (
        C.badges
          .map((name, i) => {
            const earned = s.badges[i];
            if (
              (category === "已解锁" && !earned) ||
              (category === "未解锁" && earned)
            )
              return "";
            const [goal, n, total, unit] = goals[i];
            const reward =
              i === 1 ? C.plants[4][0] : i >= 3 ? C.plants[7][0] : "";
            return `<div class="g-stock g-award ${earned ? "earned" : "locked"}">
          <span class="g-thumb"><img src="${badge(i)}" alt="" draggable="false"></span>
          <div><strong>${name}</strong><small>${goal}</small>
          ${reward ? `<small class="g-gift">${earned ? "已赠" : "奖励"} · ${reward}</small>` : ""}</div>
          <div class="g-progress">${earned ? `<b>已解锁</b><small>${day(s, earned)}</small>` : `<span aria-label="未解锁，${n} / ${total} ${unit}">${n} / ${total}</span><progress value="${n}" max="${total}"></progress>`}</div>
        </div>`;
          })
          .join("") ||
        `<div class="g-stock-empty">${itemIcon("成就")}${category === "已解锁" ? "还没有解锁徽章" : "全部徽章已解锁"}</div>`
      );
    }
    case "伙伴":
      return (
        '<p class="pet-help">投喂一次增加 3 点好感度。拖动伙伴可在桌面和温室之间切换。</p>' +
        s.pets
          .map(
            (p, i) => `<div class="g-stock pet-setting">
          <span class="g-thumb"><img src="${petPortrait(i)}" alt=""></span>
          <div><strong>${names[i]}</strong>${loveBar(p.love)}
          <select aria-label="${names[i]}活动范围" data-petmode="${i}">${options(["隐藏", "自由活动", "跟随窗口", "常驻桌面", "常驻花园"], p.mode)}</select></div>
          <button class="g-feed" data-do="feed" data-v="${i}" aria-label="投喂${names[i]}，花费 ${C.feed} 金币，好感度加 3">${itemIcon("投喂")}投喂<span>${itemIcon("金币")}${C.feed}</span></button>
        </div>`,
          )
          .join("") +
        '<p class="g-stock-note">奶蛙每 10 分钟照料一盆缺水植物，小雪人让水分消耗减少 20%。所有伙伴共享每分钟拾取的金币。<br>好感 5 解锁爱心，20 解锁旋转，50 解锁彩灯。</p>'
      );
    case "设置":
      return (
        line(
          '<input id="g-name" maxlength="16" value="' +
            s.nick +
            '"><select id="g-avatar">' +
            options(avatars, s.avatar) +
            "</select>",
          btn("profile", "保存"),
        ) +
        line("减少动画", btn("quiet", s.quiet ? "已开启" : "关闭")) +
        line(
          "天气联动",
          '<select id="g-city">' +
            options(
              C.cities.map((x) => x[0]),
              s.city,
            ) +
            "</select>",
        ) +
        '<a target="_blank" rel="noopener" href="https://open-meteo.com/">天气数据 Open-Meteo</a><p id="g-forecast"></p>'
      );
  }
  return "";
}

import { config as C } from "./rules.js";
import { itemIcon } from "./garden-tools.js";
import { petPortrait } from "./pet.js";

const milestones = [
  [5, "爱心"],
  [20, "旋转"],
  [50, "彩灯"],
];
export function loveBar(value) {
  const [goal] = milestones.find(([n]) => value < n) || milestones.at(-1);
  return `<span class="pet-bond"><progress aria-label="好感度" max="${goal}" value="${Math.min(goal, value)}" aria-valuetext="${value} 点"></progress><span>♥ ${value}</span></span>`;
}

export function petCard(getState, send) {
  const card = document.createElement("section");
  card.id = "pet-card";
  card.popover = "manual";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-labelledby", "pet-card-name");
  card.innerHTML = `<header><img alt=""><strong id="pet-card-name"></strong><span class="balance"></span><button aria-label="关闭">×</button></header>
 <div class="pet-goal"><b>好感度</b><small></small></div>
 <div class="bond-slot" aria-live="polite"></div>
 <div class="pet-actions"><button class="stroke">摸摸</button><button class="meal">${itemIcon("投喂")}投喂 ${itemIcon("金币")}${C.feed}</button></div>
 <output hidden></output>`;
  document.body.append(card);
  const q = (selector) => card.querySelector(selector);
  let target, index;
  const shown = () => card.matches(":popover-open");
  // Dismiss on a new press, never on the release that completed a long press.
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (shown() && !card.contains(e.target)) card.hidePopover();
    },
    true,
  );
  function refresh() {
    if (!shown()) return;
    const s = getState(),
      pet = s.pets[index];
    if (!pet.mode || !target.getClientRects().length) return card.hidePopover();
    const next = milestones.find(([n]) => pet.love < n);
    q("small").textContent = next
      ? `再获 ${next[0] - pet.love} 点解锁${next[1]}`
      : "全部特效已解锁";
    q(".balance").textContent = s.login
      ? Math.floor(s.coins / 60) + " 金币"
      : "";
    q(".bond-slot").innerHTML = loveBar(pet.love);
  }
  function position() {
    if (!shown()) return;
    const b = target.getBoundingClientRect();
    const x = b.left + (b.width - card.offsetWidth) / 2;
    const above = b.top - card.offsetHeight - 5;
    card.style.left =
      Math.max(6, Math.min(x, innerWidth - card.offsetWidth - 6)) + "px";
    card.style.top =
      Math.max(
        6,
        Math.min(
          above > 6 ? above : b.bottom + 5,
          innerHeight - card.offsetHeight - 6,
        ),
      ) + "px";
  }
  function show(button, i) {
    target = button;
    index = i;
    q("header img").src = petPortrait(i);
    q("strong").textContent = C.companions[i][1];
    q("output").hidden = true;
    card.showPopover();
    refresh();
    position();
  }
  const message = (text) => {
    q("output").textContent = text;
    q("output").hidden = false;
    position();
  };
  q("header button").onclick = () => card.hidePopover();
  q(".stroke").onclick = () => {
    card.hidePopover();
    target.click();
  };
  q(".meal").onclick = async () => {
    const i = index,
      meal = q(".meal");
    meal.disabled = true;
    const ok = await send("feed", null, i);
    meal.disabled = false;
    if (!shown() || index !== i) return;
    refresh();
    message(
      ok
        ? "投喂成功 · 好感度 +3"
        : getState().coins < C.feed * 60
          ? "金币不足"
          : "投喂未完成，请重试",
    );
  };
  window.addEventListener("resize", position);
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && shown()) {
        e.preventDefault();
        e.stopPropagation();
        card.hidePopover();
        target.focus({ preventScroll: true });
      }
    },
    true,
  );
  document.addEventListener("fullscreenchange", () => card.hidePopover());
  return { show, refresh };
}

import { portal } from "./garden-drag.js";
import { createDesktopPet, petPortrait } from "./pet.js";
import { config as C } from "./rules.js";

import { petCard, loveBar } from "./affection.js";
export function companions(primary, send, open, minimize) {
  const main = document.querySelector(".pet-corner"),
    desk = main.parentNode,
    map = document.getElementById("g-map");
  primary.select("naiwa");
  const controllers = [primary];
  const list = C.companions.map(([key], i) => {
    const node = i ? main.cloneNode(true) : main;
    node.dataset.companion = key;
    if (i) {
      node.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
      node.querySelector(".naiwa-visual").replaceChildren();
      if (i === 1) node.classList.add("second");
      node.classList.add("hidden");
      controllers.push(
        createDesktopPet(
          node.querySelector("canvas"),
          node.querySelector("button"),
          node.querySelector(".pet-bubble"),
          null,
          key,
        ),
      );
      desk.append(node);
    }
    return node;
  });
  let current,
    visible,
    previous = -1,
    collected = -1;
  const pending = new Map();
  const quiet = () =>
    current.quiet || document.body.classList.contains("reduced");
  async function change(i, mode) {
    pending.set(i, mode);
    try {
      await send("pet", mode, i);
    } finally {
      pending.delete(i);
      place();
    }
  }
  const card = petCard(() => current, send);
  const drag = portal({
    desk,
    map,
    open,
    minimize,
    change,
    quiet,
    inspect: card.show,
    focused: () =>
      current.timer && !current.timer.paused && !current.timer.rest,
  });
  const positions = list.map((node, i) => drag.bind(node, i));
  const toggle = document.getElementById("pet-toggle");
  const menu = document.createElement("section");
  menu.id = "pet-picker";
  menu.popover = "auto";
  menu.innerHTML =
    '<header><strong>桌面伙伴</strong><button aria-label="关闭伙伴面板">×</button></header>' +
    C.companions
      .map(
        ([, name], i) =>
          `<label><img src="${petPortrait(i)}" alt=""><span>${name}<small></small></span><select aria-label="${name}活动范围" data-index="${i}">${["隐藏", "自由活动", "跟随窗口", "常驻桌面", "常驻花园"].map((m, j) => `<option value="${j}">${m}</option>`).join("")}</select></label>`,
      )
      .join("") +
    "<p>拖动伙伴穿过温室边缘，或拖到 Garden 图标。右击或长按伙伴查看好感度、投喂。</p>";
  document.getElementById("workspace").append(menu);
  toggle.onclick = null;
  toggle.popoverTargetElement = menu;
  menu.querySelector("button").onclick = () => menu.hidePopover();
  menu.onchange = (e) => change(+e.target.dataset.index, +e.target.value);
  const place = () => {
    if (!current) return;
    const s = current;
    const coins = Math.floor(s.base / 60);
    // One shared earning event, alternately picked up when both companions are active.
    const candidates = list.filter((_, i) => s.pets[i].mode);
    const collector =
      coins > collected && collected >= 0
        ? candidates[coins % candidates.length]
        : null;
    collected = coins;
    list.forEach((node, i) => {
      const p = s.pets[i];
      const row = menu.querySelectorAll("label")[i];
      row.querySelector("select").value = String(p.mode);
      row.querySelector("small").innerHTML = loveBar(p.love);
      if (drag.holding(node)) return;
      const mode = pending.get(i) ?? p.mode,
        inside =
          mode === 4 ||
          (visible &&
            (mode === 2 ||
              (mode === 1 && (Math.floor(Date.now() / 60000) + i) % 3 !== 2)));
      const parent = inside ? map : desk;
      node.classList.toggle("hidden", !mode);
      if (!mode || node.parentNode !== parent) positions[i].interrupt();
      if (node.parentNode !== parent) {
        parent.append(node);
        node.classList.remove("placed");
        node.style.left = node.style.top = "";
        if (!s.quiet && !document.body.classList.contains("reduced"))
          node.animate(
            [
              { opacity: 0, translate: "0 -16px" },
              { opacity: 1, translate: "0 0" },
            ],
            { duration: 420 },
          );
      }
      positions[i].restore();
      const focus = s.timer && !s.timer.paused && !s.timer.rest;
      node.classList.toggle("focused", !!focus);
      node.classList.toggle("loving", p.love >= 5);
      const mature = s.book.reduce((n, b) => n + b.mature, 0);
      const msg = node.querySelector(".pet-bubble");
      if (
        !focus &&
        p.mode &&
        ((mature > previous && previous >= 0) ||
          (node === candidates[0] && s.pots.some((p) => p.water < 30)) ||
          node === collector)
      ) {
        if (
          !s.quiet &&
          !document.body.classList.contains("reduced") &&
          node.getClientRects().length
        ) {
          if (mature > previous && previous >= 0)
            node.animate(
              [
                { translate: "0 0" },
                { translate: "0 -20px" },
                { translate: "0 0" },
              ],
              { duration: 450, iterations: 2 },
            );
          else if (node === collector)
            msg.animate(
              [
                { opacity: 0, translate: "0 9px" },
                { opacity: 1, translate: "0 0" },
              ],
              { duration: 350 },
            );
        }
        if (node !== candidates[0] && node !== collector) return;
        msg.textContent =
          previous >= 0 && mature > previous
            ? "盛开啦！"
            : s.pots.some((p) => p.water < 30)
              ? "有点渴啦"
              : "拾取金币！";
        msg.classList.remove("hidden");
        setTimeout(() => msg.classList.add("hidden"), 1900);
      }
    });
    card.refresh();
    previous = s.book.reduce((n, b) => n + b.mature, 0);
    const active = C.companions.filter((_, i) => s.pets[i].mode);
    toggle.querySelector(".pet-choice").textContent =
      active.length === 1 ? active[0][1] : active.length + " 只";
    toggle.title = "管理伙伴 · 可同时开启多只";
    toggle.setAttribute("aria-label", toggle.title);
  };
  list.forEach((node, i) =>
    node.querySelector("button").addEventListener("click", () => {
      if (
        current?.pets[i].love >= 20 &&
        !current.quiet &&
        !document.body.classList.contains("reduced")
      )
        node.animate([{ rotate: "0deg" }, { rotate: "360deg" }], {
          duration: 550,
        });
      send("petting", null, i);
    }),
  );
  return (s, open, preview = false) => {
    current = s;
    visible = open;
    const reduced = s.quiet || document.body.classList.contains("reduced");
    controllers.forEach((controller) => controller.reduce(reduced));
    place();
    if (preview) {
      previous = -1;
      collected = -1;
    }
  };
}

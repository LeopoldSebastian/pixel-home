import {
  icons,
  tools,
  sections,
  pointer,
  animateCare,
  itemIcon,
} from "./garden-tools.js";
import { config as C, stage, goal, find, day, fresh } from "./rules.js";
import { connect, now } from "./store.js";
import { room, fitGarden, plantArt, hangBadges } from "./greenhouse.js";
import { categories, inventory, drawStock } from "./inventory.js";
import { panels, avatars } from "./panels.js";
import { companions } from "./companions.js";
const $ = (id) => document.getElementById(id);
const duration = (n) =>
  [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
const btn = (a, b, v = "") =>
  `<button data-do="${a}" data-v="${v}">${b}</button>`;
const line = (a, b = "") => `<div class="g-row"><span>${a}</span>${b}</div>`;
const bar = (text, n) =>
  `<label>${text}<meter min="0" max="100" value="${n}"></meter>${Math.ceil(n)}%</label>`;
const modes = {
  tomato: "番茄钟",
  deep: "深度专注",
  custom: "自定义",
  up: "正计时",
};
export function mount(open, pet, minimize, requestLogout, showTomato) {
  const win = $("window-garden"),
    el = $("garden"),
    widget = document.createElement("aside");
  widget.id = "g-widget";
  widget.hidden = true;
  $("desktop").append(widget);
  let requested = "",
    s,
    tab = "",
    category = "",
    selected = 0,
    slot = 0,
    tool = "",
    timer,
    weather = 0,
    drag,
    settling = false,
    ignore = 0;
  el.innerHTML = `<div id="g-map"><canvas id="g-room"></canvas><div id="g-award-wall"></div><div id="g-pots"></div></div>
  <div class="g-head"><div class="g-wallet"><strong id="g-level"></strong><b title="阳光">${itemIcon("阳光")}<span class="sr-only">阳光 </span><span id="g-sun"></span></b><b title="金币">${itemIcon("金币")}<span class="sr-only">金币 </span><span id="g-money"></span></b></div><button data-do="panel" data-v="专注" id="g-time"></button></div>
  <nav id="g-nav" aria-label="花园菜单">${icons(sections)}</nav>
  <footer aria-label="照料工具">${icons(tools)}</footer>
  <span id="g-note" role="status"></span><button id="g-sync" data-do="panel" data-v="设置"></button>
  <section id="g-sheet" role="region" aria-labelledby="g-heading" hidden><header><b id="g-heading"></b><span id="g-count" hidden></span>${btn("close", "×")}</header><div id="g-categories" hidden></div><article></article></section><output hidden id="g-toast"></output>`;
  const map = $("g-map"),
    equip = pointer(map);
  const focusTask = $("focus-task");
  focusTask.onclick = () => {
    open();
    choose("");
    panel("专注");
  };
  let minutes = 15;
  const sheet = $("g-sheet"),
    article = sheet.querySelector("article");
  function warn(msg) {
    const node = $("g-toast");
    node.textContent = msg;
    node.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (node.hidden = true), 4000);
  }
  function compare(local, cloud, hasLocal, hasCloud) {
    return new Promise((resolve) => {
      const dialog = document.createElement("dialog");
      dialog.id = "g-confirm";
      dialog.innerHTML =
        "<h3>选择花园存档</h3><p>游客 · " +
        local +
        "</p><p>云端 · " +
        cloud +
        "</p>" +
        btn("cloud", hasCloud ? "保留云端" : "创建新花园") +
        (hasLocal
          ? btn("local", hasCloud ? "备份云端并替换" : "迁入游客存档")
          : "") +
        btn("cancel", "取消");
      document.body.append(dialog);
      dialog.oncancel = (e) => {
        e.preventDefault();
        dialog.close();
      };
      dialog.onclose = () => {
        resolve(dialog.returnValue || null);
        dialog.remove();
      };
      dialog.onclick = (e) => {
        const a = e.target.dataset.do;
        if (!a) return;
        if (a === "local" && hasCloud && !confirm("确定备份并替换云端花园？"))
          return;
        dialog.close(a === "cancel" ? "" : a);
      };
      dialog.showModal();
    });
  }
  let placePets,
    forecast = "",
    city = -1,
    checked = 0;
  async function climate() {
    if (city === s.city && Date.now() - checked < 900000) return;
    city = s.city;
    checked = Date.now();
    weather = 0;
    forecast = "";
    if (!city) return;
    const active = city,
      [label, lat, lon] = C.cities[active];
    try {
      const key = "garden.weather." + active;
      let saved = JSON.parse(localStorage.getItem(key) || "null");
      if (!saved || Date.now() - saved.at >= 900000) {
        const res = await fetch(
          "https://api.open-meteo.com/v1/forecast?latitude=" +
            lat +
            "&longitude=" +
            lon +
            "&current=weather_code,temperature_2m",
          { signal: AbortSignal.timeout(7000) },
        );
        const data = (await res.json()).current;
        if (
          !Number.isFinite(data?.weather_code) ||
          !Number.isFinite(data.temperature_2m)
        )
          throw Error();
        saved = {
          at: Date.now(),
          code: data.weather_code,
          temp: data.temperature_2m,
        };
        localStorage.setItem(key, JSON.stringify(saved));
      }
      if (city !== active) return;
      const c = saved.code;
      weather =
        (c >= 71 && c <= 77) || c === 85 || c === 86 ? 2 : c >= 51 ? 1 : 0;
      forecast =
        label + " " + saved.temp + "°C · " + ["晴 / 多云", "雨", "雪"][weather];
    } catch {
      if (active !== city) return;
      forecast = "天气暂不可用 · 保留当地昼夜";
      warn(forecast);
    }
    if ($("g-forecast")) $("g-forecast").textContent = forecast;
    if (!win.classList.contains("hidden")) room($("g-room"), s, weather);
  }
  const store = connect(
    (next, status) => {
      s = next;
      $("g-sync").textContent = status;
      render();
    },
    warn,
    (msg) => ($("g-sync").textContent = msg),
    compare,
  );
  const send = (type, value, id = selected, extra = {}) =>
    store.send({ type, id, value, ...extra });
  let shopSlot = null;
  let justBought = null;
  let planting = false;
  let ending = false;
  let lastNotice = "";
  let noteTimeout;
  function updateNote() {
    const note = $("g-note");
    if (tool) {
      note.textContent = "选择盆位 · " + tool;
    } else if (lastNotice !== s.notice) {
      lastNotice = s.notice;
      note.textContent = s.notice;
      clearTimeout(noteTimeout);
      noteTimeout = setTimeout(() => {
        if (!tool) note.textContent = "";
      }, 5500);
    } else if (note.textContent.startsWith("选择盆位")) {
      note.textContent = "";
    }
  }
  let pageVersion = 0;
  function panel(name, group, destination = null, bought = null) {
    const previous = tab;
    const returnToSlot = ["种植", "盆栽"].includes(previous) || shopSlot !== null;
    const hadFocus = sheet.contains(document.activeElement);
    ending = false;
    justBought = bought;
    pageVersion++;
    shopSlot = destination;
    category = group || categories[name]?.[0];
    tab = name;
    sheet.dataset.page = name;
    article.dataset.tab = "";
    for (const b of el.querySelectorAll("#g-nav button"))
      b.classList.toggle("chosen", b.dataset.v === name);
    article.scrollTop = 0;
    details();
    if (name && !win.classList.contains("hidden")) {
      sheet.querySelector('[data-do="close"]').setAttribute("aria-label", "关闭" + name + "面板");
      const control = article.querySelector('button:not(:disabled),input,select');
      const first = name === "种植" && control ? control : sheet.querySelector("button");
      first.focus({ preventScroll: true });
    } else if (previous && hadFocus) {
      const trigger = returnToSlot
        ? $("g-pots").children[slot]
        : previous.startsWith("专注") ? $("g-time")
        : $("g-nav").querySelector('[data-v="' + previous + '"]');
      trigger?.focus({ preventScroll: true });
    }
  }
  function details() {
    sheet.hidden = !tab;
    if (!tab || !s) return;
    sheet.querySelector("b").textContent = tab === "种植"
      ? "种植 · " + (slot + 1) + " 号盆"
      : shopSlot !== null ? "商店 · " + (shopSlot + 1) + " 号盆" : tab;
    const p = find(s, selected),
      a = s.timer;
    let html = "";
    const groups = categories[tab];
    const count = $("g-count"),
      nav = $("g-categories");
    nav.hidden = !groups;
    count.hidden = !groups && tab !== "伙伴";
    if (tab === "成就")
      count.textContent =
        "已解锁 " + s.badges.filter(Boolean).length + " / " + C.badges.length;
    else if (tab === "背包")
      count.textContent =
        "空位 " + (C.slots[s.level] - s.pots.length) + " / " + C.slots[s.level];
    else if (!count.hidden)
      count.textContent = Math.floor(s.coins / 60) + " 金币";
    if (groups) {
      if (article.dataset.tab !== tab) {
        nav.innerHTML = groups
          .map(
            (name) =>
              `<button data-do="category" data-v="${name}" aria-pressed="${category === name}">${name}</button>`,
          )
          .join("");
      }
      html =
        tab === "成就"
          ? panels(tab, s, btn, line, category)
          : inventory(tab, category, s, btn);
    } else if (tab === "盆栽" && p) {
      const meta = C.plants[p.kind];
      html = `<div class="g-intro"><canvas width="48" height="52"></canvas><div><h3>${p.name} · ${C.stages[stage(p)]}</h3>${C.rarity[meta[1]]}　#${p.pos + 1}　${day(s, p.date)} 种下</div></div>
      <div class="g-meters">${bar("水分", p.water)}${bar("肥力", p.food)}${bar("健康", p.health)}${bar("进度", (100 * p.growth) / goal(p.kind))}</div>
      <div class="g-ages"><span>培养 ${duration(Math.floor(p.growth / 10))} / ${C.hours[meta[1]]}h</span><span>陪伴 ${duration(p.age)}</span></div>
      <div class="g-plant-actions">${btn("priority", s.priority === p.id ? "取消重点" : "重点 +50%")}${stage(p) === 5 ? btn("archive", "收藏并腾位") : ""}${btn("pin", s.pin === p.id ? "隐藏挂件" : "固定桌面")}</div>`;
    } else if (tab === "种植") {
      if (slot >= C.slots[s.level] || s.pots.some((p) => p.pos === slot)) {
        html = '<div class="g-stock-empty">这个盆位已被占用，种子仍在背包。' +
          btn("close", "另选空位") + '</div>';
      } else {
        html = s.bag.map((n, i) => n ?
          '<div class="g-stock"><span class="g-thumb"><canvas width="48" height="52" data-kind="' +
          i + '"></canvas></span><strong>' + C.plants[i][0] + ' × ' + n +
          '</strong>' + btn("plant", "种下", i) + '</div>' : "").join("") ||
          '<div class="g-stock-empty">' + itemIcon("背包") +
          '<strong>背包里没有种子</strong><small>当前有 ' + Math.floor(s.coins / 60) +
          ' 金币，种子 ' + C.plants[0][4] + ' 金币起</small>' +
          btn("seedshop", "去商店选种子") +
          (s.coins < C.plants[0][4] * 60 ? btn("panel", "专注赚金币", "专注") : "") + '</div>';
        if (justBought !== null && s.bag[justBought]) {
          html += '<div class="g-stash">' + btn("close", "先放背包") + '</div>';
        }
      }
    } else if (tab === "专注") {
      const today = duration(s.days[day(s, now())] || 0);
      if (!a || a.rest || !a.limit) ending = false;
      html =
        (a
          ? `<div class="g-running"><small>${a.paused ? "已暂停" : a.rest ? "休息中" : modes[a.mode] + " · 专注中"}</small><strong id="g-clock"></strong><progress max="${a.limit || 3600}"></progress></div>
      ${ending
        ? '<div class="g-end-copy">已专注 <b id="g-elapsed"></b>。提前结束会保留时长，本轮没有完成奖励。</div><div class="g-pair">' +
          btn("cancelEnd", "返回计时") + btn("confirmEnd", "确认结束") + '</div>'
        : '<div class="g-pair">' + btn("pause", a.paused ? "继续" : "暂停") +
          btn("end", a.rest ? "结束休息" : a.limit ? "提前结束" : "完成") + '</div>'}`
          : `<div class="g-pair">${btn("start", "<strong>25 <small>分钟</small></strong>番茄钟 · 休息 5 分", "tomato")}${btn("start", "<strong>50 <small>分钟</small></strong>深度 · 休息 10 分", "deep")}</div>
      <div class="g-focus-hint">专注时，植物以 3 倍基础速度生长。</div>
      <div class="g-custom">${btn("step", "−", -5)}<div class="g-minute-field"><input id="g-min" aria-label="分钟" type="number" inputmode="numeric" value="${minutes}" min="1" max="1440"><span>分钟</span></div>${btn("step", "+", 5)}</div>
      <div class="g-timer-actions">${btn("start", "自定倒计时", "custom")}${btn("start", "▶ 正计时", "up")}</div>`) +
        `<div class="g-stats"><span>今日<b id="g-today">${today}</b></span><span>累计<b>${duration(s.total)}</b></span><span>连续<b>${s.streak} 天</b></span></div>${btn("history", "查看专注记录　›")}`;
    } else if (tab === "专注记录") {
      html =
        btn("back", "‹ 返回计时") +
        (s.history
          .map((h) =>
            line(
              day(s, h.end) +
                " · " +
                modes[h.mode] +
                (h.complete ? " ✓" : " 中止"),
              duration(h.seconds),
            ),
          )
          .join("") || "<p>还没有专注记录</p>");
    } else if (tab === "设置") {
      html =
        `<div id="g-almanac"></div>` +
        panels(tab, s, btn, line) +
        (store.account
          ? "云端花园 " + btn("logout", "注销账号")
          : "游客存档仅保存在本机。切换账号请从桌面电源菜单选择「注销」。") +
        line("JSON 存档", btn("export", "导出") + btn("import", "导入")) +
        btn("restore", "恢复替换前备份") +
        '<input type="file" hidden id="g-file" accept=".json">';
    } else {
      html = panels(tab, s, btn, line);
      if (!html) {
        sheet.hidden = true;
        tab = "";
      }
    }
    if (
      article.contains(document.activeElement) &&
      document.activeElement.matches("input,select") &&
      article.dataset.tab === tab
    )
      return;
    article.dataset.tab = tab;
    const scroll = article.scrollTop;
    const focused = article.contains(document.activeElement) ? document.activeElement : null;
    article.innerHTML = html;
    if (groups || tab === "种植") drawStock(article, s);
    if (focused) {
      const replacement = [...article.querySelectorAll("button")].find(
        (node) => node.dataset.do === focused.dataset.do && node.dataset.v === focused.dataset.v,
      );
      const fallback = article.querySelector('[data-do="cancelEnd"],[data-do="pause"],[data-do="start"]');
      (replacement || fallback || sheet.querySelector("button")).focus({ preventScroll: true });
    }
    if ($("g-forecast")) $("g-forecast").textContent = forecast;
    if ($("g-almanac"))
      $("g-almanac").textContent =
        avatars[s.avatar] +
        " " +
        s.nick +
        " 的温室 · " +
        s.pots.length +
        " / " +
        C.slots[s.level] +
        " 盆";
    if ($("g-file"))
      $("g-file").onchange = (e) => store.import(e.target.files[0]);
    article.scrollTop = scroll;
    const portrait = article.querySelector(".g-intro canvas");
    if (portrait && p) plantArt(portrait, p, s.priority === p.id);
    for (const canvas of article.querySelectorAll(".g-entry canvas")) {
      const kind = Number(canvas.dataset.kind);
      plantArt(canvas, { kind, growth: goal(kind), trim: false });
      if (!s.book[kind].first) {
        const ctx = canvas.getContext("2d");
        ctx.save();
        ctx.globalCompositeOperation = "source-in";
        ctx.fillStyle = "#59665d";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }
    clock();
  }
  function clock() {
    if (!s || document.hidden || document.body.classList.contains("sleeping")) return;
    const a = s.timer,
      delta = store.suspended ? 0 : now() - s.at;
    const n = a
      ? a.elapsed + (a.paused || delta > C.lease ? 0 : Math.max(0, delta))
      : 0;
    showTomato(a, n, store.suspended || delta > C.lease);
    const background = !win.classList.contains("active") || win.classList.contains("hidden");
    focusTask.classList.toggle("hidden", !a || !background);
    if (a && background) {
      const time = duration(a.limit ? Math.max(0, a.limit - n) : n).replace(/^00:/, "");
      const state = store.suspended ? "待同步" : a.paused ? "暂停" : a.rest ? "休息" : "专注";
      focusTask.textContent = state + " " + time;
      focusTask.setAttribute("aria-label", "返回花园专注，" + state + " " + time);
    }
    const text = $("g-clock");
    if (text && a && text.parentElement)
      text.parentElement.title = "已确认 " + duration(a.elapsed);
    const label = a
      ? (a.paused ? "暂停 " : a.rest ? "休息 " : "") +
        duration(a.limit ? Math.max(0, a.limit - n) : n)
      : "开始专注";
    $("g-time").textContent = "◷ " + label;
    if ($("g-clock") && a) {
      if ($("g-elapsed")) $("g-elapsed").textContent = duration(n).replace(/^00:/, "");
      const value = a.limit ? Math.max(0, a.limit - n) : n;
      $("g-clock").textContent = duration(value).replace(/^00:/, "");
      article.querySelector("progress").value = a.limit
        ? Math.min(n, a.limit)
        : n % 3600;
    }
    if ($("g-today"))
      $("g-today").textContent = duration(
        (s.days[day(s, now())] || 0) + (a && !a.rest ? n - a.elapsed : 0),
      );
    if (
      a?.limit &&
      n >= a.limit &&
      delta <= C.lease &&
      delta > 0 &&
      requested !== s.at
    ) {
      requested = s.at;
      store.send();
    }
  }
  const originalPet = $("desktop-pet").dataset.pet;
  placePets = companions(pet, send, open, minimize);
  placePets(
    fresh(now(), -new Date().getTimezoneOffset(), originalPet),
    false,
    true,
  );
  let geometry;
  let resize = () => {};
  new ResizeObserver(() => resize()).observe(map);
  function render() {
    const p = find(s, s.pin);
    widget.hidden = !p;
    if (p) {
      widget.innerHTML =
        '<canvas width="48" height="52"></canvas><small>' +
        p.name +
        (p.water < 30 ? " · 缺水" : "") +
        "</small>" +
        btn("water", "浇水") +
        btn("open", "进入");
      const close = win.querySelector('[data-close="garden"]').cloneNode(true);
      delete close.dataset.close;
      close.dataset.do = "hide";
      close.setAttribute("aria-label", "隐藏桌面挂件");
      close.title = "隐藏桌面挂件";
      widget.append(close);
      plantArt(widget.querySelector("canvas"), p, s.priority === p.id);
    }

    placePets(s, !win.classList.contains("hidden"));
    if (win.classList.contains("g-quiet") !== s.quiet)
      win.classList.toggle("g-quiet", s.quiet);
    if (win.classList.contains("hidden")) return clock();
    climate();
    $("g-level").textContent = "Lv." + (s.level + 1);
    $("g-sun").textContent = Math.floor(s.sun / 60);
    $("g-money").textContent = Math.floor(s.coins / 60);
    updateNote();
    function layout() {
      if (!s || !map.clientWidth) return;
      room($("g-room"), s, weather);
      geometry = fitGarden(map, C.slots[s.level]);
      hangBadges($("g-award-wall"), geometry, s.badges);
      const { points, H, size } = geometry;
      for (const b of $("g-pots").children) {
        const [x, y] = points[+b.dataset.slot];
        b.style.left = x / 3.2 + "%";
        b.style.top = (y / H) * 100 + "%";
        b.style.width = size / 3.2 + "%";
        b.style.zIndex = Math.round(y);
      }
      map.dispatchEvent(new Event("beds-laid-out"));
    }
    resize = layout;
    map.classList.toggle("dense", s.level > 1);
    const pots = $("g-pots");
    // Keep the captured element alive across saves, heartbeats and focus events.
    if (drag || settling) {
      details();
      clock();
      return;
    }
    const focusedSlot = document.activeElement.dataset.slot;
    pots.replaceChildren();
    for (let i = 0; i < C.slots[s.level]; i++) {
      const p = s.pots.find((p) => p.pos === i),
        b = document.createElement("button");
      b.className = "g-pot";
      b.dataset.slot = i;
      b.setAttribute("aria-label", i + 1 + "号 " + (p ? p.name : "空盆位"));
      if (p) {
        b.innerHTML = '<canvas width="48" height="52"></canvas>';
        const priority = s.priority === p.id;
        plantArt(b.firstChild, p, priority);
        if (priority) {
          b.dataset.priority = "";
          b.setAttribute(
            "aria-label",
            b.getAttribute("aria-label") + " · 重点培养",
          );
        }
        b.dataset.id = p.id;
        b.dataset.mark =
          p.water < 30 && stage(p) < 5
            ? "💧"
            : !priority && stage(p) === 5
              ? "✦"
              : "";
      }
      pots.append(b);
    }
    layout();
    if (focusedSlot != null) pots.children[focusedSlot]?.focus({ preventScroll: true });
    details();
    clock();
  }
  function target(pos) {
    const p = s.pots.find((p) => p.pos === pos);
    slot = pos;
    if (tool === "移动" && selected) {
      if (p) return warn("请选择空位");
      const source = pots.querySelector('[data-id="' + selected + '"]');
      if (source && !settling) movePlant(source, pots.children[pos]);
      choose("");
      return;
    }
    if (!p) {
      if (tool) return warn("请选择一株植物");
      return panel("种植");
    }
    selected = p.id;
    if (!tool) return panel("盆栽");
    if (tool === "移动") return warn("点选目标空位");
    effect(["浇水", "施肥", "修剪"].indexOf(tool), p.id);
  }
  function choose(name) {
    tool = name;
    equip(name);
    el.classList.toggle("has-tool", !!name);
    selected = 0;
    panel("");
    el.querySelectorAll("footer button").forEach((b) =>
      b.classList.toggle("chosen", b.dataset.v === tool),
    );
    updateNote();
  }
  async function effect(i, id) {
    const ok = await send(["water", "fertilize", "trim"][i], null, id);
    if (ok === false) return;
    const b =
      tab === "盆栽" && selected === id
        ? article.querySelector("canvas")
        : el.querySelector('.g-pot[data-id="' + id + '"]');
    if (widget.hidden === false && id === s.pin) {
      widget.querySelector("small").textContent = [
        "已浇水",
        "已施肥",
        "已修剪",
      ][i];
    }
    if (!b) return;
    if (!win.classList.contains("hidden"))
      animateCare(b.closest("article") ? sheet : map, b, i);
  }
  el.addEventListener("input", (e) => {
    if (e.target.id === "g-min")
      minutes = Math.min(1440, Math.max(1, Math.trunc(+e.target.value)));
  });
  win.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && ending) {
      e.stopPropagation();
      ending = false;
      details();
      article.querySelector('[data-do="end"]')?.focus();
      return;
    }
    if (e.key === "Enter" && e.target.id === "g-min") {
      e.preventDefault();
      const value = +e.target.value;
      article.querySelector('[data-v="custom"]').focus();
      send("start", "custom", 0, { minutes: value });
    }
    if (e.key === "Escape" && (tab || tool)) {
      e.stopPropagation();
      if (tab) panel("");
      else choose("");
    }
  });
  map.oncontextmenu = (e) => {
    if (tool) {
      e.preventDefault();
      choose("");
    }
  };
  el.onchange = (e) => {
    const b = e.target;
    if (b.id === "g-city") send("city", +b.value);
    if (b.dataset.petmode != null) send("pet", +b.value, +b.dataset.petmode);
  };
  // Keep the requested bed even if a save refreshes the article. A delayed
  // reply must not reopen a sheet that the user has already dismissed.
  async function plantAction(action, value, destination) {
    if (planting) return;
    planting = true;
    article.setAttribute("aria-busy", "true");
    const version = pageVersion;
    const buying = action === "buy";
    try {
      const ok = buying
        ? await send("buy", value)
        : await send("plant", value, 0, { pos: destination });
      if (!ok || pageVersion !== version) return;
      if (buying) {
        if (category !== "种子") return;
        slot = destination;
        panel("种植", undefined, null, value);
      } else {
        const focus = sheet.contains(document.activeElement);
        panel("");
        if (focus) $("g-pots").children[destination]?.focus({ preventScroll: true });
        $("g-note").textContent = "";
        warn(C.plants[value][0] + "已种到 " + (destination + 1) + " 号盆");
      }
    } finally {
      planting = false;
      article.removeAttribute("aria-busy");
    }
  }
  el.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b || !s || performance.now() < ignore) return;
    if (b.dataset.slot != null) {
      const hit = e.detail ? dropAt(e) : null;
      return target(+(hit || b).dataset.slot);
    }
    const { do: a, v } = b.dataset;
    if (a === "category") {
      category = v;
      for (const button of b.parentElement.children)
        button.setAttribute("aria-pressed", String(button === b));
      article.scrollTop = 0;
      details();
    } else if (a === "step") {
      minutes = Math.min(1440, Math.max(1, minutes + Number(v)));
      $("g-min").value = minutes;
    } else if (a === "history") panel("专注记录");
    else if (a === "back") panel("专注");
    else if (a === "restore") store.restore();
    else if (a === "logout") requestLogout();
    else if (a === "export") store.export(store.broken);
    else if (a === "import") $("g-file").click();
    else if (a === "profile")
      send(a, $("g-name").value, 0, { avatar: +$("g-avatar").value });
    else if (a === "widget") send("pin", null, s.pin === +v ? 0 : +v);
    else if (a === "sow") {
      const pos = Array.from({ length: C.slots[s.level] }, (_, i) => i).find(
        (i) => !s.pots.some((p) => p.pos === i),
      );
      if (pos == null) return warn("满园了，种子保留在背包");
      return plantAction(a, +v, pos);
    } else if (a === "seedshop") panel("商店", "种子", slot);
    else if (a === "buy" && shopSlot !== null) {
      return plantAction(a, +v, shopSlot);
    } else if (["buy", "device"].includes(a)) send(a, +v);
    else if (a === "feed") send(a, null, +v);
    else if (a === "box")
      send(a).then((ok) => {
        if (ok) warn(s.notice);
      });
    else if (a === "panel") {
      const dismiss = tab === v;
      choose("");
      if (!dismiss) panel(v, b.dataset.group);
    } else if (a === "close") panel("");
    else if (a === "tool") choose(tool === v ? "" : v);
    else if (a === "plant") return plantAction(a, +v, slot);
    else if (a === "end" && s.timer?.limit && !s.timer.rest) {
      ending = true;
      details();
      article.querySelector('[data-do="cancelEnd"]')?.focus();
    } else if (a === "cancelEnd") {
      ending = false;
      details();
      article.querySelector('[data-do="end"]')?.focus();
    } else if (a === "confirmEnd") {
      if (ending && s.timer && !s.timer.rest) send("end");
    } else if (a === "pin" || a === "priority")
      send(a, null, s[a] === selected ? 0 : selected);
    else if (a === "start") send(a, v, 0, { minutes: +$("g-min").value });
    else if (a === "archive") {
      if (confirm("保留图鉴记录并移走此盆？")) send(a);
    } else if (a) send(a);
  };
  const pots = $("g-pots");
  // Include the front tip of the diamond, below the plant button hit box.
  function dropAt(e, source) {
    const stack = document.elementsFromPoint(e.clientX, e.clientY);
    const hit = stack.find(
      (node) => node !== source && node.parentNode === pots,
    );
    if (!geometry || !stack.includes(map)) return;
    const bounds = map.getBoundingClientRect();
    const { points, H, size } = geometry;
    const x = ((e.clientX - bounds.left) * 320) / bounds.width;
    const y = ((e.clientY - bounds.top) * H) / bounds.height;
    const index = points.findIndex(
      ([cx, cy]) => Math.abs(x - cx) + Math.abs(y - cy) * 1.9 <= size / 2,
    );
    if (index < 0) return hit;
    const dest = pots.children[index];
    return dest === source ? undefined : dest;
  }
  function previewDrop(dest) {
    const canvas = $("g-room");
    const slot = dest && !dest.dataset.id ? dest.dataset.slot : "";
    if ((canvas.dataset.drop || "") === slot) return;
    canvas.dataset.drop = slot;
    room(canvas, s, weather);
  }
  pots.onpointerdown = (e) => {
    if (e.button || tool || settling || drag || !e.isPrimary) return;
    const b = dropAt(e);
    if (!b?.dataset.id) return;
    drag = {
      pointerId: e.pointerId,
      b,
      x: e.clientX,
      y: e.clientY,
      start: performance.now(),
      touch: e.pointerType === "touch",
    };
    e.target.setPointerCapture(e.pointerId);
  };
  pots.onpointermove = (e) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    const { b, x, y, start, touch } = drag,
      dx = e.clientX - x,
      dy = e.clientY - y;
    if (!drag.moving && Math.hypot(dx, dy) < 6) return;
    if (touch && performance.now() - start < 350) {
      drag = null;
      ignore = performance.now() + 400;
      return;
    }
    previewDrop(dropAt(e, b));
    drag.moving = true;
    b.classList.add("lifting");
    b.style.translate = dx + "px " + dy + "px";
    b.style.zIndex = 5000;
  };
  async function movePlant(source, dest) {
    settling = true;
    source.style.zIndex = 5000;
    source.style.pointerEvents = "none";
    const reduced =
      s.quiet ||
      document.body.classList.contains("reduced") ||
      matchMedia("(prefers-reduced-motion:reduce)").matches;
    async function slide(x, y) {
      const from = getComputedStyle(source).translate;
      const to = x + "px " + y + "px";
      source.style.translate = to;
      if (reduced || from === to) return;
      const animation = source.animate(
        [{ translate: from }, { translate: to }],
        { duration: 190, easing: "cubic-bezier(.2,.85,.3,1)" },
      );
      await animation.finished.catch(() => {});
    }
    try {
      source.classList.remove("lifting");
      if (dest?.dataset.id) warn("这个盆位已有植物");
      if (!dest || dest.dataset.id) {
        await slide(0, 0);
        return;
      }
      const x = dest.offsetLeft - source.offsetLeft,
        y = dest.offsetTop - source.offsetTop;
      const [, ok] = await Promise.all([
        slide(x, y),
        send("move", +dest.dataset.slot, +source.dataset.id),
      ]);
      if (!ok) await slide(0, 0);
    } finally {
      settling = false;
      render();
    }
  }
  pots.onpointerup =
    pots.onpointercancel =
    pots.onlostpointercapture =
      (e) => {
        if (!drag || drag.pointerId !== e.pointerId) return;
        const held = drag;
        drag = null;
        if (!held.moving) return;
        const dest = e.type === "pointerup" ? dropAt(e, held.b) : undefined;
        previewDrop(null);
        ignore = performance.now() + 260;
        movePlant(held.b, dest);
      };
  let wd, click;
  widget.onpointerdown = (e) => {
    if (!e.target.closest("button")) {
      wd = [
        e.clientX - widget.offsetLeft,
        e.clientY - widget.offsetTop,
        e.clientX,
        e.clientY,
      ];
      widget.setPointerCapture(e.pointerId);
    }
  };
  widget.onpointermove = (e) => {
    if (!wd || Math.hypot(e.clientX - wd[2], e.clientY - wd[3]) < 6) return;
    ignore = performance.now() + 450;
    widget.style.left =
      Math.max(
        0,
        Math.min(
          widget.parentNode.clientWidth - widget.offsetWidth,
          e.clientX - wd[0],
        ),
      ) + "px";
    widget.style.top =
      Math.max(
        0,
        Math.min(
          widget.parentNode.clientHeight - widget.offsetHeight,
          e.clientY - wd[1],
        ),
      ) + "px";
  };
  widget.onpointerup = widget.onpointercancel = () => (wd = null);
  widget.onclick = (e) => {
    if (performance.now() < ignore) return;
    clearTimeout(click);
    const a = e.target.dataset.do;
    if (a === "water") {
      if (e.detail <= 1) effect(0, s.pin);
    } else if (a === "hide") send("pin", null, 0);
    else if (a === "open" || e.detail > 1) {
      open();
      panel("");
    } else
      click = setTimeout(() => {
        open();
        selected = s.pin;
        panel("盆栽");
      }, 280);
  };
  new MutationObserver(() => {
    if (!s && !win.classList.contains("hidden")) store.send();
    else if (s) render();
  }).observe(win, { attributes: true, attributeFilter: ["class"] });
  if (!win.classList.contains("hidden") && !s) store.send();
  function fitWidget() {
    if (widget.hidden) return;
    if (widget.offsetLeft + widget.offsetWidth > widget.parentNode.clientWidth)
      widget.style.left =
        Math.max(0, widget.parentNode.clientWidth - widget.offsetWidth) + "px";
    if (widget.offsetTop + widget.offsetHeight > widget.parentNode.clientHeight)
      widget.style.top =
        Math.max(0, widget.parentNode.clientHeight - widget.offsetHeight) +
        "px";
  }
  window.addEventListener("resize", fitWidget);
  setInterval(clock, 1000);
  return store;
}

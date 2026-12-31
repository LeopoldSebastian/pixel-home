import { createMusicPlayer } from "./music.js";
import { createDesktopPet } from "./pet.js";
import { createClockApp } from "./clock.js";
import { createPixelClock } from "./pixel-clock.js";
import { installPower } from "./power.js";
import { site } from "./config.js";
import { drawMenuScene, drawIcon, scenes, weatherScene, createLandscape } from "./art.js";
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Storage is optional for the desktop. */
  }
}
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function icon(type, color) {
  const canvas = element("canvas");
  canvas.width = canvas.height = 32;
  canvas.setAttribute("aria-hidden", "true");
  drawIcon(canvas, type, color);
  return canvas;
}
function safeURL(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
document.title = `${site.name} · 像素桌面`;
$("#brand-name").textContent = site.name;
$("#owner").textContent = site.name;
$("#about-copy").textContent = site.about;
$$("canvas[data-icon]").forEach((canvas) =>
  drawIcon(canvas, canvas.dataset.icon),
);
if (site.email) {
  const link = element("a", "Gmail", "pixel-button mint contact-link");
  link.href = `mailto:${site.email}`;
  $("#contact").append(link);
} else {
  $("#contact").append(element("p", "联系方式待补充", "contact-placeholder"));
}
site.contacts.forEach((contact) => {
  const url = safeURL(contact.url);
  if (!url) return;
  const link = element("a", contact.label, "pixel-button mint contact-link");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  $("#contact").append(link);
});
drawMenuScene($("#start-menu canvas"));
const apps = [
  ...site.websites.slice(1),
  { id: "weather", name: "天气", file: "weather.app", icon: "sun" },
  { id: "about", name: "关于我", file: "contact.txt", icon: "computer" },
  { id: "music", name: "音乐", file: "music.app", icon: "music" },
  { id: "clock", name: "时钟", file: "clock.app", icon: "clock" },
  site.websites[0],
  { id: "garden", name: "花园", file: "Garden", icon: "garden" },
  { id: "watch", name: "钟表", file: "钟表.app", icon: "watch" },
];
site.websites.forEach((siteInfo) => {
  const window = element(
    "section",
    undefined,
    "window utility-window site-window hidden",
  );
  window.id = `window-${siteInfo.id}`;
  window.tabIndex = -1;
  window.setAttribute("aria-label", siteInfo.name);
  const titlebar = element("header", undefined, "titlebar");
  const title = element("span", `${siteInfo.name} `);
  title.append(element("small", `/ ${siteInfo.file}`));
  const controls = element("div", undefined, "window-controls");
  const minimize = element("button", "−");
  minimize.dataset.minimize = siteInfo.id;
  minimize.setAttribute("aria-label", `最小化${siteInfo.name}`);
  const close = element("button", "×");
  close.dataset.close = siteInfo.id;
  close.setAttribute("aria-label", `关闭${siteInfo.name}`);
  controls.append(minimize, close);
  titlebar.append(title, controls);
  const body = element("div", undefined, "window-body detail-body");
  body.append(
    icon(siteInfo.icon, siteInfo.color),
    element("p", "A SMALL PLACE ON THE WEB", "eyebrow"),
    element("h2", siteInfo.name),
    element("p", siteInfo.description, "site-description"),
  );
  const url = safeURL(siteInfo.url);
  if (url) {
    body.append(element("p", new URL(url).hostname, "site-domain"));
    const link = element("a", "访问网站", "pixel-button mint visit-site");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    body.append(link);
  }
  window.append(titlebar, body);
  $("#site-windows").append(window);
});
// 每个窗口统一使用关闭、最小化和最大化三个按钮。
$$(".window").forEach((window) => {
  const id = window.id.replace("window-", "");
  const controls = window.querySelector(".window-controls");
  controls.replaceChildren();
  const name = apps.find((app) => app.id === id).file;
  window.querySelector(".titlebar > span").textContent = name;
  for (const [action, label] of [
    ["close", "关闭"],
    ["minimize", "最小化"],
    ["maximize", "最大化或还原"],
  ]) {
    const button = element("button", undefined, `traffic-light ${action}`);
    const paths = {
      close: "M5 5L11 11M11 5L5 11",
      minimize: "M4.5 8H11.5",
      maximize: "M5 11L11 5M5 8.5V11H7.5M8.5 5H11V7.5",
    };
    button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
      <circle cx="8" cy="8" r="7" fill="var(--light)"/>
      <path d="${paths[action]}" stroke="currentColor" stroke-width="${action==="maximize"?1.5:2}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </svg>`;
    button.dataset[action] = id;
    button.setAttribute("aria-label", `${label}${name}`);

    controls.append(button);
  }
});
apps.forEach((app) => {
  const button = element("button", undefined, "desktop-icon");
  button.dataset.open = app.id;
  const label = app.file.replace(/\.app$/i, "");
  button.setAttribute("aria-label", label);
  button.title = app.name;
  button.append(icon(app.icon, app.color), element("small", label));
  $("#desktop-icons").append(button);
  const menuButton = element("button");
  menuButton.append(icon(app.icon,app.color), element("span",app.name));
  menuButton.dataset.open = app.id;
  $("#start-apps").append(menuButton);
  const shortcut = element("button", label);
  shortcut.dataset.open = app.id;
  shortcut.title = app.name;
  $("#app-shortcuts").append(shortcut);
});
// 图标按桌面可用区域保存相对位置，窗口大小变化时保持可见。
const iconPositions = read("orbit-icon-positions", {});
function iconBounds(button) {
  const desktop = $("#desktop");
  return {
    width: Math.max(1, desktop.clientWidth - button.offsetWidth - 12),
    height: Math.max(1, desktop.clientHeight - button.offsetHeight - 12),
  };
}
function placeIcon(button, x, y) {
  const bounds = iconBounds(button);
  button.style.left = `${Math.max(12, Math.min(bounds.width, x))}px`;
  button.style.top = `${Math.max(12, Math.min(bounds.height, y))}px`;
}
function rememberIcon(button) {
  const bounds = iconBounds(button);
  iconPositions[button.dataset.open] = {
    x: button.offsetLeft / bounds.width,
    y: button.offsetTop / bounds.height,
  };
  save("orbit-icon-positions", iconPositions);
  layoutIcons();
}
function layoutIcons() {
  const desktop = $("#desktop");
  const icons = $$("#desktop-icons .desktop-icon");
  const small = innerWidth <= 520;
  const compact = !small && innerHeight <= 650;
  const caption = $(".wallpaper-caption");
  const sideCaption = compact && innerWidth >= 720;
  const available = caption.offsetHeight && !sideCaption ? caption.offsetTop : desktop.clientHeight;
  const width = icons[0].offsetWidth;
  const height = icons[0].offsetHeight;
  const columns = compact && available < height * 3 + 42 ? 5 : 3;
  const rows = Math.ceil(icons.length / columns);
  const usableWidth = desktop.clientWidth - 24 - (sideCaption ? 205 : 0);
  const dx = Math.min(compact ? 120 : 112, usableWidth / columns);
  const dy = Math.min(compact ? 135 : small ? 126 : 145, (available - 24 - height) / (rows - 1));
  const left = small ? (desktop.clientWidth - 2 * dx - width) / 2
    : compact ? 12 + (dx - width) / 2 : innerWidth * 0.05;
  const top = small || compact ? 12 : Math.max(12,
    Math.min(desktop.clientHeight * 0.11, available - height - dy * (rows - 1) - 12));
  const defaults = icons.map((button, i) => {
    if (!compact && !small) {
      // Keep the original eight positions and fill the third column.
      return [left + (i < 6 ? i % 2 : 2) * 136, top + (i < 6 ? Math.floor(i / 2) : i - 6) * dy];
    }
    return [left + i % columns * dx, top + Math.floor(i / columns) * dy];
  });
  const bounds = iconBounds(icons[0]);
  const positions = icons.map((button) => {
    const saved = iconPositions[button.dataset.open];
    if (!Number.isFinite(saved?.x) || !Number.isFinite(saved?.y)) return null;
    return [Math.max(12, Math.min(bounds.width, saved.x * bounds.width)),
      Math.max(12, Math.min(bounds.height, saved.y * bounds.height))];
  });
  // Reflow only colliding icons after a resize, preserving their original saved coordinates.
  const placed = defaults.filter((_, i) => !positions[i]);
  const clear = ([x, y]) => placed.every(([a, b]) =>
    Math.abs(x - a) >= width - 1 || Math.abs(y - b) >= height - 1);
  for (const [i, pos] of positions.entries()) {
    if (!pos) continue;
    if (!clear(pos)) {
      const distance = ([x, y]) => Math.hypot(x - pos[0], y - pos[1]);
      positions[i] = defaults.filter(clear).sort((a, b) => distance(a) - distance(b))[0];
    }
    if (positions[i]) placed.push(positions[i]);
  }
  icons.forEach((button, i) => {
    const pos = placed.length === icons.length && positions[i];
    placeIcon(button, ...(pos || defaults[i]));
  });
  $("#tidy-icons").hidden = !Object.keys(iconPositions).length;
}
$("#tidy-icons").onclick = () => {
  for (const id of Object.keys(iconPositions)) delete iconPositions[id];
  save("orbit-icon-positions", iconPositions);
  layoutIcons();
  closeMenu();
  launcherSource?.focus();
};
$$("#desktop-icons .desktop-icon").forEach((button) => {
  let drag;
  let suppressClickUntil = 0;
  button.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    drag = {
      x: event.clientX,
      y: event.clientY,
      left: button.offsetLeft,
      top: button.offsetTop,
      moved: false,
    };
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    button.classList.add("dragging");
    placeIcon(button, drag.left + dx, drag.top + dy);
  });
  function finishDrag(cancelled) {
    if (!drag) return;
    if (drag.moved) {
      suppressClickUntil = performance.now() + 350;
      if (cancelled) placeIcon(button, drag.left, drag.top);
      else rememberIcon(button);
    }
    drag = null;
    button.classList.remove("dragging");
  }
  button.addEventListener("pointerup", () => finishDrag(false));
  button.addEventListener("pointercancel", () => finishDrag(true));
  button.addEventListener("lostpointercapture", () => finishDrag(true));
  button.addEventListener(
    "click",
    (event) => {
      if (performance.now() >= suppressClickUntil) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );
  button.addEventListener("keydown", (event) => {
    const delta = {
      ArrowLeft: [-12, 0],
      ArrowRight: [12, 0],
      ArrowUp: [0, -12],
      ArrowDown: [0, 12],
    }[event.key];
    if (!event.altKey || !delta) return;
    event.preventDefault();
    placeIcon(
      button,
      button.offsetLeft + delta[0],
      button.offsetTop + delta[1],
    );
    rememberIcon(button);
  });
});
layoutIcons();
window.addEventListener("resize", layoutIcons);
new ResizeObserver(layoutIcons).observe($(".wallpaper-caption"));
const openWindows = new Map();
let highestZ = 30;
function renderTasks() {
  $$("#start-apps button").forEach((button) => {
    const running = openWindows.has(button.dataset.open);
    button.classList.toggle("running",running);
    button.title = button.textContent + (running ? " · 已打开" : "");
  });
  $$("#app-shortcuts button").forEach((button) => {
    const id = button.dataset.open;
    const active =
      openWindows.get(id) && $(`#window-${id}`).classList.contains("active");
    button.classList.toggle("active", Boolean(active));
    button.classList.toggle("running", openWindows.has(id));
    button.setAttribute("aria-pressed", String(Boolean(active)));
  });
}
function focusWindow(id) {
  const window = $(`#window-${id}`);
  window.style.zIndex = ++highestZ;
  $$(".window").forEach((node) =>
    node.classList.toggle("active", node === window),
  );
  renderTasks();
}
function closeMenu() {
  $("#start-menu").classList.add("hidden");
  $("#start").setAttribute("aria-expanded", "false");
  $("#home-menu").setAttribute("aria-expanded", "false");
}
function openWindow(id) {
  if (id === "weather") {
    $(".weather-body").scrollTop = 0;
    showWeatherInGreeting = true;
    updateGreeting();
  }
  const window = $(`#window-${id}`);
  window.classList.remove("hidden");
  if (id === "watch") pixelClock.update(new Date());
  openWindows.set(id, true);
  focusWindow(id);
  window.focus({ preventScroll: true });
  closeMenu();
}
function hideWindow(id, closing) {
  const panel = $(`#window-${id}`);
  if (id === "watch") pixelClock.exitFullscreen();
  panel.classList.add("hidden");
  panel.classList.remove("active");
  if (closing) openWindows.delete(id);
  else openWindows.set(id, false);
  const next = $$(".window:not(.hidden)").sort((a,b) => +b.style.zIndex - +a.style.zIndex)[0];
  if (next) {
    focusWindow(next.id.slice("window-".length));
    next.focus({ preventScroll: true });
  } else {
    renderTasks();
    $(`[data-open="${id}"]`).focus({ preventScroll: true });
  }
}
function minimizeWindow(id) {
  hideWindow(id, false);
}
function closeWindow(id) {
  hideWindow(id, true);
}
$$("[data-open]").forEach(
  (button) =>
    (button.onclick = () => {
      const id = button.dataset.open;
      const active =
        openWindows.get(id) && $(`#window-${id}`).classList.contains("active");
      if (button.closest("#app-shortcuts") && active) minimizeWindow(id);
      else openWindow(id);
    }),
);
$$("[data-close]").forEach(
  (button) => (button.onclick = () => closeWindow(button.dataset.close)),
);
$$("[data-minimize]").forEach(
  (button) => (button.onclick = () => minimizeWindow(button.dataset.minimize)),
);
$$(".window").forEach((window) => {
  const id = window.id.replace("window-", "");
  window.addEventListener("pointerdown", () => focusWindow(id));
  const bar = window.querySelector(".titlebar");
  let drag;
  bar.addEventListener("pointerdown", (event) => {
    if (
      event.target.closest("button") ||
      innerWidth <= 520 ||
      window.classList.contains("maximized")
    )
      return;
    const rect = window.getBoundingClientRect();
    drag = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      top: $("#desktop").getBoundingClientRect().top,
    };
    bar.setPointerCapture(event.pointerId);
  });
  bar.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const desktop = $("#desktop");
    window.style.left = `${Math.max(0, Math.min(desktop.clientWidth - window.offsetWidth, event.clientX - drag.x))}px`;
    window.style.top = `${Math.max(0, Math.min(desktop.clientHeight - window.offsetHeight, event.clientY - drag.y - drag.top))}px`;
  });
  bar.addEventListener("pointerup", () => (drag = null));
  bar.addEventListener("pointercancel", () => (drag = null));
});
let launcherSource;
function toggleMenu(event) {
  launcherSource = event.currentTarget;
  const hidden = $("#start-menu").classList.toggle("hidden");
  if(!hidden && event.detail===0)$("#start-apps button").focus();
  $("#start").setAttribute("aria-expanded", String(!hidden));
  $("#home-menu").setAttribute("aria-expanded", String(!hidden));
}
$("#start").onclick = toggleMenu;
$("#home-menu").onclick = toggleMenu;
$("#start-menu").addEventListener("keydown", event => {
  const offset = {ArrowRight:1,ArrowLeft:-1,ArrowUp:-3,ArrowDown:3}[event.key];
  if(!offset || !event.target.closest("#start-apps"))return;
  event.preventDefault();
  const items=$$("#start-apps button");
  items[(items.indexOf(document.activeElement)+items.length+offset)%items.length].focus();
});
document.addEventListener("pointerdown", (event) => {
  if (!event.target.closest("#start-menu,#start,#home-menu")) closeMenu();
});
let desktopRestore = [];
$("#show-desktop").onclick = () => {
  const visible = $$(".window:not(.hidden)")
    .sort((a,b) => +a.style.zIndex - +b.style.zIndex)
    .map((panel) => panel.id.slice("window-".length));
  if (visible.length) {
    desktopRestore = visible;
    visible.forEach(minimizeWindow);
  } else desktopRestore.filter((id) => openWindows.has(id)).forEach(openWindow);
};
document.addEventListener("keydown", (event) => {
  if (!$("#clock-alert").classList.contains("hidden")) return;
  if ($("dialog[open], #power-menu:popover-open") || document.body.classList.contains("locked")) return;
  if (event.key !== "Escape") return;
  if (pixelClock.isFullscreen()) {
    pixelClock.exitFullscreen();
    return;
  }
  if (!$("#start-menu").classList.contains("hidden")) {closeMenu();launcherSource?.focus();return;}
  if (event.defaultPrevented || $(":popover-open")) return;
  const active = $(".window.active:not(.hidden)");
  if (active) minimizeWindow(active.id.replace("window-", ""));
});
window.addEventListener("resize", () => {
  if (innerWidth <= 520) return;
  $$(".window").forEach((window) => {
    const desktop = $("#desktop");
    const maxLeft = Math.max(0, desktop.clientWidth - window.offsetWidth - 12);
    if (window.offsetLeft > maxLeft) window.style.left = `${maxLeft}px`;
    if (window.offsetTop > desktop.clientHeight - 42) window.style.top = "20px";
  });
});
$$("[data-maximize]").forEach(
  (button) =>
    (button.onclick = () => {
      const window = $(`#window-${button.dataset.maximize}`);
      window.classList.toggle("maximized");
      button.setAttribute(
        "aria-pressed",
        String(window.classList.contains("maximized")),
      );
    }),
);
function updateClock() {
  pixelClock.update(new Date());
  $("#task-clock").textContent = new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  updateGreeting();
  $("#clock").textContent = new Date().toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
const beijingClock = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});
const pixelClock = createPixelClock({
  timeFormat: beijingClock,
  send: (action) => session.send(action),
  read,
  save,
});
function scheduleClock(){
  setTimeout(() => {
    updateClock();
    scheduleClock();
  }, 60000 - Date.now() % 60000);
}
scheduleClock();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateClock();
});
let soundEnabled = read("orbit-sound", false);
let soundPlaying = false;
const audio = createMusicPlayer(site.music, (playing, message) => {
  soundPlaying = playing;
  updateMusicButtons(message);
});
function updateMusicButtons(message) {
  const button = $("#music-toggle");
  const label = soundPlaying ? "暂停音乐" : "播放音乐";
  button.setAttribute("aria-pressed", String(soundPlaying));
  button.setAttribute("aria-label", label);
  button.title = message || `${audio?.title || "音乐"} · ${label}`;
  button.querySelector("span").textContent = label;
  $("#music-play").textContent = soundPlaying ? "暂停" : "播放";
}
updateMusicButtons();
const clockApp = createClockApp(() => audio.pause());
function toggleMusic() {
  soundEnabled = !soundPlaying;
  save("orbit-sound", soundEnabled);
  clockApp.unlockAudio();
  if (soundEnabled) audio.play();
  else audio.pause();
}
$("#music-toggle").onclick = toggleMusic;
$("#music-play").onclick = toggleMusic;
const landscape = createLandscape($("#wallpaper"));
const desktopPet = createDesktopPet(
  $("#pet-art"),
  $("#desktop-pet"),
  $("#pet-bubble"),
  $("#pet-toggle"),
);
let wallpaperMode = read("orbit-wallpaper-mode", "auto");
if (wallpaperMode !== "auto" && !scenes[wallpaperMode]) wallpaperMode = "auto";
let reduced = read(
  "orbit-reduced",
  matchMedia("(prefers-reduced-motion: reduce)").matches,
);
let weather = null;
let showWeatherInGreeting = false;
const locationStorageKey = "orbit-place-v2";
let currentPlace = read(locationStorageKey, site.defaultLocation);
let selectedByGPS = false;
function updateGreeting() {
  const time = beijingClock.format(new Date());
  $("#beijing-time").textContent = time;
  const hour = Number(time.slice(0,2));
  let greeting = "晚上好";
  if (hour >= 5 && hour < 11) greeting = "早上好";
  else if (hour >= 11 && hour < 13) greeting = "中午好";
  else if (hour >= 13 && hour < 18) greeting = "下午好";
  const details = [];
  if (weather && showWeatherInGreeting) {
    details.push(`${Math.round(weather.current.temperature_2m)}°C`);
    const probability = weather.daily?.precipitation_probability_max?.[0];
    details.push(
      Number.isFinite(probability)
        ? `降雨概率 ${probability}%`
        : "降雨概率暂无数据",
    );
  }
  $("#scene-label").textContent = greeting;
  $("#desktop-weather").textContent = details.length
    ? `${currentPlace.name.replace(" · 默认地区", "")} · ${description(weather.current.weather_code)}\n${details.join(" · ")}`
    : "";
}

if (
  !currentPlace ||
  !Number.isFinite(currentPlace.latitude) ||
  !Number.isFinite(currentPlace.longitude) ||
  Math.abs(currentPlace.latitude) > 90 ||
  Math.abs(currentPlace.longitude) > 180
)
  currentPlace = site.defaultLocation;
const effects = {
  clear:["晴空","云朵飘移、阳光明暗与河面波光"],
  cloudy:["云速","远近云层以不同速度横穿天空"],
  rain:["雨速","雨滴下落、微风与云朵飘移"],
  storm:["风雨","斜雨、阵风和远处的闪电"],
  snow:["雪速","雪花下落、旋转飘移与风向变化"],
  fog:["雾速","山谷间的雾带缓缓流动"],
  night:["星光","星星闪烁、流星划过与水面倒影"]
};
let activeScene="night";
const slider=$("#motion-rate"), motionButton=$("#motion-button");
const scenePicker=$("#motion-scene");
scenePicker.replaceChildren(...Array.from($("#wallpaper-mode").options,o=>o.cloneNode(true)));
scenePicker.onchange=()=>{
  $("#wallpaper-mode").value=scenePicker.value;
  $("#wallpaper-mode").dispatchEvent(new Event("change"));
};
const speedKey=()=>"orbit-speed-"+activeScene;
function displayRate(rate) {
  const [name,description]=effects[activeScene];
  const value=reduced || !rate ? "静止" : Number(rate.toFixed(2))+"×";
  slider.value=rate;
  slider.disabled=reduced;
  slider.setAttribute("aria-valuetext",value);
  motionButton.textContent=name+" "+value;
  motionButton.title=scenes[activeScene]+" · 调节壁纸动效速度";
  motionButton.setAttribute("aria-label",motionButton.title+"，"+value);
  $("#motion-title").textContent=scenes[activeScene]+" · 动效速度";
  $("#motion-detail").textContent=description;
  $("#motion-value").textContent=value;
  $("#motion-resume").classList.toggle("hidden",!reduced);
  $$("#motion-presets button").forEach(b=>{
    b.disabled=reduced;
    b.setAttribute("aria-pressed",String(Number(b.value)===rate && !reduced));
  });
  landscape.speed(rate);
}
function setRate(value) {
  displayRate(value);
  save(speedKey(),value);
}
slider.oninput=()=>setRate(slider.valueAsNumber);
for(const rate of [0,.5,1,1.5,2]){
  const b=element("button",rate ? rate+"×" : "静止");
  b.value=rate;
  b.onclick=()=>setRate(rate);
  $("#motion-presets").append(b);
}
$("#motion-resume").onclick=()=>{
  $("#reduce-motion").checked=false;
  $("#reduce-motion").dispatchEvent(new Event("change"));
  if (!slider.valueAsNumber) setRate(1);
};
$("#motion-panel").addEventListener("keydown",e=>{
  if (e.key==="Escape") e.stopPropagation();
});
function applyScene() {
  const next =
    wallpaperMode === "auto" && weather
      ? weatherScene(weather.current.weather_code, weather.current.is_day)
      : wallpaperMode === "auto"
        ? "night"
        : wallpaperMode;
  activeScene=next;
  scenePicker.value=wallpaperMode;
  const rate=read(speedKey(),1);
  displayRate(Number.isFinite(rate) && rate>=0 && rate<=2 ? rate : 1);
  landscape.set(
    next,
    wallpaperMode === "auto" && weather?.current.is_day === 0,
  );
  $("#wallpaper-mode").value = wallpaperMode;
}
$("#wallpaper-mode").onchange = (event) => {
  wallpaperMode = event.target.value;
  save("orbit-wallpaper-mode", wallpaperMode);
  applyScene();
};
function applyReducedMotion() {
  document.body.classList.toggle("reduced", reduced);
  $("#reduce-motion").checked = reduced;
  landscape.reduce(reduced);
  displayRate(slider.valueAsNumber);
  desktopPet.reduce(reduced);
}
$("#reduce-motion").onchange = (event) => {
  reduced = event.target.checked;
  save("orbit-reduced", reduced);
  applyReducedMotion();
};
applyReducedMotion();
applyScene();
updateClock();
function description(code) {
  if (code === 0) return "晴朗";
  if (code === 1) return "大部晴朗";
  if (code === 2) return "局部多云";
  if (code === 3) return "阴天";
  if ([45, 48].includes(code)) return "雾";
  if ([56, 57, 66, 67].includes(code)) return "冻雨";
  if ([51, 53, 55].includes(code)) return "毛毛雨";
  if ([61, 63, 65].includes(code)) return "雨";
  if ([71, 73, 75, 77].includes(code)) return "雪";
  if ([80, 81, 82].includes(code)) return "阵雨";
  if ([85, 86].includes(code)) return "阵雪";
  if (code >= 95) return "雷雨";
  return "天气未知";
}
function symbol(code, isDay = 1) {
  return {
    clear: "☀",
    cloudy: "☁",
    rain: "☂",
    snow: "❄",
    fog: "≋",
    storm: "ϟ",
    night: "☾",
  }[weatherScene(code, isDay)];
}
function status(message, error = false) {
  $("#weather-status").textContent = message;
  $("#weather-status").classList.toggle("error", error);
}
async function fetchJSON(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("天气服务暂时无法响应");
  return response.json();
}
let weatherRequest = 0;
let weatherAbort;
async function loadWeather(place, { gps = false, follow = false } = {}) {
  const request = ++weatherRequest;
  weatherAbort?.abort();
  weatherAbort = new AbortController();
  const abort = weatherAbort;
  const timeout = setTimeout(() => abort.abort(), 15000);
  status(`正在查询 ${place.name}……`);
  if (follow) {
    wallpaperMode = "auto";
    save("orbit-wallpaper-mode", "auto");
    applyScene();
  }
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude: place.latitude,
      longitude: place.longitude,
      current:
        "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
      daily:
        "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      timezone: "auto",
      forecast_days: "5",
    });
    const data = await fetchJSON(url, abort.signal);
    if (
      !Number.isFinite(data.current?.temperature_2m) ||
      !Number.isFinite(data.current?.weather_code)
    )
      throw new Error("天气数据不完整");
    if (request !== weatherRequest) return;
    weather = data;
    currentPlace = place;
    selectedByGPS = gps;
    if (!gps) save(locationStorageKey, place);
    renderWeather();
    updateGreeting();
    applyScene();
    status("");
  } catch (error) {
    if (request !== weatherRequest) return;
    status(
      error.name === "AbortError"
        ? "天气请求超时，请重试。"
        : "获取天气失败，请检查网络后刷新。",
      true,
    );
    if (!weather) {
      $("#weather-card").replaceChildren(
        element("p", "暂未获取到实时天气。可以搜索其他地区，或稍后重试。"),
      );
      $("#top-weather").textContent = "☁ 选择天气地区";
    }
  } finally {
    clearTimeout(timeout);
  }
}
function renderWeather() {
  const current = weather.current;
  const body = $("#weather-card");
  body.replaceChildren(
    element("h2", currentPlace.name),
    element(
      "div",
      `${symbol(current.weather_code, current.is_day)} ${Math.round(current.temperature_2m)}°`,
      "temperature",
    ),
    element("p", description(current.weather_code)),
  );
  const meta = element("div", undefined, "weather-meta");
  meta.append(
    element("span", `体感 ${Math.round(current.apparent_temperature)}°`),
    element("span", `湿度 ${current.relative_humidity_2m}%`),
    element("span", `风速 ${current.wind_speed_10m} km/h`),
  );
  const probability = weather.daily?.precipitation_probability_max?.[0];
  if (Number.isFinite(probability))
    meta.append(element("span", `降雨概率 ${probability}%`));
  body.append(meta);
  const forecast = element("div", undefined, "forecast");
  weather.daily?.time.forEach((date, index) => {
    const day = element("div");
    day.append(
      element("span", index === 0 ? "今天" : date.slice(5).replace("-", "/")),
      element("b", symbol(weather.daily.weather_code[index])),
      element(
        "span",
        `${Math.round(weather.daily.temperature_2m_min[index])}° / ${Math.round(weather.daily.temperature_2m_max[index])}°`,
      ),
    );
    forecast.append(day);
  });
  body.append(
    forecast,
    element(
      "p",
      `数据时间 ${weather.current.time.replace("T", " ")}（当地）`,
      "data-time",
    ),
  );
  $("#top-weather").textContent =
    `${symbol(current.weather_code, current.is_day)} ${currentPlace.name.replace(" · 默认地区", "")} ${Math.round(current.temperature_2m)}°`;
}
let searchRequest = 0;
let searchAbort;
$("#weather-search").onsubmit = async (event) => {
  event.preventDefault();
  const name = $("#city-query").value.trim();
  if (name.length < 2) return;
  const request = ++searchRequest;
  searchAbort?.abort();
  searchAbort = new AbortController();
  const abort = searchAbort;
  const timeout = setTimeout(() => abort.abort(), 12000);
  $("#city-results").replaceChildren();
  status("正在搜索地区……");
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search = new URLSearchParams({
      name,
      count: "6",
      language: "zh",
      format: "json",
    });
    const data = await fetchJSON(url, abort.signal);
    if (request !== searchRequest) return;
    const results = data.results ?? [];
    if (!results.length) {
      status("没有找到该地区，可以尝试英文名或附近城市。");
      return;
    }
    results.forEach((place) => {
      const label = [place.name, place.admin1, place.country]
        .filter(Boolean)
        .join(" · ");
      const button = element("button", label);
      button.onclick = () => {
        $("#city-results").replaceChildren();
        loadWeather(
          { name: label, latitude: place.latitude, longitude: place.longitude },
          { follow: true },
        );
      };
      $("#city-results").append(button);
    });
    status("请选择一个匹配的地区。");
  } catch (error) {
    if (request === searchRequest)
      status(
        error.name === "AbortError"
          ? "地区搜索超时，请重试。"
          : "地区搜索失败，请检查网络后重试。",
        true,
      );
  } finally {
    clearTimeout(timeout);
  }
};
$("#gps").onclick = () => {
  if (!navigator.geolocation) {
    status("当前浏览器不支持定位，请搜索城市。", true);
    return;
  }
  if (!isSecureContext) {
    status("GPS 需要 HTTPS 或 localhost，请使用城市搜索。", true);
    return;
  }
  const button = $("#gps");
  button.disabled = true;
  button.textContent = "正在等待定位许可……";
  status("正在定位。坐标仅发送给 Open-Meteo 查询天气。");
  function resetButton() {
    button.disabled = false;
    button.textContent = "◎ 使用 GPS 定位";
  }
  navigator.geolocation.getCurrentPosition(
    (position) => {
      resetButton();
      loadWeather(
        {
          name: "GPS 所在地",
          latitude: Math.round(position.coords.latitude * 100) / 100,
          longitude: Math.round(position.coords.longitude * 100) / 100,
        },
        { gps: true, follow: true },
      );
    },
    (error) => {
      resetButton();
      status(
        {
          1: "定位许可未开启，请选择城市。",
          2: "无法获取当前位置，请选择城市。",
          3: "定位超时，请重试或选择城市。",
        }[error.code] || "定位失败，请选择城市。",
        true,
      );
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
  );
};
$("#refresh-weather").onclick = () =>
  loadWeather(currentPlace, { gps: selectedByGPS });
$("#top-weather").onclick = () => openWindow("weather");
loadWeather(currentPlace);
setInterval(
  () => {
    if (!document.hidden && !document.body.classList.contains("sleeping"))
      loadWeather(currentPlace, { gps: selectedByGPS });
  },
  15 * 60 * 1000,
);

// 登录屏是桌面体验的一部分，不收集密码。
$("#login-user").textContent = site.name;
drawIcon($("#login-avatar"), "computer");
drawIcon($("#login canvas"), "garden");
drawIcon($("#login-email canvas"), "mail");
let session;
const bootStatus = $("#boot-status");
function waiting(value, message) {
  $("#login").disabled = $("#login-email").disabled = value;
  bootStatus.textContent = message;
}
$("#login").onclick = () => boot(false);
$("#login-email").onclick = () => {
  if (["localhost","127.0.0.1"].includes(location.hostname)) {
    bootStatus.textContent = "本地预览请使用游客登录";
    return;
  }
  location.assign("/api/private/login");
};
async function boot(email) {
  waiting(true, email ? "正在验证邮箱…" : "正在启动桌面…");
  if (!email) clockApp.unlockAudio();
  try {
    session = await gardenReady;
    if (email) await session.login();
    else await session.startGuest();
  } catch (error) {
    waiting(false, error.message || "启动失败，请刷新重试");
    return;
  }
  if (soundEnabled) audio.play();
  setTimeout(() => {
    $("#workspace").inert = false;
    $("#lock-screen").classList.add("hidden");
    document.body.classList.remove("locked");
    waiting(false, "");
    if ($("#clock-alert").classList.contains("hidden"))
      $("#home-menu").focus({ preventScroll: true });
  }, 500);
};
const requestLogout = installPower({
  getSession: () => session,
  audio,
  clockApp,
  refresh: updateClock,
});
if ($("#clock-alert").classList.contains("hidden"))
  $("#login").focus({ preventScroll: true });

$$(".window").forEach(panel => {
  const desk=$("#desktop");
  for (const side of ["n","e","s","w","nw","ne","sw","se"]) {
    const grip=element("div",undefined,"resize-grip "+side);
    panel.append(grip);
    let origin;
    grip.onpointerdown = e => {
      if (e.button || !e.isPrimary) return;
      e.preventDefault();
      grip.setPointerCapture(e.pointerId);
      const l=panel.offsetLeft, t=panel.offsetTop;
      origin={id:e.pointerId,x:e.clientX,y:e.clientY,l,t,r:l+panel.offsetWidth,b:t+panel.offsetHeight};
    };
    grip.onpointermove = e => {
      if (origin?.id!==e.pointerId) return;
      const dx=e.clientX-origin.x, dy=e.clientY-origin.y;
      let {l,t,r,b}=origin;
      if (side.includes("w")) l=Math.max(0,Math.min(r-300,l+dx));
      if (side.includes("e")) r=Math.min(desk.clientWidth,Math.max(l+300,r+dx));
      if (side.includes("n")) t=Math.max(0,Math.min(b-165,t+dy));
      if (side.includes("s")) b=Math.min(desk.clientHeight,Math.max(t+165,b+dy));
      Object.assign(panel.style,{left:l+"px",top:t+"px",width:r-l+"px",height:b-t+"px"});
    };
    grip.onlostpointercapture = () => { origin=null; };
  }
});

const gardenWindow = $("#window-garden");
$("#g-full").onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  try { await gardenWindow.requestFullscreen(); }
  catch { gardenWindow.classList.toggle("immersive"); }
};
new MutationObserver(() => {
  if (!gardenWindow.classList.contains("hidden")) return;
  if (document.fullscreenElement === gardenWindow) document.exitFullscreen();
  if (gardenWindow.classList.contains("immersive")) gardenWindow.classList.remove("immersive");
}).observe(gardenWindow,{attributes:true,attributeFilter:["class"]});
const gardenReady = import("./garden.js").then(({ mount }) =>
  mount(() => openWindow("garden"), desktopPet, () => minimizeWindow("garden"), requestLogout, pixelClock.showTomato),
);

const bootResult = new URLSearchParams(location.search).get("garden");
if (["unavailable","denied","login"].includes(bootResult)) {
  history.replaceState(null, "", location.pathname);
  if (bootResult === "login") boot(true);
  else bootStatus.textContent = bootResult === "denied"
    ? "邮箱验证未通过，请确认邀请或重试"
    : "邮箱服务暂未开通，请先使用游客登录";
}

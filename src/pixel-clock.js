import { drawClockscape, drawDigits, drawTomato } from "./clock-art.js";

export function createPixelClock({ timeFormat, send, read, save }) {
  const byId = (id) => document.getElementById(id);
  const panel = byId("window-watch");
  const face = panel.querySelector(".watch-face");
  const sky = byId("watch-sky");
  const time = byId("watch-time");
  const digits = byId("watch-digits");
  const secondsButton = byId("watch-seconds");
  const scene = byId("watch-scene");
  const full = byId("watch-full");
  const hint = byId("watch-tomato");
  const focus = byId("watch-focus");
  const status = byId("watch-status");
  const calendar = new Intl.DateTimeFormat("zh-CN", {
    timeZone: timeFormat.resolvedOptions().timeZone,
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  const savedScene = read("orbit-watch-scene", "auto");
  if ([...scene.options].some((option) => option.value === savedScene))
    scene.value = savedScene;
  let seconds = read("orbit-watch-seconds", false) === true;
  let lastEpochMinute;
  let lastScene = "";
  let tick;
  let idle;
  let timer = null;
  let saving = false;
  for (const icon of panel.querySelectorAll('canvas[width="16"]')) drawTomato(icon);

  function paintSky() {
    if (face.clientWidth && face.clientHeight && lastScene)
      drawClockscape(sky, face.clientWidth, face.clientHeight, lastScene);
  }
  new ResizeObserver(paintSky).observe(face);

  function update(now) {
    clearTimeout(tick);
    if (panel.hidden || panel.classList.contains("hidden") || document.hidden ||
        document.body.classList.contains("sleeping")) return;
    const minute = timeFormat.format(now);
    const hour = Number(minute.slice(0, 2));
    const daylight = hour >= 6 && hour < 17;
    const twilight = hour === 5 || hour === 17 || hour === 18;
    const automatic = daylight ? "day" : twilight ? "dusk" : "night";
    const next = scene.value === "auto" ? automatic : scene.value;
    if (next !== lastScene) {
      lastScene = next;
      face.dataset.scene = next;
      paintSky();
    }
    // A suspended clock can reopen at the same HH:mm on a different day.
    const epochMinute = Math.floor(now.getTime() / 60000);
    if (lastEpochMinute !== epochMinute) {
      lastEpochMinute = epochMinute;
      byId("watch-date").textContent = calendar.format(now) + "　·　北京时间";
    }
    const display = seconds ? minute + ":" + String(now.getSeconds()).padStart(2, "0") : minute;
    if (time.dateTime !== display) {
      time.dateTime = display;
      time.querySelector("span").textContent = display;
      time.classList.toggle("with-seconds", seconds);
      drawDigits(digits, display);
    }
    if (seconds) tick = setTimeout(() => update(new Date()), 1000 - now.getMilliseconds());
  }
  function secondsLabel() {
    secondsButton.setAttribute("aria-pressed", String(seconds));
    secondsButton.textContent = seconds ? "隐藏秒数" : "显示秒数";
  }
  secondsLabel();
  secondsButton.onclick = () => {
    seconds = !seconds;
    save("orbit-watch-seconds", seconds);
    secondsLabel();
    update(new Date());
  };
  scene.onchange = () => {
    save("orbit-watch-scene", scene.value);
    update(new Date());
  };

  // Garden owns the timer and rewards. Both views use its confirmed and previewed time.
  function showTomato(current, elapsed, pending) {
    timer = current;
    const tomato = timer?.mode === "tomato";
    hint.hidden = !tomato;
    const other = timer && !tomato;
    let action = "开始番茄钟";
    if (other) action = "花园计时中";
    if (tomato) {
      const phase = timer.rest ? "休息" : "专注";
      action = (timer.paused ? "继续" : "暂停") + phase;
      const left = Math.max(0, timer.limit - elapsed);
      const minutes = Math.floor(left / 60);
      const remaining = (minutes ? minutes + " 分 " : "") + (left % 60) + " 秒";
      const label = timer.rest ? "番茄钟休息" : "番茄钟";
      const state = pending ? "待同步" : timer.paused ? "已暂停" : "";
      const text = label + state + " · " + (state ? "剩余 " + remaining : "还有 " + remaining + " 结束");
      const span = hint.querySelector("span");
      if (span.textContent !== text) span.textContent = text;
    }
    const label = focus.querySelector("span");
    if (label.textContent !== action) label.textContent = action;
    focus.disabled = saving || !!other;
    focus.title = timer ? action : "在花园开启 25 分钟专注";
  }
  focus.onclick = async () => {
    if (saving || (timer && timer.mode !== "tomato")) return;
    saving = true;
    focus.disabled = true;
    status.textContent = "";
    try {
      const ok = await send(timer ? { type: "pause" } : { type: "start", value: "tomato" });
      if (!ok) status.textContent = "操作未确认，请到花园查看存档状态";
    } finally {
      saving = false;
      focus.disabled = !!timer && timer.mode !== "tomato";
      reveal();
    }
  };

  // Use the same full-window fallback on browsers without element fullscreen.
  const isFullscreen = () => document.fullscreenElement === panel || panel.classList.contains("immersive");
  function reveal() {
    panel.classList.remove("watch-idle");
    clearTimeout(idle);
    if (isFullscreen())
      idle = setTimeout(() => {
        if (!saving && !panel.querySelector(":focus-visible") && document.activeElement !== scene)
          panel.classList.add("watch-idle");
      }, 3800);
  }
  function syncFullscreen() {
    const expanded = isFullscreen();
    full.setAttribute("aria-pressed", String(expanded));
    full.querySelector("strong").textContent = expanded ? "退出全屏" : "全屏";
    reveal();
  }
  function exitFullscreen() {
    if (document.fullscreenElement === panel) document.exitFullscreen().catch(syncFullscreen);
    panel.classList.remove("immersive");
    syncFullscreen();
  }
  full.onclick = async () => {
    if (isFullscreen()) return exitFullscreen();
    try {
      await panel.requestFullscreen();
    } catch {
      if (!panel.classList.contains("hidden")) panel.classList.add("immersive");
    }
    syncFullscreen();
  };
  document.addEventListener("fullscreenchange", syncFullscreen);
  for (const event of ["pointerdown", "pointermove", "focusin", "keydown"])
    panel.addEventListener(event, reveal);
  return { update, showTomato, isFullscreen, exitFullscreen };
}

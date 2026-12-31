import { drawMenuScene } from "./art.js";

// Sleep keeps the live desktop in memory. Only an explicit sign-out ends a session.
export function installPower({ getSession, audio, clockApp, refresh }) {
  const $ = (selector) => document.querySelector(selector);
  const power = $("#power");
  const menu = $("#power-menu");
  const sleep = $("#sleep-screen");
  const confirm = $("#logout-dialog");
  const items = [...menu.querySelectorAll('[role="menuitem"]')];
  const workspace = $("#workspace");
  let resumeMusic = false;
  let lastWindowFocus;
  let initialItem = 0;

  drawMenuScene(menu.querySelector("canvas"));
  sleep.querySelector(".sleep-hint").prepend(menu.querySelector(".pixel-moon").cloneNode(true));
  document.addEventListener("focusin", (event) => {
    if (event.target.closest(".window")) lastWindowFocus = event.target;
  });

  menu.addEventListener("beforetoggle", (event) => {
    const open = event.newState === "open";
    power.setAttribute("aria-expanded", String(open));
    if (!open) return;
    const cloud = !!getSession()?.account;
    $("#power-user").textContent = cloud ? "邮箱账号" : "游客";
    $("#logout-detail").textContent = cloud
      ? "退出当前账号，关闭所有窗口"
      : "返回登录页，保留本机存档";
  });
  menu.addEventListener("toggle", () => {
    if (menu.matches(":popover-open")) items[initialItem].focus({ preventScroll: true });
    initialItem = 0;
  });
  power.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    initialItem = event.key === "ArrowUp" ? items.length - 1 : 0;
    if (menu.matches(":popover-open")) items[initialItem].focus();
    else menu.showPopover();
  });
  menu.addEventListener("keydown", (event) => {
    const index = items.indexOf(document.activeElement);
    const next = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index + items.length - 1) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      items[next].focus();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      menu.hidePopover();
      power.focus({ preventScroll: true });
    }
  });
  menu.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget) &&
        event.relatedTarget !== power && menu.matches(":popover-open"))
      menu.hidePopover();
  });

  $("#power-sleep").onclick = () => {
    menu.hidePopover();
    resumeMusic = !$("#music-audio").paused;
    audio.pause();
    document.body.classList.add("sleeping");
    workspace.inert = true;
    sleep.showModal();
    getSession().suspend();
  };
  function wake() {
    if (!sleep.open) return;
    sleep.close();
    document.body.classList.remove("sleeping");
    workspace.inert = false;
    const active = $(".window.active:not(.hidden)");
    const target = lastWindowFocus && active?.contains(lastWindowFocus) && lastWindowFocus.getClientRects().length
      ? lastWindowFocus : active || power;
    target.focus({ preventScroll: true });
    getSession().resume();
    refresh();
    // Deliver overdue alarms before deciding whether music should resume.
    clockApp.checkDue();
    if (resumeMusic && $("#clock-alert").classList.contains("hidden")) audio.play();
  }
  $("#wake").onclick = wake;
  sleep.oncancel = (event) => {
    event.preventDefault();
    wake();
  };
  window.addEventListener("keydown", (event) => {
    if (!sleep.open) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) wake();
  }, true);

  function requestLogout() {
    if (menu.matches(":popover-open")) menu.hidePopover();
    $("#logout-copy").textContent = getSession().account
      ? "将关闭当前窗口并退出邮箱账号。已同步的花园存档会保留。"
      : "将关闭当前窗口并返回登录页。本机花园存档和桌面设置会保留。";
    confirm.returnValue = "cancel";
    // The menu item is hidden by the time the dialog closes.
    if (!document.activeElement.closest(".window")) power.focus({ preventScroll: true });
    confirm.showModal();
  }
  $("#power-logout").onclick = requestLogout;
  confirm.onclose = () => {
    if (confirm.returnValue !== "logout") {
      clockApp.checkDue();
      return;
    }
    audio.pause();
    workspace.inert = true;
    document.body.classList.add("signing-out");
    $("#login").disabled = $("#login-email").disabled = true;
    $("#boot-status").textContent = "正在保存并注销…";
    $("#lock-screen").classList.remove("hidden");
    getSession().logout();
  };
  return requestLogout;
}

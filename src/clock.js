export function createClockApp(onRing) {
  const $ = (selector) => document.querySelector(selector);
  const key = "orbit-clock-v1";
  const fallback = { duration: 300000, remaining: 300000, deadline: null };
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
    /* Use defaults. */
  }
  const validTimer =
    saved?.timer &&
    Number.isFinite(saved.timer.duration) &&
    saved.timer.duration > 0 &&
    Number.isFinite(saved.timer.remaining) &&
    saved.timer.remaining >= 0 &&
    (saved.timer.deadline === null || Number.isFinite(saved.timer.deadline));
  let timer = validTimer ? saved.timer : { ...fallback };
  if (!timer.deadline && !timer.remaining) timer.remaining = timer.duration;
  let alarms = Array.isArray(saved?.alarms)
    ? saved.alarms.filter(
        (alarm) =>
          typeof alarm.id === "string" &&
          Number.isFinite(alarm.at) &&
          typeof alarm.fired === "boolean",
      )
    : [];
  let context;
  let ringInterval;
  const ringingSources = new Set();
  let previousFocus;

  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify({ timer, alarms }));
    } catch {
      $("#timer-status").textContent = "浏览器存储不可用，请保持页面打开。";
    }
  }
  function formatDuration(milliseconds) {
    const total = Math.max(0, Math.ceil(milliseconds / 1000));
    return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  }
  function durationFromInputs() {
    return (
      (Number($("#timer-hours").value) * 3600 +
        Number($("#timer-minutes").value) * 60 +
        Number($("#timer-seconds").value)) *
      1000
    );
  }
  function renderTimer() {
    const running = timer.deadline !== null;
    const left = running ? timer.deadline - Date.now() : timer.remaining;
    $("#timer-display").style.setProperty("--progress", Math.max(0,left/(timer.duration || 1))*100+"%");
    $("#timer-display").textContent = formatDuration(
      running ? timer.deadline - Date.now() : timer.remaining,
    );
    $("#timer-start").disabled = running;
    $("#timer-start").textContent =
      !running && timer.remaining > 0 && timer.remaining < timer.duration
        ? "继续"
        : "开始";
    $("#timer-pause").disabled = !running;
    document.querySelectorAll("#timer-presets button").forEach((button) => {
      button.disabled = running;
      button.setAttribute(
        "aria-pressed",
        String(Number(button.dataset.minutes) * 60000 === timer.duration),
      );
    });
    for (const id of ["timer-hours", "timer-minutes", "timer-seconds"])
      $(`#${id}`).disabled =
        running || (timer.remaining > 0 && timer.remaining < timer.duration);
  }
  for (const minutes of [10, 20, 45, 60, 120]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${minutes} 分钟`;
    button.dataset.minutes = String(minutes);
    button.onclick = () => {
      if (timer.deadline !== null) return;
      const duration = minutes * 60000;
      timer = { duration, remaining: duration, deadline: null };
      persist();
      restoreInputs();
      renderTimer();
      $("#timer-status").textContent = `已设为 ${minutes} 分钟，点击开始计时。`;
    };
    $("#timer-presets").append(button);
  }
  function restoreInputs() {
    const total = Math.round(timer.duration / 1000);
    $("#timer-hours").value = Math.floor(total / 3600);
    $("#timer-minutes").value = Math.floor(total / 60) % 60;
    $("#timer-seconds").value = total % 60;
  }
  function renderAlarms() {
    const list = $("#alarm-list");
    list.replaceChildren();
    if (!alarms.length) {
      const empty = document.createElement("p");
      empty.className = "privacy";
      empty.textContent = "还没有闹钟。";
      list.append(empty);
    }
    alarms.forEach((alarm) => {
      const row = document.createElement("div");
      row.className = "alarm-row";
      const text = document.createElement("div");
      const time = document.createElement("strong");
      time.textContent = new Date(alarm.at).toLocaleTimeString("zh-CN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
      const date = document.createElement("small");
      date.textContent = `${new Date(alarm.at).toLocaleDateString("zh-CN", { month: "long", day: "numeric" })} · ${alarm.fired ? "已提醒" : "待提醒"}`;
      text.append(time, date);
      const remove = document.createElement("button");
      remove.textContent = "×";
      remove.setAttribute("aria-label", `删除${time.textContent}闹钟`);
      remove.onclick = () => {
        alarms = alarms.filter((item) => item.id !== alarm.id);
        persist();
        renderAlarms();
      };
      row.append(text, remove);
      list.append(row);
    });
  }
  function unlockAudio() {
    if (timer.deadline === null && !alarms.some((alarm) => !alarm.fired))
      return;
    try {
      context ??= new (window.AudioContext || window.webkitAudioContext)();
      context.resume().catch(() => {});
    } catch {
      /* The visual reminder remains available. */
    }
  }
  function chime() {
    if (!context || context.state !== "running") return;
    for (const [offset, frequency] of [
      [0, 880],
      [0.25, 1174],
    ]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + offset;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      oscillator.connect(gain).connect(context.destination);
      ringingSources.add(oscillator);
      oscillator.onended = () => {
        ringingSources.delete(oscillator);
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(start + 0.23);
    }
  }
  function showAlert(messages) {
    if ($("#clock-alert").classList.contains("hidden"))
      previousFocus = document.activeElement;
    onRing();
    $("#clock-alert-copy").textContent = messages.join("，");
    $("#clock-alert").classList.remove("hidden");
    if (!$("#clock-alert").open) $("#clock-alert").showModal();
    $("#lock-screen").setAttribute("aria-modal", "false");
    $("#clock-dismiss").focus({ preventScroll: true });
    clearInterval(ringInterval);
    chime();
    ringInterval = setInterval(chime, 1400);
  }
  $("#clock-dismiss").onclick = () => {
    clearInterval(ringInterval);
    ringingSources.forEach((source) => {
      try {
        source.stop();
      } catch {
        /* Already ended. */
      }
    });
    $("#clock-alert").classList.add("hidden");
    $("#clock-alert").close();
    $("#lock-screen").setAttribute("aria-modal", "true");
    previousFocus?.focus({ preventScroll: true });
  };
  $("#clock-dismiss").onkeydown = (event) => {
    if (event.key === "Tab") event.preventDefault();
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      $("#clock-dismiss").click();
    }
  };
  $("#clock-alert").oncancel = (event) => {
    event.preventDefault();
    $("#clock-dismiss").click();
  };
  function checkDue() {
    // Native modal dialogs make the reminder's dismiss button inaccessible.
    if ($("dialog[open]:not(#clock-alert)") || document.body.classList.contains("signing-out")) return;
    const now = Date.now();
    const messages = [];
    if (timer.deadline !== null && timer.deadline <= now) {
      timer.deadline = null;
      timer.remaining = timer.duration;
      $("#timer-status").textContent = "倒计时已结束。";
      messages.push("倒计时结束");
    }
    alarms.forEach((alarm) => {
      if (alarm.fired || alarm.at > now) return;
      alarm.fired = true;
      messages.push(
        `${new Date(alarm.at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false })} 的闹钟到了`,
      );
    });
    if (messages.length) {
      document.querySelectorAll(":popover-open").forEach((panel) => panel.hidePopover());
      persist();
      renderAlarms();
      showAlert(messages);
    }
    renderTimer();
  }
  $("#timer-form").onsubmit = (event) => {
    event.preventDefault();
    const paused = timer.remaining > 0 && timer.remaining < timer.duration;
    const duration = paused ? timer.remaining : durationFromInputs();
    if (!Number.isFinite(duration) || duration <= 0) {
      $("#timer-status").textContent = "请设置大于零的时长。";
      return;
    }
    if (!paused) timer.duration = duration;
    timer.remaining = duration;
    timer.deadline = Date.now() + duration;
    persist();
    unlockAudio();
    renderTimer();
    $("#timer-status").textContent = "倒计时进行中。";
  };
  $("#timer-pause").onclick = () => {
    if (timer.deadline === null) return;
    if (timer.deadline <= Date.now()) {
      checkDue();
      return;
    }
    timer.remaining = timer.deadline - Date.now();
    timer.deadline = null;
    persist();
    renderTimer();
    $("#timer-status").textContent = "已暂停。";
  };
  $("#timer-reset").onclick = () => {
    timer = {
      duration: timer.duration,
      remaining: timer.duration,
      deadline: null,
    };
    persist();
    restoreInputs();
    renderTimer();
    $("#timer-status").textContent = "已重置。";
  };
  for (const id of ["timer-hours", "timer-minutes", "timer-seconds"]) {
    $(`#${id}`).oninput = () => {
      if (timer.deadline !== null || !$("#timer-form").checkValidity()) return;
      const duration = durationFromInputs();
      if (!Number.isFinite(duration) || duration <= 0) return;
      timer.duration = duration;
      timer.remaining = duration;
      persist();
      renderTimer();
    };
  }
  $("#alarm-form").onsubmit = (event) => {
    event.preventDefault();
    const [hours, minutes] = $("#alarm-time").value.split(":").map(Number);
    if (
      !Number.isInteger(hours) ||
      !Number.isInteger(minutes) ||
      hours > 23 ||
      minutes > 59
    )
      return;
    const next = new Date();
    next.setHours(hours, minutes, 0, 0);
    if (next.getTime() <= Date.now()) next.setDate(next.getDate() + 1);
    alarms.push({ id: crypto.randomUUID(), at: next.getTime(), fired: false });
    persist();
    unlockAudio();
    renderAlarms();
    $("#alarm-status").textContent =
      `已设置 ${next.toLocaleString("zh-CN", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })} 的闹钟。`;
  };
  const tabs = [$("#timer-tab"), $("#alarm-tab")];
  function selectTab(index) {
    tabs.forEach((tab, current) => {
      tab.setAttribute("aria-selected", String(current === index));
      tab.tabIndex = current === index ? 0 : -1;
      $(`#${tab.getAttribute("aria-controls")}`).classList.toggle(
        "hidden",
        current !== index,
      );
    });
  }
  tabs.forEach((tab, index) => {
    tab.onclick = () => selectTab(index);
    tab.onkeydown = (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
        return;
      event.preventDefault();
      const next =
        event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index;
      selectTab(next);
      tabs[next].focus();
    };
  });
  restoreInputs();
  renderAlarms();
  checkDue();
  setInterval(checkDue, 250);
  document.addEventListener("visibilitychange", checkDue);
  return { unlockAudio, checkDue };
}

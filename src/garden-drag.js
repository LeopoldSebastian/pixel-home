import { routine } from "./pet-life.js";
const clamp = (v, max) => Math.max(0, Math.min(v, max));
function releaseVelocity(hold, now) {
  // Estimate the last stroke independently of the spring and render cadence.
  const trail = hold.trail;
  let k = trail.length - 1;
  // Ignore sub-pixel release jitter after a stationary interval.
  while (
    k > 1 &&
    trail[k].t - trail[k - 1].t > 38 &&
    Math.hypot(trail[k].x - trail[k - 1].x, trail[k].y - trail[k - 1].y) < 3
  )
    k--;
  const end = trail[k];
  let first = end;
  for (let i = k - 1; i >= 0; i--) {
    const p = trail[i];
    const dot =
      (first.x - p.x) * (end.x - first.x) + (first.y - p.y) * (end.y - first.y);
    if (
      first !== end &&
      (end.t - p.t > 85 ||
        (dot < 0 && Math.hypot(end.x - first.x, end.y - first.y) > 5))
    )
      break;
    first = p;
  }
  // A stationary hold can be followed by a single batched pointer event.
  const dt = Math.max(16, Math.min(85, end.t - first.t));
  const dx = end.x - first.x,
    dy = end.y - first.y;
  const speed = (Math.hypot(dx, dy) * 1000) / dt;
  // Brief release latency is normal. A deliberate pause means "place here".
  const retention = clamp((175 - (now - end.t)) / 85, 1);
  const gain =
    retention *
    clamp((speed - 75) / 120, 1) *
    Math.min(1.12, 2300 / Math.max(speed, 1));
  return [((dx * 1000) / dt) * gain, ((dy * 1000) / dt) * gain];
}

// Keep a single live pet above both scenes until a drop commits the destination.
export function portal({
  desk,
  map,
  open,
  minimize,
  change,
  quiet,
  inspect,
  focused,
}) {
  const overlay = document.createElement("div");
  overlay.id = "pet-portal";
  overlay.innerHTML = '<div id="pet-exit"></div>';
  const exit = overlay.firstChild;
  const win = map.closest(".window");
  const icon = document.querySelector(".desktop-icon[data-open=garden]");
  let active, pressed;
  function bind(node, index) {
    const pet = node.querySelector("button");
    const spots = new Map();
    let hold,
      raf,
      blocked = false;
    const ratio = (v, m) => clamp(v / Math.max(1, m), 1);
    const limits = (parent) => {
      const b = node.getBoundingClientRect();
      return [
        Math.max(0, parent.clientWidth - b.width),
        Math.max(0, parent.clientHeight - b.height),
      ];
    };
    function place(parent, x, y) {
      const [w, h] = limits(parent);
      if (x != null) spots.set(parent, [ratio(x, w), ratio(y, h)]);
      const spot = spots.get(parent);
      node.classList.toggle("placed", !!spot && parent === desk);
      node.classList.toggle("g-placed", !!spot && parent === map);
      if (!spot) {
        node.style.left = node.style.top = "";
        return;
      }
      const [px, py] = [spot[0] * w + "px", spot[1] * h + "px"];
      node.style.left = parent === desk ? px : "";
      node.style.top = parent === desk ? py : "";
      node.style.setProperty("--px", px);
      node.style.setProperty("--py", py);
    }
    function restore() {
      if (hold || active === node || node.classList.contains("hidden")) return;
      place(node.parentElement);
    }
    const life = routine({
      node,
      desk,
      map,
      place,
      quiet,
      paused: () =>
        !!hold ||
        active === node ||
        focused() ||
        document.querySelector("#pet-card:popover-open") ||
        (node.parentElement === map &&
          (map.classList.contains("equipped") ||
            map.querySelector(".lifting"))),
    });
    const observer = new ResizeObserver(restore);
    observer.observe(desk);
    observer.observe(map);
    function glide(vx, vy) {
      let last = performance.now(),
        x = node.offsetLeft,
        y = node.offsetTop;
      function tick(time) {
        if (
          active === node ||
          node.parentElement !== desk ||
          document.body.classList.contains("sleeping") ||
          quiet() ||
          node.classList.contains("hidden")
        )
          return;
        const [w, h] = limits(desk);
        let elapsed = clamp((time - last) / 1000, 0.05);
        last = time;
        while (elapsed > 0) {
          const dt = Math.min(elapsed, 1 / 180);
          elapsed -= dt;
          vx *= Math.exp(-3.1 * dt);
          vy *= Math.exp(-3.1 * dt);
          x += vx * dt;
          y += vy * dt;
          if (x < 0 || x > w) {
            x = clamp(x, w);
            vx *= -0.68;
          }
          if (y < 0 || y > h) {
            y = clamp(y, h);
            vy *= -0.68;
          }
        }
        place(desk, x, y);
        if (Math.hypot(vx, vy) > 8) raf = requestAnimationFrame(tick);
      }
      if (!quiet() && Math.hypot(vx, vy) > 8) raf = requestAnimationFrame(tick);
    }
    pet.ondragstart = () => false;
    pet.setAttribute("aria-haspopup", "dialog");
    pet.setAttribute("aria-description", "右击或长按查看好感度和投喂");
    let timer;
    function releaseHold() {
      clearTimeout(timer);
      hold.events.abort();
      hold = null;
      pressed = null;
    }
    function showCard() {
      if (active) return;
      if (hold) {
        releaseHold();
        blocked = true;
      }
      cancelAnimationFrame(raf);
      life.interrupt();
      inspect(pet, index);
    }
    pet.oncontextmenu = (e) => {
      e.preventDefault();
      e.stopPropagation();
      showCard();
    };
    pet.addEventListener("keydown", (e) => {
      if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
        e.preventDefault();
        showCard();
      }
    });
    pet.onpointerdown = (e) => {
      if (e.button || !e.isPrimary || pressed || active) return;
      blocked = false;
      cancelAnimationFrame(raf);
      const b = pet.getBoundingClientRect();
      pressed = node;
      hold = {
        events: new AbortController(),
        id: e.pointerId,
        origin: node.parentElement,
        x: e.clientX,
        y: e.clientY,
        dx: e.clientX - b.left,
        dy: e.clientY - b.top,
        w: b.width,
        h: b.height,
        trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
      };
      // Keep receiving this gesture even if reparenting drops pointer capture.
      const options = { capture: true, signal: hold.events.signal };
      window.addEventListener("pointermove", track, options);
      window.addEventListener("pointerup", finish, options);
      window.addEventListener("pointercancel", finish, options);
      window.addEventListener(
        "blur",
        () => finish({ pointerId: hold.id, type: "blur" }),
        { signal: hold.events.signal },
      );
      pet.setPointerCapture(e.pointerId);
      if (e.pointerType === "touch") timer = setTimeout(showCard, 550);
    };
    function sample(e) {
      const trail = hold.trail,
        prev = trail.at(-1);
      if (prev.x === e.clientX && prev.y === e.clientY) return;
      trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      while (trail.length > 2 && trail[1].t < e.timeStamp - 200) trail.shift();
    }
    function track(e) {
      if (!hold || e.pointerId !== hold.id) return;
      // The button may have been released outside the browser.
      if (
        e.type === "pointermove" &&
        e.pointerType === "mouse" &&
        !(e.buttons & 1)
      ) {
        finish({ pointerId: e.pointerId, type: "cancel" });
        return;
      }
      for (const point of e.getCoalescedEvents?.() || []) sample(point);
      sample(e);
      if (active !== node) {
        if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 5) return;
        clearTimeout(timer);
        active = node;
        blocked = true;
        node.getAnimations().forEach((a) => a.cancel());
        pet.classList.remove("pet-hop");
        node.querySelector(".pet-bubble").classList.add("hidden");
        const scale = hold.w / pet.offsetWidth;
        node.style.setProperty("--lift-scale", scale);
        (
          document.fullscreenElement || document.getElementById("workspace")
        ).append(overlay);
        overlay.append(node);
        exit.textContent = hold.origin === map ? "↑ 放回桌面" : "↓ 送入花园";
        document.body.classList.add("carrying-pet");
      }
      // Capture on the stationary overlay, not the pet that changes parents.
      if (e.type === "pointermove" && !overlay.hasPointerCapture(e.pointerId))
        overlay.setPointerCapture(e.pointerId);
      node.style.left = e.clientX - hold.dx + "px";
      node.style.top = e.clientY - hold.dy + "px";
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const rect = exit.getBoundingClientRect();
      const dock =
        e.clientY <= rect.bottom + 6 &&
        e.clientX >= rect.left - 10 &&
        e.clientX <= rect.right + 10;
      const shortcut = hold.origin === desk && (dock || icon.contains(hit));
      const inside = shortcut || (!dock && win.contains(hit));
      hold.shortcut = shortcut;
      hold.dock = dock;
      hold.target = inside ? map : desk;
      exit.classList.toggle("hot", hold.target !== hold.origin);
      map.classList.toggle("pet-target", inside);
    }
    function finish(e) {
      if (!hold || e.pointerId !== hold.id) return;
      if (e.type === "pointerup" && active === node) track(e);
      const drag = hold;
      releaseHold();
      if (active !== node) return;
      const cancel = e.type !== "pointerup";
      const parent = cancel ? drag.origin : drag.target;
      const crossed = parent !== drag.origin;
      const shortcut = crossed && drag.shortcut;
      const hide =
        crossed &&
        parent === desk &&
        (drag.dock ||
          document.fullscreenElement === win ||
          win.classList.contains("maximized") ||
          win.classList.contains("immersive") ||
          innerWidth <= 520);
      // A system cancellation has no reliable client coordinates. Keep the
      // last visible desktop position without throwing or crossing scenes.
      const lastBox = cancel ? node.getBoundingClientRect() : null;
      if (shortcut) open();
      parent.append(node);
      node.style.left = node.style.top = "";
      overlay.remove();
      document.body.classList.remove("carrying-pet");
      map.classList.remove("pet-target");
      active = null;
      if (hide) minimize();
      if (cancel && parent === desk) {
        const base = desk.getBoundingClientRect();
        place(desk, lastBox.left - base.left, lastBox.top - base.top);
      } else if (cancel) restore();
      else {
        const base = parent.getBoundingClientRect(),
          box = node.getBoundingClientRect();
        const x =
          shortcut
            ? base.width * 0.52
            : e.clientX - base.left - (drag.dx * box.width) / drag.w;
        const y =
          shortcut
            ? base.height * 0.56
            : e.clientY - base.top - (drag.dy * box.height) / drag.h;
        // The top return target has no desk coordinates. Restore the pet's
        // own spot instead of stacking all returning companions in the middle.
        if (hide) restore();
        else place(parent, x, y);
        if (parent === map && !shortcut) life.drop(e);
        if (crossed) {
          if (!quiet()) {
            const now = node.getBoundingClientRect();
            node.animate(
              [
                {
                  filter: "brightness(1.55)",
                  scale:
                    getComputedStyle(node).scale === "none"
                      ? drag.w / now.width
                      : drag.w / node.offsetWidth,
                },
                {
                  filter: "brightness(1)",
                  scale: getComputedStyle(node).scale,
                },
              ],
              { duration: 210, easing: "ease-out" },
            );
            for (let i = 0; i < 6; i++) {
              const light = document.createElement("i");
              light.className = "pet-spark";
              node.append(light);
              const angle = (Math.PI * i) / 3;
              const x = Math.cos(angle) * node.offsetWidth * 0.65,
                y = Math.sin(angle) * node.offsetHeight * 0.5;
              const flight = light.animate(
                [
                  { translate: "0 0", opacity: 0 },
                  { opacity: 1, offset: 0.25 },
                  { translate: x + "px " + y + "px", opacity: 0 },
                ],
                { duration: 390 + i * 23, easing: "ease-out" },
              );
              flight.onfinish = flight.oncancel = () => light.remove();
            }
          }
          change(index, parent === map ? 4 : 3);
        } else if (parent === desk)
          glide(...releaseVelocity(drag, e.timeStamp));
      }
    }
    pet.addEventListener(
      "click",
      (e) => {
        if (blocked && e.detail) {
          e.stopImmediatePropagation();
          blocked = false;
        }
      },
      true,
    );
    return { restore, interrupt: life.interrupt };
  }
  return { bind, holding: (node) => node === active || node === pressed };
}

// Movement is local to each scene. Never write passive movement to the save.
import { fitGarden } from "./greenhouse.js";

function beds(map) {
  const pots = [...map.querySelectorAll(".g-pot")];
  return pots.map((p) => {
    const box = p.getBoundingClientRect();
    return {
      id: p.dataset.slot,
      planted: !!p.dataset.id,
      x: p.offsetLeft,
      y: p.offsetTop,
      size: box.width,
    };
  });
}
export function nearby(beds, x, y) {
  let best,
    distance = Infinity;
  for (const bed of beds) {
    const d = (Math.abs(x - bed.x) + 1.85 * Math.abs(y - bed.y)) / bed.size;
    if (d <= 0.58 && d < distance) {
      best = bed;
      distance = d;
    }
  }
  return best;
}

export function routine({ node, desk, map, place, quiet, paused }) {
  let timer, frame;
  const pet = node.querySelector("button");
  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  function later(lo = 9, hi = 21) {
    clearTimeout(timer);
    timer = setTimeout(decide, random(lo, hi) * 1000);
  }
  function interrupt() {
    cancelAnimationFrame(frame);
    node.classList.remove("walking", "sleep");
    delete node.dataset.bed;
    delete node.dataset.play;
    later();
  }
  function walk(x, y, bed, manual = false) {
    const parent = node.parentElement;
    const base = parent.getBoundingClientRect(),
      box = node.getBoundingClientRect();
    const fromX = box.left - base.left,
      fromY = box.top - base.top;
    const dx = x - fromX,
      dy = y - fromY;
    const distance = Math.hypot(dx, dy);
    const duration = manual
      ? Math.min(580, 140 + distance * 5)
      : Math.max(400, distance * 10);
    const start = performance.now();
    if (bed) node.dataset.bed = bed.id;
    node.classList.add("walking");
    function step(now) {
      if (
        parent !== node.parentElement ||
        document.body.classList.contains("sleeping") ||
        paused() ||
        !node.getClientRects().length
      ) {
        interrupt();
        return;
      }
      if (!manual && quiet()) {
        interrupt();
        return;
      }
      const t = quiet()
        ? 1
        : Math.min(1, Math.max(0, (now - start) / duration));
      const u = t * t * (3 - 2 * t);
      place(parent, fromX + dx * u, fromY + dy * u);
      if (t < 1) frame = requestAnimationFrame(step);
      else {
        node.classList.remove("walking");
        if (bed) align();
        later(bed ? 7 : 5, bed ? 15 : 12);
      }
    }
    clearTimeout(timer);
    frame = requestAnimationFrame(step);
  }
  // A pet reserves only the companion spot. Plants keep their own slot.
  function perch(bed) {
    const box = node.getBoundingClientRect();
    const side = bed.x < map.clientWidth / 2 ? 1 : -1;
    const offset = bed.planted
      ? side * Math.max(box.width / 2 + 3, bed.size * 0.27)
      : 0;
    return {
      x: bed.x - box.width / 2 + offset,
      y: bed.y - box.height * 0.91 + bed.size * (bed.planted ? -0.035 : 0.06),
      play: bed.planted ? (side === 1 ? "left" : "right") : "",
    };
  }
  function align() {
    if (
      !node.hasAttribute("data-bed") ||
      node.classList.contains("walking") ||
      node.parentElement !== map ||
      !map.clientWidth
    )
      return;
    const bed = beds(map).find((b) => b.id === node.dataset.bed);
    if (!bed) return interrupt();
    const spot = perch(bed);
    if (spot.play) node.dataset.play = spot.play;
    else delete node.dataset.play;
    place(map, spot.x, spot.y);
  }
  map.addEventListener("beds-laid-out", align);
  function visit(bed, manual = false) {
    if (!bed || map.querySelector('[data-bed="' + bed.id + '"]')) return false;
    const spot = perch(bed);
    walk(spot.x, spot.y, bed, manual);
    return true;
  }
  function drop(event) {
    interrupt();
    if (node.parentElement !== map || !map.clientWidth) return;
    const bounds = map.getBoundingClientRect();
    const list = beds(map);
    const box = node.getBoundingClientRect();
    const target =
      nearby(list, event.clientX - bounds.left, event.clientY - bounds.top) ||
      nearby(
        list,
        box.left + box.width / 2 - bounds.left,
        box.bottom - box.height * 0.09 - bounds.top,
      );
    if (target) visit(target, true);
  }
  function decide() {
    const parent = node.parentElement;
    if (
      document.hidden ||
      document.body.classList.contains("sleeping") ||
      paused() ||
      quiet() ||
      !node.getClientRects().length ||
      (parent !== map && parent !== desk)
    ) {
      later(3, 6);
      return;
    }
    if (node.classList.contains("sleep")) {
      node.classList.remove("sleep");
      later(3, 7);
      return;
    }
    const visited = node.hasAttribute("data-bed");
    delete node.dataset.bed;
    delete node.dataset.play;
    const choice = Math.random();
    if (!visited && choice < 0.32) {
      node.classList.add("sleep");
      later(9, 24);
      return;
    }
    const garden = parent === map;
    const stands = garden ? beds(map) : [];
    if (garden && !visited && choice < 0.67 && stands.length) {
      const free = stands.filter(
        (b) => !map.querySelector('[data-bed="' + b.id + '"]'),
      );
      const flowers = free.filter((b) => b.planted);
      const choices = flowers.length && Math.random() < 0.5 ? flowers : free;
      if (visit(choices[Math.floor(Math.random() * choices.length)])) return;
    }
    const base = parent.getBoundingClientRect(),
      box = node.getBoundingClientRect();
    const left = box.left - base.left,
      top = box.top - base.top;
    const geometry = stands.length ? fitGarden(map, stands.length) : null;
    const obstacles = Array.from(
      (garden ? map.parentElement : parent).querySelectorAll(
        garden
          ? ".pet-corner, #g-nav, footer, .g-head"
          : ":scope > .pet-corner, .desktop-icon, .wallpaper-caption",
      ),
    )
      .filter((n) => n !== node && n.getClientRects().length)
      .map((n) => n.getBoundingClientRect());
    for (let tries = 0; tries < 22; tries++) {
      const angle = random(0, Math.PI * 2),
        length = random(55, garden ? 155 : 230);
      const x =
          tries < 15
            ? left + Math.cos(angle) * length
            : random(2, base.width - box.width - 2),
        y =
          tries < 15
            ? top + Math.sin(angle) * length
            : random(2, base.height - box.height - 2);
      if (
        x < 2 ||
        y < 2 ||
        x + box.width > base.width - 2 ||
        y + box.height > base.height - 2
      )
        continue;
      const cx = x + box.width / 2,
        feet = y + box.height * 0.91;
      if (geometry) {
        const wall =
          geometry.roof +
          Math.min(1, geometry.roof / 76) *
            Math.abs((cx * 320) / base.width - 160) *
            0.46;
        if (
          feet < (wall * base.height) / geometry.H + 5 ||
          nearby(stands, cx, feet)
        )
          continue;
      }
      if (
        stands.some(
          (b) =>
            b.planted &&
            Math.abs(cx - b.x) < box.width * 0.38 + b.size * 0.2 &&
            Math.abs(feet - b.y) < b.size * 0.28,
        )
      )
        continue;
      if (
        obstacles.some(
          (r) =>
            x + base.left < r.right &&
            x + base.left + box.width > r.left &&
            y + base.top < r.bottom &&
            y + base.top + box.height > r.top,
        )
      )
        continue;
      walk(x, y);
      return;
    }
    later(3, 6);
  }
  pet.addEventListener("pointerdown", interrupt);
  pet.addEventListener("pointerenter", (e) => {
    if (
      e.pointerType === "mouse" &&
      node.classList.contains("walking") &&
      !node.hasAttribute("data-bed")
    )
      interrupt();
  });
  later(6, 17);
  return { interrupt, drop };
}

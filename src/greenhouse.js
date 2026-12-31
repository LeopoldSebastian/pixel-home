import { badge } from "./badges.js";
import { stage, config as C } from "./rules.js";
const ink = "#443837";
function pen(c) {
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function line(x, y, X, Y, col, w = 1) {
    const n = Math.max(Math.abs(x - X), Math.abs(y - Y), 1);
    for (let i = 0; i <= n; i++)
      rect(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, w, w, col);
  }
  function tile(x, y, w, h, col) {
    for (let i = -h; i <= h; i++) {
      let d = Math.round(w * (1 - Math.abs(i) / h));
      rect(x - d, y + i, d * 2 + 1, 1, col);
    }
  }
  return [rect, line, tile];
}
export function plantArt(canvas, p, priority = false) {
  const c = canvas.getContext("2d"),
    [r, l] = pen(c);
  c.clearRect(0, 0, 48, 52);
  r(12, 48, 24, 2, "#49363166");
  if (priority) {
    // Backlight the silhouette first. The normal opaque pot occludes the centre.
    c.save();
    c.shadowColor = "#ffcd36";
    c.shadowBlur = 9;
    c.fillStyle = "#ffda56";
    c.beginPath();
    c.rect(14, 35, 20, 7);
    c.rect(16, 39, 16, 10);
    c.fill();
    c.shadowColor = "#ffe86d";
    c.shadowBlur = 4;
    c.fill();
    c.restore();
  }
  r(16, 39, 16, 10, ink);
  r(14, 35, 20, 7, ink);
  r(15, 36, 18, 4, "#efab67");
  r(17, 41, 14, 7, "#af5741");
  r(18, 41, 9, 6, "#df7851");
  r(19, 42, 2, 4, "#f48e5b");
  r(16, 35, 16, 2, "#754236");
  r(17, 38, 10, 1, "#ffe697");
  const a = stage(p),
    k = p.kind,
    color = C.plants[k][2];
  if (!a) {
    r(22, 33, 4, 3, "#ffc960");
    return;
  }
  const top = 35 - [0, 5, 10, 17, 20, 23][a];
  l(23, 35, 23, top, "#346049", 2);
  for (let i = 0; i < Math.min(4, a); i++) {
    const y = 33 - 5 * i;
    for (let d of [-1, 1]) {
      if (p.trim && d < 0 && i % 2 === 0) continue;
      const w = (k === 6 ? 10 : k === 4 ? 8 : 4 + (k % 3)) + Math.min(a, 3) - i;
      for (let j = 0; j < w; j++) {
        const h = Math.min(j + 1, 4, w - j);
        r(23 + d * (j + 1), y - h - Math.floor(j * 0.55), 2, h + 1, "#336344");
        r(
          23 + d * (j + 1),
          y - h - Math.floor(j * 0.55),
          2,
          h - 1,
          d > 0 ? "#8dc44e" : "#b0db62",
        );
      }
    }
  }
  if (a < 4) return;
  if (a === 5 && k === 1) {
    for (const x of [16, 22, 28]) {
      r(x, 7, 5, 10, "#bb504b");
      r(x, 5, 4, 10, color);
      r(x, 6, 2, 6, "#ffb37f");
    }
    r(18, 14, 13, 5, "#e95853");
    r(21, 18, 7, 2, "#b34a47");
    return;
  }
  if (a === 5 && [3, 5].includes(k)) {
    for (const d of [-1, 1]) {
      l(24, top + 5, 24 + d * 7, top - 5, "#355d45", 2);
      l(24 + d * 7, top - 5, 24 + d * 13, top - 3, "#355d45", 2);
      for (let j = 0; j < (k === 5 ? 6 : 3); j++) {
        const x = 24 + d * (11 + (j % 2) * 3),
          y = top + j * (k === 5 ? 3 : 5) - 2;
        r(x - 3, y, 7, 5, k === 5 ? "#775498" : "#7ca593");
        r(x - 2, y - 1, 5, 4, color);
        r(x - 1, y, 2, 2, "#fffbd4");
      }
    }
    return;
  }
  const flower = (x, y, m) => {
    l(23, top + 6, x, y, "#48703d");
    for (let i = 0; i < 8; i++) {
      const X = x + Math.cos((i * Math.PI) / 4) * m,
        Y = y + Math.sin((i * Math.PI) / 4) * m;
      if (k === 1 && Y > y + 1) continue;
      r(X - 2, Y - 2, 5, 5, "#9d6051");
      r(
        X - 2,
        Y - 2,
        4,
        4,
        k === 7 ? ["#ff94b7", "#9deff1", "#fff785"][i % 3] : color,
      );
      r(X - 1, Y - 2, 2, 1, "#fffbd4");
    }
    r(x - 2, y - 2, 5, 5, k === 2 ? "#764328" : "#e48a37");
    r(x - 1, y - 2, 3, 3, "#ffdc59");
  };
  flower(24, top, a === 4 ? 1 : k === 2 ? 7 : 5);
  if (a === 5 && k !== 2)
    for (let d of [-1, 1]) {
      flower(24 + 10 * d, top + 6, 2);
      if ([3, 4, 5].includes(k)) flower(24 + 12 * d, top + 12, 1);
    }
}

const railSlope = 0.46;
// Geometry in canvas pixels. Reserve the floating controls before fitting the beds.
export function fitGarden(map, count) {
  const w = map.clientWidth,
    h = map.clientHeight;
  if (!w || !h) return null;
  const scale = 320 / w,
    H = Math.round(h * scale);

  const rail = document.getElementById("g-nav").offsetWidth;
  const bottom = document.querySelector("#garden footer").offsetHeight;
  const top = document.querySelector("#garden .g-head").offsetHeight;
  const wide = w / h > 1.85;
  const availableW = (w - rail - 24) * scale;
  const availableH = (h - top - bottom - (w <= 620 ? 44 : 32)) * scale;
  let best;
  for (let cols = 2; cols <= Math.min(12, Math.max(3, count / 2)); cols++) {
    const rows = Math.ceil(count / cols);
    const size = Math.min(
      availableW / (cols + 0.5),
      availableH / (rows * 0.77 + 1.07),
      count === 6
        ? Math.min(availableW / (h > w * 1.35 ? 2.86 : 4.3), availableH / 2.95)
        : 70,
    );
    const score =
      size * (1 - Math.abs(cols / rows - (wide ? 2.5 : 1.5)) * 0.016);
    if (!best || score > best.score) best = { size, score, cols, rows };
  }
  const { size, cols, rows } = best;
  const cx = availableW / 2 + 14 * scale,
    cy =
      (top + 12) * scale + availableH * (count === 6 ? 0.57 : 0.5) + size * 0.1;
  const points = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols),
      col = i % cols;
    const x = cx + (col - (cols - 1) / 2 + (row % 2 ? -0.22 : 0.22)) * size;
    const y =
      cy +
      (row - (rows - 1) / 2) * size * 0.77 +
      (col / (cols - 1) - 0.5) * size * 0.46;
    return [x, y];
  });
  // The rail descends towards both walls. Its slope is shallower than
  // the diamond edges, so the rear tip determines clearance on each stand.
  let roof = Math.min(points[0][1] - size * 0.38, H * 0.39, 130);
  for (const [x, y] of points) {
    const limit =
      Math.round(y) - Math.round((Math.round(size / 2) * 13) / 23) - 4;
    const railBottom = 79 + Math.abs(Math.round(x) - 160) * railSlope;
    // Tall rooms translate the scenery. Short ones scale it vertically.
    const ceiling =
      limit >= railBottom
        ? 76 + Math.floor(limit - railBottom)
        : (76 * limit) / railBottom;
    roof = Math.min(roof, ceiling);
  }
  return { H, points, size, roof: Math.max(1, roof) };
}
// Each pin is attached to the sloping transom, below the hanging lamps.
export function hangBadges(wall, { H, roof }, badges) {
  const earned = badges
    .map((date, i) => ({ date, i }))
    .filter((b) => b.date)
    .sort((a, b) => a.date - b.date);
  const signature = earned.map((b) => b.i).join(",");
  if (wall.dataset.earned !== signature) {
    wall.dataset.earned = signature;
    wall.innerHTML = earned
      .map(
        ({ i }) =>
          `<button data-do="panel" data-v="成就" data-group="已解锁" aria-label="查看成就 · ${C.badges[i]}" title="${C.badges[i]}"><img src="${badge(i)}" alt="" draggable="false"></button>`,
      )
      .join("");
  }
  const scale = Math.min(1, roof / 76),
    offset = Math.max(0, Math.round(roof - 76));
  const width = wall.parentElement.clientWidth;
  const size = Math.min(48, Math.max(19, (width / 320) * 23 * scale));
  Array.from(wall.children).forEach((pin, i) => {
    const distance = 19.5 + 39 * Math.floor(i / 2);
    const y = (36 + distance * railSlope + offset) * scale;
    pin.style.left = (160 + (i % 2 ? 1 : -1) * distance) / 3.2 + "%";
    pin.style.top = (y / H) * 100 + "%";
    pin.style.width = size + "px";
  });
}

export function room(canvas, s, weather) {
  const geometry = fitGarden(canvas.parentNode, C.slots[s.level]);
  if (!geometry) return;
  const { H, points, size, roof } = geometry;
  const h = new Date().getHours(),
    night = h < 5 || h >= 19,
    dawn = h < 8,
    dusk = h >= 17;
  const key = [
    H,
    size,
    roof,
    s.level,
    canvas.dataset.drop,
    s.pots.map((p) => p.pos).join("-"),
    s.decor,
    weather,
    night,
    dawn,
    dusk,
    s.pets.some((p) => p.love >= 50),
  ].join();
  if (canvas.dataset.key === key) return;
  canvas.dataset.key = key;
  canvas.width = 320;
  canvas.height = H;
  const c = canvas.getContext("2d"),
    [r, l, tile] = pen(c);
  const skyOffset = Math.max(0, Math.round(roof - 76)),
    sy = Math.min(1, roof / 76);
  c.save();
  c.scale(1, sy);
  c.translate(0, skyOffset);
  r(
    0,
    -skyOffset,
    320,
    H + skyOffset,
    night ? "#253553" : dawn ? "#91bdcd" : dusk ? "#ae7f9a" : "#82cede",
  );
  if (night)
    for (let i = 0; i < skyOffset * 0.65; i++)
      r((i * i * 13 + 31 * i) % 320, -((i * 29) % skyOffset), 1, 1, "#ffe8ae");
  const sky = night
    ? ["#253553", "#52608c", "#baa8a2"]
    : dawn
      ? ["#91bdcd", "#ffd5ae", "#fff0bf"]
      : dusk
        ? ["#ae7f9a", "#f69c74", "#ffe097"]
        : ["#82cede", "#a3dfeb", "#fdebb7"];
  sky.forEach((v, i) => r(0, i * 28, 320, H, v));
  if (night) {
    r(244, 11, 14, 14, "#ffedb3");
    r(241, 9, 13, 13, sky[0]);
    for (let i = 0; i < 52; i++)
      r((i * 79) % 320, (i * 17) % 63, 1, 1, "#fff9d2");
  } else
    for (let x of [28, 205, 269]) {
      r(x, 23, 38, 5, "#fff9d9");
      r(x + 7, 18, 24, 7, "#fff9d9");
      r(x + 12, 14, 9, 6, "#fff9d9");
    }
  for (let i = 0; i < 80; i++) {
    let y = 62 + Math.floor(7 * Math.sin(i * 0.3) + 4 * Math.sin(i * 1.2));
    r(i * 4, y, 4, 70, night ? "#36486a" : "#84bca4");
    r(i * 4, y + 12, 4, 70, night ? "#253f4c" : "#599a7a");
  }
  if (weather)
    for (let i = 0; i < 123; i++) {
      let x = (i * 47) % 320,
        y = (i * 23) % 92;
      l(
        x,
        y,
        x + (weather === 1 ? 2 : 1),
        y + (weather === 1 ? 5 : 1),
        "#ffffffaa",
      );
    }
  const wood = "#765044",
    light = "#f4c083";
  // Back the staggered tile edges with grout along the sill.
  for (let x = 0; x < 320; x++)
    r(x, 76 + Math.floor(Math.abs(x - 160) * railSlope), 1, 18, "#a66d59");
  for (let y = 79; y < H / sy + 20; y += 8)
    for (let x = y % 16 === 7 ? 0 : 16; x <= 336; x += 32) {
      if (y < 76 + Math.abs(x - 160) * 0.45) continue;
      tile(x, y, 16, 8, "#a66d59");
      tile(x, y, 15, 7, ["#d79270", "#e8ac7d", "#e3a178"][Math.abs(x + y) % 3]);
      l(x - 11, y, x - 2, y - 5, "#f6c592");
    }
  for (let d of [-1, 1]) {
    for (let j = 0; j < 160; j++) {
      let x = 160 + d * j,
        y = 76 + Math.floor(j * railSlope);
      r(x, 0, 1, y, "#dbf8ec21");
      r(x, y - 6, 1, 9, wood);
      r(x, y - 5, 1, 4, "#bd8154");
      r(x, y - 7, 1, 2, light);
    }
    for (let j = 0; j <= 156; j += 39) {
      const x = 160 + j * d,
        y = 75 + j * railSlope;
      r(x - 2, Math.round(y) - 79, 5, 80, "#355953");
      r(x - 1, Math.round(y) - 79, 2, 77, "#8fc7ac");
      l(x + 5, y - 55, x + 20, y - 75, "#ffffff55", 2);
    }
    for (let y of [-5, 34]) {
      l(160, y, 160 + 160 * d, y + 74, "#345953", 4);
      l(160, y, 160 + 160 * d, y + 74, "#a8d2b5", 2);
    }
    // Dark backing and a narrow brass rail, with fasteners at the mullions.
    for (let j = 0; j < 160; j++) {
      const x = 160 + j * d,
        y = 35 + Math.round(j * railSlope);
      r(x, y + 3, 1, 3, "#213f414d");
      r(x, y, 1, 3, "#62463a");
      r(x, y, 1, 1, "#ffd997");
      r(x, y + 1, 1, 1, "#c48850");
      if (j % 39 === 0) {
        r(x - 2, y - 1, 5, 5, "#4d4237");
        r(x - 1, y, 3, 3, "#bb8047");
        r(x - 1, y, 2, 1, "#ffeda8");
      }
    }
    // Ivy grows along the upper frame, with staggered, two-tone leaves.
    for (let j = 3; j < 160; j++) {
      const x = 160 + d * j,
        y = Math.round(j * railSlope) - 3;
      if (j > 64) r(x, y, 1, 3, "#32593d");
      if (j % 6 !== 0 || j < 66) continue;
      const length = 3 + Math.floor(6 * (1 + Math.sin(j * 1.73 + d)));
      r(x, y, 1, length, "#34593c");
      for (let k = 0; k < length; k += 4) {
        const side = (k / 4 + j / 6) % 2 ? 1 : -1;
        const leaf = x + (side < 0 ? -4 : 0);
        r(leaf, y + k, 5, 3, "#315c3d");
        r(leaf + 1, y + k + 2, 3, 2, "#315c3d");
        r(leaf + 1, y + k, 3, 2, k % 8 ? "#5e9b49" : "#8bbf59");
        r(leaf + 1, y + k, 2, 1, "#bdd578");
      }
      if (j % 30 === 0) {
        r(x - 2, y + length, 5, 3, "#ffdfb5");
        r(x - 1, y + length - 1, 3, 5, "#fff2cd");
        r(x, y + length + 1, 1, 1, "#df894b");
      }
    }
    for (let j of [53, 133]) {
      const x = 160 + d * j,
        y = Math.round(j * railSlope) + 18;
      l(x, y - 28, x, y, ink);
      if (night)
        for (let m = 23; m > 5; m -= 3) tile(x, y + 5, m, m, "#ffba3814");
      r(x - 4, y, 9, 11, ink);
      r(x - 3, y + 2, 7, 7, "#ffc15c");
      r(x - 2, y + 3, 4, 5, "#fff9af");
      r(x - 6, y, 13, 2, ink);
      r(x - 3, y - 2, 7, 2, "#6a4838");
      r(x - 1, y - 3, 3, 2, "#e5a858");
      r(x - 3, y + 2, 7, 1, "#ffe89e");
      r(x - 1, y + 11, 3, 2, "#985934");
      r(x, y + 11, 1, 1, "#ffdb86");
    }
  }
  c.restore();

  // Render the three variants once at native resolution. Scaling the whole
  // sprite avoids seams between adjacent scanlines at fractional zoom.
  c.imageSmoothingEnabled = false;
  const occupied = new Set(s.pots.map((p) => p.pos));
  const radius = Math.round(size / 2);
  points.forEach(([px, py], i) => {
    const state = occupied.has(i)
      ? "planted"
      : String(i) === canvas.dataset.drop
        ? "target"
        : "empty";
    c.drawImage(
      stand(state),
      Math.round(px) - radius,
      Math.round(py) - Math.round((radius * 13) / 23),
      2 * radius + 1,
      Math.round(((2 * radius + 1) * 37) / 47),
    );
  });
  if (night) r(0, roof, 320, H - roof, "#44255226");
  c.save();
  c.scale(1, sy);
  c.translate(0, skyOffset);
  if (s.decor || s.pets.some((p) => p.love >= 50))
    for (let i = 0; i < 17; i++) {
      let y = Math.round(15 + 12 * Math.sin(i * 0.4));
      l(
        i * 20,
        y,
        (i + 1) * 20,
        Math.round(15 + 12 * Math.sin((i + 1) * 0.4)),
        ink,
      );
      r(i * 20, y, 4, 6, ["#ff8583", "#ffe663", "#b5fbca"][i % 3]);
    }
  c.restore();
}

// A chamfered maple top, two differently lit sides and a recessed inlay.
const stands = new Map();
function stand(state) {
  if (stands.has(state)) return stands.get(state);
  const sprite = document.createElement("canvas");
  sprite.width = 47;
  sprite.height = 37;
  const ctx = sprite.getContext("2d");
  ctx.translate(23, 13);
  const [r, line, tile] = pen(ctx);
  const active = state === "target";
  tile(0, 10, 23, 12, "#562c3250");
  tile(0, 9, 22, 12, "#502d2d");
  for (let x = -21; x <= 21; x++) {
    const y = 12 - Math.round(Math.abs(x) / 2);
    const left = x < 0;
    r(x, y, 1, 8, left ? "#ae6742" : "#834632");
    r(x, y + 2, 1, 2, left ? "#85452f" : "#653636");
    r(x, y + 4, 1, 1, left ? "#df9252" : "#b76b41");
    r(x, y + 7, 1, 1, left ? "#834431" : "#653537");
    if (Math.abs(x) % 14 === 7) r(x, y + 4, 1, 3, "#633332");
  }
  tile(0, 2, 22, 12, "#633833");
  tile(0, 1, 22, 12, "#b26b41");
  tile(0, 0, 22, 12, active ? "#fff5ab" : "#814632");
  tile(0, 0, 21, 11, active ? "#ffdc61" : "#f6b66b");
  tile(0, 0, 20, 10, active ? "#fff8ae" : "#ffdb92");
  tile(0, 0, 18, 9, active ? "#573629" : "#aa623c");
  tile(0, 1, 16, 8, active ? "#895131" : "#e39756");
  tile(0, 1, 14, 7, active ? "#995a37" : "#efaa65");
  const grain = active ? "#b87543" : "#ffd087";
  line(-12, 1, -7, -2, grain);
  line(6, 4, 11, 1, grain);
  line(-8, 4, -6, 5, grain);
  line(4, -4, 7, -3, grain);
  for (const x of [-19, 19]) {
    r(x - 1, 0, 2, 2, "#a65b39");
    r(x - 1, 0, 2, 1, "#fff0b0");
  }
  if (state !== "planted") {
    for (const [offset, color] of [
      [1, active ? "#543032" : "#ffce87"],
      [0, active ? "#fffbc5" : "#834832"],
    ]) {
      r(-5, offset, 10, 2, color);
      r(-1, offset - 4, 2, 10, color);
    }
  }
  stands.set(state, sprite);
  return sprite;
}

// Seven columns, eleven rows. The larger canvas leaves room for a stepped shadow.
const numerals = [
  ["0111110","1111111","1100011","1100011","1100011","1100011","1100011","1100011","1100011","1111111","0111110"],
  ["0001100","0011100","0111100","0101100","0001100","0001100","0001100","0001100","0001100","0111110","0111110"],
  ["0111110","1111111","1100011","0000011","0000111","0011110","0111000","1110000","1100000","1111111","1111111"],
  ["0111110","1111111","1100011","0000011","0000111","0011110","0000111","0000011","1100011","1111111","0111110"],
  ["0000110","0001110","0011110","0110110","1100110","1100110","1111111","1111111","0000110","0000110","0000110"],
  ["1111111","1111111","1100000","1100000","1111110","1111111","0000011","0000011","1100011","1111111","0111110"],
  ["0011110","0111110","1110000","1100000","1111110","1111111","1100011","1100011","1100011","1111111","0111110"],
  ["1111111","1111111","0000011","0000111","0000110","0001110","0001100","0011100","0011000","0011000","0011000"],
  ["0111110","1111111","1100011","1100011","1100011","0111110","1100011","1100011","1100011","1111111","0111110"],
  ["0111110","1111111","1100011","1100011","1100011","1111111","0111111","0000011","0000111","0111110","0111100"],
];
export function drawDigits(canvas, text) {
  canvas.width = (text.length === 5 ? 38 : 60) * 4;
  const ctx = canvas.getContext("2d");
  function layer(offset, color) {
    ctx.fillStyle = color;
    let x = 0;
    for (const char of text) {
      if (char === ":") {
        for (const y of [10, 26]) ctx.fillRect(x, y + offset, 8, 8);
        x += 16;
        continue;
      }
      numerals[char].forEach((row, y) => {
        for (let i = 0; i < row.length; i++)
          if (row[i] === "1") ctx.fillRect(x + 4 * i, 4 * y + offset, 4, 4);
      });
      x += 36;
    }
  }
  layer(4, "#19223f");
  layer(2, "#e0a975");
  layer(0, "#fff3d4");
}

export function drawTomato(canvas) {
  const ctx = canvas.getContext("2d");
  const colors = ["", "#762e3a", "#cd4740", "#ff7660", "#ffcf91", "#86c76d"];
  const rows = [
    "0000000055000000","0000550550000000","0000055555550000","0001115551111000",
    "0013355355332100","0133333333333210","0134433333333210","0134333333333210",
    "0133333333333210","0123333333332210","0122333333322210","0012222222222100",
    "0001122222211000","0000011111100000",
  ];
  rows.forEach((row, y) => [...row].forEach((value, x) => {
    if (value !== "0") {
      ctx.fillStyle = colors[value];
      ctx.fillRect(x, y + 1, 1, 1);
    }
  }));
}

const palettes = {
  day: {
    sky: ["#264f76", "#558eae", "#c7dec2", "#ffe3a4"],
    clouds: "#e1f1d8", sun: "#ffedac", hills: ["#799c99", "#467c80", "#22545e"],
    water: "#568b93", light: "#ffdca0", bank: "#163b48", pine: "#0c2d36",
  },
  dusk: {
    sky: ["#2a2c59", "#805282", "#e28d85", "#ffcc91"],
    clouds: "#ffb695", sun: "#ffe4a2", hills: ["#9e6884", "#624d74", "#3a3a5c"],
    water: "#8a607b", light: "#ffca92", bank: "#292942", pine: "#191d36",
  },
  night: {
    sky: ["#0b1635", "#233b67", "#586994", "#bf92a5"],
    clouds: "#6379a7", sun: "#ffedb9", hills: ["#555781", "#343e67", "#202e50"],
    water: "#384e74", light: "#becfe5", bank: "#15223f", pine: "#0b152c",
  },
};

// Render in square logical pixels at the actual aspect ratio, including portrait phones.
export function drawClockscape(canvas, width, height, scene) {
  const scale = Math.max(width, height) / 420;
  const w = canvas.width = Math.round(width / scale);
  const h = canvas.height = Math.round(height / scale);
  const ctx = canvas.getContext("2d");
  const p = palettes[scene];
  const horizon = Math.round(h * 0.77);
  const size = Math.min(w, h);
  let seed = 834;
  const random = () => {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  };
  const rect = (x, y, dx, dy, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(dx), Math.round(dy));
  };
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  [0, 0.58, 0.87, 1].forEach((stop, i) => sky.addColorStop(stop, p.sky[i]));
  rect(0, 0, w, h, sky);
  if (scene !== "day") {
    for (let i = 0; i < w * h / 620; i++) {
      const x = random() * w, y = random() * horizon * 0.8;
      ctx.globalAlpha = (scene === "night" ? 0.9 : 0.5) * random();
      rect(x, y, 1, 1, "#ffefd2");
      if (i % 11 === 0) {
        rect(x - 1, y, 3, 1, "#fff4da");
        rect(x, y - 1, 1, 3, "#fff4da");
      }
    }
    ctx.globalAlpha = 1;
  }
  const sx = Math.round(w * 0.16);
  const sy = Math.round(h * (scene === "dusk" ? 0.6 : 0.17));
  const radius = Math.max(5, Math.round(size * 0.05));
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius * 4);
  glow.addColorStop(0, p.sun + "66");
  glow.addColorStop(1, p.sun + "00");
  rect(0, 0, w, h, glow);
  for (let y = -radius; y <= radius; y++) {
    const reach = Math.round(Math.sqrt(radius ** 2 - y ** 2));
    let edge = reach;
    if (scene === "night" && y < radius * 0.68) {
      const cut = Math.sqrt(radius ** 2 - (y + radius * 0.32) ** 2);
      edge = Math.min(edge, Math.round(radius * 0.48 - cut));
    }
    if (edge >= -reach) rect(sx - reach, sy + y, edge + reach + 1, 1, p.sun);
  }
  for (let i = 0; i < 13; i++) {
    const x = random() * w, y = h * (0.5 + random() * 0.21);
    const length = size * (0.05 + random() * 0.22);
    ctx.globalAlpha = 0.1 + random() * 0.24;
    rect(x, y, length, 2, p.clouds);
    rect(x + length * 0.35, y - 2, length * 0.36, 2, p.clouds);
    rect(x - 8, y + 4, length * 0.7, 1, p.clouds);
  }
  ctx.globalAlpha = 1;
  const pine = (x, base, height, color) => {
    rect(x, base - height, 1, height, color);
    for (let i = 1; i <= height; i++) {
      const half = Math.floor(i * 0.21 + (i % 5) * 0.45);
      rect(x - half, base - height + i, half * 2 + 1, 1, color);
    }
  };
  for (const [layer, color] of p.hills.entries()) {
    for (let x = 0; x < w; x += 2) {
      const slope = Math.abs(2 * x / w - 1);
      const peaks = Math.sin(x / w * 13 + layer * 5) + Math.sin(x / w * 28 + layer);
      const y = horizon - size * ((3 - layer) * 0.031 + slope * 0.11 + peaks * 0.026);
      rect(x, y, 2, h - y, color);
      if (layer === 2) pine(x, Math.round(y), Math.floor(2 + random() * 6), color);
    }
  }
  rect(0, horizon, w, h - horizon, p.water);
  rect(0, horizon, w, 1, p.light);
  for (let i = 0; i < w; i++) {
    const y = horizon + random() * (h - horizon);
    ctx.globalAlpha = 0.06 + random() * 0.3;
    rect(random() * w, y, 1 + random() * 14, 1, i % 3 ? p.light : p.bank);
  }
  ctx.globalAlpha = 1;
  for (let x = 0; x < w; x++) {
    const distance = Math.abs((x / w - 0.54) * 2);
    const y = h * (0.94 - 0.19 * distance ** 2) + 2 * Math.sin(x * 0.11);
    rect(x, y, 1, h, p.bank);
    if (distance > 0.64 && x % 4 === 0)
      pine(x, Math.round(y), Math.round((random() + 0.22) * size * (distance - 0.62) * 0.48), p.bank);
    const front = h * (0.97 - 0.12 * distance ** 2) + Math.sin(x / 9);
    rect(x, front, 1, h, p.pine);
    if (distance > 0.82 && x % 8 === 0)
      pine(x, Math.round(front), Math.round((0.11 + random() * 0.23) * size), p.pine);
  }
  const cabinX = Math.round(w * 0.765), cabinY = Math.round(h * 0.9);
  rect(cabinX - 10, cabinY - 11, 21, 13, p.pine);
  rect(cabinX + 4, cabinY - 19, 3, 9, p.pine);
  for (let i = 0; i < 7; i++) {
    rect(cabinX - 13 + i * 2, cabinY - 11 - i * 2, 27 - i * 4, 2, p.pine);
    rect(cabinX - 13 + i * 2, cabinY - 11 - i * 2, 3, 1, p.light);
  }
  rect(cabinX - 6, cabinY - 8, 6, 5, "#ffc06c");
  rect(cabinX - 4, cabinY - 8, 1, 5, "#b96c46");
  rect(cabinX + 4, cabinY - 7, 4, 8, "#493d4a");
  rect(cabinX + 5, cabinY - 4, 1, 1, "#ffdb88");
}

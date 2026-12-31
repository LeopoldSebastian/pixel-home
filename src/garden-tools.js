// Original 24 × 24 sprites shared by the toolbar, pointer and action animation.
const ink = "#422f32",
  cream = "#fff2bf",
  mint = "#78d6bb",
  green = "#398c80",
  gold = "#fbb953",
  red = "#db6148";
function sprite(name) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 24;
  const c = canvas.getContext("2d");
  function r(x, y, w, h, col = ink) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function box(x, y, w, h, col) {
    r(x, y, w, h);
    r(x + 1, y + 1, w - 2, h - 2, col);
  }
  function line(x, y, X, Y, n, col = ink) {
    const m = Math.max(Math.abs(X - x), Math.abs(Y - y));
    for (let i = 0; i <= m; i++)
      r(
        Math.round(x + ((X - x) * i) / m),
        Math.round(y + ((Y - y) * i) / m),
        n,
        n,
        col,
      );
  }
  switch (name) {
    case "浇水":
      box(16, 7, 8, 10, mint);
      c.clearRect(18, 10, 3, 4);
      box(9, 3, 10, 9, green);
      c.clearRect(11, 5, 6, 5);
      line(3, 9, 10, 16, 4);
      line(4, 10, 10, 16, 2, mint);
      box(8, 9, 12, 12, green);
      r(9, 10, 9, 8, mint);
      r(10, 11, 2, 6, "#d7ffe7");
      r(8, 9, 12, 1);
      line(1, 11, 5, 7, 3);
      line(2, 11, 5, 8, 1, gold);
      r(8, 19, 12, 1, "#28636b");
      break;
    case "施肥":
      box(7, 3, 10, 5, gold);
      box(6, 8, 12, 13, "#d59958");
      box(4, 11, 16, 10, "#eeb775");
      r(7, 9, 10, 4, "#eeb775");
      r(6, 7, 12, 2, "#764931");
      r(6, 12, 11, 7, cream);
      r(11, 14, 2, 5, green);
      r(8, 13, 3, 3, green);
      r(13, 12, 3, 3, "#7fa33e");
      break;
    case "投喂":
      box(2,10,20,5,cream);
      box(4,14,16,5,"#d66845");
      r(5,14,14,2,"#ff9556");
      box(6,18,12,3,cream);
      for (const [x,y,col] of [[5,7,gold],[9,4,red],[14,6,gold],[10,8,"#a95a33"]]){
        box(x,y,6,5,col);
        r(x+1,y+1,2,1,cream);
      }
      r(3,11,18,2,cream);
      r(6,14,3,1,"#ffd083");
      break;
    case "金币":
      box(3, 6, 18, 12, "#cd792e");
      box(6, 3, 12, 18, "#cd792e");
      r(5, 6, 14, 11, gold);
      r(7, 4, 10, 15, gold);
      r(7, 5, 9, 2, cream);
      r(5, 7, 2, 5, cream);
      r(10, 8, 4, 9, "#ba652e");
      r(10, 8, 2, 7, "#ffe589");
      break;
    case "阳光":
      for (let i = 0; i < 8; i++) {
        c.save();
        c.translate(12, 12);
        c.rotate((i * Math.PI) / 4);
        r(-1, -11, 2, 3, "#db8633");
        c.restore();
      }
      box(5, 8, 14, 8, gold);
      box(8, 5, 8, 14, gold);
      r(7, 8, 10, 8, "#ffce4e");
      r(8, 7, 5, 2, cream);
      r(7, 9, 2, 3, cream);
      break;
    case "盲盒":
      box(3, 8, 18, 14, "#805991");
      r(4, 10, 14, 10, "#b784be");
      box(2, 6, 20, 5, "#efaa58");
      r(4, 7, 14, 1, cream);
      box(6, 2, 5, 5, red);
      box(13, 2, 5, 5, red);
      box(10, 4, 4, 6, gold);
      r(9, 12, 6, 2, cream);
      r(13, 14, 2, 2, cream);
      r(11, 15, 3, 2, cream);
      r(11, 18, 2, 1, cream);
      break;
    case "彩灯":
      line(1, 4, 12, 9, 2);
      line(12, 9, 22, 4, 2);
      for (const [x, y, col] of [
        [4, 7, red],
        [12, 11, gold],
        [20, 7, mint],
      ]) {
        r(x - 1, y, 2, 3);
        box(x - 3, y + 2, 7, 6, col);
        r(x - 1, y + 8, 3, 1);
        r(x - 1, y + 3, 2, 2, cream);
      }
      break;
    case "扩建":
      box(2, 11, 20, 11, "#c67741");
      box(3, 5, 18, 9, "#89d2cd");
      line(2, 8, 12, 1, 2);
      line(12, 1, 21, 8, 2);
      r(7, 4, 10, 3, mint);
      r(9, 3, 6, 2, mint);
      r(11, 6, 2, 14);
      box(8, 12, 8, 10, cream);
      box(12, 11, 12, 12, green);
      r(17, 13, 2, 8, cream);
      r(14, 16, 8, 2, cream);
      break;
    case "洒水器":
    case "施肥器": {
      const water = name === "洒水器";
      const fill = water ? "#62c4eb" : "#92bc66";
      box(3, 17, 18, 5, green);
      box(6, 8, 12, 11, fill);
      box(5, 6, 14, 4, cream);
      r(8, 11, 2, 5, cream);
      r(13, 13, 4, 2, water ? "#3387ba" : "#51844c");
      if (water) {
        box(10, 2, 4, 6, green);
        r(6, 2, 12, 2);
        for (const x of [1, 20]) {
          r(x, 8, 2, 4, fill);
          r(x === 1 ? 3 : 18, 4, 2, 2, fill);
        }
      } else {
        box(8, 2, 8, 5, gold);
        line(15, 12, 20, 8, 3);
        r(19, 7, 4, 3, gold);
        r(21, 13, 2, 2, "#b3713e");
      }
      break;
    }
    case "修剪":
      for (const d of [-1, 1]) {
        line(10, 10, 10 + d * 7, 2, 4);
        line(11, 10, 11 + d * 7, 3, 2, "#d5fcff");
        line(10, 10, 10 + d * 6, 17, 4);
        line(11, 11, 11 + d * 6, 18, 2, red);
        box(8 + d * 6, 15, 8, 7, red);
        r(10 + d * 6, 17, 4, 3, cream);
      }
      box(9, 9, 6, 5, gold);
      break;
    case "移动":
      for (let i = 0; i < 4; i++) {
        c.translate(12, 12);
        c.rotate(Math.PI / 2);
        c.translate(-12, -12);
        r(10, 3, 4, 10);
        for (let j = 0; j < 5; j++) r(11 - j, 1 + j, 2 + j * 2, 2);
        r(11, 4, 2, 9, mint);
        for (let j = 0; j < 3; j++) r(11 - j, 2 + j, 2 + j * 2, 1, mint);
      }
      break;
    case "商店":
      box(4, 8, 16, 13, gold);
      box(7, 12, 6, 9, "#995740");
      box(14, 12, 5, 6, mint);
      box(3, 4, 18, 5, red);
      box(2, 7, 20, 4, red);
      for (let i = 0; i < 3; i++) r(5 + i * 6, 5, 2, 5, cream);
      break;
    case "背包":
      box(8, 2, 8, 6, "#996442");
      box(2, 11, 20, 9, green);
      box(5, 5, 14, 17, "#bb6940");
      box(5, 6, 14, 7, "#ec9e50");
      box(7, 14, 10, 6, gold);
      box(10, 10, 4, 5, cream);
      break;
    case "图鉴":
      box(3, 5, 18, 16, "#ab6947");
      box(2, 3, 11, 16, cream);
      box(11, 3, 11, 16, "#ffdf98");
      r(5, 8, 3, 4, green);
      r(7, 10, 2, 4, green);
      for (let y of [7, 10, 13]) r(14, y, 5, 1, "#9d6843");
      break;
    case "成就":
      box(2, 5, 20, 8, gold);
      c.clearRect(4, 7, 16, 4);
      box(9, 12, 6, 8, gold);
      box(6, 3, 12, 11, gold);
      r(8, 13, 8, 3);
      r(9, 12, 6, 3, gold);
      r(8, 5, 2, 6, cream);
      box(6, 18, 12, 4, "#a35e38");
      break;
    case "伙伴":
      for (let [x, y] of [
        [2, 8],
        [7, 3],
        [13, 3],
        [18, 8],
      ])
        box(x, y, 5, 6, "#f69182");
      box(5, 13, 14, 8, "#ee8d7a");
      box(8, 10, 8, 7, "#ffb193");
      r(8, 15, 8, 3, "#ffb193");
      break;
    case "设置":
      for (let i = 0; i < 8; i++) {
        c.translate(12, 12);
        c.rotate(Math.PI / 4);
        c.translate(-12, -12);
        box(9, 1, 6, 9, "#a6bfcb");
      }
      box(4, 5, 16, 14, "#89a3b0");
      r(6, 4, 12, 14, "#bed2d4");
      box(8, 8, 8, 8, "#495666");
      r(10, 10, 4, 4, cream);
      break;
  }
  return canvas.toDataURL();
}
export const tools = ["浇水", "施肥", "修剪", "移动"];
export const sections = ["商店", "背包", "图鉴", "成就", "伙伴", "设置"];
const pictures = Object.fromEntries(
  [...tools, ...sections].map((x) => [x, sprite(x)]),
);
export function itemIcon(name) {
  pictures[name] ??= sprite(name);
  return '<img draggable="false" alt="" src="' + pictures[name] + '">';
}
export const icons = (names) =>
  names
    .map(
      (x) =>
        `<button data-do="${names === tools ? "tool" : "panel"}" data-v="${x}" aria-label="${x}" title="${x}"><img draggable="false" src="${pictures[x]}" alt=""><span>${x}</span></button>`,
    )
    .join("");
export function pointer(map) {
  const cursor = document.createElement("img");
  cursor.id = "g-cursor";
  cursor.hidden = true;
  map.append(cursor);
  let active = "";
  map.addEventListener("pointermove", (e) => {
    cursor.hidden =
      !active || e.pointerType === "touch" || !!e.target.closest(".pet-corner");
    if (cursor.hidden) return;
    const rect = map.getBoundingClientRect();
    cursor.style.transform =
      "translate(" +
      (e.clientX - rect.left - 6) +
      "px," +
      (e.clientY - rect.top - 22) +
      "px)";
  });
  map.addEventListener("pointerleave", () => (cursor.hidden = true));
  return (name) => {
    active = name;
    cursor.hidden = true;
    map.classList.toggle("equipped", !!name);
    if (name) cursor.src = pictures[name];
  };
}
export function animateCare(map, b, i) {
  const fx = document.createElement("div"),
    base = map.getBoundingClientRect(),
    rect = b.getBoundingClientRect();
  fx.className = "g-care action-" + i;
  fx.style.left = rect.left + rect.width / 2 - base.left + "px";
  fx.style.top = rect.top + rect.height * 0.65 - base.top + "px";
  fx.innerHTML =
    '<img src="' +
    pictures[tools[i]] +
    '" alt="">' +
    (i === 2 ? "" : "<i></i><i></i><i></i><i></i>");
  map.append(fx);
  setTimeout(() => fx.remove(), 950);
}

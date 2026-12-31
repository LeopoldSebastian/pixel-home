// 14px motifs sit inside a shared gilt frame, with matching ribbon colours.
const designs = [
  [
    "#1e7258",
    "#a5eac2",
    `
.........kkkk.
.......kkhhGk.
.kkk..khhhGGk.
.khhkkkhGGGk..
.kGhGGkGGkk...
..kkGGkGk.....
....kkgk......
......gk......
......gk......
...kkkggkkk...
..kOoooooook..
.kOOooooooook.
.kkkkkkkkkkkk.
`,
  ],
  [
    "#376998",
    "#a9ddf0",
    `
......kk......
.....kwwk.....
....kwwwwk....
....kwwwwk....
.kkk.kwwk.kkk.
kWWwk.kk.kwWWk
kwwwwkyykwwwwk
.kkkkyOOykkkk.
...kwkyykwk...
..kwwkkkkwwk..
..kWwwkkwwWk..
...kkk..kkk...
`,
  ],
  [
    "#88453a",
    "#ffd386",
    `
......kk......
.....kyyk.....
....kywwyk....
...kywhhwyk...
..kywhGGhwyk..
.kywhGggGhwyk.
kywwwwwwwwwwyk
.kykbbbbbbkyk.
..ykbbppbbky..
..ykpprrppky..
..ykppyyppky..
..ykgghhggky..
.kyyyyyyyyyyk.
`,
  ],
  [
    "#604395",
    "#e9bdff",
    `
.kkkkkkkkkkkk.
.kyyyyyyyyyyk.
..kkkkkkkkkk..
..kwbbbbbbwk..
..kwyyyyyywk..
...kOyyyyOk...
....kOOOOk....
.....kyyk.....
....kbyybk....
...kwbyybwk...
..kwbyyyybwk..
..kOyyyyyyOk..
.kyyyyyyyyyyk.
.kkkkkkkkkkkk.
`,
  ],
  [
    "#344171",
    "#829cdb",
    `
......www.....
....www....y..
...www....yyy.
..www......y..
..www.........
..wwww......w.
...wwww...ww..
....wwwwwww...
..y...www.....
.yyy.......y..
..y.......yyy.
...........y..
`,
  ],
  [
    "#155658",
    "#91d39a",
    `
......yy......
..y..yyyy..y..
..yyyyyyyyyy..
...OOOOOOOO...
....khhhhk....
...khhhGhhk...
..khhGGGGGhk..
.khhGGhhGGGhk.
..kGGhGGGGGk..
.khGGGGGGGGhk.
kGGGGGgkGGGGGk
.kkkkkookkkkk.
.....kook.....
....kOOook....
`,
  ],
];
const palette = {
  k: "#51303a",
  g: "#226044",
  G: "#48ac57",
  h: "#bbef66",
  y: "#ffda54",
  O: "#f19836",
  o: "#a9592e",
  w: "#fff8df",
  W: "#fffcff",
  p: "#ff9096",
  r: "#da4666",
  b: "#63c2c3",
};
const cache = [];
export function badge(index) {
  if (cache[index]) return cache[index];
  const [ribbon, fill, design] = designs[index];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 24;
  const c = canvas.getContext("2d");
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  for (const x of [4, 13]) {
    rect(x, 15, 7, 8, palette.k);
    rect(x + 1, 16, 5, 6, ribbon);
    rect(x + 1, 17, 1, 4, fill);
    c.clearRect(x + 3, 22, 1, 1);
    c.clearRect(x + 2, 23, 3, 1);
  }
  const pads = [7, 5, 4, 3, 2, 2, 1, 1, 1, 1, 1, 1, 1, 2, 2, 3, 4, 5, 7];
  for (let y = 0; y < pads.length; y++) {
    const pad = pads[y];
    rect(pad, y, 24 - pad * 2, 1, palette.k);
    if (y > 0 && y < 18) {
      const edge = Math.max(pads[y - 1], pads[y + 1], pad + 1);
      rect(edge, y, 24 - edge * 2, 1, y < 9 ? "#ffe59a" : "#e09337");
    }
    if (y >= 2 && y <= 16) {
      const edge = Math.max(pads[y - 2], pads[y + 2], pad + 2);
      rect(edge, y, 24 - edge * 2, 1, ribbon);
      if (y > 2 && y < 16) rect(edge + 1, y, 22 - edge * 2, 1, fill);
    }
  }
  design
    .trim()
    .split("\n")
    .forEach((row, y) => {
      [...row].forEach((pixel, x) => {
        if (pixel !== ".") rect(x + 5, y + 3, 1, 1, palette[pixel]);
      });
    });
  rect(6, 2, 3, 1, "#fffce2");
  rect(3, 5, 1, 2, "#fffce2");
  cache[index] = canvas.toDataURL();
  return cache[index];
}

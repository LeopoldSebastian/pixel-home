// Hand-pixelled layers on the desktop's native 40 × 48 grid.
// Symmetric patches start at the centre seam and read outwards.
const palette = {
  k: "#49303a",
  e: "#301f2d",
  i: "#86504a",
  w: "#fff9e9",
  c: "#f8e4cb",
  s: "#dcae9d",
  p: "#ff9b99",
  P: "#da686d",
  l: "#ffd0bc",
  h: "#ffdc89",
  f: "#ffaf47",
  a: "#eb833d",
  d: "#bd562d",
  y: "#ffcf46",
  o: "#ed8832",
  r: "#ee5155",
  R: "#a93348",
  t: "#44c2ae",
  T: "#197476",
  b: "#344364",
  B: "#222d4c",
  u: "#526f92",
  U: "#8cb4cb",
  v: "#d4e9ee",
  m: "#f3d6df",
  M: "#c296ae",
  L: "#b669aa",
  g: "#864e35",
  G: "#c88248",
  H: "#eaa85d",
  W: "#ffffff",
};
const corgi = `
kkkkk
hhhhhkkk
whhffffhkk
wwffffffffkk
wwfffffffffak
wwwfffffffffak
wwwffffhhfffak
wwwfffwwwhffak
wwwfffcchffaaak
wwwwffffffffaak
wwwwwfffffffaadk
wwwwwwfffffaadak
wwwwwwwwfaacccck
wwwwwwwwwwwwwwsk
wwwwwwwwwwwwwck
wwwwwwwwwwwwcsk
wwwwwwwwwwwcsk
ccwwwwwwwccsk
ssccccccssk
kkkkkkkkk`;
const ear = `
.........kkk
........khhhk
.......khfffak
......khffffak
.....khffPPfak
....khffPplfak
...khffPpllfak
..khffPplllfak
.kfffPplllpfak
kfffaPplllpaak
ffffaPplllpadk
fffffapllpaadk
ffffffaaappadk
fffffffaadddk
fffffffaaadk`;
const tabby = `
kkkkk
ahhhhkkk
dffffahhkk
dfffdaffffk
afffdaffffak
ffffafffffak
ffffffffffffk
ffffffffffaak
ffffffffffddk
fffffffffffak
wwffffffffaaak
wwwwfffffaaddk
wwwwwwfffaaadk
wwwwwwwwwwccsk
wwwwwwwwwwwck
wwwwwwwwwwck
ccwwwwwwcck
sscccccck
kkkkkkk`;
const catEar = `
.........kk
........khfk
.......khffk
......khfafk
.....khfPpfk
....khfPllak
...khfPpllak
..khfPplllak
.kfffapplpak
kfffffaapaak
ffffffffaak
ffffffffaak`;
const rabbit = `
kkkkk
wwwwwkkk
wwwwwwwwkk
wwwwwwwwwwk
wwwwwwwwwwwk
wwwwwwwwwwwwk
wwwwwwwwwwwwk
wwwwwwwwwwwwmk
wwwwwwwwwwwwmk
wwwwwwwwwwwwmk
wwwwwwwwwwwwmk
wwwwwwwwwwwwmk
wwwwwwwwwwwwmk
wwwwwwwwwwwmk
wwwwwwwwwwmmk
wwwwwwwwwmmk
mmwwwwwmmkk
MMmmmmmkk
kkkkkk`;
const lop = `
.......kkkkk
......kwwwwwkk
.....kwwwwwwwwk
......wwwwwwwwwk
.......wwwwwwwwmk
........wwwwwwwmk
.........kwwwwwwmk
.........kmwwlwwmk
..........kwwllwmk
..........kmwlplwmk
..........kmwlplwmk
..........kmwlplwmk
..........kmwlplwmk
..........kmwllwwmk
..........kmwwlwwmk
..........kmwwwwmk
..........kmmwwmmk
...........kMMMMk
............kkkk`;
const cheeks = `
kkkkk
hhhhhkkk
whhhhHHHkk
wwhhhHHHHHkk
wwhHHHHHHHHGk
wwwHHHHHHHHGk
wwwHHHHHHHHHGk
wwwHHHHHHHHHGk
wwwwHHHHHHHHGk
wwwwwHHHHHHHHGk
wwwwwwHHHHHhcckk
wwwwwwwhhccwwwwsk
wwwwwwwwwwwwwwwck
wwwwwwwwwwwwwwwck
wwwwwwwwwwwwwwwck
wwwwwwwwwwwwwwcsk
wwwwwwwwwwwwwcck
wwwwwwwwwwwwcck
wwwwwwwwcccssk
wwwwwwwccsskk
wwwwwwwwwckk
wwwwwwwwwcck
wwwwwwwwwcck
wwwwwwwwwcsk
wwwwwwwwcsk
ccwwwwwcck
ssccccssk
kkkkkkk`;
const chick = `
BBBB
uuuuBBB
buuuuuuBB
bbbuUUuuubB
bbbbbuuuubbB
bbbbbbbbbbbB
bbbbbbbbbbbbB
bbbbbbbbbbbbB
bbbwwwwbbbbbbB
bbwwwwwwwbbbbB
bwwwwwwwwwbbbB
wwwwwwwwwwwbbB
wwwwwwwwwwwbbB
wwwwwwwwwwwvbB
wwwwwwwwwwwvbB
wwwwwwwwwwwvbB
wwwwwwwwwwvbbB
wwwwwwwwwvvbB
vvvvvvvvvbbbB
bbbbbbbbbbbbB
bbbbbbbbbbbbB
wwwwwwwwbbbbB
wwwwwwwwwbbbbB
wwwwwwwwwwbbbB
wwwwwwwwwwvbbbB
wwwwwwwwwwwvbbB
wwwwwwwwwwwvbbB
wwwwwwwwwwwvbbB
wwwwwwwwwwwvbbB
wwwwwwwwwwvvbbB
wwwwwwwwwwvbbB
wwwwwwwwwvvbbB
vvwwwwwvvvbbB
bbvvvvvvbbbB
BBBBBBBBBB`;
const torso = `
kkkkkkkk
ffffffffkk
wwwwwwfffak
wwwwwwwffak
wwwwwwwffak
wwwwwwwffaak
wwwwwwwfffak
wwwwwwwaffak
wwwwwwwaaadk
cwwwwwwaadk
ccwwwwccsk
ssccccssk
kkkkkkkk`;
const foot = "...kkk/.kwwwck/kwwwwcck/kwcwccsk/.kkkkkk";
const paw = ".kkkk/kwwwck/kwppwck/kwPPwck/kmwwwmk/.kmmmk/..kkk";
const eye = ".ee./eWee/eeee/egge/.ee.";
const flipper = "...BB/..BubB/.BubbB/.BubbB/BubbBB/BbbBB/BbbB/BbB/BB";
const layers = new Map();
function rows(pattern) {
  if (!layers.has(pattern))
    layers.set(
      pattern,
      pattern
        .trim()
        .split(/[\/\n]/)
        .map((line) =>
          Array.from(line.matchAll(/(.)\1*/g))
            .filter((m) => m[1] !== ".")
            .map((m) => [m.index, m[0].length, m[1]]),
        ),
    );
  return layers.get(pattern);
}
export function drawCritter(ctx, kind, frame, greeting, sleep = false) {
  const excited = greeting && !sleep;
  const phase = sleep
    ? 0
    : Math.round(Math.sin(frame * (excited ? 0.8 : 0.26)) * 2);
  const shut = sleep || frame % 46 === 32;
  const lift = !sleep && (excited ? phase > 0 : frame % 32 >= 26) ? -1 : 0;
  const stamp = (x, y, pattern, side = 1, colors = palette) => {
    let row = y;
    for (const line of rows(pattern)) {
      for (const [dx, w, key] of line) {
        ctx.fillStyle = colors[key];
        ctx.fillRect(x + (side === 1 ? dx : -dx - w), row, w, 1);
      }
      row++;
    }
  };
  const pair = (offset, y, pattern, colors) => {
    for (const side of [-1, 1])
      stamp(20 + side * offset, y, pattern, side, colors);
  };
  const face = (offset, y) => {
    for (const side of [-1, 1]) {
      stamp(
        20 + (side < 0 ? -offset - 4 : offset),
        y,
        shut ? "..../..../.kk./k..k" : eye,
      );
    }
    pair(offset + 2, y + 5, "lpppl");
  };
  ctx.fillStyle = "#19213b35";
  ctx.fillRect(7, 43, 26, 2);
  ctx.fillRect(10, 45, 20, 1);
  if (kind === "penguin") {
    pair(3, 41, "..gggg/.gyyyyoog/gyyyyooog/gooooogg/.ggggg");
    pair(0, 8 + lift, chick);
    pair(
      0,
      27 + lift,
      ".........RRR/.....rrrrrrrR/rrrrryrrrrrrR/rrryyrrrrrrR/RrrrrrrrrRR/..RRRRRRR",
    );
    stamp(25, 30 + lift, "RrrrR/RrprR/RrprrR/RrrrrR/RyyyyR/RrrrrR/.RRRR/.R.RR");
    for (const side of [-1, 1]) {
      if (excited && side === 1)
        stamp(
          32,
          22 + phase,
          "....BB/...BuB/..BubB/.BubbB/BubbB/bbbbB/bbbB/bbB/BB",
        );
      else stamp(20 + side * 10, 30 + lift, flipper, side);
    }
    face(4, 19 + lift);
    pair(0, 23 + lift, "gg/yyog/oog/" + (excited ? "Pk/k" : "g"));
    return;
  }
  const dog = kind === "dog",
    cat = kind === "cat",
    bunny = kind === "bunny";
  if (kind === "hamster") {
    pair(6, 42, "..kkk/.kllpk/kplppk/.kkkk");
    pair(
      6,
      12 + lift,
      "...kkk/..khhhk/.khHppHk/khHpllpHk/kHPlllpGk/kHGpppGgk/.kGGGggk/..kkkkk",
    );
    pair(0, 16 + lift, cheeks);
    face(4, 23 + lift);
    pair(0, 27 + lift, "Pp/P/k/.kk");
    const nibble = excited ? frame % 2 : lift;
    stamp(
      15,
      32 + nibble,
      "....gg/...gGg/.gggggggg/gGHHHGHGGg/gggggggggg/.ghHHHHGg/.ghHHHGGg/.gHHHHGGg/..gHHGGg/...gGGg/....gg",
    );
    pair(3, 34 + nibble, ".kkk/kwwck/klwwck/kpllck/.kkkk");
    return;
  }
  if (cat) {
    const wag = Math.round(phase / 2);
    stamp(
      31 + wag,
      26,
      "..kkk/.kwwwk/kwwwck/kccssk/kffhak/kffak/kdddk/kffak/kffak/kdddk/kffak",
    );
    stamp(28, 36, "affffaak/ffffaak/aaaadk/ddddk/kkkk");
  } else if (dog) {
    stamp(
      31 + phase,
      31 - Math.floor(Math.abs(phase) / 2),
      "..kkk/.kwwwk/kwwwck/kccssk/kffhak/kffak/kaadk/kkk",
    );
    stamp(
      28,
      35,
      phase > 0
        ? "fffffaak/ffffaak/fffaadk/aaaadk/ddddk/kkkk"
        : "ffffak/fffadk/aaadk/dddk/kkk",
    );
  } else
    stamp(
      28,
      33,
      "..kkkkk/.kwwwwwk/kwwwwwwmk/kwwwwwwmk/kwwwwwmmk/.kmmmmmk/..kkkkk",
    );
  pair(
    0,
    31,
    torso,
    bunny ? { ...palette, f: palette.w, a: palette.m, d: palette.M } : palette,
  );
  pair(2, 40, foot);
  pair(
    0,
    32 + lift,
    dog
      ? "rrrrrrrR/rrrrrrRR/RrrrRRR/rRRR/R"
      : bunny
        ? "LLLLLLLk/mmmLLLk/LLLkk"
        : "tttttttT/ttttttTT/TTTTTT",
  );
  stamp(18, 34 + lift, ".gg./gyyg/ghog/.gg.");
  for (const side of [-1, 1]) {
    const beat = (frame + 8 + (side === 1 ? 3 : 0)) % (excited ? 9 : 41);
    const flex = sleep ? 1 : [0, 1, 3, 2, 0, -1, 0][beat] || 0;
    if (bunny) continue;
    // The base stays fixed as the ear tip flicks outwards.
    const art = rows(dog ? ear : catEar);
    const tilt = dog ? flex : Math.max(0, flex - 2);
    for (let j = 0; j < art.length; j++) {
      const dx = Math.round(tilt * (1 - j / art.length));
      for (const [x, w, key] of art[j]) {
        ctx.fillStyle = palette[key];
        ctx.fillRect(
          20 + (side === 1 ? x + dx : -x - dx - w),
          (dog ? 5 : 7) + lift + j + Math.abs(tilt),
          w,
          1,
        );
      }
    }
  }
  pair(0, 14 + lift, dog ? corgi : bunny ? rabbit : tabby);
  if (bunny) {
    pair(0, 13 + lift + (excited ? phase : 0), lop);
    stamp(25, 13 + lift, ".LL..LL/LmmLLmmL/LmmyyhLL/.LLyyLL/..L..L");
  }
  face(bunny ? 3 : 4, 21 + lift);
  if (dog) {
    pair(0, 25 + lift, "kk/iek/ee/e..k/.kk");
    if (!sleep) pair(0, 30 + lift, excited ? "ppk/pPk/Pk/k" : "pk/Pk/k");
  } else pair(0, 25 + lift, excited ? "Pp/P/k/.kk/pk/k" : "Pp/P/k/.kk");
  if (cat) pair(10, 26 + lift, "..iiii/......./..iii/.....i");
  if (excited) stamp(29, 28 + phase, paw);
}

// 原创像素画，由低分辨率 Canvas 绘制。
export function drawIcon(canvas, type = "folder", tint = "#dfbd72") {
  const c = canvas.getContext("2d");
  c.clearRect(0, 0, 32, 32);
  const r = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const dark = "#354653",
    light = "#fff0ce";
  if (type === "garden") {
    r(8,18,16,12,dark);r(5,16,22,6,dark);r(7,18,18,2,"#ffd798");
    r(10,22,12,6,"#cc7253");r(11,22,7,6,"#f59d65");r(15,7,2,10,dark);
    r(5,6,8,7,dark);r(8,9,7,6,dark);r(6,7,6,4,"#96cf72");r(10,10,4,3,"#659f64");
    r(18,3,9,8,dark);r(16,6,7,7,dark);r(18,7,5,4,"#68ad70");r(20,4,6,5,"#c9ed85");
  } else if (type === "profile") {
    r(4,4,24,24,dark);
    r(6,6,20,20,tint);
    r(12,9,8,8,light);
    r(9,20,14,6,light);
    r(11,18,10,2,light);
  } else if (type === "food") {
    r(5, 15, 22, 10, dark);
    r(7, 16, 18, 8, tint);
    r(10, 24, 12, 3, dark);
    r(4, 14, 24, 3, light);
    r(9, 10, 14, 4, light);
    r(11, 8, 10, 3, "#d8e5c1");
    r(11, 3, 1, 4, "#e0e1c7");
    r(17, 2, 1, 5, "#e0e1c7");
    r(23, 3, 1, 4, "#e0e1c7");
    r(10, 18, 12, 1, "#a88050");
  } else if (type === "clock") {
    r(8, 3, 16, 26, dark);
    r(3, 8, 26, 16, dark);
    r(5, 6, 22, 20, "#f0e6bd");
    r(8, 4, 16, 24, "#f0e6bd");
    r(15, 8, 2, 10, dark);
    r(15, 16, 8, 2, dark);
    r(15, 5, 2, 2, "#a7ab8b");
    r(15, 25, 2, 2, "#a7ab8b");
  } else if (type === "watch") {
    r(6, 23, 5, 4, dark);
    r(21, 23, 5, 4, dark);
    r(20, 4, 6, 3, dark);
    r(3, 6, 26, 19, dark);
    r(1, 8, 30, 15, dark);
    r(3, 8, 26, 15, "#c37856");
    r(3, 8, 26, 13, "#f0ad6f");
    r(5, 7, 22, 2, "#ffdfa1");
    r(5, 10, 22, 10, "#233647");
    for (const x of [7, 11, 18, 22]) {
      r(x, 12, 3, 6, "#b4efc7");
      r(x + 1, 13, 1, 4, "#233647");
    }
    r(15, 13, 1, 1, light);
    r(15, 16, 1, 1, light);
  } else if (type === "music") {
    r(5, 3, 22, 26, dark);
    r(7, 5, 18, 22, "#c0b5d6");
    r(14, 9, 2, 12, dark);
    r(16, 8, 7, 3, dark);
    r(21, 9, 2, 10, dark);
    r(10, 19, 6, 4, light);
    r(17, 17, 6, 4, light);
  } else if (type === "mail") {
    r(2, 7, 28, 20, dark);
    r(4, 9, 24, 16, tint);
    for (let i = 0; i < 6; i++) {
      r(4 + i * 2, 9 + i * 2, 2, 2, light);
      r(26 - i * 2, 9 + i * 2, 2, 2, light);
    }
    r(4, 23, 7, 2, "#7dabb8");
    r(21, 23, 7, 2, "#7dabb8");
  } else if (type === "computer") {
    r(3, 3, 26, 21, dark);
    r(5, 5, 22, 16, "#c8ddbf");
    r(7, 7, 18, 12, "#638f7a");
    r(10, 10, 3, 3, light);
    r(20, 10, 3, 3, light);
    r(13, 15, 7, 1, light);
    r(13, 24, 6, 3, dark);
    r(9, 27, 14, 2, dark);
  } else if (type === "sun") {
    r(12, 8, 9, 17, "#f4cb69");
    r(8, 12, 17, 9, "#f4cb69");
    r(10, 10, 13, 13, "#ffe4a1");
    [
      [15, 2, 2, 4],
      [15, 28, 2, 3],
      [2, 15, 4, 2],
      [28, 15, 3, 2],
      [5, 5, 3, 3],
      [25, 5, 3, 3],
      [5, 25, 3, 3],
      [25, 25, 3, 3],
    ].forEach((a) => r(...a, "#f4cb69"));
  } else {
    r(3, 7, 12, 4, dark);
    r(2, 10, 28, 19, dark);
    r(4, 8, 9, 4, tint);
    r(4, 12, 24, 15, tint);
    r(4, 12, 24, 2, light);
  }
}
export const scenes = {
  clear: "晴天",
  cloudy: "阴天",
  rain: "雨天",
  snow: "雪天",
  fog: "雾天",
  storm: "雷雨",
  night: "夜晚",
};
export function weatherScene(code, isDay = 1) {
  if (code >= 95) return "storm";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if (code >= 51 && code <= 82) return "rain";
  if ([45, 48].includes(code)) return "fog";
  if (code >= 2 && code <= 3) return "cloudy";
  return isDay ? "clear" : "night";
}
export function createLandscape(canvas) {
  const c = canvas.getContext("2d");
  let scene = "night",
    night = false,
    reduced = false,
    rate = 1, frame = 0, dirty = true,
    last = 0;
  const W = 480,
    H = 300;
  canvas.width = W;
  canvas.height = H;
  const palettes = {
    clear: [
      "#719cba",
      "#bbd7cb",
      "#758b86",
      "#4d726d",
      "#375f58",
      "#739579",
      "#496851",
    ],
    cloudy: [
      "#768b9e",
      "#c5d0ca",
      "#7c9090",
      "#576e75",
      "#405c63",
      "#829082",
      "#536b5d",
    ],
    rain: [
      "#424f70",
      "#879fa8",
      "#627d88",
      "#3d6071",
      "#2e4e5b",
      "#648579",
      "#3e6355",
    ],
    snow: [
      "#879db9",
      "#d1dbe0",
      "#9bafc1",
      "#7c97ac",
      "#607c94",
      "#d9e6e6",
      "#b8ced2",
    ],
    fog: [
      "#8fa3ad",
      "#c8d2ce",
      "#a0b4b3",
      "#8caaa8",
      "#71918f",
      "#a8bbab",
      "#829e8c",
    ],
    storm: [
      "#343b58",
      "#727d91",
      "#55677c",
      "#344d63",
      "#273e53",
      "#5c756b",
      "#3d574d",
    ],
    night: [
      "#202d50",
      "#596b8c",
      "#465b7a",
      "#314c69",
      "#223d55",
      "#587767",
      "#365545",
    ],
  };
  const r = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function cloud(x, y, s, color) {
    r(x, y, 26 * s, 4 * s, color);
    r(x + 4 * s, y - 4 * s, 19 * s, 4 * s, color);
    r(x + 9 * s, y - 8 * s, 10 * s, 4 * s, color);
  }
  function pine(x, y, s, snow) {
    r(x + 3 * s, y, 2 * s, 16 * s, "#3b5652");
    for (let k = 0; k < 3; k++) {
      r(
        x - k * 2 * s,
        y + 3 * s + k * 4 * s,
        (8 + k * 4) * s,
        4 * s,
        snow ? "#c5dcdb" : "#335f58",
      );
      r(
        x + (1 - k * 2) * s,
        y + 2 * s + k * 4 * s,
        (6 + k * 4) * s,
        2 * s,
        snow ? "#e5eeeb" : "#4a7869",
      );
    }
  }
  function ridge(base, amp, step, color, seed) {
    for (let x = 0; x < W; x += step) {
      const y =
        base -
        Math.round(((Math.sin(x * 0.014 + seed) * 0.5 + 0.5) * amp) / step) *
          step;
      r(x, y, step, H - y, color);
    }
  }
  const drops = Array.from({length: 175}, () => {
    const depth = Math.random() ** 2;
    return {x: Math.random()*W, y: Math.random()*H, depth,
      speed: 80 + depth*175 + Math.random()*50,
      length: Math.round(1 + depth*5 + Math.random()*2),
      slant: Math.random()*.08};
  });
  const flakes = Array.from({length:145}, () => {
    const z=Math.random()**2;
    return {x:Math.random()*W,y:Math.random()*H,z,phase:Math.random()*6.28,
      fall:9+z*41+Math.random()*7};
  });
  const stars=Array.from({length:85},()=>({
    x:Math.random()*W,y:Math.random()*148,phase:Math.random()*6.28,
    speed:.6+Math.random()*1.7
  }));
  function glow(x,y,radius,color) {
    const halo=c.createRadialGradient(x,y,0,x,y,radius);
    halo.addColorStop(0,color);
    halo.addColorStop(1,"transparent");
    c.fillStyle=halo;
    c.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  let lightning=0, untilStrike=4;
  function render(t) {
    requestAnimationFrame(render);
    const wet = scene === "rain" || scene === "storm";
    const frozen = reduced || rate===0;
    if (document.hidden || document.body.classList.contains("sleeping") || (frozen && !dirty)) return;
    if (!dirty && t-last < (wet || scene==="snow" ? 30 : 48)) return;
    const dt = frozen || dirty ? 0 : Math.min(.1,(t-last)/1000)*rate;
    last=t;
    dirty=false;
    frame+=dt*10;
    const seconds=frame/10;
    const p = palettes[scene],
      dark = scene === "night" || night;
    const sky = c.createLinearGradient(0, 0, 0, 220);
    sky.addColorStop(0, dark ? "#202d50" : p[0]);
    sky.addColorStop(1, p[1]);
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    if (dark) {
      if (scene==="night") {
        for (const star of stars) {
          const pulse=.5+.5*Math.sin(seconds*star.speed+star.phase);
          c.globalAlpha=.24+.68*pulse;
          r(star.x,star.y,1,1,"#fff5d8");
          if (pulse>.94 && star.speed>1.9) {
            c.globalAlpha=(pulse-.94)*8;
            r(star.x-1,star.y,3,1,"#cfe9ff");
            r(star.x,star.y-1,1,3,"#cfe9ff");
          }
        }
        c.globalAlpha=1;
        const pass=seconds%17;
        if (pass>8 && pass<9.6) {
          const u=(pass-8)/1.6;
          for(let i=0;i<24;i++) {
            c.globalAlpha=Math.sin(Math.PI*u)*(1-i/24);
            r(310-u*132+i,12+u*65-i*.5,1,1,"#ffefc1");
          }
          c.globalAlpha=1;
        }
      }
      glow(378,53,52,"#fff1ac33");
      r(369, 45, 19, 19, "#e9e5b9");
      r(375, 41, 9, 27, "#e9e5b9");
      r(380, 43, 11, 16, "#344463");
    } else if (scene === "clear") {
      glow(369,53,69+6*Math.sin(seconds),"#ffe69375");
      r(358, 37, 23, 31, "#f8d58a");
      r(354, 41, 31, 23, "#f8d58a");
      r(359, 42, 21, 21, "#ffe8ad");
    }
    const drift = (start, speed) => (start + 48 + frame * speed) % (W + 56) - 48;
    if (scene !== "night") {
      const overcast=scene==="cloudy" || scene==="storm";
      const shade=dark ? "#717d9a" : scene==="storm" ? "#78859c" : "#e3ece5";
      if (overcast) {
        for (let i=0;i<8;i++) {
          c.globalAlpha=.32+(i%3)*.12;
          cloud(drift(i*73,.22+(i%4)*.09),23+(i*37)%76,1.35+(i%3)*.45,shade);
        }
      }
      c.globalAlpha=.86;
      cloud(drift(52,.65),56,1.3,shade);
      cloud(drift(267,.34),83,.85,"#bccdcc");
      cloud(drift(401,.48),29,1.1,wet ? "#94a6b3" : shade);
      c.globalAlpha=1;
    }
    if (scene==="storm" && !frozen) {
      untilStrike-=dt;
      if (untilStrike<=0) {
        lightning=.48;
        untilStrike=7+Math.random()*8;
      }
      if (lightning>0) {
        lightning=Math.max(0,lightning-dt);
        c.globalAlpha=lightning*1.8;
        glow(316,88,90,"#eceaff99");
        for(let i=0;i<65;i++) {
          const x=329-i*.48+(i>24?9:0)+Math.sin(i*.48)*1.4;
          r(x,60+i,2,1,"#f6efff");
          if(i>35) r(x+(i-35)*.85,60+i,1,1,"#d3ddff");
        }
        c.globalAlpha=1;
      }
    }
    ridge(182, 56, 6, p[2], 1);
    ridge(209, 53, 5, p[3], 3);
    ridge(232, 49, 4, p[4], 5);
    ridge(265, 49, 3, p[5], 2);
    for (let y = 203; y < H; y += 3) {
      const a = (y - 203) / 97,
        x = 270 + Math.sin(a * 5) * 35 - a * 90,
        width = 4 + a * a * 95;
      r(
        x,
        y,
        width,
        3,
        scene === "snow" ? "#acc7d6" : dark ? "#91b9bb" : "#9dc5c3",
      );
      if (y % 12 === 2)
        r(x + width * (.3+.19*Math.sin(seconds*1.7+y)), y, width * 0.4, 1, dark ? "#c2d9c7" : "#d5e3cf");
    }
    ridge(292, 30, 3, p[6], 4);
    for (let i = 0; i < 22; i++) {
      const x = (i * 83 + 13) % 480,
        y = 240 + ((i * 31) % 58);
      if (x < 200 || x > 340)
        pine(x, y - 15, 0.35 + (y - 240) / 100, scene === "snow");
    }
    const hx = 386,
      hy = 240;
    r(hx, hy, 40, 27, scene === "snow" ? "#b5b8ad" : "#bdad83");
    r(hx + 3, hy + 3, 34, 24, scene === "snow" ? "#ceccc0" : "#d4c197");
    for (let i = 0; i < 6; i++)
      r(
        hx - 5 + i * 4,
        hy - 3 - i * 3,
        50 - i * 8,
        3,
        scene === "snow" ? "#eaf1e8" : "#536c65",
      );
    r(hx + 8, hy + 10, 9, 10, "#4a6969");
    r(hx + 9, hy + 11, 7, 7, dark ? "#f5cf81" : "#b8d4c6");
    r(hx + 12, hy + 11, 1, 7, "#63756b");
    r(hx + 25, hy + 10, 9, 17, "#637c6c");
    r(hx + 30, hy + 18, 1, 1, "#f4db94");
    r(hx + 32, hy - 20, 5, 12, "#889187");
    for (let i = 0; i < 11; i++) {
      const x = 329 + i * 10;
      r(x, 276, 2, 10, "#b9b68f");
      r(x, 279, 11, 2, "#c8c39b");
    }
    r(369, 268, 2, 11, "#536e60");
    r(365, 265, 9, 6, "#d49c7c");
    r(371, 262, 1, 6, "#eadba0");
    for (let i = 0; i < 100; i++) {
      const x = (i * 137 + 17) % 480,
        y = 260 + ((i * 19) % 40);
      r(
        x,
        y,
        scene === "snow" ? 2 : 1,
        scene === "snow" ? 1 : 2,
        scene === "snow" ? "#ecf1e8" : i % 4 === 0 ? "#d6c388" : "#80996b",
      );
    }
    if (wet) {
      const storm = scene === "storm";
      const wind = (storm ? .32 : .12) + .08*Math.sin(frame/28);
      for (const d of drops) {
        const dy = dt*d.speed*(storm ? 1.4 : 1);
        d.y += dy;
        d.x = (d.x + dy*(wind+d.slant)) % W;
        if (d.y > H+d.length) { d.y = -Math.random()*35; d.x = Math.random()*W; }
        c.globalAlpha = (.12 + .42*d.depth)*(storm ? 1 : .82);
        for (let j=0;j<d.length;j++) r(d.x-j*(wind+d.slant),d.y-j,1,1,"#c4dfef");
      }
      c.globalAlpha = 1;
    }
    if (scene==="snow") {
      for (const f of flakes) {
        f.y+=dt*f.fall;
        f.x=(W+f.x+dt*(6+9*Math.sin(seconds*.55)+12*Math.sin(f.phase+seconds*(1+f.z))))%W;
        if(f.y>H+2) {f.y=-3;f.x=Math.random()*W;}
        c.globalAlpha=.36+.62*f.z;
        const size=f.z>.66 ? 2 : 1;
        r(f.x,f.y,size,size,"#f6fbff");
        if(f.z>.93) r(f.x-1,f.y,4,1,"#eef6ff");
      }
      c.globalAlpha=1;
    }
    if(scene==="fog") {
      for(let i=0;i<16;i++) {
        const x=(i*157+seconds*(4+i%5*2))%(W+300)-150;
        const y=116+(i*53)%154+5*Math.sin(i+seconds*.35);
        c.save();
        c.translate(x,y);
        c.scale(1,.18+i%3*.04);
        glow(0,0,148,dark?"#a6b3c452":"#edf2e680");
        c.restore();
      }
    }
  }
  requestAnimationFrame(render);
  return {
    set(next, isNight = false) {
      dirty=true;
      scene = next;
      night = isNight;
    },
    speed(value) { rate=value; dirty=true; },
    reduce(value) {
      dirty=true;
      reduced = value;
    },
  };
}

// A small dusk landscape for the application launcher.
export function drawMenuScene(canvas) {
  const ctx = canvas.getContext("2d");
  const rect = (x,y,w,h,color) => {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  };
  for(let i=0;i<5;i++)
    rect(0,i*6,184,7,["#253455","#324569","#526487","#b68080","#f4ae78"][i]);
  for(let i=0;i<32;i++)rect((i*i*13+23*i+7)%184,(i*7)%16,1,1,"#f7e6bd");
  for(let i=-5;i<=5;i++){
    const w=Math.round(Math.sqrt(31-i*i));
    rect(145-w,12+i,w*2,1,"#fff1aa");
  }
  for(let x=0;x<184;x+=2){
    const y=Math.round(20+3*Math.cos(x/8)+2*Math.sin(x/5));
    rect(x,y,2,18,"#586581");
    rect(x,Math.round(24+2*Math.sin(x/9)),2,14,"#344962");
    rect(x,Math.round(28+2*Math.cos(x/9)),2,12,"#1e363c");
  }
  for(const x of [89,97,103,110,135,153,159,170,177,182]){
    const h=6+(x*5)%11;
    for(let y=0;y<h;y++){
      const d=Math.floor(y/4);
      rect(x-d,29-h+y,1+2*d,1,"#1e363c");
    }
  }
  rect(116,21,13,8,"#7d4d43");rect(125,14,2,5,"#352e3e");
  for(let i=0;i<7;i++)rect(122-i,15+i,i*2+2,1,"#392f42");
  rect(118,23,3,3,"#ffda83");rect(124,23,3,5,"#ffb564");
  rect(0,31,184,3,"#1e363c");
}

import { drawCritter } from "./critters.js";
import { config as C } from "./rules.js";
const names = Object.fromEntries(C.companions);
const portraits = [];
export function petPortrait(index) {
  return portraits[index];
}
// 奶蛙使用透明三维角色素材，雪人保留逐帧像素动画。
export function createDesktopPet(canvas, button, bubble, toggle, fixed) {
  const context = canvas.getContext("2d");
  let reduced = false;
  let selected = "naiwa";
  try {
    selected =
      localStorage.getItem("orbit-pet") === "snowman" ? "snowman" : "naiwa";
  } catch {
    /* Use the new companion. */
  }
  if (fixed) selected = fixed;

  let frame = 0;
  let previous = 0;
  let greetingUntil = 0;
  let bubbleTimer;
  const snowMessages = [
    "你好呀！",
    "今天也要开心。",
    "陪你再坐一会儿。",
    "给你一朵小雪花 ❄",
  ];
  let messageIndex = 0;
  function rectangle(x, y, width, height, color) {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  }
  function updateChoice() {
    const name = names[selected];
    button.dataset.pet = selected;
    canvas.hidden = selected === "naiwa";
    button.classList.remove("pet-greeting");
    button
      .querySelector(".naiwa-visual")
      .classList.toggle("hidden", selected !== "naiwa");
    button.setAttribute("aria-label", `${name}，点击打招呼`);
    button.title = `和${name}打个招呼`;
    bubble.classList.add("hidden");
    draw();
    if (!toggle) return;
    toggle.querySelector(".pet-choice").textContent = name;
    toggle.setAttribute("aria-label", `切换宠物，当前${name}`);
    toggle.title = `切换为${names[selected === "naiwa" ? "snowman" : "naiwa"]}`;
  }
  if (toggle)
    toggle.onclick = () => {
      selected = selected === "naiwa" ? "snowman" : "naiwa";
      try {
        localStorage.setItem("orbit-pet", selected);
      } catch {
        /* Switching still works. */
      }
      clearTimeout(bubbleTimer);
      greetingUntil = performance.now() + 1800;
      updateChoice();
    };
  function draw() {
    context.clearRect(0, 0, 40, 48);
    const wave =
      performance.now() < greetingUntil || (!reduced && frame % 110 < 18);
    const blink = !reduced && frame % 64 < 2;
    const bob = reduced || selected !== "snowman" ? 0 : Math.floor(Math.sin(frame * 0.15) * 1.3);
    context.save();
    context.translate(0, bob);
    if (selected === "naiwa") {
      button.classList.toggle(
        "pet-greeting",
        performance.now() < greetingUntil,
      );
      context.restore();
      return;
    }
    if (selected !== "snowman") {
      drawCritter(
        context,
        selected,
        reduced ? 0 : frame,
        performance.now() < greetingUntil,
        button.parentElement.matches(".sleep,.focused"),
      );
      context.restore();
      return;
    }
    // 阴影、雪团和淡蓝色边缘。
    rectangle(8, 44 - bob, 24, 2, "#1e3c4b35");
    rectangle(11, 28, 18, 15, "#adc8cc");
    rectangle(8, 32, 24, 9, "#adc8cc");
    rectangle(11, 29, 17, 13, "#e6efdf");
    rectangle(9, 33, 21, 7, "#f5f5df");
    rectangle(12, 14, 16, 15, "#b1cdd1");
    rectangle(10, 17, 20, 10, "#b1cdd1");
    rectangle(12, 15, 15, 13, "#fff5de");
    rectangle(11, 18, 17, 8, "#fff5de");
    // 绿色毛线帽和深蓝围巾。
    rectangle(12, 8, 15, 7, "#567c70");
    rectangle(15, 5, 9, 4, "#739b82");
    rectangle(18, 2, 4, 4, "#e4d79f");
    rectangle(10, 13, 19, 3, "#a1bf8a");
    rectangle(11, 27, 18, 4, "#577989");
    rectangle(24, 30, 4, 7, "#577989");
    rectangle(24, 34, 4, 2, "#95b9bc");
    rectangle(16, blink ? 21 : 20, 2, blink ? 1 : 2, "#3a4d4a");
    rectangle(24, blink ? 21 : 20, 2, blink ? 1 : 2, "#3a4d4a");
    rectangle(20, 23, 5, 2, "#d99462");
    rectangle(13, 23, 3, 1, "#e0b7a4");
    rectangle(27, 23, 2, 1, "#e0b7a4");
    rectangle(19, 33, 2, 2, "#607c74");
    rectangle(19, 38, 2, 2, "#607c74");
    // 小树枝手臂。
    rectangle(5, 32, 5, 2, "#705f50");
    rectangle(3, 29, 2, 5, "#705f50");
    rectangle(1, 28, 2, 2, "#705f50");
    rectangle(29, 31, 5, 2, "#705f50");
    const hand = wave ? 24 + (Math.floor(frame / 3) % 2) * 2 : 31;
    rectangle(33, hand, 2, 33 - hand, "#705f50");
    rectangle(35, hand - 2, 2, 3, "#705f50");
    context.restore();
  }
  let animation;
  function animate(time) {
    animation = requestAnimationFrame(animate);
    if (document.hidden || document.body.classList.contains("sleeping") || time - previous < 120) return;
    previous = time;
    if (!reduced) frame++;
    draw();
  }
  button.onclick = () => {
    greetingUntil = performance.now() + 2500;
    const messages =
      selected === "naiwa"
        ? [
            "Hi～我是奶蛙！",
            "给你一个大大的拥抱。",
            "今天也要开心呀。",
            "听首歌，歇一会儿。",
          ]
        : {
            cat: ["喵呜～", "给你踩踩奶！", "这里晒太阳刚好。"],
            dog: ["汪！一起去散步？", "尾巴停不下来啦！", "接住小树枝！"],
            bunny: ["分你半根胡萝卜。", "耳朵借你捏一下～"],
            hamster: ["瓜子藏好啦！", "我的脸颊还能装。"],
            penguin: ["来滑一小段冰吧！", "啪嗒啪嗒，跟上啦。"],
          }[selected] || snowMessages;
    bubble.textContent = messages[messageIndex++ % messages.length];
    bubble.classList.remove("hidden");
    button.classList.remove("pet-hop");
    void button.offsetWidth;
    button.classList.add("pet-hop");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      bubble.classList.add("hidden");
      button.classList.remove("pet-hop");
    }, 2800);
    draw();
  };
  updateChoice();
  const index = C.companions.findIndex(([name]) => name === selected);
  portraits[index] =
    selected === "naiwa" ? "assets/pets/naiwa-idle.png" : canvas.toDataURL();
  portraits[0] = "assets/pets/naiwa-idle.png";
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(animation);
    if (entry.isIntersecting) animation = requestAnimationFrame(animate);
  });
  visibility.observe(button);
  return {
    select(name) {
      selected = name;
      updateChoice();
    },
    reduce(value) {
      reduced = value;
      draw();
    },
  };
}

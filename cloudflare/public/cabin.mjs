const root = document.documentElement;
const cabin = document.querySelector(".cabin");
const world = cabin.querySelector(".world");
const room = cabin.querySelector(".room");
const research = document.querySelector("#research");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const view = { x: .77, y: .2965, w: .2675, h: .349 };
const look = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
let frame = 0;
let last = 0;
let maxX = 0;
let maxY = 0;
let drag = null;
let dragged = false;

const clamp = (value) => Math.max(-1, Math.min(1, value));
// A small dead zone keeps the monitor steady while the cursor rests near the centre.
const curve = (value, dead) => Math.sign(value) * (Math.max(0, Math.abs(value) - dead) / (1 - dead)) ** 2;

function measure() {
  maxX = Math.max(1, (world.offsetWidth - innerWidth) / 2);
  maxY = Math.max(1, (world.offsetHeight - innerHeight) / 2);
}

function render() {
  const width = world.offsetWidth;
  const height = world.offsetHeight;
  const z = look.z;
  const free = 1 - z;
  const zoom = Math.min(innerWidth / (view.w * width), innerHeight / (view.h * height)) * .96;
  const scale = 1.05 + (zoom - 1.05) * z;
  const x = -look.x * maxX * free - (view.x - .5) * width * zoom * z;
  const y = -look.y * maxY * free - (view.y - .5) * height * zoom * z;
  world.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) scale(${scale}) rotateY(${look.x * 2.2 * free}deg) rotateX(${-look.y * .8 * free}deg)`;
  room.style.transform = `translate3d(${look.x * maxX * .12 * free}px, ${look.y * maxY * .05 * free}px, 0)`;
}

function tick(now) {
  const seconds = Math.min(.05, (now - last) / 1000);
  last = now;
  const turn = reduced.matches ? 1 : 1 - Math.exp(-seconds / .8);
  const lean = reduced.matches ? 1 : 1 - Math.exp(-seconds / .45);
  look.x += (look.tx - look.x) * turn;
  look.y += (look.ty - look.y) * turn;
  look.z += (look.tz - look.z) * lean;
  if (Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) + Math.abs(look.tz - look.z) < .0004) {
    Object.assign(look, { x: look.tx, y: look.ty, z: look.tz });
    frame = 0;
  } else {
    frame = requestAnimationFrame(tick);
  }
  render();
}

function aim(x = look.tx, y = look.ty) {
  look.tx = clamp(x);
  look.ty = clamp(y);
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

function gaze(z) {
  look.tz = z;
  cabin.classList.toggle("viewing", z === 1);
  world.inert = z === 1;
  aim();
}

measure();
render();
addEventListener("resize", () => { measure(); render(); });

cabin.addEventListener("pointerdown", (event) => {
  dragged = false;
  if (event.pointerType !== "mouse") drag = { x: event.clientX, y: event.clientY, tx: look.tx, ty: look.ty };
});
addEventListener("pointerup", () => { drag = null; });
addEventListener("pointercancel", () => { drag = null; });
cabin.addEventListener("pointermove", (event) => {
  if (look.tz) return;
  if (event.pointerType === "mouse") {
    if (!reduced.matches) aim(curve(event.clientX / innerWidth * 2 - 1, .3), curve(event.clientY / innerHeight * 2 - 1, .35));
  } else if (drag) {
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > 8) dragged = true;
    aim(drag.tx - dx / maxX, drag.ty - dy / maxY);
  }
});
cabin.addEventListener("click", (event) => {
  if (dragged || look.tz) {
    event.preventDefault();
    event.stopPropagation();
    if (!dragged) gaze(0);
    dragged = false;
  }
}, true);

addEventListener("keydown", (event) => {
  if (document.querySelector("dialog[open]") || event.altKey || event.ctrlKey || event.metaKey) return;
  if (look.tz) {
    if (["Escape", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      gaze(0);
    }
    return;
  }
  const step = { ArrowLeft: [-.35, 0], ArrowRight: [.35, 0], ArrowUp: [0, -.35], ArrowDown: [0, .35] }[event.key];
  if (step) {
    event.preventDefault();
    aim(look.tx + step[0], look.ty + step[1]);
  } else if (event.key === "Enter" && !event.repeat && event.target === document.body) {
    event.preventDefault();
    research.showModal();
  }
});

world.addEventListener("focusin", (event) => {
  const target = event.target;
  if (!target.matches(":focus-visible")) return;
  const x = target.offsetLeft + target.offsetWidth / 2 - world.offsetWidth / 2;
  const y = target.offsetTop + target.offsetHeight / 2 - world.offsetHeight / 2;
  aim(x * 1.05 / maxX, y * 1.05 / maxY);
});

for (const button of cabin.querySelectorAll("[data-open]")) {
  button.addEventListener("click", () => document.getElementById(button.dataset.open).showModal());
}
cabin.querySelector(".window-view").addEventListener("click", () => gaze(1));

function label(button, text) {
  button.dataset.label = text;
  button.setAttribute("aria-label", text);
}

const lantern = cabin.querySelector("[data-action=lantern]");
const LEVELS = ["off", "mid", "full"];
let saved = null;
try { saved = localStorage.getItem("studybear-lantern-brightness"); } catch {}
let brightness = saved !== null && LEVELS[Number(saved)] ? Number(saved) : 2;
if (saved === null && root.classList.contains("lights-out")) brightness = 0;
cabin.dataset.brightness = LEVELS[brightness];
// The lantern cycles down: full -> off -> mid -> full.
const nextLevel = (level) => level === 0 ? 1 : level === 2 ? 0 : level + 1;
function setLantern(level) {
  brightness = level;
  cabin.dataset.brightness = LEVELS[level];
  const lit = level > 0;
  root.classList.toggle("lights-out", !lit);
  lantern.setAttribute("aria-pressed", String(lit));
  label(lantern, lit ? "Turn off Lantern" : "Turn on Lantern");
}
setLantern(brightness);
lantern.addEventListener("click", () => {
  setLantern(nextLevel(brightness));
  try { localStorage.setItem("studybear-lantern-brightness", brightness); } catch {}
});

const mug = cabin.querySelector("[data-action=coffee]");
mug.addEventListener("click", () => {
  const coffee = Number(cabin.dataset.coffee);
  if (coffee) {
    cabin.classList.remove("sipping");
    void cabin.offsetWidth;
    cabin.classList.add("sipping");
    setTimeout(() => { cabin.dataset.coffee = coffee - 1; }, reduced.matches ? 0 : 450);
  } else {
    cabin.dataset.coffee = 3;
  }
  label(mug, coffee === 1 ? "Refill coffee" : "Sip coffee");
});
cabin.addEventListener("animationend", (event) => {
  if (event.animationName === "sip") cabin.classList.remove("sipping");
});

const plate = cabin.querySelector("[data-action=sandwich]");
plate.addEventListener("click", () => {
  const bites = (Number(cabin.dataset.sandwich) + 1) % 4;
  cabin.dataset.sandwich = bites;
  label(plate, bites === 3 ? "Make another sandwich" : "Take a bite");
});

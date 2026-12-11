// The category wheel. It is only a way to choose: the grid under it stays, for anyone who prefers to pick.
import { h } from "../dom.js";
import { icon } from "../icons.js";
import { calm } from "./fx.js";
import { sfx } from "./sound.js";

const SIZE = 300;
const C = SIZE / 2;
const R = 140;
const SPIN_MS = 4200;
const point = (angle, radius) => [C + radius * Math.sin((angle * Math.PI) / 180), C - radius * Math.cos((angle * Math.PI) / 180)];

// Wedge i of n, going clockwise from the top.
export function wedgePath(i, n) {
  const a = 360 / n;
  const [x1, y1] = point(i * a, R);
  const [x2, y2] = point((i + 1) * a, R);
  return `M ${C} ${C} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

// The angle the wheel must end at so that wedge `index` sits under the pointer at the top, after at least
// `turns` full turns from where it is. `offset` (-0.4..0.4 of a wedge) keeps it from always stopping in the middle.
export function targetRotation(index, n, current = 0, turns = 4, offset = 0) {
  const a = 360 / n;
  const wanted = -((index + 0.5 + offset) * a);
  const ahead = (((wanted - current) % 360) + 360) % 360;
  return current + turns * 360 + ahead;
}

// Which wedge is under the pointer when the wheel is at `rotation`.
export function wedgeAt(rotation, n) {
  const a = 360 / n;
  return Math.floor((((-rotation % 360) + 360) % 360) / a) % n;
}

const svg = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  kids.forEach((k) => k && el.append(k));
  return el;
};

// categories: [{ id, name, icon }]. onLanded(category) runs when the wheel stops.
export function wheel({ categories, onLanded }) {
  const n = categories.length;
  const a = 360 / n;
  let rotation = 0;
  let spinning = false;
  const status = h("p", { class: "sr", "aria-live": "polite" });
  const wedges = categories.map((c, i) => {
    const pic = icon(c.icon, 22);
    pic.setAttribute("x", "-11");
    pic.setAttribute("y", "-11");
    pic.setAttribute("stroke", "#10222d");
    const [x, y] = point((i + 0.5) * a, R * 0.76);
    return svg("g", {}, svg("path", { class: `wedge cat-${c.id}`, d: wedgePath(i, n) }), svg("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((i + 0.5) * a).toFixed(1)})` }, pic));
  });
  const turner = svg("g", { class: "wheel-turn" }, ...wedges);
  const board = svg("svg", { class: "wheel-svg", viewBox: `0 0 ${SIZE} ${SIZE}`, role: "img", "aria-label": `Wheel with ${n} categories` },
    svg("circle", { cx: C, cy: C, r: R + 6, class: "wheel-rim" }), turner, svg("circle", { cx: C, cy: C, r: 30, class: "wheel-hub" }));
  const pointer = h("span", { class: "wheel-pointer", "aria-hidden": "true" });
  const land = (category) => {
    spinning = false;
    button.disabled = false;
    status.textContent = `${category.name}`;
    sfx.land();
    onLanded(category);
  };
  const spinTo = (index, offset = 0) => {
    if (spinning) return;
    spinning = true;
    button.disabled = true;
    rotation = targetRotation(index, n, rotation, 4, offset);
    const category = categories[index];
    if (calm()) {
      turner.style.transform = `rotate(${rotation}deg)`;
      return land(category);
    }
    sfx.spin();
    turner.style.transition = `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.6, 0.12, 1)`;
    turner.style.transform = `rotate(${rotation}deg)`;
    setTimeout(() => land(category), SPIN_MS + 80);
  };
  const button = h("button", { class: "key key-info wide wheel-button", type: "button", onClick: () => spinTo(Math.floor(Math.random() * n), Math.random() * 0.8 - 0.4) }, icon("Shuffle", 20), "Spin the wheel");
  return { el: h("div", { class: "wheel" }, h("div", { class: "wheel-board" }, board, pointer), button, status), spinTo, get rotation() { return rotation; } };
}

// Copy to clipboard. The icon cross-blurs to a check and the tooltip
// stays open, easing its width while the label swaps from Copy to
// Copied, then everything reverts after --copy-revert.
const box = document.querySelector(".t-copy");
const btn = box.querySelector(".t-copy-btn");
const tip = box.querySelector(".t-copy-tip");
const text = tip.querySelector("span");
const ctx = document.createElement("canvas").getContext("2d");
let hover = false;
let openT, revertT, swapT;

const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

// Text width plus 24px of padding: an explicit width can ease, auto can't.
function measure(t) {
  const cs = getComputedStyle(text);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  return Math.ceil(ctx.measureText(t).width) + 24;
}
const show = (on) => (tip.dataset.state = on ? "open" : "closed");

function label(t) {
  tip.style.setProperty("--tip-w", measure(t) + "px");
  text.classList.add("is-swap");
  clearTimeout(swapT);
  swapT = setTimeout(() => {
    text.textContent = t;
    text.classList.remove("is-swap");
  }, ms("--copy-text", 180));
}

btn.addEventListener("pointerenter", () => {
  hover = true;
  if (box.dataset.state !== "copied") tip.style.setProperty("--tip-w", measure("Copy") + "px");
  clearTimeout(openT);
  openT = setTimeout(() => show(true), 80);
});
btn.addEventListener("pointerleave", () => {
  hover = false;
  clearTimeout(openT);
  if (box.dataset.state !== "copied") show(false);
});

btn.addEventListener("click", () => {
  navigator.clipboard?.writeText(box.querySelector("code").textContent).catch(() => {});
  clearTimeout(revertT);
  box.dataset.state = "copied";
  show(true);
  label("Copied");
  revertT = setTimeout(() => {
    box.dataset.state = "idle";
    label("Copy");
    if (!hover) show(false);
  }, ms("--copy-revert", 1500));
});

tip.style.setProperty("--tip-w", measure("Copy") + "px");

// Chip add and remove. Each chip sits in a wrapper whose width is set in
// px from a measure, so the gap opens and closes on a plain width
// transition while the chip inside fades, scales and blurs.
const row = document.querySelector(".t-chips");
const addBtn = row.querySelector(".t-chip-add");

const ms = (name) =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;

function removeChip(wrap) {
  if (wrap.dataset.state === "closed") return;
  // Pin the current width so there is a px start value to animate from.
  wrap.style.width = wrap.offsetWidth + "px";
  void wrap.offsetWidth;
  wrap.dataset.state = "closed";
  wrap.style.width = "0px";
  // The chip fades out, then the gap folds; drop it once both are done.
  setTimeout(() => wrap.remove(), ms("--chips-exit") + ms("--chips-collapse") + 40);
}

function addChip(label) {
  const wrap = document.createElement("div");
  wrap.className = "t-chip-wrap";
  wrap.dataset.state = "closed";
  wrap.style.width = "0px";
  wrap.innerHTML =
    '<div class="t-chip-clip"><span class="t-chip"></span></div>';
  const chip = wrap.querySelector(".t-chip");
  chip.textContent = label;
  const x = document.createElement("button");
  x.className = "t-chip-x";
  x.setAttribute("aria-label", "Remove " + label);
  x.textContent = "×";
  x.addEventListener("click", () => removeChip(wrap));
  chip.append(x);
  row.insertBefore(wrap, addBtn);

  // The clip is max-content, so it reports the chip's full width even
  // while the wrapper is still 0px wide.
  const full = wrap.querySelector(".t-chip-clip").offsetWidth;
  const used = [...row.querySelectorAll('.t-chip-wrap[data-state="open"]')]
    .reduce((t, c) => t + c.offsetWidth, 0);
  // One line only: a chip that would not fit is never shown.
  if (used + full + addBtn.offsetWidth > row.clientWidth) {
    wrap.remove();
    return false;
  }
  void wrap.offsetWidth;
  wrap.dataset.state = "open";
  wrap.style.width = full + "px";
  return true;
}

// Chips already in the markup.
row.querySelectorAll(".t-chip-wrap").forEach((wrap) => {
  wrap.querySelector(".t-chip-x").addEventListener("click", () => removeChip(wrap));
});

const POOL = ["Vue", "Figma", "Motion", "Svelte"];
let next = 0;
addBtn.addEventListener("click", () => {
  if (addChip(POOL[next % POOL.length])) next++;
});

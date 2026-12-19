// Drawer / sheet. data-state on .t-sheet drives the slide and the
// overlay fade. The script opens and closes it and adds drag to dismiss:
// while held the panel is the pointer (.is-dragging drops the
// transition), and on release it closes past the threshold or on a
// quick flick, otherwise it springs back on the open transition.
const sheet = document.querySelector(".t-sheet");
const panel = sheet.querySelector(".t-sheet-panel");
const overlay = sheet.querySelector(".t-sheet-overlay");
const trigger = document.querySelector("[data-sheet-trigger]"); // your open button
let drag = null;

function setOpen(open) {
  sheet.dataset.state = open ? "open" : "closed";
  if (open) panel.focus({ preventScroll: true });
  else if (panel.contains(document.activeElement)) trigger?.focus();
}

// Percent of the panel's size a drag must pass to dismiss it.
const threshold = () =>
  parseFloat(getComputedStyle(sheet).getPropertyValue("--sheet-threshold")) || 30;

trigger?.addEventListener("click", () => setOpen(true));
overlay.addEventListener("click", () => setOpen(false));
sheet.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && sheet.dataset.state === "open") setOpen(false);
});

panel.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button, a, input, textarea, select") || sheet.dataset.state !== "open") return;
  const bottom = sheet.dataset.side !== "right";
  drag = {
    bottom,
    start: bottom ? e.clientY : e.clientX,
    t: performance.now(),
    d: 0,
    size: bottom ? panel.offsetHeight : panel.offsetWidth,
  };
  try { panel.setPointerCapture(e.pointerId); } catch {}
  panel.classList.add("is-dragging");
});

panel.addEventListener("pointermove", (e) => {
  if (!drag) return;
  let d = (drag.bottom ? e.clientY : e.clientX) - drag.start;
  if (d < 0) d *= 0.2; // rubber band past the open edge
  drag.d = d;
  panel.style.translate = drag.bottom ? `0 ${d}px` : `${d}px 0`;
});

function end() {
  if (!drag) return;
  const v = drag.d / Math.max(1, performance.now() - drag.t); // px per ms
  const close = drag.d > (drag.size * threshold()) / 100 || v > 0.6;
  // Clear the drag in the same frame the state changes, so the close
  // (or the spring back) starts from where the finger let go.
  panel.classList.remove("is-dragging");
  panel.style.translate = "";
  if (close) setOpen(false);
  drag = null;
}
panel.addEventListener("pointerup", end);
panel.addEventListener("pointercancel", end);

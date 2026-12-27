/* Transitions.dev — To-do reorder. Move buttons are the no-drag path. */
const list = document.querySelector(".t-reorder");
const status = list.nextElementSibling?.matches("[data-reorder-status]")
  ? list.nextElementSibling : null;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let drag = null;
let pending = null;

const getRows = () => Array.from(list.children)
  .filter((row) => row.matches(".t-reorder-item"));
const controls = "[data-reorder-move]";
const duration = (name, fallback) => {
  const value = getComputedStyle(list).getPropertyValue(name).trim();
  const time = parseFloat(value);
  return Number.isFinite(time)
    ? Math.max(0, value.endsWith("ms") || !value.endsWith("s") ? time : time * 1000)
    : fallback;
};

function syncControls() {
  const rows = getRows();
  rows.forEach((row, i) => {
    row.querySelectorAll(controls).forEach((button) => {
      const next = i + Number(button.dataset.reorderMove);
      button.setAttribute("aria-disabled", String(next < 0 || next >= rows.length));
    });
  });
}

function moveRow(rows, from, to) {
  if (to === from) return;
  const item = rows[from];
  const focus = item.contains(document.activeElement) ? document.activeElement : null;
  list.insertBefore(item, rows[to > from ? to + 1 : to] || null);
  syncControls();
  // Moving the focused row can blur its button. Keep it usable for repeated moves.
  focus?.focus({ preventScroll: true });
  const name = item.querySelector("[data-reorder-label]")?.textContent.trim();
  if (status && name) status.textContent = `${name} moved to position ${to + 1} of ${rows.length}.`;
}

function clearDrag(d) {
  d.item.classList.remove("is-dragging", "is-settling");
  d.rows.forEach((row) => {
    row.style.transform = "";
    row.style.removeProperty("--dy");
    row.style.removeProperty("--rest");
  });
}

function finishPending() {
  if (!pending) return;
  const { d, timer } = pending;
  pending = null;
  clearTimeout(timer);
  d.rows.forEach((row) => { row.style.transition = "none"; });
  moveRow(d.rows, d.from, d.to);
  clearDrag(d);
  void list.offsetHeight; // Flush the new order before restoring transitions.
  d.rows.forEach((row) => { row.style.transition = ""; });
}

list.addEventListener("click", (e) => {
  const button = e.target.closest(controls);
  if (!button || drag) return;
  finishPending();
  const rows = getRows();
  const from = rows.indexOf(button.closest(".t-reorder-item"));
  const step = Number(button.dataset.reorderMove);
  const to = from + step;
  if (from < 0 || Math.abs(step) !== 1 || to < 0 || to >= rows.length) return;
  moveRow(rows, from, to);
});

list.addEventListener("pointerdown", (e) => {
  if (drag || e.button !== 0 || !e.isPrimary) return;
  const item = e.target.closest(".t-reorder-item");
  if (!item || item.parentElement !== list) return;
  const handle = item.querySelector(".t-reorder-handle");
  // In older markup the row remains the handle, except for real controls.
  if (handle ? !handle.contains(e.target) : e.target.closest(
    'button, input, a[href], select, textarea, label, [contenteditable], [tabindex], [role="button"]'
  )) return;
  finishPending();
  const rows = getRows();
  const from = rows.indexOf(item);
  const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
  const step = item.getBoundingClientRect().height + gap;
  if (!step) return;
  drag = { item, rows, from, to: from, step, startY: e.clientY, id: e.pointerId };
  try { item.setPointerCapture(e.pointerId); } catch {}
  item.classList.add("is-dragging");
  item.style.setProperty("--dy", "0px");
});

document.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  const dy = e.clientY - d.startY;
  d.item.style.setProperty("--dy", dy + "px");
  const to = Math.max(0, Math.min(d.rows.length - 1, d.from + Math.round(dy / d.step)));
  if (to === d.to) return;
  d.to = to;
  d.rows.forEach((row, i) => {
    if (row === d.item) return;
    let shift = 0;
    if (d.from < to && i > d.from && i <= to) shift = -d.step;
    if (d.from > to && i >= to && i < d.from) shift = d.step;
    row.style.transform = `translateY(${shift}px)`;
  });
});

document.addEventListener("pointerup", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  const drop = duration("--reorder-drop", 260);
  if (reducedMotion.matches || !drop) {
    pending = { d, timer: null };
    finishPending();
    return;
  }
  d.item.classList.remove("is-dragging");
  d.item.style.setProperty("--rest", (d.to - d.from) * d.step + "px");
  d.item.classList.add("is-settling");
  pending = { d, timer: setTimeout(finishPending, drop) };
});

function cancelDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  clearDrag(d);
}
document.addEventListener("pointercancel", cancelDrag);
list.addEventListener("lostpointercapture", cancelDrag);
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) finishPending();
});
syncControls();

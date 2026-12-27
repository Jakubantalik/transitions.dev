# To-do reorder

## When to use

Sortable lists: to-do items, playlist tracks, board columns, settings rows. The dragged row lifts and follows the pointer exactly while the rows it passes slide one slot aside, so the gap it will land in is always visible.

The DOM order changes only when the drop finishes, and the inline transforms are cleared in the same frame, so the reorder itself is never seen. Rows must be positioned or the dragged row passes behind its later siblings.

## HTML usage

```html
<ul class="t-reorder">
  <li class="t-reorder-item">
    <span class="t-reorder-handle" aria-hidden="true">⠿</span>
    <span data-reorder-label>Plan introduction</span>
    <button type="button" data-reorder-move="-1" aria-label="Move Plan introduction up">↑</button>
    <button type="button" data-reorder-move="1" aria-label="Move Plan introduction down">↓</button>
  </li>
  <li class="t-reorder-item">
    <span class="t-reorder-handle" aria-hidden="true">⠿</span>
    <span data-reorder-label>Review examples</span>
    <button type="button" data-reorder-move="-1" aria-label="Move Review examples up">↑</button>
    <button type="button" data-reorder-move="1" aria-label="Move Review examples down">↓</button>
  </li>
</ul>
<p data-reorder-status role="status"></p>
```

Drag the handle or use the native move buttons with a click, tap,
Enter or Space. Keep each button name tied to its item. A polite
status announces the new position; focus stays on the move button.
Style your rows and buttons as part of your layout; keep a visible
focus indicator. The status element is optional.

For the drag motion, use equally tall rows. The dragged row follows
the pointer; neighboring rows open a slot. Drop commits after the
settle, or immediately under reduced motion. Cancel keeps the old order.

Rows must be positioned (`position: relative`), or the dragged row's
z-index has no effect.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--reorder-shift` | `220ms` | sourced from `--p37-shift-dur` |
| `--reorder-lift-dur` | `180ms` | sourced from `--p37-lift-dur` |
| `--reorder-drop` | `260ms` | sourced from `--p37-drop-dur` |
| `--reorder-lift` | `1.02` | sourced from `--p37-lift` |
| `--reorder-tilt` | `0.6deg` | sourced from `--p37-tilt` |
| `--reorder-gap` | `6px` | sourced from `--p37-gap` |
| `--reorder-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p37-ease` |
| `--reorder-drop-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p37-drop-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once — every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --reorder-shift: 220ms;
  --reorder-lift-dur: 180ms;
  --reorder-drop: 260ms;
  --reorder-lift: 1.02;
  --reorder-tilt: 0.6deg;
  --reorder-gap: 6px;
  --reorder-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --reorder-drop-ease: cubic-bezier(0.22, 1, 0.36, 1);
}
```

## CSS

```css
.t-reorder {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--reorder-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}
/* Positioned, or the z-index below is ignored and a row dragged
   downwards passes behind its later siblings. */
.t-reorder-item {
  position: relative;
  z-index: 0;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  transform: translateY(0) scale(1) rotate(0deg);
  transition:
    transform var(--reorder-shift) var(--reorder-ease),
    box-shadow var(--reorder-lift-dur) var(--reorder-ease);
  will-change: transform;
}
.t-reorder-item:has(.t-reorder-handle) {
  cursor: auto;
  touch-action: auto;
  user-select: auto;
  -webkit-user-select: auto;
}
.t-reorder-handle {
  display: inline-grid;
  place-items: center;
  min-inline-size: 24px;
  min-block-size: 24px;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}
.t-reorder-item.is-dragging .t-reorder-handle { cursor: grabbing; }
.t-reorder-item [aria-disabled="true"] { opacity: 0.55; }
/* The row under the pointer is off the flow's clock entirely, so it
   tracks the finger 1:1 instead of easing behind it. */
.t-reorder-item.is-dragging {
  z-index: 2;
  cursor: grabbing;
  transform:
    translateY(var(--dy, 0px))
    scale(var(--reorder-lift))
    rotate(var(--reorder-tilt));
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
  transition: box-shadow var(--reorder-lift-dur) var(--reorder-ease);
}
.t-reorder-item.is-settling {
  z-index: 2;
  animation: t-reorder-land var(--reorder-drop) var(--reorder-drop-ease) forwards;
}
@keyframes t-reorder-land {
  from {
    transform:
      translateY(var(--dy, 0px))
      scale(var(--reorder-lift))
      rotate(var(--reorder-tilt));
  }
  to { transform: translateY(var(--rest, 0px)) scale(1) rotate(0deg); }
}

@media (prefers-reduced-motion: reduce) {
  .t-reorder-item { transition: none !important; animation: none !important; }
}
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required — keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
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
```


# To-do reorder

> Drag a row and the list opens a slot.

- Page: https://transitions.dev/transitions/to-do-reorder/
- Live demo: https://transitions.dev/detail.html?t=to-do-reorder
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — To-do reorder */

/*
  Usage:
    <ul class="t-reorder">
      <li class="t-reorder-item">…</li>
      <li class="t-reorder-item">…</li>
    </ul>

  Driven by pointer events (script below). While a row is held it
  carries `.is-dragging` and a --dy of the pointer's travel; the rows
  it passes take a transform of exactly one slot. On release the row
  gets `.is-settling` and a --rest of the distance to its new slot.

  The DOM order only changes when the settle ends, and the inline
  transforms are cleared in the same frame, so the reorder itself is
  never visible.

  Rows must be positioned (`position: relative`), or the z-index on
  the dragged row is ignored and a row dragged downwards passes
  behind its later siblings.
*/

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

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — To-do reorder (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useRef } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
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
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p37")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p37";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-reorder / .t-reorder-item).
// The dragged row rides a transform and the rows it passes take one
// slot of offset; the array only changes when the settle ends.
export function Reorder({ items = ["First", "Second", "Third"] }) {
  const listRef = useRef(null);
  const drag = useRef(null);

  const slot = () => {
    const list = listRef.current;
    const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
    return list.children[0].getBoundingClientRect().height + gap;
  };

  const onPointerDown = (e) => {
    const item = e.target.closest(".t-reorder-item");
    if (!item || e.button !== 0) return;
    const rows = Array.from(listRef.current.children);
    drag.current = {
      item,
      rows,
      from: rows.indexOf(item),
      to: rows.indexOf(item),
      startY: e.clientY,
      step: slot(),
    };
    // Throws for a pointer the element never saw; the drag works without it.
    try { item.setPointerCapture(e.pointerId); } catch {}
    item.classList.add("is-dragging");
    item.style.setProperty("--dy", "0px");
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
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
  };

  const onPointerUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const rest = (d.to - d.from) * d.step;
    d.item.classList.remove("is-dragging");
    d.item.style.setProperty("--rest", rest + "px");
    d.item.classList.add("is-settling");
    const drop = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--reorder-drop")
    ) || 260;
    window.setTimeout(() => {
      const ref = d.rows[d.to > d.from ? d.to + 1 : d.to];
      listRef.current.insertBefore(d.item, ref || null);
      d.rows.forEach((row) => {
        row.style.transition = "none";
        row.style.transform = "";
        row.style.removeProperty("--dy");
        row.style.removeProperty("--rest");
      });
      d.item.classList.remove("is-settling");
      void listRef.current.offsetHeight;
      d.rows.forEach((row) => { row.style.transition = ""; });
    }, drop);
  };

  return (
    <ul
      className="t-reorder"
      ref={listRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {items.map((label) => (
        <li className="t-reorder-item" key={label}>{label}</li>
      ))}
    </ul>
  );
}
```

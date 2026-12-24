# Drawer / sheet

> Slides from its edge, drag to dismiss.

- Page: https://transitions.dev/transitions/drawer-sheet/
- Live demo: https://transitions.dev/detail.html?t=drawer-sheet
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Drawer / sheet */

/*
  Usage:
    <div class="t-sheet" data-state="closed" data-side="bottom">
      <div class="t-sheet-overlay"></div>
      <div class="t-sheet-panel" role="dialog" aria-label="Edit profile" tabindex="-1">
        <div class="t-sheet-handle"></div>
        <!-- your content -->
      </div>
    </div>

  State: data-state="open" / "closed" on .t-sheet (the attribute
  Radix Dialog sets). data-side="bottom" or "right" picks the edge.

  The panel slides from its edge on the open clock and leaves on the
  shorter close clock; the overlay fades on the same clocks. Visibility
  flips only after the close slide, so a closed panel cannot take focus.

  Drag to dismiss: while held the panel carries `.is-dragging`, which
  drops the transition so it follows the pointer exactly. On release
  it closes when dragged past --sheet-threshold percent of its size or
  flicked faster than 0.6px/ms, otherwise it springs back.
*/

:root {
  --sheet-open-dur: 400ms;
  --sheet-close-dur: 250ms;
  --sheet-open-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sheet-close-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sheet-threshold: 30;
}

.t-sheet-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(10, 10, 12, 0.28);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--sheet-close-dur) var(--sheet-close-ease);
}
.t-sheet[data-state="open"] .t-sheet-overlay {
  opacity: 1;
  pointer-events: auto;
  transition: opacity var(--sheet-open-dur) var(--sheet-open-ease);
}
/* Closing: slide out, then hide once the slide is done. */
.t-sheet-panel {
  position: fixed;
  z-index: 51;
  background: #fff;
  border-radius: 16px;
  touch-action: none;
  user-select: none;
  cursor: grab;
  outline: none;
  visibility: hidden;
  transition:
    translate var(--sheet-close-dur) var(--sheet-close-ease),
    visibility 0s linear var(--sheet-close-dur);
}
.t-sheet[data-side="bottom"] .t-sheet-panel {
  left: 8px;
  right: 8px;
  bottom: 8px;
  translate: 0 calc(100% + 16px);
}
.t-sheet[data-side="right"] .t-sheet-panel {
  top: 8px;
  bottom: 8px;
  right: 8px;
  translate: calc(100% + 16px) 0;
}
.t-sheet[data-state="open"] .t-sheet-panel {
  translate: 0 0;
  visibility: visible;
  transition:
    translate var(--sheet-open-dur) var(--sheet-open-ease),
    visibility 0s;
}
/* Held: no transition, or the panel lags the finger. */
.t-sheet-panel.is-dragging { transition: none !important; cursor: grabbing; }
.t-sheet-handle {
  width: 36px;
  height: 4px;
  margin: 0 auto;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.14);
}
.t-sheet[data-side="right"] .t-sheet-handle { display: none; }

/* Reduced motion: the panel appears and leaves in place, the
   overlay keeps its fade. */
@media (prefers-reduced-motion: reduce) {
  .t-sheet-panel,
  .t-sheet[data-state="open"] .t-sheet-panel { transition: none; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Drawer / sheet (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useEffect, useRef } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --sheet-open-dur: 400ms;
  --sheet-close-dur: 250ms;
  --sheet-open-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sheet-close-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sheet-threshold: 30;
}

.t-sheet-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(10, 10, 12, 0.28);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--sheet-close-dur) var(--sheet-close-ease);
}
.t-sheet[data-state="open"] .t-sheet-overlay {
  opacity: 1;
  pointer-events: auto;
  transition: opacity var(--sheet-open-dur) var(--sheet-open-ease);
}
/* Closing: slide out, then hide once the slide is done. */
.t-sheet-panel {
  position: fixed;
  z-index: 51;
  background: #fff;
  border-radius: 16px;
  touch-action: none;
  user-select: none;
  cursor: grab;
  outline: none;
  visibility: hidden;
  transition:
    translate var(--sheet-close-dur) var(--sheet-close-ease),
    visibility 0s linear var(--sheet-close-dur);
}
.t-sheet[data-side="bottom"] .t-sheet-panel {
  left: 8px;
  right: 8px;
  bottom: 8px;
  translate: 0 calc(100% + 16px);
}
.t-sheet[data-side="right"] .t-sheet-panel {
  top: 8px;
  bottom: 8px;
  right: 8px;
  translate: calc(100% + 16px) 0;
}
.t-sheet[data-state="open"] .t-sheet-panel {
  translate: 0 0;
  visibility: visible;
  transition:
    translate var(--sheet-open-dur) var(--sheet-open-ease),
    visibility 0s;
}
/* Held: no transition, or the panel lags the finger. */
.t-sheet-panel.is-dragging { transition: none !important; cursor: grabbing; }
.t-sheet-handle {
  width: 36px;
  height: 4px;
  margin: 0 auto;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.14);
}
.t-sheet[data-side="right"] .t-sheet-handle { display: none; }

/* Reduced motion: the panel appears and leaves in place, the
   overlay keeps its fade. */
@media (prefers-reduced-motion: reduce) {
  .t-sheet-panel,
  .t-sheet[data-state="open"] .t-sheet-panel { transition: none; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p44")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p44";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-sheet …).
// Controlled: pass open and onOpenChange. The panel slides from its edge;
// while dragged it follows the pointer with no transition, and on release
// it closes past --sheet-threshold (or on a quick flick) or springs back.
//
//   const [open, setOpen] = useState(false);
//   <button onClick={() => setOpen(true)}>Open sheet</button>
//   <Sheet open={open} onOpenChange={setOpen} label="Edit profile">…</Sheet>
export function Sheet({ open, onOpenChange, side = "bottom", label = "Sheet", children }) {
  const panel = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    if (open) panel.current?.focus({ preventScroll: true });
  }, [open]);

  const threshold = () =>
    parseFloat(getComputedStyle(panel.current).getPropertyValue("--sheet-threshold")) || 30;

  const down = (e) => {
    if (!open || e.target.closest("button, a, input, textarea, select")) return;
    const el = panel.current;
    const bottom = side === "bottom";
    drag.current = {
      bottom,
      start: bottom ? e.clientY : e.clientX,
      t: performance.now(),
      d: 0,
      size: bottom ? el.offsetHeight : el.offsetWidth,
    };
    try { el.setPointerCapture(e.pointerId); } catch {}
    el.classList.add("is-dragging");
  };

  const move = (e) => {
    const g = drag.current;
    if (!g) return;
    let d = (g.bottom ? e.clientY : e.clientX) - g.start;
    if (d < 0) d *= 0.2; // rubber band past the open edge
    g.d = d;
    panel.current.style.translate = g.bottom ? `0 ${d}px` : `${d}px 0`;
  };

  const up = () => {
    const g = drag.current;
    if (!g) return;
    drag.current = null;
    const v = g.d / Math.max(1, performance.now() - g.t);
    const el = panel.current;
    el.classList.remove("is-dragging");
    el.style.translate = "";
    if (g.d > (g.size * threshold()) / 100 || v > 0.6) onOpenChange(false);
  };

  return (
    <div
      className="t-sheet"
      data-state={open ? "open" : "closed"}
      data-side={side}
      onKeyDown={(e) => { if (e.key === "Escape" && open) onOpenChange(false); }}
    >
      <div className="t-sheet-overlay" onClick={() => onOpenChange(false)} />
      <div
        ref={panel}
        className="t-sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <div className="t-sheet-handle" />
        {children}
      </div>
    </div>
  );
}
```

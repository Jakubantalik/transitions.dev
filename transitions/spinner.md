# Spinner

> Plain ring, quick fade in and out.

- Page: https://transitions.dev/transitions/spinner/
- Live demo: https://transitions.dev/detail.html?t=spinner
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Spinner */

/*
  Usage:
    <span class="t-spinner" role="status" aria-label="Loading" data-state="visible">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle class="t-spinner-track" cx="12" cy="12" r="9" stroke-width="2.5"/>
        <circle class="t-spinner-arc" cx="12" cy="12" r="9" pathLength="100"
                stroke-width="2.5" stroke-linecap="round" transform="rotate(-90 12 12)"/>
      </svg>
    </span>

  State: data-state="visible" / "hidden" on .t-spinner. It fades and
  scales in on --spinner-in-dur and leaves on the shorter
  --spinner-out-dur, so it never lingers after the result arrives.

  pathLength="100" makes --spinner-arc a percent of the ring. The
  ring takes currentColor; the track is the same colour, fainter.
*/

:root {
  --spinner-cycle: 700ms;
  --spinner-arc: 28;
  --spinner-in-dur: 150ms;
  --spinner-out-dur: 100ms;
  --spinner-scale-from: 0.8;
  --spinner-ease: ease-out;
}

.t-spinner {
  display: inline-grid;
  place-items: center;
  transition:
    opacity var(--spinner-in-dur) var(--spinner-ease),
    scale var(--spinner-in-dur) var(--spinner-ease);
}
/* Leaving: same properties on the shorter clock. */
.t-spinner[data-state="hidden"] {
  opacity: 0;
  scale: var(--spinner-scale-from);
  transition-duration: var(--spinner-out-dur);
}
.t-spinner svg {
  display: block;
  animation: t-spinner-spin var(--spinner-cycle) linear infinite;
}
.t-spinner-track { stroke: currentColor; stroke-opacity: 0.15; }
.t-spinner-arc {
  stroke: currentColor;
  stroke-dasharray: var(--spinner-arc) 100;
}
@keyframes t-spinner-spin { to { rotate: 360deg; } }

/* Reduced motion: keep the rotation (the only sign of work) and
   the fade; drop the scale. */
@media (prefers-reduced-motion: reduce) {
  .t-spinner,
  .t-spinner[data-state="hidden"] { scale: 1; transition-property: opacity; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Spinner (React, self-contained)
// Drop into any React project — no extra CSS file needed.

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --spinner-cycle: 700ms;
  --spinner-arc: 28;
  --spinner-in-dur: 150ms;
  --spinner-out-dur: 100ms;
  --spinner-scale-from: 0.8;
  --spinner-ease: ease-out;
}

.t-spinner {
  display: inline-grid;
  place-items: center;
  transition:
    opacity var(--spinner-in-dur) var(--spinner-ease),
    scale var(--spinner-in-dur) var(--spinner-ease);
}
/* Leaving: same properties on the shorter clock. */
.t-spinner[data-state="hidden"] {
  opacity: 0;
  scale: var(--spinner-scale-from);
  transition-duration: var(--spinner-out-dur);
}
.t-spinner svg {
  display: block;
  animation: t-spinner-spin var(--spinner-cycle) linear infinite;
}
.t-spinner-track { stroke: currentColor; stroke-opacity: 0.15; }
.t-spinner-arc {
  stroke: currentColor;
  stroke-dasharray: var(--spinner-arc) 100;
}
@keyframes t-spinner-spin { to { rotate: 360deg; } }

/* Reduced motion: keep the rotation (the only sign of work) and
   the fade; drop the scale. */
@media (prefers-reduced-motion: reduce) {
  .t-spinner,
  .t-spinner[data-state="hidden"] { scale: 1; transition-property: opacity; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p46")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p46";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-spinner …).
// Keep it mounted and flip visible: it fades and scales in on the in
// clock and leaves on the shorter out clock. The ring takes currentColor.
export function Spinner({ visible = true, size = 20, label = "Loading" }) {
  return (
    <span
      className="t-spinner"
      role="status"
      aria-label={label}
      aria-hidden={visible ? undefined : true}
      data-state={visible ? "visible" : "hidden"}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle className="t-spinner-track" cx="12" cy="12" r="9" strokeWidth="2.5" />
        <circle
          className="t-spinner-arc"
          cx="12"
          cy="12"
          r="9"
          pathLength="100"
          strokeWidth="2.5"
          strokeLinecap="round"
          transform="rotate(-90 12 12)"
        />
      </svg>
    </span>
  );
}
```

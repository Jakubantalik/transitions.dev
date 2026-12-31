# Button press and hover

> Dips on press, hover fades in fast, out slow.

- Page: https://transitions.dev/transitions/button-press-and-hover/
- Live demo: https://transitions.dev/detail.html?t=button-press-and-hover
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Button press and hover */

/*
  Usage:
    <button class="t-press">Continue</button>
    <button class="t-press t-press--icon" aria-label="Add">…</button>

  Pure CSS, no state to manage. Press is quick (--press-dur) and the
  release a touch slower (--press-release) on a smooth-out curve, so
  the button dips under the finger and springs back. Icon-only buttons
  dip a little deeper because they are smaller.

  Hover colour comes in on --press-hover-in and leaves on the slower
  --press-hover-out. Put your hover background inside the
  (hover: hover) block below so touch screens never keep a stuck hover.

  iOS Safari only applies :active while a touch listener exists, so
  register one once:
    document.addEventListener("touchstart", () => {}, { passive: true });
*/

:root {
  --press-hover-in: 120ms;
  --press-hover-out: 200ms;
  --press-dur: 80ms;
  --press-release: 150ms;
  --press-scale: 0.97;
  --press-icon-scale: 0.95;
  --press-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.t-press {
  transition:
    scale var(--press-release) var(--press-ease),
    background-color var(--press-hover-out) ease,
    color var(--press-hover-out) ease;
}
@media (hover: hover) and (pointer: fine) {
  .t-press:hover {
    /* your hover background here */
    transition-duration: var(--press-release), var(--press-hover-in), var(--press-hover-in);
  }
}
.t-press:active {
  /* your pressed background here */
  scale: var(--press-scale);
  transition-duration: var(--press-dur), var(--press-hover-in), var(--press-hover-in);
}
.t-press--icon:active { scale: var(--press-icon-scale); }

@media (prefers-reduced-motion: reduce) {
  .t-press:active,
  .t-press--icon:active { scale: none; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Button press and hover (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useEffect } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --press-hover-in: 120ms;
  --press-hover-out: 200ms;
  --press-dur: 80ms;
  --press-release: 150ms;
  --press-scale: 0.97;
  --press-icon-scale: 0.95;
  --press-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.t-press {
  transition:
    scale var(--press-release) var(--press-ease),
    background-color var(--press-hover-out) ease,
    color var(--press-hover-out) ease;
}
@media (hover: hover) and (pointer: fine) {
  .t-press:hover {
    /* your hover background here */
    transition-duration: var(--press-release), var(--press-hover-in), var(--press-hover-in);
  }
}
.t-press:active {
  /* your pressed background here */
  scale: var(--press-scale);
  transition-duration: var(--press-dur), var(--press-hover-in), var(--press-hover-in);
}
.t-press--icon:active { scale: var(--press-icon-scale); }

@media (prefers-reduced-motion: reduce) {
  .t-press:active,
  .t-press--icon:active { scale: none; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p39")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p39";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-press …).
// Pure CSS motion: press dips quickly, release springs back a touch
// slower, hover colour comes in fast and leaves slow. Bring your own
// colours; the transition carries whatever background you set.
let touchReady = false;

export function PressButton({ icon = false, className = "", children, ...props }) {
  // iOS Safari only applies :active while a touch listener exists.
  useEffect(() => {
    if (touchReady) return;
    touchReady = true;
    document.addEventListener("touchstart", () => {}, { passive: true });
  }, []);

  return (
    <button
      type="button"
      className={["t-press", icon && "t-press--icon", className].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}
```

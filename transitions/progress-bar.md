# Progress bar

> Determinate steps plus an indeterminate sweep.

- Page: https://transitions.dev/transitions/progress-bar/
- Live demo: https://transitions.dev/detail.html?t=progress-bar
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Progress bar */

/*
  Usage:
    <div class="t-progress" role="progressbar" aria-label="Uploading"
         aria-valuemin="0" aria-valuemax="100" aria-valuenow="46">
      <div class="t-progress-fill" style="--value: 0.46"></div>
    </div>
    <div class="t-progress" role="progressbar" aria-label="Syncing">
      <div class="t-progress-sweep"></div>
    </div>

  Determinate: set --value (0 to 1) on .t-progress-fill. The fill is
  a full-width layer scaled on x from the left, so each step is one
  transform transition.

  Starting a new run: add `.is-reset`, set --value to 0, force a
  reflow (el.offsetWidth), then remove the class. The bar jumps back
  instead of draining.

  Indeterminate: .t-progress-sweep moves a 40% segment across the
  track on a loop, for work with no known end.
*/

:root {
  --progress-dur: 400ms;
  --progress-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --progress-cycle: 1400ms;
  --progress-sweep-ease: ease-in-out;
  --progress-h: 6px;
}

.t-progress {
  position: relative;
  height: var(--progress-h);
  border-radius: 99px;
  background: #e8e8ea;
  overflow: hidden;
}
.t-progress-fill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: #17181c;
  transform-origin: left center;
  scale: var(--value, 0) 1;
  transition: scale var(--progress-dur) var(--progress-ease);
}
/* A new run jumps back to 0 instead of draining. */
.t-progress-fill.is-reset { transition: none; }
.t-progress-sweep {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 40%;
  border-radius: inherit;
  background: #17181c;
  animation: t-progress-sweep var(--progress-cycle) var(--progress-sweep-ease) infinite;
}
@keyframes t-progress-sweep {
  from { translate: -100% 0; }
  to   { translate: 250% 0; }
}

/* Reduced motion: steps jump. The sweep stays, because it is the
   only sign the work is still running. */
@media (prefers-reduced-motion: reduce) {
  .t-progress-fill { transition: none; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Progress bar (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useLayoutEffect, useRef } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --progress-dur: 400ms;
  --progress-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --progress-cycle: 1400ms;
  --progress-sweep-ease: ease-in-out;
  --progress-h: 6px;
}

.t-progress {
  position: relative;
  height: var(--progress-h);
  border-radius: 99px;
  background: #e8e8ea;
  overflow: hidden;
}
.t-progress-fill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: #17181c;
  transform-origin: left center;
  scale: var(--value, 0) 1;
  transition: scale var(--progress-dur) var(--progress-ease);
}
/* A new run jumps back to 0 instead of draining. */
.t-progress-fill.is-reset { transition: none; }
.t-progress-sweep {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 40%;
  border-radius: inherit;
  background: #17181c;
  animation: t-progress-sweep var(--progress-cycle) var(--progress-sweep-ease) infinite;
}
@keyframes t-progress-sweep {
  from { translate: -100% 0; }
  to   { translate: 250% 0; }
}

/* Reduced motion: steps jump. The sweep stays, because it is the
   only sign the work is still running. */
@media (prefers-reduced-motion: reduce) {
  .t-progress-fill { transition: none; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p45")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p45";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-progress …).
// value: 0 to 1 for a determinate bar, null for the indeterminate sweep.
// Each change of value eases the fill forward with one scale transition;
// a drop back to 0 (a new run) jumps instead of draining.
export function ProgressBar({ value = null, label = "Progress" }) {
  const fill = useRef(null);
  const prev = useRef(value);

  useLayoutEffect(() => {
    const el = fill.current;
    if (!el) return;
    const reset = value === 0 && prev.current > 0;
    if (reset) el.classList.add("is-reset");
    el.style.setProperty("--value", String(value ?? 0));
    if (reset) {
      void el.offsetWidth; // commit the jump before the transition returns
      el.classList.remove("is-reset");
    }
    prev.current = value;
  }, [value]);

  const indeterminate = value == null;
  return (
    <div
      className="t-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={indeterminate ? undefined : 0}
      aria-valuemax={indeterminate ? undefined : 100}
      aria-valuenow={indeterminate ? undefined : Math.round(value * 100)}
    >
      {indeterminate ? (
        <div className="t-progress-sweep" />
      ) : (
        <div className="t-progress-fill" ref={fill} />
      )}
    </div>
  );
}
```

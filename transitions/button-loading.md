# Button loading

> Label to spinner to check, width locked.

- Page: https://transitions.dev/transitions/button-loading/
- Live demo: https://transitions.dev/detail.html?t=button-loading
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Button loading */

/*
  Usage:
    <button class="t-loading-btn" data-state="idle">
      <span class="t-loading-btn-label">Save changes</span>
      <span class="t-loading-btn-icon t-loading-btn-spin" aria-hidden="true"><svg>…spinner…</svg></span>
      <span class="t-loading-btn-icon t-loading-btn-done" aria-hidden="true"><svg>…check…</svg></span>
    </button>

  The label stays in the flow and sets the width; spinner and check
  are absolutely placed on top of it, so the button never resizes
  between states.

  States on data-state: idle → loading → done → idle. Every swap is the
  same cross-fade with a small scale (--loading-btn-scale-from) and blur.
  Set aria-busy="true" while the task runs.

  The JS holds the spinner back by --loading-btn-delay, so a task that
  finishes quickly goes straight to the check with no spinner at all.
  Once the spinner shows it stays at least --loading-btn-min, so it
  never flashes for one frame.
*/

:root {
  --loading-btn-swap: 200ms;
  --loading-btn-blur: 2px;
  --loading-btn-scale-from: 0.6;
  --loading-btn-spin: 700ms;
  --loading-btn-delay: 300ms;
  --loading-btn-min: 500ms;
  --loading-btn-ease: ease-in-out;
}

.t-loading-btn { position: relative; }
.t-loading-btn-label,
.t-loading-btn-icon {
  transition:
    opacity var(--loading-btn-swap) var(--loading-btn-ease),
    scale var(--loading-btn-swap) var(--loading-btn-ease),
    filter var(--loading-btn-swap) var(--loading-btn-ease);
}
.t-loading-btn-icon {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  opacity: 0;
  scale: var(--loading-btn-scale-from);
  filter: blur(var(--loading-btn-blur));
}
.t-loading-btn[data-state="loading"] .t-loading-btn-label,
.t-loading-btn[data-state="done"] .t-loading-btn-label {
  opacity: 0;
  scale: var(--loading-btn-scale-from);
  filter: blur(var(--loading-btn-blur));
}
.t-loading-btn[data-state="loading"] .t-loading-btn-spin,
.t-loading-btn[data-state="done"] .t-loading-btn-done {
  opacity: 1;
  scale: 1;
  filter: blur(0);
}
.t-loading-btn[aria-busy="true"] { cursor: progress; }
.t-loading-btn-spin svg { animation: t-loading-btn-spin var(--loading-btn-spin) linear infinite; }
@keyframes t-loading-btn-spin { to { rotate: 360deg; } }

/* Reduced motion keeps the cross-fade and the spin (the spin is the
   status itself) but drops the scale and blur. */
@media (prefers-reduced-motion: reduce) {
  .t-loading-btn-label,
  .t-loading-btn-icon { scale: none !important; filter: none !important; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Button loading (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useRef, useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --loading-btn-swap: 200ms;
  --loading-btn-blur: 2px;
  --loading-btn-scale-from: 0.6;
  --loading-btn-spin: 700ms;
  --loading-btn-delay: 300ms;
  --loading-btn-min: 500ms;
  --loading-btn-ease: ease-in-out;
}

.t-loading-btn { position: relative; }
.t-loading-btn-label,
.t-loading-btn-icon {
  transition:
    opacity var(--loading-btn-swap) var(--loading-btn-ease),
    scale var(--loading-btn-swap) var(--loading-btn-ease),
    filter var(--loading-btn-swap) var(--loading-btn-ease);
}
.t-loading-btn-icon {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  opacity: 0;
  scale: var(--loading-btn-scale-from);
  filter: blur(var(--loading-btn-blur));
}
.t-loading-btn[data-state="loading"] .t-loading-btn-label,
.t-loading-btn[data-state="done"] .t-loading-btn-label {
  opacity: 0;
  scale: var(--loading-btn-scale-from);
  filter: blur(var(--loading-btn-blur));
}
.t-loading-btn[data-state="loading"] .t-loading-btn-spin,
.t-loading-btn[data-state="done"] .t-loading-btn-done {
  opacity: 1;
  scale: 1;
  filter: blur(0);
}
.t-loading-btn[aria-busy="true"] { cursor: progress; }
.t-loading-btn-spin svg { animation: t-loading-btn-spin var(--loading-btn-spin) linear infinite; }
@keyframes t-loading-btn-spin { to { rotate: 360deg; } }

/* Reduced motion keeps the cross-fade and the spin (the spin is the
   status itself) but drops the scale and blur. */
@media (prefers-reduced-motion: reduce) {
  .t-loading-btn-label,
  .t-loading-btn-icon { scale: none !important; filter: none !important; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p40")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p40";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-loading-btn …).
// The label sets the width and the icons sit on top of it, so the button
// never resizes. The spinner waits --loading-btn-delay before showing
// and then stays at least --loading-btn-min, so it never flashes.
const DONE_HOLD = 1100;

const cssMs = (el, name, fallback) => {
  const v = parseFloat(getComputedStyle(el).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
};
const sleep = (t) => new Promise((r) => setTimeout(r, t));

// `action` is your async work; the default fakes a 1.4s save.
export function LoadingButton({ action = () => sleep(1400), children = "Save changes" }) {
  const ref = useRef(null);
  const running = useRef(false);
  const [state, setState] = useState("idle");
  const [busy, setBusy] = useState(false);

  const onClick = async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    const el = ref.current;

    let shownAt = null;
    const reveal = setTimeout(() => {
      setState("loading");
      shownAt = performance.now();
    }, cssMs(el, "--loading-btn-delay", 300));

    let ok = true;
    try {
      await action();
    } catch (err) {
      ok = false;
      console.error(err);
    }

    if (shownAt === null) clearTimeout(reveal);
    else {
      const left = cssMs(el, "--loading-btn-min", 500) - (performance.now() - shownAt);
      if (left > 0) await sleep(left);
    }
    setBusy(false);

    if (ok) {
      setState("done");
      await sleep(DONE_HOLD);
    }
    setState("idle");
    running.current = false;
  };

  return (
    <button
      ref={ref}
      type="button"
      className="t-loading-btn"
      data-state={state}
      aria-busy={busy || undefined}
      onClick={onClick}
    >
      <span className="t-loading-btn-label">{children}</span>
      <span className="t-loading-btn-icon t-loading-btn-spin" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="2.5" />
          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </span>
      <span className="t-loading-btn-icon t-loading-btn-done" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </span>
    </button>
  );
}
```

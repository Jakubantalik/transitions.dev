# Chip add and remove

> Blurs in and out, the gap follows.

- Page: https://transitions.dev/transitions/chip-add-and-remove/
- Live demo: https://transitions.dev/detail.html?t=chip-add-and-remove
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Chip add and remove */

/*
  Usage:
    <div class="t-chips">
      <div class="t-chip-wrap" data-state="open">
        <div class="t-chip-clip">
          <span class="t-chip">Design
            <button class="t-chip-x" aria-label="Remove Design">&times;</button>
          </span>
        </div>
      </div>
      <button class="t-chip-add">Add</button>
    </div>

  Each chip sits in .t-chip-wrap, whose width JS sets in px from a
  measure of .t-chip-clip (max-content). The gap then opens and
  closes on a plain width transition, with no wrapping mid-way.

  Add: insert the wrapper with data-state="closed" and width 0px,
  measure the clip, force a reflow, then set data-state="open" and
  the measured width. The chip fades, scales and unblurs in after
  a short delay, so the gap leads.

  Remove: pin the current width in px, reflow, then set
  data-state="closed" and width 0px. The chip fades out first and
  the gap folds after it. Drop the wrapper once
  --chips-exit + --chips-collapse has passed.
*/

:root {
  --chips-enter: 200ms;
  --chips-enter-delay: 40ms;
  --chips-exit: 100ms;
  --chips-collapse: 180ms;
  --chips-scale: 0.9;
  --chips-blur: 3px;
  --chips-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

/* One line that never wraps, so only the gap moves. */
.t-chips {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}
/* JS sets the width in px; the transition does the rest. */
.t-chip-wrap {
  flex: none;
  overflow: hidden;
  transition: width var(--chips-enter) var(--chips-ease);
}
/* Closing: the chip fades first, then the gap folds after it. */
.t-chip-wrap[data-state="closed"] {
  transition: width var(--chips-collapse) var(--chips-ease) var(--chips-exit);
}
/* The right padding is the gap between chips. */
.t-chip-clip {
  width: max-content;
  padding: 2px 5px 2px 1px;
}
.t-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 4px 0 10px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 1px 0 0 rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.06), 0 2px 3px 0 rgba(0, 0, 0, 0.04);
  white-space: nowrap;
  transition:
    opacity var(--chips-enter) var(--chips-ease) var(--chips-enter-delay),
    scale var(--chips-enter) var(--chips-ease) var(--chips-enter-delay),
    filter var(--chips-enter) var(--chips-ease) var(--chips-enter-delay);
}
.t-chip-wrap[data-state="closed"] .t-chip {
  opacity: 0;
  scale: var(--chips-scale);
  filter: blur(var(--chips-blur));
  transition:
    opacity var(--chips-exit) ease-out,
    scale var(--chips-exit) ease-out,
    filter var(--chips-exit) ease-out;
}
.t-chip-x {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
  transition: background-color 120ms ease;
}
.t-chip-x:hover { background: rgba(0, 0, 0, 0.04); }
.t-chip-add { flex: none; }

@media (prefers-reduced-motion: reduce) {
  .t-chip-wrap,
  .t-chip { transition: none !important; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Chip add and remove (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useLayoutEffect, useRef, useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --chips-enter: 200ms;
  --chips-enter-delay: 40ms;
  --chips-exit: 100ms;
  --chips-collapse: 180ms;
  --chips-scale: 0.9;
  --chips-blur: 3px;
  --chips-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

/* One line that never wraps, so only the gap moves. */
.t-chips {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}
/* JS sets the width in px; the transition does the rest. */
.t-chip-wrap {
  flex: none;
  overflow: hidden;
  transition: width var(--chips-enter) var(--chips-ease);
}
/* Closing: the chip fades first, then the gap folds after it. */
.t-chip-wrap[data-state="closed"] {
  transition: width var(--chips-collapse) var(--chips-ease) var(--chips-exit);
}
/* The right padding is the gap between chips. */
.t-chip-clip {
  width: max-content;
  padding: 2px 5px 2px 1px;
}
.t-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 4px 0 10px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 1px 0 0 rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.06), 0 2px 3px 0 rgba(0, 0, 0, 0.04);
  white-space: nowrap;
  transition:
    opacity var(--chips-enter) var(--chips-ease) var(--chips-enter-delay),
    scale var(--chips-enter) var(--chips-ease) var(--chips-enter-delay),
    filter var(--chips-enter) var(--chips-ease) var(--chips-enter-delay);
}
.t-chip-wrap[data-state="closed"] .t-chip {
  opacity: 0;
  scale: var(--chips-scale);
  filter: blur(var(--chips-blur));
  transition:
    opacity var(--chips-exit) ease-out,
    scale var(--chips-exit) ease-out,
    filter var(--chips-exit) ease-out;
}
.t-chip-x {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
  transition: background-color 120ms ease;
}
.t-chip-x:hover { background: rgba(0, 0, 0, 0.04); }
.t-chip-add { flex: none; }

@media (prefers-reduced-motion: reduce) {
  .t-chip-wrap,
  .t-chip { transition: none !important; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p47")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p47";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-chips ...).
// Each chip sits in a wrapper whose width is set in px from a measure,
// so the gap opens and closes on a plain width transition while the
// chip inside fades, scales and blurs.
const POOL = ["Vue", "Figma", "Motion", "Svelte"];

const ms = (name) =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;

let uid = 0;

function Chip({ label, enter, fits, onGone }) {
  const wrap = useRef(null);
  const clip = useRef(null);
  const [state, setState] = useState(enter ? "closed" : "open");
  const [width, setWidth] = useState(enter ? 0 : undefined);

  // Enter: mounted closed at 0px. Measure the chip (the clip is
  // max-content), then open to that width. Reading offsetWidth commits
  // the closed frame, so the browser has a start value to animate from.
  useLayoutEffect(() => {
    if (!enter) return;
    const full = clip.current.offsetWidth;
    if (!fits(full)) {
      onGone();
      return;
    }
    void wrap.current.offsetWidth;
    setState("open");
    setWidth(full);
  }, []);

  // Exit: pin the current width, then close to 0px. The chip fades
  // first and the gap folds after it.
  const remove = () => {
    if (state === "closed") return;
    const el = wrap.current;
    el.style.width = el.offsetWidth + "px";
    void el.offsetWidth;
    setState("closed");
    setWidth(0);
    setTimeout(onGone, ms("--chips-exit") + ms("--chips-collapse") + 40);
  };

  return (
    <div className="t-chip-wrap" data-state={state} ref={wrap} style={{ width }}>
      <div className="t-chip-clip" ref={clip}>
        <span className="t-chip">
          {label}
          <button type="button" className="t-chip-x" aria-label={"Remove " + label} onClick={remove}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </span>
      </div>
    </div>
  );
}

export function ChipList({ initial = ["Radix", "React", "CSS"], pool = POOL }) {
  const row = useRef(null);
  const add = useRef(null);
  const next = useRef(0);
  const [chips, setChips] = useState(() =>
    initial.map((label) => ({ id: ++uid, label, enter: false }))
  );

  // One line only: a new chip that would not fit is dropped before it
  // paints, so it is never seen.
  const fits = (full) => {
    let used = 0;
    row.current
      .querySelectorAll('.t-chip-wrap[data-state="open"]')
      .forEach((c) => { used += c.offsetWidth; });
    const ok = used + full + add.current.offsetWidth <= row.current.clientWidth;
    if (ok) next.current += 1;
    return ok;
  };

  const addOne = () => {
    const label = pool[next.current % pool.length];
    setChips((cs) => [...cs, { id: ++uid, label, enter: true }]);
  };
  const drop = (id) => setChips((cs) => cs.filter((c) => c.id !== id));

  return (
    <div className="t-chips" ref={row} style={{ width: 284 }}>
      {chips.map((c) => (
        <Chip key={c.id} label={c.label} enter={c.enter} fits={fits} onGone={() => drop(c.id)} />
      ))}
      <button type="button" className="t-chip-add" ref={add} onClick={addOne}>
        Add
      </button>
    </div>
  );
}
```

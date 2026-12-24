# Radio

> Fill, then the dot pops in.

- Page: https://transitions.dev/transitions/radio/
- Live demo: https://transitions.dev/detail.html?t=radio
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Radio */

/*
  Usage:
    <div class="t-radio-group" role="radiogroup" aria-label="Billing">
      <button class="t-radio" role="radio" data-state="checked" aria-checked="true">
        <span class="t-radio-circle"><span class="t-radio-dot"></span></span>
        Monthly
      </button>
      <button class="t-radio" role="radio" data-state="unchecked" aria-checked="false">
        <span class="t-radio-circle"><span class="t-radio-dot"></span></span>
        Yearly
      </button>
    </div>

  Set data-state="checked" on the chosen .t-radio and "unchecked" on
  the rest (the attribute Radix RadioGroup puts on each item).

  The circle fills first on a short clock, then the dot scales in
  with a small overshoot. The item being unchecked shrinks its dot
  quickly with no bounce, so only the new choice draws the eye.
*/

:root {
  --radio-fill-dur: 80ms;
  --radio-in-dur: 180ms;
  --radio-in-delay: 0ms;
  --radio-out-dur: 80ms;
  --radio-dot: 6px;
  --radio-ease: cubic-bezier(0.34, 1.36, 0.64, 1);
  --radio-fill-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.t-radio {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}
.t-radio-circle {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #fff;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.14);
  transition:
    background-color var(--radio-fill-dur) var(--radio-fill-ease),
    box-shadow var(--radio-fill-dur) var(--radio-fill-ease);
}
/* Unchecking: a quick shrink with no bounce. */
.t-radio-dot {
  width: var(--radio-dot);
  height: var(--radio-dot);
  border-radius: 50%;
  background: #fff;
  scale: 0;
  transition: scale var(--radio-out-dur) ease-out;
}
.t-radio[data-state="checked"] .t-radio-circle {
  background: #17181c;
  box-shadow: inset 0 0 0 1px #17181c;
}
/* Checking: the dot pops in on the overshoot ease, after the fill. */
.t-radio[data-state="checked"] .t-radio-dot {
  scale: 1;
  transition: scale var(--radio-in-dur) var(--radio-ease) var(--radio-in-delay);
}

@media (prefers-reduced-motion: reduce) {
  .t-radio-dot,
  .t-radio[data-state="checked"] .t-radio-dot { transition: none; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Radio (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useRef, useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --radio-fill-dur: 80ms;
  --radio-in-dur: 180ms;
  --radio-in-delay: 0ms;
  --radio-out-dur: 80ms;
  --radio-dot: 6px;
  --radio-ease: cubic-bezier(0.34, 1.36, 0.64, 1);
  --radio-fill-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.t-radio {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}
.t-radio-circle {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #fff;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.14);
  transition:
    background-color var(--radio-fill-dur) var(--radio-fill-ease),
    box-shadow var(--radio-fill-dur) var(--radio-fill-ease);
}
/* Unchecking: a quick shrink with no bounce. */
.t-radio-dot {
  width: var(--radio-dot);
  height: var(--radio-dot);
  border-radius: 50%;
  background: #fff;
  scale: 0;
  transition: scale var(--radio-out-dur) ease-out;
}
.t-radio[data-state="checked"] .t-radio-circle {
  background: #17181c;
  box-shadow: inset 0 0 0 1px #17181c;
}
/* Checking: the dot pops in on the overshoot ease, after the fill. */
.t-radio[data-state="checked"] .t-radio-dot {
  scale: 1;
  transition: scale var(--radio-in-dur) var(--radio-ease) var(--radio-in-delay);
}

@media (prefers-reduced-motion: reduce) {
  .t-radio-dot,
  .t-radio[data-state="checked"] .t-radio-dot { transition: none; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p43")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p43";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-radio …).
// data-state drives the motion: the circle fills, then the dot pops in.
// Only the checked item is in the tab order; arrow keys move the choice.
const OPTIONS = ["Monthly", "Yearly", "Lifetime"];

export function RadioGroup({ options = OPTIONS, defaultIndex = 0, label = "Billing", onChange }) {
  const [index, setIndex] = useState(defaultIndex);
  const items = useRef([]);

  const select = (i) => {
    setIndex(i);
    if (onChange) onChange(options[i], i);
  };

  const onKeyDown = (e) => {
    const d =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 :
      e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (index + d + options.length) % options.length;
    select(next);
    items.current[next]?.focus();
  };

  return (
    <div className="t-radio-group" role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((option, i) => {
        const on = i === index;
        return (
          <button
            key={option}
            ref={(el) => { items.current[i] = el; }}
            type="button"
            className="t-radio"
            role="radio"
            data-state={on ? "checked" : "unchecked"}
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => select(i)}
          >
            <span className="t-radio-circle">
              <span className="t-radio-dot" />
            </span>
            {option}
          </button>
        );
      })}
    </div>
  );
}
```

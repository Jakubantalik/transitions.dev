# Rating stars

> Stars pop in order, empty at once going down.

- Page: https://transitions.dev/transitions/rating-stars/
- Live demo: https://transitions.dev/detail.html?t=rating-stars
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Rating stars */

/*
  Usage:
    <div class="t-rating" role="group" aria-label="Rating">
      <button class="t-rating-star" data-state="off" aria-label="1 star">
        <svg viewBox="0 0 24 24" stroke-width="1.5"><path d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95z"/></svg>
      </button>
      <!-- four more stars -->
    </div>

  Each star carries data-state="on" or "off". On a click, the stars that
  switch on get `.is-pop` (remove, force a reflow, add, so it replays)
  and `--n`, their distance from the old value, which staggers the pops
  upwards by --rating-stagger. Stars that switch off drop to "off" at
  once: there is no stagger on the way down.

  The last star to switch on also gets a `<span class="t-rating-burst">`
  holding six `<i>` dots, each with an angle `--a` (30deg, 90deg, ...)
  and a reach `--d` (1 or 0.75). They start at the peak of the pop and
  fade as they drift out; remove the span when they are done.

  While hovering, `data-preview` on the empty stars up to the pointer
  tints them with --rating-preview.
*/

:root {
  --rating-hover-dur: 80ms;
  --rating-stagger: 40ms;
  --rating-pop-dur: 350ms;
  --rating-pop: 1.25;
  --rating-ease: cubic-bezier(0.34, 1.36, 0.64, 1);
  --rating-burst-dur: 1000ms;
  --rating-burst-dist: 13px;
  --rating-burst-size: 2.5px;
  --rating-on: #f6b23c;
  --rating-off: #e3e3e6;
  --rating-preview: #fad48e;
}

.t-rating { display: flex; gap: 2px; }
.t-rating-star {
  appearance: none;
  position: relative;
  border: 0;
  padding: 1px;
  background: none;
  color: var(--rating-off);
  cursor: pointer;
}
.t-rating-star svg { width: 20px; height: 20px; display: block; }
.t-rating-star svg path {
  fill: currentColor;
  stroke: currentColor;
  stroke-linejoin: round;
  transition:
    fill var(--rating-hover-dur) ease,
    stroke var(--rating-hover-dur) ease;
}
.t-rating-star[data-preview] { color: var(--rating-preview); }
.t-rating-star[data-state="on"] { color: var(--rating-on); }
/* Newly filled stars pop one after another from the old value up. */
.t-rating-star.is-pop svg {
  animation: t-rating-pop var(--rating-pop-dur) var(--rating-ease) both;
  animation-delay: calc(var(--n, 0) * var(--rating-stagger));
}
@keyframes t-rating-pop {
  0% { scale: 1; }
  40% { scale: var(--rating-pop); }
  100% { scale: 1; }
}
/* Six dots leave the last star at the peak of its pop. */
.t-rating-burst {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  pointer-events: none;
}
.t-rating-burst i {
  position: absolute;
  left: calc(var(--rating-burst-size) / -2);
  top: calc(var(--rating-burst-size) / -2);
  width: var(--rating-burst-size);
  height: var(--rating-burst-size);
  border-radius: 50%;
  background: var(--rating-on);
  opacity: 0;
  animation: t-rating-burst var(--rating-burst-dur) cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--n, 0) * var(--rating-stagger) + var(--rating-pop-dur) * 0.4);
}
@keyframes t-rating-burst {
  0% { opacity: 0; transform: rotate(var(--a)) translateY(-9px) scale(1); }
  20% { opacity: 0.8; }
  100% {
    opacity: 0;
    transform: rotate(var(--a)) translateY(calc(-9px - var(--rating-burst-dist) * var(--d))) scale(0.4);
  }
}

/* Reduced motion: stars still change colour, nothing pops or flies. */
@media (prefers-reduced-motion: reduce) {
  .t-rating-star.is-pop svg { animation: none; }
  .t-rating-burst { display: none; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Rating stars (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --rating-hover-dur: 80ms;
  --rating-stagger: 40ms;
  --rating-pop-dur: 350ms;
  --rating-pop: 1.25;
  --rating-ease: cubic-bezier(0.34, 1.36, 0.64, 1);
  --rating-burst-dur: 1000ms;
  --rating-burst-dist: 13px;
  --rating-burst-size: 2.5px;
  --rating-on: #f6b23c;
  --rating-off: #e3e3e6;
  --rating-preview: #fad48e;
}

.t-rating { display: flex; gap: 2px; }
.t-rating-star {
  appearance: none;
  position: relative;
  border: 0;
  padding: 1px;
  background: none;
  color: var(--rating-off);
  cursor: pointer;
}
.t-rating-star svg { width: 20px; height: 20px; display: block; }
.t-rating-star svg path {
  fill: currentColor;
  stroke: currentColor;
  stroke-linejoin: round;
  transition:
    fill var(--rating-hover-dur) ease,
    stroke var(--rating-hover-dur) ease;
}
.t-rating-star[data-preview] { color: var(--rating-preview); }
.t-rating-star[data-state="on"] { color: var(--rating-on); }
/* Newly filled stars pop one after another from the old value up. */
.t-rating-star.is-pop svg {
  animation: t-rating-pop var(--rating-pop-dur) var(--rating-ease) both;
  animation-delay: calc(var(--n, 0) * var(--rating-stagger));
}
@keyframes t-rating-pop {
  0% { scale: 1; }
  40% { scale: var(--rating-pop); }
  100% { scale: 1; }
}
/* Six dots leave the last star at the peak of its pop. */
.t-rating-burst {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  pointer-events: none;
}
.t-rating-burst i {
  position: absolute;
  left: calc(var(--rating-burst-size) / -2);
  top: calc(var(--rating-burst-size) / -2);
  width: var(--rating-burst-size);
  height: var(--rating-burst-size);
  border-radius: 50%;
  background: var(--rating-on);
  opacity: 0;
  animation: t-rating-burst var(--rating-burst-dur) cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--n, 0) * var(--rating-stagger) + var(--rating-pop-dur) * 0.4);
}
@keyframes t-rating-burst {
  0% { opacity: 0; transform: rotate(var(--a)) translateY(-9px) scale(1); }
  20% { opacity: 0.8; }
  100% {
    opacity: 0;
    transform: rotate(var(--a)) translateY(calc(-9px - var(--rating-burst-dist) * var(--d))) scale(0.4);
  }
}

/* Reduced motion: stars still change colour, nothing pops or flies. */
@media (prefers-reduced-motion: reduce) {
  .t-rating-star.is-pop svg { animation: none; }
  .t-rating-burst { display: none; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p52")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p52";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-rating …).
// Only the stars that switch on pop, staggered upwards from the old
// value, and the last of them sheds six dots. Going down empties the
// extra stars at once.
const STAR =
  "M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95z";

export function RatingStars({ count = 5, onChange }) {
  const [value, setValue] = useState(0);
  const [from, setFrom] = useState(0);
  const [hover, setHover] = useState(-1);
  // Bumped on every rise; keying the svg on it remounts it, which
  // replays the pop on stars that popped before.
  const [pop, setPop] = useState(0);

  const pick = (v) => {
    if (v > value) setPop((p) => p + 1);
    setFrom(value);
    setValue(v);
    setHover(-1);
    onChange?.(v);
  };

  return (
    <div className="t-rating" role="group" aria-label="Rating" onPointerLeave={() => setHover(-1)}>
      {Array.from({ length: count }, (_, i) => {
        const on = i < value;
        const popping = on && i >= from;
        return (
          <button
            key={i}
            type="button"
            className={"t-rating-star" + (popping ? " is-pop" : "")}
            data-state={on ? "on" : "off"}
            data-preview={!on && i <= hover ? "" : undefined}
            style={popping ? { "--n": i - from } : undefined}
            aria-label={`${i + 1} star${i ? "s" : ""}`}
            aria-pressed={i === value - 1}
            onClick={() => pick(i + 1)}
            onPointerEnter={() => setHover(i)}
          >
            <svg key={popping ? "pop" + pop : "rest"} viewBox="0 0 24 24" strokeWidth="1.5" aria-hidden="true">
              <path d={STAR} />
            </svg>
            {popping && i === value - 1 && (
              <span key={"burst" + pop} className="t-rating-burst" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5].map((k) => (
                  <i key={k} style={{ "--a": `${k * 60 + 30}deg`, "--d": k % 2 ? 0.75 : 1 }} />
                ))}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
```

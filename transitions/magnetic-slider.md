# Magnetic slider

> Release and the thumb flies to the nearest stop.

- Page: https://transitions.dev/transitions/magnetic-slider/
- Live demo: https://transitions.dev/detail.html?t=magnetic-slider
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Magnetic slider */

/*
  Usage:
    <div class="t-mslider" role="slider" tabindex="0"
         aria-valuemin="1" aria-valuemax="5" aria-valuenow="3">
      <div class="t-mslider-track">
        <span class="t-mslider-dots"></span>
        <span class="t-mslider-fill"></span>
        <span class="t-mslider-dots t-mslider-dots--on"></span>
      </div>
      <span class="t-mslider-thumb"></span>
    </div>

  Two layers move together: the thumb on a translate (--x) and the
  fill on a clip-path inset (--cut), both written from the same
  position, so they cannot drift apart.

  While held the slider carries `.is-grabbed`, which drops every
  transition so the thumb tracks the pointer exactly. On release it
  carries `.is-snapping` and one spring takes thumb and fill to the
  nearest stop, overshooting slightly: that overshoot is what makes
  the stops feel magnetic rather than merely marked.

  `.is-min` collapses the fill at the first stop, otherwise its
  rounded cap shows to the left of the thumb on an empty track.
*/

:root {
  --mslider-snap: 380ms;
  --mslider-grab: 180ms;
  --mslider-grab-scale: 1.06;
  --mslider-h: 32px;
  --mslider-thumb: 32px;
  --mslider-inset: 0px;
  --mslider-track: #e8e8ea;
  --mslider-fill: #17181c;
  --mslider-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --mslider-snap-ease: cubic-bezier(0.34, 1.45, 0.64, 1);
}

.t-mslider {
  position: relative;
  height: var(--mslider-h);
  touch-action: none;
  cursor: grab;
}
.t-mslider:active { cursor: grabbing; }
.t-mslider-track {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: var(--mslider-track);
  overflow: hidden;
}
/* The fill is a full-width layer the clip path eats into, so the
   rounded cap survives: animating width would squash it. Only the
   outer end is rounded, because the cut end sits under the thumb and
   a radius there shows as a notch when the thumb moves off it. */
.t-mslider-fill,
.t-mslider-dots--on {
  position: absolute;
  inset: 0;
  clip-path: inset(0 var(--cut, 50%) 0 0 round 999px 0 0 999px);
}
.t-mslider-fill { background: var(--mslider-fill); }
.t-mslider-thumb {
  position: absolute;
  top: 50%;
  left: var(--mslider-inset);
  width: var(--mslider-thumb);
  height: var(--mslider-thumb);
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12), 0 3px 8px rgba(0, 0, 0, 0.13);
  transform: translate(var(--x, 0px), -50%) scale(1);
  transition: transform var(--mslider-grab) var(--mslider-ease);
}
/* Held: no transition anywhere, or the thumb lags the finger. */
.t-mslider.is-grabbed .t-mslider-thumb {
  transform: translate(var(--x, 0px), -50%) scale(var(--mslider-grab-scale));
  transition: none;
}
.t-mslider.is-grabbed .t-mslider-fill,
.t-mslider.is-grabbed .t-mslider-dots--on { transition: none; }
/* Released: thumb and fill run the same spring to the stop. */
.t-mslider.is-snapping .t-mslider-thumb {
  transition: transform var(--mslider-snap) var(--mslider-snap-ease);
}
.t-mslider.is-snapping .t-mslider-fill,
.t-mslider.is-snapping .t-mslider-dots--on {
  transition: clip-path var(--mslider-snap) var(--mslider-snap-ease);
}
.t-mslider.is-min .t-mslider-fill,
.t-mslider.is-min .t-mslider-dots--on {
  clip-path: inset(0 100% 0 0 round 999px 0 0 999px);
}

@media (prefers-reduced-motion: reduce) {
  .t-mslider-thumb,
  .t-mslider-fill,
  .t-mslider-dots--on { transition: none !important; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Magnetic slider (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useEffect, useRef, useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --mslider-snap: 380ms;
  --mslider-grab: 180ms;
  --mslider-grab-scale: 1.06;
  --mslider-h: 32px;
  --mslider-thumb: 32px;
  --mslider-inset: 0px;
  --mslider-track: #e8e8ea;
  --mslider-fill: #17181c;
  --mslider-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --mslider-snap-ease: cubic-bezier(0.34, 1.45, 0.64, 1);
}

.t-mslider {
  position: relative;
  height: var(--mslider-h);
  touch-action: none;
  cursor: grab;
}
.t-mslider:active { cursor: grabbing; }
.t-mslider-track {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: var(--mslider-track);
  overflow: hidden;
}
/* The fill is a full-width layer the clip path eats into, so the
   rounded cap survives: animating width would squash it. Only the
   outer end is rounded, because the cut end sits under the thumb and
   a radius there shows as a notch when the thumb moves off it. */
.t-mslider-fill,
.t-mslider-dots--on {
  position: absolute;
  inset: 0;
  clip-path: inset(0 var(--cut, 50%) 0 0 round 999px 0 0 999px);
}
.t-mslider-fill { background: var(--mslider-fill); }
.t-mslider-thumb {
  position: absolute;
  top: 50%;
  left: var(--mslider-inset);
  width: var(--mslider-thumb);
  height: var(--mslider-thumb);
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12), 0 3px 8px rgba(0, 0, 0, 0.13);
  transform: translate(var(--x, 0px), -50%) scale(1);
  transition: transform var(--mslider-grab) var(--mslider-ease);
}
/* Held: no transition anywhere, or the thumb lags the finger. */
.t-mslider.is-grabbed .t-mslider-thumb {
  transform: translate(var(--x, 0px), -50%) scale(var(--mslider-grab-scale));
  transition: none;
}
.t-mslider.is-grabbed .t-mslider-fill,
.t-mslider.is-grabbed .t-mslider-dots--on { transition: none; }
/* Released: thumb and fill run the same spring to the stop. */
.t-mslider.is-snapping .t-mslider-thumb {
  transition: transform var(--mslider-snap) var(--mslider-snap-ease);
}
.t-mslider.is-snapping .t-mslider-fill,
.t-mslider.is-snapping .t-mslider-dots--on {
  transition: clip-path var(--mslider-snap) var(--mslider-snap-ease);
}
.t-mslider.is-min .t-mslider-fill,
.t-mslider.is-min .t-mslider-dots--on {
  clip-path: inset(0 100% 0 0 round 999px 0 0 999px);
}

@media (prefers-reduced-motion: reduce) {
  .t-mslider-thumb,
  .t-mslider-fill,
  .t-mslider-dots--on { transition: none !important; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p38")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p38";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-mslider …).
// Held: the thumb is the pointer. Released: one spring to the nearest
// stop, overshooting a little, which is what makes a stop feel magnetic.
const STOPS = ["Off", "Low", "Medium", "High", "Max"];

export function MagneticSlider({ stops = STOPS, defaultIndex = 2 }) {
  const ref = useRef(null);
  const [index, setIndex] = useState(defaultIndex);
  const dragging = useRef(false);
  const last = stops.length - 1;

  const px = (name) =>
    parseFloat(getComputedStyle(ref.current).getPropertyValue(name)) || 0;
  const travel = () =>
    ref.current.getBoundingClientRect().width - px("--mslider-thumb") - px("--mslider-inset") * 2;

  // One writer for both layers: the fill is cut to the thumb's centre
  // so the colour always ends under it.
  const paint = (ratio) => {
    const el = ref.current;
    const w = el.getBoundingClientRect().width;
    const x = travel() * ratio;
    const centre = px("--mslider-inset") + x + px("--mslider-thumb") / 2;
    el.style.setProperty("--x", x.toFixed(2) + "px");
    el.style.setProperty("--cut", (100 - (centre / w) * 100).toFixed(2) + "%");
    el.classList.toggle("is-min", ratio <= 0.0005);
  };

  const ratioFrom = (e) => {
    const r = ref.current.getBoundingClientRect();
    const x = e.clientX - r.left - px("--mslider-inset") - px("--mslider-thumb") / 2;
    return Math.max(0, Math.min(1, x / travel()));
  };

  useEffect(() => { paint(index / last); }, [index, last]);

  const down = (e) => {
    dragging.current = true;
    try { ref.current.setPointerCapture(e.pointerId); } catch {}
    ref.current.classList.remove("is-snapping");
    ref.current.classList.add("is-grabbed");
    paint(ratioFrom(e));
  };
  const move = (e) => { if (dragging.current) paint(ratioFrom(e)); };
  const up = (e) => {
    if (!dragging.current) return;
    dragging.current = false;
    ref.current.classList.remove("is-grabbed");
    ref.current.classList.add("is-snapping");
    setIndex(Math.round(ratioFrom(e) * last));
    const dur = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--mslider-snap")
    ) || 380;
    window.setTimeout(() => ref.current?.classList.remove("is-snapping"), dur + 40);
  };

  return (
    <div
      className="t-mslider"
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-valuemin={1}
      aria-valuemax={stops.length}
      aria-valuenow={index + 1}
      aria-valuetext={stops[index]}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <div className="t-mslider-track">
        <span className="t-mslider-fill" />
      </div>
      <span className="t-mslider-thumb" />
    </div>
  );
}
```

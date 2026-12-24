# Carousel

> Drag with momentum, the active dot stretches.

- Page: https://transitions.dev/transitions/carousel/
- Live demo: https://transitions.dev/detail.html?t=carousel
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Carousel */

/*
  Usage:
    <div class="t-carousel">
      <div class="t-carousel-view">
        <div class="t-carousel-track">
          <div class="t-carousel-slide">...</div>
          <div class="t-carousel-slide">...</div>
          <div class="t-carousel-slide">...</div>
        </div>
      </div>
      <button class="t-carousel-prev" aria-label="Previous slide"></button>
      <div class="t-carousel-dots">
        <button class="t-carousel-dot" data-active aria-label="Slide 1"></button>
        <button class="t-carousel-dot" aria-label="Slide 2"></button>
        <button class="t-carousel-dot" aria-label="Slide 3"></button>
      </div>
      <button class="t-carousel-next" aria-label="Next slide"></button>
    </div>

  The track rides one translate, --x, which JS sets to minus the
  index times (slide width + gap).

  While dragged, the track carries `.is-dragging`, which drops the
  transition so the slides follow the pointer exactly (at a third of
  the pointer past either end). On release, a drag past
  --carousel-swipe or a quick flick moves one slide; the transition
  comes back and eases the track there.

  The active dot carries data-active and stretches into a pill.
*/

:root {
  --carousel-dur: 400ms;
  --carousel-dot-dur: 250ms;
  --carousel-swipe: 40px;
  --carousel-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.t-carousel-view {
  overflow: hidden;
  touch-action: pan-y;
  cursor: grab;
  user-select: none;
}
.t-carousel-view.is-dragging { cursor: grabbing; }
.t-carousel-track {
  display: flex;
  gap: 12px;
  translate: var(--x, 0px) 0;
  transition: translate var(--carousel-dur) var(--carousel-ease);
}
/* Held: no transition, or the slides lag the finger. */
.t-carousel-track.is-dragging { transition: none; }
.t-carousel-slide { flex: 0 0 224px; }
.t-carousel-dots {
  display: flex;
  gap: 6px;
}
.t-carousel-dot {
  width: 6px;
  height: 6px;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.14);
  cursor: pointer;
  transition:
    width var(--carousel-dot-dur) var(--carousel-ease),
    background-color var(--carousel-dot-dur) ease;
}
.t-carousel-dot[data-active] {
  width: 18px;
  background: #17181c;
}

@media (prefers-reduced-motion: reduce) {
  .t-carousel-track,
  .t-carousel-dot { transition: none !important; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Carousel (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useEffect, useRef, useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --carousel-dur: 400ms;
  --carousel-dot-dur: 250ms;
  --carousel-swipe: 40px;
  --carousel-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.t-carousel-view {
  overflow: hidden;
  touch-action: pan-y;
  cursor: grab;
  user-select: none;
}
.t-carousel-view.is-dragging { cursor: grabbing; }
.t-carousel-track {
  display: flex;
  gap: 12px;
  translate: var(--x, 0px) 0;
  transition: translate var(--carousel-dur) var(--carousel-ease);
}
/* Held: no transition, or the slides lag the finger. */
.t-carousel-track.is-dragging { transition: none; }
.t-carousel-slide { flex: 0 0 224px; }
.t-carousel-dots {
  display: flex;
  gap: 6px;
}
.t-carousel-dot {
  width: 6px;
  height: 6px;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.14);
  cursor: pointer;
  transition:
    width var(--carousel-dot-dur) var(--carousel-ease),
    background-color var(--carousel-dot-dur) ease;
}
.t-carousel-dot[data-active] {
  width: 18px;
  background: #17181c;
}

@media (prefers-reduced-motion: reduce) {
  .t-carousel-track,
  .t-carousel-dot { transition: none !important; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p49")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p49";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-carousel ...).
// One translate (--x) on the track. Held: no transition, the slides are
// the pointer. Released: a drag past --carousel-swipe or a quick flick
// moves one slide and the transition eases the track there.
const SLIDES = [
  { title: "Dropdown", sub: "Opens from its trigger" },
  { title: "Modal", sub: "Scales in, dims the page" },
  { title: "Toast", sub: "Stacks from the corner" },
  { title: "Tabs", sub: "Indicator slides across" },
];

export function Carousel({ slides = SLIDES }) {
  const view = useRef(null);
  const track = useRef(null);
  const drag = useRef(null);
  const [index, setIndex] = useState(0);
  const last = slides.length - 1;

  // Slide width plus gap, read from layout so it follows the CSS.
  const step = () => {
    const first = track.current.children[0];
    const gap = parseFloat(getComputedStyle(track.current).columnGap) || 0;
    return first.getBoundingClientRect().width + gap;
  };
  const place = (i, dx = 0) =>
    track.current.style.setProperty("--x", -i * step() + dx + "px");

  // Written directly as well as through state: a release that lands on
  // the same slide must still ease back from the dragged offset.
  const go = (k) => {
    const i = Math.max(0, Math.min(last, k));
    place(i);
    setIndex(i);
  };

  useEffect(() => {
    const onResize = () => place(index);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [index]);

  const down = (e) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, t: performance.now(), dx: 0 };
    try { view.current.setPointerCapture(e.pointerId); } catch {}
    track.current.classList.add("is-dragging");
    view.current.classList.add("is-dragging");
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    let dx = e.clientX - d.x;
    // Past either end the track follows at a third of the pointer.
    if ((index === 0 && dx > 0) || (index === last && dx < 0)) dx *= 0.35;
    d.dx = dx;
    place(index, dx);
  };
  const up = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const v = d.dx / Math.max(1, performance.now() - d.t);
    const sw = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--carousel-swipe")
    ) || 40;
    track.current.classList.remove("is-dragging");
    view.current.classList.remove("is-dragging");
    go(d.dx < -sw || v < -0.5 ? index + 1 : d.dx > sw || v > 0.5 ? index - 1 : index);
  };

  return (
    <div className="t-carousel">
      <div
        className="t-carousel-view"
        ref={view}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <div className="t-carousel-track" ref={track}>
          {slides.map((s) => (
            <div className="t-carousel-slide" key={s.title}>
              <strong>{s.title}</strong>
              <span>{s.sub}</span>
            </div>
          ))}
        </div>
      </div>
      <button type="button" className="t-carousel-prev" aria-label="Previous slide" onClick={() => go(index - 1)}>
        Prev
      </button>
      <div className="t-carousel-dots">
        {slides.map((s, j) => (
          <button
            type="button"
            key={s.title}
            className="t-carousel-dot"
            aria-label={"Slide " + (j + 1)}
            aria-current={j === index ? "true" : undefined}
            data-active={j === index ? "" : undefined}
            onClick={() => go(j)}
          />
        ))}
      </div>
      <button type="button" className="t-carousel-next" aria-label="Next slide" onClick={() => go(index + 1)}>
        Next
      </button>
    </div>
  );
}
```

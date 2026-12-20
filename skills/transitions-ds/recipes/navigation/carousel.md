<!-- Generated from transitions-dev 49-carousel.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Carousel

## When to use

Carousels, slideshows, onboarding cards, featured items, testimonials: any row of slides you page through by dragging, arrows or dots. While held the track follows the pointer exactly, rubber-banding at either end; on release a drag past `--carousel-swipe` or a quick flick moves one slide, and the track eases there on the same curve the arrows and dots use. The active dot stretches into a pill.

The whole track rides one translate, so slides never reflow mid-move. For switching between full views use **page side-by-side** instead.

## HTML usage

```html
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
```

The track rides one translate, --x, which JS sets to minus the
index times (slide width + gap).

While dragged, the track carries `.is-dragging`, which drops the
transition so the slides follow the pointer exactly (at a third of
the pointer past either end). On release, a drag past
--carousel-swipe or a quick flick moves one slide; the transition
comes back and eases the track there.

The active dot carries data-active and stretches into a pill.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--carousel-dur` | `400ms` | sourced from `--p49-dur` |
| `--carousel-dot-dur` | `250ms` | sourced from `--p49-dot-dur` |
| `--carousel-swipe` | `40px` | sourced from `--p49-swipe` |
| `--carousel-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p49-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --carousel-dur: 400ms;
  --carousel-dot-dur: var(--motion-slide); /* 250ms */
  --carousel-swipe: 40px;
  --carousel-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
}
```

## CSS

```css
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

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Carousel. One translate (--x) on the track. Held: no transition, the
// slides are the pointer. Released: a drag past --carousel-swipe or a
// quick flick moves one slide and the transition eases the track there.
const root = document.querySelector(".t-carousel");
const view = root.querySelector(".t-carousel-view");
const track = root.querySelector(".t-carousel-track");
const dots = [...root.querySelectorAll(".t-carousel-dot")];
const N = track.children.length;
let i = 0;
let drag = null;

// Slide width plus gap, read from layout so it follows the CSS.
function step() {
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  return track.children[0].getBoundingClientRect().width + gap;
}

function go(k) {
  i = Math.max(0, Math.min(N - 1, k));
  track.style.setProperty("--x", -i * step() + "px");
  dots.forEach((d, j) => {
    d.toggleAttribute("data-active", j === i);
    if (j === i) d.setAttribute("aria-current", "true");
    else d.removeAttribute("aria-current");
  });
}

root.querySelector(".t-carousel-prev")?.addEventListener("click", () => go(i - 1));
root.querySelector(".t-carousel-next")?.addEventListener("click", () => go(i + 1));
dots.forEach((d, j) => d.addEventListener("click", () => go(j)));

view.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, t: performance.now(), dx: 0 };
  try { view.setPointerCapture(e.pointerId); } catch {}
  track.classList.add("is-dragging");
  view.classList.add("is-dragging");
});

view.addEventListener("pointermove", (e) => {
  if (!drag) return;
  let dx = e.clientX - drag.x;
  // Past either end the track follows at a third of the pointer.
  if ((i === 0 && dx > 0) || (i === N - 1 && dx < 0)) dx *= 0.35;
  drag.dx = dx;
  track.style.setProperty("--x", -i * step() + dx + "px");
});

function end() {
  if (!drag) return;
  const v = drag.dx / Math.max(1, performance.now() - drag.t);
  const swipe = parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue("--carousel-swipe")
  ) || 40;
  // Removing the class brings the transition back, so the go() below
  // eases from wherever the drag let go.
  track.classList.remove("is-dragging");
  view.classList.remove("is-dragging");
  go(drag.dx < -swipe || v < -0.5 ? i + 1 : drag.dx > swipe || v > 0.5 ? i - 1 : i);
  drag = null;
}
view.addEventListener("pointerup", end);
view.addEventListener("pointercancel", end);
addEventListener("resize", () => go(i));
```

## Design system notes

**Serves:** Carousel, image gallery, onboarding slides. **Category:** Navigation and disclosure.

### States and hooks

- `data-active` on the current slide and dot.

### Radix / shadcn

shadcn `<Carousel>` wraps Embla, which owns drag and snap: keep Embla for that and take the dot motion and the release ease from the recipe.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--carousel-dot-dur` | `--motion-slide` | `250ms` |
| `--carousel-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

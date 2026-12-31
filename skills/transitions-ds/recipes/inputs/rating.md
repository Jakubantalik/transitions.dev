<!-- Generated from transitions-dev 52-rating-stars.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Rating stars

## When to use

Star ratings: reviews, feedback prompts, recipe or product scores. Picking a higher rating pops only the stars that switch on, one short stagger apart from the old value upwards, and the last star to land sheds six small dots at the peak of its pop. Hovering tints the empty stars up to the pointer so the pick is previewed before the click.

Picking a lower rating empties the extra stars at once with no stagger: taking a score down should feel immediate, not ceremonial.

## HTML usage

```html
<div class="t-rating" role="group" aria-label="Rating">
  <button class="t-rating-star" data-state="off" aria-label="1 star">
    <svg viewBox="0 0 24 24" stroke-width="1.5"><path d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95z"/></svg>
  </button>
  <!-- four more stars -->
</div>
```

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

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--rating-hover-dur` | `80ms` | sourced from `--p52-hover-dur` |
| `--rating-stagger` | `40ms` | sourced from `--p52-stagger` |
| `--rating-pop-dur` | `350ms` | sourced from `--p52-pop-dur` |
| `--rating-pop` | `1.25` | sourced from `--p52-pop` |
| `--rating-ease` | `cubic-bezier(0.34, 1.36, 0.64, 1)` | sourced from `--p52-ease` |
| `--rating-burst-dur` | `1000ms` | sourced from `--p52-burst-dur` |
| `--rating-burst-dist` | `13px` | sourced from `--p52-burst-dist` |
| `--rating-burst-size` | `2.5px` | sourced from `--p52-burst-size` |
| `--rating-on` | `#f6b23c` | sourced from `--p52-on` |
| `--rating-off` | `#e3e3e6` | sourced from `--p52-off` |
| `--rating-preview` | `#fad48e` | sourced from `--p52-hover` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --rating-hover-dur: 80ms;
  --rating-stagger: 40ms;
  --rating-pop-dur: 350ms;
  --rating-pop: 1.25;
  --rating-ease: var(--motion-ease-pop); /* cubic-bezier(0.34, 1.36, 0.64, 1) */
  --rating-burst-dur: 1000ms;
  --rating-burst-dist: 13px;
  --rating-burst-size: 2.5px;
  --rating-on: #f6b23c;
  --rating-off: #e3e3e6;
  --rating-preview: #fad48e;
}
```

## CSS

```css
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

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Rating stars. Only the stars that switch on pop, staggered upwards from
// the old value; the last one sheds six dots. Going down empties stars
// at once.
const group = document.querySelector(".t-rating");
const stars = [...group.querySelectorAll(".t-rating-star")];
let value = 0;

const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

function burst(star) {
  const b = document.createElement("span");
  b.className = "t-rating-burst";
  b.setAttribute("aria-hidden", "true");
  b.innerHTML = [0, 1, 2, 3, 4, 5]
    .map((k) => `<i style="--a:${k * 60 + 30}deg;--d:${k % 2 ? 0.75 : 1}"></i>`)
    .join("");
  star.append(b);
  const life = ms("--rating-burst-dur", 1000) + ms("--rating-pop-dur", 350) + ms("--rating-stagger", 40) * 5 + 100;
  setTimeout(() => b.remove(), life);
}

function set(v) {
  stars.forEach((s, i) => {
    s.removeAttribute("data-preview");
    if (i < v && s.dataset.state === "off") {
      s.dataset.state = "on";
      s.style.setProperty("--n", i - value);
      // Remove, reflow, add: replays the pop on a star that popped before.
      s.classList.remove("is-pop");
      void s.offsetWidth;
      s.classList.add("is-pop");
      if (i === v - 1) burst(s);
    } else if (i >= v) {
      s.dataset.state = "off";
      s.classList.remove("is-pop");
    }
    s.setAttribute("aria-pressed", String(i === v - 1));
  });
  value = v;
}

stars.forEach((s, i) => {
  s.addEventListener("click", () => set(i + 1));
  // Hover previews the empty stars up to the pointer.
  s.addEventListener("pointerenter", () =>
    stars.forEach((x, j) => x.toggleAttribute("data-preview", j <= i && x.dataset.state === "off"))
  );
});
group.addEventListener("pointerleave", () =>
  stars.forEach((x) => x.removeAttribute("data-preview"))
);
```

## Design system notes

**Serves:** Rating, review stars, satisfaction score. **Category:** Inputs and forms.

### States and hooks

- `data-state="on|off"` per star, `data-preview` while hovering.
- Use a radio group underneath (one radio per star) so keyboard and screen readers work.

### Radix / shadcn

No Radix primitive: build it on `RadioGroup` and drive the stars from its value. Particles are decoration: they go away under reduced motion.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--rating-ease` | `--motion-ease-pop` | `cubic-bezier(0.34, 1.36, 0.64, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

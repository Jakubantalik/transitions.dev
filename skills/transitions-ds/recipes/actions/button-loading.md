<!-- Generated from transitions-dev 40-button-loading.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Button loading

## When to use

Buttons that start async work: save, submit, send, pay, invite. The label cross-fades out through a small scale and blur while a spinner fades in on top of it; when the work finishes the spinner swaps to a check, holds for about a second, and the label returns. The label keeps its place in the layout, so the button never resizes.

The spinner is held back by a short delay (300ms), so fast requests go straight to the check with no spinner flash, and once shown it stays at least 500ms. Set `aria-busy` while the task runs, and send a failed task back to the label rather than the check.

## HTML usage

```html
<button class="t-loading-btn" data-state="idle">
  <span class="t-loading-btn-label">Save changes</span>
  <span class="t-loading-btn-icon t-loading-btn-spin" aria-hidden="true"><svg>…spinner…</svg></span>
  <span class="t-loading-btn-icon t-loading-btn-done" aria-hidden="true"><svg>…check…</svg></span>
</button>
```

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

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--loading-btn-swap` | `200ms` | sourced from `--p40-dur` |
| `--loading-btn-blur` | `2px` | sourced from `--p40-blur` |
| `--loading-btn-scale-from` | `0.6` | sourced from `--p40-scale-from` |
| `--loading-btn-spin` | `700ms` | sourced from `--p40-spin` |
| `--loading-btn-delay` | `300ms` | sourced from `--p40-delay` |
| `--loading-btn-min` | `500ms` | sourced from `--p40-min` |
| `--loading-btn-ease` | `ease-in-out` | sourced from `--p40-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --loading-btn-swap: 200ms;
  --loading-btn-blur: var(--motion-blur-swap); /* 2px */
  --loading-btn-scale-from: 0.6;
  --loading-btn-spin: 700ms;
  --loading-btn-delay: var(--motion-feedback-delay); /* 300ms */
  --loading-btn-min: var(--motion-feedback-min); /* 500ms */
  --loading-btn-ease: var(--motion-ease-swap); /* ease-in-out */
}
```

## CSS

```css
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

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Button loading. Wrap any async work in runWithLoading(button, task).
// The spinner is held back by --loading-btn-delay, so a fast task goes
// straight to the check; once shown it stays at least --loading-btn-min
// so it never flashes. The check holds, then the label returns.
const DONE_HOLD = 1100;

const ms = (el, name, fallback) => {
  const v = parseFloat(getComputedStyle(el).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
};
const sleep = (t) => new Promise((r) => setTimeout(r, t));

async function runWithLoading(btn, task) {
  if (btn.getAttribute("aria-busy") === "true") return;
  btn.setAttribute("aria-busy", "true");

  let shownAt = null;
  const reveal = setTimeout(() => {
    btn.dataset.state = "loading";
    shownAt = performance.now();
  }, ms(btn, "--loading-btn-delay", 300));

  let ok = true;
  try {
    await task();
  } catch (err) {
    ok = false;
    console.error(err);
  }

  if (shownAt === null) clearTimeout(reveal);
  else {
    const left = ms(btn, "--loading-btn-min", 500) - (performance.now() - shownAt);
    if (left > 0) await sleep(left);
  }
  btn.removeAttribute("aria-busy");

  // A failed task goes back to the label; show your error elsewhere.
  if (!ok) {
    btn.dataset.state = "idle";
    return;
  }
  btn.dataset.state = "done";
  await sleep(DONE_HOLD);
  btn.dataset.state = "idle";
}

// Example: a save that takes about a second.
const btn = document.querySelector(".t-loading-btn");
btn.addEventListener("click", () => runWithLoading(btn, () => sleep(1400)));
```

## Design system notes

**Serves:** Button (async submit, save, pay). **Category:** Actions.

### States and hooks

- `data-state="idle|loading|done"` on the button, plus `aria-busy="true"` while loading.
- A failed task goes back to `idle`, never to `done`.

### Radix / shadcn

shadcn has no loading state: keep `data-state` on the `<Button>` and render the spinner and check spans inside it. With React, drive it from the mutation status (`isPending` maps to `loading` after the delay, `isSuccess` to `done`). The Pro `spinner-check-morph` is the richer variant.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--loading-btn-blur` | `--motion-blur-swap` | `2px` |
| `--loading-btn-delay` | `--motion-feedback-delay` | `300ms` |
| `--loading-btn-min` | `--motion-feedback-min` | `500ms` |
| `--loading-btn-ease` | `--motion-ease-swap` | `ease-in-out` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

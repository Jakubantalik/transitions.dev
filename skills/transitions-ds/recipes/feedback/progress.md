<!-- Generated from transitions-dev 45-progress-bar.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Progress bar

## When to use

Uploads, downloads, installs, multi-step jobs: anything with a known fraction done, plus an indeterminate bar for work with no measurable end. Each step eases the fill forward with one scale transition from the left edge, and a reset to 0 for the next run jumps instead of draining backwards. The indeterminate bar sweeps a 40% segment across the track on a loop.

Set `--value` (0 to 1) on the fill. Use a **spinner** for short waits inside a control, and **skeleton loader and reveal** when the shape of the coming content is known.

## HTML usage

```html
<div class="t-progress" role="progressbar" aria-label="Uploading"
     aria-valuemin="0" aria-valuemax="100" aria-valuenow="46">
  <div class="t-progress-fill" style="--value: 0.46"></div>
</div>
<div class="t-progress" role="progressbar" aria-label="Syncing">
  <div class="t-progress-sweep"></div>
</div>
```

Determinate: set --value (0 to 1) on .t-progress-fill. The fill is
a full-width layer scaled on x from the left, so each step is one
transform transition.

Starting a new run: add `.is-reset`, set --value to 0, force a
reflow (el.offsetWidth), then remove the class. The bar jumps back
instead of draining.

Indeterminate: .t-progress-sweep moves a 40% segment across the
track on a loop, for work with no known end.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--progress-dur` | `400ms` | sourced from `--p45-dur` |
| `--progress-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p45-ease` |
| `--progress-cycle` | `1400ms` | sourced from `--p45-cycle` |
| `--progress-sweep-ease` | `ease-in-out` | sourced from `--p45-indet-ease` |
| `--progress-h` | `6px` | sourced from `--p45-h` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --progress-dur: 400ms;
  --progress-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
  --progress-cycle: 1400ms;
  --progress-sweep-ease: ease-in-out;
  --progress-h: 6px;
}
```

## CSS

```css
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

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Progress bar. The fill is scaled on x from --value (0 to 1), so a step
// is one transform transition. Starting a new run should jump back to 0
// rather than drain, so the reset skips the transition for one frame.
const bar = document.querySelector(".t-progress");
const fill = bar.querySelector(".t-progress-fill");

function setProgress(v) {
  fill.style.setProperty("--value", String(v));
  bar.setAttribute("aria-valuenow", String(Math.round(v * 100)));
}

function resetProgress() {
  fill.classList.add("is-reset");
  setProgress(0);
  void fill.offsetWidth; // commit the jump while the transition is off
  fill.classList.remove("is-reset");
}

// Example: feed it real progress, e.g. from an upload.
// xhr.upload.onprogress = (e) => setProgress(e.loaded / e.total);
```

## Design system notes

**Serves:** Progress, upload bar, step progress. **Category:** Feedback and status.

### States and hooks

- `aria-valuenow` for determinate, no value for indeterminate.
- Radix `Progress.Root` sets `data-state="loading|complete|indeterminate"`.

### Radix / shadcn

shadcn `<Progress>` moves the indicator with `translateX`: keep that and give it the recipe's duration and ease. Never animate backwards on reset; jump to 0 with no transition.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--progress-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

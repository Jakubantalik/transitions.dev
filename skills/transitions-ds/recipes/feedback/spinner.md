<!-- Generated from transitions-dev 46-spinner.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Spinner

## When to use

Short waits inside or next to a control: a button submitting, a list refreshing, a panel loading. A plain ring with a partial arc spins at a steady linear speed. It fades and scales in quickly when work starts and leaves on an even shorter clock when it ends, so it never lingers after the result arrives.

Toggle `data-state` between `visible` and `hidden`, and keep the rotation under reduced motion: it is the only sign that work is happening. Use a **progress bar** when you know how much is done, and a **matrix dot loader** where a spinner would be too loud.

## HTML usage

```html
<span class="t-spinner" role="status" aria-label="Loading" data-state="visible">
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle class="t-spinner-track" cx="12" cy="12" r="9" stroke-width="2.5"/>
    <circle class="t-spinner-arc" cx="12" cy="12" r="9" pathLength="100"
            stroke-width="2.5" stroke-linecap="round" transform="rotate(-90 12 12)"/>
  </svg>
</span>
```

State: data-state="visible" / "hidden" on .t-spinner. It fades and
scales in on --spinner-in-dur and leaves on the shorter
--spinner-out-dur, so it never lingers after the result arrives.

pathLength="100" makes --spinner-arc a percent of the ring. The
ring takes currentColor; the track is the same colour, fainter.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--spinner-cycle` | `700ms` | sourced from `--p46-cycle` |
| `--spinner-arc` | `28` | sourced from `--p46-arc` |
| `--spinner-in-dur` | `150ms` | sourced from `--p46-in-dur` |
| `--spinner-out-dur` | `100ms` | sourced from `--p46-out-dur` |
| `--spinner-scale-from` | `0.8` | sourced from `--p46-scale-from` |
| `--spinner-ease` | `ease-out` | sourced from `--p46-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --spinner-cycle: 700ms;
  --spinner-arc: 28;
  --spinner-in-dur: var(--motion-indicator-in); /* 150ms */
  --spinner-out-dur: var(--motion-indicator-out); /* 100ms */
  --spinner-scale-from: 0.8;
  --spinner-ease: ease-out;
}
```

## CSS

```css
.t-spinner {
  display: inline-grid;
  place-items: center;
  transition:
    opacity var(--spinner-in-dur) var(--spinner-ease),
    scale var(--spinner-in-dur) var(--spinner-ease);
}
/* Leaving: same properties on the shorter clock. */
.t-spinner[data-state="hidden"] {
  opacity: 0;
  scale: var(--spinner-scale-from);
  transition-duration: var(--spinner-out-dur);
}
.t-spinner svg {
  display: block;
  animation: t-spinner-spin var(--spinner-cycle) linear infinite;
}
.t-spinner-track { stroke: currentColor; stroke-opacity: 0.15; }
.t-spinner-arc {
  stroke: currentColor;
  stroke-dasharray: var(--spinner-arc) 100;
}
@keyframes t-spinner-spin { to { rotate: 360deg; } }

/* Reduced motion: keep the rotation (the only sign of work) and
   the fade; drop the scale. */
@media (prefers-reduced-motion: reduce) {
  .t-spinner,
  .t-spinner[data-state="hidden"] { scale: 1; transition-property: opacity; }
}
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

None: pure CSS. Toggle the documented HTML attributes or class names from whatever already drives state in your app.

## Design system notes

**Serves:** Spinner, inline loading indicator. **Category:** Feedback and status.

### States and hooks

- `data-state="visible|hidden"`. Show only after the feedback delay; keep at least the minimum time.

### Radix / shadcn

Pair with `aria-busy` on the region that is loading, and a visually hidden `Loading` label on the spinner.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--spinner-in-dur` | `--motion-indicator-in` | `150ms` |
| `--spinner-out-dur` | `--motion-indicator-out` | `100ms` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

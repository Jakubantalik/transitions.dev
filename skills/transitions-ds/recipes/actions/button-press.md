<!-- Generated from transitions-dev 39-button-press-and-hover.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Button press and hover

## When to use

Every clickable button: primary and secondary actions, icon buttons, toolbar controls. The button scales down a hair on pointer down (80ms) and returns on a slightly slower smooth-out release (150ms), so it dips under the finger. Icon-only buttons dip a little deeper because they are smaller. Hover colour comes in on 120ms and leaves on 200ms.

Pure CSS, no state. Hover only applies inside `(hover: hover) and (pointer: fine)` so touch screens never keep a stuck hover, and iOS Safari needs one empty touch listener on the page before it applies `:active` at all.

## HTML usage

```html
<button class="t-press">Continue</button>
<button class="t-press t-press--icon" aria-label="Add">…</button>
```

Pure CSS, no state to manage. Press is quick (--press-dur) and the
release a touch slower (--press-release) on a smooth-out curve, so
the button dips under the finger and springs back. Icon-only buttons
dip a little deeper because they are smaller.

Hover colour comes in on --press-hover-in and leaves on the slower
--press-hover-out. Put your hover background inside the
(hover: hover) block below so touch screens never keep a stuck hover.

iOS Safari only applies :active while a touch listener exists, so
register one once:
  document.addEventListener("touchstart", () => {}, { passive: true });

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--press-hover-in` | `120ms` | sourced from `--p39-hover-in-dur` |
| `--press-hover-out` | `200ms` | sourced from `--p39-hover-out-dur` |
| `--press-dur` | `80ms` | sourced from `--p39-press-dur` |
| `--press-release` | `150ms` | sourced from `--p39-release-dur` |
| `--press-scale` | `0.97` | sourced from `--p39-press-scale` |
| `--press-icon-scale` | `0.95` | sourced from `--p39-icon-press-scale` |
| `--press-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p39-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --press-hover-in: var(--motion-hover-in); /* 120ms */
  --press-hover-out: var(--motion-hover-out); /* 200ms */
  --press-dur: var(--motion-press); /* 80ms */
  --press-release: var(--motion-release); /* 150ms */
  --press-scale: var(--motion-press-scale); /* 0.97 */
  --press-icon-scale: var(--motion-press-scale-icon); /* 0.95 */
  --press-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
}
```

## CSS

```css
.t-press {
  transition:
    scale var(--press-release) var(--press-ease),
    background-color var(--press-hover-out) ease,
    color var(--press-hover-out) ease;
}
@media (hover: hover) and (pointer: fine) {
  .t-press:hover {
    /* your hover background here */
    transition-duration: var(--press-release), var(--press-hover-in), var(--press-hover-in);
  }
}
.t-press:active {
  /* your pressed background here */
  scale: var(--press-scale);
  transition-duration: var(--press-dur), var(--press-hover-in), var(--press-hover-in);
}
.t-press--icon:active { scale: var(--press-icon-scale); }

@media (prefers-reduced-motion: reduce) {
  .t-press:active,
  .t-press--icon:active { scale: none; }
}
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

None: pure CSS. Toggle the documented HTML attributes or class names from whatever already drives state in your app.

## Design system notes

**Serves:** Button, IconButton, any pressable. **Category:** Actions.

### States and hooks

- Hover: `:hover` inside `@media (hover: hover)`, never on touch.
- Press: `:active`, or `data-pressed` (React Aria) when the press is driven from JS or the keyboard.
- Disabled: `:disabled, [data-disabled]` drops hover and press entirely; no transform, no transition.

### Radix / shadcn

shadcn `<Button>` renders a plain `<button>` (or `Slot` with `asChild`): add the `t-press` class in the `buttonVariants` base string so every variant gets it. Icon-size variants use the icon press scale.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--press-hover-in` | `--motion-hover-in` | `120ms` |
| `--press-hover-out` | `--motion-hover-out` | `200ms` |
| `--press-dur` | `--motion-press` | `80ms` |
| `--press-release` | `--motion-release` | `150ms` |
| `--press-scale` | `--motion-press-scale` | `0.97` |
| `--press-icon-scale` | `--motion-press-scale-icon` | `0.95` |
| `--press-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

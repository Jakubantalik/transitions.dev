<!-- Generated from transitions-dev 42-floating-label.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Floating label

## When to use

Text fields whose label sits inside the field: sign-up and sign-in forms, checkout, settings. On focus, or once there is a value, the label lifts and shrinks out of the way on a smooth-out curve (200ms) while the border firms up instantly. Below the field, the helper line swaps to a confirmation when the value is valid: the hint leaves up and the confirmation rises in, both through a small blur.

The lift is pure CSS: the input needs `placeholder=" "` and the label must follow it, so `:placeholder-shown` can tell an empty field from a filled one. JS only toggles `data-valid` on the field.

## HTML usage

```html
<div class="t-float-field">
  <input class="t-float-input" id="email" type="email" placeholder=" " />
  <label class="t-float-label" for="email">Email</label>
  <div class="t-float-help">
    <span class="t-float-hint">We never share it</span>
    <span class="t-float-ok">Looks good</span>
  </div>
</div>
```

The label rests inside the field and lifts and shrinks on focus or
once there is a value. Keep placeholder=" " (a single space) and the
label right after the input: :placeholder-shown is how the CSS tells
an empty field from a filled one. Give the input enough top padding
for the lifted label (the demo uses 20px on a 48px field).

Change the input border on :focus with no transition, so it firms up
at once while the label is still moving.

Toggle data-valid on .t-float-field when the value is valid: the hint
leaves up and the confirmation rises in, both through a small blur.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--float-dur` | `200ms` | sourced from `--p42-dur` |
| `--float-lift` | `-8px` | sourced from `--p42-lift` |
| `--float-scale` | `0.8` | sourced from `--p42-scale` |
| `--float-help-dur` | `150ms` | sourced from `--p42-help-dur` |
| `--float-help-distance` | `4px` | sourced from `--p42-help-distance` |
| `--float-help-blur` | `2px` | sourced from `--p42-help-blur` |
| `--float-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p42-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --float-dur: 200ms;
  --float-lift: -8px;
  --float-scale: 0.8;
  --float-help-dur: var(--motion-swap); /* 150ms */
  --float-help-distance: var(--motion-distance-enter); /* 4px */
  --float-help-blur: var(--motion-blur-swap); /* 2px */
  --float-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
}
```

## CSS

```css
.t-float-field { position: relative; }
.t-float-label {
  position: absolute;
  left: 16px;
  top: 16px;
  pointer-events: none;
  transform-origin: left top;
  transition:
    translate var(--float-dur) var(--float-ease),
    scale var(--float-dur) var(--float-ease),
    color var(--float-dur) var(--float-ease);
}
.t-float-field:focus-within .t-float-label,
.t-float-input:not(:placeholder-shown) + .t-float-label {
  /* your lifted label colour here */
  translate: 0 var(--float-lift);
  scale: var(--float-scale);
}

.t-float-help { position: relative; height: 16px; }
.t-float-help > span {
  position: absolute;
  left: 0;
  top: 0;
  white-space: nowrap;
  transition:
    opacity var(--float-help-dur) ease-in-out,
    translate var(--float-help-dur) ease-in-out,
    filter var(--float-help-dur) ease-in-out;
}
.t-float-ok {
  opacity: 0;
  translate: 0 var(--float-help-distance);
  filter: blur(var(--float-help-blur));
}
.t-float-field[data-valid] .t-float-hint {
  opacity: 0;
  translate: 0 calc(var(--float-help-distance) * -1);
  filter: blur(var(--float-help-blur));
}
.t-float-field[data-valid] .t-float-ok {
  opacity: 1;
  translate: 0 0;
  filter: blur(0);
}

/* Reduced motion: the label still moves out of the way, but at once;
   the helper lines only cross-fade in place. */
@media (prefers-reduced-motion: reduce) {
  .t-float-label { transition-property: color; }
  .t-float-help > span { translate: 0 0 !important; filter: none !important; }
}
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Floating label. The lift itself is pure CSS (:focus-within and
// :placeholder-shown); this only marks each field valid so its helper
// line swaps to the confirmation, and back when the value stops being
// valid. Email fields get a stricter check than the browser's own, which
// accepts "a@b" with no domain ending.
const EMAIL = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;

document.querySelectorAll(".t-float-field").forEach((field) => {
  const input = field.querySelector(".t-float-input");
  if (!input) return;
  const isValid = () =>
    input.type === "email"
      ? EMAIL.test(input.value)
      : input.value !== "" && input.checkValidity();
  input.addEventListener("input", () => {
    field.toggleAttribute("data-valid", isValid());
  });
});
```

## Design system notes

**Serves:** Input, Textarea, Select trigger with a label inside. **Category:** Inputs and forms.

### States and hooks

- Float on `:focus-within` or a non-empty value (`:not(:placeholder-shown)`).
- `data-valid` swaps the helper for the OK hint; Radix Form sets `data-valid` / `data-invalid` on the field.

### Radix / shadcn

shadcn `<Input>` has no floating label: wrap it in the field markup and keep `placeholder=" "` so `:placeholder-shown` works. Autofill: also float on `:autofill`.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--float-help-dur` | `--motion-swap` | `150ms` |
| `--float-help-distance` | `--motion-distance-enter` | `4px` |
| `--float-help-blur` | `--motion-blur-swap` | `2px` |
| `--float-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

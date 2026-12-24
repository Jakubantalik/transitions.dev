# Floating label

> Label lifts, border firms, helper swaps.

- Page: https://transitions.dev/transitions/floating-label/
- Live demo: https://transitions.dev/detail.html?t=floating-label
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Floating label */

/*
  Usage:
    <div class="t-float-field">
      <input class="t-float-input" id="email" type="email" placeholder=" " />
      <label class="t-float-label" for="email">Email</label>
      <div class="t-float-help">
        <span class="t-float-hint">We never share it</span>
        <span class="t-float-ok">Looks good</span>
      </div>
    </div>

  The label rests inside the field and lifts and shrinks on focus or
  once there is a value. Keep placeholder=" " (a single space) and the
  label right after the input: :placeholder-shown is how the CSS tells
  an empty field from a filled one. Give the input enough top padding
  for the lifted label (the demo uses 20px on a 48px field).

  Change the input border on :focus with no transition, so it firms up
  at once while the label is still moving.

  Toggle data-valid on .t-float-field when the value is valid: the hint
  leaves up and the confirmation rises in, both through a small blur.
*/

:root {
  --float-dur: 200ms;
  --float-lift: -8px;
  --float-scale: 0.8;
  --float-help-dur: 150ms;
  --float-help-distance: 4px;
  --float-help-blur: 2px;
  --float-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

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

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Floating label (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useId, useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --float-dur: 200ms;
  --float-lift: -8px;
  --float-scale: 0.8;
  --float-help-dur: 150ms;
  --float-help-distance: 4px;
  --float-help-blur: 2px;
  --float-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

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
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p42")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p42";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-float-field …).
// The label lift is pure CSS: placeholder=" " lets :placeholder-shown
// tell an empty field from a filled one. React only tracks validity so
// the helper line swaps to its confirmation.
const EMAIL = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;

export function FloatingLabelInput({
  label = "Email",
  type = "email",
  hint = "We never share it",
  ok = "Looks good",
  validate = (v) => EMAIL.test(v),
  ...props
}) {
  const id = useId();
  const [valid, setValid] = useState(false);

  return (
    <div className="t-float-field" data-valid={valid ? "" : undefined}>
      <input
        id={id}
        className="t-float-input"
        type={type}
        placeholder=" "
        autoComplete="off"
        spellCheck={false}
        onInput={(e) => setValid(validate(e.currentTarget.value))}
        {...props}
      />
      <label className="t-float-label" htmlFor={id}>{label}</label>
      <div className="t-float-help">
        <span className="t-float-hint">{hint}</span>
        <span className="t-float-ok">{ok}</span>
      </div>
    </div>
  );
}
```

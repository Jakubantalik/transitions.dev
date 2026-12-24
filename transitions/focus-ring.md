# Focus ring

> Tab through: keyboard only, no fade.

- Page: https://transitions.dev/transitions/focus-ring/
- Live demo: https://transitions.dev/detail.html?t=focus-ring
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Focus ring */

/*
  Usage:
    <button class="t-focus-ring">Button</button>
    <input class="t-focus-ring" placeholder="Input" />

  Add .t-focus-ring to any focusable control. The ring only shows for
  keyboard focus (:focus-visible), so a mouse click on a button shows
  nothing; text inputs always count as focus-visible, so they ring on
  click too.

  The ring appears and leaves instantly. It marks where you are, so it
  must never trail a fast Tab: keep outline out of every transition
  list on the control. The default offset of minus the width puts the
  ring exactly on the control's own edge, so nothing around it shifts.
  In dark mode use a lighter --focus-ring-color (the demo uses #a5a5a5).
*/

:root {
  --focus-ring-width: 1.5px;
  --focus-ring-offset: -1.5px;
  --focus-ring-color: #585858;
}

.t-focus-ring { outline: none; }
.t-focus-ring:focus-visible {
  outline: var(--focus-ring-width) solid var(--focus-ring-color);
  outline-offset: var(--focus-ring-offset);
}

/* Nothing moves here, so reduced motion needs no override. If the
   control has its own transition, list properties explicitly
   (never `all`) so outline stays instant. */
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Focus ring (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { forwardRef } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --focus-ring-width: 1.5px;
  --focus-ring-offset: -1.5px;
  --focus-ring-color: #585858;
}

.t-focus-ring { outline: none; }
.t-focus-ring:focus-visible {
  outline: var(--focus-ring-width) solid var(--focus-ring-color);
  outline-offset: var(--focus-ring-offset);
}

/* Nothing moves here, so reduced motion needs no override. If the
   control has its own transition, list properties explicitly
   (never `all`) so outline stays instant. */
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p41")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p41";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-focus-ring …).
// Keyboard-only ring through :focus-visible. It appears and leaves
// instantly, so never put outline in the control's transition list.
export const FocusRing = forwardRef(function FocusRing(
  { as: Tag = "button", className = "", ...props },
  ref
) {
  const extra = Tag === "button" && !props.type ? { type: "button" } : {};
  return (
    <Tag
      ref={ref}
      className={["t-focus-ring", className].filter(Boolean).join(" ")}
      {...extra}
      {...props}
    />
  );
});

// Usage:
//   <FocusRing>Button</FocusRing>
//   <FocusRing as="input" placeholder="Input" />
```

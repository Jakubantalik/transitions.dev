# Focus ring

## When to use

Every focusable control: buttons, inputs, links, icon buttons, menu items. The ring shows only for keyboard focus through `:focus-visible`, so mouse clicks on buttons stay clean while Tab users always see where they are. Text inputs count as focus-visible on click too.

The ring has no transition on purpose: it marks position, and a fading ring trails behind a fast Tab. Keep `outline` out of the control's transition list (never `transition: all`). The default offset of minus the ring width puts it exactly on the control's edge, so it never shifts the layout.

## HTML usage

```html
<button class="t-focus-ring">Button</button>
<input class="t-focus-ring" placeholder="Input" />
```

Add .t-focus-ring to any focusable control. The ring only shows for
keyboard focus (:focus-visible), so a mouse click on a button shows
nothing; text inputs always count as focus-visible, so they ring on
click too.

The ring appears and leaves instantly. It marks where you are, so it
must never trail a fast Tab: keep outline out of every transition
list on the control. The default offset of minus the width puts the
ring exactly on the control's own edge, so nothing around it shifts.
In dark mode use a lighter --focus-ring-color (the demo uses #a5a5a5).

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--focus-ring-width` | `1.5px` | sourced from `--p41-width` |
| `--focus-ring-offset` | `-1.5px` | sourced from `--p41-offset` |
| `--focus-ring-color` | `#585858` | sourced from `--p41-color` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once — every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --focus-ring-width: 1.5px;
  --focus-ring-offset: -1.5px;
  --focus-ring-color: #585858;
}
```

## CSS

```css
.t-focus-ring { outline: none; }
.t-focus-ring:focus-visible {
  outline: var(--focus-ring-width) solid var(--focus-ring-color);
  outline-offset: var(--focus-ring-offset);
}

/* Nothing moves here, so reduced motion needs no override. If the
   control has its own transition, list properties explicitly
   (never `all`) so outline stays instant. */
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required — keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

None — pure CSS. Toggle the documented HTML attributes or class names from whatever already drives state in your app.


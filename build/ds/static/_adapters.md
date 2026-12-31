# Library adapters

The recipes are plain CSS driven by attributes. This file maps them onto component libraries: which attribute to style, how exits survive unmounting, and where each library keeps its origin and size variables. Every recipe file also ends with its own "Radix / shadcn" note.

## Radix state attributes

| Attribute | Values | Set by |
| --- | --- | --- |
| `data-state` | `open`, `closed` | Dialog, AlertDialog, Popover, DropdownMenu, ContextMenu, Menubar, Select, HoverCard, Accordion, Collapsible, NavigationMenu, Toast |
| `data-state` | `delayed-open`, `instant-open`, `closed` | Tooltip (`instant-open` = moving between triggers) |
| `data-state` | `checked`, `unchecked`, `indeterminate` | Checkbox, RadioGroup item, Switch |
| `data-state` | `active`, `inactive` | Tabs trigger and content |
| `data-state` | `on`, `off` | Toggle, ToggleGroup item |
| `data-state` | `loading`, `complete`, `indeterminate` | Progress |
| `data-side`, `data-align` | `top`, `right`, `bottom`, `left` / `start`, `center`, `end` | Popper content (dropdown, popover, select, tooltip, hover card) |
| `data-orientation` | `horizontal`, `vertical` | Tabs, Accordion, Separator, Slider, ToggleGroup |
| `data-highlighted` | present | Menu and select items under keyboard or pointer: style it instantly |
| `data-disabled` | present | Any disabled part: no hover, no press, no transition |
| `data-swipe` | `start`, `move`, `cancel`, `end` | Toast |

Origin and size variables:

- `--radix-dropdown-menu-content-transform-origin`, `--radix-popover-content-transform-origin`, `--radix-select-content-transform-origin`, `--radix-tooltip-content-transform-origin`, `--radix-hover-card-content-transform-origin`, `--radix-context-menu-content-transform-origin`, `--radix-menubar-content-transform-origin`.
- `--radix-accordion-content-height` / `-width`, `--radix-collapsible-content-height` / `-width`.
- `--radix-toast-swipe-move-x` / `-y`, `--radix-toast-swipe-end-x` / `-y`.

## The exit rule

Radix `Presence` keeps a closing part mounted only while a CSS **animation** runs: it waits for `animationend`, not `transitionend`. A recipe that closes with a transition on `[data-state="closed"]` therefore disappears at once under Radix. Pick one:

1. **Keyframe form** (below): the open and close motion become keyframes on `data-state`. Works with every Radix overlay and with shadcn as installed.
2. **`forceMount`**: keep the part mounted, let the recipe's transitions run, and hide it with `visibility` / `pointer-events` when closed. Use it for Checkbox and Radio indicators, where Radix would otherwise unmount the mark.

### Overlay keyframe form (dropdown, popover, select, hover card, dialog)

```css
.t-rx-overlay {
  --t-rx-scale-in: var(--scale-medium);   /* dialog: var(--scale-large) */
  --t-rx-scale-out: var(--scale-tiny);    /* dialog: var(--scale-large) */
}
.t-rx-overlay[data-state="open"] {
  animation: t-rx-in var(--motion-overlay-enter) var(--motion-ease) both;
}
.t-rx-overlay[data-state="closed"] {
  animation: t-rx-out var(--motion-overlay-exit) var(--motion-ease-exit) both;
}
/* Anchored content grows from its trigger. */
[data-radix-popper-content-wrapper] > .t-rx-overlay {
  transform-origin: var(--radix-dropdown-menu-content-transform-origin,
    var(--radix-popover-content-transform-origin,
    var(--radix-select-content-transform-origin,
    var(--radix-hover-card-content-transform-origin, center))));
}
.t-rx-backdrop[data-state="open"] { animation: t-rx-fade-in var(--motion-overlay-enter) var(--motion-ease) both; }
.t-rx-backdrop[data-state="closed"] { animation: t-rx-fade-out var(--motion-overlay-exit) var(--motion-ease-exit) both; }

@keyframes t-rx-in { from { opacity: 0; scale: var(--t-rx-scale-in); } }
@keyframes t-rx-out { to { opacity: 0; scale: var(--t-rx-scale-out); } }
@keyframes t-rx-fade-in { from { opacity: 0; } }
@keyframes t-rx-fade-out { to { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .t-rx-overlay { --t-rx-scale-in: 1; --t-rx-scale-out: 1; }
}
```

### Sheet keyframe form

```css
.t-rx-sheet[data-side="bottom"] { --t-rx-from: 0 100%; }
.t-rx-sheet[data-side="right"]  { --t-rx-from: 100% 0; }
.t-rx-sheet[data-side="left"]   { --t-rx-from: -100% 0; }
.t-rx-sheet[data-side="top"]    { --t-rx-from: 0 -100%; }
.t-rx-sheet[data-state="open"]   { animation: t-rx-sheet-in var(--motion-sheet-enter) var(--motion-ease) both; }
.t-rx-sheet[data-state="closed"] { animation: t-rx-sheet-out var(--motion-sheet-exit) var(--motion-ease-exit) both; }
@keyframes t-rx-sheet-in { from { translate: var(--t-rx-from); } }
@keyframes t-rx-sheet-out { to { translate: var(--t-rx-from); } }
@media (prefers-reduced-motion: reduce) {
  .t-rx-sheet[data-state] { animation-name: t-rx-fade-in; }
  .t-rx-sheet[data-state="closed"] { animation-name: t-rx-fade-out; }
}
```

shadcn's `<Sheet>` passes `side` through; set `data-side` from it if your version does not.

### Accordion and Collapsible

Radix sets `hidden` on closed content, so the grid-rows recipe cannot run under Radix. Use the height variable:

```css
.t-rx-collapse { overflow: hidden; }
.t-rx-collapse[data-state="open"] {
  animation: t-rx-expand var(--motion-collapse) var(--motion-ease);
}
.t-rx-collapse[data-state="closed"] {
  animation: t-rx-shrink var(--motion-collapse) var(--motion-ease);
}
@keyframes t-rx-expand {
  from { height: 0; opacity: 0; }
  to { height: var(--radix-accordion-content-height, var(--radix-collapsible-content-height)); }
}
@keyframes t-rx-shrink {
  from { height: var(--radix-accordion-content-height, var(--radix-collapsible-content-height)); }
  to { height: 0; opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .t-rx-collapse[data-state] { animation: none; }
}
```

Keep padding on an inner element, never on the animated one. The chevron keeps the recipe's `scaleY` flip on `[data-state="open"]` of the trigger.

### Toast swipe

```css
.t-rx-toast[data-swipe="move"] { translate: var(--radix-toast-swipe-move-x) 0; }
.t-rx-toast[data-swipe="cancel"] { translate: 0 0; transition: translate var(--motion-release) var(--motion-ease); }
.t-rx-toast[data-swipe="end"] { animation: t-rx-swipe-out var(--motion-toast-exit) var(--motion-ease-exit) both; }
@keyframes t-rx-swipe-out {
  from { translate: var(--radix-toast-swipe-end-x) 0; }
  to { translate: 100% 0; opacity: 0; }
}
```

## shadcn/ui

- shadcn components animate with `tw-animate-css` utilities (`data-[state=open]:animate-in`, `fade-in-0`, `zoom-in-95`, `slide-in-from-top-2`) and `transition-all`. Those defaults use 95% scale (below the 0.96 floor), side slides and the same duration both ways.
- Current shadcn components carry `data-slot` attributes (`dropdown-menu-content`, `popover-content`, `dialog-content`, `dialog-overlay`, `sheet-content`, `select-content`, `tooltip-content`, `accordion-content`, `checkbox`, `switch-thumb`, ...). Add those selectors to the keyframe forms' own selector lists in `globals.css`. This works on Tailwind v3 and v4 (v4 cannot `@apply` a plain class, so never `@apply t-rx-overlay`):

```css
.t-rx-overlay,
[data-slot="dropdown-menu-content"],
[data-slot="popover-content"],
[data-slot="select-content"],
[data-slot="hover-card-content"],
[data-slot="dialog-content"] { /* the .t-rx-overlay rules from above */ }
[data-slot="dialog-content"] { --t-rx-scale-in: var(--scale-large); --t-rx-scale-out: var(--scale-large); }
/* Same for .t-rx-backdrop ([data-slot="dialog-overlay"], [data-slot="sheet-overlay"]),
   .t-rx-sheet ([data-slot="sheet-content"]) and
   .t-rx-collapse ([data-slot="accordion-content"], [data-slot="collapsible-content"]). */
```

  Write every state selector out in full (`[data-slot="dialog-content"][data-state="open"]`, ...). Then edit the component files once: delete the `animate-in` / `animate-out` / `fade-*` / `zoom-*` / `slide-in-from-*` / `animate-accordion-*` utilities and their `duration-*`, or they fight the keyframes.
- When a part uses a keyframe form, do not also paste the plain-HTML recipe CSS and JS for that part (the Dropdown and Modal recipes' own selectors, variables and close timers): under Radix they never run. The recipe still sets the values the form uses.
- Replace `transition-all` with the exact properties: `transition-[color,background-color,border-color]` for hover, the press recipe's `scale` list for press. Focus rings change instantly.
- Tailwind theme: expose the tokens so utilities use them, for example `duration-(--motion-overlay-enter)` (v4) or `duration-[var(--motion-overlay-enter)]` (v3 and v4).

### Tailwind v4

- **Where the tokens go:** paste `_tokens.css`'s `:root` block after `@import "tailwindcss"` and `@import "tw-animate-css"`, as plain `:root`, outside `@theme`.
- **Name collision:** Tailwind v4's theme already defines `--ease-out` and `--ease-in-out`, and its `ease-out` / `ease-in-out` utilities read them. Leave those two primitives out of the pasted block so the utilities keep their curves. The `--motion-*` layer does not depend on them.
- **Hover is already gated:** v4's `hover:` variant sits inside `@media (hover: hover)`, so shadcn `hover:` classes are not "hover on touch" findings. Plain CSS `:hover` rules still need the media query.
- **Rings are box-shadows:** `ring-*` and `shadow-*` are `box-shadow`. Never put `box-shadow` in a control's transition list (the Checkbox recipe's included), or the focus ring tweens.

### Recipe specifics under shadcn

- **Checkbox:** pass `forceMount` to `CheckboxPrimitive.Indicator`, drop its `transition-none`, and let the dash offset hide the check when unchecked. lucide's `CheckIcon` path is about 23 units long: `--check-len: 23`. Indeterminate draws the same stroke unless the component renders a separate dash icon.
- **Accordion chevron:** the recipe's `scaleY` flip replaces `rotate-180`. It only reads right on a vertically symmetric icon, as lucide `ChevronDown` is.

### React and Next.js

- **Recipe JS becomes a hook or effect.** The recipes' plain-HTML JS (timers, measuring, listeners) goes in a `"use client"` component. Keep it out of shadcn files that server components import: put it in a small client child (for example `button-loading.tsx` rendered inside `Button`) so `buttonVariants` stays server-safe.
- **Button loading:** drive the recipe's timers from the `loading` prop (spinner after `--motion-feedback-delay`, kept for `--motion-feedback-min`). A boolean cannot say the task failed, so add a prop for it (for example `loadingFailed`) that returns to the label instead of the check. Keep `aria-busy` on the `<button>`. Leave `asChild` buttons unchanged: Slot needs one child.
- **The iOS `:active` listener** from the press recipe goes once in a client effect in the root layout: `document.addEventListener("touchstart", () => {}, { passive: true })`.
- **Reading durations in JS:** minifiers (Next.js, Lightning CSS, cssnano) rewrite `300ms` to `.3s`, so `parseFloat` alone returns 0.3. Parse the unit:

```js
const toMs = (v) => (v.trim().endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000);
const ms = (el, name, fallback) => {
  const v = getComputedStyle(el).getPropertyValue(name);
  return v ? toMs(v) : fallback;
};
```

## Other libraries

| Library | Enter / exit hooks | Waits for | Notes |
| --- | --- | --- | --- |
| Base UI | `data-starting-style`, `data-ending-style`, `data-open`, `data-closed` | transitions and animations | Recipes work as transitions: put the hidden values on `[data-starting-style]` and `[data-ending-style]`. |
| React Aria Components | `data-entering`, `data-exiting`, `data-pressed`, `data-hovered`, `data-focus-visible`, `data-selected` | animations | Use the keyframe forms above on `[data-entering]` / `[data-exiting]`. `data-hovered` already ignores touch. |
| Headless UI v2 | `data-closed`, `data-enter`, `data-leave`, `data-transition` | transitions | Put hidden values on `[data-closed]`; exits on `[data-leave]` can use the shorter tokens. |
| Native `<dialog>` and `popover` | `[open]`, `:popover-open`, `@starting-style` | transitions with `allow-discrete` | See below. |
| Framer Motion / Motion | variants | its own | Read the token values with `getComputedStyle` once, or mirror them in a `motion.ts` constant; keep the easing as the same cubic-bezier arrays. |

### Native dialog and popover

```css
dialog.t-native, [popover].t-native {
  opacity: 0;
  scale: var(--scale-large);
  transition:
    opacity var(--motion-overlay-exit) var(--motion-ease-exit),
    scale var(--motion-overlay-exit) var(--motion-ease-exit),
    display var(--motion-overlay-exit) allow-discrete,
    overlay var(--motion-overlay-exit) allow-discrete;
}
dialog.t-native[open], [popover].t-native:popover-open {
  opacity: 1;
  scale: 1;
  transition-duration: var(--motion-overlay-enter);
  transition-timing-function: var(--motion-ease);
}
@starting-style {
  dialog.t-native[open], [popover].t-native:popover-open { opacity: 0; scale: var(--scale-large); }
}
dialog.t-native::backdrop { background: rgb(0 0 0 / 0); transition: background var(--motion-overlay-exit), display var(--motion-overlay-exit) allow-discrete, overlay var(--motion-overlay-exit) allow-discrete; }
dialog.t-native[open]::backdrop { background: rgb(0 0 0 / 0.28); }
@starting-style { dialog.t-native[open]::backdrop { background: rgb(0 0 0 / 0); } }
```

Browsers without `@starting-style` simply open without the entrance, which is an acceptable fallback.

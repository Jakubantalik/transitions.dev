<!-- Generated from transitions-dev 44-drawer-sheet.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Drawer / sheet

## When to use

Bottom sheets and side drawers that sit above the page: edit forms, filters, share menus, mobile navigation. The sheet slides in from its edge on a smooth ease-out and leaves on a shorter clock, with the overlay fading on the same timings. Visibility flips only after the close slide, so a closed sheet cannot take focus.

While open the panel follows a drag with no transition and rubber-bands when pulled the wrong way. On release it closes past `--sheet-threshold` percent of its size or on a quick flick, otherwise it springs back. Toggle `data-state` between `open` and `closed` (as Radix Dialog does) and `data-side` between `bottom` and `right`. Reach for **panel reveal** when the panel is part of the page rather than a layer above it.

## HTML usage

```html
<div class="t-sheet" data-state="closed" data-side="bottom">
  <div class="t-sheet-overlay"></div>
  <div class="t-sheet-panel" role="dialog" aria-label="Edit profile" tabindex="-1">
    <div class="t-sheet-handle"></div>
    <!-- your content -->
  </div>
</div>
```

State: data-state="open" / "closed" on .t-sheet (the attribute
Radix Dialog sets). data-side="bottom" or "right" picks the edge.

The panel slides from its edge on the open clock and leaves on the
shorter close clock; the overlay fades on the same clocks. Visibility
flips only after the close slide, so a closed panel cannot take focus.

Drag to dismiss: while held the panel carries `.is-dragging`, which
drops the transition so it follows the pointer exactly. On release
it closes when dragged past --sheet-threshold percent of its size or
flicked faster than 0.6px/ms, otherwise it springs back.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--sheet-open-dur` | `400ms` | sourced from `--p44-open-dur` |
| `--sheet-close-dur` | `250ms` | sourced from `--p44-close-dur` |
| `--sheet-open-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p44-open-ease` |
| `--sheet-close-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p44-close-ease` |
| `--sheet-threshold` | `30` | sourced from `--p44-threshold` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --sheet-open-dur: var(--motion-sheet-enter); /* 400ms */
  --sheet-close-dur: var(--motion-sheet-exit); /* 250ms */
  --sheet-open-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
  --sheet-close-ease: var(--motion-ease-exit); /* cubic-bezier(0.22, 1, 0.36, 1) */
  --sheet-threshold: 30;
}
```

## CSS

```css
.t-sheet-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(10, 10, 12, 0.28);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--sheet-close-dur) var(--sheet-close-ease);
}
.t-sheet[data-state="open"] .t-sheet-overlay {
  opacity: 1;
  pointer-events: auto;
  transition: opacity var(--sheet-open-dur) var(--sheet-open-ease);
}
/* Closing: slide out, then hide once the slide is done. */
.t-sheet-panel {
  position: fixed;
  z-index: 51;
  background: #fff;
  border-radius: 16px;
  touch-action: none;
  user-select: none;
  cursor: grab;
  outline: none;
  visibility: hidden;
  transition:
    translate var(--sheet-close-dur) var(--sheet-close-ease),
    visibility 0s linear var(--sheet-close-dur);
}
.t-sheet[data-side="bottom"] .t-sheet-panel {
  left: 8px;
  right: 8px;
  bottom: 8px;
  translate: 0 calc(100% + 16px);
}
.t-sheet[data-side="right"] .t-sheet-panel {
  top: 8px;
  bottom: 8px;
  right: 8px;
  translate: calc(100% + 16px) 0;
}
.t-sheet[data-state="open"] .t-sheet-panel {
  translate: 0 0;
  visibility: visible;
  transition:
    translate var(--sheet-open-dur) var(--sheet-open-ease),
    visibility 0s;
}
/* Held: no transition, or the panel lags the finger. */
.t-sheet-panel.is-dragging { transition: none !important; cursor: grabbing; }
.t-sheet-handle {
  width: 36px;
  height: 4px;
  margin: 0 auto;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.14);
}
.t-sheet[data-side="right"] .t-sheet-handle { display: none; }

/* Reduced motion: the panel appears and leaves in place, the
   overlay keeps its fade. */
@media (prefers-reduced-motion: reduce) {
  .t-sheet-panel,
  .t-sheet[data-state="open"] .t-sheet-panel { transition: none; }
}
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Drawer / sheet. data-state on .t-sheet drives the slide and the
// overlay fade. The script opens and closes it and adds drag to dismiss:
// while held the panel is the pointer (.is-dragging drops the
// transition), and on release it closes past the threshold or on a
// quick flick, otherwise it springs back on the open transition.
const sheet = document.querySelector(".t-sheet");
const panel = sheet.querySelector(".t-sheet-panel");
const overlay = sheet.querySelector(".t-sheet-overlay");
const trigger = document.querySelector("[data-sheet-trigger]"); // your open button
let drag = null;

function setOpen(open) {
  sheet.dataset.state = open ? "open" : "closed";
  if (open) panel.focus({ preventScroll: true });
  else if (panel.contains(document.activeElement)) trigger?.focus();
}

// Percent of the panel's size a drag must pass to dismiss it.
const threshold = () =>
  parseFloat(getComputedStyle(sheet).getPropertyValue("--sheet-threshold")) || 30;

trigger?.addEventListener("click", () => setOpen(true));
overlay.addEventListener("click", () => setOpen(false));
sheet.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && sheet.dataset.state === "open") setOpen(false);
});

panel.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button, a, input, textarea, select") || sheet.dataset.state !== "open") return;
  const bottom = sheet.dataset.side !== "right";
  drag = {
    bottom,
    start: bottom ? e.clientY : e.clientX,
    t: performance.now(),
    d: 0,
    size: bottom ? panel.offsetHeight : panel.offsetWidth,
  };
  try { panel.setPointerCapture(e.pointerId); } catch {}
  panel.classList.add("is-dragging");
});

panel.addEventListener("pointermove", (e) => {
  if (!drag) return;
  let d = (drag.bottom ? e.clientY : e.clientX) - drag.start;
  if (d < 0) d *= 0.2; // rubber band past the open edge
  drag.d = d;
  panel.style.translate = drag.bottom ? `0 ${d}px` : `${d}px 0`;
});

function end() {
  if (!drag) return;
  const v = drag.d / Math.max(1, performance.now() - drag.t); // px per ms
  const close = drag.d > (drag.size * threshold()) / 100 || v > 0.6;
  // Clear the drag in the same frame the state changes, so the close
  // (or the spring back) starts from where the finger let go.
  panel.classList.remove("is-dragging");
  panel.style.translate = "";
  if (close) setOpen(false);
  drag = null;
}
panel.addEventListener("pointerup", end);
panel.addEventListener("pointercancel", end);
```

## Design system notes

**Serves:** Sheet, Drawer, side panel, mobile bottom sheet. **Category:** Overlays.

### States and hooks

- `data-state="open|closed"` and `data-side="bottom|right"`: the same names shadcn `<Sheet side>` and Radix Dialog use.

### Radix / shadcn

shadcn `<Sheet>` is a Radix Dialog: same exit rule as Dialog. For drag to dismiss on mobile, shadcn `<Drawer>` uses vaul, which already tracks velocity; give it the recipe's ease and durations instead of re-implementing the drag.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--sheet-open-dur` | `--motion-sheet-enter` | `400ms` |
| `--sheet-close-dur` | `--motion-sheet-exit` | `250ms` |
| `--sheet-open-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| `--sheet-close-ease` | `--motion-ease-exit` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

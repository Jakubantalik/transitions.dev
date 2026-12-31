<!-- Generated from transitions-dev 48-list-row-enter-and-exit.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# List row enter and exit

## When to use

Lists and tables whose rows come and go: payouts, activity feeds, notifications, members, cart lines, todo items. A new row opens at the top and flashes once so the eye finds it; a removed row fades and lifts by a few px first, then its slot folds, so the rows below close the gap only once it has gone.

Height runs on `grid-template-rows` (0fr to 1fr), so rows of any height animate without measuring. For dragging rows into a new order use **to-do reorder** instead.

## HTML usage

```html
<div class="t-rows">
  <div class="t-row" data-state="open">
    <div class="t-row-clip">
      <div class="t-row-inner">Ada Park <span>$1,240</span></div>
    </div>
  </div>
</div>
```

Rows open and fold on grid-template-rows (0fr to 1fr), so nothing
is measured. .t-row-clip must keep min-height: 0 and overflow:
hidden, and padding belongs on .t-row-inner, never on .t-row.

Add: insert the row with data-state="closed" (plus data-new for
the flash), then set data-state="open" two frames later so the
closed frame paints first. Remove data-new after --rows-flash-dur.

Remove: set data-state="closed". The content fades and lifts by
--rows-distance first, then the slot folds. Drop the row once
--rows-exit + --rows-collapse has passed.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--rows-enter` | `250ms` | sourced from `--p48-enter-dur` |
| `--rows-exit` | `150ms` | sourced from `--p48-exit-dur` |
| `--rows-collapse` | `200ms` | sourced from `--p48-collapse-dur` |
| `--rows-distance` | `4px` | sourced from `--p48-distance` |
| `--rows-flash-dur` | `1200ms` | sourced from `--p48-flash-dur` |
| `--rows-flash` | `rgba(23, 24, 28, 0.06)` | sourced from `--p48-flash-bg` |
| `--rows-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p48-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --rows-enter: var(--motion-list-enter); /* 250ms */
  --rows-exit: var(--motion-list-exit); /* 150ms */
  --rows-collapse: var(--motion-list-collapse); /* 200ms */
  --rows-distance: var(--motion-distance-enter); /* 4px */
  --rows-flash-dur: 1200ms;
  --rows-flash: rgba(23, 24, 28, 0.06);
  --rows-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
}
```

## CSS

```css
.t-row {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows var(--rows-enter) var(--rows-ease);
}
/* Closing: the content fades first, then the slot folds after it. */
.t-row[data-state="closed"] {
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--rows-collapse) var(--rows-ease) var(--rows-exit);
}
/* The 0fr track can only collapse a child that clips itself. */
.t-row-clip {
  min-height: 0;
  overflow: hidden;
}
.t-row-inner {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 34px;
  padding: 0 6px 0 8px;
  border-radius: 8px;
  transition:
    opacity var(--rows-enter) var(--rows-ease),
    translate var(--rows-enter) var(--rows-ease);
}
.t-row[data-state="closed"] .t-row-inner {
  opacity: 0;
  translate: 0 calc(var(--rows-distance) * -1);
  transition:
    opacity var(--rows-exit) ease-out,
    translate var(--rows-exit) ease-out;
}
/* A new row flashes once so the eye finds it. */
.t-row[data-new] .t-row-inner {
  animation: t-row-flash var(--rows-flash-dur) ease-out;
}
@keyframes t-row-flash {
  from { background-color: var(--rows-flash); }
  to   { background-color: transparent; }
}

@media (prefers-reduced-motion: reduce) {
  .t-row,
  .t-row-inner { transition: none !important; }
  .t-row[data-state="closed"] .t-row-inner { translate: none; }
}
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// List row enter and exit. Rows open and fold on grid-template-rows, so
// nothing is measured. A removed row fades and lifts first, then its
// slot folds; a new row opens at the top with a short flash.
const list = document.querySelector(".t-rows");
const MAX = 4;

const ms = (name) =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
const exitTime = () => ms("--rows-exit") + ms("--rows-collapse") + 40;

function removeRow(row) {
  if (row.dataset.state === "closed") return;
  row.dataset.state = "closed";
  setTimeout(() => row.remove(), exitTime());
}

function makeRow(name, amount) {
  const row = document.createElement("div");
  row.className = "t-row";
  row.innerHTML =
    '<div class="t-row-clip"><div class="t-row-inner">' +
    '<span style="flex: 1"></span><span></span>' +
    '<button data-remove aria-label="Remove">×</button>' +
    "</div></div>";
  const [nameEl, amountEl] = row.querySelectorAll("span");
  nameEl.textContent = name;
  amountEl.textContent = amount;
  return row;
}

function prependRow(name, amount) {
  const row = makeRow(name, amount);
  row.dataset.state = "closed";
  row.setAttribute("data-new", "");
  list.prepend(row);
  // Two frames: the closed state must paint before it can animate open.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => { row.dataset.state = "open"; })
  );
  setTimeout(() => row.removeAttribute("data-new"),
    ms("--rows-flash-dur") + ms("--rows-enter"));
}

// Keep at most MAX rows: when full, the last row folds out first.
function addRow(name, amount) {
  const open = list.querySelectorAll('.t-row[data-state="open"]');
  if (open.length < MAX) return prependRow(name, amount);
  removeRow(open[open.length - 1]);
  setTimeout(() => prependRow(name, amount), exitTime());
}

// Remove buttons, including on rows added later.
list.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-remove]");
  if (btn) removeRow(btn.closest(".t-row"));
});

// Example: document.querySelector(".add-row").onclick = () => addRow("Alan Ruiz", "$615");
```

## Design system notes

**Serves:** Table rows, list items, inbox, activity feed. **Category:** Data display.

### States and hooks

- `data-state="open|closed"` per row, `data-new` for the arrival flash.

### Radix / shadcn

Do not animate rows on first render, when filtering or sorting a whole list, or in virtualized lists (TanStack Virtual recycles rows). Animate only rows the user or a live update added or removed.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--rows-enter` | `--motion-list-enter` | `250ms` |
| `--rows-exit` | `--motion-list-exit` | `150ms` |
| `--rows-collapse` | `--motion-list-collapse` | `200ms` |
| `--rows-distance` | `--motion-distance-enter` | `4px` |
| `--rows-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

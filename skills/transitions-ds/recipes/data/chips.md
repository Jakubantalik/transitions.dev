<!-- Generated from transitions-dev 47-chip-add-and-remove.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Chip add and remove

## When to use

Tag inputs, filter chips, selected options in a multi-select, keyword lists: any one-line row of removable chips. A new chip opens its gap first and then fades, scales and unblurs into it; a removed chip fades out first and then its gap folds, so the neighbours slide over only once it has gone.

The row never wraps or re-centres mid-transition: each chip sits in a wrapper whose width JS sets in px from a measure, so only the gap animates. A chip that would not fit on the line is never shown.

## HTML usage

```html
<div class="t-chips">
  <div class="t-chip-wrap" data-state="open">
    <div class="t-chip-clip">
      <span class="t-chip">Design
        <button class="t-chip-x" aria-label="Remove Design">&times;</button>
      </span>
    </div>
  </div>
  <button class="t-chip-add">Add</button>
</div>
```

Each chip sits in .t-chip-wrap, whose width JS sets in px from a
measure of .t-chip-clip (max-content). The gap then opens and
closes on a plain width transition, with no wrapping mid-way.

Add: insert the wrapper with data-state="closed" and width 0px,
measure the clip, force a reflow, then set data-state="open" and
the measured width. The chip fades, scales and unblurs in after
a short delay, so the gap leads.

Remove: pin the current width in px, reflow, then set
data-state="closed" and width 0px. The chip fades out first and
the gap folds after it. Drop the wrapper once
--chips-exit + --chips-collapse has passed.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--chips-enter` | `200ms` | sourced from `--p47-enter-dur` |
| `--chips-enter-delay` | `40ms` | sourced from `--p47-enter-delay` |
| `--chips-exit` | `100ms` | sourced from `--p47-exit-dur` |
| `--chips-collapse` | `180ms` | sourced from `--p47-collapse-dur` |
| `--chips-scale` | `0.9` | sourced from `--p47-scale` |
| `--chips-blur` | `3px` | sourced from `--p47-blur` |
| `--chips-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p47-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --chips-enter: 200ms;
  --chips-enter-delay: 40ms;
  --chips-exit: 100ms;
  --chips-collapse: 180ms;
  --chips-scale: 0.9;
  --chips-blur: var(--blur-medium); /* 3px */
  --chips-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
}
```

## CSS

```css
/* One line that never wraps, so only the gap moves. */
.t-chips {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}
/* JS sets the width in px; the transition does the rest. */
.t-chip-wrap {
  flex: none;
  overflow: hidden;
  transition: width var(--chips-enter) var(--chips-ease);
}
/* Closing: the chip fades first, then the gap folds after it. */
.t-chip-wrap[data-state="closed"] {
  transition: width var(--chips-collapse) var(--chips-ease) var(--chips-exit);
}
/* The right padding is the gap between chips. */
.t-chip-clip {
  width: max-content;
  padding: 2px 5px 2px 1px;
}
.t-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 4px 0 10px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 1px 0 0 rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.06), 0 2px 3px 0 rgba(0, 0, 0, 0.04);
  white-space: nowrap;
  transition:
    opacity var(--chips-enter) var(--chips-ease) var(--chips-enter-delay),
    scale var(--chips-enter) var(--chips-ease) var(--chips-enter-delay),
    filter var(--chips-enter) var(--chips-ease) var(--chips-enter-delay);
}
.t-chip-wrap[data-state="closed"] .t-chip {
  opacity: 0;
  scale: var(--chips-scale);
  filter: blur(var(--chips-blur));
  transition:
    opacity var(--chips-exit) ease-out,
    scale var(--chips-exit) ease-out,
    filter var(--chips-exit) ease-out;
}
.t-chip-x {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
  transition: background-color 120ms ease;
}
.t-chip-x:hover { background: rgba(0, 0, 0, 0.04); }
.t-chip-add { flex: none; }

@media (prefers-reduced-motion: reduce) {
  .t-chip-wrap,
  .t-chip { transition: none !important; }
}
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Chip add and remove. Each chip sits in a wrapper whose width is set in
// px from a measure, so the gap opens and closes on a plain width
// transition while the chip inside fades, scales and blurs.
const row = document.querySelector(".t-chips");
const addBtn = row.querySelector(".t-chip-add");

const ms = (name) =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;

function removeChip(wrap) {
  if (wrap.dataset.state === "closed") return;
  // Pin the current width so there is a px start value to animate from.
  wrap.style.width = wrap.offsetWidth + "px";
  void wrap.offsetWidth;
  wrap.dataset.state = "closed";
  wrap.style.width = "0px";
  // The chip fades out, then the gap folds; drop it once both are done.
  setTimeout(() => wrap.remove(), ms("--chips-exit") + ms("--chips-collapse") + 40);
}

function addChip(label) {
  const wrap = document.createElement("div");
  wrap.className = "t-chip-wrap";
  wrap.dataset.state = "closed";
  wrap.style.width = "0px";
  wrap.innerHTML =
    '<div class="t-chip-clip"><span class="t-chip"></span></div>';
  const chip = wrap.querySelector(".t-chip");
  chip.textContent = label;
  const x = document.createElement("button");
  x.className = "t-chip-x";
  x.setAttribute("aria-label", "Remove " + label);
  x.textContent = "×";
  x.addEventListener("click", () => removeChip(wrap));
  chip.append(x);
  row.insertBefore(wrap, addBtn);

  // The clip is max-content, so it reports the chip's full width even
  // while the wrapper is still 0px wide.
  const full = wrap.querySelector(".t-chip-clip").offsetWidth;
  const used = [...row.querySelectorAll('.t-chip-wrap[data-state="open"]')]
    .reduce((t, c) => t + c.offsetWidth, 0);
  // One line only: a chip that would not fit is never shown.
  if (used + full + addBtn.offsetWidth > row.clientWidth) {
    wrap.remove();
    return false;
  }
  void wrap.offsetWidth;
  wrap.dataset.state = "open";
  wrap.style.width = full + "px";
  return true;
}

// Chips already in the markup.
row.querySelectorAll(".t-chip-wrap").forEach((wrap) => {
  wrap.querySelector(".t-chip-x").addEventListener("click", () => removeChip(wrap));
});

const POOL = ["Vue", "Figma", "Motion", "Svelte"];
let next = 0;
addBtn.addEventListener("click", () => {
  if (addChip(POOL[next % POOL.length])) next++;
});
```

## Design system notes

**Serves:** Badge / Tag list, tag input, filter chips. **Category:** Data display.

### States and hooks

- `data-state="open|closed"` on the chip wrapper; remove the node after the collapse.

### Radix / shadcn

In React keep removed chips mounted until the collapse ends (an exit list or `onTransitionEnd`), then drop them from state. Removing with Backspace gets the same motion.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--chips-blur` | `--blur-medium` | `3px` |
| `--chips-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

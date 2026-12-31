<!-- Generated from transitions-dev 54-table-sort-reorder.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Table sort reorder

## When to use

Sortable tables and lists: leaderboards, transactions, file lists, admin tables. Clicking a column header re-sorts the rows and each one glides from where it was to its new place on one shared clock, so the eye can follow where a row went instead of re-reading the whole table. The active column's arrow fades in and turns half a turn when the direction flips.

It is FLIP: rows are re-appended in the new order, translated back to their old position and released. Only translate animates, so it stays smooth on long tables, and a click mid-glide starts the next sort from where the rows are on screen.

## HTML usage

```html
<div class="t-tsort">
  <div class="t-tsort-head">
    <button class="t-tsort-col" data-key="name">Name <svg><!-- arrow up --></svg></button>
    <button class="t-tsort-col" data-key="amount">Amount <svg><!-- arrow up --></svg></button>
  </div>
  <div class="t-tsort-body">
    <div class="t-tsort-row" data-name="Ada" data-amount="1240">…</div>
    <!-- more rows -->
  </div>
</div>
```

FLIP. Before sorting, read each row's top. Re-append the rows in the
new order, read the tops again, set `translate: 0 <old - new>px` on
every row that moved, force a reflow, add `.is-moving` and clear the
translate: each row glides from where it was to where it now is, all
on one --tsort-dur clock. Remove `.is-moving` when it lands.

The clicked column gets `data-active` (its arrow fades in) and
data-dir="asc" or "desc"; "desc" turns the arrow half a turn on its
own --tsort-arrow clock.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--tsort-dur` | `300ms` | sourced from `--p54-dur` |
| `--tsort-arrow` | `200ms` | sourced from `--p54-arrow-dur` |
| `--tsort-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p54-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --tsort-dur: 300ms;
  --tsort-arrow: 200ms;
  --tsort-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
}
```

## CSS

```css
.t-tsort-head { display: flex; align-items: center; }
.t-tsort-col {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  padding: 0;
  background: none;
  font: inherit;
  color: #8f8f8f;
  cursor: pointer;
  transition: color 150ms ease;
}
.t-tsort-col:hover { color: #5e6073; }
.t-tsort-col:first-child { flex: 1; }
/* Right-aligned column: arrow on the left of the label. */
.t-tsort-col:last-child { flex-direction: row-reverse; }
.t-tsort-col[data-active] { color: #17181c; }
.t-tsort-col svg {
  width: 11px;
  height: 11px;
  opacity: 0;
  transition:
    rotate var(--tsort-arrow) var(--tsort-ease),
    opacity 150ms ease;
}
.t-tsort-col[data-active] svg { opacity: 1; }
.t-tsort-col[data-dir="desc"] svg { rotate: 180deg; }

.t-tsort-row {
  position: relative;
  display: flex;
  align-items: center;
}
/* Only while gliding: the transition must be off when JS sets the
   inverted offset, or the row would ease backwards first. */
.t-tsort-row.is-moving {
  z-index: 1;
  transition: translate var(--tsort-dur) var(--tsort-ease);
}

/* Reduced motion: rows jump to their new order, the arrow just flips. */
@media (prefers-reduced-motion: reduce) {
  .t-tsort-row.is-moving,
  .t-tsort-col svg { transition: opacity 150ms ease !important; }
}
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Table sort reorder. FLIP: measure every row, re-append them sorted,
// translate each one back to where it was, then release it so it glides
// to its new place.
const table = document.querySelector(".t-tsort");
const body = table.querySelector(".t-tsort-body");
const cols = [...table.querySelectorAll(".t-tsort-col")];
let active = -1;
let dir = "asc";

const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

function sort(k, d) {
  active = k;
  dir = d;
  cols.forEach((c, i) => {
    c.toggleAttribute("data-active", i === k);
    c.dataset.dir = i === k ? d : "asc";
  });

  const rows = [...body.querySelectorAll(".t-tsort-row")];
  // First: where each row is on screen now, mid-glide included.
  const first = rows.map((r) => r.getBoundingClientRect().top);
  rows.forEach((r) => {
    clearTimeout(r._t);
    r.classList.remove("is-moving");
    r.style.translate = "";
  });

  const key = cols[k].dataset.key;
  const val = (r) => (key === "amount" ? +r.dataset.amount : r.dataset.name);
  rows
    .slice()
    .sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * (d === "asc" ? 1 : -1))
    .forEach((r) => body.append(r));

  // Last, Invert, Play.
  const dur = ms("--tsort-dur", 300);
  rows.forEach((r, i) => {
    const dy = first[i] - r.getBoundingClientRect().top;
    if (Math.abs(dy) < 0.5) return;
    r.style.translate = `0 ${dy}px`;
    void r.offsetWidth;
    r.classList.add("is-moving");
    r.style.translate = "";
    r._t = setTimeout(() => r.classList.remove("is-moving"), dur + 40);
  });
}

cols.forEach((c, i) =>
  c.addEventListener("click", () => {
    // Same column flips direction; a numeric column opens high to low.
    const start = c.dataset.key === "amount" ? "desc" : "asc";
    sort(i, active === i ? (dir === "asc" ? "desc" : "asc") : start);
  })
);
```

## Design system notes

**Serves:** Data table sort, ranked lists. **Category:** Data display.

### States and hooks

- `data-active` and `data-dir="asc|desc"` on the sorted header; set `aria-sort` on the `<th>` too.

### Radix / shadcn

With TanStack Table, record row positions before `setSorting`, then run the FLIP after the next render. Skip the glide past about 50 visible rows; just re-render.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--tsort-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

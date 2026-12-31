# Table sort reorder

> Rows glide to their new place (FLIP).

- Page: https://transitions.dev/transitions/table-sort-reorder/
- Live demo: https://transitions.dev/detail.html?t=table-sort-reorder
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Table sort reorder */

/*
  Usage:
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

  FLIP. Before sorting, read each row's top. Re-append the rows in the
  new order, read the tops again, set `translate: 0 <old - new>px` on
  every row that moved, force a reflow, add `.is-moving` and clear the
  translate: each row glides from where it was to where it now is, all
  on one --tsort-dur clock. Remove `.is-moving` when it lands.

  The clicked column gets `data-active` (its arrow fades in) and
  data-dir="asc" or "desc"; "desc" turns the arrow half a turn on its
  own --tsort-arrow clock.
*/

:root {
  --tsort-dur: 300ms;
  --tsort-arrow: 200ms;
  --tsort-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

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

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Table sort reorder (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useLayoutEffect, useRef, useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --tsort-dur: 300ms;
  --tsort-arrow: 200ms;
  --tsort-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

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
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p54")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p54";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-tsort …).
// FLIP: the click records where every row is, React renders the new
// order, and a layout effect translates each row back to its old spot
// and releases it, so it glides to its new place.
const ROWS = [
  { name: "Ada", amount: 1240 },
  { name: "Linus", amount: 980 },
  { name: "Grace", amount: 3410 },
  { name: "Alan", amount: 615 },
  { name: "Margaret", amount: 2050 },
];
const COLS = [
  { key: "name", label: "Name", start: "asc" },
  { key: "amount", label: "Amount", start: "desc" },
];

const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

export function TableSortReorder({ rows = ROWS }) {
  const [sort, setSort] = useState({ key: null, dir: "asc" });
  const nodes = useRef(new Map());
  const first = useRef(null);

  const sorted = sort.key
    ? [...rows].sort((a, b) => {
        const x = a[sort.key], y = b[sort.key];
        return (x > y ? 1 : x < y ? -1 : 0) * (sort.dir === "asc" ? 1 : -1);
      })
    : rows;

  const pick = (col) => {
    // First: where each row is on screen now, mid-glide included.
    first.current = new Map();
    nodes.current.forEach((el, name) => {
      first.current.set(name, el.getBoundingClientRect().top);
      clearTimeout(el._t);
      el.classList.remove("is-moving");
      el.style.translate = "";
    });
    setSort((s) => ({
      key: col.key,
      dir: s.key === col.key ? (s.dir === "asc" ? "desc" : "asc") : col.start,
    }));
  };

  // Last, Invert, Play: runs after the new order is in the DOM, before paint.
  useLayoutEffect(() => {
    if (!first.current) return;
    const dur = ms("--tsort-dur", 300);
    nodes.current.forEach((el, name) => {
      const dy = first.current.get(name) - el.getBoundingClientRect().top;
      if (Math.abs(dy) < 0.5) return;
      el.style.translate = `0 ${dy}px`;
      void el.offsetWidth;
      el.classList.add("is-moving");
      el.style.translate = "";
      el._t = setTimeout(() => el.classList.remove("is-moving"), dur + 40);
    });
    first.current = null;
  }, [sort]);

  return (
    <div className="t-tsort">
      <div className="t-tsort-head">
        {COLS.map((c) => (
          <button
            key={c.key}
            className="t-tsort-col"
            data-key={c.key}
            data-active={sort.key === c.key ? "" : undefined}
            data-dir={sort.key === c.key ? sort.dir : "asc"}
            onClick={() => pick(c)}
          >
            {c.label}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        ))}
      </div>
      <div className="t-tsort-body">
        {sorted.map((r) => (
          <div
            key={r.name}
            className="t-tsort-row"
            ref={(el) => (el ? nodes.current.set(r.name, el) : nodes.current.delete(r.name))}
          >
            <span>{r.name}</span>
            <span>${r.amount.toLocaleString("en")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

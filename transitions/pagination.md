# Pagination

> Indicator slides to the current page.

- Page: https://transitions.dev/transitions/pagination/
- Live demo: https://transitions.dev/detail.html?t=pagination
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Pagination */

/*
  Usage:
    <nav class="t-pager" aria-label="Pagination">
      <button class="t-pager-prev" aria-label="Previous page"></button>
      <div class="t-pager-pages">
        <span class="t-pager-ind" aria-hidden="true"></span>
        <button class="t-pager-page" aria-current="page">1</button>
        <button class="t-pager-page">2</button>
        <button class="t-pager-page">3</button>
      </div>
      <button class="t-pager-next" aria-label="Next page"></button>
    </nav>

  One indicator sits behind the page numbers. Set --i on .t-pager-ind
  to the current page's index and it slides there; move
  aria-current="page" to the same button so its number darkens on
  the same clock.

  The 32px step is one page (28px) plus the gap (4px): change both
  together. Update any "Showing 11 to 20" label instantly; it is
  data, so it should not animate.
*/

:root {
  --pager-dur: 250ms;
  --pager-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.t-pager {
  display: flex;
  align-items: center;
  gap: 4px;
}
.t-pager-pages {
  position: relative;
  display: flex;
  gap: 4px;
}
/* Behind the numbers; --i is the current page's index. */
.t-pager-ind {
  position: absolute;
  top: 0;
  left: 0;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 0 0 rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.06), 0 2px 3px 0 rgba(0, 0, 0, 0.04);
  translate: calc(var(--i, 0) * 32px) 0;
  transition: translate var(--pager-dur) var(--pager-ease);
  pointer-events: none;
}
.t-pager-page {
  position: relative;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #8f8f8f;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: color var(--pager-dur) ease;
}
.t-pager-page:hover { color: #5e6073; }
.t-pager-page[aria-current="page"] { color: #17181c; }

@media (prefers-reduced-motion: reduce) {
  .t-pager-ind { transition: none !important; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Pagination (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --pager-dur: 250ms;
  --pager-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.t-pager {
  display: flex;
  align-items: center;
  gap: 4px;
}
.t-pager-pages {
  position: relative;
  display: flex;
  gap: 4px;
}
/* Behind the numbers; --i is the current page's index. */
.t-pager-ind {
  position: absolute;
  top: 0;
  left: 0;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 0 0 rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.06), 0 2px 3px 0 rgba(0, 0, 0, 0.04);
  translate: calc(var(--i, 0) * 32px) 0;
  transition: translate var(--pager-dur) var(--pager-ease);
  pointer-events: none;
}
.t-pager-page {
  position: relative;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #8f8f8f;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: color var(--pager-dur) ease;
}
.t-pager-page:hover { color: #5e6073; }
.t-pager-page[aria-current="page"] { color: #17181c; }

@media (prefers-reduced-motion: reduce) {
  .t-pager-ind { transition: none !important; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p50")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p50";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-pager ...).
// One indicator behind the page numbers: --i moves it and CSS owns the
// slide. The "Showing" label updates at once: it is data, not motion.
export function Pagination({ pages = 5, perPage = 10, total = 50, onChange }) {
  const [page, setPage] = useState(0);

  const go = (k) => {
    const next = Math.max(0, Math.min(pages - 1, k));
    if (next === page) return;
    setPage(next);
    onChange?.(next + 1);
  };

  const from = page * perPage + 1;
  const to = Math.min(total, from + perPage - 1);

  return (
    <div>
      <p>Showing {from} to {to} of {total}</p>
      <nav className="t-pager" aria-label="Pagination">
        <button type="button" className="t-pager-prev" aria-label="Previous page" onClick={() => go(page - 1)}>
          Prev
        </button>
        <div className="t-pager-pages">
          <span className="t-pager-ind" aria-hidden="true" style={{ "--i": page }} />
          {Array.from({ length: pages }, (_, i) => (
            <button
              type="button"
              key={i}
              className="t-pager-page"
              aria-current={i === page ? "page" : undefined}
              onClick={() => go(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <button type="button" className="t-pager-next" aria-label="Next page" onClick={() => go(page + 1)}>
          Next
        </button>
      </nav>
    </div>
  );
}
```

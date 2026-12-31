<!-- Generated from transitions-dev 50-pagination.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Pagination

## When to use

Paged tables, search results, galleries, comment threads: any numbered pager. One indicator sits behind the page numbers and slides to the current one, while the number it lands on darkens on the same clock. Prev and next move it one page at a time.

The "Showing 11 to 20 of 50" label updates instantly: it is data, so it does not animate. For tabs that switch views use **tabs sliding** instead.

## HTML usage

```html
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
```

One indicator sits behind the page numbers. Set --i on .t-pager-ind
to the current page's index and it slides there; move
aria-current="page" to the same button so its number darkens on
the same clock.

The 32px step is one page (28px) plus the gap (4px): change both
together. Update any "Showing 11 to 20" label instantly; it is
data, so it should not animate.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--pager-dur` | `250ms` | sourced from `--p50-dur` |
| `--pager-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p50-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --pager-dur: var(--motion-slide); /* 250ms */
  --pager-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
}
```

## CSS

```css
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

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Pagination. One indicator behind the page numbers: --i moves it and
// CSS owns the slide. aria-current moves with it so the number darkens
// on the same clock. Any "Showing" label updates at once, with no swap.
const pager = document.querySelector(".t-pager");
const ind = pager.querySelector(".t-pager-ind");
const pages = [...pager.querySelectorAll(".t-pager-page")];
let cur = Math.max(0, pages.findIndex((p) => p.getAttribute("aria-current") === "page"));
ind.style.setProperty("--i", cur);

function go(k) {
  k = Math.max(0, Math.min(pages.length - 1, k));
  if (k === cur) return;
  cur = k;
  ind.style.setProperty("--i", k);
  pages.forEach((p, i) => {
    if (i === k) p.setAttribute("aria-current", "page");
    else p.removeAttribute("aria-current");
  });
  // Load page k + 1 here.
}

pages.forEach((p, i) => p.addEventListener("click", () => go(i)));
pager.querySelector(".t-pager-prev")?.addEventListener("click", () => go(cur - 1));
pager.querySelector(".t-pager-next")?.addEventListener("click", () => go(cur + 1));
```

## Design system notes

**Serves:** Pagination. **Category:** Navigation and disclosure.

### States and hooks

- `aria-current="page"` on the current page link.

### Radix / shadcn

shadcn `<Pagination>` marks the active link with `isActive` (`aria-current="page"`): render one indicator element in the list and move it to the current link, like Tabs.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--pager-dur` | `--motion-slide` | `250ms` |
| `--pager-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

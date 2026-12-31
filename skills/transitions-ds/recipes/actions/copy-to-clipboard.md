<!-- Generated from transitions-dev 53-copy-to-clipboard.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Copy to clipboard

## When to use

Copy buttons next to code snippets, install commands, API keys, share links and invite codes. On click the copy icon blurs and shrinks out while a check blurs and grows in on the same spot; the tooltip stays open, its width eases to fit the new label and the label itself swaps through a small blur from Copy to Copied. After a moment everything reverts.

The check keeps the icon colour (no green) and the tooltip opens without its hover delay when the click opened it, so the confirmation lands with the click.

## HTML usage

```html
<div class="t-copy" data-state="idle">
  <code>npx transitions-dev list</code>
  <button class="t-copy-btn" aria-label="Copy command">
    <svg class="t-copy-icon"><!-- copy --></svg>
    <svg class="t-copy-check"><!-- check --></svg>
  </button>
  <div class="t-copy-tip" data-state="closed" role="status"><span>Copy</span></div>
</div>
```

Hover the button and the tooltip opens after a short delay. A click
sets data-state="copied" on `.t-copy`: the copy icon blurs and shrinks
out while the check blurs and grows in on the same spot. After
--copy-revert it goes back to "idle" and the icons swap back.

The tooltip stays open while copied. Its label swaps through a small
blur (add `.is-swap` to the span, change the text after --copy-text,
remove it) while its width eases to fit: JS measures the new label
and writes it to `--tip-w` (text width plus 24px of padding).

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--copy-dur` | `300ms` | sourced from `--p53-dur` |
| `--copy-scale` | `0.25` | sourced from `--p53-scale` |
| `--copy-blur` | `4px` | sourced from `--p53-blur` |
| `--copy-text` | `180ms` | sourced from `--p53-text-dur` |
| `--copy-tip` | `240ms` | sourced from `--p53-tip-dur` |
| `--copy-revert` | `1500ms` | sourced from `--p53-revert` |
| `--copy-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p53-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --copy-dur: 300ms;
  --copy-scale: 0.25;
  --copy-blur: 4px;
  --copy-text: 180ms;
  --copy-tip: 240ms;
  --copy-revert: 1500ms;
  --copy-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
}
```

## CSS

```css
.t-copy { position: relative; display: flex; align-items: center; gap: 4px; }
.t-copy-btn {
  position: relative;
  flex: none;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 9px;
  background: #f4f4f4;
  color: #5e6073;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
.t-copy-btn:hover { background: #f1f1f1; color: #17181c; }
/* Both icons sit on the same spot and cross-blur. */
.t-copy-btn svg {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 15px;
  height: 15px;
  transform-origin: center;
  transition:
    opacity var(--copy-dur) var(--copy-ease),
    transform var(--copy-dur) var(--copy-ease),
    filter var(--copy-dur) var(--copy-ease);
}
.t-copy-icon,
.t-copy[data-state="copied"] .t-copy-check {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1);
  filter: blur(0);
}
.t-copy-check,
.t-copy[data-state="copied"] .t-copy-icon {
  opacity: 0;
  transform: translate(-50%, -50%) scale(var(--copy-scale));
  filter: blur(var(--copy-blur));
}

/* Tooltip: width eases between labels, the label blurs out and in. */
.t-copy-tip {
  position: absolute;
  right: 4px;
  bottom: calc(100% + 8px);
  box-sizing: border-box;
  width: var(--tip-w, auto);
  height: 32px;
  padding: 0 12px;
  border-radius: 40px;
  display: inline-flex;
  align-items: center;
  overflow: hidden;
  font-size: 12px;
  white-space: nowrap;
  pointer-events: none;
  background: #fff;
  color: #17181c;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.06);
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 150ms var(--copy-ease),
    visibility 0s linear 150ms,
    width var(--copy-tip) var(--copy-ease);
}
.t-copy-tip[data-state="open"] {
  opacity: 1;
  visibility: visible;
  transition:
    opacity 150ms var(--copy-ease) 50ms,
    visibility 0s linear 50ms,
    width var(--copy-tip) var(--copy-ease);
}
/* Opened by the click itself: no delay on the confirmation. */
.t-copy[data-state="copied"] .t-copy-tip[data-state="open"] {
  transition:
    opacity 150ms var(--copy-ease),
    visibility 0s linear,
    width var(--copy-tip) var(--copy-ease);
}
.t-copy-tip span {
  display: inline-block;
  transition:
    opacity var(--copy-text) var(--copy-ease),
    filter var(--copy-text) var(--copy-ease);
}
.t-copy-tip span.is-swap { opacity: 0; filter: blur(2px); }

/* Reduced motion: icons and labels cross-fade, nothing scales or blurs. */
@media (prefers-reduced-motion: reduce) {
  .t-copy-btn svg,
  .t-copy-tip,
  .t-copy-tip span { transition-property: opacity, visibility !important; }
  .t-copy-btn svg { transform: translate(-50%, -50%) !important; filter: none !important; }
  .t-copy-tip span.is-swap { filter: none; }
}
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Copy to clipboard. The icon cross-blurs to a check and the tooltip
// stays open, easing its width while the label swaps from Copy to
// Copied, then everything reverts after --copy-revert.
const box = document.querySelector(".t-copy");
const btn = box.querySelector(".t-copy-btn");
const tip = box.querySelector(".t-copy-tip");
const text = tip.querySelector("span");
const ctx = document.createElement("canvas").getContext("2d");
let hover = false;
let openT, revertT, swapT;

const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

// Text width plus 24px of padding: an explicit width can ease, auto can't.
function measure(t) {
  const cs = getComputedStyle(text);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  return Math.ceil(ctx.measureText(t).width) + 24;
}
const show = (on) => (tip.dataset.state = on ? "open" : "closed");

function label(t) {
  tip.style.setProperty("--tip-w", measure(t) + "px");
  text.classList.add("is-swap");
  clearTimeout(swapT);
  swapT = setTimeout(() => {
    text.textContent = t;
    text.classList.remove("is-swap");
  }, ms("--copy-text", 180));
}

btn.addEventListener("pointerenter", () => {
  hover = true;
  if (box.dataset.state !== "copied") tip.style.setProperty("--tip-w", measure("Copy") + "px");
  clearTimeout(openT);
  openT = setTimeout(() => show(true), 80);
});
btn.addEventListener("pointerleave", () => {
  hover = false;
  clearTimeout(openT);
  if (box.dataset.state !== "copied") show(false);
});

btn.addEventListener("click", () => {
  navigator.clipboard?.writeText(box.querySelector("code").textContent).catch(() => {});
  clearTimeout(revertT);
  box.dataset.state = "copied";
  show(true);
  label("Copied");
  revertT = setTimeout(() => {
    box.dataset.state = "idle";
    label("Copy");
    if (!hover) show(false);
  }, ms("--copy-revert", 1500));
});

tip.style.setProperty("--tip-w", measure("Copy") + "px");
```

## Design system notes

**Serves:** Copy button, code block action, share link. **Category:** Actions.

### States and hooks

- `data-state="idle|copied"` on the wrapper, tooltip `data-state="open|closed"`.
- Announce the result: put `Copied` in an `aria-live="polite"` region (the tooltip text works).

### Radix / shadcn

With a Radix `Tooltip` the tooltip `data-state` is Radix's own (`delayed-open`, `instant-open`, `closed`); keep `copied` on the trigger and swap the content text. Keep the tooltip open while copied by controlling `open`.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--copy-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

# Copy to clipboard

> Icon swaps to a check, then back.

- Page: https://transitions.dev/transitions/copy-to-clipboard/
- Live demo: https://transitions.dev/detail.html?t=copy-to-clipboard
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — Copy to clipboard */

/*
  Usage:
    <div class="t-copy" data-state="idle">
      <code>npx transitions-dev list</code>
      <button class="t-copy-btn" aria-label="Copy command">
        <svg class="t-copy-icon"><!-- copy --></svg>
        <svg class="t-copy-check"><!-- check --></svg>
      </button>
      <div class="t-copy-tip" data-state="closed" role="status"><span>Copy</span></div>
    </div>

  Hover the button and the tooltip opens after a short delay. A click
  sets data-state="copied" on `.t-copy`: the copy icon blurs and shrinks
  out while the check blurs and grows in on the same spot. After
  --copy-revert it goes back to "idle" and the icons swap back.

  The tooltip stays open while copied. Its label swaps through a small
  blur (add `.is-swap` to the span, change the text after --copy-text,
  remove it) while its width eases to fit: JS measures the new label
  and writes it to `--tip-w` (text width plus 24px of padding).
*/

:root {
  --copy-dur: 300ms;
  --copy-scale: 0.25;
  --copy-blur: 4px;
  --copy-text: 180ms;
  --copy-tip: 240ms;
  --copy-revert: 1500ms;
  --copy-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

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

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — Copy to clipboard (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useEffect, useRef, useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --copy-dur: 300ms;
  --copy-scale: 0.25;
  --copy-blur: 4px;
  --copy-text: 180ms;
  --copy-tip: 240ms;
  --copy-revert: 1500ms;
  --copy-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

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
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p53")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p53";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-copy …).
// The icon cross-blurs to a check and the tooltip stays open, easing its
// width while the label swaps from Copy to Copied, then it all reverts.
const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

let ctx;
// Text width plus 24px of padding: an explicit width can ease, auto can't.
const measure = (el, t) => {
  ctx = ctx || document.createElement("canvas").getContext("2d");
  const cs = getComputedStyle(el);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  return Math.ceil(ctx.measureText(t).width) + 24;
};

export function CopyToClipboard({ value = "npx transitions-dev list" }) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("Copy");
  const [swapping, setSwapping] = useState(false);
  const [width, setWidth] = useState(null);
  const span = useRef(null);
  const hover = useRef(false);
  const timers = useRef({});

  const later = (name, fn, delay) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = setTimeout(fn, delay);
  };
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

  const label = (t) => {
    setWidth(measure(span.current, t));
    setSwapping(true);
    later("swap", () => { setText(t); setSwapping(false); }, ms("--copy-text", 180));
  };

  const copy = () => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(true);
    setOpen(true);
    label("Copied");
    later("revert", () => {
      setCopied(false);
      label("Copy");
      if (!hover.current) setOpen(false);
    }, ms("--copy-revert", 1500));
  };

  return (
    <div className="t-copy" data-state={copied ? "copied" : "idle"}>
      <code>{value}</code>
      <button
        className="t-copy-btn"
        aria-label="Copy command"
        onClick={copy}
        onPointerEnter={() => {
          hover.current = true;
          if (!copied) setWidth(measure(span.current, "Copy"));
          later("open", () => setOpen(true), 80);
        }}
        onPointerLeave={() => {
          hover.current = false;
          clearTimeout(timers.current.open);
          if (!copied) setOpen(false);
        }}
      >
        <svg className="t-copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
        <svg className="t-copy-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </button>
      <div
        className="t-copy-tip"
        data-state={open ? "open" : "closed"}
        role="status"
        style={width ? { "--tip-w": width + "px" } : undefined}
      >
        <span ref={span} className={swapping ? "is-swap" : undefined}>{text}</span>
      </div>
    </div>
  );
}
```

# List row enter and exit

> New rows open from the top, removed rows fold.

- Page: https://transitions.dev/transitions/list-row-enter-and-exit/
- Live demo: https://transitions.dev/detail.html?t=list-row-enter-and-exit
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — List row enter and exit */

/*
  Usage:
    <div class="t-rows">
      <div class="t-row" data-state="open">
        <div class="t-row-clip">
          <div class="t-row-inner">Ada Park <span>$1,240</span></div>
        </div>
      </div>
    </div>

  Rows open and fold on grid-template-rows (0fr to 1fr), so nothing
  is measured. .t-row-clip must keep min-height: 0 and overflow:
  hidden, and padding belongs on .t-row-inner, never on .t-row.

  Add: insert the row with data-state="closed" (plus data-new for
  the flash), then set data-state="open" two frames later so the
  closed frame paints first. Remove data-new after --rows-flash-dur.

  Remove: set data-state="closed". The content fades and lifts by
  --rows-distance first, then the slot folds. Drop the row once
  --rows-exit + --rows-collapse has passed.
*/

:root {
  --rows-enter: 250ms;
  --rows-exit: 150ms;
  --rows-collapse: 200ms;
  --rows-distance: 4px;
  --rows-flash-dur: 1200ms;
  --rows-flash: rgba(23, 24, 28, 0.06);
  --rows-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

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

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — List row enter and exit (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useEffect, useRef, useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --rows-enter: 250ms;
  --rows-exit: 150ms;
  --rows-collapse: 200ms;
  --rows-distance: 4px;
  --rows-flash-dur: 1200ms;
  --rows-flash: rgba(23, 24, 28, 0.06);
  --rows-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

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
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p48")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p48";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-row ...).
// Rows open and fold on grid-template-rows, so nothing is measured.
// A new row mounts closed and opens two frames later; a removed row
// fades first, then its slot folds, then it leaves the list.
const PEOPLE = [
  { name: "Ada Park", amount: "$1,240" },
  { name: "Linus Moe", amount: "$980" },
  { name: "Grace Ito", amount: "$3,410" },
  { name: "Alan Ruiz", amount: "$615" },
  { name: "Margo Lee", amount: "$2,050" },
];
const MAX = 4;

const ms = (name) =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
const exitTime = () => ms("--rows-exit") + ms("--rows-collapse") + 40;

let uid = 0;

function Row({ person, enter, closing, onRemove }) {
  const [open, setOpen] = useState(!enter);
  const [isNew, setNew] = useState(enter);

  useEffect(() => {
    if (!enter) return;
    // Two frames: the closed state must paint before it can animate.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setOpen(true));
    });
    const t = setTimeout(() => setNew(false), ms("--rows-flash-dur") + ms("--rows-enter"));
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [enter]);

  return (
    <div className="t-row" data-state={open && !closing ? "open" : "closed"} data-new={isNew ? "" : undefined}>
      <div className="t-row-clip">
        <div className="t-row-inner">
          <span style={{ flex: 1 }}>{person.name}</span>
          <span>{person.amount}</span>
          <button type="button" aria-label={"Remove " + person.name} onClick={onRemove}>
            {"\u00d7"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AnimatedRows() {
  const [rows, setRows] = useState(() =>
    PEOPLE.slice(0, 3).map((person) => ({ id: ++uid, person, enter: false, closing: false }))
  );
  const next = useRef(3);
  const queued = useRef(0);
  const live = useRef(rows);
  live.current = rows;

  const remove = (id) => {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, closing: true } : r)));
    setTimeout(() => setRows((rs) => rs.filter((r) => r.id !== id)), exitTime());
  };

  const prepend = () => {
    const person = PEOPLE[next.current++ % PEOPLE.length];
    setRows((rs) => [{ id: ++uid, person, enter: true, closing: false }, ...rs]);
  };

  const add = () => {
    const open = live.current.filter((r) => !r.closing);
    if (open.length + queued.current < MAX) {
      prepend();
      return;
    }
    // Full: fold the last row out first, then open the new one.
    if (open.length) remove(open[open.length - 1].id);
    queued.current += 1;
    setTimeout(() => {
      queued.current -= 1;
      prepend();
    }, exitTime());
  };

  return (
    <div>
      <button type="button" onClick={add}>Add row</button>
      <div className="t-rows">
        {rows.map((r) => (
          <Row key={r.id} person={r.person} enter={r.enter} closing={r.closing} onRemove={() => remove(r.id)} />
        ))}
      </div>
    </div>
  );
}
```

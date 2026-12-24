# File dropzone

> Drag over, upload, then a quiet check.

- Page: https://transitions.dev/transitions/file-dropzone/
- Live demo: https://transitions.dev/detail.html?t=file-dropzone
- Plan: Free

## CSS

Namespaced classes and motion tokens you can retune. The reduced-motion guard ships with the snippet.

```css
/* Transitions.dev — File dropzone */

/*
  Usage:
    <div class="t-dropzone" role="button" tabindex="0">
      <span class="t-dropzone-icon"><svg><!-- upload --></svg></span>
      <span>Drop files to upload</span>
    </div>
    <div class="t-dropzone-files">
      <div class="t-dropzone-file" data-state="open">
        <div class="t-dropzone-row">
          <svg><!-- file --></svg>
          <div class="t-dropzone-meta">
            <div class="t-dropzone-name">brand-guide.pdf</div>
            <div class="t-dropzone-bar"><i></i></div>
          </div>
          <div class="t-dropzone-status">
            <span class="t-dropzone-pct">0%</span>
            <span class="t-dropzone-check"><svg><!-- check --></svg></span>
          </div>
        </div>
      </div>
    </div>

  Set `data-drag-over` on the zone while a file is over it (dragenter
  on, dragleave off): the border darkens, the zone grows a hair and the
  icon lifts.

  Each upload appends a `.t-dropzone-file` with data-state="closed" and
  flips it to "open" two frames later, so it fades and nudges down into
  the slot. The previous file goes to "closed" at the same time and is
  removed once it has faded. The slot has a fixed height and files stack
  in it, so the zone and the row never shift.

  JS writes the bar's `scale` every frame for --dropzone-upload. When it
  reaches 100% set `data-done` on the file: the bar folds away so the
  name settles to the centre, and the percentage cross-blurs into the
  check.
*/

:root {
  --dropzone-dur: 150ms;
  --dropzone-scale: 1.01;
  --dropzone-lift: 3px;
  --dropzone-upload: 1200ms;
  --dropzone-swap: 200ms;
  --dropzone-row-in: 250ms;
  --dropzone-row-out: 150ms;
  --dropzone-row-distance: 4px;
  --dropzone-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.t-dropzone {
  height: 132px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1.5px dashed rgba(0, 0, 0, 0.14);
  cursor: pointer;
  transition:
    border-color var(--dropzone-dur) ease,
    background-color var(--dropzone-dur) ease,
    scale var(--dropzone-dur) var(--dropzone-ease);
}
/* A file is over the zone: border darkens, zone grows a hair. */
.t-dropzone[data-drag-over] {
  border-color: #17181c;
  background: rgba(0, 0, 0, 0.04);
  scale: var(--dropzone-scale);
}
.t-dropzone-icon {
  display: grid;
  place-items: center;
  transition: translate var(--dropzone-dur) var(--dropzone-ease);
}
.t-dropzone[data-drag-over] .t-dropzone-icon {
  translate: 0 calc(var(--dropzone-lift) * -1);
}

/* A fixed slot the file rows stack in, so nothing around them moves.
   The negative margin cancels the file padding kept for the shadow. */
.t-dropzone-files {
  position: relative;
  height: 50px;
  margin: -3px;
}
.t-dropzone-file {
  position: absolute;
  inset: 0;
  padding: 3px;
  overflow: hidden;
}
.t-dropzone-row {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 44px;
  padding: 0 14px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 2px 3px rgba(0, 0, 0, 0.04);
  transition:
    opacity var(--dropzone-row-in) var(--dropzone-ease),
    translate var(--dropzone-row-in) var(--dropzone-ease);
}
/* New rows start here and open a frame later; old rows leave from here. */
.t-dropzone-file[data-state="closed"] .t-dropzone-row {
  opacity: 0;
  translate: 0 calc(var(--dropzone-row-distance) * -1);
  transition:
    opacity var(--dropzone-row-out) ease-out,
    translate var(--dropzone-row-out) ease-out;
}
.t-dropzone-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.t-dropzone-bar {
  height: 3px;
  border-radius: 3px;
  background: #e8e8ea;
  overflow: hidden;
  transition:
    opacity var(--dropzone-swap) ease,
    height var(--dropzone-swap) var(--dropzone-ease),
    margin-top var(--dropzone-swap) var(--dropzone-ease);
}
.t-dropzone-bar i {
  display: block;
  height: 100%;
  background: #17181c;
  transform-origin: left;
  scale: 0 1;
}
/* Done: the bar folds away so the name settles to the centre. */
.t-dropzone-file[data-done] .t-dropzone-bar {
  opacity: 0;
  height: 0;
  margin-top: -5px;
}
.t-dropzone-status {
  position: relative;
  width: 18px;
  height: 18px;
  flex: none;
}
.t-dropzone-status > * {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  transition:
    opacity var(--dropzone-swap) ease-in-out,
    scale var(--dropzone-swap) ease-in-out,
    filter var(--dropzone-swap) ease-in-out;
}
.t-dropzone-pct {
  font-size: 9.5px;
  font-variant-numeric: tabular-nums;
}
.t-dropzone-status .t-dropzone-check { opacity: 0; scale: 0.5; filter: blur(2px); }
.t-dropzone-file[data-done] .t-dropzone-check { opacity: 1; scale: 1; filter: blur(0); }
.t-dropzone-file[data-done] .t-dropzone-pct { opacity: 0; scale: 0.5; filter: blur(2px); }

/* Reduced motion: keep the fades and colour changes, drop the movement. */
@media (prefers-reduced-motion: reduce) {
  .t-dropzone,
  .t-dropzone-icon,
  .t-dropzone-row,
  .t-dropzone-bar,
  .t-dropzone-status > * {
    transition-property: opacity, border-color, background-color !important;
  }
  .t-dropzone[data-drag-over] { scale: 1; }
  .t-dropzone[data-drag-over] .t-dropzone-icon,
  .t-dropzone-file[data-state="closed"] .t-dropzone-row { translate: none; }
}
```

## React

Self-contained component; the styles inject themselves on first import.

```jsx
// Transitions.dev — File dropzone (React, self-contained)
// Drop into any React project — no extra CSS file needed.

import { useEffect, useRef, useState } from "react";

// ── Styles ──────────────────────────────────────────────
// Auto-injected on first import. Idempotent (guarded by
// the element id) and SSR-safe (no-ops without document).
const __TRANSITION_STYLES = `
:root {
  --dropzone-dur: 150ms;
  --dropzone-scale: 1.01;
  --dropzone-lift: 3px;
  --dropzone-upload: 1200ms;
  --dropzone-swap: 200ms;
  --dropzone-row-in: 250ms;
  --dropzone-row-out: 150ms;
  --dropzone-row-distance: 4px;
  --dropzone-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.t-dropzone {
  height: 132px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1.5px dashed rgba(0, 0, 0, 0.14);
  cursor: pointer;
  transition:
    border-color var(--dropzone-dur) ease,
    background-color var(--dropzone-dur) ease,
    scale var(--dropzone-dur) var(--dropzone-ease);
}
/* A file is over the zone: border darkens, zone grows a hair. */
.t-dropzone[data-drag-over] {
  border-color: #17181c;
  background: rgba(0, 0, 0, 0.04);
  scale: var(--dropzone-scale);
}
.t-dropzone-icon {
  display: grid;
  place-items: center;
  transition: translate var(--dropzone-dur) var(--dropzone-ease);
}
.t-dropzone[data-drag-over] .t-dropzone-icon {
  translate: 0 calc(var(--dropzone-lift) * -1);
}

/* A fixed slot the file rows stack in, so nothing around them moves.
   The negative margin cancels the file padding kept for the shadow. */
.t-dropzone-files {
  position: relative;
  height: 50px;
  margin: -3px;
}
.t-dropzone-file {
  position: absolute;
  inset: 0;
  padding: 3px;
  overflow: hidden;
}
.t-dropzone-row {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 44px;
  padding: 0 14px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 2px 3px rgba(0, 0, 0, 0.04);
  transition:
    opacity var(--dropzone-row-in) var(--dropzone-ease),
    translate var(--dropzone-row-in) var(--dropzone-ease);
}
/* New rows start here and open a frame later; old rows leave from here. */
.t-dropzone-file[data-state="closed"] .t-dropzone-row {
  opacity: 0;
  translate: 0 calc(var(--dropzone-row-distance) * -1);
  transition:
    opacity var(--dropzone-row-out) ease-out,
    translate var(--dropzone-row-out) ease-out;
}
.t-dropzone-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.t-dropzone-bar {
  height: 3px;
  border-radius: 3px;
  background: #e8e8ea;
  overflow: hidden;
  transition:
    opacity var(--dropzone-swap) ease,
    height var(--dropzone-swap) var(--dropzone-ease),
    margin-top var(--dropzone-swap) var(--dropzone-ease);
}
.t-dropzone-bar i {
  display: block;
  height: 100%;
  background: #17181c;
  transform-origin: left;
  scale: 0 1;
}
/* Done: the bar folds away so the name settles to the centre. */
.t-dropzone-file[data-done] .t-dropzone-bar {
  opacity: 0;
  height: 0;
  margin-top: -5px;
}
.t-dropzone-status {
  position: relative;
  width: 18px;
  height: 18px;
  flex: none;
}
.t-dropzone-status > * {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  transition:
    opacity var(--dropzone-swap) ease-in-out,
    scale var(--dropzone-swap) ease-in-out,
    filter var(--dropzone-swap) ease-in-out;
}
.t-dropzone-pct {
  font-size: 9.5px;
  font-variant-numeric: tabular-nums;
}
.t-dropzone-status .t-dropzone-check { opacity: 0; scale: 0.5; filter: blur(2px); }
.t-dropzone-file[data-done] .t-dropzone-check { opacity: 1; scale: 1; filter: blur(0); }
.t-dropzone-file[data-done] .t-dropzone-pct { opacity: 0; scale: 0.5; filter: blur(2px); }

/* Reduced motion: keep the fades and colour changes, drop the movement. */
@media (prefers-reduced-motion: reduce) {
  .t-dropzone,
  .t-dropzone-icon,
  .t-dropzone-row,
  .t-dropzone-bar,
  .t-dropzone-status > * {
    transition-property: opacity, border-color, background-color !important;
  }
  .t-dropzone[data-drag-over] { scale: 1; }
  .t-dropzone[data-drag-over] .t-dropzone-icon,
  .t-dropzone-file[data-state="closed"] .t-dropzone-row { translate: none; }
}
`;
if (typeof document !== "undefined" && !document.getElementById("transitions-p51")) {
  const __style = document.createElement("style");
  __style.id = "transitions-p51";
  __style.textContent = __TRANSITION_STYLES;
  document.head.appendChild(__style);
}

// Pair with the CSS from the CSS tab (.t-dropzone …).
// Drag over lifts the zone. Each upload opens a file row in a fixed slot
// while the previous one fades out above it; the bar fills, folds away,
// and the percentage cross-blurs into a check.
const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

const icon = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

function FileRow({ name, leaving }) {
  const bar = useRef(null);
  const pct = useRef(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  // Two frames closed so the start state paints, then open and run the
  // (simulated) upload. Swap the tick for your real progress.
  useEffect(() => {
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        setOpen(true);
        const total = ms("--dropzone-upload", 1200);
        const t0 = performance.now();
        const tick = (now) => {
          const p = total > 0 ? Math.max(0, Math.min(1, (now - t0) / total)) : 1;
          const e = 1 - Math.pow(1 - p, 2);
          if (bar.current) bar.current.style.scale = `${e} 1`;
          if (pct.current) pct.current.textContent = Math.round(e * 100) + "%";
          if (p < 1) raf = requestAnimationFrame(tick);
          else setDone(true);
        };
        raf = requestAnimationFrame(tick);
      });
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className="t-dropzone-file"
      data-state={open && !leaving ? "open" : "closed"}
      data-done={done ? "" : undefined}
    >
      <div className="t-dropzone-row">
        <svg {...icon} width="16" height="16" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
        </svg>
        <div className="t-dropzone-meta">
          <div className="t-dropzone-name">{name}</div>
          <div className="t-dropzone-bar"><i ref={bar} /></div>
        </div>
        <div className="t-dropzone-status">
          <span className="t-dropzone-pct" ref={pct}>0%</span>
          <span className="t-dropzone-check">
            <svg {...icon} width="14" height="14" strokeWidth="2.5">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}

export function FileDropzone() {
  const [files, setFiles] = useState([]);
  const [over, setOver] = useState(false);
  const nextId = useRef(0);

  const upload = (name) => {
    const id = ++nextId.current;
    // Every row already here starts leaving; it is dropped once faded.
    setFiles((list) => [...list.map((f) => ({ ...f, leaving: true })), { id, name, leaving: false }]);
    window.setTimeout(() => {
      setFiles((list) => list.filter((f) => !(f.leaving && f.id < id)));
    }, ms("--dropzone-row-out", 150) + 40);
  };

  return (
    <div style={{ width: 248, display: "flex", flexDirection: "column", gap: 8 }}>
      <div
        className="t-dropzone"
        role="button"
        tabIndex={0}
        data-drag-over={over ? "" : undefined}
        onDragEnter={(e) => { e.preventDefault(); setOver(true); }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer?.files?.[0];
          upload(f ? f.name : "file");
        }}
        onClick={() => upload("brand-guide.pdf")}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          upload("brand-guide.pdf");
        }}
      >
        <span className="t-dropzone-icon">
          <svg {...icon} width="16" height="16" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <path d="m17 8-5-5-5 5" />
            <path d="M12 3v12" />
          </svg>
        </span>
        <span>Drop files to upload</span>
      </div>
      <div className="t-dropzone-files">
        {files.map((f) => (
          <FileRow key={f.id} name={f.name} leaving={f.leaving} />
        ))}
      </div>
    </div>
  );
}
```

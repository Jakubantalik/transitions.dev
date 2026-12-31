<!-- Generated from transitions-dev 51-file-dropzone.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# File dropzone

## When to use

File uploads: attachment fields, avatar pickers, import screens. While a file is over the zone its border darkens, the zone grows a hair and the upload icon lifts, so the drop target is unmistakable. Each upload opens a file row under the zone, the progress bar fills, then the bar folds away and the percentage cross-blurs into a check.

The file slot is reserved up front and rows stack inside it, so nothing around the zone moves when a file arrives or replaces the last one: the new row fades and nudges in while the old one fades out above it.

## HTML usage

```html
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
```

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

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--dropzone-dur` | `150ms` | sourced from `--p51-dur` |
| `--dropzone-scale` | `1.01` | sourced from `--p51-scale` |
| `--dropzone-lift` | `3px` | sourced from `--p51-lift` |
| `--dropzone-upload` | `1200ms` | sourced from `--p51-upload` |
| `--dropzone-swap` | `200ms` | sourced from `--p51-swap-dur` |
| `--dropzone-row-in` | `250ms` | sourced from `--p51-row-in` |
| `--dropzone-row-out` | `150ms` | sourced from `--p51-row-out` |
| `--dropzone-row-distance` | `4px` | sourced from `--p51-row-distance` |
| `--dropzone-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p51-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --dropzone-dur: 150ms;
  --dropzone-scale: 1.01;
  --dropzone-lift: 3px;
  --dropzone-upload: 1200ms;
  --dropzone-swap: 200ms;
  --dropzone-row-in: var(--motion-list-enter); /* 250ms */
  --dropzone-row-out: var(--motion-list-exit); /* 150ms */
  --dropzone-row-distance: var(--motion-distance-enter); /* 4px */
  --dropzone-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
}
```

## CSS

```css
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

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// File dropzone. Drag over lifts the zone, each upload opens a file row
// in a fixed slot (the previous one fades out above it), the bar fills,
// then the bar folds away and the percentage turns into a check.
const zone = document.querySelector(".t-dropzone");
const files = document.querySelector(".t-dropzone-files");

const FILE_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>';
const CHECK_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

function retire(row) {
  if (row.dataset.state === "closed") return;
  row.dataset.state = "closed";
  setTimeout(() => row.remove(), ms("--dropzone-row-out", 150) + 40);
}

// Eased (out-quad) fill over --dropzone-upload. Swap this for your real
// upload progress; set data-done when it reaches 100%.
function progress(row) {
  const bar = row.querySelector(".t-dropzone-bar i");
  const pct = row.querySelector(".t-dropzone-pct");
  const total = ms("--dropzone-upload", 1200);
  const t0 = performance.now();
  const tick = (now) => {
    if (!row.isConnected) return;
    const p = total > 0 ? Math.max(0, Math.min(1, (now - t0) / total)) : 1;
    const e = 1 - Math.pow(1 - p, 2);
    bar.style.scale = `${e} 1`;
    pct.textContent = Math.round(e * 100) + "%";
    if (p < 1) requestAnimationFrame(tick);
    else row.setAttribute("data-done", "");
  };
  requestAnimationFrame(tick);
}

function upload(name) {
  files.querySelectorAll(".t-dropzone-file").forEach(retire);
  const row = document.createElement("div");
  row.className = "t-dropzone-file";
  row.dataset.state = "closed";
  row.innerHTML =
    `<div class="t-dropzone-row">${FILE_ICON}` +
    `<div class="t-dropzone-meta"><div class="t-dropzone-name"></div><div class="t-dropzone-bar"><i></i></div></div>` +
    `<div class="t-dropzone-status"><span class="t-dropzone-pct">0%</span><span class="t-dropzone-check">${CHECK_ICON}</span></div>` +
    `</div>`;
  row.querySelector(".t-dropzone-name").textContent = name;
  files.append(row);
  // Two frames so the closed state paints before the row opens.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    row.dataset.state = "open";
    progress(row);
  }));
}

const over = (on) => zone.toggleAttribute("data-drag-over", on);
zone.addEventListener("dragenter", (e) => { e.preventDefault(); over(true); });
zone.addEventListener("dragover", (e) => e.preventDefault());
zone.addEventListener("dragleave", (e) => { if (!zone.contains(e.relatedTarget)) over(false); });
zone.addEventListener("drop", (e) => {
  e.preventDefault();
  over(false);
  const f = e.dataTransfer?.files?.[0];
  upload(f ? f.name : "file");
});
// Click or Enter / Space: open your file picker here, then call upload().
zone.addEventListener("click", () => upload("brand-guide.pdf"));
zone.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  upload("brand-guide.pdf");
});
```

## Design system notes

**Serves:** File upload, dropzone, attachment field. **Category:** Inputs and forms.

### States and hooks

- Drag-over state on the zone, file rows with `data-state="open|closed"` like List rows.

### Radix / shadcn

With react-dropzone map `isDragActive` to the recipe's drag-over attribute. Real progress comes from `XMLHttpRequest.upload.onprogress`; the bar eases between reported values.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--dropzone-row-in` | `--motion-list-enter` | `250ms` |
| `--dropzone-row-out` | `--motion-list-exit` | `150ms` |
| `--dropzone-row-distance` | `--motion-distance-enter` | `4px` |
| `--dropzone-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

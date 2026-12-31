/*
 * transitions.dev / UI generation
 *
 * Plays an "agent is generating this" animation over any element, built from the element's own structure:
 * a dot field fades in, construction guides and corner handles appear, the outline and every part
 * (boxes, text lines, icon paths) are traced in small flowing dots, then the real UI is revealed behind a
 * scan line with a fade and a smooth ease-out.
 *
 * Variants (variant option)
 *   "ui"              the default: the component's dotted wireframe (outline, boxes, text lines, icons), then the reveal
 *   "text"            big type: every glyph traced along its real outline, then fading in    } handled by
 *   "small-text"      a dotted line through each line of text, the characters fading in      } text-image-generation.js,
 *   "image"           a frame, a tone sketch, a halftone of its pixels, colour dots, the photo } which ships alongside
 *   "auto"            text by size and images, in one block                                  }
 *   "generation"      the ui variant with its tuned look: fine dots, the real UI fading straight in (reveal "fade-in")
 *   "transform"       one version of a UI regenerating into the next: transform(oldEl, newEl) or { variant: "transform", to }
 *   "scan"            a UI on screen being scanned, left as it is: a diagonal band of dots sweeps over it, its dotted wireframe,
 *                     brackets, size tags and dust riding along (scan(el) or { variant: "scan" }; "shimmer" is the same)
 *   "analyze"         a UI on screen being analyzed: several parts tracked at once, each in a thin box with a name and its
 *                     coordinates on a leader, the targets tied together (analyze(el) or { variant: "analyze" })
 *   "regenerate"      over a UI already on screen: a band runs down it, the card turning to its dotted wireframe inside the band
 *   "scan-area"       an agent scanning an area, after a tracking HUD; style "reticle", "targets", "glitch" or "mesh"
 *                     (the UI stays visible; clear: true scans its empty space instead)
 *
 * Reveal (ui variant, reveal option)
 *   "fade"            the real UI wipes in behind a scan line, fading and sharpening (the default)
 *   "pixels"          the real UI is rendered in big pixels that come in cell by cell, then resolves step by step to sharp
 *   "fade-in"         the real UI simply fades in (optionally from a blur), no scan line
 *
 * Modes
 *   "skeleton"        the dotted drawing and the reveal
 *   "skeleton-texts"  the same, plus generation texts: an agent log, the motion CSS being written, a step line
 *
 * Usage
 *   import { generate } from "./ui-generation.js";
 *   const run = generate(el, { mode: "skeleton-texts" });
 *   await run.finished;          // resolves when the real UI is fully in
 *   run.cancel();                // stops and shows the element as it is
 *
 *   <div data-t-generate="skeleton"> ... </div>   + UIGeneration.auto()   (plays when it scrolls into view)
 *
 * No dependencies. Works with any framework: call it after the element has rendered.
 * Respects prefers-reduced-motion (a plain fade instead).
 */

import * as TIG from "./text-image-generation.js";

const NS = "http://www.w3.org/2000/svg";
const TEXT_IMAGE = ["text", "small-text", "image", "auto"]; // the variants text-image-generation.js draws
// the text and image variants take the same modes: skeleton → trace, skeleton-texts → trace-texts
const toTrace = (o) => Object.assign({}, o, { mode: /texts$/.test(o.mode || "") ? "trace-texts" : "trace" });
// a scrubbable build of the text and image variants (seek(ms)), for video tools: see 03-text.md
export const timeline = (el, options = {}) => TIG.timeline(el, toTrace(Object.assign({ variant: "text" }, options)));

// ─── timing: phases of a build, as fractions of `duration` (the reveal runs a little past 1) ───
const PH = {
  dots: [0, 0.3], probe: [0.02, 0.24], guides: [0.04, 0.3], outline: [0.1, 0.42],
  parts: [0.28, 0.74], reveal: [0.74, 1.055], clean: [0.84, 1.04],
};
const END = 1.09; // the build is over (and the overlay removed) at duration × END

const DEFAULTS = {
  mode: "skeleton",          // "skeleton" | "skeleton-texts"
  duration: 2400,            // ms for the drawing; the whole run is about duration × 1.09
  delay: 0,                  // ms before it starts
  steps: ["Planning layout", "Drawing structure", "Writing styles", "Adding motion"],
  done: "Ready",             // last step, shown when the UI is in (skeleton-texts)
  code: null,                // lines for the motion CSS panel; null = derived from the element
  title: null,               // name used in the generated CSS header; null = from aria-label / heading
  maxParts: 60,              // most parts traced (largest first when there are more)
  keys: 5,                   // key elements that get guides, handles and a size label
  reveal: "fade",            // "fade" | "pixels" | "fade-in": how the real UI comes in at the end
  // reveal "fade-in" (ms from the start, or null for the default share of `duration`):
  fadeAt: null,              // when the UI starts fading in (default 62% of duration)
  fadeIn: null,              // how long the fade takes (default 25%)
  fadeBlur: 0,               // px of blur it fades in from (0: none)
  // reveal "pixels" (ms from the start, or null for the default share of `duration`):
  pixelAt: null,             // when the UI starts coming in (default 59% of duration)
  pixelIn: null,             // how long its pixels take to come in, cell by cell (default 15%)
  pixelResolve: null,        // how long they take to sharpen, step by step (default 21%)
  pixelSize: 12,             // the first pixel size (px)
  pixelSteps: 6,             // how many sizes it steps through on the way to sharp
  // the dots (px unless noted)
  dotSize: null,             // the traced lines' dots (null: the CSS --gen-dot, 2.1px)
  dotGap: 4.8,               // the space between them along a line
  fieldDot: 1.05,            // the background dot field: dot radius
  fieldGap: 15,              // ... the grid spacing
  fieldStrength: 1,          // ... how strongly the resting dots show (×)
  fieldLit: 0.8,             // ... how much a lit dot grows (× its radius)
  rain: 1,                   // ... the dots falling down the columns while it draws (× strength, 0 off)
  guideDot: 1.6,             // the construction guides: dot size
  guideGap: 6.5,             // ... and spacing
  headSize: 2.4,             // the moving dot at the head of each line
  flyerSize: 1.6,            // the dots that fly in to the outline
  onDone: null,
};

// ─── small math ───
const clamp = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, p) => a + (b - a) * p;
const smooth = (a, b, x) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const win = (r, p) => clamp((p - r[0]) / (r[1] - r[0]));
const f2 = (n) => (+n).toFixed(2);
const hashN = (x) => { const v = Math.sin(x * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function bezier(x1, y1, x2, y2) {
  const cx = (t) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
  const cy = (t) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, m = 0.5; for (let i = 0; i < 28; i++) { m = (lo + hi) / 2; if (cx(m) < x) lo = m; else hi = m; } return cy(m); };
}
const OUT = bezier(0.16, 1, 0.3, 1);          // drawing: a soft, quick-settling ease-out
const SMOOTH_OUT = bezier(0.22, 1, 0.36, 1);  // reveal: --ease-smooth-out

function svg(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function rrPath(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${f2(x + r)} ${f2(y)}H${f2(x + w - r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(x + w)} ${f2(y + r)}V${f2(y + h - r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(x + w - r)} ${f2(y + h)}H${f2(x + r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(x)} ${f2(y + h - r)}V${f2(y + r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(x + r)} ${f2(y)}Z`;
}
// half an outline, from top centre to bottom centre, clockwise (dir 1) or counter-clockwise (dir 0)
function rrHalf(x, y, w, h, r, dir) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  const X = (v) => f2(x + v), Y = (v) => f2(y + v), R = f2(r);
  return dir
    ? `M${X(w / 2)} ${Y(0)}H${X(w - r)}A${R} ${R} 0 0 1 ${X(w)} ${Y(r)}V${Y(h - r)}A${R} ${R} 0 0 1 ${X(w - r)} ${Y(h)}H${X(w / 2)}`
    : `M${X(w / 2)} ${Y(0)}H${X(r)}A${R} ${R} 0 0 0 ${X(0)} ${Y(r)}V${Y(h - r)}A${R} ${R} 0 0 0 ${X(r)} ${Y(h)}H${X(w / 2)}`;
}
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// ─── 1. read the element: boxes, text lines, icon geometry, key elements ───
function measure(el, opts) {
  const R = el.getBoundingClientRect(), area = R.width * R.height, parts = [];
  const rel = (r) => ({ x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height });
  const alpha = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return c && c !== "transparent" ? 1 : 0; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? +p[3] : 1; };
  // (el itself is hidden while it builds, so the walk stops at it)
  const hidden = (n) => { for (let x = n; x && x !== el; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05) return true; } return false; };
  // the card's radius: its own, or that of a child that fills it
  let radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const walk = (node) => {
    for (const c of node.children) {
      if (c.matches("script, style, template, [data-t-generate-skip]") || hidden(c)) continue;
      const r = c.getBoundingClientRect(), cs = getComputedStyle(c);
      if (!r.width || !r.height) { walk(c); continue; }
      if (Math.abs(r.width - R.width) < 2 && Math.abs(r.height - R.height) < 2) radius = Math.max(radius, parseFloat(cs.borderTopLeftRadius) || 0);
      if (c instanceof SVGSVGElement) {
        if (r.width <= 120 && r.height <= 120) {
          const paths = [];
          for (const g of c.querySelectorAll("path, circle, ellipse, rect, line, polyline, polygon")) {
            if (g.closest("defs, clipPath, mask, symbol") || hidden(g)) continue;
            const m = g.getScreenCTM(); if (!m) continue;
            const attrs = {}; for (const a of ["d", "cx", "cy", "r", "rx", "ry", "x", "y", "width", "height", "x1", "y1", "x2", "y2", "points"]) if (g.hasAttribute(a)) attrs[a] = g.getAttribute(a);
            paths.push({ tag: g.tagName.toLowerCase(), attrs, m: [m.a, m.b, m.c, m.d, m.e - R.left, m.f - R.top] });
          }
          if (paths.length) parts.push({ kind: "icon", ...rel(r), paths, name: "svg" });
        }
        continue;
      }
      const big = r.width * r.height > area * 0.6, blurred = /blur/.test(cs.filter);
      const boxy = !big && !blurred && (alpha(cs.backgroundColor) > 0.02 || parseFloat(cs.borderTopWidth) > 0 || /^(IMG|CANVAS|VIDEO|INPUT|BUTTON|TEXTAREA|SELECT)$/.test(c.tagName) || cs.backgroundImage !== "none");
      if (boxy) {
        const interactive = /^(BUTTON|INPUT|A|SELECT|TEXTAREA)$/.test(c.tagName) || /button|tab|switch|checkbox|slider/.test(c.getAttribute("role") || "");
        const name = c.tagName === "INPUT" || c.tagName === "TEXTAREA" ? "input" : c.tagName === "BUTTON" || c.getAttribute("role") === "button" ? "button" : /^(IMG|CANVAS|VIDEO)$/.test(c.tagName) ? "image" : "frame";
        // ink: it draws something (a fill, a border, a shadow, an image); a bare button is a hit area, not a shape
        const ink = alpha(cs.backgroundColor) > 0.02 || (parseFloat(cs.borderTopWidth) > 0 && alpha(cs.borderTopColor) > 0.02) || cs.boxShadow !== "none" || cs.backgroundImage !== "none" || /^(IMG|CANVAS|VIDEO)$/.test(c.tagName);
        parts.push({ kind: "box", ...rel(r), r: Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2), interactive, name, ink, el: c });
      }
      for (const n of c.childNodes) {
        if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
        const rg = document.createRange(); rg.selectNodeContents(n); const lines = [];
        for (const q of rg.getClientRects()) {
          const last = lines[lines.length - 1], y = q.top - R.top;
          if (last && Math.abs(last.y - y) < 2) last.x2 = Math.max(last.x2, q.right - R.left); else lines.push({ x: q.left - R.left, x2: q.right - R.left, y, h: q.height });
        }
        if (lines.length) parts.push({ kind: "text", lines, x: Math.min(...lines.map((l) => l.x)), y: lines[0].y, w: Math.max(...lines.map((l) => l.x2 - l.x)), h: lines.reduce((a, l) => a + l.h, 0), name: "text", el: c });
      }
      walk(c);
    }
  };
  walk(el);
  // the same box twice (a button and the span that fills it) is drawn once
  for (let i = parts.length - 1; i > 0; i--) {
    const p = parts[i]; if (p.kind !== "box") continue;
    if (parts.some((q, j) => j < i && q.kind === "box" && Math.abs(q.x - p.x) < 1.5 && Math.abs(q.y - p.y) < 1.5 && Math.abs(q.w - p.w) < 1.5 && Math.abs(q.h - p.h) < 1.5)) parts.splice(i, 1);
  }
  // too many parts: keep the largest, in document order
  if (parts.length > opts.maxParts) {
    const keep = new Set([...parts].sort((a, b) => b.w * b.h - a.w * a.h).slice(0, opts.maxParts));
    for (let i = parts.length - 1; i >= 0; i--) if (!keep.has(parts[i])) parts.splice(i, 1);
  }
  // key elements: interactive boxes first, then the largest boxes
  const boxes = parts.filter((p) => p.kind === "box");
  [...boxes.filter((b) => b.interactive), ...boxes.filter((b) => !b.interactive).sort((a, b) => b.w * b.h - a.w * a.h)].slice(0, opts.keys).forEach((k) => (k.key = true));
  return { w: R.width, h: R.height, r: Math.min(radius, R.width / 2, R.height / 2), parts };
}

// ─── 2. the motion CSS the texts panel streams: the element's own values on the transitions.dev token scale ───
function deriveCode(el, M, title) {
  const hex = (c) => { const m = String(c).match(/[\d.]+/g); if (!m || (m[3] !== undefined && +m[3] === 0)) return null; return "#" + m.slice(0, 3).map((v) => Math.round(+v).toString(16).padStart(2, "0")).join(""); };
  const name = (title || el.getAttribute("aria-label") || (el.querySelector("h1,h2,h3,h4,strong,b") || {}).textContent || "component").trim().toLowerCase().slice(0, 32);
  const MOTION = { button: "transition: scale var(--duration-quick) var(--ease-smooth-out);", input: "transition: box-shadow var(--duration-fast) var(--ease-smooth-out);",
    text: "animation: rise-in var(--duration-fast) var(--ease-smooth-out);", image: "transition: opacity var(--duration-slow) var(--ease-in-out);", frame: "transition: opacity var(--duration-fast) var(--ease-smooth-out);" };
  const code = [`/* ${name} / motion */`, ":root {", "  --duration-quick: 150ms;", "  --duration-fast: 250ms;", "  --duration-slow: 400ms;", "  --ease-smooth-out: cubic-bezier(.22, 1, .36, 1);", "  --ease-in-out: ease-in-out;", "}"];
  M.parts.filter((p) => p.el && p.kind !== "icon").slice(0, 12).forEach((p, i) => {
    const cs = getComputedStyle(p.el), r = parseFloat(cs.borderTopLeftRadius) || 0;
    code.push(`.${p.name}-${String(i + 1).padStart(2, "0")} {`);
    if (p.kind === "box" && r) code.push(`  border-radius: ${r > 400 ? 999 : Math.round(r)}px;`);
    if (p.kind === "text") { code.push(`  font: ${parseFloat(cs.fontSize)}px/${Math.round(parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4)}px;`); const c = hex(cs.color); if (c) code.push(`  color: ${c};`); }
    const bg = p.kind === "box" && hex(cs.backgroundColor); if (bg) code.push(`  background: ${bg};`);
    code.push(`  ${MOTION[p.name] || MOTION.frame}`, "}");
  });
  return code;
}

// ─── 3. build the overlay ───
function buildOverlay(el, M, opts) {
  const R = el.getBoundingClientRect(), w = M.w, h = M.h, MG = 44, num = (v, d, lo) => Math.max(lo, Number.isFinite(+v) && v !== null ? +v : d);
  const SP = num(opts.fieldGap, 15, 4), DOT_GAP = num(opts.dotGap, 4.8, 1), GUIDE_GAP = num(opts.guideGap, 6.5, 1), HEAD = num(opts.headSize, 2.4, 0.5), FLY = num(opts.flyerSize, 1.6, 0.3);
  const layer = document.createElement("div");
  layer.className = "t-gen" + (opts.mode === "skeleton-texts" ? " t-gen--texts" : "");
  if (opts.dotSize) layer.style.setProperty("--gen-dot", +opts.dotSize + "px");
  layer.style.setProperty("--gen-guide-dot", num(opts.guideDot, 1.6, 0.3) + "px");
  layer.setAttribute("aria-hidden", "true"); // decoration only: assistive tech reads the real element
  Object.assign(layer.style, { left: f2(R.left + scrollX) + "px", top: f2(R.top + scrollY) + "px", width: f2(w) + "px", height: f2(h) + "px" });
  const root = svg("svg", { class: "t-gen-svg", width: f2(w), height: f2(h), viewBox: `0 0 ${f2(w)} ${f2(h)}` }, layer);
  document.body.appendChild(layer); el.__tGenLayer = layer; // in the page first: SVG geometry can only be measured once it renders
  const G = { el, layer, root, w, h, M: MG, n: (buildOverlay.n = (buildOverlay.n || 0) + 1), parts: [], keys: [], fieldDot: num(opts.fieldDot, 1.05, 0.2),
    fieldStrength: num(opts.fieldStrength, 1, 0), fieldLit: num(opts.fieldLit, 0.8, 0), rain: num(opts.rain, 1, 0) };
  const defs = svg("defs", {}, root);

  // dot field + matrix rain columns
  const dots = svg("g", {}, root); G.dots = []; let maxD = 0;
  for (let x = -Math.floor(MG / SP) * SP; x <= w + MG; x += SP) for (let y = -Math.floor(MG / SP) * SP; y <= h + MG; y += SP) {
    const d = Math.hypot(x - w / 2, y - h / 2), out = Math.max(0, -x, x - w, -y, y - h), col = Math.round(x / SP);
    G.dots.push({ el: svg("circle", { cx: x, cy: y, r: 1.1, class: "t-gen-dot" }, dots), x, y, d, edge: 1 - clamp(out / MG), inside: out === 0,
      v: 0.07 + 0.09 * hashN(col * 7.13 + G.n * 31.7), ph: hashN(col * 3.71 + G.n * 11.3) * 900, tr: 50 + 70 * hashN(col * 1.91 + G.n) });
    maxD = Math.max(maxD, d);
  }
  G.maxD = maxD; G.span = h + 2 * MG;

  const stroke = (d, parent, cls = "t-gen-wire", extra = {}) => { const e = svg("path", Object.assign({ d, class: cls }, extra), parent); return { el: e, L: e.getTotalLength(), gap: cls === "t-gen-guide" ? GUIDE_GAP : DOT_GAP }; };
  const head = (parent, r = HEAD) => svg("circle", { r, class: "t-gen-head", opacity: 0 }, parent);

  // probe, guides, size label
  G.probe = svg("path", { d: `M0 ${-MG}V${f2(h + MG)}`, class: "t-gen-guide t-gen-guide--dashed", opacity: 0 }, root);
  G.guides = [[-MG, 0, w + MG, 0], [w, -MG, w, h + MG], [w + MG, h, -MG, h], [0, h + MG, 0, -MG]].map(([a, b, c, d]) => stroke(`M${f2(a)} ${f2(b)}L${f2(c)} ${f2(d)}`, root, "t-gen-guide"));
  G.dim = svg("text", { x: 0, y: -10, class: "t-gen-label" }, root);

  // wireframe: wiped away behind the scan line
  const clip = svg("clipPath", { id: "t-gen-clip-" + G.n }, defs);
  G.clipRect = svg("rect", { x: -MG - 10, y: -MG, width: w + 2 * MG + 20, height: h + 2 * MG }, clip);
  const glow = svg("linearGradient", { id: "t-gen-glow-" + G.n, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  svg("stop", { offset: 0, class: "t-gen-glow-stop", "stop-opacity": 0 }, glow); svg("stop", { offset: 1, class: "t-gen-glow-stop", "stop-opacity": 0.12 }, glow);
  const wire = svg("g", { "clip-path": `url(#t-gen-clip-${G.n})`, class: "t-gen-wireframe" }, root); G.wire = wire;
  G.outline = [1, 0].map((dir) => Object.assign(stroke(rrHalf(0, 0, w, h, M.r, dir), wire), { head: head(wire, HEAD * 1.17) }));

  for (const P of M.parts) {
    const strokes = [];
    if (P.kind === "box" && P.key) [1, 0].forEach((dir) => strokes.push(Object.assign(stroke(rrHalf(P.x, P.y, P.w, P.h, P.r, dir), wire), { together: true })));
    else if (P.kind === "box") strokes.push(stroke(rrPath(P.x, P.y, P.w, P.h, P.r), wire));
    if (P.kind === "text") for (const ln of P.lines) {
      const y = ln.y + ln.h * 0.56, s = stroke(`M${f2(ln.x)} ${f2(y)}H${f2(ln.x2)}`, wire);
      s.caps = [svg("circle", { cx: f2(ln.x), cy: f2(y), r: HEAD * 0.7, class: "t-gen-head", opacity: 0 }, wire), svg("circle", { cx: f2(ln.x2), cy: f2(y), r: HEAD * 0.7, class: "t-gen-head", opacity: 0 }, wire)];
      strokes.push(s);
    }
    if (P.kind === "icon") for (const src of P.paths) {
      const [a, b, c, d] = src.m, k = Math.sqrt(Math.abs(a * d - b * c)) || 1;
      const g = svg("g", { transform: `matrix(${src.m.map((v) => (+v).toFixed(3)).join(" ")})`, style: `stroke-width:${(1.8 / k).toFixed(3)}` }, wire);
      const e = svg(src.tag, Object.assign({}, src.attrs, { class: "t-gen-wire" }), g);
      strokes.push({ el: e, L: e.getTotalLength ? e.getTotalLength() : 0, gap: DOT_GAP * 0.75, k, local: g });
    }
    if (!strokes.length) continue;
    strokes.forEach((s) => (s.head = head(s.local || wire, HEAD / (s.k || 1))));
    let ix = -1; strokes.forEach((s, i) => (s.idx = s.together && i > 0 && strokes[i - 1].together ? ix : ++ix)); strokes.n = ix + 1;
    G.parts.push({ strokes, b: { x: P.x, y: P.y, w: P.w, h: P.h }, name: P.name, key: !!P.key });
  }
  const N = G.parts.length, span = PH.parts[1] - PH.parts[0], dur = Math.min(0.2, span * 0.6);
  G.parts.forEach((pt, i) => { pt.t0 = PH.parts[0] + (N > 1 ? (span - dur) * (i / (N - 1)) : 0); pt.t1 = pt.t0 + dur; });

  // key elements: their own guides, corner handles and size label
  for (const pt of G.parts) {
    if (!pt.key) continue;
    const { x, y, w: bw, h: bh } = pt.b, E = 16;
    G.keys.push({ pt,
      guides: [[x - E, y, x + bw + E, y], [x + bw, y - E, x + bw, y + bh + E], [x + bw + E, y + bh, x - E, y + bh], [x, y + bh + E, x, y - E]].map(([a, b, c, d]) => stroke(`M${f2(a)} ${f2(b)}L${f2(c)} ${f2(d)}`, root, "t-gen-guide", { opacity: 0 })),
      handles: [[x, y], [x + bw, y], [x + bw, y + bh], [x, y + bh]].map(([hx, hy]) => ({ el: svg("rect", { x: -2, y: -2, width: 4, height: 4, class: "t-gen-handle", transform: `translate(${f2(hx)} ${f2(hy)}) scale(0)` }, root), x: hx, y: hy })),
      dim: svg("text", { x: f2(x), y: f2(y - 5), class: "t-gen-label t-gen-label--small", opacity: 0 }, root) });
  }

  // particles that land on the outline as it is drawn there
  const inv = (f) => { let lo = 0, hi = 1; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (OUT(m) < f) lo = m; else hi = m; } return lo; };
  G.flyers = [];
  for (let i = 0; i < 44; i++) {
    const half = G.outline[i % 2], f = 0.06 + 0.9 * (Math.floor(i / 2) / 21), pt = half.el.getPointAtLength(half.L * f);
    const ang = hashN(i * 9.1 + G.n) * Math.PI * 2, dist = 30 + 70 * hashN(i * 4.7 + G.n * 2), arr = PH.outline[0] + (PH.outline[1] - PH.outline[0]) * inv(f);
    G.flyers.push({ el: svg("circle", { r: FLY, class: "t-gen-flyer", opacity: 0 }, root), x0: pt.x + Math.cos(ang) * dist, y0: pt.y + Math.sin(ang) * dist, x1: pt.x, y1: pt.y, arr, s0: arr - 0.09 });
  }

  // reticle, card handles, coordinate readout, scan line
  G.ret = svg("path", { class: "t-gen-reticle", opacity: 0 }, root); G.tag = svg("text", { class: "t-gen-label t-gen-label--tag", opacity: 0 }, root);
  G.handles = [[0, 0, 0.17], [w, 0, 0.17], [w, h, 0.37], [0, h, 0.37]].map(([x, y, at]) => ({ el: svg("rect", { x: -2.5, y: -2.5, width: 5, height: 5, class: "t-gen-handle", transform: `translate(${f2(x)} ${f2(y)}) scale(0)` }, root), x, y, at }));
  G.read = svg("text", { class: "t-gen-label t-gen-label--small", opacity: 0 }, root);
  G.scan = svg("g", { opacity: 0 }, root);
  svg("rect", { x: 0, y: -28, width: w, height: 28, fill: `url(#t-gen-glow-${G.n})` }, G.scan);
  G.scanLine = svg("path", { d: `M-18 0H${f2(w + 18)}`, class: "t-gen-guide t-gen-guide--scan" }, G.scan);
  svg("circle", { cx: 0, cy: 0, r: 2.3, class: "t-gen-head" }, G.scan); svg("circle", { cx: w, cy: 0, r: 2.3, class: "t-gen-head" }, G.scan);

  // the points each stroke head visits, read once here so a frame only writes (no forced layout)
  for (const s of [...G.outline, ...G.parts.flatMap((pt) => pt.strokes)]) {
    const gap = s.gap / (s.k || 1); s.samples = [];
    for (let i = 0; i * gap <= s.L; i++) s.samples.push(s.el.getPointAtLength(i * gap));
  }

  // generation texts
  if (opts.mode === "skeleton-texts") buildTexts(G, el, M, opts);
  return G;
}

// does `node` contain `el`, across shadow roots (so web components and shadow-DOM hosts count as containers)?
function holds(node, el) { for (let x = el; x; x = x.parentNode || x.host) if (x === node) return true; return false; }

// is this viewport rect empty page (nothing but the element's own containers)? Overlays never count: they take no input.
function isFree(el, x0, y0, x1, y1) {
  if (x0 < 0 || y0 < 0 || x1 > innerWidth || y1 > innerHeight + 400) return false;
  for (let i = 0; i <= 3; i++) for (let j = 0; j <= 4; j++) {
    const x = lerp(x0, x1, i / 3), y = Math.min(innerHeight - 1, lerp(y0, y1, j / 4)), hit = document.elementFromPoint(x, y);
    if (hit && hit !== document.body && hit !== document.documentElement && !holds(hit, el)) return false;
  }
  return true;
}

function buildTexts(G, el, M, opts) {
  // panels beside the element where that space is empty, else one strip under it, else only the step line
  const r = el.getBoundingClientRect(), PW = Math.min(260, (innerWidth - r.width) / 2 - G.M - 24), gap = G.M + 14;
  const side = PW >= 150 && isFree(el, r.left - gap - PW, r.top, r.left - gap, r.bottom) && isFree(el, r.right + gap, r.top, r.right + gap + PW, r.bottom);
  const below = !side && isFree(el, r.left, r.bottom + 20, r.right, r.bottom + 150);
  G.textMode = side ? "side" : below ? "below" : "steps";
  const hexId = (k) => "0x" + Math.floor(hashN(k * 5.3 + G.n * 17.1) * 65535).toString(16).padStart(4, "0");
  G.logLines = G.parts.map((pt, i) => ({ head: `${hexId(i)}  ${pt.name.padEnd(7, " ")} ${String(Math.round(pt.b.x)).padStart(3, "0")},${String(Math.round(pt.b.y)).padStart(3, "0")}  ${(Math.round(pt.b.w) + "×" + Math.round(pt.b.h)).padEnd(7, " ")}`, t0: pt.t0, t1: pt.t1 }));
  G.code = opts.code || deriveCode(el, M, opts.title); G.codeChars = G.code.reduce((a, l) => a + l.length + 1, 0);
  const mk = (cls) => { const d = document.createElement("div"); d.className = cls; G.layer.appendChild(d); return d; };
  if (side) {
    G.logEl = mk("t-gen-panel t-gen-panel--log"); G.codeEl = mk("t-gen-panel t-gen-panel--code");
    G.logEl.style.right = `calc(100% + ${G.M + 14}px)`; G.codeEl.style.left = `calc(100% + ${G.M + 14}px)`;
    G.logEl.style.maxWidth = G.codeEl.style.maxWidth = PW + "px";
  } else if (below) {
    G.logEl = mk("t-gen-panel t-gen-panel--below");
  }
  G.stepEl = mk("t-gen-steps");
  if (!side && !below && !isFree(el, r.left, r.bottom + 20, r.right, r.bottom + 50)) G.stepEl.style.display = "none"; // no room at all: the drawing speaks for itself
  G.steps = [...opts.steps, opts.done].filter(Boolean);
  G.stepEl.innerHTML = G.steps.map((s) => `<div class="t-gen-step"><i></i><span></span></div>`).join("");
  [...G.stepEl.children].forEach((d, i) => (d.lastChild.textContent = G.steps[i]));
}

// ─── 4. one frame of the build: p = progress (0 → END), t = ms since start ───
const FLOW = 0.016;
function drawStroke(s, q, t) {
  const on = q > 0; s.el.style.opacity = on ? 1 : 0;
  if (on) {
    const gap = s.gap / (s.k || 1), n = Math.floor((s.L * Math.min(1, q)) / gap) + 1;
    if (n !== s.n) { s.n = n; s.el.style.strokeDasharray = `${`0 ${f2(gap)} `.repeat(n - 1)}0 ${f2(s.L + 10)}`; }
    s.el.style.strokeDashoffset = f2(-((t * FLOW) / (s.k || 1)) % gap);
  }
  if (s.head) {
    const live = (s.live = q > 0 && q < 1); s.head.setAttribute("opacity", live ? 1 : 0);
    if (live) { const gap = s.gap / (s.k || 1); s.pt = s.samples[Math.floor((s.L * q) / gap)]; s.head.setAttribute("cx", f2(s.pt.x)); s.head.setAttribute("cy", f2(s.pt.y)); }
  }
  if (s.caps) { s.caps[0].setAttribute("opacity", on ? 1 : 0); s.caps[1].setAttribute("opacity", q >= 1 ? 1 : 0); }
}

function frame(G, p, t, D) {
  const { w, h } = G, clean = 1 - smooth(PH.clean[0], PH.clean[1], p);
  // the real element: wiped in behind the scan line, fading and sharpening on a smooth ease-out
  const sq = SMOOTH_OUT(win(PH.reveal, p)), y = sq * (h + 6) - 3, fq = SMOOTH_OUT(win([PH.reveal[0], PH.reveal[1] + 0.03], p)), es = G.el.style;
  const pad = 80; // keeps the element's own shadow inside the clip
  if (G.px) G.px.at(t, es);
  else {
  es.opacity = p < PH.reveal[0] ? 0 : f2(fq);
  // past the bottom edge as the scan finishes, so the shadow below the element comes in with it (no pop when the clip goes)
  const yc = y + smooth(0.6, 1, sq) * pad;
  es.clipPath = p >= PH.reveal[1] ? G.prev.clipPath : `inset(-${pad}px -${pad}px ${f2(h - yc - 1)}px -${pad}px)`;
  es.filter = fq > 0 && fq < 0.99 ? `blur(${f2(3 * (1 - fq))}px)` : G.prev.filter;
  }
  // (with the pixel reveal the wireframe stays whole and fades as the pixels come in; no scan line)
  G.clipRect.setAttribute("y", f2(p < PH.reveal[0] || G.px ? -999 : y)); G.clipRect.setAttribute("height", f2(h + 2999));
  G.wire.setAttribute("opacity", f2(G.px ? 1 - 0.85 * G.px.q(t) : 1 - 0.6 * fq));
  G.scan.setAttribute("opacity", f2(!G.px && p >= PH.reveal[0] && p < PH.reveal[1] ? smooth(0, 0.12, sq) * (1 - smooth(0.85, 1, sq)) : 0));
  G.scan.setAttribute("transform", `translate(0 ${f2(y)})`);
  G.scanLine.style.strokeDashoffset = f2(-(t * FLOW * 2) % 5);

  // dot field: fading in all at once (no circle opening from the centre), matrix rain down the columns, lit by the probe and the reticle
  const fieldIn = smooth(0, 0.12, p), rainOn = G.rain * smooth(0.04, 0.2, p) * (1 - smooth(0.62, 0.86, p));
  const pw = win(PH.probe, p), probeX = lerp(-G.M, w + G.M, OUT(pw)), probeOp = pw > 0 && pw < 1 ? smooth(0, 0.1, pw) * (1 - smooth(0.85, 1, pw)) : 0;
  G.probe.setAttribute("transform", `translate(${f2(probeX)} 0)`); G.probe.setAttribute("opacity", f2(probeOp * 0.8));
  let rb = null, rOp = 0;
  const at = G.parts.reduce((k, pt, i) => (p >= pt.t0 ? i : k), -1);
  if (at >= 0 && p < PH.reveal[0] + 0.06) {
    const pt = G.parts[at], from = at ? G.parts[at - 1].b : { x: 0, y: 0, w, h }, q = OUT(clamp((p - pt.t0) / 0.05)), P = 5;
    rb = { x: lerp(from.x, pt.b.x, q) - P, y: lerp(from.y, pt.b.y, q) - P, w: lerp(from.w, pt.b.w, q) + 2 * P, h: lerp(from.h, pt.b.h, q) + 2 * P };
    rOp = smooth(PH.parts[0], PH.parts[0] + 0.04, p) * (1 - smooth(PH.reveal[0], PH.reveal[0] + 0.06, p));
    const l = Math.min(7, rb.w / 3, rb.h / 3), { x: X, y: Y, w: RW, h: RH } = rb;
    G.ret.setAttribute("d", `M${f2(X)} ${f2(Y + l)}V${f2(Y)}H${f2(X + l)}M${f2(X + RW - l)} ${f2(Y)}H${f2(X + RW)}V${f2(Y + l)}M${f2(X + RW)} ${f2(Y + RH - l)}V${f2(Y + RH)}H${f2(X + RW - l)}M${f2(X + l)} ${f2(Y + RH)}H${f2(X)}V${f2(Y + RH - l)}`);
    G.tag.setAttribute("x", f2(X)); G.tag.setAttribute("y", f2(Y - 4)); G.tag.textContent = `${pt.name} ${Math.round(pt.b.w)}×${Math.round(pt.b.h)}`;
  }
  G.ret.setAttribute("opacity", f2(rOp)); G.tag.setAttribute("opacity", f2(rOp));
  for (const d of G.dots) {
    const env = fieldIn, front = 0;
    const headY = ((t * d.v + d.ph) % (G.span + d.tr)) - G.M, back = headY - d.y;
    const rain = back >= 0 && back < d.tr ? (1 - back / d.tr) ** 1.6 * rainOn * env * d.edge : 0;
    const near = rb ? Math.max(0, 1 - Math.max(rb.x - d.x, d.x - rb.x - rb.w, rb.y - d.y, d.y - rb.y - rb.h, 0) / 16) * (d.x > rb.x && d.x < rb.x + rb.w && d.y > rb.y && d.y < rb.y + rb.h ? 1 : 0.6) : 0;
    const probe = probeOp > 0 ? Math.exp(-(((d.x - probeX) / 9) ** 2)) * probeOp * env : 0;
    const lit = Math.max(front, rain, near * rOp * 0.8, probe), under = G.px ? (d.inside ? 1 - smooth(0, 0.4, G.px.q(t)) : 1) : d.inside && p >= PH.reveal[0] && d.y < y ? 0 : 1; // gone where the real UI is in
    d.el.setAttribute("opacity", f2(Math.min(1, Math.max(env * 0.5 * G.fieldStrength * d.edge, lit * d.edge)) * clean * under));
    d.el.setAttribute("r", f2(G.fieldDot * (1 + lit * G.fieldLit)));
    d.el.classList.toggle("is-lit", lit > 0.35);
  }

  // guides, size label, outline, card handles, particles
  const gOp = 0.5 * (1 - smooth(0.66, 0.92, p));
  G.guides.forEach((g, i) => { const q = OUT(clamp((p - PH.guides[0] - i * 0.03) / (PH.guides[1] - PH.guides[0] - 0.09))); drawStroke(g, q, t); g.el.style.opacity = q > 0 ? gOp : 0; });
  const oq = OUT(win(PH.outline, p));
  G.dim.textContent = `${Math.round(w * oq)} × ${Math.round(h * oq)}   t+${(Math.min(p, 1) * D / 1000).toFixed(2)}s`;
  G.dim.setAttribute("opacity", f2(p > PH.outline[0] ? (1 - smooth(0.66, 0.9, p)) * 0.9 : 0));
  G.outline.forEach((s) => drawStroke(s, oq, t));
  G.handles.forEach((hd) => hd.el.setAttribute("transform", `translate(${f2(hd.x)} ${f2(hd.y)}) scale(${f2(OUT(clamp((p - hd.at) / 0.1)) * (1 - smooth(0.82, 0.96, p)))})`));
  for (const q of G.flyers) {
    const k = clamp((p - q.s0) / (q.arr - q.s0)), on = p >= q.s0 && p < q.arr + 0.01;
    q.el.setAttribute("opacity", on ? f2(smooth(0, 0.25, k)) : 0);
    if (on) { const e = OUT(k); q.el.setAttribute("cx", f2(lerp(q.x0, q.x1, e))); q.el.setAttribute("cy", f2(lerp(q.y0, q.y1, e))); }
  }
  // every part traced in order, icons stroke by stroke; key elements get guides, handles and a size label
  for (const pt of G.parts) { const q = clamp((p - pt.t0) / (pt.t1 - pt.t0)); pt.strokes.forEach((s) => drawStroke(s, OUT(clamp(q * pt.strokes.n - s.idx * 0.75)), t)); }
  const kOut = 1 - smooth(PH.reveal[0] - 0.02, PH.reveal[0] + 0.1, p);
  for (const K of G.keys) {
    const t0 = K.pt.t0 - 0.03, hq = OUT(clamp((p - K.pt.t0 - 0.04) / 0.08)), oq2 = OUT(clamp((p - K.pt.t0) / (K.pt.t1 - K.pt.t0)));
    K.guides.forEach((g, i) => { const q = OUT(clamp((p - t0 - i * 0.012) / 0.1)); drawStroke(g, q, t); g.el.style.opacity = q > 0 ? f2(0.5 * kOut) : 0; });
    K.handles.forEach((hd) => hd.el.setAttribute("transform", `translate(${f2(hd.x)} ${f2(hd.y)}) scale(${f2(hq * kOut)})`));
    K.dim.setAttribute("opacity", f2(p > t0 ? 0.9 * kOut : 0)); K.dim.textContent = `${Math.round(K.pt.b.w * oq2)} × ${Math.round(K.pt.b.h * oq2)}`;
  }
  // coordinate readout on the line being drawn
  let cur = null; for (const s of [...G.outline, ...G.parts.flatMap((pt) => pt.strokes)]) if (s.live && !s.local) cur = s;
  G.read.setAttribute("opacity", cur ? 1 : 0);
  if (cur) { G.read.setAttribute("x", f2(cur.pt.x + 6)); G.read.setAttribute("y", f2(cur.pt.y - 5)); G.read.textContent = `${String(Math.round(cur.pt.x)).padStart(3, "0")}·${String(Math.round(cur.pt.y)).padStart(3, "0")}`; }

  if (G.logLines) texts(G, p, t, D);
}

function texts(G, p, t, D) {
  const vis = smooth(0.03, 0.1, p) * (1 - smooth(0.9, 1.04, p)), blink = Math.floor(t / 260) % 2;
  // agent log: one line per part with its own progress bar
  const rows = G.textMode === "side" ? Math.max(6, Math.floor(G.h / 11)) : 6, shown = G.logLines.filter((l) => p >= l.t0);
  const done = G.logLines.filter((l) => p >= l.t1).length;
  const logRows = shown.slice(-rows).map((l) => {
    const k = clamp((p - l.t0) / 0.035), prog = clamp((p - l.t0) / (l.t1 - l.t0)), full = l.head + (prog >= 1 ? "[  ok  ]" : `[${"#".repeat(Math.round(prog * 6)).padEnd(6, ".")}]`);
    return full.slice(full.length - Math.ceil(full.length * k));
  });
  const head = `AGENT.LOG // PARTS ${String(done).padStart(2, "0")}/${String(G.logLines.length).padStart(2, "0")}`;
  if (G.logEl) G.logEl.style.opacity = f2(vis);
  // motion CSS: streams at a steady rate through the drawing
  const sk = clamp((p - 0.12) / 0.72), typed = Math.floor(G.codeChars * sk); let left = typed; const lines = [];
  for (const ln of G.code) { if (left <= 0) break; lines.push(ln.slice(0, left)); left -= ln.length + 1; }
  const tok = Math.round(typed / 3.4), secs = Math.max(0.1, (Math.min(p, 1) - 0.12) * D / 1000), caret = sk > 0 && sk < 1 && blink ? "_" : "";
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const codeHtml = lines.slice(-(G.textMode === "side" ? Math.max(8, Math.floor(G.h / 11)) : 4)).map((ln, i, a) => {
    const m = ln.match(/^(\s*)([\w-]+)(:)(.*)$/), c = i === a.length - 1 ? caret : "";
    return m ? `<div>${esc(m[1])}<b>${esc(m[2])}</b>:<em>${esc(m[4])}</em>${c}</div>` : `<div class="${/^\/\*/.test(ln) ? "is-comment" : /^[.:]/.test(ln) ? "is-selector" : ""}">${esc(ln)}${c}</div>`;
  }).join("");
  const foot = sk > 0 ? `${Math.round(tok / secs)} TOK/S · ${lines.length} LN · ${sk < 1 ? "WRITING" : "READY"}` : "";
  const logHtml = `<div class="t-gen-panel-head">${head}</div>` + logRows.map((r) => `<div>${esc(r)}</div>`).join("");
  if (G.codeEl) {
    G.codeEl.style.opacity = f2(vis);
    const sig = typed + "|" + caret; if (G.codeSig !== sig) { G.codeSig = sig; G.codeEl.innerHTML = `<div class="t-gen-panel-head">MOTION.CSS // ${String(tok).padStart(4, "0")} TOKENS</div>${codeHtml}<div class="t-gen-panel-foot">${foot}</div>`; }
    if (G.logSig !== logRows.join("|")) { G.logSig = logRows.join("|"); G.logEl.innerHTML = logHtml; }
  } else if (G.logEl) {
    const sig = logRows.join("|") + typed; if (G.logSig !== sig) { G.logSig = sig; G.logEl.innerHTML = logHtml + `<div class="t-gen-panel-foot">${foot}</div>`; }
  }
  // step line: each step for its share of the drawing, the last once the UI is in
  const n = G.steps.length, gone = smooth(0.98, 1.06, p);
  [...G.stepEl.children].forEach((s, i) => {
    const t0 = i < n - 1 ? (i / (n - 1)) * 0.95 : 0.95, t1 = i < n - 1 ? ((i + 1) / (n - 1)) * 0.95 : Infinity;
    const qi = OUT(clamp((p - t0) / 0.06)), qs = OUT(clamp((p - t1) / 0.05)), q = qi * (1 - Math.max(qs, gone));
    s.style.opacity = f2(q); s.style.transform = `translate(-50%, ${f2(5 * (1 - qi) - 5 * qs)}px)`;
    s.style.filter = q > 0.01 && q < 0.99 ? `blur(${f2(2 * (1 - q))}px)` : "none";
    s.classList.toggle("is-done", i === n - 1);
  });
}

// ─── 5. run ───
export function generate(el, options = {}) {
  if (TEXT_IMAGE.includes(options.variant)) return TIG.generate(el, toTrace(options));
  if (options.variant === "transform") return transform(el, options.to, options);
  if (options.variant === "generation") { // (options left undefined, as the attribute API passes them, keep the defaults)
    const given = Object.fromEntries(Object.entries(options).filter(([, v]) => v !== undefined));
    return generate(el, Object.assign({}, GENERATION_DEFAULTS, given, { variant: "ui", reveal: "fade-in" }));
  }
  if (options.variant === "scan" || options.variant === "shimmer") return shimmer(el, options);
  if (options.variant === "analyze") return analyze(el, options);
  if (options.variant === "regenerate") return regenerate(el, options);
  if (options.variant === "scan-area") return scanArea(el, options);
  const opts = Object.assign({}, DEFAULTS, options);
  if (typeof el === "string") el = document.querySelector(el);
  if (!el) throw new Error("UIGeneration: no element");
  if (el.__tGen) el.__tGen.cancel();
  const prev = { opacity: el.__tGenOpacity !== undefined ? el.__tGenOpacity : el.style.opacity, clipPath: el.style.clipPath, filter: el.style.filter, transition: el.style.transition,
    maskImage: el.style.maskImage, webkitMaskImage: el.style.webkitMaskImage, maskSize: el.style.maskSize, webkitMaskSize: el.style.webkitMaskSize, maskRepeat: el.style.maskRepeat, webkitMaskRepeat: el.style.webkitMaskRepeat };
  const restore = () => { Object.assign(el.style, prev); if (el.__tGenPx) { el.__tGenPx.remove(); el.__tGenPx = null; } };
  let resolve, raf = 0, timer = 0, G = null, stopped = false;
  const finished = new Promise((r) => (resolve = r));
  const finish = () => { if (stopped) return; stopped = true; cancelAnimationFrame(raf); clearTimeout(timer); if (G) G.layer.remove(); restore(); el.__tGen = null; if (opts.onDone) opts.onDone(el); resolve(el); };
  const run = { finished, cancel: finish, element: el };
  el.__tGen = run;

  // reduced motion: no drawing, a plain fade
  if (reduced()) {
    el.style.opacity = 0;
    timer = setTimeout(() => { el.style.transition = "opacity 200ms ease-out"; el.style.opacity = prev.opacity || ""; timer = setTimeout(finish, 220); }, opts.delay);
    return run;
  }
  el.style.opacity = 0; // hidden until its reveal
  timer = setTimeout(() => {
    requestAnimationFrame(() => {
      if (stopped) return;
      const D = Math.max(400, +opts.duration || DEFAULTS.duration);
      try { const M = measure(el, opts); G = buildOverlay(el, M, opts); G.prev = prev; if (opts.reveal === "pixels") G.px = pixelReveal(el, pixelTiming(opts, D)); if (opts.reveal === "fade-in") G.px = fadeReveal(opts, D); }
      catch (e) { if (el.__tGenLayer) el.__tGenLayer.remove(); G = null; console.warn("UIGeneration: could not build the overlay, showing the element", e); return finish(); }
      const t0 = performance.now();
      const tick = (now) => {
        if (stopped) return;
        const t = now - t0, p = t / D;
        follow(el, G.layer);
        frame(G, p, t, D);
        if (p >= END && (!G.px || t >= G.px.end)) return finish();
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
  }, opts.delay);
  return run;
}

// ─── transform: one version of a UI regenerating into the next ───
// The old version dissolves into its dotted wireframe behind a scan line, every part of it flows to where it sits in
// the new version (boxes move and resize, text lines grow or shrink, the card outline changes size), parts that are
// gone break up, new parts are traced in, then the new version comes in behind a second scan line.
//   transform(oldEl, newEl, { duration: 2800 })   or   generate(oldEl, { variant: "transform", to: newEl })
// Both versions must be laid out where they will be seen (for example stacked in one grid cell); the new one is hidden
// until its reveal, the old one is hidden at the end (hideFrom: false keeps it).
const TPH = { down: [0, 0.3], morph: [0.24, 0.72], up: [0.68, 1] };
const T_DEFAULTS = { duration: 2800, delay: 0, labels: true, versions: ["V1", "V2"], hideFrom: true, morph: true, onDone: null };
// the real morph: read the old version (dot field, probe, guides, reticle), morph, clean up
const TPH_M = { morph: [0.24, 0.84], clean: [0.86, 1] };
const MORPH_CURVE = [0.45, 0, 0.15, 1], MORPH_EASE = bezier(...MORPH_CURVE); // an in-out with a long, soft landing
let MORPH_N = 0;
// a version as shapes: its card outline, one box per box or icon, one line per line of text
function shapesOf(M, ox, oy) {
  const out = [];
  for (const P of M.parts) {
    if (P.kind === "text") for (const ln of P.lines) out.push({ kind: "line", x: ox + ln.x, x2: ox + ln.x2, y: oy + ln.y + ln.h * 0.56, name: "text" });
    else out.push({ kind: "box", x: ox + P.x, y: oy + P.y, w: P.w, h: P.h, r: P.kind === "icon" ? Math.min(P.w, P.h) / 2 : P.r, name: P.kind === "icon" ? "icon" : P.name });
  }
  return out;
}
// pairs each new shape with the old shape of the same kind (and role) that sat most nearly in the same place
function matchShapes(A, B, W, H) {
  const c = (s) => (s.kind === "line" ? [(s.x + s.x2) / 2, s.y, s.x2 - s.x, 0] : [s.x + s.w / 2, s.y + s.h / 2, s.w, s.h]);
  const cand = [];
  A.forEach((a, i) => B.forEach((b, j) => {
    if (a.kind !== b.kind) return;
    const [ax, ay, aw, ah] = c(a), [bx, by, bw, bh] = c(b);
    // like with like: a button stays a button, an icon an icon (a frame can still become a frame elsewhere)
    const cost = Math.hypot((ax - bx) / W, (ay - by) / H) + 0.35 * (Math.abs(aw - bw) / Math.max(aw, bw, 1) + Math.abs(ah - bh) / Math.max(ah, bh, 1)) + (a.name !== b.name ? 0.45 : 0);
    if (cost < 0.5) cand.push({ i, j, cost });
  }));
  cand.sort((p, q) => p.cost - q.cost);
  const ua = new Set(), ub = new Set(), pairs = [];
  for (const p of cand) if (!ua.has(p.i) && !ub.has(p.j)) { ua.add(p.i); ub.add(p.j); pairs.push([A[p.i], B[p.j]]); }
  return { pairs, gone: A.filter((_, i) => !ua.has(i)), added: B.filter((_, j) => !ub.has(j)) };
}
const shapeD = (s) => (s.kind === "line" ? `M${f2(s.x)} ${f2(s.y)}H${f2(Math.max(s.x, s.x2))}` : rrPath(s.x, s.y, Math.max(0.5, s.w), Math.max(0.5, s.h), s.r));
const mixShape = (a, b, q) => (a.kind === "line" ? { kind: "line", x: lerp(a.x, b.x, q), x2: lerp(a.x2, b.x2, q), y: lerp(a.y, b.y, q) } : { kind: "box", x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), w: lerp(a.w, b.w, q), h: lerp(a.h, b.h, q), r: lerp(a.r, b.r, q) });
const shapeBox = (s) => (s.kind === "line" ? { x: s.x, y: s.y - 6, w: s.x2 - s.x, h: 12 } : s);

export function transform(fromEl, toEl, options = {}) {
  const opts = Object.assign({}, T_DEFAULTS, options);
  if (typeof fromEl === "string") fromEl = document.querySelector(fromEl);
  if (typeof toEl === "string") toEl = document.querySelector(toEl);
  if (!fromEl || !toEl) throw new Error("UIGeneration.transform: needs the old and the new element");
  for (const e of [fromEl, toEl]) if (e.__tGen) e.__tGen.cancel();
  const keep = (e) => ({ opacity: e.style.opacity, clipPath: e.style.clipPath, filter: e.style.filter, visibility: e.style.visibility, transition: e.style.transition });
  const prevA = keep(fromEl), prevB = keep(toEl);
  let resolve, raf = 0, timer = 0, layer = null, stopped = false;
  const finished = new Promise((r) => (resolve = r)), cleanups = [];
  const finish = () => {
    if (stopped) return; stopped = true; cancelAnimationFrame(raf); clearTimeout(timer); if (layer) layer.remove(); cleanups.forEach((f) => f());
    Object.assign(fromEl.style, prevA); Object.assign(toEl.style, prevB);
    if (prevB.visibility === "hidden") toEl.style.visibility = ""; // the new version stays shown, however it waited
    if (opts.hideFrom) fromEl.style.visibility = "hidden";
    fromEl.__tGen = toEl.__tGen = null; if (opts.onDone) opts.onDone(toEl); resolve(toEl);
  };
  const run = { finished, cancel: finish, element: toEl };
  fromEl.__tGen = toEl.__tGen = run;
  toEl.style.visibility = "visible"; toEl.style.opacity = 0; // laid out, hidden until its reveal
  if (reduced()) { // a crossfade
    timer = setTimeout(() => {
      fromEl.style.transition = toEl.style.transition = "opacity 200ms ease-out";
      fromEl.style.opacity = 0; toEl.style.opacity = prevB.opacity || ""; timer = setTimeout(finish, 220);
    }, opts.delay);
    return run;
  }
  timer = setTimeout(() => requestAnimationFrame(() => {
    if (stopped) return;
    // a real morph where the browser has view transitions (morph: false keeps the dotted regeneration everywhere)
    const morph = opts.morph !== false && typeof document.startViewTransition === "function";
    try { (morph ? startMorph : start)(); } catch (e) { console.warn("UIGeneration.transform: could not build, swapping the versions", e); finish(); }
  }), opts.delay);

  function start() {
    const RA = fromEl.getBoundingClientRect(), RB = toEl.getBoundingClientRect(), mo = { maxParts: 80, keys: 0 };
    const A = measure(fromEl, mo), B = measure(toEl, mo), dx = RB.left - RA.left, dy = RB.top - RA.top;
    const SA = shapesOf(A, 0, 0), SB = shapesOf(B, dx, dy), W = Math.max(A.w, B.w), H = Math.max(A.h, B.h);
    const { pairs, gone, added } = matchShapes(SA, SB, W, H);
    const D = Math.max(1200, +opts.duration || T_DEFAULTS.duration), PAD = 80, DOT = 4.8;
    // overlay at the old version's place
    layer = document.createElement("div"); layer.className = "t-gen t-gen--transform"; layer.setAttribute("aria-hidden", "true");
    Object.assign(layer.style, { left: f2(RA.left + scrollX) + "px", top: f2(RA.top + scrollY) + "px", width: f2(A.w) + "px", height: f2(A.h) + "px" });
    const root = svg("svg", { class: "t-gen-svg", width: f2(A.w), height: f2(A.h) }, layer);
    document.body.appendChild(layer);
    const n = Math.round(Math.random() * 1e6), defs = svg("defs", {}, root);
    const clip = svg("clipPath", { id: "t-gen-tclip-" + n }, defs), clipRect = svg("rect", { x: -PAD - 40, y: -PAD, width: Math.max(A.w, dx + B.w) + 2 * PAD + 80, height: 0 }, clip);
    const wire = svg("g", { class: "t-gen-wireframe", "clip-path": `url(#t-gen-tclip-${n})` }, root);
    const dotted = (parent = wire) => { const e = svg("path", { class: "t-gen-wire", style: `stroke-dasharray:0 ${DOT}` }, parent); return e; };
    // the shapes: morphing pairs, parts going, parts coming; each one's moment follows its place, top first
    const span = TPH.morph[1] - TPH.morph[0], at = (y, wdt) => TPH.morph[0] + (span - wdt) * clamp(y / Math.max(1, Math.max(A.h, dy + B.h)));
    const M = pairs.map(([a, b]) => ({ a, b, el: dotted(), t0: at((shapeBox(a).y + shapeBox(b).y) / 2, 0.24), changed: Math.abs(shapeBox(a).x - shapeBox(b).x) + Math.abs(shapeBox(a).y - shapeBox(b).y) + Math.abs(shapeBox(a).w - shapeBox(b).w) + Math.abs(shapeBox(a).h - shapeBox(b).h) > 3 }));
    const G = gone.map((a) => ({ a, g: svg("g", {}, wire), t0: at(shapeBox(a).y, 0.16) })); G.forEach((o) => (o.el = dotted(o.g)));
    const N = added.map((b) => ({ b, el: dotted(), head: svg("circle", { r: 2.3, class: "t-gen-head", opacity: 0 }, wire), t0: at(shapeBox(b).y, 0.22) + 0.04 }));
    N.forEach((o) => { o.el.setAttribute("d", shapeD(o.b)); o.L = o.el.getTotalLength(); o.el.style.strokeDasharray = "none"; });
    const outline = dotted();
    const handles = [0, 1, 2, 3].map(() => svg("rect", { x: -2.5, y: -2.5, width: 5, height: 5, class: "t-gen-handle" }, root));
    const ret = svg("path", { class: "t-gen-reticle", opacity: 0 }, root), tag = svg("text", { class: "t-gen-label t-gen-label--tag", opacity: 0 }, root);
    const head = svg("text", { class: "t-gen-label", x: 0, y: -12, opacity: 0 }, root), count = svg("text", { class: "t-gen-label t-gen-label--small", x: f2(A.w), y: -12, "text-anchor": "end", opacity: 0 }, root);
    const scans = [0, 1].map(() => { const g = svg("g", { opacity: 0 }, root); svg("path", { class: "t-gen-guide t-gen-guide--scan" }, g); svg("circle", { r: 2.3, class: "t-gen-head" }, g); svg("circle", { r: 2.3, class: "t-gen-head" }, g); return g; });
    const scanAt = (g, x, w, y, op) => { g.setAttribute("opacity", f2(op)); g.setAttribute("transform", `translate(0 ${f2(y)})`); const [l, c1, c2] = g.children; l.setAttribute("d", `M${f2(x - 18)} 0H${f2(x + w + 18)}`); c1.setAttribute("cx", f2(x)); c2.setAttribute("cx", f2(x + w)); };
    const t0 = performance.now(), A_ = fromEl.style, B_ = toEl.style;
    const tick = (now) => {
      if (stopped) return;
      const t = now - t0, p = t / D;
      // 1. the old version goes down into its wireframe behind a scan line
      const qd = SMOOTH_OUT(win(TPH.down, p)), yd = qd * (A.h + 6) - 3;
      A_.clipPath = qd >= 1 ? "inset(0 0 100% 0)" : `inset(${f2(Math.max(0, yd))}px -${PAD}px -${PAD}px -${PAD}px)`;
      A_.filter = qd > 0 && qd < 1 ? `blur(${f2(1.5 * qd)}px)` : prevA.filter;
      scanAt(scans[0], 0, A.w, yd, qd > 0 && qd < 1 ? smooth(0, 0.1, qd) * (1 - smooth(0.85, 1, qd)) : 0);
      // 3. the new version comes in behind a second scan line, wiping the wireframe away
      const qu = SMOOTH_OUT(win(TPH.up, p)), yu = qu * (B.h + 6) - 3, fq = SMOOTH_OUT(win([TPH.up[0], TPH.up[1] + 0.04], p));
      B_.opacity = qu <= 0 ? 0 : f2(fq);
      B_.clipPath = qu >= 1 ? prevB.clipPath : `inset(-${PAD}px -${PAD}px ${f2(Math.max(0, B.h - yu - 1 - smooth(0.6, 1, qu) * PAD))}px -${PAD}px)`;
      B_.filter = fq > 0 && fq < 0.99 ? `blur(${f2(3 * (1 - fq))}px)` : prevB.filter;
      scanAt(scans[1], dx, B.w, dy + yu, qu > 0 && qu < 1 ? smooth(0, 0.1, qu) * (1 - smooth(0.85, 1, qu)) : 0);
      // the wireframe shows above the first line, below the second
      const top = qu > 0 ? dy + yu : -PAD, bottom = qd >= 1 ? Math.max(A.h, dy + B.h) + PAD : yd;
      clipRect.setAttribute("y", f2(top)); clipRect.setAttribute("height", f2(Math.max(0, bottom - top)));
      wire.setAttribute("opacity", f2(1 - 0.5 * fq));
      const flow = f2(-(t * FLOW) % DOT);
      // 2. the card outline and every part flow to the new version
      const qo = OUT(win([TPH.morph[0], TPH.morph[0] + span * 0.7], p)), card = mixShape({ kind: "box", x: 0, y: 0, w: A.w, h: A.h, r: A.r }, { kind: "box", x: dx, y: dy, w: B.w, h: B.h, r: B.r }, qo);
      outline.setAttribute("d", shapeD(card)); outline.style.strokeDashoffset = flow;
      const hOp = smooth(0.04, 0.14, p) * (1 - smooth(TPH.up[0], TPH.up[0] + 0.12, p));
      [[card.x, card.y], [card.x + card.w, card.y], [card.x + card.w, card.y + card.h], [card.x, card.y + card.h]].forEach(([x, y], i) => { handles[i].setAttribute("transform", `translate(${f2(x)} ${f2(y)}) scale(${f2(hOp)})`); });
      let cur = null;
      for (const m of M) {
        const q = OUT(clamp((p - m.t0) / 0.24)), s = mixShape(m.a, m.b, q);
        m.el.setAttribute("d", shapeD(s)); m.el.style.strokeDashoffset = flow;
        if (m.changed && q > 0 && q < 1) cur = { m, s, q };
      }
      for (const o of G) { // parts that are gone shrink to their centre and fade
        const q = OUT(clamp((p - o.t0) / 0.16)), b = shapeBox(o.a), cx = b.x + b.w / 2, cy = b.y + b.h / 2, k = 1 - 0.7 * q;
        o.el.setAttribute("d", shapeD(o.a)); o.g.setAttribute("transform", `translate(${f2(cx)} ${f2(cy)}) scale(${f2(k)}) translate(${f2(-cx)} ${f2(-cy)})`); o.g.setAttribute("opacity", f2(1 - q));
        o.el.style.strokeDashoffset = flow;
      }
      for (const o of N) { // new parts traced in, dot by dot, with a moving head
        const q = OUT(clamp((p - o.t0) / 0.22)), cnt = Math.floor((o.L * q) / DOT) + 1;
        o.el.style.opacity = q > 0 ? 1 : 0;
        if (q > 0 && cnt !== o.n) { o.n = cnt; o.el.style.strokeDasharray = `${`0 ${DOT} `.repeat(cnt - 1)}0 ${f2(o.L + 10)}`; }
        const live = q > 0 && q < 1; o.head.setAttribute("opacity", live ? 1 : 0);
        if (live) { const pt = o.el.getPointAtLength(Math.floor((o.L * q) / DOT) * DOT); o.head.setAttribute("cx", f2(pt.x)); o.head.setAttribute("cy", f2(pt.y)); }
      }
      // a reticle on the part changing now, with its size before and after
      const rOp = cur && opts.labels ? 1 : 0; ret.setAttribute("opacity", rOp); tag.setAttribute("opacity", rOp);
      if (cur) {
        const b = shapeBox(cur.s), P = 4, x = b.x - P, y = b.y - P, w = b.w + 2 * P, h = b.h + 2 * P, l = Math.min(7, w / 3, h / 3);
        ret.setAttribute("d", `M${f2(x)} ${f2(y + l)}V${f2(y)}H${f2(x + l)}M${f2(x + w - l)} ${f2(y)}H${f2(x + w)}V${f2(y + l)}M${f2(x + w)} ${f2(y + h - l)}V${f2(y + h)}H${f2(x + w - l)}M${f2(x + l)} ${f2(y + h)}H${f2(x)}V${f2(y + h - l)}`);
        const sz = (s) => (s.kind === "line" ? `${Math.round(s.x2 - s.x)}` : `${Math.round(s.w)}×${Math.round(s.h)}`);
        tag.setAttribute("x", f2(x)); tag.setAttribute("y", f2(y - 4)); tag.textContent = `${cur.m.a.name} ${sz(cur.m.a)} → ${sz(cur.m.b)}`;
      }
      // what is happening, above the card
      const lOp = opts.labels ? smooth(0.02, 0.1, p) * (1 - smooth(0.9, 1, p)) : 0;
      head.setAttribute("opacity", f2(lOp)); count.setAttribute("opacity", f2(lOp));
      head.setAttribute("y", f2(Math.min(0, dy) - 12)); count.setAttribute("y", f2(Math.min(0, dy) - 12)); count.setAttribute("x", f2(Math.max(A.w, dx + B.w)));
      const [va, vb] = (opts.versions || T_DEFAULTS.versions).map((v) => String(v).toUpperCase());
      head.textContent = p < TPH.morph[0] ? `READING ${va}` : p < TPH.up[0] ? `REGENERATING ${va} → ${vb}` : `${vb} READY`;
      const done = (list) => list.filter((o) => p >= o.t0).length;
      count.textContent = `MOVED ${String(done(M)).padStart(2, "0")}  NEW ${String(done(N)).padStart(2, "0")}  OUT ${String(done(G)).padStart(2, "0")}  ${Math.round(card.w)}×${Math.round(card.h)}`;
      if (p >= 1.06) return finish();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  // the real UI morphs: every matched part (and the card) moves and resizes into its place in the new version
  // through a view transition, its content changing over in place, under the generation effect's overlay
  function startMorph() {
    const RA = fromEl.getBoundingClientRect(), RB = toEl.getBoundingClientRect(), mo = { maxParts: 60, keys: 0 };
    const A = measure(fromEl, mo), B = measure(toEl, mo), dx = RB.left - RA.left, dy = RB.top - RA.top;
    const D = Math.max(1600, +opts.duration || T_DEFAULTS.duration), W = Math.max(A.w, B.w), H = Math.max(A.h, B.h);
    // a button's own label moves with the button: text whose element is also a box is not matched on its own
    const own = (M) => { const boxes = new Set(M.parts.filter((p) => p.kind === "box").map((p) => p.el)); return M.parts.filter((p) => !(p.kind === "text" && boxes.has(p.el))); };
    const PA = own(A).map((p) => Object.assign({}, p)), PB = own(B).map((p) => Object.assign({}, p, { x: p.x + dx, y: p.y + dy, lines: p.lines && p.lines.map((l) => ({ x: l.x + dx, x2: l.x2 + dx, y: l.y + dy, h: l.h })) }));
    const { pairs, gone, added } = matchShapes(PA, PB, W, H);
    const N = ++MORPH_N, MP = TPH_M.morph, ML = (MP[1] - MP[0]) * D; // the morph window, in ms
    // overlay over both versions
    const UX = Math.min(0, dx), UY = Math.min(0, dy), UW = Math.max(A.w, dx + B.w) - UX, UH = Math.max(A.h, dy + B.h) - UY, M = 44, SP = 15;
    layer = document.createElement("div"); layer.className = "t-gen t-gen--morph"; layer.setAttribute("aria-hidden", "true");
    Object.assign(layer.style, { left: f2(RA.left + scrollX) + "px", top: f2(RA.top + scrollY) + "px", width: f2(A.w) + "px", height: f2(A.h) + "px" });
    const root = svg("svg", { class: "t-gen-svg", width: f2(A.w), height: f2(A.h) }, layer);
    document.body.appendChild(layer);
    // dot field around both versions: a ripple from the centre, lit where the probe passes
    const field = svg("g", {}, root), dots = [], cx0 = UX + UW / 2, cy0 = UY + UH / 2; let maxD = 0;
    for (let x = UX - Math.floor(M / SP) * SP; x <= UX + UW + M; x += SP) for (let y = UY - Math.floor(M / SP) * SP; y <= UY + UH + M; y += SP) {
      const d = Math.hypot(x - cx0, y - cy0), out = Math.max(0, UX - x, x - UX - UW, UY - y, y - UY - UH);
      dots.push({ el: svg("circle", { cx: x, cy: y, r: 1.1, class: "t-gen-dot" }, field), x, y, d, edge: 1 - clamp(out / M) }); maxD = Math.max(maxD, d);
    }
    const probe = svg("path", { d: `M0 ${UY - M}V${f2(UY + UH + M)}`, class: "t-gen-guide t-gen-guide--dashed", opacity: 0 }, root);
    const wire = svg("g", { class: "t-gen-wireframe" }, root), DOT = 4.8;
    const dotted = (parent = wire) => svg("path", { class: "t-gen-wire", style: `stroke-dasharray:0 ${DOT}` }, parent);
    const guides = [0, 1, 2, 3].map(() => svg("path", { class: "t-gen-guide t-gen-guide--dashed" }, root));
    const outline = dotted(), handles = [0, 1, 2, 3].map(() => svg("rect", { x: -2.5, y: -2.5, width: 5, height: 5, class: "t-gen-handle" }, root));
    const dim = svg("text", { class: "t-gen-label", opacity: 0 }, root);
    const box = (p) => ({ kind: "box", x: p.x, y: p.y, w: p.w, h: p.h, r: p.kind === "icon" ? Math.min(p.w, p.h) / 2 : p.kind === "text" ? 3 : p.r || 0 });
    // each pair's morph starts a little later the lower it sits, so the card regenerates top first
    const delayOf = (y) => 0.28 * ML * clamp(y / Math.max(1, UY + UH));
    const MPR = pairs.map(([a, b]) => ({ a, b, el: dotted(), delay: delayOf(Math.min(a.y, b.y)) }));
    const GN = gone.map((a) => { const g = svg("g", {}, wire); return { a, g, el: dotted(g), at: MP[0] + delayOf(a.y) / D }; });
    const AD = added.map((b) => { const el = dotted(), s = box(b); el.setAttribute("d", rrPath(s.x, s.y, s.w, s.h, s.r)); const L = el.getTotalLength(); el.style.strokeDasharray = "none"; el.style.opacity = 0;
      return { b, el, L, head: svg("circle", { r: 2.3, class: "t-gen-head", opacity: 0 }, wire), at: MP[0] + 0.05 + 0.5 * (MP[1] - MP[0]) * clamp(b.y / Math.max(1, UY + UH)) }; });
    const fly = AD.map((o, i) => { const ang = hashN(i * 9.1 + N) * Math.PI * 2, dist = 40 + 50 * hashN(i * 4.7 + N), sx = o.b.x, sy = o.b.y;
      return { el: svg("circle", { r: 1.6, class: "t-gen-flyer", opacity: 0 }, root), x0: sx + Math.cos(ang) * dist, y0: sy + Math.sin(ang) * dist, x1: sx, y1: sy, arr: o.at, s0: o.at - 0.1 }; });
    const ret = svg("path", { class: "t-gen-reticle", opacity: 0 }, root), tag = svg("text", { class: "t-gen-label t-gen-label--tag", opacity: 0 }, root);
    const read = svg("text", { class: "t-gen-label t-gen-label--small", opacity: 0 }, root);
    const head = svg("text", { class: "t-gen-label", opacity: 0 }, root), count = svg("text", { class: "t-gen-label t-gen-label--small", "text-anchor": "end", opacity: 0 }, root);
    const qOf = (delay, p) => MORPH_EASE(clamp(((p - MP[0]) * D - delay) / Math.max(1, ML - delay)));
    let vt = null, style = null, started = false;
    const names = [];
    cleanups.push(() => { names.forEach((e) => (e.style.viewTransitionName = "")); if (style) style.remove(); if (vt && vt.skipTransition) try { vt.skipTransition(); } catch (e) {} });
    const begin = () => {
      started = true;
      // names: the card, each matched pair (an element once, whole elements only), the overlay (kept live on top)
      const used = new Set(), named = [];
      const whole = (e) => e && e.getClientRects().length === 1;
      MPR.forEach((m, i) => { const ea = m.a.el, eb = m.b.el; if (!ea || !eb || used.has(ea) || used.has(eb) || ea === fromEl || eb === toEl || !whole(ea) || !whole(eb)) return; used.add(ea); used.add(eb); m.name = `t-gen-${N}-${i}`; named.push(m); });
      const set = (e, n) => { e.style.viewTransitionName = n; if (n) names.push(e); };
      set(fromEl, `t-gen-${N}-card`); set(layer, `t-gen-${N}-ov`); named.forEach((m) => set(m.a.el, m.name));
      const ease = `cubic-bezier(${MORPH_CURVE.join(",")})`, dur = (ms, delay = 0) => `animation-duration:${Math.round(ms)}ms;animation-delay:${Math.round(delay)}ms;animation-timing-function:${ease};animation-fill-mode:both;`;
      style = document.createElement("style");
      style.textContent = [
        `::view-transition-group(t-gen-${N}-card),::view-transition-old(t-gen-${N}-card),::view-transition-new(t-gen-${N}-card){${dur(ML)}}`,
        ...named.map((m) => `::view-transition-group(${m.name}),::view-transition-old(${m.name}),::view-transition-new(${m.name}){${dur(ML - m.delay, m.delay)}}`),
        // text keeps its own size while it moves and changes over (stretched type looks broken); boxes, icons and the
        // card stretch with their group, which is what reads as a morph
        ...named.filter((m) => m.a.kind === "text").map((m) => `::view-transition-old(${m.name}),::view-transition-new(${m.name}){inline-size:auto;block-size:auto;object-fit:none}`),
        ...named.filter((m) => m.a.kind !== "text").map((m) => `::view-transition-old(${m.name}),::view-transition-new(${m.name}){inline-size:100%;block-size:100%;object-fit:fill}`),
        `::view-transition-old(t-gen-${N}-card),::view-transition-new(t-gen-${N}-card){inline-size:100%;block-size:100%;object-fit:fill}`,
        `::view-transition-old(t-gen-${N}-ov){display:none}::view-transition-group(t-gen-${N}-ov),::view-transition-new(t-gen-${N}-ov){animation:none}`,
        `::view-transition-old(root),::view-transition-new(root){animation-duration:${Math.round(ML)}ms}`,
      ].join("\n");
      document.head.appendChild(style);
      vt = document.startViewTransition(() => {
        named.forEach((m) => { m.a.el.style.viewTransitionName = ""; }); fromEl.style.viewTransitionName = "";
        fromEl.style.visibility = "hidden"; toEl.style.visibility = "visible"; toEl.style.opacity = prevB.opacity;
        set(toEl, `t-gen-${N}-card`); named.forEach((m) => set(m.b.el, m.name));
      });
      vt.finished.catch(() => {}).then(() => { names.forEach((e) => (e.style.viewTransitionName = "")); names.length = 0; if (style) { style.remove(); style = null; } });
    };
    const t0 = performance.now();
    const tick = (now) => {
      if (stopped) return;
      const t = now - t0, p = t / D, flow = f2(-(t * FLOW) % DOT), clean = 1 - smooth(TPH_M.clean[0], TPH_M.clean[1], p);
      if (!started && p >= MP[0]) begin();
      // dot field: ripple out, matrix-like shimmer while it works, lit under the probe
      const R = OUT(win([0, 0.3], p)) * (maxD + 60), pw = win([0.03, 0.26], p), probeX = lerp(UX - M, UX + UW + M, OUT(pw)), probeOp = pw > 0 && pw < 1 ? smooth(0, 0.1, pw) * (1 - smooth(0.85, 1, pw)) : 0;
      probe.setAttribute("transform", `translate(${f2(probeX)} 0)`); probe.setAttribute("opacity", f2(probeOp * 0.8));
      for (const d of dots) {
        const env = clamp((R - d.d) / 50), front = p < 0.35 ? Math.exp(-(((R - d.d - 6) / 14) ** 2)) : 0, lit = Math.max(front, probeOp > 0 ? Math.exp(-(((d.x - probeX) / 9) ** 2)) * probeOp : 0);
        d.el.setAttribute("opacity", f2(Math.max(env * 0.5, lit) * d.edge * clean)); d.el.setAttribute("r", f2(1.05 + lit * 0.85)); d.el.classList.toggle("is-lit", lit > 0.35);
      }
      // the card: outline, guides past its edges, corner handles and its size, all following the morph
      const qc = qOf(0, p), card = mixShape({ kind: "box", x: 0, y: 0, w: A.w, h: A.h, r: A.r }, { kind: "box", x: dx, y: dy, w: B.w, h: B.h, r: B.r }, qc), gIn = OUT(win([0.04, 0.24], p));
      outline.setAttribute("d", shapeD(card)); outline.style.strokeDashoffset = flow; outline.style.opacity = f2(gIn * clean);
      const E = 22, gl = [[card.x - E, card.y, card.x + card.w + E, card.y], [card.x + card.w, card.y - E, card.x + card.w, card.y + card.h + E], [card.x + card.w + E, card.y + card.h, card.x - E, card.y + card.h], [card.x, card.y + card.h + E, card.x, card.y - E]];
      guides.forEach((g, i) => { const [x1, y1, x2, y2] = gl[i]; g.setAttribute("d", `M${f2(x1)} ${f2(y1)}L${f2(lerp(x1, x2, gIn))} ${f2(lerp(y1, y2, gIn))}`); g.style.opacity = f2(0.5 * clean); g.style.strokeDashoffset = flow; });
      [[card.x, card.y], [card.x + card.w, card.y], [card.x + card.w, card.y + card.h], [card.x, card.y + card.h]].forEach(([x, y], i) => handles[i].setAttribute("transform", `translate(${f2(x)} ${f2(y)}) scale(${f2(OUT(win([0.1 + i * 0.02, 0.2 + i * 0.02], p)) * clean)})`));
      dim.setAttribute("x", f2(card.x)); dim.setAttribute("y", f2(card.y - 10)); dim.setAttribute("opacity", f2(gIn * clean * 0.9));
      dim.textContent = `${Math.round(card.w)} × ${Math.round(card.h)}   t+${(Math.min(p, 1) * D / 1000).toFixed(2)}s`;
      // every matched part: a dotted outline riding along with the real part as it morphs
      let cur = null;
      for (const m of MPR) {
        const q = qOf(m.delay, p), s = mixShape(box(m.a), box(m.b), q), traced = OUT(win([0.08, 0.26], p));
        m.el.setAttribute("d", shapeD(s)); m.el.style.strokeDashoffset = flow; m.el.style.opacity = f2(traced * 0.7 * (1 - smooth(0.85, 1, q)) * clean);
        if (q > 0 && q < 1) cur = { s, m };
      }
      // parts that are gone dissolve: their outline shrinks to dots and fades
      for (const o of GN) { const q = OUT(clamp((p - o.at) / 0.16)), s = box(o.a), cx = s.x + s.w / 2, cy = s.y + s.h / 2, k = 1 - 0.7 * q;
        o.el.setAttribute("d", shapeD(s)); o.g.setAttribute("transform", `translate(${f2(cx)} ${f2(cy)}) scale(${f2(k)}) translate(${f2(-cx)} ${f2(-cy)})`); o.g.setAttribute("opacity", f2(OUT(win([0.08, 0.2], p)) * (1 - q))); o.el.style.strokeDashoffset = flow; }
      // new parts: dots fly in, their outline is traced dot by dot, then the real part fades up inside it
      for (const o of AD) { const q = OUT(clamp((p - o.at) / 0.2)), cnt = Math.floor((o.L * q) / DOT) + 1;
        o.el.style.opacity = q > 0 ? f2(1 - 0.7 * smooth(0.85, 1, p)) : 0; if (q > 0 && cnt !== o.n) { o.n = cnt; o.el.style.strokeDasharray = `${`0 ${DOT} `.repeat(cnt - 1)}0 ${f2(o.L + 10)}`; }
        o.el.style.strokeDashoffset = flow; const live = q > 0 && q < 1; o.head.setAttribute("opacity", live ? 1 : 0);
        if (live) { const pt = o.el.getPointAtLength(Math.floor((o.L * q) / DOT) * DOT); o.head.setAttribute("cx", f2(pt.x)); o.head.setAttribute("cy", f2(pt.y)); if (!cur) cur = { s: box(o.b), m: { a: null, b: o.b }, pt }; } }
      for (const q of fly) { const k = clamp((p - q.s0) / (q.arr - q.s0)), on = p >= q.s0 && p < q.arr + 0.01; q.el.setAttribute("opacity", on ? f2(smooth(0, 0.25, k)) : 0);
        if (on) { const e = OUT(k); q.el.setAttribute("cx", f2(lerp(q.x0, q.x1, e))); q.el.setAttribute("cy", f2(lerp(q.y0, q.y1, e))); } }
      // the reticle: hopping over the old version's parts while it reads them, then on whatever is changing
      if (!cur && p < MP[0] && p > 0.06 && PA.length) { const k = Math.floor(t / 110) % PA.length; cur = { s: box(PA[k]), m: { a: PA[k], b: null } }; }
      const rOp = cur && opts.labels ? clean : 0; ret.setAttribute("opacity", f2(rOp)); tag.setAttribute("opacity", f2(rOp)); read.setAttribute("opacity", f2(rOp));
      if (cur) {
        const b = cur.s, P = 4, x = b.x - P, y = b.y - P, w = b.w + 2 * P, h = b.h + 2 * P, l = Math.min(7, w / 3, h / 3);
        ret.setAttribute("d", `M${f2(x)} ${f2(y + l)}V${f2(y)}H${f2(x + l)}M${f2(x + w - l)} ${f2(y)}H${f2(x + w)}V${f2(y + l)}M${f2(x + w)} ${f2(y + h - l)}V${f2(y + h)}H${f2(x + w - l)}M${f2(x + l)} ${f2(y + h)}H${f2(x)}V${f2(y + h - l)}`);
        const sz = (s) => `${Math.round(s.w)}×${Math.round(s.h)}`, nm = (cur.m.a || cur.m.b).name;
        tag.setAttribute("x", f2(x)); tag.setAttribute("y", f2(y - 4));
        tag.textContent = cur.m.a && cur.m.b ? `${nm} ${sz(cur.m.a)} → ${sz(cur.m.b)}` : cur.m.b ? `+ ${nm} ${sz(cur.m.b)}` : `${nm} ${sz(cur.m.a)}`;
        const pt = cur.pt || { x: b.x + b.w, y: b.y + b.h };
        read.setAttribute("x", f2(pt.x + 6)); read.setAttribute("y", f2(pt.y + 9)); read.textContent = `${String(Math.round(pt.x)).padStart(3, "0")}·${String(Math.round(pt.y)).padStart(3, "0")}`;
      }
      // what is happening, above the card
      const [va, vb] = (opts.versions || T_DEFAULTS.versions).map((v) => String(v).toUpperCase()), lOp = opts.labels ? smooth(0.02, 0.1, p) * clean : 0;
      head.setAttribute("opacity", f2(lOp)); count.setAttribute("opacity", f2(lOp));
      head.setAttribute("x", f2(UX)); head.setAttribute("y", f2(UY - 30)); count.setAttribute("x", f2(UX + UW)); count.setAttribute("y", f2(UY - 30));
      head.textContent = p < MP[0] ? `READING ${va}` : p < MP[1] ? `MORPHING ${va} → ${vb}` : `${vb} READY`;
      const n = (list, key = "at") => list.filter((o) => p >= (o[key] !== undefined ? o[key] : MP[0] + o.delay / D)).length;
      count.textContent = `MORPH ${String(n(MPR, "x")).padStart(2, "0")}  NEW ${String(n(AD)).padStart(2, "0")}  OUT ${String(n(GN)).padStart(2, "0")}`;
      if (p >= 1) return finish();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  return run;
}

// Plays every [data-t-generate] element once it scrolls into view.
// data-t-generate="skeleton" | "skeleton-texts", optional data-t-generate-variant (ui | text | small-text | image | auto)
// and data-t-generate-duration / -delay (ms).
// ─── reveal "pixels": the real UI rendered in big pixels (an SVG pixelate filter on the element itself), coming in
// cell by cell in a dithered order, then resolving step by step to sharp. at(ms, style); q(ms) is 0..1 over all of it ───
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// the reveal's timing (ms) and its pixel sizes: from pixelSize down to 2 in pixelSteps steps, each a little finer
function pixelTiming(o, D) {
  const at = o.pixelAt ?? 0.59 * D, inMs = Math.max(1, o.pixelIn ?? 0.152 * D), res = Math.max(1, o.pixelResolve ?? 0.21 * D);
  const B0 = Math.max(2, Math.round(+o.pixelSize || 12)), n = Math.max(1, Math.round(+o.pixelSteps || 6)), sizes = [];
  for (let i = 0; i < n; i++) { const b = Math.max(2, Math.round(B0 * Math.pow(2 / B0, n > 1 ? i / (n - 1) : 0))); if (!sizes.includes(b)) sizes.push(b); }
  return { at, inMs, res, sizes };
}
function pixelReveal(el, T) {
  const R = el.getBoundingClientRect(), w = Math.ceil(R.width), h = Math.ceil(R.height), STEPS = T.sizes, B0 = STEPS[0], n = (pixelReveal.n = (pixelReveal.n || 0) + 1);
  // the filter lives in the element's own tree (a shadow root, or the document), where url(#id) finds it
  const host = el.getRootNode() instanceof ShadowRoot ? el.getRootNode() : document.body;
  const wrap = document.createElementNS(NS, "svg"); wrap.setAttribute("width", 0); wrap.setAttribute("height", 0); wrap.setAttribute("aria-hidden", "true");
  Object.assign(wrap.style, { position: "absolute", width: 0, height: 0, overflow: "hidden" });
  const id = `t-gen-px-${n}`, filter = svg("filter", { id, x: -0.2, y: -0.2, width: 1.4, height: 1.4, "color-interpolation-filters": "sRGB" }, wrap);
  const flood = svg("feFlood", { "flood-color": "#000" }, filter), comp = svg("feComposite", {}, filter);
  svg("feTile", { result: "grid" }, filter); svg("feComposite", { in: "SourceGraphic", in2: "grid", operator: "in" }, filter);
  const dil = svg("feMorphology", { operator: "dilate" }, filter);
  host.appendChild(wrap); el.__tGenPx = wrap;
  // one sample per block (its centre), then each sample grown back to the block
  const setB = (B) => { const c = Math.max(0, B / 2 - 1); flood.setAttribute("x", c); flood.setAttribute("y", c); flood.setAttribute("width", 2); flood.setAttribute("height", 2);
    comp.setAttribute("width", B); comp.setAttribute("height", B); comp.setAttribute("x", 0); comp.setAttribute("y", 0); dil.setAttribute("radius", B / 2); };
  // the cells, in a dither order with a little noise; the mask is redrawn only when the count changes
  const cols = Math.ceil(w / B0), rows = Math.ceil(h / B0), order = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) order.push({ x, y, o: BAYER4[(y % 4) * 4 + (x % 4)] + 6 * hashN(x * 13.1 + y * 7.7 + n) });
  order.sort((a, b) => a.o - b.o);
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const cx = cv.getContext("2d");
  let shown = -1, B = 0, masked = false;
  const end = T.at + T.inMs + T.res;
  return {
    end, q: (t) => clamp((t - T.at) / (end - T.at)),
    at(t, es) {
      if (t <= T.at) { es.opacity = 0; return; }
      es.opacity = "";
      if (t >= end) { if (B) { es.filter = ""; B = 0; } if (masked) { es.maskImage = es.webkitMaskImage = ""; masked = false; } return; }
      const k = Math.floor(clamp((t - T.at) / T.inMs) * order.length);
      if (k < order.length) {
        if (k !== shown) {
          shown = k; cx.clearRect(0, 0, w, h); cx.fillStyle = "#000";
          for (let i = 0; i < k; i++) cx.fillRect(order[i].x * B0, order[i].y * B0, B0, B0);
          const url = `url(${cv.toDataURL()})`;
          es.maskImage = es.webkitMaskImage = url; es.maskSize = es.webkitMaskSize = `${w}px ${h}px`; es.maskRepeat = es.webkitMaskRepeat = "no-repeat"; masked = true;
        }
      } else if (masked) { es.maskImage = es.webkitMaskImage = ""; masked = false; }
      // the first size while the cells come in, then each size an equal share of the resolve
      const step = t < T.at + T.inMs ? 0 : Math.min(STEPS.length, Math.floor(clamp((t - T.at - T.inMs) / T.res) * STEPS.length) + 1);
      const nb = step < STEPS.length ? STEPS[step] : 0;
      if (nb !== B) { B = nb; if (B) { setB(B); es.filter = `url(#${id})`; } else es.filter = ""; }
    },
  };
}

// ─── reveal "fade-in": the real UI fades in on a smooth ease-out (from a blur, if fadeBlur), same shape as pixelReveal ───
function fadeReveal(o, D) {
  const at = o.fadeAt ?? 0.62 * D, dur = Math.max(1, o.fadeIn ?? 0.25 * D), blur = Math.max(0, +o.fadeBlur || 0), end = at + dur;
  return {
    end, q: (t) => clamp((t - at) / dur),
    at(t, es) {
      const k = SMOOTH_OUT(clamp((t - at) / dur));
      es.opacity = t <= at ? 0 : k >= 0.999 ? "" : f2(k);
      es.filter = blur > 0 && k > 0 && k < 0.999 ? `blur(${f2(blur * (1 - k))}px)` : "";
    },
  };
}

// the parts a scan follows: what you can see (not the bare hit areas around it)
const shown = (M) => Object.assign({}, M, { parts: M.parts.filter((P) => P.kind !== "box" || P.ink) });

// ─── shared by regenerate and scan: a run over an element, drawn by a function of the time (seekable: run.at(ms)) ───
function overlayRun(el, opts, setup) {
  if (typeof el === "string") el = document.querySelector(el);
  if (!el) throw new Error("UIGeneration: no element");
  if (el.__tGen) el.__tGen.cancel();
  let resolve, raf = 0, timer = 0, L = null, stopped = false;
  const finished = new Promise((r) => (resolve = r));
  const finish = () => { if (stopped) return; stopped = true; cancelAnimationFrame(raf); clearTimeout(timer); if (L) L.remove(); if (opts.onDone) opts.onDone(el); el.__tGen = null; resolve(el); };
  const run = { finished, cancel: finish, element: el, at: (ms) => L && L.at(ms) };
  el.__tGen = run;
  if (reduced()) { timer = setTimeout(finish, opts.delay); return run; }
  timer = setTimeout(() => requestAnimationFrame(() => {
    if (stopped) return;
    try { L = setup(); } catch (e) { console.warn("UIGeneration: could not build the overlay", e); return finish(); }
    const t0 = performance.now();
    const tick = (now) => { if (stopped) return; const t = now - t0; if (el.__tGenLayerOver) follow(el, el.__tGenLayerOver); L.at(t); if (!opts.loop && t >= L.total) return finish(); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }), opts.delay);
  return run;
}
// keeps an overlay over its element every frame: the page can still move under it (fonts, images, cards loading late)
function follow(el, layer) {
  const R = el.getBoundingClientRect();
  layer.style.left = f2(R.left + scrollX) + "px"; layer.style.top = f2(R.top + scrollY) + "px";
}
function layerOver(el, cls) {
  const R = el.getBoundingClientRect(), w = R.width, h = R.height, layer = document.createElement("div");
  layer.className = "t-gen " + cls; layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, { left: f2(R.left + scrollX) + "px", top: f2(R.top + scrollY) + "px", width: f2(w) + "px", height: f2(h) + "px" });
  el.__tGenLayerOver = layer;
  const root = svg("svg", { class: "t-gen-svg", width: f2(w), height: f2(h), viewBox: `0 0 ${f2(w)} ${f2(h)}` }, layer);
  document.body.appendChild(layer);
  return { layer, root, w, h, defs: svg("defs", {}, root), n: (layerOver.n = (layerOver.n || 0) + 1) };
}

// ─── regenerate: a UI already on screen being looked over again. A soft band runs down the card like a shimmer;
// inside it the real UI washes out and its dotted wireframe (outline, boxes, text lines, icons) shows, the front edge
// carrying a scan line, the part it crosses picked out with a reticle and its size. The card never leaves. ───
const RG_DEFAULTS = { duration: 2600, delay: 0, passes: 1, loop: false, maxParts: 60, keys: 5, onDone: null };
export function regenerate(el, options = {}) {
  const opts = Object.assign({}, RG_DEFAULTS, options);
  return overlayRun(el, opts, () => {
    const M = measure(el, opts), { layer, root, w, h, defs, n } = layerOver(el, "t-gen--regen"), MG = 30, band = Math.max(70, Math.min(170, h * 0.42));
    // the band: a mask fading in from its top, solid at its front edge
    const grad = svg("linearGradient", { id: `t-rg-g-${n}`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    [[0, 0], [0.7, 0.75], [0.96, 1], [1, 1]].forEach(([o, a]) => svg("stop", { offset: o, "stop-color": "#fff", "stop-opacity": a }, grad));
    const mask = svg("mask", { id: `t-rg-m-${n}`, maskUnits: "userSpaceOnUse", x: -MG, y: -MG, width: w + 2 * MG, height: h + 2 * MG }, defs);
    const mrect = svg("rect", { x: -MG, y: 0, width: w + 2 * MG, height: band, fill: `url(#t-rg-g-${n})` }, mask);
    const g = svg("g", { mask: `url(#t-rg-m-${n})` }, root);
    svg("path", { d: rrPath(0, 0, w, h, M.r), class: "t-rg-wash" }, g); // the real UI washes out under the band
    const wire = svg("g", { class: "t-gen-wireframe" }, g), strokes = [];
    const dotted = (d, parent = wire) => { const e = svg("path", { d, class: "t-gen-wire", style: "stroke-dasharray:0 4.8" }, parent); strokes.push(e); return e; };
    dotted(rrPath(0, 0, w, h, M.r));
    for (const P of M.parts) {
      if (P.kind === "box") dotted(rrPath(P.x, P.y, P.w, P.h, P.r));
      if (P.kind === "text") for (const ln of P.lines) dotted(`M${f2(ln.x)} ${f2(ln.y + ln.h * 0.56)}H${f2(ln.x2)}`);
      if (P.kind === "icon") for (const src of P.paths) {
        const [a, b, c, d] = src.m, k = Math.sqrt(Math.abs(a * d - b * c)) || 1;
        const gi = svg("g", { transform: `matrix(${src.m.map((v) => (+v).toFixed(3)).join(" ")})`, style: `stroke-width:${(1.8 / k).toFixed(3)}` }, wire);
        const e = svg(src.tag, Object.assign({}, src.attrs, { class: "t-gen-wire", style: `stroke-dasharray:0 ${(3.6 / k).toFixed(3)}` }), gi); strokes.push(e);
      }
    }
    // the front: a scan line with its heads, a soft glow above it
    const glow = svg("linearGradient", { id: `t-rg-glow-${n}`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svg("stop", { offset: 0, class: "t-gen-glow-stop", "stop-opacity": 0 }, glow); svg("stop", { offset: 1, class: "t-gen-glow-stop", "stop-opacity": 0.14 }, glow);
    const front = svg("g", {}, root);
    svg("rect", { x: 0, y: -34, width: w, height: 34, fill: `url(#t-rg-glow-${n})` }, front);
    const line = svg("path", { d: `M-16 0H${f2(w + 16)}`, class: "t-gen-guide t-gen-guide--scan" }, front);
    svg("circle", { cx: 0, cy: 0, r: 2.3, class: "t-gen-head" }, front); svg("circle", { cx: w, cy: 0, r: 2.3, class: "t-gen-head" }, front);
    // corner handles and the card's size while it runs; the reticle on the part the front crosses
    const handles = [[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => svg("rect", { x: -2.5, y: -2.5, width: 5, height: 5, class: "t-gen-handle", transform: `translate(${f2(x)} ${f2(y)}) scale(0)` }, root));
    const dim = svg("text", { x: 0, y: -10, class: "t-gen-label", opacity: 0 }, root);
    const ret = svg("path", { class: "t-gen-reticle", opacity: 0 }, root), tag = svg("text", { class: "t-gen-label t-gen-label--tag", opacity: 0 }, root);
    const D = Math.max(800, +opts.duration), passes = Math.max(1, opts.passes | 0), total = D * passes;
    return { total, remove: () => layer.remove(), at(t) {
      const tp = opts.loop ? t % total : Math.min(t, total), pass = Math.min(passes - 1, Math.floor(tp / D)), p = (tp - pass * D) / D;
      const q = bezier(0.45, 0, 0.2, 1)(win([0.04, 0.92], p)), y = lerp(-6, h + band, q); // the front edge
      mrect.setAttribute("y", f2(y - band));
      front.setAttribute("transform", `translate(0 ${f2(Math.min(y, h + 4))})`); front.setAttribute("opacity", f2(smooth(0.02, 0.1, p) * (1 - smooth(0.82, 0.92, p)) * (y <= h + 4 ? 1 : 0)));
      line.style.strokeDashoffset = f2(-(t * FLOW * 2) % 5);
      const flow = f2(-(t * FLOW) % 4.8); for (const e of strokes) e.style.strokeDashoffset = flow;
      const on = opts.loop ? 1 : smooth(0, 0.08, tp / total) * (1 - smooth(0.9, 1, tp / total));
      handles.forEach((hd, i) => { const [x, yy] = [[0, 0], [w, 0], [w, h], [0, h]][i]; hd.setAttribute("transform", `translate(${f2(x)} ${f2(yy)}) scale(${f2(OUT(clamp((p - 0.02 - i * 0.02) / 0.1)) * on)})`); });
      dim.setAttribute("opacity", f2(0.9 * on)); dim.textContent = `${Math.round(w)} × ${Math.round(h)}   REGENERATING ${Math.round(q * 100)}%`;
      // the part the front is crossing
      let best = null; for (const P of M.parts) { if (P.kind !== "box" && P.kind !== "text") continue; const c = P.y + P.h / 2; if (c < y && c > y - band * 0.5 && (!best || P.y > best.y)) best = P; }
      ret.setAttribute("opacity", best ? f2(on) : 0); tag.setAttribute("opacity", best ? f2(on) : 0);
      if (best) {
        const P = 4, X = best.x - P, Y = best.y - P, RW = best.w + 2 * P, RH = best.h + 2 * P, l = Math.min(7, RW / 3, RH / 3);
        ret.setAttribute("d", `M${f2(X)} ${f2(Y + l)}V${f2(Y)}H${f2(X + l)}M${f2(X + RW - l)} ${f2(Y)}H${f2(X + RW)}V${f2(Y + l)}M${f2(X + RW)} ${f2(Y + RH - l)}V${f2(Y + RH)}H${f2(X + RW - l)}M${f2(X + l)} ${f2(Y + RH)}H${f2(X)}V${f2(Y + RH - l)}`);
        tag.setAttribute("x", f2(X)); tag.setAttribute("y", f2(Y - 4)); tag.textContent = `${best.name} ${Math.round(best.w)}×${Math.round(best.h)}`;
      }
    } };
  });
}

// ─── scan: an empty area an agent is looking over, after the cursor HUD of the mood model: the element's space is
// cleared, a dot field fades in, corner brackets mark the area with its size, a scan line sweeps up and down, and a
// reticle roams from spot to spot (gliding, then locking on), an ink chip and mono readouts on a leader beside it,
// small dust squares tied to its corners by hairlines, spots it has read left marked. ───
// ─── scan styles over a UI left visible (after a tracking HUD): "targets" (several parts tracked at once, each in a
// thin box with a name, a number and its coordinates on a leader, the targets tied together), "glitch" (the same
// with the real UI torn into sideways-shifted slices in short bursts), "mesh" (a network of nodes on the UI's parts,
// drawn in by a sweep and read out). Glitch and mesh also mark the area's corners. ───
const NAMES = { button: "Button", input: "Input", image: "Image", frame: "Frame", text: "Text", svg: "Icon" };
function scanFx(el, opts) {
  return overlayRun(el, opts, () => {
    const M = shown(measure(el, { maxParts: 60, keys: 5 })), { layer, root, w, h, n } = layerOver(el, "t-gen--scan t-gen--fx");
    const sq = (x, y, s) => `M${f2(x - s / 2)} ${f2(y - s / 2)}h${f2(s)}v${f2(s)}h${f2(-s)}Z`;
    const rect = (b) => `M${f2(b.x)} ${f2(b.y)}h${f2(b.w)}v${f2(b.h)}h${f2(-b.w)}Z`;
    const dec3 = (v) => clamp(v).toFixed(3).replace(/^0/, "");
    const L = 12, corners = svg("path", { class: "t-sc-ink t-fx-corners", d: [[0, 0, 1, 1], [w, 0, -1, 1], [w, h, -1, -1], [0, h, 1, -1]].map(([x, y, a, b]) => `M${f2(x)} ${f2(y + b * L)}V${f2(y)}H${f2(x + a * L)}`).join("") }, root);
    if (opts.style === "targets") corners.remove(); // targets: only the parts are marked, not the whole area
    const dim = svg("text", { x: 0, y: -10, class: "t-gen-label" }, root);
    const linesH = svg("path", { class: "t-sc-halo t-sc-thin" }, root), lines = svg("path", { class: "t-sc-ink t-sc-thin t-fx-dash" }, root);
    const boxesH = svg("path", { class: "t-sc-halo" }, root), boxes = svg("path", { class: "t-sc-ink" }, root);
    const nodes = svg("path", { class: "t-sc-ink t-sc-fill" }, root), dots = svg("path", { class: "t-fx-dot" }, root);
    const labels = [], label = (i) => labels[i] || (labels[i] = Object.assign(document.createElement("div"), { className: "t-fx-label", innerHTML: "<b></b><span></span>" }), layer.appendChild(labels[i]), labels[i]);
    const putL = (lb, a, b) => { const [e1, e2] = lb.children; if (e1.__t !== a) { e1.__t = a; e1.textContent = a; } if (e2.__t !== b) { e2.__t = b; e2.textContent = b; } };
    const cands = M.parts.filter((P) => P.w >= 8 && P.h >= 8 && P.w * P.h >= 120 && P.w * P.h < w * h * 0.7);
    if (!cands.length) cands.push({ x: w * 0.25, y: h * 0.25, w: w * 0.5, h: h * 0.5, name: "frame", kind: "box" });
    const idOf = (P) => 12000 + Math.floor(hashN(P.x * 0.37 + P.y * 1.91 + P.w + n) * 400);
    const nameOf = (P) => `${(NAMES[P.name] || P.name || "Part").toUpperCase()}-${idOf(P)}`;
    const style = opts.style;

    // glitch: copies of the real UI in its own tree, each showing one horizontal slice, shifted sideways in bursts
    let slices = [];
    if (style === "glitch") {
      const parent = el.parentNode, host = parent instanceof ShadowRoot ? parent.host : null;
      if (host && getComputedStyle(host).position === "static") { host.__tFxPos = host.style.position; host.style.position = "relative"; }
      const wrap = document.createElement("div"); wrap.setAttribute("aria-hidden", "true"); wrap.inert = true;
      Object.assign(wrap.style, { position: "absolute", left: "0px", top: "0px", width: f2(w) + "px", height: f2(h) + "px", pointerEvents: "none", zIndex: 1 });
      el.after(wrap);
      const r0 = wrap.getBoundingClientRect(), R = el.getBoundingClientRect();
      wrap.style.left = f2(R.left - r0.left) + "px"; wrap.style.top = f2(R.top - r0.top) + "px";
      for (let i = 0; i < 7; i++) {
        const c = el.cloneNode(true); c.removeAttribute("id");
        Object.assign(c.style, { position: "absolute", left: "0px", top: "0px", width: f2(w) + "px", height: f2(h) + "px", margin: "0", visibility: "hidden" });
        wrap.appendChild(c); slices.push(c);
      }
      const rm = layer.remove.bind(layer);
      layer.remove = () => { rm(); wrap.remove(); if (host && host.__tFxPos !== undefined) { host.style.position = host.__tFxPos; delete host.__tFxPos; } };
    }

    // mesh: nodes on the parts (centres, and the corners of the bigger boxes), each tied to its two nearest
    let mesh = null;
    if (style === "mesh") {
      const pts = [];
      for (const P of M.parts) { pts.push({ x: P.x + P.w / 2, y: P.y + P.h / 2, P }); if (P.kind === "box" && P.w * P.h > 1200) pts.push({ x: P.x, y: P.y, P }, { x: P.x + P.w, y: P.y + P.h, P }); }
      const nodesM = pts.filter((p, i) => !pts.some((q, j) => j < i && Math.hypot(q.x - p.x, q.y - p.y) < 10)).slice(0, 46);
      const edges = new Set();
      nodesM.forEach((p, i) => nodesM.map((q, j) => [Math.hypot(q.x - p.x, q.y - p.y), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([, j]) => edges.add(i < j ? i + "," + j : j + "," + i)));
      mesh = { nodes: nodesM, edges: [...edges].map((e) => e.split(",").map(Number)) };
    }

    const D = Math.max(1200, +opts.duration);
    return { total: D, remove: () => layer.remove(), at(t) {
      const on = opts.loop ? smooth(0, 300, t) : smooth(0, 300, t) * (1 - smooth(D - 300, D, t));
      layer.style.opacity = f2(on);
      dim.textContent = `${Math.round(w)} × ${Math.round(h)}   ${style === "mesh" ? "MAPPING" : style === "glitch" ? "TRACKING / SIGNAL" : "TRACKING"} ${String(Math.floor(t / 100) % 1000).padStart(3, "0")}`;
      let bx = "", nd = "", ln = "", dt = "";
      let li = 0;
      // targets: each slot holds a part for a while, then glides to the next one
      const track = (N) => {
        const centres = [];
        for (let k = 0; k < N; k++) {
          const period = 1500 + 420 * k, tt = t + k * 380, c = Math.floor(tt / period), lt = tt - c * period;
          const pick = (cc) => cands[Math.floor(hashN(k * 13.7 + cc * 3.1 + n) * cands.length)];
          const A = pick(c - 1), B = pick(c), q = OUT(clamp(lt / 320)), P = 4;
          const b = { x: lerp(A.x, B.x, q) - P, y: lerp(A.y, B.y, q) - P, w: lerp(A.w, B.w, q) + 2 * P, h: lerp(A.h, B.h, q) + 2 * P };
          bx += rect(b);
          // a small mark inside, at a corner
          nd += sq(b.x + 3.5, b.y + 3.5, 3);
          // the leader: from a top corner, up and out, a node at the bend, the name and coordinates at its end
          const dir = k % 2 ? 1 : -1, ax = dir > 0 ? b.x + b.w : b.x, ay = b.y, bxp = ax + dir * 10, byp = ay - 12, cx = bxp + dir * 8;
          ln += `M${f2(ax)} ${f2(ay)}L${f2(bxp)} ${f2(byp)}H${f2(cx)}`; nd += sq(bxp, byp, 4);
          const lb = label(li++); lb.style.display = "";
          const flick = lt < 120 ? (Math.floor(lt / 40) % 2 ? 0.35 : 1) : 1;
          lb.style.opacity = f2(flick);
          lb.style.transform = `translate(${f2(dir > 0 ? cx + 3 : cx - 3)}px, ${f2(byp - 21)}px) translateX(${dir > 0 ? 0 : -100}%)`;
          lb.style.textAlign = dir > 0 ? "left" : "right";
          const T = q > 0.5 ? B : A;
          putL(lb, nameOf(T), `X${dec3((b.x + b.w / 2) / w)} Y${dec3((b.y + b.h / 2) / h)}`);
          centres.push([b.x + b.w / 2, b.y + b.h / 2]);
        }
        // the targets tied together
        for (let k = 1; k < centres.length; k++) ln += `M${f2(centres[k - 1][0])} ${f2(centres[k - 1][1])}L${f2(centres[k][0])} ${f2(centres[k][1])}`;
        for (const [x, y] of centres) dt += sq(x, y, 2.5);
        // loose boxes over the parts, on and off
        const beat = Math.floor(t / 220);
        for (let j = 0; j < 6; j++) {
          if (hashN(j * 5.1 + beat * 1.7 + n) < 0.45) continue;
          const P = cands[Math.floor(hashN(j * 9.3 + Math.floor(beat / 3) + n) * cands.length)], s = 8 + 16 * hashN(j + beat * 0.3);
          bx += rect({ x: P.x + (P.w - s) * hashN(j * 2.2 + beat), y: P.y + (P.h - s) * hashN(j * 3.3 + beat), w: s, h: s });
        }
      };
      if (style === "targets") track(4);
      if (style === "glitch") {
        track(2);
        // a burst every 1.1s: three quick tears, each a few slices shifted sideways
        const per = 1100, bt = t % per, burst = Math.floor(t / per), tear = bt < 270 ? Math.floor(bt / 90) : -1;
        slices.forEach((c, i) => {
          if (tear < 0 || hashN(i * 4.1 + burst * 7.3 + tear * 1.9 + n) < 0.3) { c.style.visibility = "hidden"; return; }
          const y0 = h * hashN(i * 1.3 + burst * 2.9 + tear * 5.7 + n), bh = 3 + 34 * hashN(i * 6.1 + burst + tear * 3.3) ** 2, dx = (hashN(i * 8.7 + burst * 0.7 + tear) - 0.5) * 2 * (6 + 18 * hashN(i + burst));
          c.style.visibility = ""; c.style.clipPath = `inset(${f2(y0)}px 0 ${f2(Math.max(0, h - y0 - bh))}px 0)`; c.style.transform = `translateX(${f2(dx)}px)`;
          ln += `M${f2(Math.min(0, dx))} ${f2(y0)}H${f2(w + Math.max(0, dx))}`; // a hairline along the tear
        });
      }
      if (style === "mesh") {
        // a sweep top to bottom lights the nodes; an edge draws in from its first lit node; then it all holds and fades
        const per = 3200, pt = t % per, sy = lerp(-20, h + 20, bezier(0.45, 0, 0.35, 1)(clamp(pt / 2000))), fade = 1 - smooth(2700, 3150, pt);
        const lit = mesh.nodes.map((p) => clamp((sy - p.y) / 60));
        mesh.edges.forEach(([i, j]) => { const a = mesh.nodes[i], b = mesh.nodes[j], [p, q] = a.y <= b.y ? [a, b] : [b, a], f = Math.min(1, Math.max(lit[i], lit[j]) * 1.2); if (f <= 0) return; ln += `M${f2(p.x)} ${f2(p.y)}L${f2(lerp(p.x, q.x, f))} ${f2(lerp(p.y, q.y, f))}`; });
        mesh.nodes.forEach((p, i) => { if (lit[i] <= 0) return; const s = 2 + 3 * OUT(clamp(lit[i] * 3)) - 1.5 * smooth(0.3, 1, lit[i]); if (i % 3 === 0) nd += sq(p.x, p.y, s + 1.5); else dt += sq(p.x, p.y, s); });
        ln += `M-8 ${f2(sy)}H${f2(w + 8)}`;
        // three nodes read out
        [0, 1, 2].forEach((k) => {
          const i = Math.floor(hashN(k * 7.7 + Math.floor(t / per) * 3.1 + n) * mesh.nodes.length), p = mesh.nodes[i], lb = label(li++);
          lb.style.display = lit[i] > 0 ? "" : "none"; lb.style.opacity = f2(fade);
          const dir = p.x > w / 2 ? -1 : 1; lb.style.textAlign = dir > 0 ? "left" : "right";
          lb.style.transform = `translate(${f2(p.x + dir * 8)}px, ${f2(p.y - 22)}px) translateX(${dir > 0 ? 0 : -100}%)`;
          ln += `M${f2(p.x)} ${f2(p.y)}L${f2(p.x + dir * 6)} ${f2(p.y - 6)}`;
          putL(lb, `NODE-${String(i + 1).padStart(4, "0")}`, `X${dec3(p.x / w)} Y${dec3(p.y / h)}`);
        });
        root.style.opacity = f2(fade);
      }
      for (; li < labels.length; li++) labels[li].style.display = "none";
      boxes.setAttribute("d", bx); boxesH.setAttribute("d", bx); lines.setAttribute("d", ln); linesH.setAttribute("d", ln); nodes.setAttribute("d", nd); dots.setAttribute("d", dt);
      lines.style.strokeDashoffset = f2(-(t * FLOW * 2) % 5);
    } };
  });
}

// style: "reticle" (one reticle roaming, the HUD label beside it), "targets", "glitch", "mesh" (above); clear: hide the UI
const SC_DEFAULTS = { duration: 4200, delay: 0, loop: false, style: "reticle", label: "Scanning", clear: false, onDone: null };
export function scanArea(el, options = {}) {
  const opts = Object.assign({}, SC_DEFAULTS, options);
  if (opts.style !== "reticle") return scanFx(el, opts);
  // the element's own visibility comes back when the scan ends or is cancelled (kept on it, so a scan replacing a scan keeps the original)
  const done = opts.onDone; opts.onDone = (e) => { if (e.__tScanVis !== undefined) { e.style.visibility = e.__tScanVis; delete e.__tScanVis; } if (done) done(e); };
  return overlayRun(el, opts, () => {
    const { layer, root, w, h, n } = layerOver(el, "t-gen--scan"), SP = 14, MG = 8;
    if (opts.clear) { if (el.__tScanVis === undefined) el.__tScanVis = el.style.visibility; el.style.visibility = "hidden"; }
    const dots = []; const dg = svg("g", {}, root);
    for (let x = SP / 2; x < w; x += SP) for (let y = SP / 2; y < h; y += SP) dots.push({ el: svg("circle", { cx: f2(x), cy: f2(y), r: 1, class: "t-gen-dot" }, dg), x, y, d: hashN(x * 0.37 + y * 1.13 + n) });
    const L = 14, frame = svg("path", { class: "t-sc-ink", d: `M0 ${L}V0H${L}M${f2(w - L)} 0H${f2(w)}V${L}M${f2(w)} ${f2(h - L)}V${f2(h)}H${f2(w - L)}M${L} ${f2(h)}H0V${f2(h - L)}` }, root);
    const edge = svg("path", { class: "t-gen-guide t-gen-guide--dashed", d: rrPath(0, 0, w, h, 0), opacity: 0.35 }, root);
    const dim = svg("text", { x: 0, y: -10, class: "t-gen-label" }, root);
    const sweep = svg("g", {}, root), sline = svg("path", { d: `M-${MG} 0H${f2(w + MG)}`, class: "t-gen-guide t-gen-guide--scan" }, sweep);
    svg("circle", { cx: 0, cy: 0, r: 2, class: "t-gen-head" }, sweep); svg("circle", { cx: w, cy: 0, r: 2, class: "t-gen-head" }, sweep);
    const marks = svg("path", { class: "t-sc-ink t-sc-thin" }, root);
    const tieH = svg("path", { class: "t-sc-halo t-sc-thin" }, root), tie = svg("path", { class: "t-sc-ink t-sc-thin" }, root);
    const nodeH = svg("path", { class: "t-sc-halo" }, root), node = svg("path", { class: "t-sc-ink t-sc-fill" }, root);
    const retH = svg("path", { class: "t-sc-halo" }, root), ret = svg("path", { class: "t-sc-ink" }, root);
    const lead = svg("path", { class: "t-sc-ink" }, root);
    const label = document.createElement("div"); label.className = "t-sc-label";
    label.innerHTML = '<div class="t-sc-l1"><i class="t-sc-mark"></i><span></span></div><div class="t-sc-l2"></div><div class="t-sc-vals"></div>';
    layer.appendChild(label);
    const [l1, l2, lv] = [label.querySelector(".t-sc-l1 span"), label.querySelector(".t-sc-l2"), label.querySelector(".t-sc-vals")], mark = label.querySelector(".t-sc-mark");
    const put = (e, s) => { if (e.__t !== s) { e.__t = s; e.textContent = s; } };
    const putH = (e, s) => { if (e.__t !== s) { e.__t = s; e.innerHTML = s; } };
    const pad3 = (v) => String(Math.max(0, Math.min(999, Math.round(v)))).padStart(3, "0"), dec = (v) => "." + String(Math.max(0, Math.min(99, Math.round(v * 100)))).padStart(2, "0");
    // the spots it reads: spread over the area, never twice in the same place
    const m = Math.min(36, w / 4, h / 4), spot = (i) => [m + (w - 2 * m) * hashN(i * 3.17 + n * 1.3), m + (h - 2 * m) * hashN(i * 7.71 + n * 2.9)];
    const MOVE = 520, DWELL = 420, STEP = MOVE + DWELL, glide = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const D = Math.max(1200, +opts.duration);
    const sq = (x, y, s) => `M${f2(x - s)} ${f2(y - s)}h${f2(2 * s)}v${f2(2 * s)}h${f2(-2 * s)}Z`;
    return { total: D, remove: () => layer.remove(), at(t) {
      const on = opts.loop ? smooth(0, 300, t) : smooth(0, 300, t) * (1 - smooth(D - 300, D, t));
      layer.style.opacity = f2(on);
      // the reticle: from spot to spot on a slight arc, locking on while it reads
      const i = Math.floor(t / STEP), lt = t - i * STEP, a = spot(i), b = spot(i + 1), k = glide(clamp(lt / MOVE)), bow = 0.1 * Math.sin(Math.PI * k);
      const x = a[0] + (b[0] - a[0]) * k - (b[1] - a[1]) * bow, y = a[1] + (b[1] - a[1]) * k + (b[0] - a[0]) * bow, lock = lt >= MOVE;
      const sz = 13 * (lock ? 1 - 0.18 * OUT(clamp((lt - MOVE) / 140)) + 0.08 * smooth(MOVE + 140, STEP, lt) : 1), ll = 5;
      const br = `M${f2(x - sz)} ${f2(y - sz + ll)}V${f2(y - sz)}H${f2(x - sz + ll)}M${f2(x + sz - ll)} ${f2(y - sz)}H${f2(x + sz)}V${f2(y - sz + ll)}M${f2(x + sz)} ${f2(y + sz - ll)}V${f2(y + sz)}H${f2(x + sz - ll)}M${f2(x - sz + ll)} ${f2(y + sz)}H${f2(x - sz)}V${f2(y + sz - ll)}`;
      ret.setAttribute("d", br); retH.setAttribute("d", br);
      // dust: small squares tied to the reticle's corners, drifting; spots already read keep a small mark a while
      let ties = "", nodes = "";
      for (let j = 0; j < 3; j++) {
        const ang = (hashN((i + 1) * 5.3 + j * 2.1 + n) * 2 - 1) * Math.PI + j * 2.1, r = 26 + 18 * hashN((i + 1) * 1.7 + j + n);
        const nx = x + Math.cos(ang) * r + 2.2 * Math.sin(t / 520 + j * 2), ny = y + Math.sin(ang) * r * 0.8 + 2.2 * Math.cos(t / 610 + j);
        const cx = nx < x ? x - sz : x + sz, cy = ny < y ? y - sz : y + sz, s = j === 2 ? 3 : 2.5;
        ties += `M${f2(cx)} ${f2(cy)}L${f2(nx)} ${f2(ny)}`; nodes += sq(nx, ny, s) + (j === 2 ? `M${f2(nx - 0.6)} ${f2(ny)}h1.2` : "");
      }
      tie.setAttribute("d", ties); tieH.setAttribute("d", ties); node.setAttribute("d", nodes); nodeH.setAttribute("d", nodes);
      let mk = ""; for (let j = 1; j <= 4; j++) { const s = spot(i + 1 - j); const age = (t - (i + 1 - j) * STEP - MOVE) / (STEP * 4); if (i + 1 - j < 0 || age < 0 || age > 1) continue; const z = 2.5 * (1 - 0.5 * age); mk += sq(s[0], s[1], z); }
      marks.setAttribute("d", mk);
      // the scan line, up and down
      const ph = (t % 2600) / 2600, sy = h * bezier(0.45, 0, 0.55, 1)(ph < 0.5 ? ph * 2 : 2 - ph * 2);
      sweep.setAttribute("transform", `translate(0 ${f2(sy)})`); sline.style.strokeDashoffset = f2(-(t * FLOW * 2) % 5);
      // the dot field: in over the first half second, lit near the reticle and the scan line
      for (const d of dots) {
        const near = Math.max(0, 1 - Math.hypot(d.x - x, d.y - y) / 46), line = Math.exp(-(((d.y - sy) / 10) ** 2)), lit = Math.max(near, line * 0.8);
        d.el.setAttribute("opacity", f2(smooth(d.d * 300, d.d * 300 + 200, t) * (0.35 + 0.65 * lit)));
        d.el.classList.toggle("is-lit", lit > 0.4);
      }
      // the label on a leader, up and to the right (to the left near the right edge)
      const lw = label.offsetWidth || 120, lh = label.offsetHeight || 36, left = x + sz + 14 + lw > w + 40, dir = left ? -1 : 1, kx = x + dir * sz, ky = y - sz, lx = kx + dir * 8, ly = ky - 8;
      lead.setAttribute("d", `M${f2(kx)} ${f2(ky)}L${f2(lx)} ${f2(ly)}H${f2(lx + dir * 6)}`);
      label.style.transform = `translate(${f2(left ? lx - 8 - lw + 3.75 : lx + 9)}px, ${f2(ly - 8)}px)`;
      const prog = opts.loop ? (t % D) / D : clamp(t / D), beat = Math.floor(t / 90);
      put(l1, `${opts.label}-${dec(prog)}`); put(l2, `X.${pad3((x / w) * 999)} Y.${pad3((y / h) * 999)}`);
      const v = (c) => (lock ? hashN((i + 1) * 9.1 + c) : hashN(beat * 1.3 + c));
      putH(lv, [["D", v(1) * 0.6], ["E", v(2) * 0.4], ["C", v(3) * 0.3], ["S", 0.4 + v(4) * 0.6]].map(([kk, vv], j) => `<span><b>${kk}</b><em${lock && j === 3 ? ' class="is-hot"' : ""}>${dec(vv)}</em></span>`).join(""));
      mark.classList.toggle("is-on", lock);
      put(dim, `${Math.round(w)} × ${Math.round(h)}   AREA`);
    } };
  });
}

// ─── shimmer: a UI on screen being scanned, the card staying as it is. A soft diagonal band sweeps across it again
// and again like a shimmer: inside it the UI brightens a little, a fine dot matrix and the card's dotted wireframe
// show through, its leading edge a dotted line with a head at each end and a readout. Every part the edge crosses
// gets corner brackets (the bigger and interactive ones their name and size, key boxes their corner handles) and
// sheds a little dust (small squares off its outline that drift and fade); pixel noise flickers behind the edge. ───
const SH_DEFAULTS = {
  duration: 2700, gap: 0, delay: 0, loop: true, sweeps: 2, // one sweep and the pause after it (ms); runs `sweeps` times unless loop
  ease: [0.42, 0, 0.58, 1],  // the sweep's easing: [x1, y1, x2, y2], "cubic-bezier(...)", or linear / ease-in / ease-out / ease-in-out / smooth-out
  angle: 18, band: 0,        // the band's lean (degrees) and width (px; 0 fits it to the card)
  sheen: 0, wire: 0.76,      // how much the UI washes lighter in the band (0: not at all), how strong its dotted wireframe shows
  // the dot shimmer at the wave's edge: a strip of dots, dense at the edge and thinning out behind it, denser and
  // bigger over the UI's parts (reflect), so the moving gradient shows what it passes over
  shimmerDots: 0.15, shimmerWidth: 198, shimmerGap: 4.5, shimmerSize: 4.1, reflect: 1.15, ahead: 0.2,
  dotGap: 5, dots: 1, flicker: 0.35, // the dots: spacing (px), strength, how much they flicker
  edges: 0.1, edgeWidth: 126, // the UI's own edges lit as the band's edge crosses them: strength, width of that light (px)
  dust: 1, dustLife: 2,      // dust squares per part (× 2 or 3) and how long they live (× the bracket trail)
  brackets: 1, tags: true, noise: 1,
  maxParts: 60, keys: 5, onDone: null,
};
export function shimmer(el, options = {}) {
  const opts = Object.assign({}, SH_DEFAULTS, options);
  return overlayRun(el, opts, () => {
    const M = shown(measure(el, opts)), { layer, root, w, h, defs, n } = layerOver(el, "t-gen--shimmer");
    const band = +opts.band > 0 ? +opts.band : Math.max(90, Math.min(200, w * 0.42)), tan = Math.tan((opts.angle * Math.PI) / 180), lean = h * tan;
    const sq = (x, y, s) => `M${f2(x - s / 2)} ${f2(y - s / 2)}h${f2(s)}v${f2(s)}h${f2(-s)}Z`;
    // a mask that is a leaning band with a gradient across it, the gradient leaning with it (skewed by the same angle),
    // so it fades out along the band's slanted sides instead of being cut off by them; set(x, width) moves it each frame
    const bandMask = (id, stops) => {
      const g = svg("linearGradient", { id: `${id}-g`, gradientUnits: "userSpaceOnUse", gradientTransform: `skewX(${f2(-opts.angle)})`, y1: 0, y2: 0 }, defs);
      stops.forEach(([o, a]) => svg("stop", { offset: o, "stop-color": "#fff", "stop-opacity": a }, g));
      const m = svg("mask", { id, maskUnits: "userSpaceOnUse", x: -w, y: -20, width: 3 * w, height: h + 40 }, defs);
      const path = svg("path", { fill: `url(#${id}-g)` }, m);
      return { set(x, bw) { path.setAttribute("d", leanShape(x, bw)); g.setAttribute("x1", f2(x - 10 * tan)); g.setAttribute("x2", f2(x + bw - 10 * tan)); } };
    };
    const leanShape = (x, bw) => `M${f2(x)} -10H${f2(x + bw)}L${f2(x + bw - lean - 20 * tan)} ${f2(h + 10)}H${f2(x - lean - 20 * tan)}Z`;
    // the band ends where the dot shimmer ends: its brightest at the edge, then only as far ahead as the dots reach
    // (the front fade is never shorter than 36px, so it has no visible edge where it ends)
    const back = band * 0.8, front = Math.max(36, opts.shimmerDots > 0 ? +opts.shimmerWidth * Math.max(0, +opts.ahead) * 2 : band * 0.2), rr = back / (back + front);
    const mband = bandMask(`t-sh-m-${n}`, [[0, 0], [0.4 * rr, 0.45], [0.85 * rr, 0.9], [rr, 1], [rr + (1 - rr) * 0.35, 0.6], [rr + (1 - rr) * 0.7, 0.2], [1, 0]]);
    const medge = bandMask(`t-sh-e-${n}`, [[0, 0], [0.5, 1], [1, 0]]);
    const clip = svg("clipPath", { id: `t-sh-c-${n}` }, defs); svg("path", { d: rrPath(0, 0, w, h, M.r) }, clip);
    const g = svg("g", { mask: `url(#t-sh-m-${n})`, "clip-path": `url(#t-sh-c-${n})` }, root);
    if (opts.sheen > 0) svg("rect", { x: 0, y: 0, width: w, height: h, class: "t-sh-sheen", style: `opacity:${opts.sheen}` }, g); // the UI washes lighter

    // the dots, placed by the UI itself: thick along the edges of its boxes, over its text lines and icons, along
    // the card's edge, a few loose ones elsewhere; each jittered off the grid, sized by how much is under it
    const near = (x, y) => {
      let v = 0.7 * Math.exp(-((Math.min(x, w - x, y, h - y) / 5) ** 2));
      for (const P of M.parts) {
        if (P.kind === "text") for (const ln of P.lines) {
          const yc = ln.y + ln.h * 0.5, dx = Math.max(ln.x - x, 0, x - ln.x2), dy = Math.max(Math.abs(y - yc) - ln.h * 0.3, 0);
          v = Math.max(v, 0.85 * Math.exp(-((Math.hypot(dx, dy) / 2.5) ** 2)));
        } else {
          const ox = Math.max(P.x - x, 0, x - P.x - P.w), oy = Math.max(P.y - y, 0, y - P.y - P.h), inside = !ox && !oy;
          const bd = inside ? Math.min(x - P.x, P.x + P.w - x, y - P.y, P.y + P.h - y) : Math.hypot(ox, oy);
          v = Math.max(v, (P.kind === "icon" ? 1 : 0.9) * Math.exp(-((bd / 4) ** 2)) + (inside ? 0.12 : 0));
        }
        if (v >= 1) break;
      }
      return Math.min(1, v);
    };
    const dotPaths = Array.from({ length: 9 }, (_, i) => ""), G0 = Math.max(3, +opts.dotGap);
    for (let gy = G0 / 2; gy < h; gy += G0) for (let gx = G0 / 2; gx < w; gx += G0) {
      const hx = hashN(gx * 0.913 + gy * 1.771 + n), hy = hashN(gx * 1.37 + gy * 0.53 + n * 3.1), x = gx + (hx - 0.5) * G0 * 0.6, y = gy + (hy - 0.5) * G0 * 0.6;
      let v = near(x, y); if (v < 0.1) { if (hashN(hx * 91.7 + hy) > 0.03) continue; v = 0.15; }
      const level = v > 0.66 ? 2 : v > 0.33 ? 1 : 0, flick = Math.floor(hashN(hy * 17.3 + hx) * 3);
      dotPaths[flick * 3 + level] += sq(x, y, 0.7 + 1.5 * v * (0.6 + 0.4 * hashN(hx + hy * 7)));
    }
    const dotEls = dotPaths.map((d, i) => svg("path", { d, class: "t-sh-dot", "data-level": i % 3 }, g));
    // the dot shimmer's grid: every dot knows how much UI is under it (v) and its own noise (r)
    const SG = Math.max(2, +opts.shimmerGap), sdots = [];
    if (opts.shimmerDots > 0) for (let gy = SG / 2; gy < h; gy += SG) for (let gx = SG / 2; gx < w; gx += SG) {
      const hx = hashN(gx * 1.913 + gy * 0.771 + n * 5), hy = hashN(gx * 0.37 + gy * 1.53 + n * 7.1);
      const x = gx + (hx - 0.5) * SG * 0.5, y = gy + (hy - 0.5) * SG * 0.5;
      sdots.push({ x, y, v: near(x, y), r: hashN(hx * 31.7 + hy * 13.3) });
    }
    const sClip = svg("g", { "clip-path": `url(#t-sh-c-${n})`, class: "t-sh-shimmer" }, root);
    const sLevels = [0.22, 0.42, 0.66, 1].map((a) => svg("path", { class: "t-sh-sdot", style: `opacity:${a}` }, sClip));

    // the dotted wireframe of the UI
    const wire = svg("g", { class: "t-gen-wireframe t-sh-wire", style: `opacity:${opts.wire}` }, g), strokes = [];
    const dotted = (d) => strokes.push(svg("path", { d, class: "t-gen-wire", style: "stroke-dasharray:0 4.8" }, wire));
    for (const P of M.parts) {
      if (P.kind === "box") dotted(rrPath(P.x, P.y, P.w, P.h, P.r));
      if (P.kind === "text") for (const ln of P.lines) dotted(`M${f2(ln.x)} ${f2(ln.y + ln.h * 0.56)}H${f2(ln.x2)}`);
    }
    // the UI's own edges (the card, its boxes, its icons), lit in a narrow strip around the band's edge
    const lit = svg("g", { mask: `url(#t-sh-e-${n})`, class: "t-sh-edge", style: `opacity:${opts.edges}` }, root);
    svg("path", { d: rrPath(0.5, 0.5, w - 1, h - 1, M.r) }, lit);
    for (const P of M.parts) {
      if (P.kind === "box") svg("path", { d: rrPath(P.x + 0.5, P.y + 0.5, P.w - 1, P.h - 1, P.r) }, lit);
      if (P.kind === "icon") for (const src of P.paths) {
        const [a, b, c, d] = src.m, k = Math.sqrt(Math.abs(a * d - b * c)) || 1;
        const gi = svg("g", { transform: `matrix(${src.m.map((v) => (+v).toFixed(3)).join(" ")})`, style: `stroke-width:${(1.3 / k).toFixed(3)}` }, lit);
        svg(src.tag, Object.assign({}, src.attrs, { fill: "none" }), gi);
      }
      if (P.kind === "text") for (const ln of P.lines) svg("path", { d: `M${f2(ln.x)} ${f2(ln.y + ln.h - 1)}H${f2(ln.x2)}` }, lit);
    }

    // what the edge picks out: brackets, handles, size tags, dust; pixel noise; the readouts
    const noise = svg("path", { class: "t-sh-noise" }, root), brk = svg("path", { class: "t-sh-br" }, root), hnd = svg("path", { class: "t-sh-hollow" }, root);
    const dustH = svg("path", { class: "t-sh-hollow" }, root), dustF = svg("path", { class: "t-sh-fill" }, root);
    const dim = svg("text", { x: 0, y: -10, class: "t-gen-label", opacity: 0 }, root), read = svg("text", { class: "t-gen-label t-gen-label--small", opacity: 0 }, root);
    const tags = [0, 1, 2].map(() => svg("text", { class: "t-gen-label t-gen-label--tag", opacity: 0 }, root));
    // every part: its box, and a few dust squares on points around its outline, pushed a little out of it
    const parts = M.parts.filter((P) => P.w > 3 && P.h > 3).map((P, i) => {
      const per = 2 * (P.w + P.h), k = Math.round((P.w * P.h > 1600 ? 3 : 2) * Math.max(0, +opts.dust)), dust = [];
      for (let j = 0; j < k; j++) {
        let u = ((j + hashN(i * 7.3 + j * 1.9 + n)) / k) * per, x, y, nx, ny;
        if (u < P.w) { x = P.x + u; y = P.y; nx = 0; ny = -1; } else if ((u -= P.w) < P.h) { x = P.x + P.w; y = P.y + u; nx = 1; ny = 0; }
        else if ((u -= P.h) < P.w) { x = P.x + P.w - u; y = P.y + P.h; nx = 0; ny = 1; } else { u -= P.w; x = P.x; y = P.y + P.h - u; nx = -1; ny = 0; }
        const hh = hashN(i * 3.1 + j * 5.7 + n * 0.7);
        dust.push({ x, y, nx, ny, size: hh < 0.4 ? 3 : hh < 0.8 ? 5 : 7, fill: hh < 0.4, dist: 3 + 6 * hashN(i + j * 9.1 + n), at: 0.05 * j / Math.max(1, k) });
      }
      return { ...P, cx: P.x + P.w / 2, cy: P.y + P.h / 2, dust, named: P.kind === "box" && (P.interactive || P.key || P.w * P.h > w * h * 0.05) };
    });
    // the leading edge
    const edge = svg("g", { "clip-path": `url(#t-sh-c-${n})` }, root);
    const eline = svg("path", { class: "t-gen-guide t-gen-guide--scan" }, edge);
    const heads = [svg("circle", { r: 2.2, class: "t-gen-head" }, root), svg("circle", { r: 2.2, class: "t-gen-head" }, root)];
    const SW = Math.max(300, +opts.duration), P = SW + Math.max(0, +opts.gap), total = P * Math.max(1, opts.sweeps | 0);
    // each sweep starts with all of it off the card: the band's front, the edge highlight's front half, the dots' reach ahead
    const x0 = -(back + Math.max(front, +opts.edgeWidth / 2, +opts.shimmerWidth * Math.max(0, +opts.ahead)) + 6), x1 = w + lean + 20 * tan + (opts.dustLife > 1 ? w * 0.6 * (opts.dustLife - 1) : 0), ease = easeOf(opts.ease);
    const trail = w * 0.6, dustTrail = trail * Math.max(0.2, +opts.dustLife);
    return { total, remove: () => layer.remove(), at(t) {
      const tp = opts.loop ? t % P : Math.min(t, total) % P, k = clamp(tp / SW), x = lerp(x0, x1, ease(k)), on = k > 0 && k < 1 ? 1 : 0;
      const ex = x + back;
      mband.set(x, back + front);
      const inCard = ex - lean < w + 4; // the bright edge of the band (past the card once the dust is still settling)
      medge.set(ex - opts.edgeWidth / 2, +opts.edgeWidth);
      eline.setAttribute("d", `M${f2(ex)} 0L${f2(ex - lean)} ${f2(h)}`); eline.style.strokeDashoffset = f2(-(t * FLOW * 2) % 5);
      edge.setAttribute("opacity", f2(on * (opts.shimmerDots > 0 ? 0 : 0.9))); // the dot shimmer is the edge, no line on top of it
      // the dot shimmer: behind the edge (and a little ahead of it), denser and darker the nearer, more over the UI
      const SDW = Math.max(8, +opts.shimmerWidth), AH = SDW * Math.max(0, +opts.ahead), sl = ["", "", "", ""];
      if (on && opts.shimmerDots > 0) {
        const jitter = Math.floor(t / 70);
        for (const d of sdots) {
          const dd = ex - (d.y / h) * lean - d.x; // px behind the edge (negative: ahead of it)
          if (dd < -AH || dd > SDW) continue;
          // a soft bell across the strip: rising gently ahead of the edge, fullest a little behind it, a long fade after
          const u = (dd + AH) / (AH + SDW), pk = Math.min(0.9, (AH + SDW * 0.18) / (AH + SDW));
          const f = u < pk ? smooth(0, pk, u) : 1 - smooth(pk, 1, u);
          const k = clamp(Math.pow(f, 1.25) * (0.55 + opts.reflect * 0.9 * d.v) * opts.shimmerDots);
          if (hashN(d.r * 97.1 + jitter * 0.37) > k * 1.4) continue; // a dot shows by chance, likelier where it is stronger
          const sz = Math.max(0.6, +opts.shimmerSize * (0.45 + 0.55 * k) * (0.6 + 0.4 * d.r));
          sl[Math.min(3, Math.floor(k * 4))] += sq(d.x, d.y, sz);
        }
      }
      sLevels.forEach((e, i) => e.setAttribute("d", sl[i]));
      heads[0].setAttribute("cx", f2(ex)); heads[0].setAttribute("cy", 0); heads[0].setAttribute("opacity", f2(on * (ex >= 0 && ex <= w ? 1 : 0)));
      heads[1].setAttribute("cx", f2(ex - lean)); heads[1].setAttribute("cy", f2(h)); heads[1].setAttribute("opacity", f2(on * (ex - lean >= 0 && ex - lean <= w ? 1 : 0)));
      const flow = f2(-(t * FLOW) % 4.8); for (const e of strokes) e.style.strokeDashoffset = flow;
      // the dots flicker in three groups out of step, the denser levels stronger
      dotEls.forEach((e, i) => { const grp = Math.floor(i / 3), lv = i % 3; e.style.opacity = f2(clamp(opts.dots * (0.35 + 0.3 * lv) * (1 - opts.flicker * 0.5 * (1 + Math.sin(t / (260 + grp * 150) + grp * 2.1))))); });
      // each part, by how far the edge is past its centre (px)
      const edgeAt = (y) => ex - (y / h) * lean;
      let br = "", hd = "", dh = "", df = "";
      const named = [];
      for (const P of parts) {
        const d = edgeAt(P.cy) - P.cx;
        if (!on || d < 0 || d > Math.max(trail, dustTrail)) continue;
        const life = d / trail, pop = OUT(clamp(d / 24)), op = (1 - smooth(0.45, 1, life)) * opts.brackets, pd = 3 + 2 * (1 - pop), l = Math.min(6, P.w / 3, P.h / 3);
        if (op > 0.02 && life < 1) {
          const X = P.x - pd, Y = P.y - pd, W = P.w + 2 * pd, H = P.h + 2 * pd;
          br += `M${f2(X)} ${f2(Y + l)}V${f2(Y)}H${f2(X + l)}M${f2(X + W - l)} ${f2(Y)}H${f2(X + W)}V${f2(Y + l)}M${f2(X + W)} ${f2(Y + H - l)}V${f2(Y + H)}H${f2(X + W - l)}M${f2(X + l)} ${f2(Y + H)}H${f2(X)}V${f2(Y + H - l)}`;
          if (P.key) for (const [cx, cy] of [[P.x, P.y], [P.x + P.w, P.y], [P.x + P.w, P.y + P.h], [P.x, P.y + P.h]]) hd += sq(cx, cy, 4 * pop);
          if (P.named && opts.tags && life < 0.4) named.push([d, P]);
        }
        const dLife = d / dustTrail;
        for (const D of P.dust) { // in, a drift off the outline, then shrinking away
          const dl = clamp((dLife - D.at) / 0.95); if (dl <= 0 || dl >= 1) continue;
          const dp = OUT(clamp(dl / 0.1)), out = smooth(0.6, 1, dl), r = D.dist * dp + 6 * out, s = Math.max(1, Math.round(D.size * lerp(0.4, 1, dp) * lerp(1, 0.45, out)));
          const x = Math.round(D.x + D.nx * r), y = Math.round(D.y + D.ny * r);
          if (D.fill) df += sq(x, y, s); else dh += sq(x + 0.5, y + 0.5, s - 1) + (s >= 7 ? `M${x} ${y + 0.5}h1` : "");
        }
      }
      brk.setAttribute("d", br); hnd.setAttribute("d", hd); dustH.setAttribute("d", dh); dustF.setAttribute("d", df);
      brk.style.opacity = hnd.style.opacity = on ? f2(opts.brackets) : 0; dustH.style.opacity = dustF.style.opacity = on ? 1 : 0;
      // up to three size tags, the newest first, none landing on another
      const placed = [];
      for (const [d, P] of named.sort((a, b) => a[0] - b[0])) {
        if (placed.length === 3) break;
        const tx = P.x - 3, ty = P.y - 7, txt = `${P.name} ${Math.round(P.w)}×${Math.round(P.h)}`, tw = txt.length * 5;
        if (placed.some((q) => Math.abs(q.y - ty) < 10 && tx < q.x + q.tw && q.x < tx + tw)) continue;
        const tg = tags[placed.length]; tg.setAttribute("x", f2(tx)); tg.setAttribute("y", f2(ty)); tg.textContent = txt; tg.setAttribute("opacity", f2(1 - smooth(0.25, 0.4, d / trail)));
        placed.push({ x: tx, y: ty, tw });
      }
      for (let j = placed.length; j < 3; j++) tags[j].setAttribute("opacity", 0);
      // pixel noise: 3px squares flickering just behind the edge
      let nz = ""; const beat = Math.floor(t / 60);
      if (on && opts.noise > 0 && inCard) for (let y = 0; y < h; y += 3) { const e0 = edgeAt(y); for (let x = Math.floor((e0 - 18) / 3) * 3; x < e0; x += 3) { if (x < 0 || x >= w) continue; const q = 1 - (e0 - x) / 18, hv = hashN(x * 0.31 + y * 1.7 + beat * 13.1); if (hv < 0.05 * q * opts.noise) nz += sq(x + 1.5, y + 1.5, 2); } }
      noise.setAttribute("d", nz);
      // the readouts: the card's size and how far the scan is, the edge's position by its top head
      dim.setAttribute("opacity", f2(0.9 * on)); dim.textContent = `${Math.round(w)} × ${Math.round(h)}   SCANNING ${Math.round(clamp((ex - lean / 2) / w) * 100)}%`;
      const rx = clamp(ex / w); read.setAttribute("opacity", f2(on * (ex > 0 && ex < w ? 1 : 0))); read.setAttribute("x", f2(ex + 6)); read.setAttribute("y", -4);
      read.textContent = `X.${String(Math.round(rx * 999)).padStart(3, "0")}`;
      layer.style.opacity = opts.loop ? 1 : f2(1 - smooth(total - 150, total, t));
    } };
  });
}
export const SHIMMER_DEFAULTS = Object.freeze({ ...SH_DEFAULTS });
// scan: a UI on screen being scanned (the shimmer); analyze: a UI on screen being analyzed (the targets scan), looping
// until cancelled unless loop: false
export const scan = (el, options = {}) => shimmer(el, options);
export const analyze = (el, options = {}) => scanArea(el, Object.assign({ loop: true }, options, { style: "targets" }));
// the generation variant: the ui variant with fine dots and a straight fade in, as tuned on the demo
export const GENERATION_DEFAULTS = Object.freeze({
  duration: 2100, fadeAt: 1300, fadeIn: 520, fadeBlur: 0,
  dotSize: 1.5, dotGap: 4.8, headSize: 1.6, fieldDot: 0.8, fieldGap: 15, fieldStrength: 1, fieldLit: 0.8, rain: 1, guideDot: 1.6, guideGap: 6.5, flyerSize: 1.6,
});
// an easing from a name, a cubic-bezier() string or [x1, y1, x2, y2]
const EASES = { linear: [0, 0, 1, 1], "ease-in": [0.42, 0, 1, 1], "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1], "smooth-out": [0.22, 1, 0.36, 1] };
function easeOf(e) {
  let c = Array.isArray(e) ? e : EASES[e] || (String(e || "").match(/-?[\d.]+/g) || []).map(Number);
  if (c.length !== 4 || c.some((v) => !Number.isFinite(v))) c = SH_DEFAULTS.ease;
  return c[0] === c[1] && c[2] === c[3] ? (x) => clamp(x) : bezier(clamp(c[0]), c[1], clamp(c[2]), c[3]);
}

export function auto(root = document) {
  const els = [...root.querySelectorAll("[data-t-generate]")].filter((e) => !e.__tGenAuto);
  const play = (e) => generate(e, { mode: e.dataset.tGenerate || "skeleton", variant: e.dataset.tGenerateVariant || "ui", duration: +e.dataset.tGenerateDuration || undefined, delay: +e.dataset.tGenerateDelay || 0 });
  els.forEach((e) => { e.__tGenAuto = true; e.__tGenOpacity = e.__tTigOpacity = e.style.opacity; e.style.opacity = 0; }); // hidden until it plays
  if (!("IntersectionObserver" in window)) { els.forEach(play); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); play(en.target); } }), { threshold: 0.35 });
  els.forEach((e) => io.observe(e));
}

if (typeof window !== "undefined") window.UIGeneration = { generate, auto, timeline, transform, scan, analyze };

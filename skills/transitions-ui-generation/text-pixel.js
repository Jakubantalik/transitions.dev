/*
 * transitions.dev / UI generation: pixel text, four ways for a line of type to be generated in place
 *
 * Every glyph is drawn alone in the element's own font on a canvas and read back as a grid of small square pixels
 * (a 2px dot and a 1px gap), in the text's own ink alone. Every letter is there from the first frame as a light
 * dotted draft; generating it morphs the draft into the letter: the missing dots fill in, the dots darken and grow
 * until they touch, then the pixel letter resolves square by square: each 3px pixel splits into four 1.5px ones
 * (each shaded by how much of the letter it covers), and each of those turns into the sharp letter. Once every
 * square is sharp, the real text takes over in one frame (no fade, no blur). Small dust squares sit right on each
 * letter's outline while it forms. The result is live text.
 *
 * Variants
 *   "pixelate"  letter by letter, the draft's dots fill in (in a dithered order), darken and merge
 *   "scan"      a band sweeps the line; the dots shimmer in it and merge behind it
 *   "trace"     word by word the dots appear, then a head runs each outline, solidifying it, the inside fills and merges
 *   "decode"    the drafts flicker and jitter like noise, then each letter locks and merges
 *   "word"      nothing until its word comes: word by word the dots fill in fast, merge and resolve
 *
 * Usage
 *   import { pixelText, TIMING } from "./text-pixel.js";
 *   const run = pixelText(el, { variant: "scan", timing: { sweep: 3000 } });   // TIMING lists each variant's knobs
 *   run.play();            // or run.at(ms) for any moment (frame by frame rendering), run.total, run.destroy()
 *
 * Nothing random at play time: the same ms always draws the same frame. Respects prefers-reduced-motion in play().
 */

const DEF = {
  variant: "pixelate",
  timing: {},       // this variant's timings, over TIMING's defaults (ms, or px where marked)
  cell: 3,          // px: one pixel (a 2px dot and a 1px gap)
  pad: 40,          // px of room around the text for the dust
  dust: 1,          // how much dust: 0 none, 1 a few squares per letter, 2 twice as many
  dustMs: 1800,     // ms each dust square stays, from its pop
  sparks: null,     // [[r,g,b], ...]: accent colours for the sparks; none by default (the sparks are full ink)
};
export const VARIANTS = ["pixelate", "scan", "trace", "decode", "word"];
// every variant's timings: key, label, default, range (ms unless the label says px)
const T_ = (k, label, v, min, max, step = 10) => ({ k, label, v, min, max, step });
export const TIMING = {
  pixelate: [T_("delay", "Delay", 100, 0, 1500), T_("spread", "First to last letter", 1660, 0, 5000), T_("merge", "Dots fill and merge", 640, 60, 3000), T_("resolve", "Resolve to sharp", 580, 60, 3000)],
  scan: [T_("delay", "Delay", 100, 0, 1500), T_("sweep", "Sweep", 2560, 300, 8000), T_("band", "Shimmer band (px)", 40, 0, 200, 2), T_("mergePx", "Merge trail (px)", 110, 10, 400, 2), T_("resolvePx", "Resolve trail (px)", 90, 10, 400, 2)],
  trace: [T_("delay", "Delay", 130, 0, 1500), T_("spread", "First to last letter", 1730, 0, 5000), T_("wordFill", "Word appears", 120, 10, 1000, 5), T_("outline", "Outline trace", 460, 60, 3000), T_("fill", "Inside fill", 490, 60, 3000), T_("merge", "Merge", 230, 30, 2000), T_("resolve", "Resolve to sharp", 460, 60, 3000)],
  decode: [T_("delay", "Noise starts", 60, 0, 1500), T_("noiseSpread", "Noise first to last", 380, 0, 3000), T_("lockAt", "First lock", 580, 0, 3000), T_("spread", "First to last lock", 1410, 0, 5000), T_("beat", "Flicker beat", 70, 20, 300, 5), T_("merge", "Merge after lock", 430, 60, 3000), T_("resolve", "Resolve to sharp", 430, 60, 3000)],
  word: [T_("delay", "Delay", 100, 0, 1500), T_("spread", "First to last word", 910, 0, 6000), T_("fill", "Dots fill in", 270, 10, 1000, 5), T_("merge", "Merge", 210, 60, 3000), T_("resolve", "Resolve to sharp", 200, 60, 3000)],
};
const timingOf = (v, over = {}) => Object.fromEntries((TIMING[v] || []).map((x) => [x.k, over[x.k] ?? x.v]));

const clamp = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, p) => a + (b - a) * p;
const smooth = (a, b, x) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const hashN = (x) => { const v = Math.sin(x * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const h2 = (a, b, c = 0) => hashN(a * 0.1271 + b * 3.117 + c * 17.31);
function bezier(x1, y1, x2, y2) {
  const cx = (t) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
  const cy = (t) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, m = 0.5; for (let i = 0; i < 28; i++) { m = (lo + hi) / 2; if (cx(m) < x) lo = m; else hi = m; } return cy(m); };
}
const OUT = bezier(0.16, 1, 0.3, 1), SEQ = bezier(0.37, -0.02, 0.73, 0.88), INOUT = bezier(0.45, 0, 0.2, 1);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SCRAMBLE = "#%&*+=/<>?0123456789ABCDEFGHKMNPRSTUVWXYZ";

const CSS = `.tp-ch{display:inline}.tp-ov{position:absolute;pointer-events:none;z-index:2}.tp-ov canvas{position:absolute;inset:0;width:100%;height:100%}`;
let cssIn = false;
function injectCss() { if (cssIn) return; cssIn = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
const rgbOf = (c) => (String(c).match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);

// ─── a character drawn alone in its font, read back as coverage on a grid ───
const S = 2; // supersampling
const scratch = document.createElement("canvas"), sctx = scratch.getContext("2d", { willReadFrequently: true });
function raster(ch, font, ox, baseY, rx, ry, rw, rh) {
  scratch.width = Math.max(1, Math.ceil(rw * S)); scratch.height = Math.max(1, Math.ceil(rh * S));
  sctx.setTransform(S, 0, 0, S, -rx * S, -ry * S); sctx.font = font; sctx.fillStyle = "#fff"; sctx.textBaseline = "alphabetic";
  sctx.fillText(ch, ox, baseY);
  const d = sctx.getImageData(0, 0, scratch.width, scratch.height).data, A = scratch.width;
  return (x, y, B) => { // coverage of the square (x, y, B) in px
    let s = 0, n = 0;
    const x0 = Math.max(0, Math.round((x - rx) * S)), y0 = Math.max(0, Math.round((y - ry) * S)), x1 = Math.min(A, Math.round((x + B - rx) * S)), y1 = Math.min(scratch.height, Math.round((y + B - ry) * S));
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { s += d[(yy * A + xx) * 4 + 3]; n++; }
    return n ? s / n / 255 : 0;
  };
}
function cellsOf(cover, rx, ry, rw, rh, B, min = 0.04) {
  const out = [];
  for (let y = Math.floor(ry / B) * B; y < ry + rh; y += B) for (let x = Math.floor(rx / B) * B; x < rx + rw; x += B) { const c = cover(x, y, B); if (c > min) out.push({ x, y, c }); }
  return out;
}
const ascentOf = (font) => { sctx.font = font; return sctx.measureText("Hg").fontBoundingBoxAscent; };
const bayer = (x, y, G) => BAYER[((((y / G) % 4) + 4) % 4) * 4 + ((((x / G) % 4) + 4) % 4)] / 16;

export function pixelText(el, opts = {}) {
  const o = { ...DEF, ...opts }, G = o.cell, P = o.pad, T = timingOf(VARIANTS.includes(o.variant) ? o.variant : "pixelate", o.timing);
  injectCss();
  const text = el.__tpText ?? el.textContent; el.__tpText = text;
  el.textContent = "";
  const spans = [...text].map((ch) => { const s = document.createElement("span"); s.className = "tp-ch"; s.textContent = ch; el.appendChild(s); return s; });
  const posWas = el.style.position; if (getComputedStyle(el).position === "static") el.style.position = "relative";

  // ─── measure every glyph: its pixels, its outline, and the dust tied to it ───
  const dpr = Math.min(3, devicePixelRatio || 1), er = el.getBoundingClientRect();
  // the overlay starts on a whole CSS pixel (the text may sit at a fraction of one; Chrome places the canvas on a
  // whole CSS pixel anyway), so its pixels land where the real letters' pixels do and the hand-over does not shift
  const frac = (v) => v - Math.floor(v), OX = P + frac(er.left), OY = P + frac(er.top);
  const W = Math.ceil(er.width + 2 * P + 1), H = Math.ceil(er.height + 2 * P + 1);
  const ink = rgbOf(getComputedStyle(el).color), sparks = o.sparks || [ink];
  const glyphs = [];
  let word = 0, gap = true;
  spans.forEach((s) => {
    if (!s.textContent.trim()) { if (!gap) word++; gap = true; return; }
    gap = false;
    const r = s.getBoundingClientRect(), cs = getComputedStyle(s), font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const g = { s, ch: s.textContent, font, word, x: r.left - er.left + OX, y: r.top - er.top + OY, w: r.width, h: r.height };
    // Chrome puts a line's baseline on a whole CSS pixel (even on a 2x screen), so the drawn letter does too
    g.base = Math.round(r.top + ascentOf(font)) - er.top + OY;
    const rx = Math.floor((g.x - g.h * 0.3) / 12) * 12, ry = Math.floor(g.y / 12) * 12, rw = Math.ceil((g.w + g.h * 0.6) / 12) * 12 + 12, rh = Math.ceil(g.h / 12) * 12 + 12;
    const cover = raster(g.ch, font, g.x, g.base, rx, ry, rw, rh), hG = G / 2;
    g.cells = cellsOf(cover, rx, ry, rw, rh, G);
    for (const c of g.cells) {
      c.b = bayer(c.x, c.y, G); c.h = h2(c.x, c.y, 7);
      c.sub = [0, 1, 2, 3].map((i) => cover(c.x + (i % 2) * hG, c.y + (i >> 1) * hG, hG)); // its four half pixels
      c.so = [0, 1, 2, 3].map((i) => h2(c.x + i, c.y, 9)); // and the order they sharpen in
    }
    // the sharp letter, at the screen's resolution, for the squares that have resolved
    g.rx = rx; g.ry = ry; g.sharp = document.createElement("canvas");
    g.sharp.width = Math.ceil(rw * dpr); g.sharp.height = Math.ceil(rh * dpr);
    const sx = g.sharp.getContext("2d"); sx.setTransform(dpr, 0, 0, dpr, -rx * dpr, -ry * dpr); sx.font = font; sx.fillStyle = `rgb(${ink})`; sx.fillText(g.ch, g.x, g.base);
    const solid = g.cells.filter((c) => c.c > 0.35), key = new Set(solid.map((c) => c.x + "," + c.y));
    const xs = solid.map((c) => c.x), ys = solid.map((c) => c.y);
    g.box = solid.length ? { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + G, h: Math.max(...ys) - Math.min(...ys) + G } : { x: g.x, y: g.y, w: g.w, h: g.h };
    const cx = g.box.x + g.box.w / 2, cy = g.box.y + g.box.h / 2;
    g.edge = []; g.fill = [];
    for (const c of solid) ([[-1, 0], [1, 0], [0, -1], [0, 1]].some(([a, b]) => !key.has(c.x + a * G + "," + (c.y + b * G))) ? g.edge : g.fill).push(c);
    const ang = (c) => (Math.atan2(c.y - cy, c.x - cx) + Math.PI * 2.5) % (Math.PI * 2); // from the top, clockwise
    g.edge.sort((p, q) => ang(p) - ang(q));
    g.edge.forEach((c, i) => (c.i = i / Math.max(1, g.edge.length)));
    g.fill.forEach((c) => (c.o = c.b * 16 + 4 * c.h));
    g.fill.sort((p, q) => p.o - q.o);
    // dust: small squares on points spread around the outline, nudged just off the edge
    const k = Math.round(Math.max(2, Math.min(5, g.edge.length / 16)) * o.dust), seed = glyphs.length * 13.7;
    g.dust = [];
    for (let i = 0; i < k && g.edge.length; i++) {
      const e = g.edge[Math.floor(((i + h2(seed, i)) / k) * g.edge.length) % g.edge.length], px = e.x + G / 2, py = e.y + G / 2;
      let nx = px - cx, ny = py - cy; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const a = (h2(seed, i, 2) - 0.5) * 0.9, rx2 = nx * Math.cos(a) - ny * Math.sin(a), ry2 = nx * Math.sin(a) + ny * Math.cos(a), hh = h2(seed, i, 3);
      g.dust.push({ e, px, py, nx: rx2, ny: ry2, dist: 1 + 3 * h2(seed, i, 4), size: hh < 0.4 ? 3 : hh < 0.8 ? 5 : 7, fill: hh < 0.4, spark: h2(seed, i, 5) < 0.3 ? sparks[i % sparks.length] : null, at: e.i, ph: h2(seed, i, 6) * 6 });
    }
    glyphs.push(g);
  });
  const n = glyphs.length || 1, words = (glyphs.length ? glyphs[glyphs.length - 1].word : 0) + 1;
  const scrambleCells = new Map();
  const scrambleOf = (g, ch) => { // a random character in the glyph's own font, in its slot
    const k = g.font + "|" + ch + "|" + Math.round(g.x + g.w / 2) + "|" + Math.round(g.y);
    if (!scrambleCells.has(k)) {
      sctx.font = g.font; const w = sctx.measureText(ch).width, ox = g.x + g.w / 2 - w / 2;
      const rx = Math.floor((ox - 6) / 6) * 6, ry = Math.floor(g.y / 6) * 6, rw = Math.ceil((w + 18) / 6) * 6, rh = Math.ceil(g.h / 6) * 6 + 12;
      scrambleCells.set(k, cellsOf(raster(ch, g.font, ox, g.base, rx, ry, rw, rh), rx, ry, rw, rh, G, 0.35));
    }
    return scrambleCells.get(k);
  };

  // ─── overlay ───
  const ov = document.createElement("div"); ov.className = "tp-ov";
  Object.assign(ov.style, { left: -OX + "px", top: -OY + "px", width: W + "px", height: H + "px" });
  const cv = document.createElement("canvas");
  cv.width = W * dpr; cv.height = H * dpr; ov.appendChild(cv); el.appendChild(ov);
  const ctx = cv.getContext("2d");

  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
  const dot = (x, y, c, a) => { if (a <= 0.01) return; ctx.fillStyle = rgba(c, a); ctx.fillRect(x + 0.5, y + 0.5, G - 1, G - 1); };
  // a cell's tone while forming: mostly the ink in greys, now and then a full-ink spark
  const tone = (c, spark = 0.16) => (c.h < spark ? sparks[Math.floor(c.h * 97) % sparks.length] : ink);
  const toneA = (c) => (c.h < 0.16 ? 1 : 0.35 + 0.55 * h2(c.y, c.x, 3));
  const toInk = (rgb, k) => rgb.map((v, j) => lerp(v, ink[j], k));
  const inkGlyph = (g, on) => { g.s.style.opacity = on ? "" : "0"; };
  // one cell of a letter at morph m: 0 the light dotted draft, 1 the solid pixel letter (dots touching, edges at
  // their coverage); `a` scales it, (jx, jy) shifts it
  const DRAFT = 0.56; // the share of a letter's dots in its draft
  const weight = (cv) => clamp((cv - 0.08) * 1.3); // shade by coverage, so the pixel letter has the real one's weight
  function cell(c, m, a = 1, jx = 0, jy = 0, draft = DRAFT) {
    const solid = c.c > 0.35;
    if (solid ? c.b >= lerp(draft, 1.01, smooth(0, 0.5, m)) : m < 0.5) return;
    const size = lerp(1.8, G, smooth(0.35, 1, m)), target = weight(c.c);
    const al = (solid ? lerp(0.4, target, smooth(0.12, 0.85, m)) : target * smooth(0.5, 1, m)) * a;
    if (al <= 0.01) return;
    const inset = (G - size) / 2;
    ctx.fillStyle = rgba(ink, al); ctx.fillRect(c.x + inset + jx, c.y + inset + jy, size, size);
  }
  // the sharp letter inside the square (x, y, s)
  const sharp = (gl, x, y, s) => ctx.drawImage(gl.sharp, (x - gl.rx) * dpr, (y - gl.ry) * dpr, s * dpr, s * dpr, x, y, s, s);
  // a resolved cell at stage st: below 0 still the pixel (morph m), from 0 its four half pixels, each turning sharp
  // from 0.3 in its own order; from 0.5 all sharp
  const SHARP = 0.5;
  function block(gl, c, m, st, a = 1, jx = 0, jy = 0) {
    if (st < 0) return cell(c, m, a, jx, jy);
    if (st >= SHARP) return sharp(gl, c.x, c.y, G);
    const h = G / 2;
    for (let i = 0; i < 4; i++) {
      const x = c.x + (i % 2) * h, y = c.y + (i >> 1) * h;
      if (st >= 0.3 + 0.18 * c.so[i]) { sharp(gl, x, y, h); continue; }
      const al = weight(c.sub[i]); if (al <= 0.01) continue;
      ctx.fillStyle = rgba(ink, al); ctx.fillRect(x, y, h, h);
    }
  }
  // a whole letter: once every square is sharp, the real letter takes over in that frame (same pixels, no fade)
  // `show`, if given, leaves out cells not there yet
  function letter(gl, mOf, stOf, a = 1, show = null) {
    let done = gl.cells.length > 0;
    for (const c of gl.cells) if (stOf(c) < SHARP) { done = false; break; }
    inkGlyph(gl, done);
    if (done) return;
    for (const c of gl.cells) if (!show || show(c)) block(gl, c, mOf(c), stOf(c), a);
  }
  const starts = (delay, spread) => glyphs.map((_, k) => delay + spread * SEQ(n > 1 ? k / (n - 1) : 0));

  // one dust square on the outline: in, a beat, then gone over dustMs; jitter nudges it in steps
  // `ms` since its pop
  function dust(d, ms, jitter = 0, t = 0) {
    const life = ms / o.dustMs;
    if (life <= 0 || life >= 1) return;
    const pop = OUT(clamp(life / 0.18)), op = smooth(0, 0.06, life) * (1 - smooth(0.55, 1, life));
    const beat = Math.floor(t / 90), jx = jitter ? (h2(d.px, beat, 1) - 0.5) * 2 * jitter : 0, jy = jitter ? (h2(d.py, beat, 2) - 0.5) * 2 * jitter : 0;
    const out = smooth(0.55, 1, life); // on the way out it eases off the letter a little and shrinks as it fades
    const r = d.dist * pop + 3 * out, x = Math.round(d.px + d.nx * r + jx), y = Math.round(d.py + d.ny * r + jy), s = Math.max(1, Math.round(d.size * lerp(0.4, 1, pop) * lerp(1, 0.45, out)));
    if (d.fill) { ctx.fillStyle = rgba(d.spark || ink, (d.spark ? 1 : 0.85) * op); ctx.fillRect(x - s / 2, y - s / 2, s, s); }
    else {
      ctx.fillStyle = "#fff"; ctx.globalAlpha = op; ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.globalAlpha = 1; // hollow over the dots
      ctx.strokeStyle = rgba(d.spark || ink, 0.9 * op); ctx.lineWidth = 1; ctx.strokeRect(x - s / 2 + 0.5, y - s / 2 + 0.5, s - 1, s - 1);
      if (s >= 7) { ctx.fillStyle = rgba(d.spark || ink, 0.9 * op); ctx.fillRect(x - 0.5, y - 0.5, 1, 1); }
    }
  }

  // the order the squares resolve in: a dither, with a little noise
  const dith = (c) => (c.b + 0.25 * c.h) / 1.25;
  const VAR = {
    // letter by letter: the draft's dots fill in, darken and merge, then resolve in a dithered order
    pixelate: { total: () => T.delay + T.spread + T.merge + T.resolve, dust: () => T.delay + T.spread + 0.4 * T.merge, draw(t) {
      const st = starts(T.delay, T.spread);
      glyphs.forEach((gl, k) => {
        const lt = t - st[k], m = INOUT(clamp(lt / T.merge)), R = clamp((lt - T.merge) / T.resolve);
        letter(gl, () => m, (c) => (R > 0 ? R * 1.6 - dith(c) : -1));
        for (const d of gl.dust) dust(d, lt - d.at * T.merge * 0.4);
      });
    } },
    // a band sweeps across: dots shimmer in it, merge behind it, and resolve further back
    scan: { total: () => T.delay + T.sweep, dust: () => T.delay + T.sweep * 0.8, draw(t) {
      const x0 = P - 40, x1 = W - P + T.mergePx + 1.2 * T.resolvePx + 40, xp = lerp(x0, x1, INOUT(clamp((t - T.delay) / T.sweep))), band = T.band, beat = Math.floor(t / 60);
      const speed = (x1 - x0) / T.sweep, stOf = (d, c) => (d - T.mergePx) / T.resolvePx - 0.25 * c.h;
      for (const gl of glyphs) {
        const dOf = (c) => xp - (c.x + G / 2);
        let done = gl.cells.length > 0;
        for (const c of gl.cells) if (stOf(dOf(c), c) < SHARP) { done = false; break; }
        inkGlyph(gl, done);
        if (!done) for (const c of gl.cells) {
          const d = dOf(c);
          block(gl, c, INOUT(clamp(d / T.mergePx)), stOf(d, c), d > 0 && d < band ? 0.5 + 0.5 * h2(c.x, c.y, beat) : 1);
        }
        for (const dd of gl.dust) dust(dd, (xp - dd.px + 6) / speed);
      }
      if (band > 0 && xp > x0 && xp < x1) for (let x = Math.floor((xp - band) / G) * G; x <= xp; x += G) for (let y = Math.floor((P - 10) / G) * G; y < H - P + 10; y += G) {
        const q = 1 - (xp - x) / band, h = h2(x, y, beat);
        if (h < 0.025 * q) dot(x, y, ink, 0.35 * q);
      }
    } },
    // a head runs the outline and solidifies it, the inside fills and merges, then it resolves outline first
    trace: { total: () => T.delay + T.spread + 0.5 * T.outline + T.fill + 0.34 * T.merge + T.resolve, dust: () => T.delay + T.spread + 0.6 * T.outline, draw(t) {
      const st = starts(T.delay, T.spread), fs = 0.5 * T.outline, fe = fs + T.fill, rs = fe - 0.44 * T.merge, res = fe + 0.34 * T.merge;
      // a word appears (its dots filling in, no fade) just before its first letter's outline starts
      const wordAt = []; glyphs.forEach((gl, k) => { wordAt[gl.word] = Math.min(wordAt[gl.word] ?? Infinity, st[k] - T.wordFill); });
      glyphs.forEach((gl, k) => {
        const wl = t - wordAt[gl.word];
        if (wl < 0) { inkGlyph(gl, false); return; }
        const th = clamp(wl / T.wordFill) * 1.01, show = th < 1 ? (c) => c.b < th : null;
        const lt = t - st[k], E = gl.edge, F = gl.fill;
        const r = OUT(clamp(lt / T.outline)), f = smooth(fs, fe, lt) * 1.2, rest = smooth(rs, rs + T.merge, lt), R = clamp((lt - res) / T.resolve);
        const fi = new Map(F.map((c, i) => [c, i / F.length]));
        const mOf = (c) => (c.c <= 0.35 ? rest : Math.max(c.i !== undefined && !fi.has(c) ? smooth(0, 0.1, r - c.i) * 0.85 : smooth(0, 0.2, f - (fi.get(c) || 0)) * 0.85, rest));
        const ord = (c) => (fi.has(c) ? 0.45 + 0.55 * fi.get(c) : c.c <= 0.35 ? 0.3 + 0.4 * c.h : 0.45 * (c.i || 0));
        letter(gl, mOf, (c) => (R > 0 ? R * 1.6 - ord(c) : -1), 1, show);
        const cnt = Math.floor(r * E.length);
        if (lt > 0 && cnt && cnt < E.length) { const c = E[cnt - 1]; ctx.fillStyle = rgba(ink, 0.12); ctx.fillRect(c.x - 2, c.y - 2, G + 4, G + 4); dot(c.x, c.y, ink, 1); }
        for (const d of gl.dust) dust(d, lt - d.at * T.outline * 0.6);
      });
    } },
    // the drafts flicker and jitter like noise, then each letter locks, merges and resolves
    decode: { total: () => Math.max(T.lockAt, T.delay) + T.spread + T.merge + T.resolve, dust: () => Math.min(T.delay + T.noiseSpread, T.lockAt + T.spread), draw(t) {
      const lock = starts(T.lockAt, T.spread), noiseAt = starts(T.delay, T.noiseSpread), beat = Math.floor(t / T.beat);
      glyphs.forEach((gl, k) => {
        const z = Math.min(noiseAt[k], lock[k]), lt = t - lock[k], noise = t < z ? 0 : 1 - smooth(-60, 60, lt);
        const m = lt > 0 ? lerp(0.3, 1, INOUT(clamp(lt / T.merge))) : 0.3 * smooth(0, 120, t - z), R = clamp((lt - T.merge) / T.resolve);
        gl.dust.forEach((d, i) => { if (i % 3 !== 2) dust(d, t - z, noise * 2.5, t); });
        if (noise > 0) {
          inkGlyph(gl, false);
          for (const c of gl.cells) {
            const h = h2(c.x, c.y, beat + k * 31);
            if (h < 0.4 * noise) continue; // off this beat
            const j = h > 1 - 0.18 * noise ? G * (h2(c.y, beat, k) < 0.5 ? -1 : 1) : 0; // a cell hops a pixel
            cell(c, m, 1 - 0.35 * noise * h2(c.x, beat, 3), j, 0);
          }
        } else letter(gl, () => m, (c) => (R > 0 ? R * 1.6 - c.h : -1));
      });
    } },
    // word by word: nothing until its word comes, then its dots fill in fast (a dither, no fade), merge and resolve
    word: { total: () => T.delay + T.spread + 0.5 * T.fill + T.merge + T.resolve, dust: () => T.delay + T.spread + T.fill, draw(t) {
      const ws = (w) => T.delay + T.spread * (words > 1 ? w / (words - 1) : 0);
      glyphs.forEach((gl) => {
        const lt = t - ws(gl.word);
        if (lt < 0) { inkGlyph(gl, false); return; }
        const th = clamp(lt / T.fill) * 1.01, m0 = 0.5 * T.fill, m = lerp(0.5, 1, INOUT(clamp((lt - m0) / T.merge))), R = clamp((lt - m0 - T.merge) / T.resolve);
        letter(gl, () => m, (c) => (R > 0 ? R * 1.6 - dith(c) : -1), 1, th < 1 ? (c) => c.b < th : null); // still filling in: not every dot yet
        for (const d of gl.dust) dust(d, lt - d.at * T.fill);
      });
    } },
  };

  // the run ends a beat after the last square is sharp, or once the last dust square has faded out, if later
  const V = VAR[o.variant] || VAR.pixelate, draw = V.draw, D = Math.ceil(Math.max(V.total(), o.dust > 0 ? V.dust() + o.dustMs : 0) + 80);
  function at(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (t >= D) { glyphs.forEach((g) => inkGlyph(g, true)); ov.style.visibility = "hidden"; return; }
    ov.style.visibility = "";
    draw(Math.max(0, t));
  }
  let raf = 0;
  function play({ loop = 0, onTime } = {}) {
    cancelAnimationFrame(raf);
    if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) { at(D); return; }
    const t0 = performance.now();
    const tick = (now) => { let t = now - t0; if (loop) t %= D + loop; at(t); onTime && onTime(t); if (loop || t < D) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }
  function destroy() { cancelAnimationFrame(raf); ov.remove(); el.textContent = text; el.style.position = posWas; }
  at(0);
  return { at, play, stop: () => cancelAnimationFrame(raf), destroy, total: D, glyphs: n };
}

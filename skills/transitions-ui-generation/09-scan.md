# Scan variant

## When to use

A UI already on screen that an agent is reading or working on: "checking this card", "reviewing the layout", "looking for issues", a component being re-evaluated before an edit. The UI stays exactly as it is, readable and usable; a band of dots sweeps across it again and again, built from its own layout, until the work is done.

## Usage

```js
import { scan } from "./ui-generation.js";
const run = scan(card);            // or generate(card, { variant: "scan" }); loops until cancelled
await agentFinished; run.cancel(); // the overlay goes, the card was never touched
```

Pass `loop: false` to play `sweeps` passes (default `2`) and end on its own (`run.finished` resolves).

## What it draws

Every sweep crosses the card on a lean (`angle`), as a band whose leading edge is a strip of dots:

- **The dot shimmer:** square dots, densest just behind the edge and thinning out behind it, with a little reach ahead. Over the card's own parts (text lines, boxes, icons, its border) they are denser and bigger, so the moving gradient shows what it passes over.
- **Inside the band:** a fine dot texture placed by the layout itself (thick along the parts' edges, over text lines and icons, jittered off the grid, flickering), and the card's dotted wireframe.
- **What the edge crosses:** each part gets corner brackets as the edge passes its centre; the bigger and interactive ones also get a size tag ("BUTTON 32×32", at most three, never overlapping) and the key boxes their corner handles. Each part sheds a few dust squares (outlined and filled, 3 to 7px) off its outline that drift and shrink away. The parts' real edges light up in a soft strip at the edge, and pixel noise flickers just behind it.
- **Readouts:** the card's size and how far the scan has got above it, and the edge's position by its top.

Bare hit areas (a transparent button around a bar, say) are not traced: only what draws something.

## Defaults

| Option | Default | What it does |
| --- | --- | --- |
| `duration` | `2700` | ms of one sweep. |
| `gap` | `0` | ms of pause between sweeps. |
| `ease` | `[0.42, 0, 0.58, 1]` | The sweep's easing: `[x1, y1, x2, y2]`, a `cubic-bezier()` string, or `linear`, `ease-in`, `ease-out`, `ease-in-out`, `smooth-out`. |
| `loop`, `sweeps` | `true`, `2` | Loop until cancelled, or play `sweeps` passes. |
| `angle` | `18` | Degrees the band leans. |
| `band` | `0` | px, the band's width; `0` fits it to the card. |
| `shimmerDots` | `0.15` | Strength of the dot shimmer; `0` turns it off (and brings back a thin dotted edge line). |
| `shimmerWidth` | `198` | px of dots behind the edge. |
| `ahead` | `0.2` | How far the dots reach ahead of the edge (× `shimmerWidth`). |
| `shimmerGap`, `shimmerSize` | `4.5`, `4.1` | px, the shimmer's dot spacing and its largest dot. |
| `reflect` | `1.15` | How much denser and bigger the dots get over the UI's parts. |
| `sheen` | `0` | How much the UI washes lighter inside the band; `0` leaves it untouched. |
| `wire` | `0.76` | Strength of the dotted wireframe inside the band. |
| `dotGap`, `dots`, `flicker` | `5`, `1`, `0.35` | The texture's dot spacing (px), strength and flicker. |
| `edges`, `edgeWidth` | `0.1`, `126` | The parts' real edges lit at the wave's edge: strength, and the width of that light (px). |
| `noise` | `1` | Pixel noise behind the edge (×). |
| `brackets`, `tags` | `1`, `true` | Corner brackets (strength) and size tags. |
| `dust`, `dustLife` | `1`, `2` | Dust squares per part (×) and how long they live (×). |

Each sweep starts with all of it off the card, so nothing sits on the card before the wave arrives.

## Reduced motion

With `prefers-reduced-motion: reduce` nothing is drawn and `finished` resolves at once.

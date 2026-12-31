# Analyze variant

## When to use

A UI already on screen that an agent is analyzing part by part: "understanding this screen", "finding the elements to change", "mapping the components", an agent about to act on a page. More technical than `scan`: instead of a sweep, several of the UI's parts are tracked at once and labelled, like a vision model reading the screen. The UI stays as it is.

## Usage

```js
import { analyze } from "./ui-generation.js";
const run = analyze(card);         // or generate(card, { variant: "analyze" }); loops until cancelled
await agentFinished; run.cancel();
```

Pass `loop: false` and a `duration` (default `4200`) to end on its own.

## What it draws

- **Targets:** four parts of the UI are tracked at once (boxes, text lines and icons that draw something; bare hit areas and anything covering most of the card are skipped). Each sits in a thin box with a small mark inside one corner. Every target holds its part for 1.5 to 2.8s (each its own rhythm), then glides to another part (`320ms`, ease-out), its label flickering as it switches.
- **Labels:** from a top corner of each box a leader goes up and out, a small square node at its bend, and at its end the part's name and number in mono caps with its centre's coordinates ("BUTTON-12329" over "X.887 Y.911"), alternating left and right.
- **Ties:** dashed hairlines join the targets' centres in order, a small dot at each.
- **Loose boxes:** a few small square boxes blink on and off over the parts.
- **A counter:** the card's size and a running "TRACKING" counter above it.

Monochrome, in the overlay's own colours (`--gen-text`, `--gen-strong`, `--gen-surface`), so it works on light and dark.

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `loop` | `true` | Track until cancelled; `false` ends after `duration`. |
| `duration` | `4200` | ms, when not looping (it fades in and out over `300ms`). |
| `delay` | `0` | ms before it starts. |

## Reduced motion

With `prefers-reduced-motion: reduce` nothing is drawn and `finished` resolves at once.

# Generation variant (UI generation)

## When to use

The same moment as the `ui` variant (a card or component an agent produced, appearing for the first time), with a lighter, finer look: smaller dots, a sparser field, and the real UI fading straight in instead of wiping in behind a scan line. Use it when the scan-line reveal is too much, or when several cards come in together.

## Usage

```js
import { generate } from "./ui-generation.js";
await generate(card, { variant: "generation" }).finished;
```

```html
<div data-t-generate="skeleton" data-t-generate-variant="generation"> ... </div>
```

It is the `ui` variant with `reveal: "fade-in"` and the defaults below (`GENERATION_DEFAULTS`); every `ui` option still applies, including `mode: "skeleton-texts"`.

## Defaults

Tuned on the demo; every one can be overridden.

| Option | Default | What it does |
| --- | --- | --- |
| `duration` | `2100` | ms of dotted drawing. |
| `fadeAt` | `1300` | ms from the start when the real UI starts fading in. |
| `fadeIn` | `520` | ms the fade takes (`--ease-smooth-out`). |
| `fadeBlur` | `0` | px of blur the UI fades in from; `0` is a plain fade. |
| `dotSize` | `1.5` | px, the dots of the traced lines. |
| `dotGap` | `4.8` | px between them along a line. |
| `headSize` | `1.6` | px, the moving dot at the head of each line. |
| `fieldDot` | `0.8` | px, the radius of the background field's dots. |
| `fieldGap` | `15` | px, the field's grid spacing. |
| `fieldStrength` | `1` | How strongly the resting field shows (×). |
| `fieldLit` | `0.8` | How much a lit field dot grows (× its radius). |
| `rain` | `1` | The dots falling down the columns while it draws (×, `0` off). |
| `guideDot`, `guideGap` | `1.6`, `6.5` | px, the construction guides' dot size and spacing. |
| `flyerSize` | `1.6` | px, the dots that fly in to the outline. |

## Timeline

| Phase | When | What happens |
| --- | --- | --- |
| Dot field | 0 to about 250ms | The field fades in all at once. |
| Drawing | 0 to `duration` | Guides, handles and the size label; the outline and every part traced in dots, the reticle reading each part. |
| Fade in | `fadeAt` to `fadeAt + fadeIn` | The real UI fades in over the drawing; the dotted lines and the field fade with it. |

The run ends once both the drawing and the fade are done.

## Reduced motion

With `prefers-reduced-motion: reduce` the drawing is skipped and the element fades in over `200ms`.

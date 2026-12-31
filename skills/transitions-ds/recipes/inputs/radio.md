<!-- Generated from transitions-dev 43-radio.md by build/extract-ds.mjs. Edit the library source, not this file. -->
# Radio

## When to use

Radio groups and single-choice lists: billing periods, plan pickers, sort order, settings with a few exclusive options. The circle fills on a short clock first, then the dot scales in with a small overshoot. The item being unchecked shrinks its dot quickly with no bounce, so only the new choice draws the eye.

Toggle `data-state` between `checked` and `unchecked` (the attribute Radix RadioGroup sets). Reach for **checkbox check** when several options can be on at once, and **tabs sliding** when the choice switches a view.

## HTML usage

```html
<div class="t-radio-group" role="radiogroup" aria-label="Billing">
  <button class="t-radio" role="radio" data-state="checked" aria-checked="true">
    <span class="t-radio-circle"><span class="t-radio-dot"></span></span>
    Monthly
  </button>
  <button class="t-radio" role="radio" data-state="unchecked" aria-checked="false">
    <span class="t-radio-circle"><span class="t-radio-dot"></span></span>
    Yearly
  </button>
</div>
```

Set data-state="checked" on the chosen .t-radio and "unchecked" on
the rest (the attribute Radix RadioGroup puts on each item).

The circle fills first on a short clock, then the dot scales in
with a small overshoot. The item being unchecked shrinks its dot
quickly with no bounce, so only the new choice draws the eye.

## Tunable variables

| Variable | Default | Notes |
| --- | --- | --- |
| `--radio-fill-dur` | `80ms` | sourced from `--p43-fill-dur` |
| `--radio-in-dur` | `180ms` | sourced from `--p43-in-dur` |
| `--radio-in-delay` | `0ms` | sourced from `--p43-in-delay` |
| `--radio-out-dur` | `80ms` | sourced from `--p43-out-dur` |
| `--radio-dot` | `6px` | sourced from `--p43-dot` |
| `--radio-ease` | `cubic-bezier(0.34, 1.36, 0.64, 1)` | sourced from `--p43-ease` |
| `--radio-fill-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | sourced from `--p43-fill-ease` |

The `:root` defaults below match the live tuning on [transitions.dev](https://transitions.dev). Drop them into your global stylesheet once: every transition in this skill reads from semantic names like these, so multiple transitions can share a single `:root` block.

```css
:root {
  --radio-fill-dur: 80ms;
  --radio-in-dur: 180ms;
  --radio-in-delay: 0ms;
  --radio-out-dur: 80ms;
  --radio-dot: 6px;
  --radio-ease: var(--motion-ease-pop); /* cubic-bezier(0.34, 1.36, 0.64, 1) */
  --radio-fill-ease: var(--motion-ease); /* cubic-bezier(0.22, 1, 0.36, 1) */
}
```

## CSS

```css
.t-radio {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}
.t-radio-circle {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #fff;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.14);
  transition:
    background-color var(--radio-fill-dur) var(--radio-fill-ease),
    box-shadow var(--radio-fill-dur) var(--radio-fill-ease);
}
/* Unchecking: a quick shrink with no bounce. */
.t-radio-dot {
  width: var(--radio-dot);
  height: var(--radio-dot);
  border-radius: 50%;
  background: #fff;
  scale: 0;
  transition: scale var(--radio-out-dur) ease-out;
}
.t-radio[data-state="checked"] .t-radio-circle {
  background: #17181c;
  box-shadow: inset 0 0 0 1px #17181c;
}
/* Checking: the dot pops in on the overshoot ease, after the fill. */
.t-radio[data-state="checked"] .t-radio-dot {
  scale: 1;
  transition: scale var(--radio-in-dur) var(--radio-ease) var(--radio-in-delay);
}

@media (prefers-reduced-motion: reduce) {
  .t-radio-dot,
  .t-radio[data-state="checked"] .t-radio-dot { transition: none; }
}
```

The `@media (prefers-reduced-motion: reduce)` guard at the bottom of the snippet is required: keep it. It zeroes the transition for users who have asked for less motion at the OS level.

## JavaScript orchestration

```js
// Radio group. The CSS animates off data-state; this script only keeps
// one item checked and moves the choice with the arrow keys. Only the
// checked item sits in the tab order (roving tabindex).
const group = document.querySelector(".t-radio-group");
const items = [...group.querySelectorAll(".t-radio")];

function select(k) {
  items.forEach((item, i) => {
    const on = i === k;
    item.dataset.state = on ? "checked" : "unchecked";
    item.setAttribute("aria-checked", String(on));
    item.tabIndex = on ? 0 : -1;
  });
}

items.forEach((item, i) => item.addEventListener("click", () => select(i)));

group.addEventListener("keydown", (e) => {
  const d =
    e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 :
    e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
  if (!d) return;
  e.preventDefault();
  const cur = items.findIndex((item) => item.dataset.state === "checked");
  const next = (cur + d + items.length) % items.length;
  select(next);
  items[next].focus();
});

select(Math.max(0, items.findIndex((item) => item.dataset.state === "checked")));
```

## Design system notes

**Serves:** RadioGroup. **Category:** Inputs and forms.

### States and hooks

- `data-state="checked|unchecked"`: the same values Radix `RadioGroup.Item` sets.

### Radix / shadcn

Radix `RadioGroup.Indicator` unmounts when unchecked: pass `forceMount` so the dot can animate out. Arrow keys move selection; they get the same animation as clicks.

Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).

### Semantic tokens

These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:

| Variable | Token | Value |
| --- | --- | --- |
| `--radio-ease` | `--motion-ease-pop` | `cubic-bezier(0.34, 1.36, 0.64, 1)` |
| `--radio-fill-ease` | `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).

# Date picker (Pro)

**Serves:** Calendar, DatePicker, DateRangePicker. **Category:** Inputs and forms.

## When to use

Months slide by direction with a cross-blur; the selected day pops.

## States

Month change (direction aware: next slides left, previous slides right), day select (pop with overshoot), range fill.

## Hooks

- The month grid carries the direction (`data-dir="next|prev"`); the outgoing grid leaves the opposite way.
- Selected day: `aria-selected="true"` (react-day-picker sets it) or `data-selected`.

## Radix / shadcn

shadcn `<Calendar>` wraps react-day-picker: key the month grid by month so old and new can overlap during the slide, and read the direction from `onMonthChange`.

## Get the code

This recipe is part of Transitions Pro. With a Pro plan, install the Pro skill:

```bash
npx transitions-dev skill
```

The first run signs you in through the browser (device flow) and installs the `transitions-pro` skill to `~/.claude/skills/transitions-pro/` (`--dir <path>` for a repo-scoped install). Then open `recipes/date-picker/` for the CSS, React and TypeScript variants. The live demo is on [transitions.dev](https://transitions.dev).

Without Pro, build the motion from [`_motion-rules.md`](../../_motion-rules.md) and the tokens in [`_tokens.css`](../../_tokens.css); do not copy the demo's source.

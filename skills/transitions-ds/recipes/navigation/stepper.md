# Stepper progress (Pro)

**Serves:** Stepper, checkout steps, onboarding progress. **Category:** Navigation and disclosure.

## When to use

The finished step's check pops and draws, then the connecting line fills to the next.

## States

Upcoming, current, complete; forward and back (back reverts quietly, no pop).

## Hooks

- `data-state="upcoming|current|complete"` per step, `data-dir="next|prev"` on the row.

## Radix / shadcn

No Radix or shadcn primitive. Mark the current step with `aria-current="step"`.

## Get the code

This recipe is part of Transitions Pro. With a Pro plan, install the Pro skill:

```bash
npx transitions-dev skill
```

The first run signs you in through the browser (device flow) and installs the `transitions-pro` skill to `~/.claude/skills/transitions-pro/` (`--dir <path>` for a repo-scoped install). Then open `recipes/stepper-progress/` for the CSS, React and TypeScript variants. The live demo is on [transitions.dev](https://transitions.dev).

Without Pro, build the motion from [`_motion-rules.md`](../../_motion-rules.md) and the tokens in [`_tokens.css`](../../_tokens.css); do not copy the demo's source.

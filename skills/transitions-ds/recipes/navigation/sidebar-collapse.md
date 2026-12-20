# Sidebar collapse (Pro)

**Serves:** Sidebar, app navigation rail. **Category:** Navigation and disclosure.

## When to use

Labels fade out first, width animates, labels return after the width.

## States

Expanded, collapsed to icons; label fade order flips between collapse and expand.

## Hooks

- `data-state="expanded|collapsed"` on the sidebar: the same values shadcn `<Sidebar>` sets, with `data-collapsible="icon"`.

## Radix / shadcn

shadcn `<Sidebar>` animates width with its own utilities: replace them with the recipe so labels and width are sequenced instead of moving together.

## Get the code

This recipe is part of Transitions Pro. With a Pro plan, install the Pro skill:

```bash
npx transitions-dev skill
```

The first run signs you in through the browser (device flow) and installs the `transitions-pro` skill to `~/.claude/skills/transitions-pro/` (`--dir <path>` for a repo-scoped install). Then open `recipes/sidebar-collapse/` for the CSS, React and TypeScript variants. The live demo is on [transitions.dev](https://transitions.dev).

Without Pro, build the motion from [`_motion-rules.md`](../../_motion-rules.md) and the tokens in [`_tokens.css`](../../_tokens.css); do not copy the demo's source.

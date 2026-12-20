---
name: transitions-ds
license: Free for personal and commercial use; see LICENSE.txt (no redistribution of the library itself)
description: Motion for design-system components, from transitions.dev. Every state of buttons, icon buttons, inputs, floating labels, checkboxes, radios, switches, ratings, dropzones, date pickers, selects, dropdowns, popovers, dialogs, sheets, drawers, tooltips, toasts, toast stacks, tabs, accordions, pagination, page-by-page flows, carousels, sidebars, steppers, progress bars, spinners, dot loaders, skeletons, shimmer text, streaming text, badges, chips, table rows, table sort and number changes, plus semantic motion tokens (--motion-*), a component state matrix (hover, press, focus, disabled, loading, open, closed, enter, exit) and Radix / shadcn data-state adapters. Use when building or auditing a component library or design system, wiring shadcn/ui or Radix animations, adding hover, press, focus or loading states, or setting up motion tokens. Triggers on "design system motion", "component states", "motion tokens for my design system", "animate shadcn", "Radix data-state animation", "tw-animate-css", "button press", "loading button", "focus ring", "floating label", "sheet / drawer animation", "table row enter exit", "sidebar collapse", "stepper", "date picker animation", "page by page", "loading text", "streaming text", "dot loader", "reduced motion for components", "scan my design system", "propose transitions for my components", and the commands transitions ds scan, transitions ds reveal, transitions ds audit, transitions ds apply, transitions ds tokens.
---

# Transitions DS

Motion for the components every product has. {{COUNT}} recipes grouped by component category, a token layer that names motion by intent, a state matrix that says what moves in every state of every component, a rules file for everything the recipes do not cover, and adapters for Radix, shadcn/ui, Base UI, React Aria, Headless UI and native `<dialog>` / `popover`.

The free recipes are generated from the [transitions-dev](https://transitions.dev) library, so they match the live demos. {{PRO_COUNT}} recipes are Transitions Pro: their files describe the motion and the hooks, and point to the Pro skill for the code.

## Files

| File | What it is | Read it when |
| --- | --- | --- |
| [`_tokens.css`](./_tokens.css) | Primitive scale (durations, easings, distances, scales, blur) plus the semantic `--motion-*` layer and its reduced-motion override | Installing anything; install once |
| [`_motion-rules.md`](./_motion-rules.md) | 14 rule groups: appear and disappear, enter vs exit, hover, press, focus, selection, loading, overlays, lists, values, layout, interruption, reduced motion, what never animates | Writing motion that no recipe covers, or changing recipe values |
| [`_state-matrix.md`](./_state-matrix.md) | Component x state table with the recipe or rule for each cell | Building a component; running `transitions ds audit` |
| [`_adapters.md`](./_adapters.md) | Radix attributes and variables, the exit rule, keyframe forms, shadcn `data-slot` overrides, other libraries | The project uses a component library |
| [`_related.md`](./_related.md) | Library transitions that fit some components but are not part of this skill | A request is close to, but not, a component state |
| `recipes/<category>/<component>.md` | One recipe per component motion | Applying a recipe |

## Recipes

{{QUICK_REFERENCE}}

## Decision rules

Match the component first, then the state, then pick the recipe from the table above. When the component is not listed:

1. Find its row in `_state-matrix.md`; if it is there, follow the cell.
2. Otherwise find the closest component with the same surface type: anchored overlay, centered overlay, edge overlay, inline height change, in-place swap, list item, selection control. Reuse that recipe's motion and tokens.
3. Check the result against `_motion-rules.md`, especially groups 2 (enter vs exit), 13 (reduced motion) and 14 (what never animates).
4. If nothing fits, say so and list the two closest recipes. Do not invent a new motion signature.

Tie-breakers:

- Prefer the quieter recipe: Number subtle change over Number pop-in, Text swap soft over Text states swap, Spinner over Matrix loader, Dropdown over Dialog.
- A component library is in the project? Apply the recipe through `_adapters.md` (keyframe form for Radix exits) instead of pasting the plain-HTML version.
- Never add motion to a state that `_state-matrix.md` marks instant or never.

## Commands

Every command starts with `transitions ds`, so it never collides with `transitions review` and friends from `transitions-dev` and `transitions-polish`.

### transitions ds reveal

**Triggers:** `transitions ds reveal`, "list the design system transitions", "what does the ds skill have".

Print the recipe table above as a plain numbered list grouped by category: name, components, one line. Mark Pro recipes. No project access.

### transitions ds scan

**Triggers:** `transitions ds scan`, `transitions ds`, "scan my design system", "scan my components for motion", "propose transitions for my components", "what motion should my design system have", "set up motion for my component library".

The guided flow: scan the project's components, propose recipes, tokens and rules from this skill, and apply only what the user approves. Never edit a file before step 5.

1. **Detect the stack.** Component library (shadcn `components/ui/`, Radix, Base UI, React Aria, Headless UI, native), styling (CSS, CSS modules, Tailwind, CSS-in-JS), existing motion tokens (`--motion-*`, `--duration-*`, `--ease-*`, Tailwind theme), any motion library already in use, and the global stylesheet the app root actually imports (CSS added to a stylesheet nothing imports never runs; if none is imported, say so and include the import in the proposal). Report it in two or three lines.
2. **Inventory the components.** List every design-system component found, with its file, mapped to a component in `_state-matrix.md` (Button, Dialog, Select, Tabs, Toast, ...). Components with no matrix row get the closest surface type from the decision rules; components with no motion need at all (static layout, typography) are left out.
3. **Build the proposal.** For each component, compare what it does today with its matrix row and pick:
   - **Recipes:** the recipe for each state that needs motion, from the table above (the closest one per the decision rules when not listed). Mark Pro recipes.
   - **Fixes:** what the audit would flag on it (missing, forbidden, off-token, no reduced motion), each with its fix.
   - **Rules:** the `_motion-rules.md` groups that govern it, by number and name, in one line (for example "2 enter vs exit, 5 press, 13 reduced motion").
   - **Tokens:** whether `_tokens.css` needs installing, and which existing values move to which `--motion-*` token.
4. **Present it and ask.** One numbered list, one item per component, in this shape:

   ```
   1. Dialog (components/ui/dialog.tsx), Radix
      Add: Modal open / close (overlays/dialog), overlay keyframe form on [data-slot="dialog-content"]
      Fix: dialog.tsx:22: zoom-in-95 / zoom-out-95 go below the 0.96 scale floor
      Fix: dialog.tsx:22: duration-200 both ways, no enter / exit asymmetry
      Rules: 2 enter vs exit, 8 overlays, 13 reduced motion
   ```

   Use the recipe titles from the table, give every Fix a `path:line`, and only report what the code actually does (read the utilities in use before claiming a missing exit: `tw-animate-css` exits are keyframes and do play under Radix).

   Put the tokens step first as item 0 when needed. End with one question: apply all, apply some (give the numbers), or change something first. Wait for the answer. Do not apply anything the user did not approve.
5. **Apply the approved items** in order: tokens first, then each component following the `transitions ds apply` steps, without asking again per component. If an item turns out not to fit while applying (the file differs from what the scan read), skip it and say why.
6. **Summarise.** List the files touched per item, anything skipped, and how to check it: which component to open and which state to trigger. Mention `transitions ds audit` to re-check later.

### transitions ds audit

**Triggers:** `transitions ds audit`, "audit my components' motion", "check my design system states", "which component states are missing motion".

1. Find the project's components: a `components/ui/` folder (shadcn), Radix / Base UI / React Aria / Headless UI imports, or component files by name (Button, Dialog, Select, Tabs, ...).
2. For each component, read its styles (CSS, CSS modules, Tailwind classes, CSS-in-JS) and list the states it handles: hover, press, focus-visible, disabled, loading, open / closed, enter / exit, checked, invalid, value change.
3. Compare against `_state-matrix.md` and `_motion-rules.md`. Report, per component, only what is off:
   - **missing**: a state the matrix animates that has no motion (for example a Dialog that closes with no exit because Radix unmounted it before a transition ran).
   - **forbidden**: motion where the matrix says instant or never (`transition-all` on a focus ring, hover styles without `@media (hover: hover)`, row enter animations on a virtualized list).
   - **off-token**: values whose usage matches a `--motion-*` token but use a different value (match on usage, never on the nearest number).
   - **no reduced motion**: transforms, blur or loops with no `prefers-reduced-motion` handling.
4. Output a numbered list grouped by component, each line `path:line: state: finding: fix (recipe or token)`. Do not edit anything. End with: "Run `transitions ds apply <component>` on any line to fix it, `transitions ds scan` to get a full proposal you can approve, or `transitions ds tokens` to install the tokens."

### transitions ds apply

**Triggers:** `transitions ds apply <component>`, "add motion to my <component>", "animate the shadcn <component>", "fix the <component> states".

1. Identify the component and the library it is built on.
2. Pick the recipe from the table (or the closest one per the decision rules). State in one line what you will apply and why, then apply without further questions unless two recipes fit equally.
3. Install `_tokens.css` if the project has no `--motion-*` tokens yet (once, in the global stylesheet, before any recipe variables).
4. With a library, follow its section in `_adapters.md` first (shadcn and Tailwind v4 have their own notes there). Paste the recipe's `:root` block (its variables already read `--motion-*` tokens) and its CSS verbatim. Keep every `prefers-reduced-motion` guard.
5. Wire the hooks: map the recipe's attributes to the library's using the recipe's "Radix / shadcn" note and `_adapters.md`. For Radix overlays use the keyframe form or `forceMount`; never leave a transition-only exit on a part Radix unmounts.
6. Copy the recipe's JS only when the library does not already provide that behavior (Radix handles open state, focus and dismissal; the recipe JS is for plain HTML).
7. Remove motion that conflicts: `transition-all`, the shadcn `animate-in` / `zoom-*` / `slide-in-from-*` utilities on that part, duplicated keyframes.
8. Keep the diff to the files the component needs. Summarise the files touched.

### transitions ds tokens

**Triggers:** `transitions ds tokens`, "install motion tokens", "set up motion tokens for my design system", "map my durations to tokens".

1. Add `_tokens.css` to the global stylesheet if it is missing (or merge its `:root` block into an existing token file, keeping the user's names where they already exist).
2. Scan the project's motion values (transition and animation declarations, Tailwind `duration-*` / `ease-*` / arbitrary values, Motion / Framer configs) and infer each one's usage.
3. Propose replacing each with the `--motion-*` token whose usage matches. List as `path:line: usage: value to var(--motion-...)`. Values whose usage matches no token stay as they are, listed as `no matching usage`.
4. Ask for confirmation, then apply. Keep units and formatting the file already uses when not switching to `var()`.

## Output rules

- **Tokens first.** `_tokens.css` goes in once, before recipe variables. If the project already has `--duration-*` / `--ease-*` primitives with the same names, keep theirs and add only the `--motion-*` block.
- **Recipes verbatim.** Paste CSS as written: do not collapse transitions into `all`, do not strip `will-change`, do not change selectors except to map hooks.
- **Hooks over classes.** Prefer the library's own attributes (`data-state`, `data-side`, `aria-*`) to new classes. A recipe's own attributes are for plain HTML.
- **Reduced motion stays.** Every recipe ships a guard, and `_tokens.css` ships one. Keep both.
- **Durations in JS parse their unit.** Minifiers turn `300ms` into `.3s`; use the `toMs` helper in `_adapters.md` wherever recipe JS reads a duration.
- **No new motion signatures.** If a component needs motion no recipe has, compose it from the rules and tokens; do not import a motion library for it.

## Common mistakes

- **Transition-only exits under Radix.** Radix unmounts on `animationend`; a `transition` on `[data-state="closed"]` never plays. Use the keyframe form or `forceMount`.
- **Grid-rows accordion under Radix.** Radix sets `hidden` on closed content. Use `--radix-accordion-content-height` keyframes instead.
- **Unmounted indicators.** Radix Checkbox and Radio indicators unmount when unchecked, so the uncheck never animates. Pass `forceMount`.
- **`transition-all` on controls.** It animates the focus ring, the border on focus and layout properties. List the properties.
- **Hover on touch.** Hover styles outside `@media (hover: hover)` stick after a tap. Tailwind v4 `hover:` classes are already gated; v3 ones and plain CSS are not.
- **Animating keyboard highlight.** `data-highlighted` in menus must be instant or arrow keys feel laggy.
- **Delaying a spinner with a transition-delay only.** The minimum display time needs JS (see Button loading); otherwise fast work flashes the spinner for one frame.
- **Enter animations on first render or on filter.** Rows, chips and cards that were already there do not animate in.
- **Bouncing exits.** Overshoot easing belongs to entrances only.
- **Tweening the theme switch.** Theme changes are instant or one page-wide cross-fade; never per-component color transitions.

## Reference files

{{REFERENCE_FILES}}

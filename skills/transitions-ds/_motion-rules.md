# Motion rules

The rules behind every recipe in this skill. Read this file before writing motion for a component that has no recipe, and before changing a recipe's values. Token names refer to [`_tokens.css`](./_tokens.css). Groups 2, 3 and 9 restate the `transitions-polish` rules (open / close asymmetry, hover in vs out, stagger and delay) and extend them for components, so this file stands on its own.

Doctrine: match on usage, never on the nearest number. A value is wrong when it does not fit what the motion does, not because it is 20ms off a token.

## 1. Appear and disappear

- Opacity plus one spatial cue: a small translate, a small scale, or a light blur. Combine at most two, never all three at full strength.
- Come from where the thing comes from: the trigger for anchored surfaces, the edge for sheets and toasts, the insertion point for list items, the center for dialogs.
- Settle exactly at rest: `translate: 0`, `scale: 1`, `filter: blur(0)`, `opacity: 1`. No resting offset.
- Pre-scale stays at 0.96 or above for surfaces (`--scale-large` dialog, `--scale-medium` dropdown, `--scale-small` tooltip). Below about 0.9 it reads as a zoom; only small icons and dots may start lower (icon swap 0.25, check pops).
- Travel stays small: `--motion-distance-enter` (4px) for rows and labels, 8 to 16px for toasts and pages. More than about 40px is only for full panels and sheets.
- Unmount after the exit finishes, never before. With Radix this means a keyframe exit or `forceMount` (see `_adapters.md`).

## 2. Enter vs exit asymmetry

- Exits are shorter and quieter: dropdown and dialog 250 in, 150 out; sheet 400 in, 250 out; toast 350 in, 250 out; radio dot 180 in, 80 out; spinner 150 in, 100 out.
- Exits drop or shrink distance and blur, so closing never flings content.
- Overshoot belongs to entrances only (radio dot, badge pop, selected day, star pop). Never bounce an exit.
- Never delay an exit or a hover-out. Dismissal is immediate.
- Symmetric, do not split: tabs pill, pagination indicator, page side-by-side, accordion, icon swap, text swap. They are one reversible motion, not an open / close pair.

## 3. Hover

- Gate every hover style with `@media (hover: hover)`. Touch devices get no hover state, so a tap never leaves a stuck highlight.
- Dense UI (menu items, table rows, list rows, sidebar items) changes background or color only. Lift, scale and shadow are for standalone cards and buttons.
- In is quick (`--motion-hover-in`), out is softer (`--motion-hover-out`). The out may use a springier curve where a group should settle (avatar return).
- Hover never moves layout: no width, padding or border-width change.
- Menu keyboard highlight (`data-highlighted`) is instant; pointer hover in a menu also follows it instantly, so keyboard and pointer feel the same.

## 4. Press

- Scale on `:active` (or `data-pressed`): `--motion-press-scale` (0.97) for text buttons, `--motion-press-scale-icon` (0.95) for icon buttons. Never below 0.95.
- Press is fast (`--motion-press`), release springs back slower (`--motion-release`) on `--motion-ease`.
- Enter and Space give the same feedback as the pointer: use `data-pressed` or a keydown class for keyboard press.
- No press feedback on disabled or loading buttons.
- Large surfaces (cards, rows) do not scale on press; they darken.

## 5. Focus

- `:focus-visible` only. Mouse clicks show no ring.
- The ring appears and disappears instantly (0ms). Never transition `outline`, ring width, offset or color.
- Inputs firm their border instantly on focus. The floating label may move (`--float-dur`), the border may not tween.
- Focus moving inside a composite (menu, listbox, grid) never animates the focus indicator between items.

## 6. Selection controls

- Checkbox, radio, switch, rating: fill first, then the mark (check draw, dot pop, thumb travel, star pop).
- Overshoot only on the way in; unchecking is faster and flat.
- Keyboard toggling animates exactly like a click.
- A group does not animate on first render: controls that start checked render checked.
- Indeterminate swaps the mark (Icon swap), it does not draw.

## 7. Loading and progress

- Delay any indicator by `--motion-feedback-delay` (300ms) so fast work shows none; once shown, keep it at least `--motion-feedback-min` (500ms).
- Lock the host's size while loading: a button keeps its width, a card keeps its height.
- Determinate progress eases each step forward on `--motion-ease`; it never animates backwards (a reset jumps to 0).
- Indeterminate loops (spinner, sweep, shimmer, matrix) are linear or in-out and stop as soon as the work ends; finish into a quiet swap (check, content reveal), never a celebration.
- Skeletons sit in the content's slot so the reveal is a cross-fade, not a layout jump.

## 8. Overlays and layering

- Anchored surfaces (dropdown, popover, select, combobox, hover card, context menu) scale from the trigger side: use the library's transform-origin variable.
- Centered dialogs scale from the center; their backdrop fades with the same timing.
- Sheets and drawers slide from their edge; a drag release hands off its velocity and finishes on `--motion-ease-drawer`.
- Toasts rise from their edge; stacks push older items back (smaller, higher, dimmer) instead of moving them away.
- Nested overlays: only the top one animates; the one beneath stays still.
- Tooltips wait before appearing (the library's delay, about 80 to 700ms), close instantly, and skip the delay when moving between triggers in a group.

## 9. Lists and collections

- New items open from their insertion point with `--motion-distance-enter` travel; existing items make room with a height or position tween.
- Removed items fade first (`--motion-list-exit`), then the gap folds (`--motion-list-collapse`).
- Reorders use FLIP: measure, change, invert, play. Skip FLIP past about 50 visible items.
- Stagger at `--motion-stagger` (40ms) per item, 80ms for a few large items; keep the total under about 300ms. For long lists cap the staggered count.
- No enter animation on first render, while filtering or searching, on pagination, or in virtualized lists.

## 10. Value and text changes

- Numbers default to Number subtle change with `tabular-nums`. Number pop-in is for changes the user caused; Spinning counter is never a default.
- Labels swap in place (Text states swap); values that update with a filter cross-fade without movement (Text swap soft).
- If the new text changes the width, tween or lock the width; never let siblings jump.
- Screen readers get the final value once (`aria-live="polite"` on the container), not every digit.

## 11. Layout and size

- Height: `grid-template-rows: 0fr` to `1fr`, or the library's content-height variable with keyframes. Never measure in a loop.
- Width: lock it, or tween between measured values.
- Content fades out before its container shrinks and fades in after it grows (sidebar labels, card resize).
- Animate `transform`, `opacity`, `filter`, `clip-path` and grid tracks. Avoid `top`, `left`, `margin` and `box-shadow` tweens; fade a shadow pseudo-element instead.

## 12. Interruption and reversal

- Reversible states (open / closed, hover, checked, expanded) use CSS transitions, not keyframes, so a mid-way toggle retargets from the current value.
- Rapid toggles never queue; the last state wins.
- One-shot feedback (shake, pop, draw) restarts cleanly: remove the class, force a reflow, add it again.
- Drag hands its velocity to the release animation; a cancelled drag returns on the same curve.
- Timers that revert a state (Copied, error hold) are cleared when the state changes again.

## 13. Reduced motion

- Keep opacity and color changes so state is still visible; drop translate, scale, blur, parallax, overshoot, particles and 3D.
- Keep functional loops (spinner, progress) but they may slow down or become a pulse; decorative loops (shimmer, matrix twinkle) stop.
- `_tokens.css` neutralises the spatial semantic tokens under `prefers-reduced-motion: reduce`; every recipe also keeps its own guard. Keep both.
- Durations can shorten but should not hit 0 for state changes that need to be noticed (checked, opened).

## 14. What never animates

- Focus rings, the text caret and typed characters.
- Keyboard highlight moving through menus, listboxes and grids.
- Scroll position the user drives; resizing the window.
- First paint of server-rendered or cached content.
- Theme switches (instant, or a single cross-fade of the whole page).
- Disabled toggling, validation that runs on each keystroke, table cell edits.
- `transition: all`: always list the exact properties.
- Anything that repeats more than a few times a minute without the user asking (polling counters, ticking clocks): use Number subtle change or no motion.

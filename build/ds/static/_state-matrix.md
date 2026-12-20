# Component state matrix

What moves in each state of each component, and with which token or recipe. "Instant" means the change applies with no transition. "None" means the component has no such state. Use it when building a component and when running `transitions ds audit`. Rules referenced by number are in [`_motion-rules.md`](./_motion-rules.md).

## Default per state

| State | What moves | Timing | Rule |
| --- | --- | --- | --- |
| hover | background, color (cards and buttons may lift) | `--motion-hover-in` in, `--motion-hover-out` out, pointer devices only | 3 |
| press | scale | `--motion-press` down, `--motion-release` up | 4 |
| focus-visible | ring, border | instant | 5 |
| disabled | nothing | instant, hover and press removed | 14 |
| loading | content swap in place, indicator after a delay | `--motion-feedback-delay`, held `--motion-feedback-min` | 7 |
| open / closed | surface opacity + one spatial cue | per surface: overlay, sheet, toast tokens | 1, 2, 8 |
| enter / exit | item opacity + small travel, then the gap | `--motion-list-*` | 9 |
| checked / selected | fill, then mark | recipe values, overshoot in only | 6 |
| invalid | one shake on submit, message swaps in | Error shake | 6, 12 |
| value change | digits or text cross-fade | Number subtle change, Text swap soft | 10 |

## Per component

| Component | hover | press | focus | open / enter | close / exit | other states | Recipe |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Button | bg, color | scale 0.97 | instant ring | None | None | loading: Button loading | `actions/button-press`, `actions/button-loading` |
| Icon button | bg | scale 0.95 | instant ring | None | None | toggled: Icon swap | `actions/button-press`, `actions/icon-swap` |
| Link | color, underline | None | instant ring | None | None | None | none (rule 3) |
| Input / Textarea | border color | None | instant border, label floats | None | None | invalid: shake; helper swap | `inputs/floating-label`, `inputs/error-shake` |
| Checkbox | bg | None | instant ring | None | None | checked: fill then draw | `inputs/checkbox` |
| Radio | bg | None | instant ring | None | None | checked: fill then dot pop | `inputs/radio` |
| Switch | track tint | None | instant ring | None | None | checked: thumb travel | `inputs/switch` |
| Slider | thumb tint | thumb scale | instant ring | None | None | value: thumb follows pointer exactly | rule 12 (Magnetic slider for stops) |
| Rating | preview fill | None | instant ring | None | None | committed: pop + burst | `inputs/rating` |
| Dropzone | None | None | instant ring | drag-over lift | drag-leave | uploading, done | `inputs/dropzone` |
| Date picker | day bg | None | instant ring | month slide | None | selected: pop | `inputs/date-picker` (Pro) |
| Select / Combobox | trigger bg | None | instant ring | Dropdown | Dropdown, shorter | item highlight instant | `overlays/dropdown` |
| DropdownMenu / ContextMenu | item bg instant | None | instant | Dropdown | Dropdown, shorter | submenu: Dropdown from its side | `overlays/dropdown` |
| Popover / HoverCard | None | None | instant | Dropdown | Dropdown, shorter | HoverCard waits like Tooltip | `overlays/dropdown`, `overlays/tooltip` |
| Tooltip | None | None | opens on focus too | delayed fade + scale | instant | travel between triggers | `overlays/tooltip` |
| Dialog / AlertDialog | None | None | focus moves in, instant | scale from center | shorter, quieter | None | `overlays/dialog` |
| Sheet / Drawer | None | None | focus moves in, instant | slide from edge | slide back, shorter | drag: follows pointer, release eases | `overlays/sheet` |
| Toast | pause timer | None | instant | rise from edge | out faster | stacked: push back | `overlays/toast`, `overlays/toast-stack` |
| Tabs / ToggleGroup | color | None | instant ring | None | None | selected: pill slides | `navigation/tabs` |
| Accordion / Collapsible | header bg | None | instant ring | height + chevron | same as open | None | `navigation/accordion` |
| Pagination | bg | None | instant ring | None | None | current: indicator slides | `navigation/pagination` |
| Wizard / multi-step | None | None | instant | page slides in by direction | page slides out | None | `navigation/page-side-by-side` |
| Carousel | arrows bg | None | instant ring | None | None | slide: drag + release, dot stretches | `navigation/carousel` |
| Sidebar | item bg | None | instant ring | labels after width | labels before width | None | `navigation/sidebar-collapse` (Pro) |
| Stepper | None | None | instant ring | None | None | complete: check pop + line fill | `navigation/stepper` (Pro) |
| Progress | None | None | None | None | None | value eases; indeterminate sweep | `feedback/progress` |
| Spinner / loader | None | None | None | fade in after delay | fade out | None | `feedback/spinner`, `feedback/matrix-loader` |
| Skeleton | None | None | None | pulse | cross-fade to content | None | `feedback/skeleton` |
| Badge (on trigger) | None | None | None | slide + dot pop | quick fade | count: Number subtle change | `feedback/badge` |
| Loading text / AI output | None | None | None | shimmer loop | swap to final text | streaming: words resolve | `feedback/shimmer-text`, `feedback/streaming-text` |
| Chip / Tag | remove button bg | None | instant ring | blur in | fade, then gap closes | None | `data/chips` |
| Table / List row | bg instant | None | instant | open from top (live adds only) | fade, then fold | sort: FLIP | `data/rows`, `data/table-sort` |
| Stat / number | None | None | None | None | None | value: subtle change (or pop-in when user caused) | `data/number-subtle-change`, `data/number-pop-in` |
| Card | lift (standalone only) | None | instant ring | None | None | resize: tween | `data/card-resize` |
| Avatar | None | None | None | image fades in on load | None | None | rule 1 |
| Separator, Label, ScrollArea, Resizable | None | None | None | None | None | never animates | rule 14 |

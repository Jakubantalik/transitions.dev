// Recipe map for the transitions-ds skill.
//
// Every free recipe is generated from a transitions-dev reference file
// (`src`), so a fix in the library reaches both skills. This file only
// adds what the design-system skill knows on top: the category, the
// components a recipe serves, how its hooks map onto Radix / shadcn
// state attributes, and which of its variables read a semantic
// --motion-* token. Pro recipes have no free source; they ship as stubs
// that point to the transitions-pro skill.
//
// wire: { recipeVar: semanticToken }. The build checks that the token
// resolves to the recipe's own default, so wiring never changes a value.

export const CATEGORIES = [
  ["actions", "Actions"],
  ["inputs", "Inputs and forms"],
  ["overlays", "Overlays"],
  ["navigation", "Navigation and disclosure"],
  ["feedback", "Feedback and status"],
  ["data", "Data display"],
];

const E = "--motion-ease";

export const RECIPES = [
  /* ── Actions ─────────────────────────────────────────────── */
  {
    slug: "button-press", cat: "actions", src: "39-button-press-and-hover.md", origin: "lab",
    components: "Button, IconButton, any pressable",
    summary: "Hover in fast, out softer; press scales down, release springs back.",
    hooks: [
      "Hover: `:hover` inside `@media (hover: hover)`, never on touch.",
      "Press: `:active`, or `data-pressed` (React Aria) when the press is driven from JS or the keyboard.",
      "Disabled: `:disabled, [data-disabled]` drops hover and press entirely; no transform, no transition.",
    ],
    adapter: "shadcn `<Button>` renders a plain `<button>` (or `Slot` with `asChild`): add the `t-press` class in the `buttonVariants` base string so every variant gets it. Icon-size variants use the icon press scale.",
    wire: { "--press-hover-in": "--motion-hover-in", "--press-hover-out": "--motion-hover-out", "--press-dur": "--motion-press", "--press-release": "--motion-release", "--press-scale": "--motion-press-scale", "--press-icon-scale": "--motion-press-scale-icon", "--press-ease": E },
  },
  {
    slug: "button-loading", cat: "actions", src: "40-button-loading.md", origin: "lab",
    components: "Button (async submit, save, pay)",
    summary: "Label to spinner to check with the width locked; spinner delayed and held.",
    hooks: [
      "`data-state=\"idle|loading|done\"` on the button, plus `aria-busy=\"true\"` while loading.",
      "A failed task goes back to `idle`, never to `done`.",
    ],
    adapter: "shadcn has no loading state: keep `data-state` on the `<Button>` and render the spinner and check spans inside it. With React, drive it from the mutation status (`isPending` maps to `loading` after the delay, `isSuccess` to `done`). The Pro `spinner-check-morph` is the richer variant.",
    wire: { "--loading-btn-blur": "--motion-blur-swap", "--loading-btn-delay": "--motion-feedback-delay", "--loading-btn-min": "--motion-feedback-min", "--loading-btn-ease": "--motion-ease-swap" },
  },
  {
    slug: "copy-to-clipboard", cat: "actions", src: "53-copy-to-clipboard.md", origin: "lab",
    components: "Copy button, code block action, share link",
    summary: "Icon swaps to a check, tooltip resizes to say Copied, then reverts.",
    hooks: [
      "`data-state=\"idle|copied\"` on the wrapper, tooltip `data-state=\"open|closed\"`.",
      "Announce the result: put `Copied` in an `aria-live=\"polite\"` region (the tooltip text works).",
    ],
    adapter: "With a Radix `Tooltip` the tooltip `data-state` is Radix's own (`delayed-open`, `instant-open`, `closed`); keep `copied` on the trigger and swap the content text. Keep the tooltip open while copied by controlling `open`.",
    wire: { "--copy-ease": E },
  },
  {
    slug: "icon-swap", cat: "actions", src: "09-icon-swap.md", origin: "lib",
    components: "Icon button, theme toggle, show / hide password, play / pause",
    summary: "Two icons in one slot cross-fade with blur and scale.",
    hooks: [
      "`data-state=\"a|b\"` picks the visible icon.",
    ],
    adapter: "Radix `Toggle` exposes `data-state=\"on|off\"`: style `[data-state=on]` as the `b` icon. For a theme toggle, read the theme from the root attribute, not component state, so the first paint is right.",
    wire: { "--icon-swap-dur": "--motion-swap-icon", "--icon-swap-blur": "--motion-blur-swap", "--icon-swap-ease": "--motion-ease-swap" },
  },
  {
    slug: "text-states-swap", cat: "actions", src: "04-text-states-swap.md", origin: "lib",
    components: "Button label, status text, inline confirmation",
    summary: "Old text exits up with blur, new text rises in.",
    hooks: [
      "Class-driven swap; trigger it when the label string changes.",
      "Lock or tween the host width if the new label is longer (see Card resize).",
    ],
    adapter: "In React key the text span by its string so the old one can play its exit before unmount, or keep both spans mounted and swap classes.",
    wire: { "--text-swap-dur": "--motion-swap", "--text-swap-translate-y": "--motion-distance-enter", "--text-swap-blur": "--motion-blur-swap", "--text-swap-ease": "--motion-ease-swap" },
  },

  /* ── Inputs and forms ────────────────────────────────────── */
  {
    slug: "focus-ring", cat: "inputs", src: "41-focus-ring.md", origin: "lab",
    components: "Every focusable control",
    summary: "Keyboard-only ring that appears instantly and never tweens.",
    hooks: [
      "`:focus-visible` only. React Aria exposes `data-focus-visible` for the same thing.",
      "No transition on outline, ring width, offset or color.",
    ],
    adapter: "shadcn ships `focus-visible:ring-[3px]` utilities: make sure no `transition-all` on the same element animates the ring. Replace `transition-all` with the exact properties the component animates.",
    wire: {},
  },
  {
    slug: "floating-label", cat: "inputs", src: "42-floating-label.md", origin: "lab",
    components: "Input, Textarea, Select trigger with a label inside",
    summary: "Label lifts and scales, border firms instantly, helper text swaps.",
    hooks: [
      "Float on `:focus-within` or a non-empty value (`:not(:placeholder-shown)`).",
      "`data-valid` swaps the helper for the OK hint; Radix Form sets `data-valid` / `data-invalid` on the field.",
    ],
    adapter: "shadcn `<Input>` has no floating label: wrap it in the field markup and keep `placeholder=\" \"` so `:placeholder-shown` works. Autofill: also float on `:autofill`.",
    wire: { "--float-help-dur": "--motion-swap", "--float-help-distance": "--motion-distance-enter", "--float-help-blur": "--motion-blur-swap", "--float-ease": E },
  },
  {
    slug: "error-shake", cat: "inputs", src: "12-error-state-shake.md", origin: "lib",
    components: "Input, form field, PIN input",
    summary: "Segmented shake with error border and message, replayable.",
    hooks: [
      "`.is-error` holds the error look; `.is-shaking` replays the shake (remove, reflow, add).",
      "Map `.is-error` to `[aria-invalid=\"true\"]` or Radix Form `[data-invalid]`.",
    ],
    adapter: "Shake on submit, not on each keystroke. With react-hook-form, replay the shake from `onInvalid`; keep `aria-invalid` bound to the field error so the static error look needs no JS.",
    wire: {},
  },
  {
    slug: "checkbox", cat: "inputs", src: "25-checkbox-check.md", origin: "lib",
    components: "Checkbox, to-do item, multi-select row",
    summary: "Box fills, then the check stroke draws.",
    hooks: [
      "`aria-checked` drives the state.",
      "Radix `Checkbox.Root` sets `data-state=\"checked|unchecked|indeterminate\"`: use it in place of `aria-checked`.",
    ],
    adapter: "Radix `Checkbox.Indicator` unmounts when unchecked, which kills the uncheck transition: pass `forceMount` and hide the mark with the recipe's CSS instead.",
    wire: {},
  },
  {
    slug: "radio", cat: "inputs", src: "43-radio.md", origin: "lab",
    components: "RadioGroup",
    summary: "Fill, then the dot pops in; out is quick with no bounce.",
    hooks: [
      "`data-state=\"checked|unchecked\"`: the same values Radix `RadioGroup.Item` sets.",
    ],
    adapter: "Radix `RadioGroup.Indicator` unmounts when unchecked: pass `forceMount` so the dot can animate out. Arrow keys move selection; they get the same animation as clicks.",
    wire: { "--radio-ease": "--motion-ease-pop", "--radio-fill-ease": E },
  },
  {
    slug: "switch", cat: "inputs", src: "27-toggle.md", origin: "lib",
    components: "Switch, settings toggle",
    summary: "Thumb travels with overshoot, track color cross-fades.",
    hooks: [
      "`data-on=\"true|false\"` on the toggle.",
      "Radix `Switch.Root` and `Switch.Thumb` set `data-state=\"checked|unchecked\"`: map `data-on=\"true\"` to `[data-state=checked]`.",
    ],
    adapter: "shadcn `<Switch>` animates the thumb with `transition-transform` and `translate-x`: replace those utilities with the recipe CSS on `[data-slot=switch-thumb]`.",
    wire: {},
  },
  {
    slug: "rating", cat: "inputs", src: "52-rating-stars.md", origin: "lab",
    components: "Rating, review stars, satisfaction score",
    summary: "Stars fill in order on the way up, all at once on the way down, pop on commit.",
    hooks: [
      "`data-state=\"on|off\"` per star, `data-preview` while hovering.",
      "Use a radio group underneath (one radio per star) so keyboard and screen readers work.",
    ],
    adapter: "No Radix primitive: build it on `RadioGroup` and drive the stars from its value. Particles are decoration: they go away under reduced motion.",
    wire: { "--rating-ease": "--motion-ease-pop" },
  },
  {
    slug: "dropzone", cat: "inputs", src: "51-file-dropzone.md", origin: "lab",
    components: "File upload, dropzone, attachment field",
    summary: "Drag-over lift, upload bar, quiet check; file rows enter and fold.",
    hooks: [
      "Drag-over state on the zone, file rows with `data-state=\"open|closed\"` like List rows.",
    ],
    adapter: "With react-dropzone map `isDragActive` to the recipe's drag-over attribute. Real progress comes from `XMLHttpRequest.upload.onprogress`; the bar eases between reported values.",
    wire: { "--dropzone-row-in": "--motion-list-enter", "--dropzone-row-out": "--motion-list-exit", "--dropzone-row-distance": "--motion-distance-enter", "--dropzone-ease": E },
  },
  {
    slug: "date-picker", cat: "inputs", pro: "date-picker", origin: "lab",
    title: "Date picker",
    components: "Calendar, DatePicker, DateRangePicker",
    summary: "Months slide by direction with a cross-blur; the selected day pops.",
    states: "Month change (direction aware: next slides left, previous slides right), day select (pop with overshoot), range fill.",
    hooks: [
      "The month grid carries the direction (`data-dir=\"next|prev\"`); the outgoing grid leaves the opposite way.",
      "Selected day: `aria-selected=\"true\"` (react-day-picker sets it) or `data-selected`.",
    ],
    adapter: "shadcn `<Calendar>` wraps react-day-picker: key the month grid by month so old and new can overlap during the slide, and read the direction from `onMonthChange`.",
  },

  /* ── Overlays ────────────────────────────────────────────── */
  {
    slug: "dropdown", cat: "overlays", src: "05-menu-dropdown.md", origin: "lib",
    components: "DropdownMenu, Popover, Select, Combobox, ContextMenu, Menubar, HoverCard surface",
    summary: "Grows from its trigger (origin aware); open 250ms, close 150ms.",
    hooks: [
      "`.is-open` / `.is-closing` plus `data-origin` (`top-left`, `top-center`, ...).",
      "Radix content sets `data-state=\"open|closed\"`, `data-side` and `data-align`: map them to the open / closing classes and to `data-origin`.",
      "Origin: `transform-origin: var(--radix-dropdown-menu-content-transform-origin)` (popover, select, hover-card, context-menu have the same variable with their own prefix).",
    ],
    adapter: "Radix unmounts closed content only after an `animationend`, not a `transitionend`: use the keyframe form in `_adapters.md` for the exit, or pass `forceMount` and keep the recipe's transitions. Menu item highlight (`data-highlighted`) is instant.",
    wire: { "--dropdown-open-dur": "--motion-overlay-enter", "--dropdown-close-dur": "--motion-overlay-exit", "--dropdown-ease": E },
  },
  {
    slug: "dialog", cat: "overlays", src: "06-modal.md", origin: "lib",
    components: "Dialog, AlertDialog, Command palette",
    summary: "Scales up from center; close is shorter and quieter.",
    hooks: [
      "Radix `Dialog.Content` and `Dialog.Overlay` set `data-state=\"open|closed\"`.",
      "Overlay fades with the same durations as the panel.",
    ],
    adapter: "Same exit rule as Dropdown: keyframes for `[data-state=closed]`, or `forceMount`. Native `<dialog>`: use `@starting-style` and `transition-behavior: allow-discrete` on `display` and `overlay` (see `_adapters.md`).",
    wire: { "--modal-open-dur": "--motion-overlay-enter", "--modal-close-dur": "--motion-overlay-exit", "--modal-ease": E },
  },
  {
    slug: "sheet", cat: "overlays", src: "44-drawer-sheet.md", origin: "lab",
    components: "Sheet, Drawer, side panel, mobile bottom sheet",
    summary: "Slides from its edge; drag past the threshold to dismiss.",
    hooks: [
      "`data-state=\"open|closed\"` and `data-side=\"bottom|right\"`: the same names shadcn `<Sheet side>` and Radix Dialog use.",
    ],
    adapter: "shadcn `<Sheet>` is a Radix Dialog: same exit rule as Dialog. For drag to dismiss on mobile, shadcn `<Drawer>` uses vaul, which already tracks velocity; give it the recipe's ease and durations instead of re-implementing the drag.",
    wire: { "--sheet-open-dur": "--motion-sheet-enter", "--sheet-close-dur": "--motion-sheet-exit", "--sheet-open-ease": E, "--sheet-close-ease": "--motion-ease-exit" },
  },
  {
    slug: "tooltip", cat: "overlays", src: "17-tooltip.md", origin: "lib",
    components: "Tooltip, HoverCard timing, icon toolbar hints",
    summary: "Delayed fade and scale in, instant out, travels between triggers.",
    hooks: [
      "`data-show` on the shared tooltip, `data-tooltip` on triggers.",
      "Radix `Tooltip.Content` sets `data-state=\"delayed-open|instant-open|closed\"`: `instant-open` is the travel case (pointer moved between triggers), skip the delay and scale there.",
    ],
    adapter: "Radix's `delayDuration` replaces the recipe's appear delay; keep the CSS delay at 0 when Radix already waits. Tooltips never open on touch.",
    wire: {},
  },
  {
    slug: "toast", cat: "overlays", src: "22-toast.md", origin: "lib",
    components: "Toast, snackbar",
    summary: "Rises from the bottom with fade, scale and blur; out faster than in.",
    hooks: [
      "`data-open=\"true|false\"`.",
      "Radix `Toast.Root` sets `data-state=\"open|closed\"` and `data-swipe=\"start|move|cancel|end\"`; Sonner sets `data-mounted` and `data-removed`.",
    ],
    adapter: "Sonner (shadcn's toaster) animates with its own CSS: override its `[data-sonner-toast]` transitions with the recipe values, or use Toast stack for the full stacking motion.",
    wire: { "--toast-open": "--motion-toast-enter", "--toast-close": "--motion-toast-exit", "--toast-ease": E },
  },
  {
    slug: "toast-stack", cat: "overlays", src: "32-banner-stacking.md", origin: "lib",
    components: "Toaster (Sonner style), stacked notifications",
    summary: "New toasts rise in, older ones push back smaller, higher, dimmer.",
    hooks: [
      "`data-depth` per banner (0 is the front).",
      "Sonner exposes `data-index` and `data-expanded`; map `data-index` to `data-depth`.",
    ],
    adapter: "Cap visible depth at three; the rest stay mounted but hidden so the stack does not reflow when one leaves.",
    wire: { "--stack-open": "--motion-toast-enter", "--stack-close": "--motion-toast-exit", "--stack-ease": E },
  },

  /* ── Navigation and disclosure ───────────────────────────── */
  {
    slug: "tabs", cat: "navigation", src: "16-tabs-sliding.md", origin: "lib",
    components: "Tabs, ToggleGroup, SegmentedControl, NavigationMenu indicator",
    summary: "Active pill slides to the selected tab; symmetric both ways.",
    hooks: [
      "`aria-selected=\"true\"` on the active tab.",
      "Radix `Tabs.Trigger` sets `data-state=\"active|inactive\"`; `ToggleGroup.Item` sets `data-state=\"on|off\"`.",
    ],
    adapter: "Measure the active trigger (`offsetLeft`, `offsetWidth`) into the pill on change and on resize; write the first position with no transition. Tab panels swap without motion (or with Text swap soft), never slide.",
    wire: { "--tabs-dur": "--motion-slide", "--tabs-ease": E },
  },
  {
    slug: "accordion", cat: "navigation", src: "21-accordion.md", origin: "lib",
    components: "Accordion, Collapsible, disclosure, inline Alert reveal",
    summary: "Height via grid rows, chevron flips; same duration both ways.",
    hooks: [
      "`data-open=\"true|false\"` on the item, `aria-expanded` on the header.",
      "Radix `Accordion.Item` / `Collapsible.Root` set `data-state=\"open|closed\"`.",
    ],
    adapter: "Radix sets `hidden` on closed content, which a grid-rows transition cannot animate through. With Radix use the keyframe form on `--radix-accordion-content-height` (or `--radix-collapsible-content-height`) from `_adapters.md`; use the grid-rows recipe for your own markup.",
    wire: { "--acc-expand": "--motion-collapse", "--acc-collapse": "--motion-collapse", "--acc-chevron": "--motion-collapse", "--acc-ease": E },
  },
  {
    slug: "pagination", cat: "navigation", src: "50-pagination.md", origin: "lab",
    components: "Pagination",
    summary: "Current-page indicator slides between pages; the label updates.",
    hooks: [
      "`aria-current=\"page\"` on the current page link.",
    ],
    adapter: "shadcn `<Pagination>` marks the active link with `isActive` (`aria-current=\"page\"`): render one indicator element in the list and move it to the current link, like Tabs.",
    wire: { "--pager-dur": "--motion-slide", "--pager-ease": E },
  },
  {
    slug: "page-side-by-side", cat: "navigation", src: "08-page-side-by-side.md", origin: "lib",
    components: "Wizard steps, list to detail, multi-step form, settings sub-pages",
    summary: "Pages slide by direction with cross-blur; same duration both ways.",
    hooks: [
      "`data-page` on the container, `data-page-id` per page.",
    ],
    adapter: "Direction comes from navigation order (forward slides left, back slides right). For route changes, the View Transitions API can run the same motion: put the recipe values in `::view-transition-old/new` rules.",
    wire: { "--page-slide-dur": "--motion-slide", "--page-fade-dur": "--motion-slide", "--page-slide-ease": E, "--page-fade-ease": E },
  },
  {
    slug: "carousel", cat: "navigation", src: "49-carousel.md", origin: "lab",
    components: "Carousel, image gallery, onboarding slides",
    summary: "Drag with momentum; the active dot stretches.",
    hooks: [
      "`data-active` on the current slide and dot.",
    ],
    adapter: "shadcn `<Carousel>` wraps Embla, which owns drag and snap: keep Embla for that and take the dot motion and the release ease from the recipe.",
    wire: { "--carousel-dot-dur": "--motion-slide", "--carousel-ease": E },
  },
  {
    slug: "sidebar-collapse", cat: "navigation", pro: "sidebar-collapse", origin: "lab",
    title: "Sidebar collapse",
    components: "Sidebar, app navigation rail",
    summary: "Labels fade out first, width animates, labels return after the width.",
    states: "Expanded, collapsed to icons; label fade order flips between collapse and expand.",
    hooks: [
      "`data-state=\"expanded|collapsed\"` on the sidebar: the same values shadcn `<Sidebar>` sets, with `data-collapsible=\"icon\"`.",
    ],
    adapter: "shadcn `<Sidebar>` animates width with its own utilities: replace them with the recipe so labels and width are sequenced instead of moving together.",
  },
  {
    slug: "stepper", cat: "navigation", pro: "stepper-progress", origin: "lab",
    title: "Stepper progress",
    components: "Stepper, checkout steps, onboarding progress",
    summary: "The finished step's check pops and draws, then the connecting line fills to the next.",
    states: "Upcoming, current, complete; forward and back (back reverts quietly, no pop).",
    hooks: [
      "`data-state=\"upcoming|current|complete\"` per step, `data-dir=\"next|prev\"` on the row.",
    ],
    adapter: "No Radix or shadcn primitive. Mark the current step with `aria-current=\"step\"`.",
  },

  /* ── Feedback and status ─────────────────────────────────── */
  {
    slug: "progress", cat: "feedback", src: "45-progress-bar.md", origin: "lab",
    components: "Progress, upload bar, step progress",
    summary: "Determinate steps ease forward; an indeterminate sweep loops.",
    hooks: [
      "`aria-valuenow` for determinate, no value for indeterminate.",
      "Radix `Progress.Root` sets `data-state=\"loading|complete|indeterminate\"`.",
    ],
    adapter: "shadcn `<Progress>` moves the indicator with `translateX`: keep that and give it the recipe's duration and ease. Never animate backwards on reset; jump to 0 with no transition.",
    wire: { "--progress-ease": E },
  },
  {
    slug: "spinner", cat: "feedback", src: "46-spinner.md", origin: "lab",
    components: "Spinner, inline loading indicator",
    summary: "Plain ring; quick fade in, quicker fade out.",
    hooks: [
      "`data-state=\"visible|hidden\"`. Show only after the feedback delay; keep at least the minimum time.",
    ],
    adapter: "Pair with `aria-busy` on the region that is loading, and a visually hidden `Loading` label on the spinner.",
    wire: { "--spinner-in-dur": "--motion-indicator-in", "--spinner-out-dur": "--motion-indicator-out" },
  },
  {
    slug: "skeleton", cat: "feedback", src: "14-skeleton-reveal.md", origin: "lib",
    components: "Skeleton, loading card, list placeholder",
    summary: "Pulse, then cross-fade and cross-blur to the real content.",
    hooks: [
      "`data-state=\"loading\"` while waiting; remove it to reveal.",
    ],
    adapter: "shadcn `<Skeleton>` uses `animate-pulse`: keep it for the pulse, but render skeleton and content in one slot so the reveal is a cross-fade, not a layout jump. Data already cached on first render skips the skeleton.",
    wire: { "--reveal-blur": "--motion-blur-swap" },
  },
  {
    slug: "badge", cat: "feedback", src: "03-notification-badge.md", origin: "lib",
    components: "Badge on a trigger (count, dot), unread indicator",
    summary: "Badge slides in diagonally and the dot pops; the trigger never moves.",
    hooks: [
      "`data-open=\"true|false\"` on the badge.",
    ],
    adapter: "A count change on a visible badge uses Number subtle change, not the appear motion again.",
    wire: { "--badge-slide-ease": E, "--badge-pop-ease": "--motion-ease-pop" },
  },
  {
    slug: "shimmer-text", cat: "feedback", src: "15-shimmer-text.md", origin: "lib",
    components: "Loading label, Generating status, pending text",
    summary: "A highlight band sweeps across muted text on a linear loop.",
    hooks: [
      "Duplicate the string into `data-text` on `.t-shimmer`.",
    ],
    adapter: "Stop the loop when the wait ends (swap to the final text with Text states swap). Under reduced motion the text stays static at full contrast.",
    wire: {},
  },
  {
    slug: "matrix-loader", cat: "feedback", src: "31-matrix-loader.md", origin: "lib",
    components: "Inline loader, button-size loader, status dot",
    summary: "A 4x4 dot matrix pulses in scan, twinkle, orbit or pulse patterns.",
    hooks: [
      "`data-variant=\"scan|twinkle|orbit|pulse\"`.",
    ],
    adapter: "Same show delay and minimum time as Spinner. Give the matrix `role=\"status\"` and a hidden label.",
    wire: { "--matrix-ease": "--motion-ease-swap" },
  },
  {
    slug: "streaming-text", cat: "feedback", src: "30-streaming-text.md", origin: "lib",
    components: "Chat message, AI completion, live transcript",
    summary: "Streamed words resolve one by one through a soft cross-blur.",
    hooks: [
      "Each arriving word is wrapped in a span; earlier words rest visible.",
    ],
    adapter: "Wrap only the newly arrived chunk per render, never re-wrap the whole message. Put the message container in `role=\"log\"` with `aria-live=\"polite\"`; under reduced motion words appear without blur.",
    wire: { "--stream-ease": E },
  },

  /* ── Data display ────────────────────────────────────────── */
  {
    slug: "chips", cat: "data", src: "47-chip-add-and-remove.md", origin: "lab",
    components: "Badge / Tag list, tag input, filter chips",
    summary: "Chips blur in and out; the gap closes after the fade.",
    hooks: [
      "`data-state=\"open|closed\"` on the chip wrapper; remove the node after the collapse.",
    ],
    adapter: "In React keep removed chips mounted until the collapse ends (an exit list or `onTransitionEnd`), then drop them from state. Removing with Backspace gets the same motion.",
    wire: { "--chips-blur": "--blur-medium", "--chips-ease": E },
  },
  {
    slug: "rows", cat: "data", src: "48-list-row-enter-and-exit.md", origin: "lab",
    components: "Table rows, list items, inbox, activity feed",
    summary: "New rows open from the top; removed rows fade, then fold.",
    hooks: [
      "`data-state=\"open|closed\"` per row, `data-new` for the arrival flash.",
    ],
    adapter: "Do not animate rows on first render, when filtering or sorting a whole list, or in virtualized lists (TanStack Virtual recycles rows). Animate only rows the user or a live update added or removed.",
    wire: { "--rows-enter": "--motion-list-enter", "--rows-exit": "--motion-list-exit", "--rows-collapse": "--motion-list-collapse", "--rows-distance": "--motion-distance-enter", "--rows-ease": E },
  },
  {
    slug: "table-sort", cat: "data", src: "54-table-sort-reorder.md", origin: "lab",
    components: "Data table sort, ranked lists",
    summary: "Rows glide to their new place (FLIP); the sort arrow flips.",
    hooks: [
      "`data-active` and `data-dir=\"asc|desc\"` on the sorted header; set `aria-sort` on the `<th>` too.",
    ],
    adapter: "With TanStack Table, record row positions before `setSorting`, then run the FLIP after the next render. Skip the glide past about 50 visible rows; just re-render.",
    wire: { "--tsort-ease": E },
  },
  {
    slug: "number-subtle-change", cat: "data", src: "36-number-subtle-change.md", origin: "lib",
    components: "Stat, KPI, table cell, live counter",
    summary: "Changed digits cross-fade in place, up when rising, down when falling.",
    hooks: [
      "Digit slots per character; only changed slots animate.",
    ],
    adapter: "The default for numbers in a design system. Use `font-variant-numeric: tabular-nums` and keep the full value in an `aria-label` or visually hidden span.",
    wire: { "--subtle-ease": E },
  },
  {
    slug: "number-pop-in", cat: "data", src: "02-number-pop-in.md", origin: "lib",
    components: "Counter, price, balance, cart total",
    summary: "Changed digits swap on a 3D drum with a small bounce.",
    hooks: [
      "Digit groups and slots; `data-same` marks unchanged digits, `data-stagger` the order.",
    ],
    adapter: "Use it when the user caused the change (added to cart, changed quantity). Live or frequent updates use Number subtle change instead.",
    wire: {},
  },
  {
    slug: "text-swap-soft", cat: "data", src: "34-text-swap-soft.md", origin: "lib",
    components: "Price, total, chart legend value, Select value",
    summary: "Cross-fade in place with no movement.",
    hooks: [
      "Class-driven cross-fade on the value element.",
    ],
    adapter: "For values that update with a filter or period switch where movement would be noise.",
    wire: {},
  },
  {
    slug: "card-resize", cat: "data", src: "01-card-resize.md", origin: "lib",
    components: "Card, container that changes size, button width lock",
    summary: "Width or height tweens when the layout state changes.",
    hooks: [
      "Class toggle on the container; the recipe tweens the measured size.",
    ],
    adapter: "Fade inner content out before the container shrinks and in after it grows. For height-only disclosure prefer the Accordion grid-rows technique.",
    wire: { "--resize-ease": E },
  },
];

// Reference only: one line each in _related.md. Not copied.
export const RELATED = [
  ["07-panel-reveal.md", "Panel reveal", "Slide a panel into a region of a card or page. The Sheet covers edge panels."],
  ["10-success-check.md", "Success check", "Standalone success moment; Button loading, Stepper and Dropzone already include a check."],
  ["11-avatar-group-hover.md", "Avatar group hover", "Falloff lift across an avatar stack; decorative."],
  ["24-learn-more-hover.md", "Learn more hover", "Chevron slides and spreads into an arrow on a link."],
  ["33-text-morph.md", "Text morph", "Morph a label whose old and new text share letters (Copy code to Copied)."],
  ["37-to-do-reorder.md", "To-do reorder", "Drag to reorder with rows opening a slot; needs a drag library choice."],
  ["38-magnetic-slider.md", "Magnetic slider", "Slider with named stops that snaps with an overshoot."],
];
export const RELATED_PRO = [
  ["spinner-check-morph", "Spinner check morph", "The spinner ring morphs into the check; a richer Button loading."],
  ["icon-morph", "Icon morph", "Morph one icon's strokes into another instead of cross-fading."],
];

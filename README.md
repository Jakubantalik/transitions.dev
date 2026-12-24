# Transitions.dev

Transitions.dev is an interactive collection of reusable CSS transitions. Each card on the index page demonstrates a different interaction pattern and ships a copy-ready, portable CSS snippet for each.

[Live library](https://transitions.dev/library.html) · [Reference for coding agents](https://transitions.dev/llms.txt) · [Agent skill](https://transitions.dev/skill.html) · [Motion Agent](https://transitions.dev/agent.html) · [Report an issue](https://github.com/Jakubantalik/transitions.dev/issues)

## Transitions

| # | Name | What it shows |
|---|------|---------------|
| 1 | **[Card resize](https://transitions.dev/transitions/card-resize/)** | Smooth card resize transition. |
| 2 | **[Number pop-in](https://transitions.dev/transitions/number-pop-in/)** | Digit flip with blur and stagger. |
| 3 | **[Notification badge](https://transitions.dev/transitions/notification-badge/)** | Diagonal slide with spring pop-in. |
| 4 | **[Text states swap](https://transitions.dev/transitions/text-states-swap/)** | Text swap transition with blur. |
| 5 | **[Menu dropdown](https://transitions.dev/transitions/menu-dropdown/)** | Origin-aware open / close transition. |
| 6 | **[Modal open / close](https://transitions.dev/transitions/modal-open-close/)** | Modal transition with scale. |
| 7 | **[Panel reveal](https://transitions.dev/transitions/panel-reveal/)** | Panel open / close transition. |
| 8 | **[Page side-by-side](https://transitions.dev/transitions/page-side-by-side/)** | Forward / back page transition. |
| 9 | **[Icon swap](https://transitions.dev/transitions/icon-swap/)** | Scale and blur icon swap. |
| 10 | **[Success check](https://transitions.dev/transitions/success-check/)** | Confirmation icon with fade, rotate, blur, Y-bob, and SVG path draw. |
| 11 | **[Avatar group hover](https://transitions.dev/transitions/avatar-group-hover/)** | Hovered avatar springs up while neighbours follow with a falloff. |
| 12 | **[Error state shake](https://transitions.dev/transitions/error-state-shake/)** | Input shake on validation error with auto-revert to neutral. |

These are the first 12. The library has 66 transitions (51 free, 15 Pro): [see them all](https://transitions.dev/transitions/).

Each card has a copy button that emits a self-contained CSS snippet: semantic CSS custom properties on `:root`, the transition rules namespaced under `t-*` classes, and a `@media (prefers-reduced-motion: reduce)` guard — so you can paste the snippet into any project and apply it to any component without pulling in demo-specific markup or sizing.

## Install with the CLI (npm)

Pull any transition into your project from the terminal — no manual copy:

```bash
npx transitions-dev add card-resize      # free, no account needed
npx transitions-dev add --free           # every free transition at once
npx transitions-dev list                 # see everything available
```

Pro transitions unlock after a passwordless browser sign-in (device flow — no API key in your terminal):

```bash
npx transitions-dev login                # opens the browser to confirm a code
npx transitions-dev add confetti-burst    # pulls the Pro CSS + React
```

CLI source: [`cli/`](./cli) (published as the public `transitions-dev` package; `transitions-pro` is the old name and forwards to it — it holds no premium source; Pro recipes are fetched from the authenticated API).

## Use as an agent skill

The same transitions are packaged as an installable agent skill so AI coding tools (Cursor, Claude Code, Codex, …) can apply them directly inside your project.

```bash
npx skills add Jakubantalik/transitions.dev
```

Skill source lives in [`skills/transitions-dev/`](./skills/transitions-dev) — `SKILL.md`, 54 per-transition reference files (`01-card-resize.md` … `54-table-sort-reorder.md`), and `_root.css` (the universal install block on its own).

The same command also installs [`skills/transitions-ui-generation/`](./skills/transitions-ui-generation): it makes any UI appear as if an agent is generating it. A dotted wireframe is drawn from the element's own structure, then the real UI is revealed. It has two modes, `skeleton` and `skeleton-texts` (with an agent log, the motion CSS being written and a step line), and one dependency-free runtime for any framework. Preview it with [`demo.html`](./skills/transitions-ui-generation/demo.html).

Besides components (`ui`, the default), it has variants for big type and photos: `text` (every glyph of a headline traced along its real outline in dots, then fading in), `small-text` (a dotted line through each line), `image` (a sketch of the photo's tones, a halftone of its own pixels, colour dots, then the photo) and `auto` (all of them in one block). Preview them with [`demo-text.html`](./skills/transitions-ui-generation/demo-text.html) and [`demo-editorial.html`](./skills/transitions-ui-generation/demo-editorial.html). And `transform` morphs one version of a UI into a new one (every part moves and resizes into its new place under the generation effect, new parts traced in, gone parts dissolving): [`demo-transform.html`](./skills/transitions-ui-generation/demo-transform.html). For UI already on screen, `scan` sweeps a band of dots built from its own layout over it and `analyze` tracks its parts with labelled boxes, and `generation` is the component variant in finer dots with the real UI fading straight in; all three are in [`demo.html`](./skills/transitions-ui-generation/demo.html).

The skill is generated from `index.html` so the snippets always match what the showcase site demonstrates. Re-run after editing the source site:

```bash
npm run build
```

`build/extract.mjs` parses `PROTO_TEMPLATES` and the `:root { --pX-* }` block out of `index.html`, then re-renders every file under `skills/transitions-dev/` from the templates in `build/templates/`.

## Refine tool

**Refine** is a live, agent-driven companion to the skill. One command drops a timeline + Refine panel onto your running app — no `npm install`, no source edits of your own — and every "Refine" click asks your coding agent to align the selected CSS/Motion transition to the transitions.dev motion tokens (or replace it with a transition from the library). Suggestions appear in a panel that slides in from the right; you pick which to apply as live, reversible overrides.

```bash
# inject the panel + start the local relay (deterministic suggestions work immediately)
npx transitions-refine live

# same, but also installs/wires the Cursor CLI so the relay answers with the LLM, persistently
npx transitions-refine live --llm

# remove the injected <script> tag again
npx transitions-refine stop
```

Without `--llm`, you can instead run `/refine live` in your editor to back the panel with the in-IDE agent. Source lives in [`refine/`](./refine) and ships as the public npm package `transitions-refine`. See [`refine/README.md`](./refine/README.md) for the full flow and env knobs.

## Files

- `index.html` — main showcase page with all eighteen transitions and per-card "copy CSS" buttons.
- `prototypes.html` — interactive playground for each transition with live tuning controls (durations, distances, easings).
- `skill.html` — landing page for the agent skill (install instructions + side-by-side compare embed).
- `example.html` — modal demo with a side-by-side "generic AI output" vs "with Transitions.dev skill" toggle, embedded inside `skill.html` as an iframe.
- `skills/transitions-dev/` — published skill payload (consumed by `npx skills add`).
- `refine/` — the **Refine** tool: a CLI that injects a live timeline + Refine panel and runs a local relay (published to npm as `transitions-refine`).
- `build/extract.mjs` + `build/templates/` — regenerator that keeps the skill in lockstep with `index.html`.
- `assets/` — icons, favicons, and the social-share OG image.
- `site.webmanifest`, `robots.txt`, `sitemap.xml` — PWA/SEO metadata.

## Run locally

```bash
python3 -m http.server 8765
```

Then open http://127.0.0.1:8765/.

## License

You (and any coding agent working for you) may use the transitions and skills in unlimited personal and commercial projects, modify them, and ship them to your users. The only restriction: don't redistribute the library itself as a competing transitions library or kit. The tooling (CLI, agent, Refine) is MIT. See [LICENSE](LICENSE) and the [full terms](https://transitions.dev/terms.html).

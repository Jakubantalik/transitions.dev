# Transitions.dev

**UI motion for coding agents.** An AI Motion Agent, a library of 66 crafted transitions, and skills that teach your coding agent to use them.

[Website](https://transitions.dev) · [Library](https://transitions.dev/library.html) · [Motion Agent](https://transitions.dev/agent.html) · [Skills](https://transitions.dev/skill.html) · [Builder](https://transitions.dev/builder.html) · [Docs](https://transitions.dev/detail.html?doc=introduction) · [Reference for coding agents](https://transitions.dev/llms.txt)

| | What it does | Start |
|---|---|---|
| **[Motion Agent](#motion-agent)** | Scans your codebase, scores its motion 0 to 100 and fixes it as diffs or pull requests. | `npx transitions-agent` |
| **[Library](#library)** | 66 transitions (51 free, 15 Pro) as copy-ready CSS and React, with motion tokens and a reduced-motion guard. | `npx transitions-dev add card-resize` |
| **[Skills](#skills)** | Teach Claude Code, Cursor, Codex, GitHub Copilot and Gemini CLI the transitions and the motion rules. | `npx skills add Jakubantalik/transitions.dev` |
| **[Builder](https://transitions.dev/builder.html)** | Builds interactive UI components with AI from a prompt, a screenshot or a library transition. | [Open the Builder](https://transitions.dev/builder.html) |
| **[MCP](https://transitions.dev/mcp.html)** | The Builder's agent inside your coding agent (Pro and Business). | [Set it up](https://transitions.dev/mcp.html) |

Every piece works from the same scale of motion tokens (duration, easing, distance, blur and scale), so everything moves the same way.

## Motion Agent

One command scores your motion and maps every finding to the recipe that fixes it. The scan is local and deterministic: no AI, no account.

```bash
npx transitions-agent                     # scan: motion score, findings and recipes
npx transitions-agent fix                 # propose fixes as diffs, confirm, apply
npx transitions-agent fix --pr            # the same, opened as a pull request
npx transitions-agent init-ci             # score every pull request on GitHub
```

Polish, the default, keeps diffs small. `--mode revamp` (Business) installs the real library recipes. Nothing lands without your yes. Full guide: [`agent/README.md`](./agent/README.md).

## Library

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

Each one is a self-contained snippet: motion tokens as CSS custom properties on `:root`, rules namespaced under `t-*` classes, and a `@media (prefers-reduced-motion: reduce)` guard. Paste it into any project and apply it to any component.

Copy it from the site, or pull it in from the terminal:

```bash
npx transitions-dev list                  # see everything available
npx transitions-dev add card-resize       # one free transition, no account needed
npx transitions-dev add --free            # every free transition at once
npx transitions-dev add --pro             # every Pro transition (signs you in through the browser)
```

CLI source: [`cli/`](./cli), published as [`transitions-dev`](https://www.npmjs.com/package/transitions-dev). It holds no Pro source; Pro recipes come from the authenticated API.

## Skills

```bash
npx skills add Jakubantalik/transitions.dev
```

Add `-s <skill>` to install just one:

| Skill | What it teaches your agent |
|---|---|
| **[transitions-dev](./skills/transitions-dev)** | All 51 free transitions, when to use each one, and the motion tokens. |
| **[transitions-polish](./skills/transitions-polish)** | Tuning motion you already have: durations, easing, distance, scale and blur by what each one does. |
| **[transitions-ds](./skills/transitions-ds)** | Motion for every state of design system components, from buttons and inputs to dialogs, toasts and tabs. |
| **[transitions-ui-generation](./skills/transitions-ui-generation)** | Making any UI, headline or image appear as if an AI agent is generating it. |

With Pro, `npx transitions-dev skill` installs one skill with all 66 transitions.

`transitions-ui-generation` ships one dependency-free runtime for any framework. See its variants live: [components, scan and analyze](https://transitions.dev/skills/transitions-ui-generation/demo.html), [text](https://transitions.dev/skills/transitions-ui-generation/demo-text.html), [text and images together](https://transitions.dev/skills/transitions-ui-generation/demo-editorial.html) and [morphing one UI into another](https://transitions.dev/skills/transitions-ui-generation/demo-transform.html).

## Work on this repository

The site is static. Run it locally:

```bash
python3 -m http.server 8765
```

Then open http://127.0.0.1:8765/.

- `index.html`, `library.html`: the homepage and the library, with a live demo for each transition.
- `transitions/`: one page and one Markdown recipe per transition.
- `skills/`: the agent skills that `npx skills add` installs.
- `agent/`: the Motion Agent: CLI, GitHub Action and fix service.
- `cli/`: the `transitions-dev` CLI.
- `build/`: generates `skills/transitions-dev/` from `index.html`, so the skill always matches the site. Run `npm run build` after changing a transition.

Found a bug or have an idea? [Open an issue](https://github.com/Jakubantalik/transitions.dev/issues).

## License

You (and any coding agent working for you) may use the transitions and skills in unlimited personal and commercial projects, modify them, and ship them to your users. The only restriction: don't redistribute the library itself as a competing transitions library or kit. The tooling (CLI and Motion Agent) is MIT. See [LICENSE](LICENSE) and the [full terms](https://transitions.dev/terms.html).

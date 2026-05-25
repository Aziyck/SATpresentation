# Agent Notes

This repository is a Reveal.js presentation project for a year project about a SAT Solver.

## Project Shape

- Main deck: `index.html`
- Custom deck styling: `css/custom.css`
- Custom deck behavior and background animation: `js/custom.js`
- Interactive demos: `assets/demos/`
- Presentation images and diagrams: `assets/images/`
- Reveal.js core files live in `dist/`, `js/`, `css/`, and `plugin/`; avoid changing those unless the task is about Reveal itself.

## Presentation Theme

The deck presents "Analiza complexitatii si compararea algoritmilor SAT" and connects the P versus NP theory with practical SAT solver implementations.

The visual direction is:

- dark cosmic background with a soft animated constellation canvas;
- violet, purple, and pink highlights;
- glass-like panels for content, tables, demos, and visual cards;
- a glowing progress thread across the top of the deck;
- the wizard SAT logo from `assets/images/wizard_sat_logo.svg` as the deck identity.

Keep new slides consistent with this style. Prefer compact, presentation-ready text, strong visual contrast, and direct links to the SAT Solver topic: CNF, SAT, DPLL, CDCL, WalkSAT, ProbSAT, benchmarks, and complexity classes.

## Implementation Notes

- The deck uses standard Reveal sections in `index.html`; nested sections create vertical slide stacks.
- Slide-specific progress is controlled with `data-thread` attributes.
- Demo slides use iframes and the `data-demo` attribute. Pressing `f` opens the active demo fullscreen via `openDemo()` in `js/custom.js`.
- Use existing layout classes such as `split-45-55`, `split-40-60`, `grid-2`, `demo-layout`, `glass-card`, `visual-card`, `cards`, `table-wrap`, and `callout` before adding new layout patterns.
- If adding assets, place them under `assets/images/` or the relevant `assets/demos/<name>/` folder and reference them with relative paths.

# Snowrelay

**Offline-first winter emergency check-in board for neighbors, families, and volunteer coordinators.**

[Open the live web app](https://aarav-nagar.github.io/Snowrelay/)

## What it does

During winter storms, power outages, and extreme cold snaps, cell networks get congested and volunteers switch shifts. Snowrelay keeps a clean, priority-sorted check-in board right in your browser—no account, database, or internet connection required after opening `docs/index.html`.

- **Urgency-first triage:** Automatically surfaces `Help requested` and `Heat off` households at the top, followed by `Check device clock`, `No reply yet`, `Check-in due`, and `Checked in`.
- **One-tap updates:** Coordinators can mark a household checked in, toggle `Heat Off` / `Heat On`, escalate `Request help`, or log `No reply` in one click.
- **Privacy-safe shift handoff:** Generates a plain-text roster (`Check-in list only. No calls or messages have been sent.`) with private coordinator notes excluded by default, plus print-sheet support (`window.print()`).
- **Offline backup & restore:** Saves state to `localStorage` and validates exported/imported JSON boards (`{ version: 1, people }`) against strict schema, control-character, and duplicate-ID checks.

## Run locally & test

Requires Node.js 20+ (no external packages needed):

```sh
npm test
```

Or open `docs/index.html` directly in any browser.

## Disclosure & provenance

Built for **Hackstead: Winterfest 2026** (December 19–20, 2026) within the hackathon window.

- **What I decided and reviewed:** Product scope (local-only neighbor check-in triage without false messaging claims), triage ranking rules (`Help requested` > `Heat off` > `Clock error` > `No reply` > `Check-in due` > `Checked in`), privacy defaults (notes omitted from handoff by default, short labels instead of street addresses), and emergency safety boundaries.
- **AI coding tools used:** OpenAI Codex drafted `docs/core.js` and the initial unit test suite (`tests.cjs`); Antigravity (Gemini) built the static web UI (`docs/index.html`, `docs/style.css`, `docs/app.js`), end-to-end Playwright verification, and documentation.

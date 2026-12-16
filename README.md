# SumFuse

[Deutsch 🇩🇪](README.de.md)

**A number puzzle for logical thinking, quick decisions and personal bests.**

[Play SumFuse](https://sumfuse.ilianos1.workers.dev/) · [Report an issue](https://github.com/IlianP/SumFuse/issues)

## How to play

Merge two equal, horizontally or vertically adjacent numbers. The destination doubles and the source becomes empty. No tiles slide, refill or appear at random. The goal is to merge the entire board into a single number.

- Tap a tile with exactly one valid destination to merge instantly (enabled by default).
- When several destinations are possible, tap the source and destination, or drag the source onto its partner.
- On touchscreens, tap two tiles at once or use two fingers to merge two disjoint pairs, provided their combined result is unambiguous.
- Watch the direction of your merges: a valid move can still make a puzzle unsolvable.

## Features

- 600 generated puzzles: 100 each on 3 × 3 up to 7 × 7 boards, plus 100 experimental lab puzzles in five types (shapes, gaps, cascades, traps, anchor). Every set runs from easy to hard by a measured difficulty. Solve all 100 of a size to unlock them again, turned by 90° – up to 400 per size.
- Individual timed puzzles with a personal best per puzzle – play as many as you like.
- A compact board-size button and a puzzle overview (tap the puzzle number) showing which puzzles you solved on your own or with a hint. Each size remembers the puzzle you last played.
- A short interactive tutorial on first launch (skippable, replayable from ?) and a compact illustrated rules overview.
- Optional immediate dead-end warnings and visual explanations of why a move blocks the solution.
- Mistake practice: revisit up to 30 solvable positions immediately before a dead end.
- Undo, restart and hints. Using a hint excludes that run from personal-best scoring. In learn mode, a hint also explains why this move and not another.
- Optional nerd mode: possible moves, how many of them keep the puzzle solvable, and your pace per move, also shown when you finish a puzzle.
- Export and import your saved game in Settings to move progress between devices; importing keeps the better result.
- English and German, automatically selected from browser preferences or manually in Settings.
- Haptic feedback on supported touch devices.
- Responsive layout for phones and desktop browsers.

Settings, progress, practice positions and personal bests are stored locally in the browser, separately for each web origin. No account is required.

## Run locally

Requires Python 3 to build, and Node.js to run the automated tests. There are no runtime dependencies.

```sh
python3 build.py
```

Open the generated `SumFuse.html` in a browser. The standalone file needs no web server.

## Development and testing

- `index.html`: layout and styles
- `game.js`: game rules, solver and explanations
- `app.js`: interface, controls, timing and persistence
- `i18n.js`: English/German localization
- `levels.json`: puzzle catalogue. `generate.py` creates the 300 classic puzzles, `generate.cjs` appends 6 × 6, 7 × 7 and the lab sets and sorts every set from easy to hard (`--sort` only reorders, `--stats` prints difficulty figures per set). Difficulty: how unlikely a careful autopilot (smallest numbers first, avoids obvious dead ends) gets through, plus the share of steps with a hidden trap
- `build.py`: embeds sources and favicon into `SumFuse.html` and `worker.mjs`

Rebuild after editing the sources, then run:

```sh
python3 build.py
node test.cjs
node practice.cjs
node tutorial.cjs
node feedback.cjs
node multitouch.cjs
node haptics.cjs
node i18n.cjs
node progress.cjs
node --check worker.mjs
```

Optional browser smoke tests use Python Playwright with Chromium (`python3 check.py`). Keep puzzle indices stable to avoid assigning existing records to different puzzles: new collections are only ever appended.

## Deployment

The web app is hosted on Cloudflare Workers. The generated `worker.mjs` serves the standalone game and favicon without external runtime services or bindings. To deploy with your own authenticated Cloudflare account, review the name in `wrangler.jsonc` and run `npx wrangler deploy`.

The app is maintained in this public repository. Contributions and suggestions are welcome through issues.

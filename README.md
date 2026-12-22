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

- 1,690 generated puzzles: 100 on 3 × 3, 360 each on 4 × 4 up to 7 × 7, plus 150 experimental lab puzzles in eight types (shapes, gaps, cascades, traps, anchor, ×2, ×2 and ÷2, ones). In “ones” almost every tile is a 1: everything matches, so only the shape of the pairs decides whether the twos and fours can still meet. Every set runs from easy to hard by a measured difficulty, shown as 1–5 dots next to the puzzle number and as a span per stage in the overview. Larger sizes open in stages of 120: solve 100 puzzles of a stage to unlock the next, harder one. On 4 × 4 to 7 × 7 about every twelfth puzzle deliberately skips one or two steps of the number ladder (say the 8 between 4 and 16): the small numbers first have to outgrow it among themselves. As many puzzles have fixed gaps in the board, many ones and a small total: you have to build around the gaps, and which ones you pair matters early. No puzzle is a turned or mirrored copy of another.
- Individual timed puzzles with a personal best per puzzle – play as many as you like.
- A compact board-size button and a puzzle overview (tap the puzzle number) showing which puzzles you solved on your own or with a hint. Each size remembers the puzzle you last played.
- A short interactive tutorial on first launch (skippable, replayable from ?) and a compact illustrated rules overview.
- Optional immediate dead-end warnings and visual explanations of why a move blocks the solution.
- Mistake practice: revisit up to 30 solvable positions immediately before a dead end.
- Undo, restart and hints. Using a hint excludes that run from personal-best scoring. In learn mode, a hint also explains why this move and not another.
- When you solve a puzzle, its last number bursts into the tiles the puzzle began with, a little differently each time, and the next puzzle drops straight onto the board. Time and best time stay below it, and “Again” takes you back. Tap to skip the animation; it can be switched off in the settings and is off when your device reduces motion.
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
- `levels.json`: puzzle catalogue, `grades.txt`: difficulty dots per puzzle (fifths of the whole catalogue), `mix.json`: places of the leap and gap puzzles mixed into their size later on (`generate.cjs --leaps`, then `--gaps`). `generate.cjs` creates every puzzle and sorts each set from easy to hard; 3 × 3 has only about 350 distinct boards, half of them trivial, so it keeps the 100 hardest (`--sort` only reorders, `--stats` prints difficulty figures per set). Difficulty: how unlikely a careful autopilot (smallest numbers first, avoids obvious dead ends) gets through, plus the share of steps with a hidden trap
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

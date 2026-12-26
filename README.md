# The Front Office: Hardwood

Run an NBA franchise: the cap, the trade phones, the draft board, the staff and the owner's patience. A basketball version of The Front Office, in one HTML file with no server, no account and no tracking. Saves stay in your browser.

## Play

Open `index.html` in a browser, or turn on GitHub Pages for this repo (Settings → Pages → Deploy from a branch → `main`, `/ (root)`).

## What's in it

- Real 2026-27 rosters and contracts, with 16 skills per player computed from public stats
- A possession-by-possession game engine, checked against real team offense, defense and pace
- Badges, lineup chemistry, multi-position players, and coach and owner tendencies
- Scouting that gives you an opinion instead of the truth: public value, private reads, and hints
- Development traits and temporary phases that can firm up, fade or turn around
- Buyouts, stretched contracts, options, protected picks and pick swaps
- An owner with a win target, coaches who can lose the room, and decisions that land on your desk
- 2026-27 cap, tax and apron rules, the draft lottery, Bird rights and restricted free agency

## Build

```
python3 build.py
```

This joins the files in `src/` into `index.html`. Edit `src/`, not `index.html`.

| Path | What it holds |
| --- | --- |
| `src/00data.js` | Players, contracts, coaches, owners and draft class (generated) |
| `src/01core.js` – `06draft.js` | Rules, people, game engine, league, office, draft |
| `src/07ui.js`, `*.css` | Screens and styling |
| `test/` | Simulation checks (Node) and screen tests (Python with Playwright) |
| `data/` | Scripts that turned raw stats into ratings |

The scripts in `data/` are kept for reference. The raw stats files they read aren't included and their paths are local, so they won't run as is. Some calibration tests also need those files. These run on a fresh clone:

```
node test/dev.js
python3 test/ui.py
python3 test/trade.py
python3 test/lottery.py
node test/firsts.js
python3 test/deals.py
node test/career.js 5 23,10
python3 test/monkey.py 7 200
```

## Data notes

Ratings are this project's own estimates, built from public statistics. The in-game "Where the numbers come from" page lists the sources. Development traits and futures for real players are made up fresh in every league and say nothing about the people themselves.

This is an unofficial fan project. It isn't affiliated with or endorsed by the NBA, its teams or its players.

## Careers and comparisons (v0.12)
- `data/hist.py` turns public box scores since 1980 into seasons measured against their own league's average, and appends them to `src/00data.js`. Run it after `data/build3.py`.
- Player comps use up to four recent seasons at matching ages, plus height and quality. Prospect comps only see what `scoutView` returns: the shown grade, filed reports, college numbers, size and combine. `test/comps.js` scrambles the hidden ratings and checks that no comp moves.
- `test/style.js` compares skill shape, usage and scoring spread with real seasons.

# Half-Turn

**A first-person football game about passing.** You are the number 8 for Caladan Athletic: scan before the ball
arrives, receive on the half-turn, and pick the pass. Play a 38-match league season, 7–8 moments a match, rated
out of 10 every game.

**Play it:** https://half-turn.pages.dev

![Half-Turn](public/og.png)

## Features

- **A full season:** 38 fixtures against 20 clubs, a live league table, match ratings, letter grades, an
  attribute wheel and a season review. Progress saves in the browser.
- **64 situations** researched from real match play: playing out against a press, breaking a low block,
  transitions, the final third, restarts and game-state moments late on.
- **Practice mode:** random moments back to back with nothing at stake.
- **Teammates who play:** runs timed against the offside line, players coming short to show, support for a
  dribble, and defenders who jockey, press and cover.
- **Replays:** every moment from above or through your own eyes, with the ball's path drawn in.
- **Share clips and cards:** export a moment as a vertical MP4 (rendered frame by frame with WebCodecs) or a
  match or season result as an image.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Look around |
| W A S D, Shift | Move, sprint |
| Click | Pass to the teammate you're facing |
| Right-click / E | Through ball into his run |
| Hold click | Lofted pass |
| Space | Shoot (hold for power); off the ball, tackle |
| 1–4 | Pass to a tagged teammate |
| F | Let the ball run through to the man behind you |
| P / Esc | Pause |
| H | Controls reference (also in the pause menu and on the title screen) |
| R, then V / F / D | On a result: replay, switch view, clip shape, download clip |

## Running it

Requires Node 20+.

```sh
npm install
npm run dev        # http://localhost:5190
npm run build      # production build in dist/
npm run sim        # headless checks: every moment, rules, movement, receiving, solo runs
npm run typecheck
```

`?speed=0.25` in the URL slows the match clock, which helps when studying a moment.

## How it's built

TypeScript, [three.js](https://threejs.org) and [Vite](https://vitejs.dev), with no backend.

- `src/engine/`: the match. `sim.ts` runs ball physics, possession, tackles and both teams' decision-making at
  120 Hz; `scenarios.ts` builds moments from data; `referee.ts` ends and scores them; `engine.ts` handles the
  camera, input, replays and clip export; `players.ts` loads the squad and retargets animations.
- `src/shared/moments/`: the moment catalogue as data. Sources and coaching notes for each moment are in
  `docs/moments-catalogue.md`.
- `src/season/`: clubs, fixtures, league simulation, ratings, persistence and the menu screens.
- `scripts/`: headless simulations run by `npm run sim`; each checks a rule or a behaviour and fails the run if
  it regresses.
- `tools/`: Blender scripts that build the player models (see below).

### Players

The 22 footballers in `public/players/` are generated in Blender with the
[MPFB](https://static.makehumancommunity.org/mpfb.html) extension and MakeHuman's CC0 asset packs:

```sh
python3 tools/build_squad.py public/players 22 8
```

Each player is a MakeHuman body with modelled kit garments fitted by MPFB, recoloured per club at runtime with
patterns drawn in a shader. Animations from Quaternius' Universal Animation Library are retargeted to each
body when the game loads.

### Brand images

The favicon is `public/favicon.svg`. The PNG icons and the link-preview image are drawn by
`preview/brand.html?asset=og|icon-192|icon-512|apple-touch-icon` and captured with a headless browser
screenshot at the exact pixel size. `VITE_SITE_URL` in `.env.production` sets the public address used in link previews.

## Credits

See [CREDITS.md](CREDITS.md). Club names are inspired by Frank Herbert's *Dune*; every player and ground is
invented.

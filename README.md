# sepak-tarkam

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/masadawasesa-cloud/sepak-tarkam/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/masadawasesa-cloud/sepak-tarkam/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**SEPAK TARKAM — Menit 90 Street Kungfu.** 5v5 kampung cage soccer under street lamps in the rain. You are Kampung KaliGesing, down **0–1** with the clock at **89:52**. There is no full match to play — only the last minutes, and every pass you complete buys you more of them.

**The one rule: PASS CHAIN = LIFE = TIME.** Every completed pass adds **+1 chain** and **+2 seconds of stoppage time**. Lose the ball and the chain burns to zero. A goal is worth the chain you score it with. When your stoppage time runs out, the final whistle blows — three endings: **COMEBACK COMPLETE (2–1)**, a **1–1 draw**, or **FULL TIME 0–1** with your stats.

**8 tricks feed the chain** (Rainbow Flick, Elastico, Roulette, Panna, Around the World, Juggling, Heel Chop, Pantulan Pagar — the fence rebound only a caged pitch allows). A trick that beats a defender adds chain; a trick a defender reads loses the ball. A full chain fills the **JURUS METER** and unleashes the **TIGER CURVE** — the ball itself becomes a curving fireball with a fire trail (no tiger; the ball is the star). KaliUrang's keeper, Lonceng Besi, hides behind an IRON BELL shield that only a full jurus breaks for certain.

**The crowd is part of the game.** Villagers pack the fence, kids bounce on the wall, bikes idle by the warung — and the crowd roars louder as your chain grows (`CROWD: ROARING` in the HUD).

## Controls

| Input | Action |
|---|---|
| WASD / arrow keys | Move |
| Shift | Sprint (stamina) |
| Space (tap) | Pass |
| Space (hold + release) | Shoot — power scales with hold; full hold at full meter = TIGER CURVE |
| Mouse click | Shoot toward the pointer |
| Keys 1–8 | Tricks: Rainbow Flick, Elastico, Roulette, Panna, Around the World, Juggling, Heel Chop, Pantulan Pagar |
| P | Pause |
| R | Restart after full time |
| Enter | Kick off |

**Tech.** Plain static files — `game/index.html` plus ES modules, no build step, no network requests at runtime. The art is a unified **plastisin–comic cel-shaded** asset set (hand-sculpted-look backdrop and sprites with ink outlines and hard cel planes, generated locally and composited by the renderer — never hotlinked), projected onto the painted pitch through a least-squares homography with a smooth ball-following broadcast camera. Facing is computed in the update phase (`updateFacingAll`: role targets — keepers read shot trajectories — with a 24-unit dead zone and a 0.25 s turn lock); the renderer only reads it, and a number layer keeps jersey numbers unmirrored on flipped sprites. Sound is synthesised WebAudio. Source layout, one job per file: `config.js` (teams, tricks, tuning), `world.js` (match state, clock, chain, endings), `players.js` (AI, keepers, facing), `ball.js` (ball physics, wet-pitch skid, shots and the Tiger Curve), `jurus.js` (the ten signature jurus), `render.js` (projection, camera, compositing), `hud.js` (the validated HUD: giant TIME LEFT, chain → stoppage as one unit, scoreboard, jurus meter), `input.js` (keyboard + mouse), `audio.js` (synth sounds), `shots.js` (the staged, reproducible screenshot scenes behind `?shot=cover|trick|wide|end`), `main.js` (boot and frame loop).

## Screenshot seeds

All four captures in `screenshots/` are renders of the real game at 1280×720 from staged fixtures — reproduce any of them with `node serve.ts` and:

| File | URL | Camera pin (camSnap) |
|---|---|---|
| `1-cover.jpg` | `/?shot=cover&seed=90` | x 700, y 400, zoom 1.08 |
| `2-trick.jpg` | `/?shot=trick&seed=90` | x 580, y 330, zoom 1.30 |
| `3-wide.jpg` | `/?shot=wide&seed=90` | x 690, y 395, zoom 1.12 |
| `4-end.jpg` | `/?shot=end&seed=90` | x 640, y 360, zoom 1.00 |

Seed **90** for all four. The fixtures freeze a composed match state; live play is unscripted.

## Known deviations

- KaliUrang's heads read slightly more chibi than KaliGesing's (two source sheets); accepted by the owner on 8 Dec 2026 after a scale-parameter check showed the difference is in the art, not the rig.
- The near-goal keeper reads larger than the ±120 px mid-pitch figure band — a consequence of the painted plate's perspective.
- Plastisin dive (Tembok) and bicycle-kick (Si Pamer) sprites ship and are wired into the renderer; their live action moments are verified by code path, not yet photographed in a live frame.
- 60 fps is not verified on real hardware from the build VM (software-rendered headless Chrome there measures 4–5 fps); a particle-reduction fallback (fire-trail cap + cached vignette) is prepared if a real-machine profile ever needs it.
- Pantulan Pagar resolves as a generic trick rather than a distinct fence-rebound pass.
- The 1–1 draw ending is code-supported; only the comeback ending is staged as a screenshot.
- Audio is synthesized and has not been human-listened; no beginner human playtest has been run yet.
- Player name tags can touch HUD/banner edges in staged frames (cosmetic).

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Hand-in (copies the game to the output folder and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ms25r9wb&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

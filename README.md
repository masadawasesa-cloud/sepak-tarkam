# sepak-tarkam

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/masadawasesa-cloud/sepak-tarkam/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/masadawasesa-cloud/sepak-tarkam/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**SEPAK TARKAM — Menit 90 Street Kungfu.** 5v5 kampung cage soccer under street lamps in the rain. You are Kampung KaliGesing, down **0–1** with the clock at **89:52**. There is no full match to play — only the last minutes, and every pass you complete buys you more of them.

**The one rule: PASS CHAIN = LIFE = TIME.** Every completed pass adds **+1 chain** and **+2 seconds of stoppage time**. Lose the ball and the chain burns to zero. A goal is worth the chain you score it with. When your stoppage time runs out, the final whistle blows — three endings: **COMEBACK COMPLETE (2–1)**, a **1–1 draw**, or **FULL TIME 0–1** with your stats.

**8 tricks feed the chain** (Rainbow Flick, Elastico, Roulette, Panna, Around the World, Juggling, Heel Chop, Pantulan Pagar — the fence rebound only a caged pitch allows). A trick that beats a defender adds chain; a trick a defender reads loses the ball. A full chain fills the **JURUS METER** and unleashes the **TIGER CURVE** — a giant flaming tiger carrying the ball around the keeper. KaliUrang's keeper, Lonceng Besi, hides behind an IRON BELL shield that only a full jurus breaks for certain.

**The crowd is part of the game.** Villagers pack the fence, kids bounce on the wall, bikes idle by the warung — and the crowd roars louder as your chain grows (`CROWD: ROARING` in the HUD).

**How to play.** WASD / arrows to move, Shift to sprint (stamina), Space tap to pass, hold Space and release to shoot (hold it full with a full meter for the Tiger Curve), keys 1–8 for the tricks, mouse click to shoot toward the pointer. R restarts after full time.

**Tech.** Plain static files — `game/index.html` plus ES modules, no build step, no network requests. All art is drawn in code in comic cel-shaded style (thick black outlines, flat colour blocks, selective halftone, starburst trick effects). Sound is synthesised WebAudio: whistle, kick, crowd roar, tiger roar. Source layout, one job per file: `config.js` (teams, tricks, tuning), `world.js` (match state, clock, chain, endings), `players.js` (teammates, opponents and keeper AI), `ball.js` (ball physics, wet-pitch skid, shots and the Tiger Curve), `render.js` (cage pitch, comic players, crowd, rain), `hud.js` (the blind-tested HUD: giant TIME LEFT, chain → stoppage as one unit, scoreboard, jurus meter), `input.js` (keyboard + mouse), `audio.js` (synth sounds), `shots.js` (the staged, reproducible screenshot scenes behind `?shot=cover|trick|wide|end`), `main.js` (boot and frame loop).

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

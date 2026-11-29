# Ember Clash — Two-Player Fighting Game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/indra260/two-player-fighting-game/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/indra260/two-player-fighting-game/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun "Make the best two-player fighting game" competition](https://make.fun/c/best-two-player-fighting-game-20261129-1200). Two original fighters — **Pip the Ember Fox** and **Bram the Boulder Badger** — duel in the Twilight Lantern Grove in a best-of-3, 60-second rounds, with health bars, a special meter, blocking, jumps, hit-stop, sparks and a K.O. banner.

## Play

Serve `game/` with any static server (or `node serve.ts`, then open http://localhost:8080) and play in desktop Chrome. No network requests, no build step.

| | Player 1 (Pip) | Player 2 (Bram) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch | F | , |
| Kick | G | . |
| Special | H | / |

- **Enter** starts a 2-player fight, **C** fights the CPU, **R** rematches, clicking the canvas also starts.
- Pip's special (**Ember Bolt**, 50 meter) throws a fireball; Bram's (**Boulder Rush**, 50 meter) is an armoured dash. Punch is fast and short, kick is slower with longer reach.
- Meter builds as you deal and take hits. Blocking stops damage except 1 chip.

## Files

- `game/index.html` + `game/style.css` — the page
- `game/src/config.js` — tuning, fighter stats, move frame data
- `game/src/input.js` — two-player keyboard input with buffering
- `game/src/fighter.js` — fighter state machine and moves
- `game/src/combat.js` — hit resolution, projectiles, sparks
- `game/src/match.js` — rounds, timer, autopilot AI
- `game/src/render.js` — stage, fighters and HUD drawn from code
- `game/src/shots.js` — staged screenshot scenes (real simulation)
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/main.js` — game loop and wiring
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `screenshots/` — 3 real renders of the game in a browser (cover first)

## License

MIT — see [LICENSE](LICENSE).

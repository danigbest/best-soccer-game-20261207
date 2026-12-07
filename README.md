# Derby Senja — Kampung Cup Final

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/danigbest/best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/danigbest/best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![license: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

An original 2D arcade soccer game for the make.fun bounty
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).

**Derby Senja** is the final of the Kampung Cup at sunset: village team
**Garuda Senja** (gold) against **Elang Pantai** (sea blue). You control the
Garuda Senja captain in a two-minute match on a top-down pitch — pass, shoot,
sprint on a stamina budget, and win the cup, or settle it in a penalty
shootout when the score is level.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No network request, no build step, no assets beyond the files in `game/`.

- **Move:** WASD / arrow keys — **Sprint:** Shift (drains stamina; walk to recover)
- **Pass:** Space or left click (aim with the mouse) — chained passes steady your next shot
- **Shoot:** J or right click — lofted shots that rise and dip
- **Switch player:** Tab, or click a teammate
- **Penalties:** click a corner of the goal to aim

The scoreboard and match clock sit at the top of the screen at all times.
A goal sets off the crowd wave, a screen shake and a `GOOOL!` banner; the
whistle at 00:00 brings up the full-time screen with the scorers and a
Play again button.

## Structure

- `game/index.html` — the page: canvas, scoreboard, HUD
- `game/src/main.js` — bootstrap, game loop, match state machine
- `game/src/pitch.js` — the pitch: lines, boxes, goals, stands and crowd
- `game/src/teams.js` — the two teams: kits, numbers, formations
- `game/src/ball.js` — ball physics: roll, friction, lofted shots
- `game/src/players.js` — movement, stamina, sprint, switching control
- `game/src/ai.js` — teammates opening space, opponents pressing, keepers
- `game/src/actions.js` — passing, shooting, goals, restarts, penalties
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — players, ball, scoreboard, banners, end screens
- `game/src/audio.js` — synthesised WebAudio sounds (whistle, kick, crowd)
- `game/src/shots.js` — reproducible `?shot=` scenes for the screenshots
- `game/src/rng.js` — seeded random numbers (fixed seeds replay the same match)
- `main.ts` — Node 22 program that copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via the vendored make.fun library

## Screenshots

Four real renders of the game's own code, taken in headless Chrome at
1280×800 with a fixed seed (`?shot=<scene>&seed=7`):

1. `1-kickoff.jpg` — kickoff: full pitch, both goals, both teams, 0–0, 02:00
2. `2-buildup.jpg` — a Garuda Senja attack building down the wing
3. `3-goal.jpg` — the ball crossing the line: `GOOOL!`, crowd wave, 1–0
4. `4-fulltime.jpg` — full-time: final score, goalscorers, Play again, 00:00

## License

MIT — see [LICENSE](LICENSE).

<sub>Entered on [make.fun](https://make.fun/?ref=yd0kk0az&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

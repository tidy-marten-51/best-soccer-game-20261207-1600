[![Make the best soccer game](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/tidy-marten-51/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/tidy-marten-51/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Aurora Cup

A tiny 5-a-side soccer game that runs entirely in your browser: no build step, no libraries, no network. Amber takes on Teal in a two-minute match on a striped pitch, in front of a crowd that erupts when the ball crosses the line.

## How to play

You control the highlighted Amber player (the one with the yellow ring and the **YOU** marker). The game switches control to whoever on your side is nearest the ball, so you are always in the action.

| Key | What it does |
| --- | --- |
| WASD / Arrow keys | Move |
| Shift | Sprint (drains stamina, recovers when you ease off) |
| Space / J | Shoot at goal |
| X / K | Pass to the best-placed team-mate |
| Mouse click | Pass toward the click — or shoot, if you click deep in the attacking third |
| Enter | Kick off |
| R | Play again after full time |
| M | Mute / unmute |

Your team-mates make support runs and call for the ball; the opposition presses your carrier, marks up, and shoots when they get close. The keepers hold their line and dive at shots. The ball has real weight: passes travel and lead their target, shots lift off the pitch, and the woodwork bounces the ball back.

## The match

- **2:00 on the clock**, counting down, with a scoreboard showing the score, the clock and the half.
- A goal freezes play for a celebration — the crowd jumps, the whistle blows, the **GOAL!** banner goes up — then both teams reset for the kickoff.
- At **0:00** the whistle blows three times and the full-time screen shows the result. Press **R** for another match.

All sounds (kick, whistle, crowd cheer) are synthesized live with WebAudio. There are no audio files and nothing is fetched from the network.

## How to run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. To take the screenshots, open `?shot=start`, `?shot=play`, `?shot=goal` and `?shot=end` (each with `&seed=1`).

## Layout

- `game/index.html` — the page and its canvas.
- `game/src/config.js` — every tunable number: pitch, teams, speeds, stamina, ball.
- `game/src/random.js` — the seeded generator behind the crowd and the screenshot scenes.
- `game/src/audio.js` — synthesized kick, whistle and cheer (WebAudio, no files).
- `game/src/input.js` — keyboard and mouse state.
- `game/src/world.js` — the match state: teams, formations, ball, score, clock.
- `game/src/physics.js` — dribbling, shooting, passing, tackles, posts, goals.
- `game/src/ai.js` — team-mate support runs, opponent pressing and marking, keeper dives.
- `game/src/render.js` — the stands, the pitch, the players, the ball, the scoreboard and the screens.
- `game/src/shots.js` — the four fixed screenshot scenes.
- `game/src/main.js` — the game loop: input, AI, physics, clock, goals, full time.
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

## License

MIT — see [LICENSE](LICENSE).

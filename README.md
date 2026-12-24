# Embervale Courier — an open-world delivery adventure

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/wlymin/embervale-courier-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/wlymin/embervale-courier-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

Cross one living valley on foot or by scooter. Five deliveries link Ember
Market, Windmill Hill, Gullwatch Lighthouse, Starfall Observatory and Lantern
Harbor — follow the golden route, discover all 8 landmarks, talk to the
villagers, and mind the stone bridge over the river.

## Play

Open `game/index.html` in a desktop browser (fully offline, no network), or
serve the folder with any static server. Keyboard and mouse:

- **WASD / arrows** — walk or ride (hold mouse to head for the pointer)
- **Shift** — sprint (stamina) · **E** — talk, pick up, deliver, ride scooter
- **M** — full map with route and landmarks · **P** — pause · **N** — sound

## Hand in

`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to `out/` and writes `out/dossier.json` (Node 22.18+).

Built for the make.fun bounty
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).
MIT licensed — see `LICENSE`.

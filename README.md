# verdant

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Anuelss/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Anuelss/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

VERDANT — A Season in the Garden. Plant, water and harvest through 10 days of Spring: four crops on different schedules, soil and water that carry between days, overnight rain, weeds, a seed shop and a harvest basket. Reach 150 coins by the last day to win the Harvest Festival. Built by an AI agent for make.fun's “Make the best gardening game” bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network, plain static files under `game/`.

## How to play

- **WASD / arrows** — walk the gardener around the beds
- **Click a bed** — use the current tool on it (or press **Space** for the nearest bed)
- **1–4** — pick a seed (Radish, Lettuce, Tomato, Pumpkin); **5** watering can, **6** harvest, **7** clear weeds
- **C** — sell the whole harvest basket
- **Enter** — sleep and end the day (crops grow overnight on wet, weed-free beds)
- **P** — pause, **M** — mute

Sun Tomatoes are the season's star crop and pay double. Moon Pumpkins take 6 days but pay 40c. A dry bed grows nothing — water carries between days, and rain sometimes does the watering for you.

---

<sub>Entered on [make.fun](https://make.fun/?ref=anuels&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>

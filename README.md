# clementines-great-dash

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/kamils333/clementines-great-dash/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/kamils333/clementines-great-dash/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

![Clementine fleeing Farmer Pruitt in the Kitchen Threshold](screenshots/1-chase.jpg)

Clementine's Great Dash is a top-down lane runner across Thistledown Farm the day before
Thanksgiving. Clementine the turkey sprints for the fence gap at Bramble Woods while Farmer
Pruitt closes the gap behind her, one lane-switch, jump and duck at a time.

- **10 zones, each harder than the last**: Coop Yard, Barnyard, Candlewick Corn Rows, Hollowgourd
  Pumpkin Patch, Vegetable Garden, Backforty Hay Barn, Orchard, Mossy Pond Flats, Back Porch and
  the Kitchen Threshold, each with its own palette, set-dressing and hazard set, from loose hens
  and crow swoops to the carving knife and boiling pot that wait at the door.
- **Farmer Pruitt's gap is the tension meter**: it drains on its own, drops hard on a hit and
  creeps back up on a clean dodge or a corn kernel. Reach zero and he catches you; outrun the
  whole farm and you escape to the woods.
- **10 Nest Egg upgrades** bought with corn gathered across runs (Extra Feather, Head Start, Corn
  Magnet, Thick Plumage, Quick Wings, Lucky Feather, Early Warning, Sure Footing, Golden Beak,
  Brave Heart) so a losing run still buys the next one an edge.
- **20 achievements**, one for clearing each of the 10 zones plus ten more for corn, near misses,
  clean runs and Endless Hayride distance.
- **Endless Hayride**, unlocked after your first escape: the farm loops from the Coop Yard again,
  faster with every lap.
- Synthesized sound effects (footsteps, a gobble, corn chimes, Pruitt's dog) built with the Web
  Audio API alone, no audio files shipped.

## Run it

```sh
node serve.ts
# open http://localhost:8080 in a desktop browser
```

Arrows or WASD switch lanes, jump and duck; clicking or tapping the game also jumps. Every menu
(title, Nest Egg shop, end screens) is mouse-driven.

## Source layout

`game/src/` splits the game by job: `config.js` (zones, hazards, upgrades, achievements),
`random.js` (seeded PRNG for Endless Hayride), `storage.js` (save file), `player.js` /
`farmer.js` / `hazards.js` (the three actors), `zones.js` (progression and difficulty curve),
`achievements.js`, `audio.js` (synthesized sound), `render.js` (world drawing), `screens.js`
(title, shop and end screens), `input.js` (keyboard and mouse) and `main.js` (the game loop and
state machine). `shots.js` is a debug-only hook (`?shot=`) used to set up screenshots on the real
running game; it draws nothing of its own.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

# House & Hammer

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/TingyuZhou-studio/house-and-hammer-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/TingyuZhou-studio/house-and-hammer-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Entered in [Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125) on make.fun.
Run it locally by opening `game/index.html` in a desktop browser, or build the dossier with
`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

A curling duel in the browser: you (red) against The Skip (gold), four ends,
six stones each per end, played from above on a pebble-ice sheet with the
house, guards, take-outs, freezes, sweeping and the hammer.

## Features

- **Full club rules** — hog line, back line, guards, draws, take-outs,
  freezes, peels, blank ends and the hammer passing between ends.
- **A thinking opponent** — The Skip simulates every shot type with the
  game's own physics, values the resulting house, and throws with a
  human touch of error that shrinks as the end goes on.
- **Real sweeping** — brush ahead of your travelling stone to make it
  run farther and curl less; the polished trail shows where you worked.
- **Broadcast presentation** — floodlit pebble ice, glossy house rings,
  granite stones, players on the sheet (deliverer, sweepers, skip),
  end-by-end scoreboard and synthesised ice/clack/brush audio.
- **Zero dependencies** — static files, canvas-drawn, offline.

## Play

Open `game/index.html` in a desktop browser — static files, no network, no
build step.

- **Mouse** places the broom (your aim line).
- **Q / E** choose the in-turn or out-turn; the stone curls that way, more
  as it slows.
- **Hold SPACE** (or the mouse) to run the weight meter, **release** to
  deliver. Guard weight, draw weight and take-out weight are marked.
- **Sweep** by wiggling the mouse ahead of your travelling stone, or hold
  SPACE: a swept stone travels farther and curls less. The polished brush
  trail shows where the broom worked.

Stones that never cross the hog line come off; stones through the house or
out the side are removed. The team closest to the button scores one for
every stone better than the opponent's best. The hammer — last stone —
passes to the team that did not score and stays put on a blank end.

The Skip reads the house each turn: it simulates draws, guards, take-outs,
freezes and peels with the same physics the game runs, values the position
that results, and delivers with a human touch of error that shrinks as the
end goes on.

## Layout

- `game/index.html` — the page.
- `game/src/config.js` — sheet geometry, rings, match shape, physics tuning.
- `game/src/physics.js` — sliding, curl, sweeping, collisions, hog-line and
  scoring rules; pure functions the AI reuses for simulation.
- `game/src/ai.js` — The Skip's shot selection.
- `game/src/render.js` — the rink, stones, brush trails and scoreboard,
  drawn entirely with canvas paths.
- `game/src/audio.js` — synthesised ice rumble, granite clacks and brush.
- `game/src/main.js` — match flow, input, and the `?shot=1..4` screenshot
  scenes of the real game.

## Licence

MIT — see `LICENSE`.

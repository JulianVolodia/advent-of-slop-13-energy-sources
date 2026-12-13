# Energy sources

A dark room, one small browser game for Day 13 of [Advent of AI Slop](https://julianvolodia.github.io/advent-of-slop/).
You walk around with a lantern and light a candle by each thing that gives you energy: a guitar, a piano, drones,
books, sci-fi movies, stand-up comedy and a mountain walk. There is nothing to lose.

Live: https://julianvolodia.github.io/advent-of-slop-13-energy-sources/

## Controls

- WASD or arrow keys (or the left stick / D-pad of a gamepad) to walk.
- E, Space or Enter (or the A button) to light a candle by the thing you stand next to.

## Sources

- The room, the furniture, the drone and the mountain picture are drawn in code, pixel by pixel. No external images,
  sounds or fonts are used. The mountain picture is a drawn landscape, not a photograph.

## How it was made

Built with Claude Code, using Claude Haiku 5.5 (`claude-haiku-5-5`). Token usage was not measured.

## Commands

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build    # typecheck and build to dist/; must pass before a push
```

## The ending

When all seven candles are lit, the room warms up over a few seconds: a fireplace, a decorated tree, and snow
falling inside. Nothing else changes, and you can keep walking.

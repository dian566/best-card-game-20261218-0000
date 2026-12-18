# PYRE — every card you hold is burning

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/dian566/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/dian566/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github)

A card duel built for the make.fun bounty
[Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

**The twist:** every card in your hand is on fire. Each card carries a
4-turn fuse — play it in time, or it burns in your hand and deals its burn
value to *you*. A King is 13 damage now, or 5 damage to yourself in four
turns. Hoarding is suicide.

## How to play

- You and the Pyre Keeper start at 55 life with 5 cards each. His hand is
  face-up — his cards burn him too, and you can see exactly what is coming.
- Click a card (or press 1–5) to play it: number cards and K/A hit for
  their value, J wards +8 shield, Q mends 8 life.
- Match the suit on top of the pyre for +3 kindling damage. Aces are wild.
- Press T to toss a card into the pyre instead: +2 shield, and it can
  never burn you. Tossing is how you dump a King whose fuse is running out.
- At the end of your turn every fuse in your hand ticks down. Fuse 0 burns
  its holder. First duelist to 0 life loses — burning yourself counts.

## Run it

Static files, no network: open `game/index.html` in desktop Chrome, or

```sh
node serve.ts   # http://localhost:8080
```

`main.ts` (Node 22) is the make.fun hand-in program: it copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored
make.fun library. Locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed. Original game, art, sounds and names.

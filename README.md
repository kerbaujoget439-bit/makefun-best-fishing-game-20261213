# Emberlight Pier

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/kerbaujoget439-bit/makefun-best-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/kerbaujoget439-bit/makefun-best-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original fishing game built for the [make.fun](https://make.fun) competition
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

**One dawn, one creel, one legend.** You have a single day on Emberlight Pier,
from first light to dusk. Aim with the mouse, hold to charge your cast, strike
when the bobber plunges, then work the reel — hold to gain line, ease off when
the tension needle reddens or the line snaps. Eleven original species live in the
lake, from the Copper Minnow to the Old Bell Sturgeon; rarer fish hold deeper
and fight harder. Where your cast lands matters: the Shallows, the Weed Bed
and the Deep Channel each hold different fish, so cast length is a choice.
Strong fish leap clear of the water mid-fight — ease off while they are
airborne or the line takes their whole weight — and striking the instant
the bobber plunges is a PERFECT STRIKE worth +15%. A rain squall crosses
the lake mid-day and the fish feed boldly in the rain. Every catch is counted in the creel, written into the catch
log with its weight and worth, and paid in coins you spend at the pier shop on
better rods, bait and line. Three goals — earn 650 coins, land 9 fish, catch a
Rare-or-better — decide what the day was worth when dusk falls.

## Play

Open `game/index.html` in desktop Chrome — it plays fully offline from its own
files, no network request, no build step. Or serve it:

```
node serve.ts   # then http://localhost:8080
```

Controls: mouse aims · hold SPACE/click to charge, release to cast · strike on
the plunge · hold to reel, ease off in the red · 1/2/3 (or click) buy shop
upgrades · arrow keys nudge aim · R starts a new dawn · M mutes sound.
Landing fish in a row builds a streak worth up to +50% coins, and the final
45 seconds are golden hour, when rare fish rise toward the surface. The
dusk summary reports fish landed, coins earned, biggest catch, species
seen, perfect strikes and goals — what the day was worth.

## Layout

- `main.ts` — Node 22 entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via the vendored make.fun library
  (deterministic; two runs byte-identical)
- `game/` — the static offline game (`index.html` + ES modules in `game/src/`)
  - `config-species.js` species, shop stock, goals
  - `fishing-world.js` cast → wait → strike → reel → log/shop state machine
  - `pier-renderer.js` dawn-to-dusk lake, angler, ledger panel
  - `input-controls.js` keyboard + mouse
  - `pier-sounds.js` original synthesized WebAudio cues (no audio files)
  - `screenshot-scenes.js` deterministic `?shot=` scenes
  - `seeded-random.js` mulberry32 RNG
- `screenshots/` — 4 real renders of the game's own code (cover first)
- `vendor/makefun-game.ts` — make.fun library, copied from the kit unchanged

MIT licensed. All art is drawn in code; all names, species and prices original.

# makefun-best-flight-game-20261219-1200

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/farcasteralpha/makefun-best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/farcasteralpha/makefun-best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Lentera Langit — Kurir Senja Nusantara.** A dusk courier flight game over a
Southeast Asian archipelago: pilot a teak seaplane with batik wings and
wingtip lanterns, thread glowing lantern rings between islands, drop parcels
onto lit docks, dodge storm cells and kite-birds, watch fuel and hull, and
land slow between the lanterns of Pulau Pulang. Three routes — Rute Lentera,
Rute Badai, Rute Gunung Api — with throttle/stall flight, wind gusts, combo
scoring and brass instruments for altitude, speed and heading.

## Run it

```sh
node serve.ts
# open http://localhost:8080 — Enter takes off, mouse/WASD steers,
# Shift is throttle, Space drops a parcel, P pauses.
```

The hand-in program is `main.ts`: it copies `game/` and `screenshots/` to
`/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the
vendored make.fun game library. Everything is static files, no build step,
no network requests.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>

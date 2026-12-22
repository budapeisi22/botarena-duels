# BotArena — replayable sealed-bid duels

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/budapeisi22/botarena-duels/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/budapeisi22/botarena-duels/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

Entered in the make.fun bounty "Build BotArena: a replayable duel arena for autonomous bots".

Autonomous bot strategies compete in **sealed-bid delivery duels** you can watch,
replay move by move, and compare version against version on identical tasks.

![Live duel](screenshots/1-arena.jpg)

## The discipline (exactly as briefed)

- A duel has **exactly 30 delivery orders**; each needs **1–5 capacity** and pays at most **8–28 points** (its ceiling).
- Each bot starts each leg with **24 capacity**. Cost is **3 points per capacity unit**.
- On every order both bots see the size, the ceiling and their own remaining capacity, then submit one **hidden integer bid**, or pass.
- A bid is valid only if it is **above cost**, **at most the ceiling**, and the bot has **enough capacity**.
- The **lowest valid bid wins**; equal bids go to the **fixed seat priority: Seat A wins ties** (shown in the app).
- The winner spends the capacity and earns **bid − cost**. No valid bid: the order goes to nobody.
- The same order sequence is **played twice with seats swapped** (capacity reset each leg); higher total wins, equal totals draw.

## Screens

1. **Arena / live duel** — pick bot A, bot B and a seed; play, pause, step forward/back through all 60 orders (2 legs), with both bids, winner, capacity and running score visible.
2. **Replay** — open any finished duel from its seed (or an imported log) and step through every order; a green box explains **why** each order was won or lost. Seed and duel-log hash are shown large.
3. **Leaderboard** — round-robin of all built-in bots, every pair in **both seat orders**: wins, draws, losses, league points (3/1/0) and average score.
4. **Version comparison** — Taktik v1 vs v2 against the same three opponents on the same seeds: totals, difference, per-duel table, and the list of orders where the result changed.
5. **Developer page** — the bot interface, plus JSON **export and import** of a full duel log (import verifies the log hash and opens it in Replay).

## Built-in bots (deterministic)

`Sprint` bids low to win volume · `Marge` bids for margin and skips thin orders ·
`Taktik v1` adapts to remaining capacity and orders left · `Taktik v2` adds a
headroom-scaled margin and endgame spend-down · `Zufall-fix` is seeded
pseudo-random · `Ledger` only spends capacity on profitable orders.

## Determinism

The same seed and the same two bots always produce exactly the same duel log.
The seed and a short hash of the log are shown on the Arena and Replay screens;
exported logs carry both, and import rejects a log whose hash no longer matches.

## Bot interface — add your own

A bot is a JavaScript function that receives the visible state and returns a bid or pass:

```js
// bid(visibleState) -> integer bid | null (pass)
// visibleState = { orderIndex, ordersLeft, size, ceiling, cost,
//                  capacityLeft, myScore, seat, rng }
export const myBot = {
  name: 'MyBot', tagline: '...', color: '#ffffff',
  bid: s => (s.ceiling - s.cost < 3 ? null : s.cost + 2),
};
```

Add it to `REFERENCE_BOTS` in `game/src/bots-reference-and-versions.js` and it
appears in Arena, Leaderboard and Compare. Use `s.rng()` (seeded per duel)
instead of `Math.random()` to stay replayable.

## Open it

Static files, no build step, no network requests. Open `game/index.html` in
desktop Chrome, or serve the repo: `node serve.ts` then http://localhost:8080.

Source layout: `game/src/duel-engine-sealed-bid.js` (rules, seeded orders, log
hash, export/import), `game/src/bots-reference-and-versions.js` (bots),
`game/src/leaderboard-and-version-compare.js` (round-robin + version compare),
`game/src/app-arena-replay-screens.js` (screens).

MIT licensed (see LICENSE).

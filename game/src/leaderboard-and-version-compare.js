// Leaderboard (round-robin, each pair in both seat orders) and version comparison
// (X and Y against the same three opponents on the same seeds), both driven by runDuel.
import { runDuel } from './duel-engine-sealed-bid.js';
export function runRoundRobinLeaderboard(bots, seedBase = 'league') {
  const table = new Map(bots.map(b => [b.name, { name: b.name, color: b.color, played: 0, wins: 0, draws: 0, losses: 0, points: 0, scoreFor: 0 }]));
  const duels = [];
  for (let i = 0; i < bots.length; i++) for (let j = 0; j < bots.length; j++) {
    if (i === j) continue; // every ordered pair: both seat orders of each pairing
    const log = runDuel(bots[i], bots[j], `${seedBase}-${bots[i].name}-vs-${bots[j].name}`);
    duels.push(log);
    for (const b of [bots[i], bots[j]]) { const row = table.get(b.name); row.played++; row.scoreFor += log.totals[b.name]; }
    if (!log.winner) for (const b of [bots[i], bots[j]]) { table.get(b.name).draws++; table.get(b.name).points += 1; }
    else { const w = table.get(log.winner), l = table.get(log.winner === bots[i].name ? bots[j].name : bots[i].name); w.wins++; w.points += 3; l.losses++; }
  }
  const rows = [...table.values()].map(r => ({ ...r, averageScore: r.played ? +(r.scoreFor / r.played).toFixed(1) : 0 }))
    .sort((a, b) => b.points - a.points || b.averageScore - a.averageScore || a.name.localeCompare(b.name));
  return { rows, duels };
}
export function compareBotVersions(botX, botY, opponents, seeds) {
  const runs = [], changedOrders = [];
  let xTotal = 0, yTotal = 0, xWins = 0, yWins = 0, draws = 0;
  for (const opp of opponents) for (const seed of seeds) {
    const lx = runDuel(botX, opp, seed), ly = runDuel(botY, opp, seed);
    xTotal += lx.totals[botX.name]; yTotal += ly.totals[botY.name];
    if (lx.winner === botX.name) xWins++; if (ly.winner === botY.name) yWins++;
    if (!lx.winner) draws++; if (!ly.winner) draws++;
    runs.push({ opponent: opp.name, seed, xScore: lx.totals[botX.name], yScore: ly.totals[botY.name], xOpp: lx.totals[opp.name], yOpp: ly.totals[opp.name], diff: ly.totals[botY.name] - lx.totals[botX.name] });
    for (let leg = 0; leg < 2; leg++) for (let k = 0; k < 30; k++) {
      const ex = lx.legs[leg].entries[k], ey = ly.legs[leg].entries[k];
      const wx = ex.winnerName === botX.name ? 'self' : ex.winnerName ? 'opp' : 'none';
      const wy = ey.winnerName === botY.name ? 'self' : ey.winnerName ? 'opp' : 'none';
      if (wx !== wy) changedOrders.push({ opponent: opp.name, seed, leg: leg + 1, order: k + 1, size: ex.size, ceiling: ex.ceiling, x: `${wx === 'self' ? 'v1 wins' : wx} +${wx === 'self' ? ex.profit : 0}`, y: `${wy === 'self' ? 'v2 wins' : wy} +${wy === 'self' ? ey.profit : 0}` });
    }
  }
  return { runs, changedOrders, xTotal, yTotal, diff: yTotal - xTotal, xWins, yWins, draws };
}

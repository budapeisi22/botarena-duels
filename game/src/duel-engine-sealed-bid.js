// BotArena duel engine: sealed-bid delivery orders, exactly as the brief states.
// 30 orders (size 1-5, ceiling 8-28) · each bot starts each leg with 24 capacity ·
// cost = 3 per unit · a valid bid is an integer above cost, at most the ceiling,
// from a bot with enough capacity · lowest valid bid wins · equal bids go to the
// fixed seat priority: SEAT A (the first seat of the leg) wins ties · the winner
// spends the capacity and earns bid - cost · no valid bid: the order goes to nobody ·
// the same order sequence is played twice with seats swapped · higher total wins.
export const ORDERS_PER_DUEL = 30, START_CAPACITY = 24, COST_PER_UNIT = 3;
export function hashSeedText(text) { let h = 2166136261; for (const c of String(text)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function seededRandom(seedText) { let a = hashSeedText(seedText) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function generateOrderSequence(seed) { const rnd = seededRandom('orders:' + seed); return Array.from({ length: ORDERS_PER_DUEL }, (_, i) => ({ index: i + 1, size: 1 + Math.floor(rnd() * 5), ceiling: 8 + Math.floor(rnd() * 21) })); }
export function duelLogHash(log) { const s = JSON.stringify(log); let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909); h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909); return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'); }
function validBid(bid, order, capacityLeft) { const cost = COST_PER_UNIT * order.size; return Number.isInteger(bid) && bid > cost && bid <= order.ceiling && capacityLeft >= order.size; }
export function explainOrder(entry) {
  if (!entry.winner) return 'No valid bid — order unfilled, nobody spends capacity or scores.';
  const w = entry.winner === 'A' ? entry.seatA : entry.seatB, l = entry.winner === 'A' ? entry.seatB : entry.seatA;
  const wb = entry.winner === 'A' ? entry.bidA : entry.bidB, lb = entry.winner === 'A' ? entry.bidB : entry.bidA;
  if (lb == null || !entry.loserBidValid) return `${w} wins: only valid bid (${wb}); ${l} ${lb == null ? 'passed' : 'bid ' + lb + ', invalid (must be > cost ' + entry.cost + ', ≤ ceiling ' + entry.ceiling + ', with capacity)'}. Earns ${wb} − ${entry.cost} = ${entry.profit}.`;
  if (wb === lb) return `Tie at ${wb} — fixed seat priority: Seat A (${entry.seatA}) wins ties. Earns ${wb} − ${entry.cost} = ${entry.profit}.`;
  return `${w} wins with the lower valid bid ${wb} vs ${lb}. Earns ${wb} − ${entry.cost} = ${entry.profit}, spends ${entry.size} capacity.`;
}
// A bot is a function: bid(visibleState) -> integer bid | null (pass).
// visibleState = { orderIndex, ordersLeft, size, ceiling, cost, capacityLeft, myScore, seat, rng }
export function runDuel(botA, botB, seed) {
  const orders = generateOrderSequence(seed), legs = [];
  const totals = { [botA.name]: 0, [botB.name]: 0 };
  for (let leg = 0; leg < 2; leg++) {
    const seatA = leg === 0 ? botA : botB, seatB = leg === 0 ? botB : botA; // leg 2: seats swapped
    const cap = { A: START_CAPACITY, B: START_CAPACITY }, score = { A: 0, B: 0 };
    const rngA = seededRandom(`${seed}:${seatA.name}:leg${leg}`), rngB = seededRandom(`${seed}:${seatB.name}:leg${leg}`);
    const entries = orders.map(order => {
      const cost = COST_PER_UNIT * order.size;
      const view = (seat, rng) => ({ orderIndex: order.index, ordersLeft: ORDERS_PER_DUEL - order.index, size: order.size, ceiling: order.ceiling, cost, capacityLeft: cap[seat], myScore: score[seat], seat, rng });
      const bidA = seatA.bid(view('A', rngA)), bidB = seatB.bid(view('B', rngB));
      const okA = validBid(bidA, order, cap.A), okB = validBid(bidB, order, cap.B);
      let winner = null;
      if (okA && okB) winner = bidA <= bidB ? 'A' : 'B'; // fixed seat priority: Seat A wins equal bids
      else if (okA) winner = 'A'; else if (okB) winner = 'B';
      let profit = 0;
      if (winner) { profit = (winner === 'A' ? bidA : bidB) - cost; cap[winner] -= order.size; score[winner] += profit; }
      const entry = { leg: leg + 1, index: order.index, size: order.size, ceiling: order.ceiling, cost, seatA: seatA.name, seatB: seatB.name, bidA: bidA ?? null, bidB: bidB ?? null, bidAValid: okA, bidBValid: okB, loserBidValid: winner === 'A' ? okB : okA, winner, winnerName: winner ? (winner === 'A' ? seatA.name : seatB.name) : null, profit, capacityAfter: { ...cap }, scoreAfter: { ...score } };
      entry.why = explainOrder(entry);
      return entry;
    });
    totals[seatA.name] += score.A; totals[seatB.name] += score.B;
    legs.push({ leg: leg + 1, seatA: seatA.name, seatB: seatB.name, entries, legScore: { [seatA.name]: score.A, [seatB.name]: score.B }, capacityLeft: { [seatA.name]: cap.A, [seatB.name]: cap.B } });
  }
  const totalA = totals[botA.name], totalB = totals[botB.name];
  const log = { app: 'BotArena', discipline: 'sealed-bid delivery orders', seed: String(seed), botA: botA.name, botB: botB.name, rules: { orders: ORDERS_PER_DUEL, startCapacityPerLeg: START_CAPACITY, costPerUnit: COST_PER_UNIT, tiePriority: 'Seat A (fixed, first seat of each leg)' }, legs, totals, winner: totalA === totalB ? null : (totalA > totalB ? botA.name : botB.name) };
  log.hash = duelLogHash({ ...log });
  return log;
}
export function exportDuelLogJson(log) { return JSON.stringify(log, null, 2); }
export function importDuelLogJson(text) { const log = JSON.parse(text); if (!log || log.app !== 'BotArena' || !Array.isArray(log.legs) || log.legs.length !== 2) throw new Error('Not a BotArena duel log (need app, seed, two legs).'); const { hash, ...rest } = log; if (hash && duelLogHash(rest) !== hash) throw new Error('Log hash mismatch — this log was edited after export.'); return log; }

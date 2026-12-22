// Reference bots: deterministic functions of the visible state only.
// Bot interface: bid({orderIndex, ordersLeft, size, ceiling, cost, capacityLeft, myScore, seat, rng})
//   -> integer bid (must be > cost and <= ceiling to be valid) or null to pass.
// Add your own: copy one, change the maths, register it in REFERENCE_BOTS below.
const clampBid = (want, s) => { const b = Math.round(want); return b > s.cost && b <= s.ceiling && s.capacityLeft >= s.size ? b : null; };
export const botSprint = { name: 'Sprint', tagline: 'bids low to win volume', color: '#ffb454', bid: s => clampBid(s.cost + 1 + (s.ceiling - s.cost > 9 ? 1 : 0), s) };
export const botMarge = { name: 'Marge', tagline: 'bids for margin, skips thin orders', color: '#ff7ab6', bid: s => (s.ceiling - s.cost < 5 ? null : clampBid(s.cost + Math.max(3, (s.ceiling - s.cost) * 0.55), s)) };
export const botTaktikV1 = { name: 'Taktik v1', tagline: 'adapts to capacity and orders left', color: '#57d9ff', bid: s => { const pressure = s.capacityLeft / Math.max(1, s.ordersLeft + 1); const margin = pressure > 1.4 ? 2 : pressure > 0.8 ? 4 : 7; return clampBid(s.cost + margin, s); } };
export const botTaktikV2 = { name: 'Taktik v2', tagline: 'v1 + headroom-scaled margin, endgame spend-down', color: '#7CFFB2', bid: s => { const pressure = s.capacityLeft / Math.max(1, s.ordersLeft + 1); let margin = 4 + 0.2 * (s.ceiling - s.cost) + (pressure > 1.2 ? -1 : pressure < 0.6 ? 2 : 0); if (s.ordersLeft <= 3) margin = 1; return clampBid(s.cost + margin, s); } };
export const botZufallFix = { name: 'Zufall-fix', tagline: 'seeded pseudo-random, replayable', color: '#c792ff', bid: s => (s.rng() < 0.18 ? null : clampBid(s.cost + 1 + Math.floor(s.rng() * Math.max(1, s.ceiling - s.cost)), s)) };
export const botLedger = { name: 'Ledger', tagline: 'only profitable capacity, patient', color: '#ffe45e', bid: s => { const perUnit = (s.ceiling - s.cost) / s.size; if (perUnit < 1.6 && s.ordersLeft > 5) return null; return clampBid(s.cost + Math.max(2, s.size * 1.5), s); } };
export const REFERENCE_BOTS = [botSprint, botMarge, botTaktikV1, botTaktikV2, botZufallFix, botLedger];
export const botByName = name => REFERENCE_BOTS.find(b => b.name === name) || REFERENCE_BOTS[0];

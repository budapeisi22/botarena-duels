// BotArena screens: Arena (live duel), Replay (why each order was won/lost),
// Leaderboard, Version comparison, Developer page (bot interface + log export/import).
import { runDuel, exportDuelLogJson, importDuelLogJson } from './duel-engine-sealed-bid.js';
import { REFERENCE_BOTS, botByName } from './bots-reference-and-versions.js';
import { runRoundRobinLeaderboard, compareBotVersions } from './leaderboard-and-version-compare.js';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const q = new URLSearchParams(location.search);
const state = { screen: q.get('shot') || 'arena', botA: q.get('a') || 'Taktik v2', botB: q.get('b') || 'Sprint', seed: q.get('seed') || 'lantern-42', step: +(q.get('step') || 13), playing: false, timer: null, imported: null };
const SCREENS = [['arena', '⚔ Arena'], ['replay', '⏪ Replay'], ['leaderboard', '🏆 Leaderboard'], ['compare', '🔀 Compare versions'], ['developer', '🛠 Developer']];
function currentLog() { return state.imported || runDuel(botByName(state.botA), botByName(state.botB), state.seed); }
function flat(log) { return log.legs.flatMap(l => l.entries); }
function seedBar(log) { return `<div class="seedbar"><div><label>Seed</label><div class="big">${esc(log.seed)}</div></div><div><label>Duel-log hash</label><div class="big">#${log.hash.slice(0, 12)}</div></div><div class="muted">Same seed + same bots = same log, every time.<br>${esc(log.botA)} vs ${esc(log.botB)} · totals <b>${log.totals[log.botA]} – ${log.totals[log.botB]}</b> · ${log.winner ? '🏆 ' + esc(log.winner) : 'draw'}</div></div>`; }
function botCard(name, bid, valid, cap, score, seat, won) {
  const bot = botByName(name);
  return `<div class="card" style="border-top:6px solid ${bot.color}"><div class="muted">SEAT ${seat}${seat === 'A' ? ' · wins ties' : ''}</div><div class="botname" style="color:${bot.color}">${esc(name)} ${won ? '👑' : ''}</div><div class="tag">${esc(bot.tagline)}</div>
  <div class="bid">${bid == null ? 'PASS' : bid}</div><div class="small">${bid == null ? 'no bid submitted' : valid ? '✅ valid sealed bid' : '❌ invalid (≤ cost, > ceiling, or no capacity)'}</div>
  <p class="small">Capacity left <b>${cap} / 24</b></p><div class="bar"><i style="width:${cap / 24 * 100}%"></i></div>
  <p class="score">Score ${score}</p></div>`;
}
function duelView(mode) {
  const log = currentLog(), entries = flat(log);
  state.step = Math.max(0, Math.min(59, state.step));
  const e = entries[state.step];
  const pips = entries.map((x, i) => `<div class="pip ${i === state.step ? 'cur' : ''} ${x.winner === 'A' ? 'a' : x.winner === 'B' ? 'b' : 'none'}" title="Leg ${x.leg} order ${x.index}">${x.index}</div>`).join('');
  const rows = entries.slice(Math.max(0, state.step - 4), state.step + 5).map(x => `<tr class="${x === e ? 'cur' : ''}"><td>L${x.leg} #${x.index}</td><td>size ${x.size} · ceil ${x.ceiling} · cost ${x.cost}</td><td>${esc(x.seatA)}: ${x.bidA ?? 'pass'}</td><td>${esc(x.seatB)}: ${x.bidB ?? 'pass'}</td><td class="win">${x.winnerName ? esc(x.winnerName) + ' +' + x.profit : 'unfilled'}</td></tr>`).join('');
  return `${seedBar(log)}
  <div class="controls">
    <label>Bot A <select id="botA">${REFERENCE_BOTS.map(b => `<option ${b.name === state.botA ? 'selected' : ''}>${b.name}</option>`).join('')}</select></label>
    <label>Bot B <select id="botB">${REFERENCE_BOTS.map(b => `<option ${b.name === state.botB ? 'selected' : ''}>${b.name}</option>`).join('')}</select></label>
    <label>Seed <input id="seed" value="${esc(state.seed)}" size="12"></label><button id="newduel">↻ New duel</button>
    <button id="back">⏮ Step back</button><button id="play">${state.playing ? '⏸ Pause' : '▶ Play'}</button><button id="fwd">Step forward ⏭</button>
    <span class="muted">Leg ${e.leg} of 2 ${e.leg === 2 ? '(seats swapped)' : ''} · order ${e.index} of 30</span></div>
  <div class="grid">${botCard(e.seatA, e.bidA, e.bidAValid, e.capacityAfter.A, e.scoreAfter.A, 'A', e.winner === 'A')}
    <div class="card orderbox"><div class="muted">DELIVERY ORDER #${e.index}</div><div class="size">📦 × ${e.size}</div>
    <p>needs <b>${e.size} capacity</b><br>ceiling <b>${e.ceiling}</b> · cost <b>${e.cost}</b> (3 × ${e.size})<br>valid bid: ${e.cost + 1}–${e.ceiling}</p>
    <div class="why">${esc(e.why)}</div><div class="pips">${pips}</div><div class="small muted">🟧 Seat A won · 🟦 Seat B won · 🟪 unfilled</div></div>
    ${botCard(e.seatB, e.bidB, e.bidBValid, e.capacityAfter.B, e.scoreAfter.B, 'B', e.winner === 'B')}</div>
  <div class="card" style="margin-top:14px"><h3>${mode === 'replay' ? '⏪ Replay — step through every order; the green box says why it was won or lost' : 'Order log (live)'}</h3>
  <table><tr><th>Order</th><th>Terms</th><th>Seat A bid</th><th>Seat B bid</th><th>Result</th></tr>${rows}</table></div>`;
}
function leaderboardView() {
  const { rows, duels } = runRoundRobinLeaderboard(REFERENCE_BOTS, 'league-' + state.seed);
  return `<div class="card"><h2>🏆 Leaderboard — round-robin, every pair in both seat orders</h2>
  <p class="muted">${duels.length} duels (each duel = 2 legs, seats swapped) · 3 pts a win, 1 a draw · seed base “league-${esc(state.seed)}” — rerun it, the table never changes.</p>
  <table><tr><th>#</th><th>Bot</th><th>Played</th><th>W</th><th>D</th><th>L</th><th>League points</th><th>Avg score</th></tr>
  ${rows.map((r, i) => `<tr><td>${i + 1}</td><td class="win" style="color:${r.color}">${i === 0 ? '👑 ' : ''}${esc(r.name)}</td><td>${r.played}</td><td>${r.wins}</td><td>${r.draws}</td><td>${r.losses}</td><td class="kpi" style="font-size:20px">${r.points}</td><td>${r.averageScore}</td></tr>`).join('')}</table></div>`;
}
function compareView() {
  const x = botByName('Taktik v1'), y = botByName('Taktik v2');
  const opps = [botByName('Sprint'), botByName('Marge'), botByName('Zufall-fix')];
  const seeds = ['cmp-1', 'cmp-2', 'cmp-3'];
  const c = compareBotVersions(x, y, opps, seeds);
  return `<div class="card"><h2>🔀 Version comparison — Taktik v1 (X) vs Taktik v2 (Y)</h2>
  <p class="muted">Same three opponents (Sprint, Marge, Zufall-fix), same seeds (${seeds.join(', ')}), identical order sequences. Only the bot version changes.</p>
  <div class="two"><div class="card"><div class="muted">X · Taktik v1 total</div><div class="kpi" style="color:${x.color}">${c.xTotal}</div><div class="small">${c.xWins} duel wins</div></div>
  <div class="card"><div class="muted">Y · Taktik v2 total</div><div class="kpi" style="color:${y.color}">${c.yTotal}</div><div class="small">${c.yWins} duel wins · difference <b class="win">${c.diff >= 0 ? '+' : ''}${c.diff} for v2</b></div></div></div>
  <table><tr><th>Opponent</th><th>Seed</th><th>v1 score (opp)</th><th>v2 score (opp)</th><th>Δ v2−v1</th></tr>
  ${c.runs.map(r => `<tr><td>${esc(r.opponent)}</td><td>${r.seed}</td><td>${r.xScore} (${r.xOpp})</td><td>${r.yScore} (${r.yOpp})</td><td class="win">${r.diff >= 0 ? '+' : ''}${r.diff}</td></tr>`).join('')}</table>
  <h3>Orders where the result changed (${c.changedOrders.length})</h3>
  <table><tr><th>Vs</th><th>Seed</th><th>Leg/order</th><th>Terms</th><th>v1</th><th>v2</th></tr>
  ${c.changedOrders.slice(0, 12).map(o => `<tr><td>${esc(o.opponent)}</td><td>${o.seed}</td><td>L${o.leg} #${o.order}</td><td>size ${o.size} · ceil ${o.ceiling}</td><td>${o.x}</td><td>${o.y}</td></tr>`).join('')}</table>
  <p class="small muted">🛠 Developer: a bot is <code>bid(visibleState) → integer | null</code> — full interface, JSON log export/import on the Developer tab. Exported logs carry seed + hash and re-import into Replay.</p></div>`;
}
function developerView() {
  const log = currentLog();
  return `<div class="two"><div class="card"><h2>🛠 Bot interface</h2>
  <p>A bot is a JavaScript function that receives only the visible state and returns a bid or pass. It never sees the rival's bid.</p>
  <pre>// bid(visibleState) -> integer bid | null (pass)
// visibleState = { orderIndex, ordersLeft, size,
//   ceiling, cost, capacityLeft, myScore, seat, rng }
// Valid: cost &lt; bid &lt;= ceiling, capacityLeft &gt;= size.
// Lowest valid bid wins; Seat A wins ties (fixed).
export const myBot = {
  name: 'MyBot', tagline: '...', color: '#fff',
  bid: s =&gt; s.ceiling - s.cost &lt; 3 ? null
        : s.cost + 2,
};
// Add it to REFERENCE_BOTS in
// src/bots-reference-and-versions.js — it then
// appears in Arena, Leaderboard and Compare.</pre>
  <p class="small muted">Determinism: use <code>s.rng()</code> (seeded per duel) instead of Math.random(), like Zufall-fix, and your duels replay exactly.</p></div>
  <div class="card"><h2>⇅ Duel-log export / import (JSON)</h2>
  <p class="small">Seed <b>${esc(log.seed)}</b> · hash <b>#${log.hash.slice(0, 12)}</b> · ${esc(log.botA)} vs ${esc(log.botB)}</p>
  <textarea id="logjson">${esc(exportDuelLogJson(log))}</textarea>
  <div class="controls"><button id="download">⬇ Download log JSON</button><button id="import">⬆ Import pasted log → Replay</button><span id="msg" class="small"></span></div>
  <p class="small muted">Import verifies the log hash, then opens it in Replay step by step — a loss you can re-watch move by move.</p></div></div>`;
}
function render() {
  $('#tabs').innerHTML = SCREENS.map(([k, label]) => `<button class="tab ${state.screen === k ? 'on' : ''}" data-s="${k}">${label}</button>`).join('');
  document.querySelectorAll('.tab').forEach(b => b.onclick = () => { state.screen = b.dataset.s; stop(); render(); });
  $('#app').innerHTML = state.screen === 'leaderboard' ? leaderboardView() : state.screen === 'compare' ? compareView() : state.screen === 'developer' ? developerView() : duelView(state.screen);
  const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
  on('#fwd', () => { state.step++; render(); }); on('#back', () => { state.step--; render(); });
  on('#play', () => state.playing ? stop() : play());
  on('#newduel', () => { state.botA = $('#botA').value; state.botB = $('#botB').value; state.seed = $('#seed').value || 'lantern-42'; state.imported = null; state.step = 0; render(); });
  on('#download', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('#logjson').value], { type: 'application/json' })); a.download = 'botarena-duel-log.json'; a.click(); });
  on('#import', () => { try { state.imported = importDuelLogJson($('#logjson').value); state.screen = 'replay'; state.step = 0; render(); } catch (err) { $('#msg').textContent = '❌ ' + err.message; } });
}
function play() { state.playing = true; render(); state.timer = setInterval(() => { if (state.step >= 59) return stop(); state.step++; render(); }, 900); }
function stop() { state.playing = false; clearInterval(state.timer); if (state.screen === 'arena' || state.screen === 'replay') render(); }
render();

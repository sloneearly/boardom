// How doubles looks on the TV (the rules are in pairs.js and game.js): one row for two blobs on the scoreboard, the strip
// under the board while a pair decides, markers on the floor for where this cut of the pot puts them, and the podium.
import { gnow, SPEED, opts } from './game.js?v=12221854';
import { ctx, t, S, INK, CREAM, PAPER, wobRect, fillStroke, txt, txtFit, panel, quiet, drawBlob, drawSoup, playerById, charById } from './draw.js?v=12221854';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const col = (p) => charById(p.char).color;
export const pairs = () => (S.b && S.b.pairs) || null;
export const pairWith = (pid) => { const q = pairs(); return (q && q.find((x) => x.ids.includes(pid))) || null; };
export const mates = (x) => x.ids.map(playerById).filter(Boolean);
export const sideName = (p) => { const x = pairWith(p.id); return x ? mates(x).map((q) => q.name).join(' & ') : p.name; };
// One player for every row of the scoreboard, every line of the graph and every step of the podium.
export const sides = (ps) => { const q = pairs(); return q ? q.map((x) => mates(x)[0]).filter((p) => p && ps.includes(p)) : ps; };
const coin = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fillStroke('#f0c22a', 2); };
// Two blobs side by side, the first one in front.
export function duo(x, y, s, a, b, o = {}) { if (b) drawBlob(x + s * 0.42, y - s * 0.06, s * 0.92, b.char, o); drawBlob(x - (b ? s * 0.42 : 0), y, s, a.char, o); }

// ---------------------------------------------------------------- the scoreboard
export function drawPairRow(p, box, o) {
  const { x, y, w, h } = box, x2 = pairWith(p.id), two = mates(x2), k = Math.min(1, h / 96), y2 = y + h * 0.77;
  panel(x, y, w, h, o.cur ? '#fff3a8' : CREAM, 30 + o.i);
  ctx.fillStyle = x2.color; ctx.fillRect(x + 5, y + 6, 8, h - 12);
  two.slice().reverse().forEach((q, j) => { const i = two.length - 1 - j; drawBlob(x + 44 + i * 44, y + h * (0.56 - i * 0.05), 44 * k * o.bump(q), q.char, { hop: o.curId === q.id || q.asking, alpha: q.connected ? 1 : 0.45 }); });
  two.forEach((q, i) => {
    const ny = y + h * (0.2 + i * 0.23), here = o.curId === q.id; if (here) { ctx.beginPath(); ctx.moveTo(x + 116, ny - 7); ctx.lineTo(x + 127, ny); ctx.lineTo(x + 116, ny + 7); ctx.closePath(); fillStroke(col(q), 2.5); }
    txtFit(q.name, x + 132, ny, 128, 20, !q.connected ? '#9a7a60' : q.bot ? '#6a3fb0' : INK);
    if (q.badge && !o.hide) quiet(() => o.star(x + 24, y + 15 + i * 22, 9));
  });
  if (o.hide) { txt('? ? ?', x + 28, y2, 19, '#a08a68'); return; }
  drawSoup(x + 40, y2, 22, false); txtFit('x' + p.soups, x + 55, y2, 46, 24 * o.bumpS, INK);
  coin(x + 118, y2, 10); txt(String(o.coins), x + 134, y2, 24 * o.bumpC, INK);
  two.flatMap((q) => (q.items || []).slice(0, 2)).forEach((it, i) => { const ix = x + 178 + i * 27; wobRect(ix, y2 - 10, 25, 20, 300 + o.i * 5 + i, 1); fillStroke('#9af0e0', 2); quiet(() => { ctx.save(); ctx.translate(ix + 12.5, y2); ctx.scale(0.72, 0.72); if (o.icons[it]) o.icons[it](); ctx.restore(); }); });
  if (o.own) quiet(() => o.machine(x + w - 16, y + h * 0.43 + 10, 20, x2.color, o.own));
  if (o.ranked) txt('#' + p.place, x + w - 12, y + h * 0.2, 21, p.place === 1 ? '#d9463b' : '#8e4a24', 'right');
}

// ---------------------------------------------------------------- the strip: who has rolled, what is in the pot, who gets it
const face = (v, x, y, s) => { wobRect(x - s / 2, y - s / 2, s, s, 760, 1.2); fillStroke('#fffaf0', 4); if (v) txt(String(v), x, y + 2, s * 0.62, '#d9463b', 'center'); else for (const [a, b] of [[-0.22, -0.22], [0.22, 0.22], [0, 0]]) { ctx.beginPath(); ctx.arc(x + a * s, y + b * s, s * 0.08, 0, 7); ctx.fillStyle = INK; ctx.fill(); } };
export const pairMenu = () => { const m = S.menu; return m && m.pair && S.phase === 'board' ? m : null; };
let lastSec = null;
export function drawPairStrip(tick) {
  const m = pairMenu(); if (!m) { lastSec = null; return false; }
  const two = m.pair.map(playerById).filter(Boolean); if (!two.length) return false;
  const n = m.secs ? Math.max(0, Math.ceil((m.end - gnow()) / SPEED / 1000)) : null, warn = m.total != null ? 5 : 10, hot = n != null && n <= warn;
  if (hot && n !== lastSec && !S.paused) tick(); lastSec = n;
  panel(20, 602, 890, 106, hot ? '#ffe1da' : PAPER, 761);
  const plan = S.b.plan || {}, done = m.rolled || {};
  if (m.total == null) { // still in the menu
    two.forEach((p, i) => {
      const x = 74 + i * 330, v = (plan[p.id] || {}).vals, on = done[p.id];
      quiet(() => drawBlob(x, 690, 58, p.char, { hop: !on })); txtFit(p.name, x + 42, 632, 170, 24, INK);
      const d = p.toSoup; txtFit(on ? 'ROLLED' : d == null || d > 90 ? 'NO SOUP OUT' : `SOUP IN ${d}`, x + 42, 658, 170, 17, on ? '#2f7a3a' : '#8e4a24');
      (p.items || []).slice(0, 2).forEach((it, k) => { wobRect(x + 42 + k * 40, 674, 36, 22, 770 + i * 3 + k, 1); fillStroke('#9af0e0', 2); quiet(() => { ctx.save(); ctx.translate(x + 60 + k * 40, 685); if (ICONS[it]) ICONS[it](); ctx.restore(); }); });
      quiet(() => { const j = on || opts.calm ? 0 : Math.sin(t * 9 + i) * 2; face(on && v ? v.reduce((a, b) => a + b, 0) : 0, x + 250, 655 + j, 54); });
    });
    txt('+', 366, 655, 34, '#8e4a24', 'center');
    const price = S.soupCost, p = two[0]; quiet(() => { drawSoup(706, 640, 28, false); coin(706, 676, 11); }); txt('x' + p.soups, 728, 641, 24, INK); txt(String(p.coins), 728, 677, 24, p.coins >= price ? '#2f7a3a' : INK);
  } else { // cutting it
    const [a, b] = two, k = m.cut, bump = 1 + 0.12 * Math.exp(-Math.max(0, gnow() - m.at) / 90);
    [[a, k, 70], [b, m.total - k, 790]].forEach(([p, v, x], i) => { if (!p) return;
      quiet(() => drawBlob(x, 692, 62, p.char, { hop: v > 0, mood: v ? '' : 'sad' })); const tx = i ? x - 46 : x + 46, al = i ? 'right' : 'left';
      txtFit(p.name, tx, 628, 150, 20, INK, al); txt(String(v), tx, 666, 46 * (v ? bump : 1), v ? col(p) === '#ffffff' ? INK : '#b8221a' : '#a08a68', al); txt(m.yes[p.id] ? 'YES' : v === 1 ? 'STEP' : 'STEPS', tx + (i ? -1 : 1) * (v > 9 ? 62 : 36), 672, 17, m.yes[p.id] ? '#2f7a3a' : '#8e4a24', al); });
    const x0 = 246, w = 372, sw = w / m.total; quiet(() => { wobRect(x0 - 5, 640, w + 10, 42, 762, 1); fillStroke(INK, 3); for (let i = 0; i < m.total; i++) { ctx.fillStyle = col(i < k ? a : b); ctx.fillRect(x0 + i * sw + 1.5, 645, sw - 3, 32); } });
    txt(`${m.total} STEPS IN THE POT`, x0 + w / 2, 624, 18, '#8e4a24', 'center');
  }
  if (n != null) txt(String(n), 872, 656, hot ? 52 : 42, hot ? '#b8221a' : INK, 'center'); if (n != null) txt('SEC', 872, 692, 14, '#8e4a24', 'center');
  return true;
}
let ICONS = {}; export const setPairIcons = (o) => { ICONS = o; };

// ---------------------------------------------------------------- on the floor: whose turn it is, and where this cut would put them
export function drawPairMarks(nodeAt, tokenAt) {
  const m = pairMenu(); if (!m || S.scene || S.focus) return; const two = m.pair.map(playerById).filter(Boolean);
  quiet(() => {
    if (m.total != null && m.ends) two.forEach((p, i) => { const steps = i ? m.total - m.cut : m.cut; if (!steps) return;
      for (const id of m.ends[i][steps] || []) { const [x, y] = nodeAt(id), r = 23 + Math.sin(t * 6 + i * 2) * 2.5; for (const [lw, c] of [[10, INK], [5, col(p)]]) { ctx.beginPath(); ctx.ellipse(x, y, r + 5, (r + 5) * 0.6, 0, 0, 7); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); }
        const fy = y - 34 - (i ? 10 : 0); ctx.beginPath(); ctx.moveTo(x - 6, fy + 12); ctx.lineTo(x, fy + 24); ctx.lineTo(x + 6, fy + 12); ctx.closePath(); fillStroke(PAPER, 3); wobRect(x - 17, fy - 15, 34, 29, 780 + i, 1); fillStroke(PAPER, 3, INK); ctx.fillStyle = col(p); ctx.fillRect(x - 14, fy + 7, 28, 4); txt(String(steps), x, fy - 3, 19, INK, 'center'); } });
    two.forEach((p, i) => { const [x, y] = tokenAt(p), near = two[1] && i ? Math.hypot(tokenAt(two[0])[0] - x, tokenAt(two[0])[1] - y) < 70 : false, by = y - 66 - (near ? 32 : 0) + (opts.calm ? 0 : Math.sin(t * 5 + i) * 3), w = p.name.length * 11 + 22, tx = clamp(x, w / 2 + 6, 919 - w / 2);
      ctx.beginPath(); ctx.moveTo(x - 7, by + 13); ctx.lineTo(x, by + 25); ctx.lineTo(x + 7, by + 13); ctx.closePath(); fillStroke(col(p), 3); wobRect(tx - w / 2, by - 15, w, 30, 790 + i, 1); fillStroke(PAPER, 4); ctx.fillStyle = col(p); ctx.fillRect(tx - w / 2 + 3, by + 9, w - 6, 4); txtFit(p.name, tx, by - 1, w - 12, 18, INK, 'center'); });
  });
}

// ---------------------------------------------------------------- the lobby
// Under a player's card: who they are with, or who they are waiting for.
export function lobbyTag(p, x, y) {
  if (!opts.pairs || S.mode === 'free') return;
  const q = playerById(p.wish), back = q && (q.bot ? !S.players.some((r) => r !== p && r.wish === q.id && S.players.indexOf(r) < S.players.indexOf(p)) : q.wish === p.id), asked = p.bot && S.players.find((r) => r.wish === p.id);
  const yes = back || asked, text = back ? `WITH ${q.name}` : asked ? `WITH ${asked.name}` : q ? `ASKS ${q.name}` : ''; if (!text) return;
  quiet(() => { wobRect(x - 84, y - 11, 168, 23, 795, 1); fillStroke(yes ? '#5bb04a' : '#ffe08a', 3); }); txtFit(text, x, y + 1, 156, 15, yes ? '#fff' : INK, 'center');
}

// ---------------------------------------------------------------- the end of a minigame and the end of the show
// A pair's two payouts, added up. Best pair first.
export function pairResults(rs) {
  const q = pairs(); if (!q) return null; const of = (id) => rs.find((r) => r.pid === id), list = q.map((x) => ({ x, two: mates(x), rs: x.ids.map(of).filter(Boolean) })).filter((g) => g.rs.length);
  return list.map((g) => ({ ...g, sum: g.rs.reduce((n, r) => n + r.delta, 0) })).sort((a, b) => b.sum - a.sum);
}
export function drawPairResults(list, top, step, paid, tops) {
  list.forEach((g, i) => {
    const y = top + i * step + step / 2, s = Math.min(46, step * 0.6);
    ctx.fillStyle = g.x.color; ctx.fillRect(122, y - step / 2 + 5, 8, step - 10);
    g.rs.forEach((r, k) => { const p = playerById(r.pid), x = 172 + k * 262; if (!p) return; drawBlob(x, y + s * 0.42, s, p.char, { hop: tops.includes(p.id) }); txtFit(p.name, x + s * 0.72, y - 11, 170, 21, INK); txtFit([r.label, (r.delta >= 0 ? '+' : '') + r.delta].filter(Boolean).join('   '), x + s * 0.72, y + 14, 180, 16, '#8e4a24'); });
    txt((g.sum >= 0 ? '+' : '') + g.sum, 812, y, 32, !paid ? '#b09a7a' : g.sum > 0 ? '#2faa4a' : g.sum < 0 ? '#d9463b' : '#8e4a24', 'right');
  });
}

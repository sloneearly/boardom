// BLACK MARKET on the TV: an alley behind the studio at night. Every trader stands at a crate. Over each head is the
// number they are offering, and under each one nine lamps: how many of one kind they hold. Nobody's goods are shown
// until the bell. Cards fly, face down, between the two who trade.
import { MARKET } from './market.js?v=12250954';
import { GOODS, goodIcon } from './market_art.js?v=12250954';
import { ctx, t, S, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, txtFit, wobText, drawBlob, drawZimblort, quiet, charById, still } from './draw.js?v=12250954';
import { full, events, actor, react, spark, pop, pow, ring, drawFx, slam, drawSlam, sky, glow, spot, vignette, crate, marquee, shake, clamp, lerp, ease } from './show.js?v=12250954';

const BX = 475, BY = 392;
const mems = new WeakMap();
const memOf = (d) => { let m = mems.get(d); if (!m) { m = { fly: [], bellAt: -9, dealAt: -9, offerAt: {}, openAt: -9 }; mems.set(d, m); } return m; };
// the front half of the ring stands a little wider than the back half: with 8 traders the two on each side stood
// one behind the other, and the front one's head covered the name on the back one's crate
const seat = (i, n) => { const a = Math.PI * (0.5 + (i + 0.5) / n * 2), rx = 350 * (Math.sin(a) > 0 ? 1.15 : 0.85), ry = 120; return [BX + Math.cos(a) * rx, BY + 46 + Math.sin(a) * ry]; };

function alley() {
  const flick = hash(Math.floor(t * 9), 3) > 0.85, lamp = (x) => Math.sin(t * 0.7 + x) > -0.6, home = Math.floor(t * 0.4) % 5 === 0; // one letter of the sign will not stay lit
  still('alley' + flick, `${lamp(150)}|${lamp(740)}|${home}`, 0, 0, 1280, 720, () => {
  sky(0, 720, ['#1a1030', '#2a1b52', '#3a2a4a']);
  // brick, a fire escape, a door with a slot, puddles
  ctx.fillStyle = '#4a2f4a'; ctx.fillRect(0, 60, 1280, 300);
  ctx.fillStyle = 'rgba(20,8,30,.3)'; for (let r = 0; r < 10; r++) for (let c = 0; c < 22; c++) ctx.fillRect(c * 62 + (r % 2) * 31, 70 + r * 30, 56, 3);
  ctx.fillStyle = '#17121f'; ctx.fillRect(0, 0, 1280, 62);
  for (const [x, on] of [[150, 1], [420, 0], [740, 1]]) { ctx.fillStyle = on ? (lamp(x) ? '#ffe08a' : '#3a2a4a') : '#2a1b3a'; ctx.fillRect(x, 96, 54, 70); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(x, 96, 54, 70); ctx.beginPath(); ctx.moveTo(x + 27, 96); ctx.lineTo(x + 27, 166); ctx.stroke(); }
  ctx.fillStyle = '#3b2a1a'; ctx.fillRect(600, 190, 90, 170); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(600, 190, 90, 170); ctx.fillStyle = home ? '#ffe08a' : '#17121f'; ctx.fillRect(622, 226, 46, 12);
  // the sign: neon, and one letter that will not stay lit
  ctx.font = '46px VCR, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [s, y, c] of [['BLACK', 118, '#ff5aa8'], ['MARKET', 170, '#7dff8a']]) { ctx.shadowColor = c; ctx.shadowBlur = 24; ctx.fillStyle = c; [...s].forEach((ch, i) => { ctx.globalAlpha = flick && i === 2 ? 0.25 : 1; ctx.fillText(ch, 1010 + (i - (s.length - 1) / 2) * 34, y); }); }
  ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
  const fg = ctx.createLinearGradient(0, 360, 0, 720); fg.addColorStop(0, '#3a3050'); fg.addColorStop(1, '#221a36'); ctx.fillStyle = fg; ctx.fillRect(0, 360, 1280, 360);
  ctx.fillStyle = INK; ctx.fillRect(0, 356, 1280, 6);
  for (const [x, y, w] of [[240, 640, 120], [930, 600, 90], [640, 690, 150]]) { ctx.fillStyle = 'rgba(255,90,168,.12)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.16, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(125,255,138,.1)'; ctx.beginPath(); ctx.ellipse(x + 20, y + 3, w * 0.6, w * 0.1, 0, 0, 7); ctx.fill(); }
  glow(640, 430, 380, '#ffe08a', 0.2);
  }, 1);
}

function cardBack(x, y, s, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); wobRect(-s * 0.36, -s * 0.5, s * 0.72, s, 44, 1); fillStroke('#8a5bd1', 3); ctx.strokeStyle = '#cdb8ee'; ctx.lineWidth = 2; ctx.strokeRect(-s * 0.24, -s * 0.38, s * 0.48, s * 0.76); ctx.restore(); }

export function drawMarket(d, ps) {
  if (!d.pl) return;
  const m = memOf(d), n = ps.length, pos = Object.fromEntries(ps.map((p, i) => [p.id, seat(i, n)]));
  events(d, {
    deal() { m.dealAt = t; },
    open() { m.openAt = t; slam('TRADE!', { color: '#7dff8a', size: 96, y: 250, life: 1.1 }); },
    offer(e) { m.offerAt[e.pid] = t; },
    trade(e) { const a = pos[e.a], b = pos[e.b]; if (!a || !b) return; for (let i = 0; i < e.k; i++) { m.fly.push({ a, b, at: t + i * 0.07 }); m.fly.push({ a: b, b: a, at: t + i * 0.07 }); } if (m.fly.length > 40) m.fly.splice(0, m.fly.length - 40); for (const q of [a, b]) spark('star', q[0], q[1] - 70, 5, { speed: 200, life: 0.5, size: 6 }); react('mk' + e.a, 'smug', 0.9); react('mk' + e.b, 'smug', 0.9); },
    bell(e) { m.bellAt = t; shake(0.6); ring(BX, BY - 60, 150, '#ffe08a'); ring(BX, BY - 60, 240, '#ffe08a'); if (e.pid) { slam('SOLD!', { color: '#ffe08a', size: 120, y: 240, life: 1.5 }); spark('confetti', BX, 260, 50, { speed: 520, life: 1.2 }); } else slam('TIME!', { color: '#ff9a8a', size: 100, y: 240, life: 1.3 }); },
  });
  full(alley);
  const bell = d.phase === 'bell' ? d.bell : null;
  // the price board: what nine of each is worth this round
  { const nk = d.kinds.length, cw2 = Math.min(104, 800 / nk), x0 = 475 - (nk * cw2) / 2;
    quiet(() => { wobRect(x0 - 96, 612, nk * cw2 + 104, 36, 10, 2); fillStroke('#2f5d46', 5); });
    txt('NINE PAY', x0 - 48, 631, 14, '#ffe08a', 'center');
    d.kinds.forEach((k, i) => { const x = x0 + i * cw2 + 20; quiet(() => goodIcon(ctx, k, x, 630, 24)); txt(String(d.vals[k] || '-'), x + 20, 631, 18, '#fff4d6'); }); }
  quiet(() => { wobRect(14, 108, 170, 30, 11, 1.5); fillStroke('#17121f', 4); }); txt(d.lobby ? 'PRACTICE' : `ROUND ${d.round} OF ${d.rounds}`, 99, 124, 15, '#ffe08a', 'center');
  // the bell, on a post in the middle
  quiet(() => {
    const sw = t - m.bellAt < 1.6 ? Math.sin((t - m.bellAt) * 22) * 0.5 * (1 - (t - m.bellAt) / 1.6) : Math.sin(t * 1.2) * 0.03;
    ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.beginPath(); ctx.ellipse(BX, BY + 40, 60, 12, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(BX, BY + 38); ctx.lineTo(BX, BY - 110); ctx.stroke(); ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(BX - 40, BY - 108); ctx.lineTo(BX + 40, BY - 108); ctx.stroke();
    ctx.save(); ctx.translate(BX + 30, BY - 106); ctx.rotate(sw); ctx.beginPath(); ctx.moveTo(-24, 50); ctx.quadraticCurveTo(-22, 8, 0, 6); ctx.quadraticCurveTo(22, 8, 24, 50); ctx.closePath(); fillStroke('#f0c22a', 5); ctx.beginPath(); ctx.arc(0, 54, 7, 0, 7); fillStroke('#8a5a3a', 3.5); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-12, 16, 5, 22); ctx.restore();
  });
  if (d.phase === 'trade' && !d.lobby) { const s = Math.ceil(d.left / 1000); txt(String(s), BX - 34, BY - 50, 34, s <= 10 ? '#ff9a8a' : '#fff4d6', 'center', 6); }
  // the traders, back row first
  const order = ps.slice().sort((a, b) => pos[a.id][1] - pos[b.id][1]);
  for (const p of order) {
    const [x, y] = pos[p.id], s = d.pl[p.id], off = d.offers[p.id], res = bell && bell.res[p.id], won = bell && bell.pid === p.id;
    quiet(() => {
      actor('mk' + p.id, x, y - 30 - (won ? Math.abs(Math.sin(t * 8)) * 18 : 0), 78, p.char, { still: true, lean: 0, mood: res ? (won ? 'cheer' : res.add < 0 ? 'ko' : res.add > 0 ? 'happy' : 'sad') : off ? 'effort' : s.best >= 7 ? 'smug' : '', look: [clamp((BX - x) / 200, -1, 1), 0.2] });
      crate(x - 46, y - 34, 92, 40, '#c98a4a', ps.indexOf(p));
      // nine lamps: how close this trader is
      const hot = s.best >= 8 && Math.floor(t * 6) % 2; still('lamps' + p.id + hot, s.best, x - 50, y + 6, 100, 20, () => { for (let i = 0; i < MARKET.SET; i++) { ctx.beginPath(); ctx.arc(x - 40 + i * 10, y + 16, 5, 0, 7); fillStroke(i < s.best ? (hot ? '#ff5a3a' : '#ffe08a') : '#3a2a4a', 2); } }, 1);
    });
    txtFit(p.name, x, y - 13, 86, 14, '#fff4d6', 'center', 4);
    if (off && d.phase === 'trade') { // the shout: a number
      const age = t - (m.offerAt[p.id] || 0), k = 1 + 0.35 * Math.exp(-age * 8) + Math.sin(t * 9 + x) * 0.03, bx = x + 4, by = y - 132;
      quiet(() => { ctx.save(); ctx.translate(bx, by); ctx.scale(k, k); wobPath(0, 0, 30, 26, 5 + off.k, 0.08, 14); fillStroke(PAPER, 4); ctx.beginPath(); ctx.moveTo(-8, 22); ctx.lineTo(-4, 40); ctx.lineTo(10, 22); ctx.closePath(); ctx.fillStyle = PAPER; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-8, 23); ctx.lineTo(-4, 40); ctx.lineTo(10, 23); ctx.stroke(); ctx.restore(); });
      txt(off.k + '!', bx, by + 2, 30 * k, INK, 'center');
    }
    if (res) { // the bell has gone: every hand is turned over
      const k = clamp((t - m.bellAt - 0.5) / 0.4);
      if (k > 0) { quiet(() => { ctx.globalAlpha = k; wobRect(x - 50, y - 160, 100, 44, 60, 1.5); fillStroke(won ? '#ffe08a' : PAPER, 4); goodIcon(ctx, res.kind, x - 26, y - 138, 30); if (res.z) drawZimblort(x + 54, y - 150, 34); if (res.t) goodIcon(ctx, 'T', x - 58, y - 150, 34); ctx.globalAlpha = 1; }); txt('x' + res.n, x + 16, y - 137, 22, INK, 'center'); txt((res.add >= 0 ? '+' : '') + res.add, x, y - 180, 26, res.add > 0 ? '#7dff8a' : res.add < 0 ? '#ff9a8a' : '#cdb8ee', 'center', 6); }
    }
  }
  // cards in the air
  quiet(() => { for (let i = m.fly.length - 1; i >= 0; i--) { const f = m.fly[i], k = (t - f.at) / 0.55; if (k >= 1) { m.fly.splice(i, 1); continue; } if (k < 0) continue; const e = ease.outCubic(k); cardBack(lerp(f.a[0], f.b[0], e), lerp(f.a[1], f.b[1], e) - 90 - Math.sin(k * Math.PI) * 90, 34, k * 7); } });
  // the deal: the deck bursts out from the bell
  if (t - m.dealAt < 1.6) quiet(() => { const k = (t - m.dealAt) / 1.6; ps.forEach((p, i) => { for (let j = 0; j < 4; j++) { const kk = clamp(k * 1.6 - j * 0.12 - i * 0.03); if (kk <= 0 || kk >= 1) continue; cardBack(lerp(BX, pos[p.id][0], ease.outCubic(kk)), lerp(BY - 60, pos[p.id][1] - 60, ease.outCubic(kk)) - Math.sin(kk * Math.PI) * 60, 30, kk * 9 + i); } }); });
  drawFx();
  marquee('BLACK MARKET', '#ffe08a');
  if (d.phase === 'trade') txt('SAME NUMBER? TAP THEM ON YOUR PHONE TO SWAP', 475, 124, 17, '#fff4d6', 'center', 5);
  if (bell && bell.zim && t - m.bellAt > 1) { const p = ps.find((q) => q.id === bell.zim); if (p) txt(`${p.name} was holding the Zimblort. -${MARKET.ZIM}`, 475, 124, 18, '#7dff8a', 'center', 5); }
  drawSlam();
}
export const MARKETDRAW = { market: drawMarket };

// BLOB ALLEY on the TV: a bowling alley after hours. The lane runs left to right, from above and a little behind.
// The bowler stands at the foul line, the pins waddle about the deck, and a monitor over the lane shows the view
// from behind the ball. A strike gets the full treatment.
import { ALLEY } from './alley.js?v=12212125';
import { bowlView } from './alley_view.js?v=12212125';
import { ctx, t, S, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, txtFit, wobText, drawBlob, quiet, charById } from './draw.js?v=12212125';
import { full, events, actor, react, spark, pop, pow, ring, drawFx, slam, drawSlam, sky, glow, spot, vignette, crt, marquee, shake, clamp, lerp, ease } from './show.js?v=12212125';

const { X0, X1, CY, HW, DX0, DX1, BR, PR, FOUL } = ALLEY;
const mems = new WeakMap();
const memOf = (d) => { let m = mems.get(d); if (!m) { m = { strikeAt: -9, countAt: -9, throwAt: -9, gutterAt: -9 }; mems.set(d, m); } return m; };

function hall(m) {
  sky(0, 720, ['#1a1030', '#2a1b52', '#1a1030']);
  // carpet with the pattern every bowling alley has
  for (let i = 0; i < 60; i++) { const x = hash(i, 1) * 1280, y = 120 + hash(i, 2) * 600, c = ['#ff5aa8', '#7dff8a', '#ffe08a', '#9ad6ff'][i % 4]; ctx.strokeStyle = c; ctx.globalAlpha = 0.16; ctx.lineWidth = 4; ctx.beginPath(); if (i % 3 === 0) ctx.arc(x, y, 12, 0, 7); else if (i % 3 === 1) { ctx.moveTo(x - 12, y); ctx.lineTo(x, y - 12); ctx.lineTo(x + 12, y); } else { ctx.moveTo(x - 10, y - 8); ctx.quadraticCurveTo(x, y + 10, x + 12, y - 6); } ctx.stroke(); }
  ctx.globalAlpha = 1;
  // the wall at the back: a row of neon and the sign
  ctx.fillStyle = '#17121f'; ctx.fillRect(0, 0, 1280, 150);
  for (let i = 0; i < 20; i++) { const on = (i + Math.floor(t * 3)) % 5 === 0 || t - m.strikeAt < 2.5; ctx.fillStyle = ['#ff5aa8', '#7dff8a', '#ffe08a', '#9ad6ff'][i % 4]; ctx.globalAlpha = on ? 1 : 0.35; ctx.fillRect(20 + i * 64, 132, 44, 8); } ctx.globalAlpha = 1;
}

function lane(d, m) {
  const y0 = CY - HW, y1 = CY + HW;
  quiet(() => {
    // the approach, the lane, the gutters, the pin deck and the machine behind it
    wobRect(X0 - 110, y0 - 34, 130, HW * 2 + 68, 3, 2); fillStroke('#c98a4a', 5);
    wobRect(X0, y0 - 24, X1 - X0, HW * 2 + 48, 4, 2); fillStroke('#2a2233', 5);
    wobRect(X0, y0, X1 - X0, HW * 2, 5, 1.5); fillStroke('#e0a860', 4);
    ctx.fillStyle = '#f0c078'; ctx.fillRect(DX0, y0 + 3, X1 - DX0 - 3, HW * 2 - 6);
    ctx.strokeStyle = 'rgba(120,70,30,.3)'; ctx.lineWidth = 2; for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(X0 + 4, y0 + i * HW / 4); ctx.lineTo(X1 - 4, y0 + i * HW / 4); ctx.stroke(); }
    ctx.fillStyle = '#8a5a3a'; for (let i = -2; i <= 2; i++) { const x = 330 + Math.abs(i) * 14, y = CY + i * 30; ctx.beginPath(); ctx.moveTo(x + 12, y); ctx.lineTo(x - 6, y - 6); ctx.lineTo(x - 6, y + 6); ctx.closePath(); ctx.fill(); }
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(FOUL + 40, CY + i * 24, 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = INK; ctx.fillRect(FOUL - 3, y0, 5, HW * 2);
    // light sliding down the polish
    const g = ctx.createLinearGradient(X0, 0, X1, 0), k = (t * 0.25) % 1; g.addColorStop(Math.max(0, k - 0.1), 'rgba(255,255,255,0)'); g.addColorStop(k, 'rgba(255,255,255,.16)'); g.addColorStop(Math.min(1, k + 0.1), 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(X0 + 4, y0 + 4, X1 - X0 - 8, HW * 2 - 8);
    wobRect(X1 - 6, y0 - 44, 76, HW * 2 + 88, 6, 2); fillStroke('#3a2166', 5);
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(X1 + 32, y0 - 20 + i * (HW * 2 + 40) / 4, 9, 0, 7); fillStroke(t - m.strikeAt < 2.5 ? ['#ff5aa8', '#7dff8a', '#ffe08a'][(i + Math.floor(t * 8)) % 3] : (i + Math.floor(t * 2)) % 2 ? '#ffe08a' : '#8a6a3a', 3); }
  });
}

function pin(d, q, ps, m) {
  const up = q.hop > 0 ? Math.sin((1 - q.hop / 0.6) * Math.PI) * 34 : 0, p = q.id ? ps.find((z) => z.id === q.id) : null;
  quiet(() => {
    ctx.fillStyle = 'rgba(20,8,30,.3)'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 3, 16 - up * 0.15, 6, 0, 0, 7); ctx.fill();
    if (p) {
      if (q.down) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.fly > 0 ? q.rot : 1.4); drawBlob(0, 12, 40, p.char, { mood: 'ko' }); ctx.restore(); }
      else { const b = d.ball, near = b && !b.gutter && b.x < q.x && q.x - b.x < 260 && Math.abs(b.y - q.y) < 70; actor('al' + p.id, q.x, q.y + 6 - up, 42, p.char, { mood: up > 0 ? 'shock' : near ? 'scared' : d.phase === 'settle' ? 'cheer' : 'worry', look: b ? [clamp((b.x - q.x) / 200, -1, 1), clamp((b.y - q.y) / 100, -1, 1)] : [-1, 0], sy: up > 0 ? 1.12 : 1, sx: up > 0 ? 0.92 : 1 }); if (!q.hopped && d.phase !== 'settle') { ctx.beginPath(); ctx.arc(q.x + 18, q.y - 38, 5, 0, 7); fillStroke('#9ad6ff', 2); } }
    } else {
      ctx.save(); ctx.translate(q.x, q.y); if (q.down) ctx.rotate(q.fly > 0 ? q.rot : 1.5); ctx.beginPath(); ctx.ellipse(0, -8, 9, 14, 0, 0, 7); fillStroke('#fffaf0', 3); ctx.beginPath(); ctx.arc(0, -27, 6, 0, 7); fillStroke('#fffaf0', 3); ctx.fillStyle = '#d9463b'; ctx.fillRect(-6, -22, 12, 3); ctx.restore();
    }
  });
}

export function drawAlley(d, ps) {
  if (!d.pins) return;
  const m = memOf(d), bowler = ps.find((p) => p.id === d.bowler), b = d.ball;
  events(d, {
    throw() { m.throwAt = t; },
    pin(e) { pow(e.x, e.y - 10, e.id ? 60 : 40, e.id ? '#ffe08a' : '#fffbe6'); spark('star', e.x, e.y - 10, 6, { speed: 320, life: 0.5, size: 7 }); shake(e.id ? 0.3 : 0.16); if (e.id) pop('DOWN!', e.x, e.y - 46, { size: 18, color: '#ff9a8a' }); },
    hop(e) { spark('dust', e.x, e.y, 4, { speed: 60, size: 4, life: 0.4 }); pop('HOP!', e.x, e.y - 50, { size: 15, color: '#9ad6ff', life: 0.6 }); },
    gutter(e) { m.gutterAt = t; pop('GUTTER', e.x, e.y - 30, { size: 22, color: '#ff9a8a' }); },
    count(e) { m.countAt = t; if (e.strike) { m.strikeAt = t; slam('STRIKE!', { color: '#ff5aa8', size: 150, y: 330, life: 2.2 }); shake(0.8); spark('confetti', 475, 240, 80, { speed: 620, life: 1.4 }); spark('star', 720, CY, 24, { speed: 480 }); } else if (!e.hits) slam('NOTHING!', { color: '#9ad6ff', size: 80, y: 250, life: 1.2 }); else slam(`${e.hits} DOWN`, { color: '#ffe08a', size: 80, y: 250, life: 1.2 }); },
  });
  full(() => hall(m));
  const K = 1.2, PX = 475, PY = 424, sx2 = (x) => PX + (x - PX) * K, sy2 = (y) => PY + (y - PY) * K; // everything on the lane is drawn a fifth bigger
  quiet(() => { ctx.save(); ctx.translate(PX, PY); ctx.scale(K, K); ctx.translate(-PX, -PY); });
  lane(d, m);
  // the bowler at the foul line, and the queue on the bench behind
  quiet(() => {
    const idx = ps.indexOf(bowler);
    ps.forEach((p, i) => { if (p === bowler || d.pins.some((q) => q.id === p.id)) return; drawBlob(40, CY - 60 + i * 30, 34, p.char, {}); });
    if (bowler) { const charge = d.phase === 'aim' && d.aim.hold ? d.aim.pow : 0, thrown = t - m.throwAt < 0.4, by = d.phase === 'aim' ? d.aim.y : CY;
      actor('albowl', FOUL - 44 + (thrown ? 16 : -charge * 14), by + 14, 62, bowler.char, { still: true, lean: 0, mood: thrown || charge > 0.3 ? 'effort' : d.phase === 'settle' ? (d.last && d.last.strike ? 'cheer' : d.last && !d.last.hits ? 'sad' : 'happy') : 'smug', look: [1, 0], rot: thrown ? 0.3 : -charge * 0.25, hop: d.phase === 'settle' && d.last && d.last.strike });
      txtFit(bowler.name, FOUL - 44, by + 34, 110, 14, '#fff4d6', 'center', 4);
      if (d.phase === 'aim') { // the ball in hand, the aim line, the power
        ctx.setLineDash([8, 10]); ctx.strokeStyle = 'rgba(255,244,214,.75)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(FOUL + 6, d.aim.y); ctx.lineTo(FOUL + 230, d.aim.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(FOUL - 10 - charge * 12, d.aim.y, BR * 0.8, 0, 7); fillStroke(charById(bowler.char).color, 4);
        wobRect(FOUL - 80, CY - HW - 62, 120, 16, 20, 1); fillStroke('rgba(20,8,30,.7)', 3); if (charge > 0.01) { wobRect(FOUL - 80, CY - HW - 62, 120 * charge, 16, 21, 1); fillStroke(charge > 0.8 ? '#ff5a3a' : '#ffe08a', 3); }
      }
    }
    for (const q of d.pins.slice().sort((a, c) => a.y - c.y)) pin(d, q, ps, m);
    if (b) { // the ball: a shadow, a streak, three holes going round
      ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 6, BR, BR * 0.5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = bowler ? charById(bowler.char).color : '#e86fa8'; ctx.globalAlpha = 0.45; ctx.lineWidth = BR * 1.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x - 14, b.y - b.vy * 0.03); ctx.lineTo(b.x - 70, b.y - b.vy * 0.18); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.arc(b.x, b.y - 4, BR, 0, 7); fillStroke(bowler ? charById(bowler.char).color : '#e86fa8', 4.5);
      ctx.fillStyle = INK; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(b.x + Math.cos(b.rot + i * 0.8) * 9, b.y - 4 + Math.sin(b.rot + i * 0.8) * 9, 3, 0, 7); ctx.fill(); }
      if (Math.abs(b.bend) > 0.2 && !b.gutter) { ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y - 4, BR + 7, b.bend > 0 ? 0.3 : -1.6, b.bend > 0 ? 1.6 : -0.3); ctx.stroke(); }
    }
  });
  drawFx();
  quiet(() => ctx.restore());
  // the monitor over the lane: the view from behind the ball
  const st = { ph: d.phase, aim: d.aim.y - CY, pow: d.aim.pow * 100, ball: b ? [b.x, b.y - CY] : null, pins: d.pins.map((q) => [q.x, q.y - CY, q.down ? 1 : 0, q.id ? ps.findIndex((z) => z.id === q.id) : -1, q.hop > 0 ? 1 : 0]), chars: ps.map((z) => z.char), no: d.ballNo, of: d.balls };
  crt(646, 98, 188, 106, (w, h) => bowlView(ctx, 0, 0, w, h, st, t * 1000, { ballColor: bowler ? charById(bowler.char).color : '#e86fa8' }), { label: bowler ? bowler.name + "'S VIEW" : '', live: 'BALL CAM', seed: 7, color: '#3a2166', antenna: false });
  // the score sheet: one box a player, like the sheet over a real lane
  const n = ps.length, bw = Math.min(110, 900 / n), sx = 475 - (n * bw) / 2;
  ps.forEach((p, i) => { const x = sx + i * bw, me = p.id === d.bowler; quiet(() => { wobRect(x + 2, 596, bw - 4, 48, 40 + i, 1.5); fillStroke(me ? '#ffb0d0' : PAPER, me ? 5 : 3.5); drawBlob(x + 20, 640, 30, p.char, {}); }); txtFit(p.name, x + 38, 610, bw - 44, 12, INK); txt(String((d.pts && d.pts[p.id]) || 0), x + bw - 12, 630, 22, INK, 'right'); });
  marquee('BLOB ALLEY', '#ff9ad0');
  quiet(() => { wobRect(110, 108, 300, 34, 60, 1.5); fillStroke('#17121f', 4); }); txt(d.lobby ? 'WARM UP' : `FRAME ${d.frame} OF ${d.frames}${d.balls > 1 ? '   BALL ' + d.ballNo + ' OF ' + d.balls : ''}`, 260, 126, 17, '#ffe08a', 'center');
  drawSlam();
}
export const ALLEYDRAW = { alley: drawAlley };

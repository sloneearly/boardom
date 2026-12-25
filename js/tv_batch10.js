// How production batch 7 looks on the TV: both races from above. Rules in batch10.js.
//   OFFICE CHAIR DOWNHILL: a corridor laid out round the lot, chairs, a wrecking ball. GETAWAY: the town at night, crews, cops.
import { CHAIRS, GETAWAY } from './batch10.js?v=12251415';
import { TRACK } from './track.js?v=12251415';
import { ctx, t, INK, PAPER, hash, wobRect, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, charById } from './draw.js?v=12251415';
import { full, events, actor, react, spark, pop, pow, drawFx, slam, drawSlam, sky, glow, marquee, tagAt, shake, clamp, lerp, scene, OX } from './show.js?v=12251415';
const mems = new WeakMap();
const memOf = (d, init) => { let m = mems.get(d); if (!m) { m = init(); mems.set(d, m); } return m; };
const col = (p) => charById(p.char).color, pts = TRACK.pts, HW = TRACK.HW, at = (i) => pts[((Math.round(i) % TRACK.N) + TRACK.N) % TRACK.N];
const road = () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
const ORD = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'];
const glideOf = (m, id, s) => { const o = m.g[id] || (m.g[id] = { x: s.x, y: s.y }); if (Math.hypot(s.x - o.x, s.y - o.y) > 120) { o.x = s.x; o.y = s.y; } o.x += (s.x - o.x) * 0.35; o.y += (s.y - o.y) * 0.35; return o; };
function tower(rows, title) { // the running order, down the left edge
  full(() => { quiet(() => { wobRect(14, 150, 136, 40 + rows.length * 46, 900, 2); fillStroke('#17121f', 5); }); ctx.font = '15px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe08a'; ctx.fillText(title, 82, 174);
    rows.forEach((r, i) => { const y = 190 + i * 46; quiet(() => { wobRect(22, y, 120, 40, 910 + i, 1); fillStroke(r.done ? '#7dff8a' : PAPER, 3); r.draw(48, y + 36); }); ctx.font = '13px VCR, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.fillText(ORD[i], 70, y + 16); ctx.font = '11px VCR, monospace'; ctx.fillText(r.sub, 70, y + 32); }); });
}
const gateBanner = (d, text) => { if (d.gate > 0) { wobText(text, 475, 300, 44, '#ffe08a', 9, 3, 800); wobText(String(Math.ceil(d.gate / 1000)), 475, 380, 80, '#fff4d6', 10, 4); } };

// ---------------------------------------------------------------- OFFICE CHAIR DOWNHILL
function drawChairs(d, ps) {
  if (!d.pl) return; const m = memOf(d, () => ({ g: {}, spin: 0 }));
  events(d, {
    ball(e) { pow(e.x, e.y, 110, '#ff8a3a', 'WHAM'); shake(0.6); spark('line', e.x, e.y, 14, { speed: 340, life: 0.6, color: '#c2ccd4' }); react('ch' + e.pid, 'dizzy', 1.6); },
    first(e) { slam('FIRST DOWN!', { size: 80, color: '#ffe08a', y: 200, life: 1.6 }); spark('confetti', 475, 200, 50, { speed: 500, life: 1.4 }); },
    home(e) { react('ch' + e.pid, 'cheer', 4); }, off() { slam('GO!', { size: 120, color: '#7dff8a', y: 330, life: 0.8 }); }, end() { },
  });
    scene('chairs lot', '', -OX, 0, 1280, 720, () => {
  full(() => { // the lot from above: tarmac, parking bays, a canteen in the middle of the loop
    sky(0, 720, ['#b9a8c9', '#a898ba']);
    for (let i = 0; i < 22; i++) { ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 3; ctx.strokeRect(20 + i * 58, 640, 50, 90); ctx.strokeRect(20 + i * 58, 96, 50, 40); }
    ctx.fillStyle = '#17121f'; ctx.fillRect(0, 0, 1280, 96);
  });
  quiet(() => {
    ctx.lineJoin = 'round'; road(); ctx.strokeStyle = INK; ctx.lineWidth = HW * 2 + 18; ctx.stroke(); road(); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = HW * 2 + 10; ctx.stroke(); road(); ctx.strokeStyle = '#8a8296'; ctx.lineWidth = HW * 2 - 2; ctx.stroke();
    road(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.setLineDash([16, 18]); ctx.stroke(); ctx.setLineDash([]);
    for (const k of TRACK.slicks) { const [x, y] = at(k); ctx.beginPath(); ctx.ellipse(x, y, 22, 14, 0.3, 0, 7); ctx.fillStyle = 'rgba(90,170,220,.7)'; ctx.fill(); tagAt('WET', x, y, 9, '#ffe08a'); }
    { const [x, y] = at(0), [x2, y2] = at(1), a = Math.atan2(y2 - y, x2 - x); ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? INK : '#fffaf0'; ctx.fillRect(-HW + i * (HW / 4), -6 + j * 6, HW / 4, 6); } ctx.restore(); }
    // inside the loop: the canteen, with Hosto at the door
    wobRect(330, 300, 290, 120, 940, 2); fillStroke('#f3e6c8', 6); ctx.fillStyle = '#d9463b'; ctx.fillRect(330, 300, 290, 26); ctx.font = '20px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fffaf0'; ctx.fillText('CANTEEN', 475, 320); for (let i = 0; i < 4; i++) { ctx.fillStyle = '#9ad6ff'; ctx.fillRect(350 + i * 68, 344, 46, 40); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(350 + i * 68, 344, 46, 40); } drawHosto(475, 440, 54, false);
  }); });
  quiet(() => { ctx.lineJoin = 'round';
    // the wrecking ball, and the crane arm it hangs from
    if (d.ball) { const b = d.ball; m.spin += 0.2; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(475, 362); ctx.lineTo(b.x, b.y - 10); ctx.stroke(); ctx.fillStyle = 'rgba(20,10,10,.3)'; ctx.beginPath(); ctx.ellipse(b.x + 6, b.y + 20, 30, 12, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(b.x, b.y, 28, 0, 7); fillStroke(b.hold ? '#6a6480' : '#3a3050', 6); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(b.x - 9 + Math.sin(m.spin) * 4, b.y - 9, 8, 0, 7); ctx.fill(); if (!b.hold) spark('dust', b.x, b.y + 16, 1, { speed: 60, size: 6, life: 0.5 }); }
    for (const p of ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y)) { const s = d.pl[p.id], g = glideOf(m, p.id, s);
      ctx.fillStyle = 'rgba(20,10,10,.25)'; ctx.beginPath(); ctx.ellipse(g.x, g.y + 12, 18, 7, 0, 0, 7); ctx.fill();
      for (let k = 0; k < 5; k++) { const a = s.h + (k / 5) * 6.283 + (s.spin > 0 ? t * 14 : 0); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(g.x, g.y + 8); ctx.lineTo(g.x + Math.cos(a) * 15, g.y + 8 + Math.sin(a) * 7); ctx.stroke(); }
      if (s.boost > 0) for (let k = 0; k < 3; k++) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(g.x - Math.cos(s.h) * (18 + k * 9), g.y - Math.sin(s.h) * (18 + k * 9) + (k - 1) * 6); ctx.lineTo(g.x - Math.cos(s.h) * (30 + k * 9), g.y - Math.sin(s.h) * (30 + k * 9) + (k - 1) * 6); ctx.stroke(); }
      actor('ch' + p.id, g.x, g.y + 8, 36, p.char, { still: true, lean: 0, mood: s.spin > 0 ? 'dizzy' : s.boost > 0 ? 'effort' : '', rot: s.spin > 0 ? t * 12 : 0, sy: s.boost > 0 ? 0.8 : 1 }); }
  });
  drawFx(); marquee('OFFICE CHAIR DOWNHILL', '#9ad6ff');
  const rows = d.order.map((id) => { const p = ps.find((q) => q.id === id), s = d.pl[id]; return { done: !!s.fin, sub: s.fin ? 'HOME' : `LAP ${clamp(s.lap, 1, d.laps)}/${d.laps}`, draw: (x, y) => drawBlob(x, y, 30, p.char, {}) }; });
  tower(rows, d.lobby ? 'WARM UP' : 'ORDER'); gateBanner(d, 'CHAIRS READY');
  if (d.tail > 0) txt(`${Math.ceil(d.tail / 1000)} s FOR THE REST`, 475, 610, 18, '#fff4d6', 'center', 4);
  drawSlam();
}

// ---------------------------------------------------------------- GETAWAY
const CREW_COL = ['#d9463b', '#f0c22a', '#3fb0a8', '#e86fa8'];
function car(x, y, h, c, cop) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(h); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-20, -9, 44, 26); ctx.beginPath(); ctx.rect(-22, -13, 44, 26); fillStroke(c, 4); ctx.fillStyle = '#9ad6ff'; ctx.fillRect(2, -10, 10, 20); ctx.fillRect(-16, -10, 7, 20);
  if (cop) { ctx.fillStyle = Math.floor(t * 6) % 2 ? '#ff3a3a' : '#4a8fd1'; ctx.fillRect(-6, -8, 6, 7); ctx.fillStyle = Math.floor(t * 6) % 2 ? '#4a8fd1' : '#ff3a3a'; ctx.fillRect(-6, 1, 6, 7); }
  ctx.fillStyle = '#ffe08a'; ctx.fillRect(20, -11, 4, 6); ctx.fillRect(20, 5, 4, 6); ctx.restore();
}
function drawGetaway(d, ps) {
  if (!d.pl || !d.crews) return; const m = memOf(d, () => ({ g: {}, bags: [] }));
  events(d, {
    bag(e) { m.bags.push({ from: e.from, to: e.to, hit: e.hit, at: t }); },
    bust(e) { pow(e.x, e.y, 90, '#4a8fd1', 'BUSTED'); shake(0.4); },
    cop() { pop('MORE COPS', 475, 200, { size: 26, color: '#9ad6ff', life: 1.2 }); },
    first(e) { const c = d.crews[e.crew]; slam('THE DOCKS!', { size: 84, color: '#ffe08a', y: 200, life: 1.8, sub: c ? `${c.drv.name} and ${c.pas.name}` : '' }); spark('confetti', 475, 200, 50, { speed: 500, life: 1.4 }); },
    off() { slam('GO!', { size: 120, color: '#7dff8a', y: 330, life: 0.8 }); }, end() { },
  });
    scene('getaway town', '', -OX, 0, 1280, 720, () => {
  full(() => { // the town at night: blocks of buildings with lit windows, the harbour along the bottom
    sky(0, 720, ['#17122e', '#221a44']);
    for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) { const x = i * 52 + (j % 2) * 20, y = 100 + j * 70; if (hash(i, j) < 0.55) continue; ctx.fillStyle = '#2f2658'; ctx.fillRect(x, y, 44, 56); for (let w = 0; w < 4; w++) if (hash(i, j, w) > 0.5) { ctx.fillStyle = 'rgba(255,224,138,.7)'; ctx.fillRect(x + 6 + (w % 2) * 20, y + 8 + Math.floor(w / 2) * 22, 10, 12); } }
    ctx.fillStyle = '#17121f'; ctx.fillRect(0, 0, 1280, 96);
    const wv = ctx.createLinearGradient(0, 640, 0, 720); wv.addColorStop(0, '#1f4a6a'); wv.addColorStop(1, '#0f2a4a'); ctx.fillStyle = wv; ctx.fillRect(0, 648, 1280, 80); for (let i = 0; i < 14; i++) { ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(60 + i * 96 + Math.sin(t + i) * 10, 690, 20, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  });
  quiet(() => {
    ctx.lineJoin = 'round'; road(); ctx.strokeStyle = '#0a0614'; ctx.lineWidth = HW * 2 + 16; ctx.stroke(); road(); ctx.strokeStyle = '#3a3a4a'; ctx.lineWidth = HW * 2; ctx.stroke(); road(); ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.setLineDash([14, 16]); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < TRACK.N; i += 10) { const [x, y] = at(i), [x2, y2] = at(i + 1), a = Math.atan2(y2 - y, x2 - x); glow(x - Math.sin(a) * (HW + 14), y + Math.cos(a) * (HW + 14), 46, 'rgba(255,220,140,.9)', 0.3); }
    { const [x, y] = at(0); wobRect(x - 60, y - HW - 44, 120, 30, 950, 1.5); fillStroke('#fffaf0', 4); ctx.font = '16px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#2f6fb0'; ctx.fillText('THE DOCKS', x, y - HW - 23); }
  }); });
  quiet(() => { ctx.lineJoin = 'round';
    // the casino in the middle, alarm going
    wobRect(350, 300, 250, 120, 951, 2); fillStroke('#3a2166', 6); ctx.font = '26px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = Math.floor(t * 3) % 2 ? '#ff5a3a' : '#ffe08a'; ctx.fillText('CASINO', 475, 350); ctx.font = '14px VCR, monospace'; ctx.fillStyle = '#ff9a8a'; ctx.fillText('ROBBED. AGAIN.', 475, 384);
    for (const c of d.cops) { if (c.x == null) continue; ctx.globalAlpha = c.stun > 0 ? 0.5 : 1; car(c.x, c.y, c.h, '#fffaf0', true); ctx.globalAlpha = 1; if (c.stun > 0) tagAt('$', c.x, c.y - 24, 14, '#7dff8a'); }
    d.crews.forEach((c, i) => { const s = d.pl[c.drv.id], g = glideOf(m, c.drv.id, s); if (s.slow > 0) { ctx.strokeStyle = '#4a8fd1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(g.x, g.y, 30 + Math.sin(t * 20) * 3, 0, 7); ctx.stroke(); } car(g.x, g.y, s.h, CREW_COL[i % 4], false); drawBlob(g.x + Math.cos(s.h) * 8, g.y + Math.sin(s.h) * 8 + 8, 18, c.drv.char, {}); drawBlob(g.x - Math.cos(s.h) * 10, g.y - Math.sin(s.h) * 10 + 8, 18, c.pas.char, {}); });
    for (const b of m.bags) { const k = (t - b.at) / 0.35; if (k > 1) continue; const x = lerp(b.from[0], b.to[0], k), y = lerp(b.from[1], b.to[1], k) - Math.sin(k * Math.PI) * 30; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); fillStroke('#c9a07a', 3); ctx.font = '10px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#2f8a2f'; ctx.fillText('$', x, y + 4); }
    for (const b of m.bags) if (!b.done && t - b.at > 0.35) { b.done = true; if (b.hit) { pow(b.to[0], b.to[1], 50, '#7dff8a', ''); spark('coin', b.to[0], b.to[1], 8, { speed: 220, life: 0.7 }); } }
    m.bags = m.bags.filter((b) => t - b.at < 0.5);
  });
  drawFx(); marquee('GETAWAY', '#7dff8a');
  const rows = d.order.map((id) => { const c = d.crews.find((q) => q.drv.id === id), s = d.pl[id]; return { done: !!s.fin, sub: s.fin ? 'DOCKS' : `LAP ${clamp(s.lap, 1, d.laps)}/${d.laps}`, draw: (x, y) => { ctx.fillStyle = CREW_COL[c.i % 4]; ctx.fillRect(26, y - 34, 6, 36); drawBlob(x - 4, y, 26, c.drv.char, {}); drawBlob(x + 10, y, 20, c.pas.char, {}); } }; });
  tower(rows, d.lobby ? 'WARM UP' : 'CREWS'); gateBanner(d, 'ENGINES ON');
  if (d.tail > 0) txt(`${Math.ceil(d.tail / 1000)} s FOR THE REST`, 475, 610, 18, '#fff4d6', 'center', 4);
  drawSlam();
}
export const DRAW10 = { chairs: drawChairs, getaway: drawGetaway };

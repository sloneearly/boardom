// How production batch 3, second half, looks on the TV. Rules in batch7b.js.
//   CATERING CHAOS: Carl's kitchen. DOGFIGHT: paper planes high over the lot. HOUSE BAND: a gig.
import { CATER, DOGS, BAND } from './batch7b.js?v=12181253';
import { AR } from './arena.js?v=12181253';
import { FOOD, FOOD_COL, foodIcon } from './food_art.js?v=12181253';
import { ctx, t, S, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, charById } from './draw.js?v=12181253';
import { full, events, actor, react, spark, pop, pow, ring, drawFx, slam, drawSlam, sky, glow, spot, vignette, marquee, tagAt, shake, clamp, lerp, ease } from './show.js?v=12181253';

const mems = new WeakMap();
const memOf = (d, init) => { let m = mems.get(d); if (!m) { m = init(); mems.set(d, m); } return m; };
const strip = (ps, val, y = 612, hi = null) => { const n = ps.length, bw = Math.min(112, 900 / n), sx = 475 - (n * bw) / 2; ps.forEach((p, i) => { const x = sx + i * bw; quiet(() => { wobRect(x + 2, y, bw - 4, 40, 40 + i, 1.5); fillStroke(p.id === hi ? '#ffe08a' : PAPER, 3.5); drawBlob(x + 19, y + 37, 28, p.char, {}); }); txtFit(p.name, x + 36, y + 13, bw - 42, 11, INK); txt(String(val(p)), x + bw - 10, y + 27, 17, INK, 'right'); }); };
const col = (p) => charById(p.char).color;

// ---------------------------------------------------------------- CATERING CHAOS
function station(x, y, b, ps) { // a steel prep table with a board on it
  ctx.fillStyle = 'rgba(20,40,40,.18)'; ctx.beginPath(); ctx.ellipse(x, y + 34, 66, 14, 0, 0, 7); ctx.fill();
  for (const dx of [-48, 48]) { ctx.fillStyle = '#6a7480'; ctx.fillRect(x + dx - 4, y + 4, 8, 30); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(x + dx - 4, y + 4, 8, 30); }
  wobRect(x - 60, y - 30, 120, 44, 30 + x, 2); fillStroke('#c2ccd4', 5); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x - 52, y - 24, 104, 5);
  wobRect(x - 40, y - 24, 80, 30, 34 + x, 1); fillStroke('#d9b98a', 3);
  if (!b) return;
  foodIcon(ctx, b.k, x, y - 12 + (b.done ? 0 : Math.sin(t * 30) * (b.t > 0 ? 1.5 : 0)), 34, b.done);
  if (!b.done) { ctx.fillStyle = 'rgba(20,8,30,.7)'; ctx.fillRect(x - 34, y + 18, 68, 10); ctx.fillStyle = '#7dff8a'; ctx.fillRect(x - 32, y + 20, 64 * clamp(b.t / 1.5), 6); }
  else if (b.age > 5) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 10); ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 4; ctx.strokeRect(x - 42, y - 26, 84, 34); ctx.globalAlpha = 1; }
  const o = ps.find((p) => p.id === b.by); if (o) { ctx.beginPath(); ctx.arc(x + 52, y - 28, 8, 0, 7); fillStroke(col(o), 3); }
}
function drawCater(d, ps) {
  if (!d.pl) return;
  const { CRATES, BOARDS, PASS, HOLE } = CATER, m = memOf(d, () => ({ serveAt: -9, bark: -9 }));
  events(d, {
    serve(e) { m.serveAt = t; const s = d.pl[e.pid]; spark('confetti', PASS[0] - 20, PASS[1] - 30, 18, { speed: 320, life: 0.9 }); pop('+' + e.val, s.x, s.y - 70, { size: 28, color: '#7dff8a', life: 1.2 }); pop('ORDER UP!', PASS[0] - 10, PASS[1] - 110, { size: 20, color: '#ffe08a', life: 1 }); react('ct' + e.pid, 'cheer', 1.2); },
    chopped(e) { const [x, y] = BOARDS[e.i]; spark('star', x, y - 14, 7, { speed: 220, life: 0.5 }); pop('CHOPPED', x, y - 50, { size: 15, color: '#fff4d6', life: 0.7 }); },
    take(e) { if (e.thief) { const [x, y] = BOARDS[e.i]; pop('STOLEN!', x, y - 50, { size: 22, color: '#ff9a8a' }); shake(0.12); } },
    stock(e) { const [x, y] = CRATES[e.i]; spark('star', x, y - 20, 5, { speed: 160, life: 0.4 }); },
    rat(e) { pop('THE RAT!', e.x, e.y - 50, { size: 22, color: '#cdb8ee' }); shake(0.15); },
    rush() { slam('DOUBLE PLATES!', { size: 80, color: '#ffe08a', y: 330, life: 1.5 }); },
  });
  full(() => { // a working kitchen: tiles, steel, steam, heat lamps
    sky(0, 720, ['#e9f4f0', '#d6ebe4', '#c4ddd4']);
    for (let r = 0; r < 14; r++) for (let c = 0; c < 26; c++) if ((r + c) % 2) { ctx.fillStyle = 'rgba(60,120,110,.1)'; ctx.fillRect(c * 50 - 10, 230 + r * 36, 50, 36); }
    ctx.fillStyle = '#f3ead6'; ctx.fillRect(0, 0, 1280, 104); for (let c = 0; c < 34; c++) { ctx.strokeStyle = 'rgba(42,22,12,.07)'; ctx.lineWidth = 2; ctx.strokeRect(c * 40 - 10, 20, 40, 42); ctx.strokeRect(c * 40 - 30, 62, 40, 42); }
    ctx.fillStyle = '#b8c4cc'; ctx.fillRect(0, 104, 1280, 126); ctx.fillStyle = INK; ctx.fillRect(0, 228, 1280, 6); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(0, 112, 1280, 8);
    if (d.rush) { ctx.fillStyle = `rgba(255,90,58,${0.06 + 0.05 * Math.sin(t * 8)})`; ctx.fillRect(0, 0, 1280, 720); }
  });
  quiet(() => {
    // between the crates: a stove with a pot going, a sink, a fridge
    wobRect(214, 150, 96, 78, 11, 1.5); fillStroke('#4a4a5a', 5); for (const dx of [0, 46]) { ctx.beginPath(); ctx.ellipse(240 + dx, 162, 16, 5, 0, 0, 7); fillStroke('#2a2233', 2.5); ctx.fillStyle = `rgba(255,${140 + Math.sin(t * 20 + dx) * 60},40,.9)`; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.ellipse(240 + dx + k * 8, 160, 3, 5 + Math.sin(t * 22 + k + dx) * 2, 0, 0, 7); ctx.fill(); } }
    ctx.beginPath(); ctx.moveTo(222, 156); ctx.lineTo(226, 128); ctx.lineTo(258, 128); ctx.lineTo(262, 156); ctx.closePath(); fillStroke('#c9c9d6', 4); for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(242 + Math.sin(t * 2 + i * 2) * 8, 124 - k * 50, 10 + k * 12, 7 + k * 8, 0, 0, 7); ctx.fill(); }
    wobRect(428, 170, 94, 58, 12, 1.5); fillStroke('#c2ccd4', 5); wobRect(440, 178, 70, 24, 13, 1); fillStroke('#7ec8e8', 3); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(475, 178); ctx.lineTo(475, 156); ctx.lineTo(490, 156); ctx.stroke(); if (Math.floor(t * 2) % 3 === 0) { ctx.fillStyle = '#7ec8e8'; ctx.beginPath(); ctx.ellipse(490, 162 + ((t * 2) % 1) * 14, 2.5, 4, 0, 0, 7); ctx.fill(); }
    wobRect(642, 118, 96, 110, 14, 1.5); fillStroke('#e4eef2', 5); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(642, 160); ctx.lineTo(738, 160); ctx.stroke(); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(726, 132); ctx.lineTo(726, 150); ctx.moveTo(726, 172); ctx.lineTo(726, 204); ctx.stroke(); ctx.font = '11px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#d9463b'; ctx.fillText("CARL'S", 682, 138); ctx.fillText('DO NOT', 682, 152);
    // crates along the back wall: what is in them, and how many are left
    CRATES.forEach(([x, y], i) => { wobRect(x - 56, y - 50, 112, 82, 20 + i, 2); fillStroke('#c98a4a', 5); wobRect(x - 48, y - 42, 96, 48, 24 + i, 1); fillStroke('#fffaf0', 3); for (let k = 0; k < 3; k++) { if (k < d.crates[i]) foodIcon(ctx, i, x - 30 + k * 30, y - 18, 30); else { ctx.beginPath(); ctx.arc(x - 30 + k * 30, y - 18, 9, 0, 7); ctx.strokeStyle = 'rgba(42,22,12,.2)'; ctx.lineWidth = 2; ctx.stroke(); } } ctx.font = '15px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4d6'; ctx.fillText(FOOD[i], x, y + 25); if (!d.crates[i]) { ctx.save(); ctx.translate(x, y - 18); ctx.rotate(-0.12); ctx.fillStyle = '#d9463b'; ctx.fillRect(-36, -11, 72, 22); ctx.fillStyle = '#fff4d6'; ctx.font = '14px VCR, monospace'; ctx.fillText('EMPTY', 0, 5); ctx.restore(); } });
    // left wall: the rat's hole. Right wall: Carl's window
    ctx.fillStyle = '#9aa8b2'; ctx.fillRect(-170, 234, 196, 500); ctx.fillStyle = INK; ctx.fillRect(22, 234, 5, 500); ctx.beginPath(); ctx.arc(HOLE[0] - 22, HOLE[1] + 10, 22, Math.PI, 0); ctx.lineTo(HOLE[0], HOLE[1] + 34); ctx.lineTo(HOLE[0] - 44, HOLE[1] + 34); ctx.closePath(); fillStroke('#17121f', 4);
    if (!d.rat) for (const dx of [-8, 6]) { ctx.beginPath(); ctx.arc(HOLE[0] - 22 + dx, HOLE[1] + 14, 2.5, 0, 7); ctx.fillStyle = Math.floor(t * 0.7) % 4 ? '#ffe08a' : '#17121f'; ctx.fill(); }
    const [px, py] = PASS; ctx.fillStyle = '#9aa8b2'; ctx.fillRect(px - 16, 234, 300, 500); ctx.fillStyle = INK; ctx.fillRect(px - 18, 234, 5, 500);
    // things on the walls: a shelf of jars and hanging pans on the left, the specials board on the right
    ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-150, 330, 150, 10); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-150, 330, 150, 10);
    for (let i = 0; i < 4; i++) { const jx = -136 + i * 36; wobRect(jx, 296, 24, 34, 70 + i, 1); fillStroke(['#e8553a', '#f0c22a', '#5bb04a', '#e8a8c8'][i], 3); ctx.fillStyle = '#c9c9d6'; ctx.fillRect(jx - 1, 290, 26, 7); ctx.strokeRect(jx - 1, 290, 26, 7); }
    for (let i = 0; i < 3; i++) { const hx = -120 + i * 46, sw = Math.sin(t * 1.4 + i) * 0.06; ctx.save(); ctx.translate(hx, 392); ctx.rotate(sw); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 34); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 52, 18 - i * 2, 0, 7); fillStroke(i === 1 ? '#4a4a5a' : '#b87a4a', 4); ctx.restore(); }
    ctx.fillStyle = '#6a7480'; ctx.fillRect(-150, 386, 150, 7); ctx.strokeRect(-150, 386, 150, 7);
    wobRect(px + 96, 300, 130, 120, 44, 1.5); fillStroke('#2a3a34', 6, '#8a5a3a'); ctx.font = '15px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#e9f4f0'; ctx.fillText('SPECIALS', px + 161, 326); [0, 1, 2, 3].forEach((k, i) => foodIcon(ctx, k, px + 122 + (i % 2) * 78, 356 + Math.floor(i / 2) * 36, 24));
    glow(px + 20, py - 30, 150, 'rgba(255,200,120,.9)', 0.35 + (t - m.serveAt < 0.6 ? 0.3 : 0));
    wobRect(px - 12, py - 86, 84, 150, 40, 2); fillStroke('#3a2a2a', 5); wobRect(px - 4, py - 78, 68, 112, 41, 1); fillStroke('#ffd9a0', 3);
    const carl = ((S && S.characters) || []).find((c) => !ps.some((p) => p.char === c.id)); if (carl) drawBlob(px + 30, py + 30, 70, carl.id, { hat: 'chef', mood: t - m.serveAt < 1 ? 'cheer' : d.rush ? 'angry' : '', look: [-1, 0], sy: 1 + (d.rush ? Math.sin(t * 16) * 0.04 : 0) });
    wobRect(px - 26, py + 30, 104, 26, 42, 1.5); fillStroke('#c2ccd4', 5); ctx.beginPath(); ctx.arc(px - 6, py + 26, 8, Math.PI, 0); fillStroke('#f0c22a', 3); // the bell
    wobRect(px - 24, py - 118, 108, 28, 43, 1); fillStroke('#d9463b', 4); ctx.font = '16px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4d6'; ctx.fillText('SERVE HERE', px + 30, py - 98);
    ctx.fillStyle = 'rgba(217,70,59,.16)'; ctx.beginPath(); ctx.ellipse(px - 70, py + 20, 56, 34, 0, 0, 7); ctx.fill(); ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(217,70,59,.6)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
    if (d.rush && Math.floor(t * 0.8) % 2 === 0) tagAt('FASTER!', px + 28, py - 140, 15, '#fff4d6', '#d9463b');
    // tables and cooks, back to front
    const items = [...BOARDS.map((b, i) => ({ y: b[1], b: i })), ...ps.map((p) => ({ y: d.pl[p.id].y - 6, p }))].sort((a, c) => a.y - c.y);
    for (const it of items) {
      if (it.b != null) { station(BOARDS[it.b][0], BOARDS[it.b][1], d.boards[it.b], ps); continue; }
      const p = it.p, s = d.pl[p.id], hands = s.raw != null || s.tray.length;
      actor('ct' + p.id, s.x, s.y + 20, 54, p.char, { mood: s.chop > 0 ? 'effort' : hands ? 'happy' : '', look: [s.fx, s.fy] });
      if (s.chop > 0) { ctx.save(); ctx.translate(s.x + 26, s.y - 12); ctx.rotate(Math.sin(t * 30) * 0.6); ctx.fillStyle = '#c9c9d6'; ctx.fillRect(0, -3, 22, 9); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(0, -3, 22, 9); ctx.restore(); if (Math.random() < 0.3) spark('line', s.x + 30, s.y - 10, 1, { speed: 120, life: 0.2, color: '#fff4d6' }); }
      let top = s.y - 50;
      if (s.tray.length) { const w = s.tray.length * 24 + 12; ctx.beginPath(); ctx.ellipse(s.x, top + 6, w / 2, 7, 0, 0, 7); fillStroke('#c2ccd4', 3); s.tray.forEach((k, i) => foodIcon(ctx, k, s.x + (i - (s.tray.length - 1) / 2) * 24, top - 6, 22, true)); top -= 30; }
      if (s.raw != null) foodIcon(ctx, s.raw, s.x, top - 4 + Math.sin(t * 6) * 2, 30);
    }
    if (d.rat) { const r = d.rat, back = r.got; ctx.save(); ctx.translate(r.x, r.y); if (!back) ctx.scale(-1, 1); ctx.beginPath(); ctx.ellipse(0, 0, 20, 11, 0, 0, 7); fillStroke('#8a8296', 3); ctx.beginPath(); ctx.arc(-18, -4, 8, 0, 7); fillStroke('#8a8296', 3); ctx.beginPath(); ctx.arc(-16, -13, 5, 0, 7); fillStroke('#e8a8c8', 2.5); ctx.strokeStyle = '#e86fa8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(18, 0); ctx.quadraticCurveTo(32, -10 + Math.sin(t * 20) * 5, 40, 2); ctx.stroke(); ctx.restore(); if (r.got && r.k != null) foodIcon(ctx, r.k, r.x, r.y - 20, 24, true); }
  });
  drawFx(); marquee('CATERING CHAOS', '#7dff8a');
  if (!d.lobby) { const s = Math.ceil(d.left / 1000); quiet(() => { wobRect(20, 108, 96, 34, 60, 1.5); fillStroke('#17121f', 4); }); txt(String(Math.max(0, s)), 68, 126, 20, d.rush ? '#ff9a8a' : '#ffe08a', 'center'); } else tagAt('WARM UP', 76, 126, 15);
  tagAt('YOUR TICKET IS ON YOUR PHONE', 800, 60, 14);
  strip(ps, (p) => d.pts[p.id] || 0);
  drawSlam();
}

// ---------------------------------------------------------------- DOGFIGHT OVER THE LOT
function plane(x, y, h, c, hp, spin) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(h + (spin ? t * 14 : 0)); ctx.scale(1.35, 1.35);
  ctx.fillStyle = 'rgba(20,8,30,.18)'; ctx.beginPath(); ctx.ellipse(-6, 26, 22, 8, 0, 0, 7); ctx.fill();
  wobRect(-24, -4, 44, 8, 3, 1); fillStroke('#fffaf0', 3); // the body: folded paper
  for (const wx of [4, -2]) { wobRect(wx - 6, -26, 12, 52, 5, 1); fillStroke(wx > 0 ? c : '#fffaf0', 3); }
  wobRect(-26, -10, 8, 20, 6, 1); fillStroke(c, 3);
  ctx.save(); ctx.translate(22, 0); ctx.rotate(t * 40); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke(); ctx.restore();
  ctx.restore(); void hp;
}
function drawDogs(d, ps) {
  if (!d.pl) return;
  const m = memOf(d, () => ({ trail: {}, scroll: 0, at: t, falls: [] })), dt = clamp(t - m.at, 0, 0.1); m.at = t; m.scroll += dt * 26;
  events(d, {
    hit(e) { pow(e.x, e.y, 36, '#ffe08a'); spark('line', e.x, e.y, 5, { color: '#fffaf0', speed: 260, life: 0.25, g: 0 }); },
    down(e) { pow(e.x, e.y, 90, '#ff8a3a', 'DOWN'); shake(0.4); spark('smoke', e.x, e.y, 12, { speed: 120, size: 12, life: 1, color: 'rgba(60,50,60,' }); m.falls.push({ x: e.x, y: e.y, at: t, pid: e.pid }); },
    thump(e) { spark('star', e.x, e.y, 4, { speed: 200, life: 0.4, size: 6 }); },
    pop(e) { pow(e.x, e.y, 140, '#ffe08a', 'POP'); shake(0.7); spark('confetti', e.x, e.y, 50, { speed: 480, life: 1.2 }); },
    zap(e) { pow(e.x, e.y, 50, '#9ad6ff', 'ZAP'); },
    bump(e) { pow(e.x, e.y, 40, '#fff4d6'); },
    cloud() { },
  });
  full(() => { // the lot, a long way down, sliding past. Then a deck of clouds between it and us
    sky(0, 720, ['#5ab0ff', '#9ad6ff', '#c9ecff']);
    const off = m.scroll % 200;
    for (let r = -1; r < 5; r++) for (let c = -1; c < 8; c++) { const x = c * 200 - off, y = 110 + r * 150 + ((c % 2) * 40), k = hash(c + Math.floor(m.scroll / 200), r); ctx.fillStyle = ['#b9a8c9', '#c9b08a', '#9ccf8a', '#a8a0b8'][Math.floor(k * 4)]; ctx.globalAlpha = 0.55; ctx.fillRect(x + 20, y + 10, 120 + k * 40, 70 + k * 30); ctx.globalAlpha = 1; }
    ctx.fillStyle = 'rgba(154,214,255,.45)'; ctx.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 9; i++) { const x = ((i * 190 - m.scroll * 2.2) % 1700 + 1700) % 1700 - 200, y = 130 + (i * 97) % 520; ctx.fillStyle = 'rgba(255,255,255,.7)'; for (const [dx, dy, r] of [[0, 0, 34], [40, 8, 26], [-38, 10, 24], [10, -18, 26]]) { ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r * 1.4, r * 0.7, 0, 0, 7); ctx.fill(); } }
  });
  quiet(() => {
    for (const c of d.clouds) { const fl = c.zap < 0.18; ctx.globalAlpha = Math.min(1, c.life / 2); for (const [dx, dy, r] of [[0, 0, 44], [46, 10, 34], [-44, 12, 32], [10, -24, 34], [-14, 22, 30]]) { ctx.beginPath(); ctx.ellipse(c.x + dx, c.y + dy, r * 1.3, r * 0.75, 0, 0, 7); ctx.fillStyle = fl ? '#fff' : '#4a4a6a'; ctx.fill(); } if (fl) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x - 14, c.y + 30); ctx.lineTo(c.x + 8, c.y + 30); ctx.lineTo(c.x - 8, c.y + 64); ctx.stroke(); } ctx.globalAlpha = 1; }
    if (d.blimp) { const b = d.blimp, y = b.y + Math.sin(t * 1.5) * 6; ctx.fillStyle = 'rgba(20,8,30,.15)'; ctx.beginPath(); ctx.ellipse(b.x - 10, y + 60, 70, 18, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(b.x, y, 84, 36, 0, 0, 7); fillStroke('#8a5bd1', 5); for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(b.x - b.dir * 70, y); ctx.lineTo(b.x - b.dir * 104, y + sx * 26); ctx.lineTo(b.x - b.dir * 84, y); ctx.closePath(); fillStroke('#6a3fb0', 4); } wobRect(b.x - 24, y + 30, 48, 20, 9, 1); fillStroke('#fffaf0', 3); drawHosto(b.x, y + 26, 16, false); ctx.font = '22px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe08a'; ctx.fillText('HOSTO', b.x, y + 6); for (let k = 0; k < 10; k++) { ctx.fillStyle = k < b.hp ? '#7dff8a' : 'rgba(20,8,30,.4)'; ctx.fillRect(b.x - 50 + k * 10, y - 52, 8, 6); } }
    for (const p of ps) { // a ribbon behind every plane, in its own color
      const s = d.pl[p.id], tr = m.trail[p.id] || (m.trail[p.id] = []); if (s.down <= 0) { const last = tr[tr.length - 1]; if (last && Math.hypot(last[0] - s.x, last[1] - s.y) > 200) tr.length = 0; tr.push([s.x, s.y]); if (tr.length > 26) tr.shift(); } else tr.length = 0;
      ctx.strokeStyle = col(p); ctx.lineCap = 'round'; for (let i = 1; i < tr.length; i++) { ctx.globalAlpha = (i / tr.length) * 0.6; ctx.lineWidth = 2 + (i / tr.length) * 5; ctx.beginPath(); ctx.moveTo(tr[i - 1][0], tr[i - 1][1]); ctx.lineTo(tr[i][0], tr[i][1]); ctx.stroke(); } ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    }
    for (const q of d.shots) { ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, 7); fillStroke('#fffaf0', 2.5); }
    for (const f of m.falls) { const k = (t - f.at) / 2.6; if (k > 1) continue; const p = ps.find((q) => q.id === f.pid); if (!p) continue; ctx.globalAlpha = 1 - k; ctx.save(); ctx.translate(f.x, f.y + k * 40); ctx.scale(1 - k * 0.7, 1 - k * 0.7); plane(0, 0, k * 20, col(p), 0, true); ctx.restore(); ctx.globalAlpha = 1; }
    m.falls = m.falls.filter((f) => t - f.at < 2.6);
    for (const p of ps) { const s = d.pl[p.id]; if (s.down > 0) continue; ctx.globalAlpha = s.safe > 0 && Math.floor(t * 10) % 2 ? 0.45 : 1; plane(s.x, s.y, s.h, col(p), s.hp, s.spin > 0); actor('dg' + p.id, s.x - Math.cos(s.h) * 4, s.y - Math.sin(s.h) * 4 + 13, 31, p.char, { still: true, lean: 0, mood: s.spin > 0 ? 'dizzy' : s.hp === 1 ? 'scared' : 'effort' }); ctx.globalAlpha = 1; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(s.x - 11 + k * 11, s.y - 42, 4.5, 0, 7); fillStroke(k < s.hp ? '#e8324a' : 'rgba(20,8,30,.3)', 1.5); } }
  });
  drawFx(); marquee('DOGFIGHT OVER THE LOT', '#fff4d6');
  if (!d.lobby) { const s = Math.ceil(d.left / 1000); quiet(() => { wobRect(20, 108, 96, 34, 60, 1.5); fillStroke('#17121f', 4); }); txt(String(Math.max(0, s)), 68, 126, 20, '#ffe08a', 'center'); } else txt('WARM UP', 80, 126, 16, INK, 'center');
  strip(ps, (p) => d.pts[p.id] || 0);
  drawSlam();
}

// ---------------------------------------------------------------- HOUSE BAND
function instrument(k, x, y, s, pulse) {
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = INK; const j = pulse ? Math.sin(t * 50) * 2 : 0;
  if (k === 0 || k === 4) { ctx.rotate(-0.5 + j * 0.03); ctx.beginPath(); ctx.ellipse(0, 6, s * 0.22, s * 0.28, 0, 0, 7); fillStroke(k ? '#4a6fd1' : '#e8553a', 3.5); ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-4, -s * 0.7, 8, s * 0.55); ctx.strokeRect(-4, -s * 0.7, 8, s * 0.55); ctx.beginPath(); ctx.arc(0, 6, 5, 0, 7); fillStroke(INK, 0); }
  else if (k === 1) { for (const dx of [-s * 0.3, s * 0.3]) { ctx.beginPath(); ctx.ellipse(dx, 6, s * 0.24, s * 0.12, 0, 0, 7); fillStroke('#fffaf0', 3.5); ctx.fillStyle = '#d9463b'; ctx.fillRect(dx - s * 0.24, 6, s * 0.48, s * 0.22); ctx.strokeRect(dx - s * 0.24, 6, s * 0.48, s * 0.22); } ctx.beginPath(); ctx.ellipse(0, -s * 0.3 + j, s * 0.26, s * 0.06, 0, 0, 7); fillStroke('#f0c22a', 3); }
  else if (k === 2) { wobRect(-s * 0.45, -4, s * 0.9, s * 0.22, 3, 1); fillStroke('#2a2233', 3.5); for (let i = 0; i < 7; i++) { ctx.fillStyle = '#fffaf0'; ctx.fillRect(-s * 0.4 + i * s * 0.115, 0, s * 0.1, s * 0.14 + (pulse && i % 3 === Math.floor(t * 12) % 3 ? 4 : 0)); } }
  else if (k === 3 || k === 5) { ctx.rotate(0.5); ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.lineTo(0, s * 0.1); if (k === 3) ctx.quadraticCurveTo(0, s * 0.34, s * 0.22, s * 0.2); ctx.stroke(); ctx.strokeStyle = '#f0c22a'; ctx.lineWidth = 6; ctx.stroke(); ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(k === 3 ? s * 0.24 : 0, k === 3 ? s * 0.16 : s * 0.16, 9 + (pulse ? 3 : 0), 0, 7); fillStroke('#f0c22a', 3); }
  else if (k === 6) { ctx.beginPath(); ctx.arc(0, 0, s * 0.24, 0, 7); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#c98a4a'; ctx.stroke(); for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 1.26 + j) * s * 0.24, Math.sin(i * 1.26 + j) * s * 0.24, 4, 0, 7); fillStroke('#f0c22a', 2); } }
  else { ctx.beginPath(); ctx.moveTo(0, -s * 0.26); ctx.lineTo(s * 0.24, s * 0.16); ctx.lineTo(-s * 0.24, s * 0.16); ctx.closePath(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#c9c9d6'; ctx.stroke(); }
  ctx.restore();
}
function drawBand(d, ps) {
  if (!d.pl) return;
  const m = memOf(d, () => ({ soloAt: -9 })), beat = (d.now % BAND.BEAT) / BAND.BEAT, thump = d.started ? Math.exp(-beat * 6) : 0, n = ps.length;
  events(d, {
    sour(e) { const i = ps.findIndex((p) => p.id === e.pid), x = 475 + (i - (n - 1) / 2) * Math.min(150, 820 / n); pop('HONK', x, 330, { size: 18, color: '#ff9a8a', life: 0.6 }); },
    solo(e) { m.soloAt = t; const p = ps.find((q) => q.id === e.pid); for (const cx2 of [-10, 960]) spark('confetti', cx2, 460, 26, { speed: 520, life: 1.3 }); slam('SOLO!', { size: 90, color: '#ffe08a', y: 220, life: 1.2, sub: p ? p.name : '' }); },
    swap() { slam('KEY CHANGE!', { size: 80, color: '#ff9ad0', y: 220, life: 1.4, sub: 'The lanes swap sides' }); },
  });
  full(() => { // a stage in a dark room. The lights pump on the beat, and the crowd is as lively as the playing is good
    sky(0, 720, ['#120a24', '#2a1450', '#120a24']);
    const cols = ['rgba(255,90,168,', 'rgba(125,255,138,', 'rgba(255,224,138,', 'rgba(154,214,255,'];
    for (let i = 0; i < 6; i++) spot(120 + i * 208, 60, 640 + Math.sin(t * 0.9 + i * 1.3) * 380, 470, 150, 40, cols[(i + Math.floor(d.beat / 2)) % 4], 0.08 + thump * 0.1);
    ctx.fillStyle = '#17121f'; ctx.fillRect(0, 60, 1280, 34); for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(50 + i * 92, 94, 10, 0, 7); ctx.fillStyle = (i + d.beat) % 3 ? '#3a2a5a' : '#ffe08a'; ctx.fill(); }
    ctx.fillStyle = '#3a2166'; ctx.fillRect(120, 470, 1040, 60); ctx.fillStyle = '#5a3f8a'; ctx.fillRect(120, 462, 1040, 12); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(120, 462, 1040, 68);
    for (const x of [190, 1090]) { ctx.fillStyle = '#17121f'; ctx.fillRect(x - 46, 300, 92, 162); ctx.strokeRect(x - 46, 300, 92, 162); for (const [y, r] of [[340, 22], [410, 32]]) { ctx.beginPath(); ctx.arc(x, y, r * (1 + thump * 0.12), 0, 7); ctx.fillStyle = '#3a3050'; ctx.fill(); ctx.stroke(); } }
    // the crowd, in silhouette, with their hands up when it is going well
    const up = d.meter || 0.5;
    for (let i = 0; i < 26; i++) { const x = 30 + i * 49, y = 640 + (i % 2) * 16 - Math.abs(Math.sin(t * (4 + up * 5) + i)) * 26 * up; ctx.fillStyle = '#0a0614'; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill(); ctx.fillRect(x - 22, y, 44, 120); if (up > 0.55 && i % 3 === 0) { ctx.strokeStyle = '#0a0614'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.lineTo(x - 24, y - 44); ctx.moveTo(x + 16, y); ctx.lineTo(x + 24, y - 44); ctx.stroke(); ctx.lineCap = 'butt'; } }
  });
  quiet(() => {
    const gap = Math.min(150, 820 / n), sz = clamp(gap * 0.66, 60, 96);
    // Hosto conducts
    drawHosto(60, 470, 62, false); ctx.save(); ctx.translate(92, 420); ctx.rotate(-0.6 + Math.sin((d.now / BAND.BEAT) * Math.PI) * 0.7); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.stroke(); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineCap = 'butt'; ctx.restore();
    ps.forEach((p, i) => { const s = d.pl[p.id], x = 475 + (i - (n - 1) / 2) * gap, solo = d.solo === p.id, pulse = d.now - s.pulse < 140, sour = d.now - s.sour < 400;
      if (s.combo >= 10) for (const dx of [-gap * 0.36, gap * 0.36]) { const fh = 40 + Math.min(60, s.combo) + Math.sin(t * 30 + i + dx) * 10; ctx.beginPath(); ctx.moveTo(x + dx - 9, 462); ctx.quadraticCurveTo(x + dx - 12, 462 - fh * 0.5, x + dx, 462 - fh); ctx.quadraticCurveTo(x + dx + 12, 462 - fh * 0.5, x + dx + 9, 462); ctx.closePath(); ctx.fillStyle = 'rgba(255,150,40,.85)'; ctx.fill(); ctx.beginPath(); ctx.moveTo(x + dx - 4, 462); ctx.quadraticCurveTo(x + dx, 462 - fh * 0.5, x + dx, 462 - fh * 0.6); ctx.quadraticCurveTo(x + dx, 462 - fh * 0.3, x + dx + 4, 462); ctx.closePath(); ctx.fillStyle = '#ffe08a'; ctx.fill(); }
      if (solo) spot(x, -100, x, 466, 60, 16, 'rgba(255,244,200,', 0.3);
      actor('bd' + p.id, x, 462 - (pulse ? 10 : thump * 4), solo ? sz * 1.18 : sz, p.char, { still: true, lean: 0, mood: sour ? 'shock' : solo ? 'cheer' : pulse ? 'happy' : s.combo >= 8 ? 'smug' : '', rot: Math.sin(d.now / 250 + i) * 0.08 });
      instrument(s.inst, x + sz * 0.36, 462 - sz * 0.48 - (pulse ? 8 : 0), solo ? sz * 1.1 : sz * 0.94, pulse);
      if (s.combo >= 5) { ctx.font = '16px VCR, monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.fillStyle = '#9ad6ff'; ctx.strokeText('x' + s.combo, x, 440 - sz * 1.3); ctx.fillText('x' + s.combo, x, 440 - sz * 1.3); }
      if (pulse) { ctx.font = '22px VCR, monospace'; ctx.fillStyle = ['#ff9ad0', '#ffe08a', '#9ad6ff'][i % 3]; ctx.fillText('♪', x - sz * 0.5 + Math.sin(d.now / 60) * 6, 450 - sz - ((d.now - s.pulse) / 140) * 20); }
    });
    // how the room is taking it
    wobRect(24, 150, 26, 240, 60, 1.5); fillStroke('#17121f', 4); const k = clamp(d.meter); ctx.fillStyle = k > 0.66 ? '#7dff8a' : k > 0.33 ? '#ffe08a' : '#ff5a3a'; ctx.fillRect(28, 154 + 232 * (1 - k), 18, 232 * k);
  });
  ps.forEach((p, i) => { const x = 475 + (i - (n - 1) / 2) * Math.min(150, 820 / n); txtFit(p.name, x, 492, 100, 12, '#fff4d6', 'center'); txt(BAND.INSTR[d.pl[p.id].inst], x, 510, 10, '#cdb8ee', 'center'); });
  txt('CROWD', 37, 140, 11, '#fff4d6', 'center');
  drawFx(); marquee('HOUSE BAND', '#ff9ad0');
  if (!d.started) wobText('GET READY', 475, 250, 60, '#ffe08a', 9, 3);
  if (!d.lobby) { const s = Math.ceil(d.left / 1000); txt(String(clamp(s, 0, 99)), 900, 126, 20, '#ffe08a', 'center', 4); }
  strip(ps, (p) => d.pts[p.id] || 0, 546, d.solo);
  drawSlam();
}
export const DRAW7B = { cater: drawCater, dogs: drawDogs, band: drawBand };

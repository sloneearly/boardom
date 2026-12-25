// How production batch 2, second half, looks on the TV. Rules in batch6b.js.
//   PIE FIGHT: the canteen, and a floor that fills up with cream. SOUP STORM: the lot going under. DEMOLITION DERBY: a dirt bowl at night.
import { PIES, STORM, DEMO } from './batch6b.js?v=12251415';
import { AR } from './arena.js?v=12251415';
import { puppet, still, ctx, t, S, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, txtFit, wobText, drawBlob, quiet, charById, LITE } from './draw.js?v=12251415';
import { strip, full, events, actor, react, spark, pop, pow, ring, drawFx, slam, drawSlam, sky, glow, spot, vignette, crate, marquee, shake, clamp, lerp, ease, scene, OX } from './show.js?v=12251415';

const mems = new WeakMap();
const memOf = (d, init) => { let m = mems.get(d); if (!m) { m = init(); mems.set(d, m); } return m; };
const col = (p) => charById(p.char).color;
const bar = (x, y, w, k, c) => { ctx.fillStyle = 'rgba(20,8,30,.6)'; ctx.fillRect(x - w / 2 - 2, y - 2, w + 4, 9); ctx.fillStyle = c; ctx.fillRect(x - w / 2, y, w * clamp(k), 5); };

// ---------------------------------------------------------------- PIE FIGHT
function pie(x, y, r, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (!puppet('pie', r, -1.3, -1.3, 2.6, 2.6, pieTop)) pieTop(r); ctx.restore(); }
function pieTop(r) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); fillStroke('#c9a35a', 3); wobPath(0, 0, r * 0.78, r * 0.78, 4, 0.14, 10); fillStroke('#fffaf0', 2); ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, 7); fillStroke('#e8324a', 1.5); }
const splat = (s, cut) => { ctx.fillStyle = 'rgba(255,250,240,.9)'; ctx.beginPath(); for (let q = 0; q < 12; q++) { const rr = (q % 2 ? 10 : 20 + hash(q, cut) * 12) * s, a = q * Math.PI / 6; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.7); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(42,22,12,.25)'; ctx.lineWidth = 2; ctx.stroke(); };
const ammo = (r, full) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); fillStroke(full ? '#fffaf0' : 'rgba(42,22,12,.3)', 2); };
function drawPies(d, ps) {
  if (!d.pl) return;
  const m = memOf(d, () => ({ splats: [], round: 0, face: {} }));
  if (m.round !== d.round) { m.round = d.round; m.splats = []; m.face = {}; }
  events(d, {
    splat(e) { m.face[e.pid] = t; m.splats.push({ x: e.x, y: e.y, s: 1.5, r: Math.random() * 6 }); pow(e.x, e.y - 20, 80, '#fffaf0', 'SPLAT'); spark('drop', e.x, e.y - 20, 18, { color: '#fffaf0', speed: 360, life: 0.6, size: 10 }); shake(0.35); },
    floor(e) { m.splats.push({ x: e.x, y: e.y, s: 1, r: Math.random() * 6 }); if (m.splats.length > 70) m.splats.shift(); spark('drop', e.x, e.y, 6, { color: '#fffaf0', speed: 160, life: 0.4, size: 7 }); },
    catch(e) { ring(e.x, e.y - 20, 50, '#7dff8a'); pop('CAUGHT!', e.x, e.y - 60, { size: 20, color: '#7dff8a' }); },
    win() { spark('confetti', 475, 240, 50, { speed: 500, life: 1.2 }); },
    round(e) { slam('ROUND ' + e.r, { size: 90, color: '#ffe08a', y: 300, life: 1, shake: 0 }); },
  });
  full(() => still('canteen', '', 0, 0, 1280, 720, () => { // the canteen: a tiled floor, a counter, the menu
    sky(0, 720, ['#ffe9c4', '#f6d9a6', '#e8c68a']);
    for (let r = 0; r < 12; r++) for (let c = 0; c < 22; c++) { if ((r + c) % 2) continue; ctx.fillStyle = 'rgba(140,90,40,.16)'; ctx.fillRect(c * 60 - 20, 130 + r * 50, 60, 50); }
    ctx.fillStyle = '#c98a4a'; ctx.fillRect(0, 0, 1280, 118); ctx.fillStyle = INK; ctx.fillRect(0, 116, 1280, 6);
    for (let i = 0; i < 5; i++) { const x = 60 + i * 250; ctx.fillStyle = '#2f5d46'; ctx.fillRect(x, 22, 190, 74); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(x, 22, 190, 74); ctx.font = '15px VCR, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff4d6'; ['PIE ........ 2', 'MORE PIE ... 3', 'SOUP ....... NO'].forEach((s2, k) => ctx.fillText(s2, x + 14, 46 + k * 20)); }
  }, 1));
  quiet(() => {
    wobRect(AR.X0 - 8, AR.Y0 - 8, AR.W + 16, AR.H + 16, 20, 2); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
    for (const b of d.belts) { ctx.fillStyle = '#6a6480'; ctx.fillRect(AR.X0, b.y, AR.W, b.h); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(AR.X0, b.y, AR.W, b.h); ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 5; const off = ((t * b.v) % 60 + 60) % 60, dir = Math.sign(b.v); ctx.save(); ctx.beginPath(); ctx.rect(AR.X0, b.y, AR.W, b.h); ctx.clip(); for (let x = AR.X0 - 60 + off; x < AR.X1 + 60; x += 60) { ctx.beginPath(); ctx.moveTo(x - dir * 10, b.y + 10); ctx.lineTo(x + dir * 10, b.y + b.h / 2); ctx.lineTo(x - dir * 10, b.y + b.h - 10); ctx.stroke(); } ctx.restore(); }
    for (const sp of m.splats) { ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(sp.r); const cut = Math.floor(sp.r); if (!puppet('splat|' + cut, sp.s * 34, -1, -0.8, 2, 1.6, (k) => splat(k / 34, cut), { frames: 1 })) splat(sp.s, cut); ctx.restore(); }
    PIES.RACKS.forEach(([x, y], i) => still('pierack' + i, d.racks[i], x - 40, y - 36, 80, 72, () => { wobRect(x - 34, y - 30, 68, 60, 30 + i, 2); fillStroke('#8a8296', 4); for (let k = 0; k < 3; k++) { if (k < d.racks[i]) pie(x - 20 + k * 20, y - 6 + (k % 2) * 12, 11, k); else { ctx.beginPath(); ctx.arc(x - 20 + k * 20, y - 6 + (k % 2) * 12, 9, 0, 7); ctx.strokeStyle = 'rgba(42,22,12,.3)'; ctx.lineWidth = 2; ctx.stroke(); } } }));
    const list = ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y);
    for (const p of list) {
      const s = d.pl[p.id];
      if (s.out) { const sx = s.x < AR.CX ? AR.X0 - 34 : AR.X1 + 34, sy = clamp(s.y, AR.Y0 + 20, AR.Y1); drawBlob(sx, sy + 16, 40, p.char, { mood: 'sad' }); ctx.fillStyle = '#fffaf0'; wobPath(sx, sy - 6, 16, 14, 5, 0.2, 10); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); continue; }
      ctx.globalAlpha = s.safe > 0 && Math.floor(t * 10) % 2 ? 0.5 : 1;
      actor('pi' + p.id, s.x, s.y + 18, 46, p.char, { mood: d.winner === p.id ? 'cheer' : s.catchT > 0 ? 'shock' : s.cd > 0.3 ? 'effort' : s.ammo === 0 ? 'worry' : '', look: [s.fx, s.fy], hop: d.winner === p.id });
      ctx.globalAlpha = 1;
      if (s.catchT > 0) { ctx.beginPath(); ctx.arc(s.x, s.y - 6, 34, 0, 7); ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 5; ctx.stroke(); }
      if (s.ammo > 0) pie(s.x + s.fx * 24, s.y - 6 + s.fy * 16, 10, t * 2); // the next pie, held out the way it will go
      for (let k = 0; k < 3; k++) { const full = k < s.ammo; ctx.save(); ctx.translate(s.x - 12 + k * 12, s.y - 44); if (!puppet('ammo' + full, 4.5, -1.6, -1.6, 3.2, 3.2, (r) => ammo(r, full), { frames: 1 })) ammo(4.5, full); ctx.restore(); }
    }
    for (const q of d.pies) { ctx.fillStyle = 'rgba(20,8,30,.25)'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 14, 12, 5, 0, 0, 7); ctx.fill(); pie(q.x, q.y - 8, 13, t * 14); }
  });
  drawFx(); marquee('PIE FIGHT', '#ffe08a');
  txt(d.lobby ? 'WARM UP' : `ROUND ${d.round} OF ${d.rounds}`, 110, 132, 16, INK, 'center'); strip(ps, (p) => d.pts[p.id] || 0, 612, d.winner);
  drawSlam();
}

// ---------------------------------------------------------------- SOUP STORM
function weapon(w, x, y, fx, fy, swing) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(fy, fx) + (swing > 0 ? (0.125 - swing) * 9 : 0));
  if (w === 'chicken') { ctx.beginPath(); ctx.ellipse(26, 0, 20, 8, 0, 0, 7); fillStroke('#ffe08a', 3); ctx.beginPath(); ctx.arc(46, -2, 6, 0, 7); fillStroke('#ffe08a', 3); ctx.fillStyle = '#e8553a'; ctx.fillRect(50, -3, 6, 3); }
  else if (w === 'plunger') { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(34, 0); ctx.stroke(); ctx.strokeStyle = '#c98a4a'; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.arc(38, 0, 9, -1.57, 1.57); ctx.closePath(); fillStroke('#d9463b', 3); }
  else if (w === 'banana') { ctx.beginPath(); ctx.arc(26, 6, 14, 3.5, 5.9); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = '#f0c22a'; ctx.lineWidth = 5; ctx.stroke(); }
  ctx.restore();
}
function drawStorm(d, ps) {
  if (!d.pl) return;
  const m = memOf(d, () => ({})), Sf = d.safe, KY = 0.6;
  events(d, {
    hurt(e) { if (e.dmg > 8) { pow(e.x, e.y - 20, 30 + e.dmg, '#ffe08a'); pop('-' + Math.round(e.dmg), e.x, e.y - 50, { size: 18, color: '#ff9a8a', life: 0.7 }); } },
    out(e) { pow(e.x, e.y - 20, 90, '#f0902a', 'OUT'); shake(0.4); spark('drop', e.x, e.y, 16, { color: '#f0902a', speed: 300, life: 0.7, size: 10 }); },
    open(e) { spark('star', e.x, e.y, 8, { speed: 260 }); pop(STORM.WEAPONS[e.w].name + '!', e.x, e.y - 36, { size: 18, color: '#ffe08a' }); },
    slip(e) { pop('WHOOPS', e.x, e.y - 40, { size: 18, color: '#f0c22a' }); },
    bump(e) { ring(e.x, e.y, 80, '#ffd08a', 0.6); },
    win() { spark('confetti', 475, 240, 50, { speed: 500, life: 1.2 }); },
  });
  full(() => { // soup, everywhere
    sky(0, 720, ['#e8782a', '#f0902a', '#d9661e']);
    for (let i = 0; i < (LITE.on ? 14 : 40); i++) { const x = hash(i, 1) * 1280, y = hash(i, 2) * 720, k = (t * (0.3 + hash(i, 3) * 0.5) + hash(i, 4)) % 1; ctx.beginPath(); ctx.arc(x, y, 4 + k * 16, 0, 7); ctx.strokeStyle = `rgba(255,236,190,${0.7 * (1 - k)})`; ctx.lineWidth = 3; ctx.stroke(); }
    for (let i = 0; i < 8; i++) { const x = hash(i, 7) * 1280, y = 100 + hash(i, 8) * 560; ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(x + Math.sin(t + i) * 30, y - ((t * 30 + i * 40) % 120), 30, 12, 0, 0, 7); ctx.fill(); }
  });
  quiet(() => {
    // the dry ground: what is left of the lot
    const edge = new Path2D(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.283, w = 1 + Math.sin(a * 7 + t * 2) * 0.02 + Math.sin(a * 3 - t * 1.3) * 0.02; const x = Sf.x + Math.cos(a) * Sf.r * w, y = Sf.y + Math.sin(a) * Sf.r * KY * w; i ? edge.lineTo(x, y) : edge.moveTo(x, y); } edge.closePath();
    ctx.fillStyle = '#8d8496'; ctx.fill(edge); ctx.save(); ctx.clip(edge);
    still('dry lot', '', -200, 100, 1400, 620, () => {
    ctx.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 14; i++) ctx.fillRect(-200 + i * 110, 100, 50, 600);
    ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 5; ctx.setLineDash([30, 26]); ctx.beginPath(); ctx.moveTo(-200, AR.CY); ctx.lineTo(1200, AR.CY); ctx.stroke(); ctx.setLineDash([]);
    for (const [x, y, w, h, c] of [[150, 230, 90, 60, '#c98a4a'], [760, 470, 110, 60, '#8a5bd1'], [640, 220, 70, 70, '#3f8f66'], [250, 480, 80, 50, '#d9463b']]) { wobRect(x, y, w, h, x, 2); fillStroke(c, 4); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x + 8, y + 8, w - 16, 8); }
    });
    ctx.restore(); ctx.strokeStyle = '#ffd08a'; ctx.lineWidth = 9; ctx.stroke(edge); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(edge);
    for (const c of d.crates) { crate(c.x - 18, c.y - 16 + Math.sin(t * 3 + c.x) * 2, 36, 32, '#c98a4a', Math.round(c.x)); ctx.font = '20px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeText('?', c.x, c.y + 8); ctx.fillText('?', c.x, c.y + 8); }
    for (const pe of d.peels) { ctx.save(); ctx.translate(pe.x, pe.y); for (let k = 0; k < 3; k++) { ctx.rotate(2.09); ctx.beginPath(); ctx.ellipse(8, 0, 10, 4, 0, 0, 7); fillStroke('#f0c22a', 2.5); } ctx.restore(); }
    const list = ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y);
    for (const p of list) {
      const s = d.pl[p.id];
      if (s.out) { ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(s.x, s.y - 8, 26 + Math.sin(t * 5 + s.x) * 2, 0, 7); ctx.fillStyle = 'rgba(255,208,138,.5)'; ctx.fill(); ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = 3; ctx.stroke(); drawBlob(s.x, s.y + 8, 30, p.char, { mood: 'smug' }); ctx.globalAlpha = 1; continue; }
      ctx.fillStyle = 'rgba(20,8,30,.3)'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 18, 18, 6, 0, 0, 7); ctx.fill();
      if (s.fy < 0) weapon(s.w, s.x, s.y - 6, s.fx, s.fy, s.swing);
      actor('st' + p.id, s.x, s.y + 18, 44, p.char, { mood: d.winner === p.id ? 'cheer' : s.inSoup ? 'scared' : s.slide > 0 ? 'dizzy' : s.swing > 0 ? 'effort' : s.hp < 35 ? 'worry' : '', look: [s.fx, s.fy], rot: s.slide > 0 ? t * 12 : 0, hop: d.winner === p.id });
      if (s.fy >= 0) weapon(s.w, s.x, s.y - 6, s.fx, s.fy, s.swing);
      if (s.inSoup && Math.random() < 0.4) spark('smoke', s.x, s.y - 20, 1, { speed: 40, size: 6, life: 0.6, color: 'rgba(255,255,255,' });
      bar(s.x, s.y - 46, 40, s.hp / 100, s.hp > 50 ? '#7dff8a' : s.hp > 25 ? '#ffe08a' : '#ff5a3a');
    }
    for (const q of d.shots) { ctx.save(); ctx.translate(q.x, q.y - 10); ctx.rotate(Math.atan2(q.vy, q.vx) + (q.w === 'banana' ? t * 14 : 0)); if (q.w === 'plunger') { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(6, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(10, 0, 9, -1.57, 1.57); ctx.closePath(); fillStroke('#d9463b', 3); } else { ctx.beginPath(); ctx.arc(0, 4, 12, 3.5, 5.9); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = '#f0c22a'; ctx.lineWidth = 5; ctx.stroke(); } ctx.restore(); }
  });
  drawFx(); marquee('SOUP STORM', '#ffd08a'); strip(ps, (p) => (d.pl[p.id].out ? 'OUT' : Math.max(0, Math.round(d.pl[p.id].hp))), 612, d.winner);
  quiet(() => { wobRect(20, 108, 150, 34, 60, 1.5); fillStroke('#17121f', 4); }); txt(d.lobby ? 'WARM UP' : `${d.alive} LEFT`, 95, 126, 18, '#ffe08a', 'center');
  drawSlam();
}

// ---------------------------------------------------------------- DEMOLITION DERBY
function drawDemo(d, ps) {
  if (!d.pl) return;
  const { CX, CY, RX, RY, R } = DEMO, m = memOf(d, () => ({ skids: [], at: {} }));
  events(d, {
    crash(e) { pow(e.x, e.y - 8, e.big ? 90 : 50, '#ffe08a', e.big ? 'CRUNCH' : ''); spark('line', e.x, e.y, e.big ? 14 : 6, { color: '#ffe08a', speed: 400, life: 0.3, g: 0, size: 9 }); if (e.big) shake(0.45); else shake(0.15); },
    wreck(e) { pow(e.x, e.y - 8, 120, '#ff8a3a', 'BOOM'); shake(0.7); spark('smoke', e.x, e.y, 16, { speed: 160, size: 14, life: 1.2, color: 'rgba(40,30,40,' }); spark('line', e.x, e.y, 18, { color: '#ff8a3a', speed: 500, life: 0.5, g: 200, size: 10 }); },
    oil(e) { pop('OIL!', e.x, e.y - 30, { size: 18, color: '#cdb8ee' }); },
    win() { spark('confetti', 475, 240, 50, { speed: 500, life: 1.2 }); },
  });
    scene('demo bowl', '', -OX, 0, 1280, 720, () => {
  full(() => { // night at the speedway: stands all round, floodlights, a bowl of dirt
    sky(0, 720, ['#141024', '#241a44', '#141024']);
    const CR = ['#e8553a', '#f0c22a', '#4a6fd1', '#e86fa8', '#8a5bd1', '#3fb0a8', '#fff4d6', '#5bb04a'];
    for (let ring2 = 0; ring2 < 3; ring2++) for (let i = 0; i < 70; i++) { const a = (i / 70) * 6.283 + ring2 * 0.04, rx = RX + 70 + ring2 * 34, ry = RY + 62 + ring2 * 30, x = 165 + CX + Math.cos(a) * rx, y = CY + Math.sin(a) * ry - Math.abs(Math.sin(t * (4 + hash(i, ring2) * 3) + i)) * 5; if (y < 110 || y > 706) continue; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fillStyle = CR[Math.floor(hash(i, ring2 + 9) * CR.length)]; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
    for (const [x, y] of [[90, 130], [1190, 130], [90, 640], [1190, 640]]) spot(x, y, 165 + CX + (x < 640 ? -120 : 120), CY, 240, 110, 'rgba(255,244,200,', 0.06);
  });
  quiet(() => {
    ctx.beginPath(); ctx.ellipse(CX, CY, RX + 24, RY + 22, 0, 0, 7); fillStroke('#2a2233', 6);
    for (let i = 0; i < 64; i++) { const a = (i / 64) * 6.283; ctx.beginPath(); ctx.arc(CX + Math.cos(a) * (RX + 12), CY + Math.sin(a) * (RY + 11), 9, 0, 7); fillStroke(i % 2 ? '#17121f' : '#3a3050', 2.5); }
    ctx.beginPath(); ctx.ellipse(CX, CY, RX, RY, 0, 0, 7); fillStroke('#a8743e', 5);
    ctx.save(); ctx.beginPath(); ctx.ellipse(CX, CY, RX - 3, RY - 3, 0, 0, 7); ctx.clip();
    for (let i = 0; i < 26; i++) { ctx.fillStyle = i % 2 ? 'rgba(90,58,34,.22)' : 'rgba(214,170,110,.2)'; ctx.beginPath(); ctx.ellipse(CX + (hash(i, 1) - 0.5) * RX * 1.8, CY + (hash(i, 2) - 0.5) * RY * 1.8, 30 + hash(i, 3) * 50, 10 + hash(i, 4) * 16, hash(i, 5) * 3, 0, 7); ctx.fill(); }
    ctx.restore(); }); });
  quiet(() => {
    ctx.save(); ctx.beginPath(); ctx.ellipse(CX, CY, RX - 3, RY - 3, 0, 0, 7); ctx.clip();
    // skid marks: every car leaves two lines where it has been
    for (const p of ps) { const s = d.pl[p.id]; if (s.out) continue; const last = m.at[p.id]; if (!last || Math.hypot(last[0] - s.x, last[1] - s.y) > 14) { m.at[p.id] = [s.x, s.y]; m.skids.push([s.x, s.y, s.h]); if (m.skids.length > (LITE.on ? 180 : 420)) m.skids.splice(0, 60); } }
    ctx.fillStyle = 'rgba(60,36,20,.3)'; ctx.beginPath(); for (const [x, y, h] of m.skids) for (const o of [-9, 9]) { const sx = x - Math.sin(h) * o, sy = y + Math.cos(h) * o; ctx.moveTo(sx + 3.5, sy); ctx.arc(sx, sy, 3.5, 0, 7); } ctx.fill();
    for (const ol of d.oil) { wobPath(ol.x, ol.y, 26, 15, Math.round(ol.x), 0.14, 12); ctx.fillStyle = 'rgba(20,14,34,.85)'; ctx.fill(); ctx.fillStyle = 'rgba(160,120,255,.35)'; ctx.beginPath(); ctx.ellipse(ol.x - 6, ol.y - 3, 9, 4, 0.3, 0, 7); ctx.fill(); }
    // the ring of fire
    if (d.k < 1) { const flames = LITE.on ? 28 : 44; ctx.beginPath(); ctx.ellipse(CX, CY, RX, RY, 0, 0, 7); ctx.ellipse(CX, CY, RX * d.k, RY * d.k, 0, 0, 7, true); ctx.fillStyle = 'rgba(255,90,30,.3)'; ctx.fill('evenodd'); for (let i = 0; i < flames; i++) { const a = (i / flames) * 6.283, x = CX + Math.cos(a) * RX * d.k, y = CY + Math.sin(a) * RY * d.k, h = 16 + Math.sin(t * 9 + i * 1.7) * 7; ctx.beginPath(); ctx.moveTo(x - 9, y + 4); ctx.quadraticCurveTo(x - 4, y - h * 0.5, x, y - h); ctx.quadraticCurveTo(x + 5, y - h * 0.4, x + 9, y + 4); ctx.closePath(); fillStroke(i % 2 ? '#ff8a3a' : '#ffd23f', 2); } }
    ctx.restore();
    const list = ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y);
    for (const p of list) {
      const s = d.pl[p.id], c = col(p);
      ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 8, 26, 14, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.h);
      for (const [wx, wy] of [[-14, -15], [14, -15], [-14, 15], [14, 15]]) { ctx.fillStyle = INK; ctx.fillRect(wx - 7, wy - 4, 14, 8); }
      wobRect(-25, -14, 50, 28, 50, 1.5); fillStroke(s.out ? '#3a3040' : c, 4);
      ctx.fillStyle = s.out ? '#2a2233' : '#cfd6ff'; ctx.fillRect(2, -10, 10, 20); ctx.fillStyle = '#c9c9d6'; ctx.fillRect(22, -13, 6, 26); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(22, -13, 6, 26);
      if (!s.out) { ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(-12, 0, 8, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.restore();
      if (!s.out) { actor('dm' + p.id, s.x, s.y + 2, 26, p.char, { still: true, lean: 0, mood: d.winner === p.id ? 'cheer' : s.spin > 0 ? 'dizzy' : s.burn ? 'scared' : s.hp < 30 ? 'worry' : 'effort' }); ctx.font = '11px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(String(ps.indexOf(p) + 1), s.x - Math.cos(s.h) * 12, s.y - Math.sin(s.h) * 12 + 4); bar(s.x, s.y - 34, 40, s.hp / 100, s.hp > 60 ? '#7dff8a' : s.hp > 30 ? '#ffe08a' : '#ff5a3a'); }
      if (s.out || s.hp < 60) { if (Math.random() < (s.out ? 0.5 : s.hp < 30 ? 0.6 : 0.25)) spark('smoke', s.x, s.y - 8, 1, { speed: 50, size: 8, life: 0.9, color: s.hp < 30 || s.out ? 'rgba(40,30,40,' : 'rgba(200,200,210,' }); }
      if (s.out || s.hp < 30) { for (let k = 0; k < 3; k++) { const fx = s.x - 8 + k * 8, h = 12 + Math.sin(t * 12 + k * 2 + s.x) * 5; ctx.beginPath(); ctx.moveTo(fx - 6, s.y - 6); ctx.quadraticCurveTo(fx, s.y - 6 - h * 2, fx + 6, s.y - 6); ctx.closePath(); fillStroke(k % 2 ? '#ffd23f' : '#ff8a3a', 2); } }
    }
    // the blimps: a shadow on the dirt, and the thing itself high above it
    for (const p of ps) { const s = d.pl[p.id]; if (!s.out) continue; const b = s.blimp; ctx.fillStyle = 'rgba(20,8,30,.3)'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 30, 12, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(b.x, b.y - 80 + Math.sin(t * 2 + b.x) * 4, 40, 18, 0, 0, 7); fillStroke(col(p), 4); wobRect(b.x - 12, b.y - 66 + Math.sin(t * 2 + b.x) * 4, 24, 12, 3, 1); fillStroke('#fffaf0', 3); drawBlob(b.x, b.y - 54 + Math.sin(t * 2 + b.x) * 4, 18, p.char, {}); if (b.cd <= 0) { ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, 7); ctx.strokeStyle = '#cdb8ee'; ctx.lineWidth = 3; ctx.stroke(); } }
  });
  drawFx(); marquee('DEMOLITION DERBY', '#ff9a8a'); strip(ps, (p) => (d.pl[p.id].out ? 'OUT' : Math.max(0, Math.round(d.pl[p.id].hp))), 612, d.winner);
  quiet(() => { wobRect(20, 108, 150, 34, 60, 1.5); fillStroke('#17121f', 4); }); txt(d.lobby ? 'WARM UP' : `${d.alive} RUNNING`, 95, 126, 17, '#ffe08a', 'center');
  if (d.k < 1 && !d.lobby) txt('THE FIRE IS CLOSING', 820, 126, 16, '#ff8a3a', 'center', 4);
  drawSlam();
}
export const DRAW6B = { pies: drawPies, storm: drawStorm, demo: drawDemo };

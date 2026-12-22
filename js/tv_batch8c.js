// How CRASH TEST BLOBS looks on the TV: the whole set from the side, a cannon, every flight. Rules in batch8c.js.
import { CRASH, PROPS } from './crash_sim.js?v=12220054';
import { drawVote } from './tv_batch8a.js?v=12220054';
import { ctx, t, INK, PAPER, hash, wobRect, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, charById } from './draw.js?v=12220054';
import { full, events, actor, react, spark, pop, pow, drawFx, slam, drawSlam, sky, glow, marquee, tagAt, shake, clamp, lerp } from './show.js?v=12220054';
const mems = new WeakMap();
const memOf = (d, init) => { let m = mems.get(d); if (!m) { m = init(); mems.set(d, m); } return m; };
const col = (p) => charById(p.char).color;
const strip = (ps, val, y = 612, hi = null) => { const n = ps.length, bw = Math.min(112, 900 / n), sx = 475 - (n * bw) / 2; ps.forEach((p, i) => { const x = sx + i * bw; quiet(() => { wobRect(x + 2, y, bw - 4, 40, 40 + i, 1.5); fillStroke(p.id === hi ? '#ffe08a' : PAPER, 3.5); drawBlob(x + 19, y + 37, 28, p.char, {}); }); txtFit(p.name, x + 36, y + 13, bw - 42, 11, INK); txt(String(val(p)), x + bw - 10, y + 27, 17, INK, 'right'); }); };
function prop(p, x, y, s, wreck) {
  const P = PROPS[p.kind], w = P[1] * 1.1 * s, h = P[2] * s;
  if (wreck) { ctx.fillStyle = 'rgba(42,22,12,.3)'; for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(x + (hash(p.id, i) - 0.5) * w * 2.4, y - 3 - hash(p.id, i, 2) * 6 * s); ctx.rotate(hash(p.id, i, 3) * 6); ctx.fillStyle = P[4]; ctx.fillRect(-w * 0.3, -3 * s, w * 0.6, 6 * s); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-w * 0.3, -3 * s, w * 0.6, 6 * s); ctx.restore(); } return; }
  ctx.lineJoin = 'round';
  if (p.kind === 0) { ctx.beginPath(); ctx.rect(x - w, y - h, w * 2, h); fillStroke(P[4], 4); ctx.strokeStyle = 'rgba(42,22,12,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - w, y - h); ctx.lineTo(x + w, y); ctx.stroke(); ctx.fillStyle = '#8ac0e0'; ctx.fillRect(x - w * 0.5, y - h * 0.7, w * 0.4, h * 0.3); ctx.fillRect(x + w * 0.1, y - h * 0.7, w * 0.4, h * 0.3); }
  else if (p.kind === 1) { ctx.beginPath(); ctx.rect(x - w, y - h, w * 2, h); fillStroke('rgba(154,214,255,.6)', 4); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x, y); ctx.moveTo(x - w, y - h / 2); ctx.lineTo(x + w, y - h / 2); ctx.stroke(); }
  else if (p.kind === 2) { for (let i = 0; i < 3; i++) { const ww = w * (1 - i * 0.24), yy = y - (h / 3) * i; ctx.beginPath(); ctx.rect(x - ww, yy - h / 3, ww * 2, h / 3); fillStroke(i % 2 ? '#fffaf0' : P[4], 3.5); } ctx.beginPath(); ctx.arc(x, y - h - 5 * s, 6 * s, 0, 7); fillStroke('#d9463b', 3); }
  else if (p.kind === 3) { ctx.beginPath(); ctx.rect(x - w, y - h, w * 2, h * 0.7); fillStroke(P[4], 4); ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - w * 0.9, y - h * 0.44, w * 1.8, h * 0.12); ctx.strokeStyle = INK; ctx.lineWidth = 4; for (const sx of [-0.8, 0.8]) { ctx.beginPath(); ctx.moveTo(x + w * sx, y - h * 0.3); ctx.lineTo(x + w * sx, y); ctx.stroke(); } }
  else if (p.kind === 4) { ctx.strokeStyle = INK; ctx.lineWidth = 5; for (const sx of [-0.8, 0.8]) { ctx.beginPath(); ctx.moveTo(x + w * sx, y); ctx.lineTo(x + w * sx * 0.7, y - h * 0.7); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(x - w * 0.8, y - h * 0.3); ctx.lineTo(x + w * 0.8, y - h * 0.5); ctx.stroke(); ctx.beginPath(); ctx.rect(x - w * 1.2, y - h, w * 2.4, h * 0.32); fillStroke(P[4], 4); ctx.beginPath(); ctx.moveTo(x - w * 1.3, y - h); ctx.lineTo(x, y - h * 1.16); ctx.lineTo(x + w * 1.3, y - h); ctx.closePath(); fillStroke('#d9463b', 4); }
  else { ctx.strokeStyle = INK; ctx.lineWidth = 6; for (const sx of [-0.7, 0.7]) { ctx.beginPath(); ctx.moveTo(x + w * sx, y); ctx.lineTo(x + w * sx, y - h * 0.5); ctx.stroke(); } ctx.beginPath(); ctx.rect(x - w, y - h, w * 2, h * 0.52); fillStroke(P[4], 5); ctx.font = `${Math.max(9, 22 * s)}px VCR, monospace`; ctx.textAlign = 'center'; ctx.fillStyle = '#d9463b'; ctx.fillText('GOLDEN', x, y - h * 0.76); ctx.fillText('SOUP', x, y - h * 0.58); for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x - w * 0.9 + i * w * 0.3, y - h, 3 * s, 0, 7); ctx.fillStyle = (i + Math.floor(t * 4)) % 2 ? '#fffaf0' : '#d9463b'; ctx.fill(); } }
}
function drawCrash(d, ps) {
  if (!d.pl) return;
  if (drawVote(d)) return;
  const m = memOf(d, () => ({ cam: 0, s: 0.36, trail: {}, boomAt: -9, k: -1, land: {} })), GY = 540;
  if (m.k !== d.k) { m.k = d.k; m.trail = {}; m.cam = 0; m.s = 0.36; m.land = {}; }
  const fl = ps.map((p) => d.pl[p.id].f).filter((f) => f && !f.done), flying = d.phase === 'fly' && fl.length;
  // the camera frames whoever is still moving
  const x0 = flying ? Math.min(...fl.map((f) => f.x)) - 260 : -140, x1 = flying ? Math.max(...fl.map((f) => f.x)) + 520 : CRASH.LEN + 120, hi = flying ? Math.max(...fl.map((f) => f.y)) : 0;
  const want = clamp(Math.min(900 / (x1 - x0), 390 / (hi + 190)), 0.34, 0.95); m.s += (want - m.s) * 0.06; m.cam += (clamp(x0, -140, CRASH.LEN) - m.cam) * 0.07;
  const s = m.s, X = (x) => 25 + (x - m.cam) * s, Y = (y, z = 0) => GY - y * s + z * 0.12 * s;
  events(d, {
    boom() { m.boomAt = t; shake(0.9); for (let i = 0; i < 3; i++) spark('smoke', X(40), Y(60), 10, { speed: 160, size: 16, life: 1.2, color: 'rgba(90,80,90,' }); pow(X(70), Y(70), 130, '#ffe08a', 'BOOM'); },
    smash(e) { const p = d.set[e.id]; if (!p) return; const P = PROPS[p.kind]; pow(X(p.x), Y(P[2] * 0.5, p.z), 40 + P[3] * 12, P[3] >= 5 ? '#ffe08a' : '#fff4d6'); spark('line', X(p.x), Y(P[2] * 0.5, p.z), 8 + P[3] * 2, { color: P[4], speed: 380, life: 0.6 }); spark('dust', X(p.x), Y(10, p.z), 8, { speed: 120, size: 8, life: 0.7 }); pop('+' + e.v, X(p.x), Y(P[2], p.z) - 20, { size: 18 + P[3] * 2, color: '#7dff8a', life: 1 }); shake(0.1 + P[3] * 0.05); react('cr' + e.pid, 'cheer', 0.7); if (p.kind === 5) slam('THE SIGN!', { size: 80, color: '#ffe08a', y: 200, life: 1.2 }); },
    bonk(e) { pow(X(e.x), Y(e.y), 80, '#ff5a3a', 'BONK'); react('cr' + e.w, 'smug', 1.2); react('cr' + e.l, 'dizzy', 1.2); shake(0.3); },
    tally(e) { const p = ps.find((q) => q.id === e.pid); if (p && !d.lobby) slam('BEST CRASH', { size: 76, color: '#ffe08a', y: 190, life: 2.6, sub: `${p.name}: ${d.pl[p.id].got}` }); },
    set(e) { react('cr' + e.pid, 'worry', 2); },
  });
  full(() => { // the backlot at noon: sky, the studio wall, the long strip of set
    sky(0, 720, ['#5ab0ff', '#a8d8ff', '#e9f4ff']);
    for (let i = 0; i < 7; i++) { const x = ((i * 260 - m.cam * s * 0.2) % 1700 + 1700) % 1700 - 200; ctx.fillStyle = 'rgba(255,255,255,.9)'; for (const [dx, r] of [[0, 34], [44, 24], [-42, 22]]) { ctx.beginPath(); ctx.ellipse(x + dx, 130 + (i % 3) * 50, r * 1.5, r * 0.8, 0, 0, 7); ctx.fill(); } }
    for (let i = 0; i < 14; i++) { const x = ((i * 190 - m.cam * s * 0.5) % 2200 + 2200) % 2200 - 300, h = 90 + hash(i, 5) * 120; ctx.fillStyle = ['#b9a8c9', '#c9b08a', '#a8a0b8'][i % 3]; ctx.fillRect(x, GY - 40 - h, 150, h + 40); ctx.strokeStyle = 'rgba(42,22,12,.25)'; ctx.lineWidth = 4; ctx.strokeRect(x, GY - 40 - h, 150, h + 40); ctx.font = '26px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(42,22,12,.25)'; ctx.fillText('STAGE ' + (i + 1), x + 75, GY - 60 - h * 0.5); }
    ctx.fillStyle = '#c9b08a'; ctx.fillRect(0, GY - 14, 1280, 200); ctx.fillStyle = INK; ctx.fillRect(0, GY - 16, 1280, 5); ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 30; i++) ctx.fillRect(((i * 120 - m.cam * s) % 1500 + 1500) % 1500 - 100, GY + 20, 50 * s * 2.6, 8);
  });
  quiet(() => {
    // distance posts
    for (let xm = 500; xm <= CRASH.LEN; xm += 500) { const x = X(xm); if (x < -40 || x > 990) continue; ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - 3, GY - 40 * s - 14, 6, 40 * s + 14); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x - 3, GY - 40 * s - 14, 6, 40 * s + 14); ctx.font = `${Math.max(10, 26 * s)}px VCR, monospace`; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(xm / 10 + ' m', x, GY + 44); }
    // the set, back lane first. Smashed props leave bits on the floor
    for (const p of d.set.slice().sort((a, b) => a.z - b.z)) { const x = X(p.x); if (x < -120 || x > 1100) continue; prop(p, x, Y(0, p.z), s, !!d.gone[p.id]); }
    // the cannon, and Hosto with the plunger
    const cx = X(0), cy = Y(30), rec = clamp(1 - (t - m.boomAt) / 0.4); ctx.save(); ctx.translate(cx - rec * 30 * s, cy); ctx.scale(s * 2.2, s * 2.2); ctx.save(); ctx.rotate(-CRASH.ANGLE); wobRect(-30, -20, 90, 40, 7, 1); fillStroke('#3a3050', 4); wobRect(52, -24, 14, 48, 8, 1); fillStroke('#d9463b', 4); ctx.restore(); ctx.beginPath(); ctx.arc(0, 16, 22, 0, 7); fillStroke('#8a5a3a', 4); ctx.beginPath(); ctx.arc(0, 16, 6, 0, 7); fillStroke('#f0c22a', 2); ctx.restore();
    drawHosto(X(-90), Y(0) - 4, 110 * s + 20, d.phase === 'count');
    // whoever is still in the barrel peeks out, with their power shown once it is set
    if (d.phase === 'aim' || d.phase === 'count') ps.forEach((p, i) => { const pw = d.pl[p.id].power, n = ps.length, x = 300 + (i - (n - 1) / 2) * Math.min(100, 620 / n) + 170, y = 330; actor('cr' + p.id, x, y, 64, p.char, { mood: pw == null ? 'worry' : 'effort', sy: d.phase === 'count' ? 0.9 + Math.sin(t * 40) * 0.04 : 1 }); wobRect(x - 36, y + 10, 72, 16, 60 + i, 1); fillStroke('#17121f', 3); if (pw != null) { ctx.fillStyle = pw > 0.8 ? '#d9463b' : pw > 0.5 ? '#f0c22a' : '#4a8fd1'; ctx.fillRect(x - 33, y + 13, 66 * pw, 10); } else { ctx.fillStyle = '#ffe08a'; ctx.fillRect(x - 33 + 60 * Math.abs(Math.sin(t * 3 + i)), y + 13, 6, 10); } });
    // flights: a ribbon each, then the blob
    for (const p of ps) { const f = d.pl[p.id].f; if (!f || d.phase === 'aim' || d.phase === 'count') continue; const tr = m.trail[p.id] || (m.trail[p.id] = []); if (!f.done) { const last = tr[tr.length - 1]; if (!last || Math.hypot(last[0] - f.x, last[1] - f.y) > 14) tr.push([f.x, f.y, f.z]); if (tr.length > 400) tr.shift(); } else if (!m.land[p.id]) { m.land[p.id] = 1; spark('dust', X(f.x), Y(0, f.z), 10, { speed: 140, size: 9, life: 0.8 }); }
      ctx.strokeStyle = col(p); ctx.lineWidth = Math.max(2, 7 * s); ctx.lineCap = 'round'; ctx.globalAlpha = 0.7; ctx.beginPath(); tr.forEach((q, i) => (i ? ctx.lineTo(X(q[0]), Y(q[1] + 20, q[2])) : ctx.moveTo(X(q[0]), Y(q[1] + 20, q[2])))); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      const size = clamp(70 * s + 14, 30, 70); ctx.fillStyle = 'rgba(42,22,12,.2)'; ctx.beginPath(); ctx.ellipse(X(f.x), Y(0, f.z), size * 0.4, size * 0.12, 0, 0, 7); ctx.fill();
      actor('cr' + p.id, X(f.x), Y(f.y, f.z) + 4, size, p.char, { still: true, lean: 0, mood: f.done ? 'dizzy' : f.air ? 'scared' : 'effort', rot: f.done ? 1.4 : f.air ? t * 9 + p.id.length : 0.4 }); if (d.pl[p.id].got) tagAt('+' + d.pl[p.id].got, X(f.x), Y(f.y, f.z) - size - 6, 13, '#ffe08a'); }
  });
  drawFx(); marquee('CRASH TEST BLOBS', '#ffb05a');
  if (d.lobby) tagAt('WARM UP', 76, 126, 15); else { txt(`LAUNCH ${d.k + 1} OF ${d.shots}`, 800, 66, 15, INK, 'center'); if (d.k === d.shots - 1 && d.shots > 1) tagAt('DOUBLE POINTS', 800, 92, 14, '#d9463b', '#fff4d6'); }
  if (d.phase === 'aim') wobText('STOP THE NEEDLE ON YOUR PHONE', 475, 200, 34, '#ffe08a', 7, 3, 860); if (d.phase === 'count') wobText('3  2  1', 475, 210, 70, '#ffe08a', 10, 4);
  strip(ps, (p) => d.pts[p.id] || 0, 612, d.phase === 'tally' ? d.best : null);
  drawSlam();
}
export const DRAW8C = { crash: drawCrash };

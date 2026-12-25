// How production batch 2, first half, looks on the TV. Rules in batch6a.js.
//   PAPARAZZI: a premiere at night. RUNAWAY TRAM: the tour tram at full speed, from the side. HOSTO'S TURNTABLE: a record the size of a stage.
import { PAPZ, TRAM, TURN } from './batch6a.js?v=12251415';
import { AR } from './arena.js?v=12251415';
import { ctx, t, S, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, drawZimblort, quiet, charById, still, puppet } from './draw.js?v=12251415';
import { strip, tagAt, full, events, actor, react, spark, pop, pow, ring, drawFx, slam, drawSlam, sky, glow, spot, vignette, fan, spectators, marquee, shake, clamp, lerp, ease, colorOf, scene, OX } from './show.js?v=12251415';

const mems = new WeakMap();
const memOf = (d, init) => { let m = mems.get(d); if (!m) { m = init(); mems.set(d, m); } return m; };
const scoreStrip = (ps, d, y = 610, hi = null) => strip(ps, (p) => Math.floor((d.pts && d.pts[p.id]) || 0), y, hi);

// ---------------------------------------------------------------- PAPARAZZI
function polaroid(x, y, w, shot, ps, rot, cap) {
  const h = w * 0.98, pw = w - 14, ph = pw * PAPZ.FH / PAPZ.FW, k = pw / PAPZ.FW;
  quiet(() => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.fillRect(-w / 2 + 5, -h / 2 + 6, w, h);
    wobRect(-w / 2, -h / 2, w, h, 70, 1); fillStroke('#fffaf0', 3.5);
    ctx.save(); ctx.beginPath(); ctx.rect(-pw / 2, -h / 2 + 7, pw, ph); ctx.clip(); ctx.fillStyle = '#b02a3a'; ctx.fillRect(-pw / 2, -h / 2 + 7, pw, ph); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-pw / 2, -h / 2 + 7, pw, ph * 0.4);
    const cy = -h / 2 + 7 + ph / 2;
    if (shot.zim) drawZimblort(shot.zx * k, cy + shot.zy * k + 16 * k, 76 * k);
    shot.who.forEach((id, i) => { const p = ps.find((q) => q.id === id); if (p) drawBlob(shot.at[i][0] * k, cy + shot.at[i][1] * k + 20 * k, 52 * k, p.char, { mood: 'cheer' }); });
    ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-pw / 2, -h / 2 + 7, pw, ph);
    ctx.font = `${Math.max(9, w * 0.085)}px VCR, monospace`; ctx.textAlign = 'center'; ctx.fillStyle = shot.clean ? '#2a8a3e' : shot.zim ? '#d9463b' : '#6a5a50'; ctx.fillText(cap, 0, h / 2 - 7);
    ctx.restore();
  });
}
function drawPapz(d, ps) {
  if (!d.pl) return;
  const m = memOf(d, () => ({ flash: -9, fans: null })), F = d.frame, Z = d.zim, cam = ps.find((p) => p.id === d.cam);
  events(d, {
    flash(e) { m.flash = t; shake(0.3); pop(e.clean ? 'CLEAN SHOT! +3' : e.zim ? 'PHOTOBOMBED!' : e.n ? 'NO STAR' : 'NOTHING', e.x, e.y - PAPZ.FH / 2 - 16, { size: 24, color: e.clean ? '#7dff8a' : '#ffe08a', life: 1.3 }); },
    cam() { slam('NEW PHOTOGRAPHER', { size: 60, color: '#ff9ad0', y: 300, life: 1.2, shake: 0 }); },
  });
  full(() => { // a premiere: searchlights, the theatre, the carpet, the crowd behind the ropes
    sky(0, 720, ['#1a1030', '#3a2166', '#2a1b3a']);
    for (let i = 0; i < 3; i++) { const a = -1.57 + Math.sin(t * 0.5 + i * 2) * 0.5, x = 200 + i * 440; ctx.fillStyle = 'rgba(255,244,200,.08)'; ctx.beginPath(); ctx.moveTo(x, 150); ctx.lineTo(x + Math.cos(a - 0.09) * 900, 150 + Math.sin(a - 0.09) * 900); ctx.lineTo(x + Math.cos(a + 0.09) * 900, 150 + Math.sin(a + 0.09) * 900); ctx.closePath(); ctx.fill(); }
    still('premiere bulbs' + Math.floor(t * 4) % 3, '', 0, 56, 1280, 66, () => { ctx.fillStyle = '#17121f'; ctx.fillRect(0, 60, 1280, 56); for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(16 + i * 32, 112, 5, 0, 7); ctx.fillStyle = (i + Math.floor(t * 4)) % 3 ? '#8a6a3a' : '#ffe08a'; ctx.fill(); } }, 1);
    ctx.fillStyle = '#8f1f2e'; ctx.fillRect(0, 116, 1280, 604); ctx.fillStyle = '#b02a3a'; ctx.fillRect(165 + AR.X0 - 14, AR.Y0 - 10, AR.W + 28, AR.H + 20);
    ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 12; i++) ctx.fillRect(165 + AR.X0 + i * 80, AR.Y0 - 10, 40, AR.H + 20);
  });
  if (!m.fans) m.fans = spectators(ps, 14);
  quiet(() => {
    const lit = t - m.flash < 0.9 ? 'cheer' : '';
    m.fans.forEach((f, i) => { const top = i % 2 === 0, x = (top ? 70 : 110) + Math.floor(i / 2) * 120; if (top) fan(i, x, AR.Y0 - 14, 40, f.char, [Z.x, Z.y], lit); });
    for (const y of [AR.Y0 - 8, AR.Y1 + 10]) still('premiere rope' + y, '', AR.X0 - 30, y - 24, AR.X1 - AR.X0 + 160, 44, () => { ctx.strokeStyle = '#f0c22a'; ctx.lineWidth = 5; ctx.beginPath(); for (let x = AR.X0 - 10; x <= AR.X1 + 10; x += 110) { ctx.moveTo(x, y - 8); ctx.quadraticCurveTo(x + 55, y + 10, x + 110, y - 8); } ctx.stroke(); for (let x = AR.X0 - 10; x <= AR.X1 + 20; x += 110) { ctx.beginPath(); ctx.arc(x, y - 10, 6, 0, 7); fillStroke('#f0c22a', 3); } }, 1);
    for (let i = 0; i < 5; i++) if (hash(i, Math.floor(t * 3)) > 0.72) { const x = 60 + hash(i, Math.floor(t * 3) + 1) * 830; ctx.fillStyle = '#fff'; ctx.beginPath(); for (let q = 0; q < 8; q++) { const rr = q % 2 ? 3 : 11, a = q * Math.PI / 4; ctx.lineTo(x + Math.cos(a) * rr, AR.Y0 - 40 + Math.sin(a) * rr); } ctx.fill(); }
    // everybody on the carpet, back to front
    const list = [{ y: Z.y, draw: () => { ctx.fillStyle = 'rgba(20,8,30,.3)'; ctx.beginPath(); ctx.ellipse(Z.x, Z.y + 16, 22, 7, 0, 0, 7); ctx.fill(); glow(Z.x, Z.y - 20, 70, '#ffe08a', 0.35); drawZimblort(Z.x, Z.y + 16 - Math.abs(Math.sin(t * 6)) * 4, 76); ctx.save(); ctx.translate(Z.x, Z.y - 74 - Math.abs(Math.sin(t * 4)) * 6); ctx.beginPath(); for (let q = 0; q < 10; q++) { const rr = q % 2 ? 6 : 14, a = q * Math.PI / 5 - 1.57; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); fillStroke('#ffe08a', 3); ctx.restore(); } }];
    for (const p of ps) { if (p.id === d.cam) continue; const s = d.pl[p.id]; list.push({ y: s.y, draw: () => { actor('pz' + p.id, s.x, s.y + 20, 52, p.char, { mood: t - m.flash < 0.8 ? 'cheer' : s.dash > 0 ? 'effort' : '', look: [clamp((F.x - s.x) / 200, -1, 1), clamp((F.y - s.y) / 200, -1, 1)] }); } }); }
    list.sort((a, b) => a.y - b.y).forEach((o) => o.draw());
    // the viewfinder
    const { FW, FH, CHARGE } = PAPZ, x0 = F.x - FW / 2, y0 = F.y - FH / 2, ch = F.charge > 0 ? F.charge / CHARGE : 0, hot = ch > 0;
    ctx.fillStyle = hot ? `rgba(255,255,255,${0.08 + ch * 0.22})` : 'rgba(255,255,255,.07)'; ctx.fillRect(x0, y0, FW, FH);
    ctx.strokeStyle = hot ? (Math.floor(t * 14) % 2 ? '#ff5a3a' : '#fff') : '#fff4d6'; ctx.lineWidth = hot ? 7 : 5; ctx.lineCap = 'round';
    for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x0 + FW, y0, -1, 1], [x0, y0 + FH, 1, -1], [x0 + FW, y0 + FH, -1, -1]]) { ctx.beginPath(); ctx.moveTo(cx + sx * 34, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * 28); ctx.stroke(); }
    ctx.lineCap = 'butt'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(F.x - 10, F.y); ctx.lineTo(F.x + 10, F.y); ctx.moveTo(F.x, F.y - 10); ctx.lineTo(F.x, F.y + 10); ctx.stroke();
    if (hot) { ctx.beginPath(); ctx.arc(F.x, F.y, 14 + (1 - ch) * 70, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); }
    if (cam) { drawBlob(x0 + 20, y0 - 4, 34, cam.char, { mood: hot ? 'effort' : '' }); }
  });
  if (cam) txtFit(cam.name, F.x + 12, F.y - PAPZ.FH / 2 - 12, 150, 14, '#fff4d6', 'center', 4);
  // film left
  quiet(() => { wobRect(20, 108, 190, 34, 60, 1.5); fillStroke('#17121f', 4); for (let i = 0; i < PAPZ.FILM; i++) { wobRect(92 + i * 18, 115, 13, 20, 61 + i, 1); fillStroke(i < d.film ? '#ffe08a' : '#3a2a4a', 2); } }); txt('FILM', 54, 126, 15, '#ffe08a', 'center');
  if (!d.lobby) tagAt(`PHOTOGRAPHER ${d.round} OF ${d.rounds}`, 820, 82, 15);
  drawFx(); marquee('PAPARAZZI', '#ff9ad0'); scoreStrip(ps, d, 612, d.cam);
  const fl = clamp(1 - (t - m.flash) / 0.28); if (fl > 0) full(() => { ctx.fillStyle = `rgba(255,255,255,${fl})`; ctx.fillRect(0, 0, 1280, 720); });
  // the newest photos pile up on the right. At the end: the contact sheet
  if (d.show) {
    full(() => { ctx.fillStyle = 'rgba(20,8,30,.82)'; ctx.fillRect(0, 0, 1280, 720); });
    wobText('THE PHOTOS', 475, 150, 50, '#ffe08a', 9, 3);
    d.show.list.forEach((sh, i) => { const cols = Math.min(4, d.show.list.length), col = i % 4, row = Math.floor(i / 4), k = clamp((t - (m.sheet || (m.sheet = t))) * 3 - i * 0.3), x = 475 + (col - (cols - 1) / 2) * 216, y = 290 + row * 216; if (k > 0) polaroid(x, lerp(800, y, ease.outBack(k)), 196, sh, ps, (hash(i, 3) - 0.5) * 0.14, sh.clean ? 'CLEAN SHOT' : sh.zim ? 'PHOTOBOMBED' : 'NO STAR'); });
  } else d.photos.slice(-3).forEach((sh, i, a) => polaroid(1030, 250 + i * 128, 118, sh, ps, (hash(d.photos.length - a.length + i, 3) - 0.5) * 0.2, sh.clean ? 'CLEAN' : sh.zim ? 'BOMBED' : 'NO STAR'));
  drawSlam();
}

// ---------------------------------------------------------------- RUNAWAY TRAM
function drawTram(d, ps) {
  if (!d.pl) return;
  const { Y, CAR, X0 } = TRAM, m = memOf(d, () => ({ scroll: 0, at: t, lost: [], bonk: {} })), dt = clamp(t - m.at, 0, 0.1); m.at = t; m.scroll += (d.speed || 380) * dt;
  const back = X0 + (3 - d.cars) * CAR, rx = X0 + 3 * CAR, wob = d.drop > 0 ? Math.sin(t * 40) * 5 : 0;
  events(d, {
    bonk(e) { pow(e.x, Y - 30, 60, e.kind === 'sign' ? '#ffb02e' : '#9ad6ff', 'BONK'); shake(0.3); spark('star', e.x, Y - 40, 8, { speed: 320 }); },
    shove(e) { pow(e.x, Y - 24, 40, '#fff4d6'); },
    snap(e) { m.lost.push({ x: e.x - CAR, at: t }); shake(0.6); spark('line', e.x, Y + 40, 16, { color: '#ffe08a', speed: 420, life: 0.4, g: 300, size: 10 }); slam('CAR GONE!', { size: 70, color: '#ff8a5a', y: 250, life: 1 }); },
    off(e) { pop('GONE!', e.x, Y - 70, { size: 24, color: '#ff9a8a' }); spark('dust', e.x, Y + 60, 10, { speed: 160, size: 8, life: 0.7 }); },
    plop(e) { spark('drop', e.x, 250, 3, { color: '#fffaf0', speed: 20, g: 1400, life: 0.5, size: 10, dir: 1.57, spread: 0.1 }); },
    win() { spark('confetti', 475, 240, 50, { speed: 500, life: 1.2 }); },
  });
  full(() => { // the lot goes by: sky, hills with the sign, stages, then poles right up close
    sky(0, 470, ['#6ec5ff', '#bfe6ff', '#ffe9c0']);
    for (let i = 0; i < 6; i++) { const x = ((i * 300 - m.scroll * 0.02) % 1700 + 1700) % 1700 - 200, y = 130 + (i * 53) % 120; ctx.fillStyle = 'rgba(255,255,255,.85)'; for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 24], [-32, 8, 22], [8, -16, 24]]) { ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r * 1.4, r * 0.7, 0, 0, 7); ctx.fill(); } }
    ctx.fillStyle = '#9ccf8a'; ctx.beginPath(); ctx.moveTo(0, 400); for (let x = 0; x <= 1280; x += 80) ctx.lineTo(x, 330 + Math.sin((x + m.scroll * 0.04) / 160) * 26); ctx.lineTo(1280, 470); ctx.lineTo(0, 470); ctx.fill();
    { const hx = 1280 - ((m.scroll * 0.04) % 2200); ctx.font = '34px VCR, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#fffaf0'; ctx.fillText('HOSTOWOOD', hx, 330); }
    for (let i = 0; i < 9; i++) { const w = 150 + (i * 53) % 90, x = ((i * 260 - m.scroll * 0.22) % 2340 + 2340) % 2340 - 240, h = 110 + (i * 37) % 90; ctx.fillStyle = ['#e8d3b0', '#d9b98a', '#c9a8d6'][i % 3]; ctx.fillRect(x, 470 - h, w, h); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(x, 470 - h, w, h); ctx.fillStyle = '#6a4a3a'; ctx.fillRect(x + w * 0.35, 470 - 54, w * 0.3, 54); ctx.fillStyle = INK; ctx.font = '16px VCR, monospace'; ctx.fillText('STAGE ' + (i + 1), x + 12, 470 - h + 24); }
    ctx.fillStyle = '#8a8296'; ctx.fillRect(0, 470, 1280, 250); ctx.fillStyle = '#6f6880'; ctx.fillRect(0, 560, 1280, 160);
    ctx.fillStyle = '#fffaf0'; for (let x = -((m.scroll) % 160); x < 1280; x += 160) ctx.fillRect(x, 640, 80, 8);
    ctx.fillStyle = INK; ctx.fillRect(0, 548, 1280, 7); ctx.fillStyle = '#b8b0c4'; ctx.fillRect(0, 541, 1280, 7);
    ctx.fillStyle = '#5a4a3a'; for (let x = -((m.scroll) % 46); x < 1280; x += 46) ctx.fillRect(x, 550, 14, 12);
  });
  quiet(() => {
    ctx.save(); ctx.translate(475, 548); ctx.scale(1.22, 1.22); ctx.translate(-475, -548); // everything on the rails a fifth bigger
    // cars that broke off fall behind
    for (const L of m.lost) { const k = t - L.at, x = L.x - k * k * 380; if (x > -500) car(x, Y, CAR - TRAM.GAP, 0.06 * k, 99); }
    for (let c = 3 - d.cars; c < 3; c++) { const lastC = c === 3 - d.cars && d.drop > 0; car(X0 + c * CAR + (lastC ? -(1.6 - d.drop) * 10 : 0), Y + (lastC ? wob : 0), CAR - TRAM.GAP, lastC ? Math.sin(t * 30) * 0.015 : 0, c); }
    // signs and beams
    for (const ob of d.obs) {
      if (ob.kind === 'sign') { ctx.fillStyle = '#5a4a3a'; ctx.fillRect(ob.x - 5, Y - 24, 10, 130); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(ob.x - 5, Y - 24, 10, 130); ctx.save(); ctx.translate(ob.x, Y - 30); ctx.rotate(Math.PI / 4); wobRect(-22, -22, 44, 44, 3, 1); fillStroke('#ffb02e', 4); ctx.restore(); ctx.font = '20px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText('!', ob.x, Y - 23); }
      else { ctx.fillStyle = '#4a6fd1'; ctx.fillRect(ob.x - 12, 150, 24, Y - 34 - 150); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(ob.x - 12, 150, 24, Y - 34 - 150); for (let q = 0; q < 6; q++) { ctx.fillStyle = q % 2 ? '#ffe08a' : INK; ctx.fillRect(ob.x - 12, Y - 34 - 16 - q * 16, 24, 16); } ctx.strokeRect(ob.x - 12, Y - 34 - 96, 24, 96); }
    }
    // the riders
    for (const p of ps.slice().sort((a, b) => d.pl[a.id].x - d.pl[b.id].x)) {
      const s = d.pl[p.id];
      if (s.out) { const fy = 214 + Math.sin(t * 9 + s.bird.x) * 8; ctx.save(); ctx.translate(s.bird.x, fy); for (const dd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(dd * 22, -22 + Math.sin(t * 22) * 8, 16, 7, dd * (0.4 + Math.sin(t * 22) * 0.5), 0, 7); fillStroke('#e9e4f0', 3); } ctx.restore(); drawBlob(s.bird.x, fy, 34, p.char, { look: [0, 1] }); if (s.bird.cd <= 0) { ctx.beginPath(); ctx.arc(s.bird.x, fy + 10, 5, 0, 7); fillStroke('#fffaf0', 2); } continue; }
      const y = Y - s.y + (s.x < back + CAR && d.drop > 0 ? wob : 0);
      actor('tr' + p.id, s.x, y, 46, p.char, { still: true, lean: 0, walk: Math.abs(s.vx) > 50 && s.y <= 0, mood: d.winner === p.id ? 'cheer' : s.stun > 0 ? 'dizzy' : s.duck ? 'worry' : s.y > 0 ? 'effort' : s.x - back < 70 ? 'scared' : '', look: [s.f, 0], sy: s.duck ? 0.55 : s.y > 0 ? 1.1 : 1, sx: s.duck ? 1.25 : 1, rot: s.shove > 0 ? s.f * 0.4 : clamp(-s.vx / 900, -0.3, 0.3) });
    }
    // names over the riders. Eight on three cars ran together into one long line of letters: a name that would touch the
    // one before it goes a row higher (three rows), and if there is still no room it waits (the strip below has every name)
    ctx.font = '11px VCR, monospace'; ctx.textAlign = 'center'; { const ends = [-1e9, -1e9, -1e9];
      for (const p of ps.filter((q) => !d.pl[q.id].out).sort((a, b) => d.pl[a.id].x - d.pl[b.id].x)) { const s = d.pl[p.id], w = ctx.measureText(p.name).width, row = ends.findIndex((e) => s.x - w / 2 > e + 6); if (row < 0) continue; ends[row] = s.x + w / 2; const ny = Y - s.y - 56 - row * 14; ctx.lineWidth = 3; ctx.strokeStyle = '#fffaf0'; ctx.strokeText(p.name, s.x, ny); ctx.fillStyle = INK; ctx.fillText(p.name, s.x, ny); } }
    ctx.restore();
    // wind
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3 + (d.gust || 0) / 60; for (let i = 0; i < 7; i++) { const y = 180 + i * 46, x = ((i * 310 - t * (900 + (d.gust || 0) * 6)) % 1500 + 1500) % 1500 - 200; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 90, y); ctx.stroke(); }
  });
  // what is coming: told a moment ahead, big
  if (d.warn) { const j = d.warn === 'sign'; quiet(() => { wobRect(826, 196, 116, 88, 30, 2); fillStroke(j ? '#ffb02e' : '#4a6fd1', 5); ctx.beginPath(); if (j) { ctx.moveTo(884, 208); ctx.lineTo(910, 240); ctx.lineTo(858, 240); } else { ctx.moveTo(884, 244); ctx.lineTo(910, 212); ctx.lineTo(858, 212); } ctx.closePath(); fillStroke('#fff4d6', 4); }); txt(j ? 'JUMP!' : 'DUCK!', 884, 266, 22, j ? INK : '#fff', 'center'); }
  drawFx(); marquee('RUNAWAY TRAM', '#ffb02e');
  txt(d.lobby ? 'WARM UP' : `ROUND ${d.round} OF ${d.rounds}`, 110, 126, 17, INK, 'center'); scoreStrip(ps, d, 612);
  drawSlam();
}
function car(x, y, w, rot, seed) { // one tram car: roof, striped awning, windows full of tourists
  ctx.save(); ctx.translate(x + w / 2, y + 50); ctx.rotate(rot); ctx.translate(-w / 2, -50);
  const body = () => {
  wobRect(0, 0, w, 92, 500 + seed, 2); fillStroke('#f0c22a', 5); for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#d9463b' : '#fffaf0'; ctx.fillRect(4 + i * (w - 8) / 8, 3, (w - 8) / 8, 16); }
  ctx.fillStyle = INK; ctx.fillRect(-4, -6, w + 8, 8);
  for (let i = 0; i < 3; i++) { const wx = 14 + i * (w - 28) / 3; ctx.fillStyle = '#bfe6ff'; ctx.fillRect(wx, 26, (w - 28) / 3 - 10, 36); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(wx, 26, (w - 28) / 3 - 10, 36); const c = S && S.characters[(seed * 3 + i) % S.characters.length]; if (c) { ctx.save(); ctx.beginPath(); ctx.rect(wx, 26, (w - 28) / 3 - 10, 36); ctx.clip(); drawBlob(wx + 28, 72, 34, c.id, { mood: 'scared' }); ctx.restore(); } }
  };
  if (!puppet(`tram|${seed}|${w}`, 100, -0.12, -0.14, w / 100 + 0.24, 1.16, (k) => { ctx.scale(k / 100, k / 100); body(); })) body();
  for (const wx of [40, w - 40]) { ctx.beginPath(); ctx.arc(wx, 96, 17, 0, 7); fillStroke('#2a2233', 4); ctx.strokeStyle = '#8a8296'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx + Math.cos(t * 30) * 12, 96 + Math.sin(t * 30) * 12); ctx.lineTo(wx - Math.cos(t * 30) * 12, 96 - Math.sin(t * 30) * 12); ctx.stroke(); }
  ctx.restore();
}

// ---------------------------------------------------------------- HOSTO'S TURNTABLE
function drawTurn(d, ps) {
  if (!d.pl) return;
  const { R, KY, CX, CY } = TURN, m = memOf(d, () => ({ spin: 0, at: t })), dt = clamp(t - m.at, 0, 0.1); m.at = t; m.spin += (d.w || 1) * (d.dir || 1) * dt * 0.5;
  const P = (x, y, z = 0) => [CX + x, CY + y * KY - z];
  events(d, {
    bonk(e) { const [x, y] = P(e.x, e.y); pow(x, y - 20, 64, e.kind === 'low' ? '#ff8a7a' : '#9ab8ff', 'BONK'); shake(0.3); spark('star', x, y - 20, 8, { speed: 300 }); },
    clear(e) { const [x, y] = P(e.x, e.y); pop('NICE', x, y - 60, { size: 14, color: '#7dff8a', life: 0.5 }); },
    fall(e) { const [x, y] = P(e.x, e.y); pop(e.hole ? 'DOWN THE HOLE!' : 'OFF!', x, y - 40, { size: 22, color: '#ff9a8a' }); spark('dust', x, y, 8, { speed: 120, size: 7 }); },
    flip() { slam('OTHER WAY!', { size: 76, color: '#ffe08a', y: 220, life: 1, shake: 0.2 }); },
    hole() { },
  });
    scene('turntable', '', -OX, 0, 1280, 720, () => {
  full(() => { // a studio in the dark: lights from the rig, and a record as big as the stage
    sky(0, 720, ['#17121f', '#2a1b52', '#17121f']);
    for (let i = 0; i < 6; i++) { const x = 140 + i * 200; spot(x, 0, 640 + Math.sin(t * 0.7 + i) * 120, CY + 20, 150, 40, ['rgba(255,90,168,', 'rgba(125,255,138,', 'rgba(255,224,138,'][i % 3], 0.07); }
    ctx.fillStyle = '#0d0916'; ctx.beginPath(); ctx.ellipse(640, CY + 26, R + 44, (R + 44) * KY, 0, 0, 7); ctx.fill();
  });
  quiet(() => {
    ctx.beginPath(); ctx.ellipse(CX, CY + 14, R + 6, (R + 6) * KY, 0, 0, 7); fillStroke('#17121f', 5);
    ctx.beginPath(); ctx.ellipse(CX, CY, R, R * KY, 0, 0, 7); fillStroke('#2a2233', 5);
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2; for (let r = 60; r < R; r += 18) { ctx.beginPath(); ctx.ellipse(CX, CY, r, r * KY, 0, 0, 7); ctx.stroke(); }
  }); });
  quiet(() => {
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(CX, CY, R * 0.7, R * 0.7 * KY, 0, m.spin, m.spin + 0.5); ctx.stroke(); ctx.beginPath(); ctx.ellipse(CX, CY, R * 0.7, R * 0.7 * KY, 0, m.spin + Math.PI, m.spin + Math.PI + 0.5); ctx.stroke();
    // holes in the floor: a slice blinks, then it is gone
    for (const h of d.holes) { const a0 = h.k * Math.PI / 4, a1 = a0 + Math.PI / 4; ctx.beginPath(); ctx.moveTo(CX + Math.cos(a0) * 40, CY + Math.sin(a0) * 40 * KY); ctx.ellipse(CX, CY, R - 3, (R - 3) * KY, 0, a0, a1); ctx.ellipse(CX, CY, 40, 40 * KY, 0, a1, a0, true); ctx.closePath(); if (h.warn > 0) { if (Math.floor(t * 8) % 2) { ctx.fillStyle = 'rgba(255,90,58,.55)'; ctx.fill(); } } else fillStroke('#07040c', 4); }
    ctx.beginPath(); ctx.ellipse(CX, CY, 40, 40 * KY, 0, 0, 7); fillStroke('#e86fa8', 4); ctx.beginPath(); ctx.ellipse(CX, CY, 6, 6 * KY, 0, 0, 7); fillStroke(INK, 0);
    const bar = (b, phase) => { const low = b.kind === 'low', lift = low ? 8 : 44, col = low ? '#e8553a' : '#4a6fd1', x0 = CX - Math.cos(b.a) * (R + 10), y0 = CY - Math.sin(b.a) * (R + 10) * KY, x1 = CX + Math.cos(b.a) * (R + 10), y1 = CY + Math.sin(b.a) * (R + 10) * KY;
      if (phase === 0) { ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.lineCap = 'butt'; return; }
      ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(x0, y0 - lift); ctx.lineTo(x1, y1 - lift); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x0, y0 - lift - 3); ctx.lineTo(x1, y1 - lift - 3); ctx.stroke(); ctx.lineCap = 'butt';
      if (!low) { ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(CX, CY - lift); ctx.stroke(); } };
    for (const b of d.bars) bar(b, 0);
    bar(d.bars.find((b) => b.kind === 'low'), 1);
    const list = ps.filter((p) => !d.pl[p.id].dead && d.pl[p.id].gone <= 0).sort((a, b) => d.pl[a.id].y - d.pl[b.id].y);
    for (const p of list) { const s = d.pl[p.id], [x, y] = P(s.x, s.y, s.z), [gx, gy] = P(s.x, s.y); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(gx, gy + 3, 16 - s.z * 0.1, 6, 0, 0, 7); ctx.fill(); ctx.globalAlpha = s.safe > 0 && Math.floor(t * 10) % 2 ? 0.5 : 1; actor('tt' + p.id, x, y + 7, 48, p.char, { mood: s.stun > 0 ? 'dizzy' : s.duck ? 'worry' : s.z > 0 ? 'effort' : Math.hypot(s.x, s.y) > R - 40 ? 'scared' : '', sy: s.duck ? 0.5 : s.z > 0 ? 1.12 : 1, sx: s.duck ? 1.3 : 1 }); ctx.globalAlpha = 1; }
    bar(d.bars.find((b) => b.kind === 'high'), 1);
    // Hosto at the decks, and which way it is turning
    wobRect(20, 150, 150, 84, 50, 2); fillStroke('#3a2166', 5); for (const dx of [-36, 36]) { ctx.beginPath(); ctx.arc(95 + dx, 196, 24, 0, 7); fillStroke('#17121f', 3.5); ctx.strokeStyle = '#e86fa8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(95 + dx, 196, 13, m.spin * 4, m.spin * 4 + 1.5); ctx.stroke(); } drawHosto(95, 132, 38, true);
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; const a0 = d.dir > 0 ? -2.2 : -0.9, a1 = d.dir > 0 ? -0.9 : -2.2; ctx.beginPath(); ctx.ellipse(CX, CY, R + 30, (R + 30) * KY, 0, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); const ae = a1, ex = CX + Math.cos(ae) * (R + 30), ey = CY + Math.sin(ae) * (R + 30) * KY; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - d.dir * 4 + 12, ey - 14); ctx.moveTo(ex, ey); ctx.lineTo(ex - d.dir * 16, ey + 10 * d.dir); ctx.stroke(); ctx.lineCap = 'butt';
  });
  // lives, down the right side
  ps.forEach((p, i) => { const y = 160 + i * 50, lv = d.lives[p.id]; quiet(() => still('turn' + p.id, `${p.char}|${lv}`, 772, y - 8, 176, 60, () => { wobRect(780, y, 160, 44, 60 + i, 1.5); fillStroke(lv > 0 ? PAPER : '#9a8f86', 3.5); drawBlob(802, y + 40, 32, p.char, { mood: lv > 0 ? '' : 'ko' }); for (let k = 0; k < 3; k++) { const hx = 880 + k * 20, hy = y + 32; ctx.beginPath(); ctx.moveTo(hx, hy + 6); ctx.bezierCurveTo(hx - 11, hy - 2, hx - 5, hy - 9, hx, hy - 3); ctx.bezierCurveTo(hx + 5, hy - 9, hx + 11, hy - 2, hx, hy + 6); ctx.closePath(); fillStroke(k < lv ? '#e8324a' : 'rgba(20,8,30,.35)', 2); } })); txtFit(p.name, 822, y + 13, 112, 13, INK); });
  quiet(() => { wobRect(20, 250, 150, 62, 70, 1.5); fillStroke(PAPER, 4); ctx.beginPath(); ctx.arc(44, 268, 9, 0, 7); fillStroke('#e8553a', 3); ctx.beginPath(); ctx.arc(44, 294, 9, 0, 7); fillStroke('#4a6fd1', 3); }); txt('RED: JUMP', 60, 269, 14, INK); txt('BLUE: DUCK', 60, 295, 14, INK);
  drawFx(); marquee("HOSTO'S TURNTABLE", '#cdb8ee');
  if (!d.lobby) { const s = Math.ceil(d.left / 1000); txt(String(Math.max(0, s)), 475, 126, 22, s <= 10 ? '#ff9a8a' : '#fff4d6', 'center', 5); } else txt('WARM UP', 475, 126, 18, '#ffe08a', 'center', 5);
  drawSlam();
}
export const DRAW6A = { papz: drawPapz, tram: drawTram, turn: drawTurn };

// How production batch 4, first half, looks on the TV. Rules in batch8a.js.
//   SAFECRACKER: the vault, a door for each player. MAKEUP DEPARTMENT: a row of mirrors and the photo.
//   CLIMB THE BILLBOARD: the whole billboard at dusk.
import { SAFE, CLIMB } from './batch8a.js?v=12250954';
import { drawFace } from './face_art.js?v=12250954';
import { puppet, ctx, t, S, INK, PAPER, hash, wobRect, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, charById, still } from './draw.js?v=12250954';
import { strip, full, events, actor, react, spark, pop, pow, drawFx, slam, drawSlam, sky, glow, spot, vignette, marquee, tagAt, shake, clamp, lerp, ease as EZ, scene } from './show.js?v=12250954';
const ease = (k) => EZ.outCubic(k);

const mems = new WeakMap();
const memOf = (d, init) => { let m = mems.get(d); if (!m) { m = init(); mems.set(d, m); } return m; };
const col = (p) => charById(p.char).color;
const clock = (d, x = 68, y = 126) => { const s = Math.ceil(d.left / 1000); quiet(() => { wobRect(x - 48, y - 18, 96, 34, 60, 1.5); fillStroke('#17121f', 4); }); txt(String(clamp(s, 0, 999)), x, y, 20, s <= 10 ? '#ff9a8a' : '#ffe08a', 'center'); };
// the room is voting on how long the game is (voteNum in batch8a.js)
export function drawVote(d) {
  const v = d.vote; if (!v) return false;
  full(() => { ctx.fillStyle = 'rgba(18,10,36,.82)'; ctx.fillRect(0, 0, 1280, 720); });
  wobText(v.prompt.toUpperCase(), 475, 220, 54, '#ffe08a', 9, 2, 880);
  const n = v.options.length, w = Math.min(250, 860 / n);
  v.options.forEach((o2, i) => { const x = 475 + (i - (n - 1) / 2) * (w + 16), won = v.pick != null && v.pick === o2.v; quiet(() => { wobRect(x - w / 2, 300, w, 150, 80 + i, 2); fillStroke(won ? '#ffe08a' : v.pick != null ? '#8a8296' : PAPER, 6); }); txtFit(o2.label, x, 350, w - 24, 26, INK, 'center'); txt(String(o2.n), x, 410, 46, won ? '#d9463b' : INK, 'center'); });
  txt(v.pick != null ? 'DECIDED' : 'VOTE ON YOUR PHONE', 475, 500, 22, '#fff4d6', 'center', 4);
  return true;
}

// ---------------------------------------------------------------- SAFECRACKER
function dial(R) { // the ticks and the pointer, which turn
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; ctx.strokeStyle = i % 5 ? '#9a94a8' : '#fff4d6'; ctx.lineWidth = i % 5 ? 2 : 3.5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95); ctx.lineTo(Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, 0, R * 0.5, 0, 7); fillStroke('#c2ccd4', 4); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -R * 0.46); ctx.stroke();
}
function safeDoor(x, y, w, s, p, d, m) {
  const h = w * 0.92, k = s.open ? ease(clamp((d.now - s.openAt) / 600)) : 0, jam = d.now - s.jamAt < 1300 && !s.open;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - w / 2 + 8, y - h / 2 + 10, w, h);
  wobRect(x - w / 2, y - h / 2, w, h, 20 + x, 2); fillStroke('#2a2f38', 6);
  if (k > 0) { // inside: gold, and light coming out
    glow(x, y, w * (0.8 + k * 0.6), 'rgba(255,214,90,.95)', 0.6 * k);
    for (let i = 0; i < 9; i++) { const bx = x - w * 0.3 + (i % 3) * w * 0.3, by = y + h * 0.26 - Math.floor(i / 3) * h * 0.17; ctx.beginPath(); ctx.rect(bx - w * 0.12, by - h * 0.07, w * 0.24, h * 0.13); fillStroke(i % 2 ? '#ffd23a' : '#f0b81a', 3); }
  }
  // the door itself swings open on its left hinge
  const dw = w * (1 - k * 0.86);
  ctx.save(); ctx.translate(x - w / 2, y);
  wobRect(0, -h / 2, dw, h, 22 + x, 1.5); fillStroke(jam ? '#8a4a4a' : '#6a7684', 6);
  ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(dw * 0.06, -h / 2 + 8, dw * 0.88, 7);
  if (k < 0.5) {
    const cx2 = dw * 0.5, R = w * 0.25, sh = d.now - (m.tick[p.id] || -999) < 90 ? (Math.random() - 0.5) * 3 : 0;
    ctx.beginPath(); ctx.arc(cx2 + sh, 0, R, 0, 7); fillStroke('#1c1a22', 5);
    ctx.save(); ctx.translate(cx2 + sh, 0); ctx.rotate((-(s.a || 0) / SAFE.N) * Math.PI * 2); if (!puppet('safe dial', R, -1.1, -1.1, 2.2, 2.2, dial, { frames: 1 })) dial(R);
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(cx2, -R + 6); ctx.lineTo(cx2 - 8, -R - 10); ctx.lineTo(cx2 + 8, -R - 10); ctx.closePath(); fillStroke('#fff4d6', 3);
    // three bolts down the right edge. Each slides back as its number is found
    for (let i = 0; i < 3; i++) { const by = -h * 0.28 + i * h * 0.28, back = i < s.found, slide = back ? ease(clamp((d.now - (m.numAt[p.id + i] || 0)) / 300)) : 0; ctx.fillStyle = '#3a444e'; ctx.fillRect(dw * 0.8, by - 7, dw * 0.2, 14); ctx.beginPath(); ctx.rect(dw * 0.84 + (1 - slide) * dw * 0.14, by - 9, dw * 0.16, 18); fillStroke(back ? '#5bb04a' : '#c9c9d6', 3); ctx.beginPath(); ctx.arc(dw * 0.74, by, 6, 0, 7); fillStroke(back ? '#7dff8a' : '#4a2020', 2.5); }
    if (jam) { ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx2 - R * 0.8, -R * 0.8); ctx.lineTo(cx2 + R * 0.8, R * 0.8); ctx.moveTo(cx2 + R * 0.8, -R * 0.8); ctx.lineTo(cx2 - R * 0.8, R * 0.8); ctx.stroke(); }
  }
  ctx.restore();
  for (const hy of [-0.3, 0.3]) { ctx.beginPath(); ctx.rect(x - w / 2 - 6, y + h * hy - 10, 12, 20); fillStroke('#3a444e', 3); }
}
function drawSafe(d, ps) {
  if (!d.pl) return;
  const m = memOf(d, () => ({ numAt: {}, tick: {}, last: {}, wake: -9, zz: 0 })), n = ps.length;
  if (drawVote(d)) return;
  const cols = n <= 4 ? n : Math.ceil(n / 2), rows = n <= 4 ? 1 : 2, w = Math.min(rows === 1 ? 190 : 150, 820 / cols - 30), pos = (i) => { const r = Math.floor(i / cols), c = i % cols, inRow = r === rows - 1 ? n - cols * (rows - 1) : cols; return [475 + (c - (inRow - 1) / 2) * (w + 46) - 20, rows === 1 ? 360 : 268 + r * 196]; };
  events(d, {
    num(e) { const i = ps.findIndex((p) => p.id === e.pid), [x, y] = pos(i); m.numAt[e.pid + (e.i - 1)] = d.now; spark('star', x + w * 0.4, y, 8, { speed: 220, life: 0.5 }); pop('CLUNK', x + w * 0.2, y - w * 0.5, { size: 18, color: '#7dff8a', life: 0.7 }); react('sf' + e.pid, 'happy', 0.8); },
    open(e) { const i = ps.findIndex((p) => p.id === e.pid), [x, y] = pos(i); spark('coin', x, y, 26, { speed: 420, life: 1.2 }); spark('confetti', x, y - 40, 20, { speed: 380, life: 1.1 }); pow(x, y, 90, '#ffe08a', e.place === 1 ? 'FIRST!' : 'OPEN'); shake(0.35); react('sf' + e.pid, 'cheer', 4); m.wake = t; if (e.place === 1 && !d.lobby) slam('CRACKED IT!', { size: 84, color: '#ffe08a', y: 180, life: 1.2 }); },
    jam(e) { const i = ps.findIndex((p) => p.id === e.to), j = ps.findIndex((p) => p.id === e.from), [x, y] = pos(i), [x0, y0] = pos(j); for (let q = 0; q < 8; q++) spark('line', lerp(x0, x, q / 8), lerp(y0, y, q / 8), 1, { color: '#ff5a3a', speed: 60, life: 0.35, g: 0 }); pow(x, y, 60, '#ff5a3a', 'JAM'); react('sf' + e.to, 'angry', 1.3); react('sf' + e.from, 'smug', 1.3); },
    fake(e) { const i = ps.findIndex((p) => p.id === e.pid), [x, y] = pos(i); pop('FAKE!', x, y - w * 0.5, { size: 22, color: '#ff9a8a' }); react('sf' + e.pid, 'shock', 1.2); },
  });
  for (const p of ps) { const s = d.pl[p.id]; if (Math.floor(s.a) !== m.last[p.id]) { m.last[p.id] = Math.floor(s.a); m.tick[p.id] = d.now; } }
  full(() => { // the vault: steel plates, a round door at the back, a red laser or two, a guard who is not guarding
    scene('vault', '', 0, 0, 1280, 720, () => {
    sky(0, 720, ['#1d2530', '#2b3644', '#1a2029']);
    for (let c = 0; c < 9; c++) for (let r = 0; r < 5; r++) { ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 3; ctx.strokeRect(c * 160 - 20, r * 150 - 10, 160, 150); for (const [dx, dy] of [[12, 12], [148, 12], [12, 138], [148, 138]]) { ctx.beginPath(); ctx.arc(c * 160 - 20 + dx, r * 150 - 10 + dy, 4, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill(); } }
    ctx.fillStyle = '#141a22'; ctx.fillRect(0, 590, 1280, 130); ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 16; i++) ctx.fillRect(i * 84, 590, 42, 130);
    }, 1);
    for (let i = 0; i < 3; i++) { const y = 130 + i * 190 + Math.sin(t * 0.7 + i * 2) * 40; ctx.strokeStyle = `rgba(255,60,60,${0.18 + 0.1 * Math.sin(t * 9 + i)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y + (i % 2 ? 60 : -60)); ctx.stroke(); }
    spot(640, -40, 640 + Math.sin(t * 0.5) * 300, 400, 300, 180, 'rgba(255,244,200,', 0.1);
    vignette(0.55);
  });
  quiet(() => {
    // the guard, asleep at his desk until a door opens
    const awake = t - m.wake < 2.2; wobRect(-140, 520, 120, 70, 9, 1.5); fillStroke('#5a3f2a', 5); drawHosto(-80, 524, 58, awake); if (!awake) { ctx.font = '22px VCR, monospace'; ctx.fillStyle = '#9ad6ff'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { const k2 = (t * 0.5 + i / 3) % 1; ctx.globalAlpha = 1 - k2; ctx.fillText('Z', -56 + k2 * 30, 440 - k2 * 50); } ctx.globalAlpha = 1; } else tagAt('HEY!', -70, 430, 16, '#fff4d6', '#d9463b');
    ps.forEach((p, i) => { const s = d.pl[p.id], [x, y] = pos(i);
      safeDoor(x, y, w, s, p, d, m);
      const bx = x + w / 2 + 26, by = y + w * 0.46;
      actor('sf' + p.id, bx, by, Math.min(64, w * 0.4), p.char, { mood: s.open ? 'cheer' : d.now - s.jamAt < 1300 ? 'angry' : s.found === 2 ? 'effort' : '', look: [-1, -0.3], lean: 0 });
      for (let j = 0; j < s.jams; j++) { ctx.beginPath(); ctx.arc(bx - 14 + j * 14, by - Math.min(64, w * 0.4) - 12, 5.5, 0, 7); fillStroke('#ff5a3a', 2.5); }
      if (s.place && s.open) tagAt(['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'][s.place - 1], x, y - w * 0.3, 15, '#ffe08a');
    });
  });
  ps.forEach((p, i) => { const [x, y] = pos(i); txtFit(p.name, x, y + w * 0.46 + 24, w + 30, 14, '#fff4d6', 'center', 3); });
  drawFx(); marquee('SAFECRACKER', '#ffe08a');
  if (!d.lobby) { clock(d); txt(`SAFE ${d.k + 1} OF ${d.safes}`, 860, 126, 17, '#fff4d6', 'center', 4); if (d.k === 1) txt('ONE TICK IS A FAKE', 860, 150, 13, '#ff9a8a', 'center', 3); if (d.k >= 2) txt('TOO FAST AND THE NUMBER MOVES', 820, 150, 13, '#ff9a8a', 'center', 3); } else tagAt('WARM UP', 76, 126, 15);
  strip(ps, (p) => d.pts[p.id] || 0);
  drawSlam();
}

// ---------------------------------------------------------------- MAKEUP DEPARTMENT
function mirror(x, y, w, lit, seed) {
  const on = Math.floor(t * 2.5) % 2; ctx.save(); ctx.translate(x, y);
  if (!puppet(`mirror|${lit}|${seed}|${on}`, w, -0.6, -0.65, 1.2, 1.3, (k) => glass(0, 0, k, lit, seed))) glass(0, 0, w, lit, seed);
  ctx.restore();
}
function glass(x, y, w, lit, seed) {
  wobRect(x - w / 2, y - w * 0.56, w, w * 1.12, 300 + seed, 1.5); fillStroke('#f7d9e8', 5);
  wobRect(x - w * 0.42, y - w * 0.48, w * 0.84, w * 0.96, 310 + seed, 1); fillStroke(lit ? '#e7f6fa' : '#b8c4cc', 3);
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(x + sx * w * 0.46, y - w * 0.44 + i * w * 0.22, 4.5, 0, 7); ctx.fillStyle = (i + seed + Math.floor(t * 2.5)) % 2 ? '#ffe08a' : '#fff4d6'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
}
function drawMakeup(d, ps) {
  if (!d.pl || !d.face) return;
  const m = memOf(d, () => ({ shown: {}, best: null, low: null, k: -1 })), n = ps.length;
  if (m.k !== d.k) { m.k = d.k; m.shown = {}; m.best = m.low = null; }
  events(d, {
    score(e) { m.shown[e.pid] = t; if (e.v > 0.7) react('mk' + e.pid, 'cheer', 3); else if (e.v < 0.35) react('mk' + e.pid, 'sad', 3); },
    best(e) { m.best = e.pid; m.low = e.low; const i = ps.findIndex((p) => p.id === e.pid); spark('confetti', 475, 200, 40, { speed: 460, life: 1.3 }); slam('BEST FACE', { size: 70, color: '#ffe08a', y: 150, life: 1.6, sub: ps[i] ? ps[i].name : '' }); },
  });
  const cols = n <= 4 ? n : Math.ceil(n / 2), rows = n <= 4 ? 1 : 2, w = rows === 1 ? Math.min(170, 620 / cols) : Math.min(124, 640 / cols), big = d.phase === 'photo' || d.phase === 'reveal' || d.lobby;
  const pos = (i) => { const r = Math.floor(i / cols), c = i % cols, inRow = r === rows - 1 ? n - cols * (rows - 1) : cols; return [(big ? 590 : 475) + (c - (inRow - 1) / 2) * (w + (rows === 1 ? 34 : 22)), rows === 1 ? 400 : 300 + r * (w * 1.12 + 52)]; };
  full(() => { // the makeup room: pink walls, a rail of costumes, warm bulbs
    sky(0, 720, ['#f6c9dc', '#f1b3cf', '#d98ab3']);
    for (let i = 0; i < 22; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,0)'; ctx.fillRect(i * 60, 0, 60, 560); }
    ctx.fillStyle = '#8a4a6a'; ctx.fillRect(0, 560, 1280, 160); ctx.fillStyle = INK; ctx.fillRect(0, 556, 1280, 6); for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(i * 110 + ((i % 2) * 30), 562, 60, 158); }
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(1010, 150); ctx.lineTo(1270, 150); ctx.stroke(); for (let i = 0; i < 5; i++) { const x = 1040 + i * 50, sw = Math.sin(t * 1.2 + i) * 0.04; ctx.save(); ctx.translate(x, 150); ctx.rotate(sw); ctx.beginPath(); ctx.moveTo(-18, 14); ctx.lineTo(18, 14); ctx.lineTo(26, 150 + (i % 2) * 40); ctx.lineTo(-26, 150 + (i % 2) * 40); ctx.closePath(); fillStroke(['#d9463b', '#4a8fd1', '#f0c22a', '#5bb04a', '#8a5bd1'][i], 4); ctx.restore(); }
    glow(640, 80, 500, 'rgba(255,240,200,.9)', 0.25);
  });
  quiet(() => {
    // the photo on its easel. Covered while they work
    const px = big ? 150 : 110, py = big ? 330 : 290, ps2 = big ? 250 : 150, hide = d.phase === 'work' && !d.lobby;
    ctx.strokeStyle = '#5a3f2a'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px - ps2 * 0.3, py + ps2 * 0.5); ctx.lineTo(px - ps2 * 0.46, 556); ctx.moveTo(px + ps2 * 0.3, py + ps2 * 0.5); ctx.lineTo(px + ps2 * 0.46, 556); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.save(); ctx.translate(px, py); ctx.rotate(-0.03);
    wobRect(-ps2 * 0.52, -ps2 * 0.6, ps2 * 1.04, ps2 * 1.24, 70, 2); fillStroke('#fffaf0', 6);
    if (hide) { wobRect(-ps2 * 0.56, -ps2 * 0.66, ps2 * 1.12, ps2 * 1.2, 71, 3); fillStroke('#8a5bd1', 5); ctx.font = `${Math.round(ps2 * 0.14)}px VCR, monospace`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe08a'; ctx.fillText('FROM', 0, -8); ctx.fillText('MEMORY', 0, ps2 * 0.16); }
    else { ctx.fillStyle = '#dff3f7'; ctx.fillRect(-ps2 * 0.45, -ps2 * 0.53, ps2 * 0.9, ps2 * 0.92); drawFace(ctx, 0, -ps2 * 0.05, ps2 * 0.92, d.face, d.want); ctx.font = `${Math.round(ps2 * 0.09)}px VCR, monospace`; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(d.face.name, 0, ps2 * 0.55); }
    ctx.restore();
    if (d.phase === 'photo') { const k = clamp(d.left / d.duration); ctx.fillStyle = INK; ctx.fillRect(px - ps2 * 0.5, py + ps2 * 0.72, ps2, 12); ctx.fillStyle = k < 0.3 ? '#ff5a3a' : '#7dff8a'; ctx.fillRect(px - ps2 * 0.5 + 2, py + ps2 * 0.72 + 2, (ps2 - 4) * k, 8); }
    // a mirror each, with the face so far
    ps.forEach((p, i) => { const s = d.pl[p.id], [x, y] = pos(i), shown = m.shown[p.id], isBest = m.best === p.id, isLow = m.low === p.id;
      mirror(x, y, w, true, i);
      if (d.phase !== 'photo' || d.lobby) drawFace(ctx, x, y + w * 0.04, w * 0.84, d.face, s.f);
      else { ctx.font = `${Math.round(w * 0.3)}px VCR, monospace`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(42,22,12,.25)'; ctx.fillText('?', x, y + w * 0.1); }
      if (isBest) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 6; ctx.strokeRect(x - w / 2 - 5, y - w * 0.56 - 5, w + 10, w * 1.12 + 10); }
      actor('mk' + p.id, x + w * 0.42, y + w * 0.56 + 40, Math.min(48, w * 0.36), p.char, { mood: d.phase === 'photo' ? 'worry' : d.phase === 'work' ? 'effort' : '', look: d.phase === 'photo' ? [-1, -0.4] : [-0.6, -1] });
      if (shown != null && s.score != null) { const v = Math.round(s.score * 100 * ease(clamp((t - shown) / 0.5))); ctx.save(); ctx.translate(x - w * 0.14, y + w * 0.56 + 22); ctx.rotate(-0.06); wobRect(-44, -18, 88, 34, 90 + i, 1.5); fillStroke(isBest ? '#ffd23a' : s.score < 0.35 ? '#ff9a8a' : '#fffaf0', 4); ctx.font = '22px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(v + '%', 0, 8); ctx.restore(); }
      if (isLow && n > 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.2); ctx.font = `${Math.round(w * 0.2)}px VCR, monospace`; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = '#fffaf0'; ctx.fillStyle = '#d9463b'; ctx.strokeText('OH NO', 0, 0); ctx.fillText('OH NO', 0, 0); ctx.restore(); }
    });
  });
  ps.forEach((p, i) => { const [x, y] = pos(i); txtFit(p.name, x - w * 0.12, y + w * 0.56 + (m.shown[p.id] != null ? 52 : 24), w * 0.7, 12, '#fff4d6', 'center', 3); });
  drawFx(); marquee('MAKEUP DEPARTMENT', '#ff9ad0');
  if (d.lobby) tagAt('WARM UP: COPY THE PHOTO', 150, 126, 14);
  else { txt(`FACE ${d.k + 1} OF 3`, 860, 126, 17, '#fff4d6', 'center', 4); if (d.phase === 'work') clock(d); if (d.phase === 'photo') wobText('REMEMBER THIS', 150, 150, 26, '#ffe08a', 6, 2); }
  strip(ps, (p) => d.pts[p.id] || 0);
  drawSlam();
}

// ---------------------------------------------------------------- CLIMB THE BILLBOARD
const BB = { X0: 130, X1: 820, Y0: 150, Y1: 560 };
const HOLD_COL = ['#e8553a', '#f0c22a', '#5bb04a', '#4a8fd1', '#e86fa8', '#8a5bd1', '#f07a2a'];
function drawClimb(d, ps) {
  if (!d.pl || !d.holds.length) return;
  const { COLS, ROWS } = CLIMB, m = memOf(d, () => ({ at: {}, splat: [], dust: {}, topAt: {}, k: -1, bucketAt: null, bucketCol: 0 })), H = d.holds;
  if (m.k !== d.k) { m.k = d.k; m.splat = []; m.topAt = {}; }
  const X = (c) => BB.X0 + ((c + 0.5) / COLS) * (BB.X1 - BB.X0), Y = (r) => BB.Y1 - 22 - (r / ROWS) * (BB.Y1 - BB.Y0 - 50);
  events(d, {
    crumble(e) { const h = H[e.id]; if (h) spark('dust', X(h.c), Y(h.r), 6, { speed: 80, size: 5, life: 0.6 }); },
    slip(e) { const s = d.pl[e.pid], h = H[s.at]; pop(e.why === 'far' ? 'TOO FAR!' : e.why === 'paint' ? 'SPLAT!' : 'SLIP!', X(h.c), Y(h.r) - 40, { size: 18, color: '#ff9a8a', life: 0.8 }); react('cb' + e.pid, 'shock', 1); },
    bucket(e) { m.bucketAt = t; m.bucketCol = e.col; },
    splash(e) { m.bucketAt = null; m.splat.push({ c: e.col, hue: ['#e86fa8', '#5bb04a', '#f0c22a', '#4a8fd1'][m.splat.length % 4] }); spark('drop', X(e.col), BB.Y1 - 30, 20, { speed: 300, life: 0.8, color: '#e86fa8' }); shake(0.2); },
    top(e) { m.topAt[e.pid] = t; const s = d.pl[e.pid], h = H[s.at]; spark('confetti', X(h.c), Y(h.r) - 20, 30, { speed: 420, life: 1.2 }); pow(X(h.c), Y(h.r) - 30, 80, '#ffe08a', e.place === 1 ? 'FIRST!' : 'TOP'); react('cb' + e.pid, 'cheer', 6); if (e.place === 1 && !d.lobby) slam('TO THE TOP!', { size: 80, color: '#ffe08a', y: 330, life: 1.2 }); },
    poster() { },
    wobble() { },
  });
  full(() => { // dusk over the lot, the city behind, the billboard on its legs, searchlights
    scene('dusk', '', 0, 0, 1280, 720, () => {
    sky(0, 720, ['#2a1a5a', '#8a3f8a', '#f08a5a', '#ffd9a0']);
    glow(1050, 520, 320, 'rgba(255,220,140,.9)', 0.5);
    for (let i = 0; i < 26; i++) { const x = i * 52 - 10, h = 60 + hash(i, 3) * 150; ctx.fillStyle = '#3a2166'; ctx.fillRect(x, 640 - h, 50, h + 80); for (let w2 = 0; w2 < 3; w2++) for (let q = 0; q < Math.floor(h / 26); q++) if (hash(i, w2, q) > 0.55) { ctx.fillStyle = 'rgba(255,224,138,.7)'; ctx.fillRect(x + 8 + w2 * 13, 640 - h + 10 + q * 24, 7, 10); } }
    ctx.fillStyle = '#1c1230'; ctx.fillRect(0, 640, 1280, 80);
    }, 1);
    for (const sx of [0.1, 0.9]) spot(1280 * sx, 720, 640 + Math.sin(t * 0.6 + sx * 9) * 260, 160, 120, 60, 'rgba(255,244,200,', 0.12);
    // legs and frame
    const x0 = BB.X0 + 165, x1 = BB.X1 + 165; ctx.strokeStyle = '#1c1230'; ctx.lineWidth = 16; for (const x of [x0 + 90, x1 - 90]) { ctx.beginPath(); ctx.moveTo(x, BB.Y1); ctx.lineTo(x, 660); ctx.stroke(); } ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 + 90, 580); ctx.lineTo(x1 - 90, 650); ctx.moveTo(x1 - 90, 580); ctx.lineTo(x0 + 90, 650); ctx.stroke();
  });
  quiet(() => {
    const bw = BB.X1 - BB.X0, bh = BB.Y1 - BB.Y0;
    still('billboard', d.k % 3, BB.X0 - 20, BB.Y0 - 20, bw + 40, bh + 40, () => {
    wobRect(BB.X0 - 12, BB.Y0 - 12, bw + 24, bh + 24, 5, 2); fillStroke('#3a2a2a', 6);
    wobRect(BB.X0, BB.Y0, bw, bh, 6, 1); fillStroke('#f3e6c8', 4);
    // the poster art: a bowl of soup and a slogan, different each billboard
    ctx.save(); ctx.beginPath(); ctx.rect(BB.X0 + 2, BB.Y0 + 2, bw - 4, bh - 4); ctx.clip();
    const art = d.k % 3; ctx.globalAlpha = 0.32;
    ctx.fillStyle = ['#ffd9a0', '#cfe8ff', '#e6d0ff'][art]; ctx.fillRect(BB.X0, BB.Y0, bw, bh);
    ctx.font = '120px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = ['#d9463b', '#2a6fb0', '#6a3fb0'][art]; ctx.fillText(['GOLDEN', 'TAX', 'BOARDOM'][art], 475, 290); ctx.fillText(['SOUP', 'GHOST', 'LIVE!'][art], 475, 420);
    ctx.font = '34px VCR, monospace'; ctx.fillStyle = INK; ctx.fillText(['NOW WITH MORE SOUP', '& SONS. WE FIND IT', 'TONIGHT. EVERY NIGHT'][art], 475, 480);
    ctx.globalAlpha = 1;
    ctx.restore(); });
    ctx.save(); ctx.beginPath(); ctx.rect(BB.X0 + 2, BB.Y0 + 2, bw - 4, bh - 4); ctx.clip();
    for (const sp of m.splat) { ctx.fillStyle = sp.hue; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(X(sp.c) - 22, BB.Y0); ctx.lineTo(X(sp.c) + 22, BB.Y0); ctx.lineTo(X(sp.c) + 14 + hash(sp.c) * 10, BB.Y1); ctx.lineTo(X(sp.c) - 14 - hash(sp.c, 2) * 10, BB.Y1); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    // the ledge along the bottom and the lamps along the top
    still('billboard lamps', '', BB.X0 - 40, BB.Y0 - 100, bw + 100, bh + 120, () => {
    ctx.fillStyle = '#6a7480'; ctx.fillRect(BB.X0 - 20, BB.Y1 - 14, bw + 40, 14); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(BB.X0 - 20, BB.Y1 - 14, bw + 40, 14);
    for (let i = 0; i < 6; i++) { const x = BB.X0 + 60 + i * ((bw - 120) / 5); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, BB.Y0 - 12); ctx.lineTo(x, BB.Y0 - 34); ctx.lineTo(x + 14, BB.Y0 - 34); ctx.stroke(); glow(x + 14, BB.Y0 - 26, 60, 'rgba(255,240,180,.9)', 0.5); ctx.beginPath(); ctx.arc(x + 14, BB.Y0 - 30, 7, 0, 7); fillStroke('#ffe08a', 3); }
    }, 1);
    // holds
    const calm = (h) => h.r >= 0.3 && h.kind !== 2 && !d.st[h.id]; // most of them just sit there
    const hold = (h, x, y) => { ctx.beginPath(); ctx.ellipse(x, y, 10, 7.5, hash(h.id, 3) * 6, 0, 7); fillStroke(HOLD_COL[Math.floor(hash(h.id, 7) * HOLD_COL.length)], 3); if (h.kind === 1) { ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fillStyle = INK; ctx.fill(); } };
    { const sat = H.filter(calm); still('holds', `${d.k}|${sat.map((h) => h.id)}`, BB.X0 - 20, BB.Y0 - 20, bw + 40, bh + 40, () => { for (const h of sat) hold(h, X(h.c), Y(h.r)); }, 1); }
    for (const h of H) { if (h.r < 0.3 || calm(h)) continue; const s2 = d.st[h.id] || 0, x = X(h.c) + (s2 === 1 ? Math.sin(t * 40 + h.id) * 3 : 0), y = Y(h.r); if (s2 === 3) continue;
      if (s2 === 2) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.strokeStyle = 'rgba(42,22,12,.25)'; ctx.lineWidth = 2; ctx.stroke(); continue; }
      if (h.kind === 2) { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.8); ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r2 = k % 2 ? 8 : 17; ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); } ctx.closePath(); fillStroke(h.taken ? '#8a8296' : '#ffd23a', 3.5); ctx.restore(); if (!h.taken) glow(x, y, 40, 'rgba(255,220,90,.9)', 0.4 + 0.2 * Math.sin(t * 5)); }
      else hold(h, x, y); }
    // the strip Hosto pastes over, and Hosto on his cradle doing it
    if (d.poster) { const q = d.poster, y0 = Y(q.rows[1] + 0.5), y1 = Y(q.rows[0] - 0.5), k = q.on ? 1 : clamp(1 - (q.at - d.now) / 2), xr = BB.X0 + bw * k;
      if (k > 0) { ctx.fillStyle = '#fffaf0'; ctx.fillRect(BB.X0, y0, xr - BB.X0, y1 - y0); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(BB.X0, y0, xr - BB.X0, y1 - y0); ctx.save(); ctx.beginPath(); ctx.rect(BB.X0, y0, xr - BB.X0, y1 - y0); ctx.clip(); ctx.font = '30px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#8a5bd1'; ctx.fillText('NEW!  ZIMBLORT INSURANCE  NEW!', 475, (y0 + y1) / 2 + 10); ctx.restore(); }
      if (!q.on || d.now - q.at < 1) { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xr - 20, BB.Y0 - 12); ctx.lineTo(xr - 20, y0); ctx.moveTo(xr + 20, BB.Y0 - 12); ctx.lineTo(xr + 20, y0); ctx.stroke(); wobRect(xr - 32, y0, 64, 30, 77, 1); fillStroke('#c98a4a', 4); drawHosto(xr, y0 + 6, 34, false); } }
    // a bucket about to come down a lane
    if (d.bucket) { const x = X(d.bucket.col), k = clamp(1 - (d.bucket.at - d.now) / 1.5), tip = k * 1.8; ctx.fillStyle = `rgba(217,70,59,${0.12 + 0.1 * Math.sin(t * 18)})`; ctx.fillRect(x - 26, BB.Y0, 52, bh); ctx.save(); ctx.translate(x, BB.Y0 - 30); ctx.rotate(tip); ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(14, -14); ctx.lineTo(11, 14); ctx.lineTo(-11, 14); ctx.closePath(); fillStroke('#c9c9d6', 4); ctx.fillStyle = '#e86fa8'; ctx.fillRect(-12, -14, 24, 6); ctx.restore(); tagAt('BUCKET!', x, BB.Y0 + 24, 14, '#fff4d6', '#d9463b'); }
    // climbers, moving from hold to hold
    const here = {};
    for (const p of ps) { const s = d.pl[p.id], h = H[s.at], f = H[s.from] || h, k = ease(clamp((d.now - s.moveAt) / 0.22)), key = s.at, stack = here[key] = (here[key] || 0) + 1;
      const x = lerp(X(f.c), X(h.c), k) + (stack - 1) * 16, y = lerp(Y(f.r), Y(h.r), k) - Math.sin(k * Math.PI) * 10, top = m.topAt[p.id] != null;
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 6, y + 12); ctx.lineTo(X(h.c), Y(h.r)); ctx.stroke(); ctx.lineCap = 'butt';
      actor('cb' + p.id, x, y + 40 - (top ? Math.abs(Math.sin(t * 7)) * 8 : 0), 40, p.char, { still: true, lean: 0, mood: s.stun > 0 ? 'dizzy' : top ? 'cheer' : 'effort', rot: top ? 0 : Math.sin(d.now * 4 + x) * 0.08, look: [0, -1] });
      if (s.paint != null) { ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.ellipse(x, y + 12, 15, 9, 0, 0, 7); ctx.fillStyle = '#e86fa8'; ctx.fill(); ctx.globalAlpha = 1; }
      if (s.done) tagAt(['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'][s.done - 1], x, y - 14, 12, '#ffe08a');
    }
    // how high: a ruler down the right side with a marker each
    const rx = BB.X1 + 50; ctx.fillStyle = 'rgba(20,10,40,.6)'; ctx.fillRect(rx - 5, BB.Y0, 10, bh); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(rx - 5, BB.Y0, 10, bh);
    ps.forEach((p, i) => { const h = H[d.pl[p.id].at], y = Y(h.r); drawBlob(rx + 16 + (i % 2) * 22, y + 14, 24, p.char, {}); });
  });
  drawFx(); marquee('CLIMB THE BILLBOARD', '#9ad6ff');
  if (!d.lobby) { clock(d); txt(`BILLBOARD ${d.k + 1} OF ${d.of}`, 800, 66, 15, '#fff4d6', 'center', 4); } else tagAt('WARM UP', 76, 126, 15);
  tagAt('TAP A HOLD ON YOUR PHONE', 60, 590, 12);
  strip(ps, (p) => d.pts[p.id] || 0);
  drawSlam();
}
export const DRAW8A = { safe: drawSafe, makeup: drawMakeup, climb: drawClimb };

// THE FIX IS IN on the TV: race day at Hosto Downs, as a TV broadcast. The course from above, a grandstand that
// bounces, a running-order tower, a jockey camera on an old TV set, and a ticker of commentary. Then the stewards
// open every envelope, one at a time, and stamp it. (Slone: "really go over-the-top".)
import { TRACK } from './track.js?v=12250954';
import { FIX } from './fix.js?v=12250954';
import { ctx, t, S, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, charById } from './draw.js?v=12250954';
import { full, events, actor, react, spark, pop, pow, ring, drawFx, slam, drawSlam, sky, glow, spot, vignette, crt, marquee, shake, clamp, lerp, ease, scene, OX } from './show.js?v=12250954';

const COATS = ['#8a5a3a', '#5a3a22', '#c9a35a', '#3b2a1a', '#a8703a', '#d9c7a0', '#6a4a3a', '#2a2233'];
const ORD = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'];
const mems = new WeakMap();
const memOf = (d) => { let m = mems.get(d); if (!m) { m = { rowY: {}, flashAt: -9, whip: {}, revPid: null, revAt: 0, stampAt: -9, lineAt: -9, line: '', offAt: -9, finalAt: -9, tallyAt: -9, homeAt: {}, cheer: -9 }; mems.set(d, m); } return m; };
const col = (p) => charById(p.char).color;
const { N, pts, HW } = TRACK, at = (i) => pts[((i % N) + N) % N];
const road = () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };

function course(d, m) {
  // turf, mown in stripes, as far as the screen goes
  const up = t - m.cheer < 2.2 ? 1 : d.final ? 0.6 : 0.25;
  scene('downs', '', -OX, 0, 1280, 720, () => {
  full(() => {
    for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? '#4f9e46' : '#58aa4e'; ctx.fillRect(i * 80, 0, 80, 720); }
    // the grandstand along the top: a roof, and three rows of heads that never keep still
    ctx.fillStyle = '#2a1b52'; ctx.fillRect(0, 0, 1280, 22); ctx.fillStyle = '#d9463b'; for (let i = 0; i < 32; i++) { ctx.beginPath(); ctx.moveTo(i * 40, 22); ctx.lineTo(i * 40 + 20, 40); ctx.lineTo(i * 40 + 40, 22); ctx.closePath(); ctx.fillStyle = i % 2 ? '#d9463b' : '#fffaf0'; ctx.fill(); }
    ctx.fillStyle = '#6a4a3a'; ctx.fillRect(0, 40, 1280, 82); ctx.fillStyle = INK; ctx.fillRect(0, 120, 1280, 5);
  });
  quiet(() => {
    ctx.lineJoin = 'round';
    // the rail, the dirt, the rake marks
    road(); ctx.strokeStyle = 'rgba(20,8,30,.25)'; ctx.lineWidth = HW * 2 + 26; ctx.stroke();
    road(); ctx.strokeStyle = INK; ctx.lineWidth = HW * 2 + 16; ctx.stroke();
    road(); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = HW * 2 + 8; ctx.stroke();
    road(); ctx.strokeStyle = INK; ctx.lineWidth = HW * 2 + 1; ctx.stroke();
    road(); ctx.strokeStyle = '#b98a55'; ctx.lineWidth = HW * 2 - 4; ctx.stroke();
    for (const [w, c] of [[HW * 1.4, '#c2955f'], [HW * 0.6, '#ad7e4c']]) { road(); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash([34, 20]); ctx.stroke(); ctx.setLineDash([]); }
    for (const k of TRACK.slicks) { const [x, y] = at(k); wobPath(x, y, 22, 14, k, 0.12, 12); fillStroke('#5a3a22', 3); ctx.fillStyle = 'rgba(160,120,80,.5)'; ctx.beginPath(); ctx.ellipse(x - 5, y - 3, 8, 3, 0.3, 0, 7); ctx.fill(); }
    { // the winning post and the line
      const [x, y] = at(0), [x2, y2] = at(1), h = Math.atan2(y2 - y, x2 - x); ctx.save(); ctx.translate(x, y); ctx.rotate(h);
      for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? INK : '#fffaf0'; ctx.fillRect(-7 + j * 7, -HW + 2 + i * (HW * 2 - 4) / 10, 7, (HW * 2 - 4) / 10); }
      ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y - HW - 4); ctx.lineTo(x, y - HW - 40); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - HW - 46, 10, 0, 7); fillStroke('#d9463b', 3.5); ctx.beginPath(); ctx.arc(x, y - HW - 46, 4, 0, 7); fillStroke('#fffaf0', 0);
    }
    // the infield: a pond, hedges cut into letters, and the tote board
    wobPath(250, 388, 70, 30, 3, 0.1, 16); fillStroke('#6ac0e0', 4); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(232 + i * 22, 386 + (i % 2) * 8, 7 + ((t * 0.6 + i * 0.3) % 1) * 6, 3.4, 5.9); ctx.stroke(); }
    for (const [x, y] of [[690, 300], [730, 420], [200, 310]]) { wobPath(x, y, 24, 16, x, 0.15, 12); fillStroke('#2f7a3a', 3.5); }
    for (let i = 0; i < 6; i++) { const x = 600 + i * 22, y = 404; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fillStyle = ['#e86fa8', '#f0c22a', '#fffaf0'][i % 3]; ctx.fill(); }
  });
  // the tote board
  quiet(() => { wobRect(350, 286, 250, 124, 12, 2); fillStroke('#17121f', 5); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(380, 410); ctx.lineTo(380, 430); ctx.moveTo(570, 410); ctx.lineTo(570, 430); ctx.stroke(); });
  });
  // three rows of heads that never keep still
  full(() => scene('downs crowd', up, 0, 34, 1280, 87, () => {
    const CR = ['#e8553a', '#f0c22a', '#4a6fd1', '#e86fa8', '#8a5bd1', '#3fb0a8', '#fff4d6', '#5bb04a'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 46; i++) { const x = 14 + i * 28 + (r % 2) * 14, y = 62 + r * 22 - Math.abs(Math.sin(t * (5 + hash(i, r) * 4) + i * 1.7 + r)) * 9 * up * (0.4 + hash(i, r + 5)); ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fillStyle = CR[Math.floor(hash(i, r + 9) * CR.length)]; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); if (up > 0.5 && hash(i, r + 2) > 0.7) { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x - 10, y - 18); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x + 10, y - 18); ctx.stroke(); } }
  }));
  if (d.phase !== 'race' && d.phase !== 'photo' && !d.lobby) return; // an overlay is up: the board's words would sit under its words
  txt('HOSTO DOWNS', 475, 304, 16, '#ffe08a', 'center');
  const lead = d.order && d.pl[d.order[0]], lap = lead ? clamp(Math.floor(lead.prog / N) + 1, 1, d.laps) : 1;
  if (d.lobby) { txt('WARM UP', 475, 346, 30, '#7dff8a', 'center'); txt('gallop about', 475, 380, 15, '#cdb8ee', 'center'); }
  else if (d.tail > 0 && d.phase === 'race') { txt('STRAGGLERS', 475, 336, 18, '#ff9a8a', 'center'); txt(String(Math.ceil(d.tail / 1000)), 475, 376, 46, Math.floor(t * 4) % 2 ? '#ff9a8a' : '#ffe08a', 'center'); }
  else { txt(d.final ? 'FINAL LAP' : 'LAP', 475, 336, 18, d.final ? '#ff9a8a' : '#cdb8ee', 'center'); txt(`${lap} / ${d.laps}`, 475, 376, 44, '#ffe08a', 'center'); }
}

// A horse from above with its jockey sitting up on it. The legs go like the clappers.
function steed(p, s, i, m) {
  const run = clamp(s.v / 200), g = t * (8 + run * 14) + i, x = s.x, y = s.y;
  quiet(() => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(s.h + (s.spin > 0 ? t * 14 : 0)); ctx.scale(1.35, 1.35);
    ctx.fillStyle = 'rgba(20,8,30,.25)'; ctx.beginPath(); ctx.ellipse(-2, 5, 24, 11, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); for (const [lx, ph] of [[12, 0], [12, 2.4], [-12, 1.2], [-12, 3.6]]) { const k = Math.sin(g + ph) * 9 * run; ctx.moveTo(lx, ph % 2.4 ? 8 : -8); ctx.lineTo(lx + k, (ph % 2.4 ? 15 : -15)); } ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(-30, Math.sin(g) * 6, -36, Math.sin(g * 0.7) * 8); ctx.lineWidth = 6; ctx.stroke(); ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 11, 0, 0, 7); fillStroke(COATS[i % COATS.length], 3.5);
    ctx.beginPath(); ctx.ellipse(24 + Math.sin(g) * 2 * run, 0, 10, 6.5, 0, 0, 7); fillStroke(COATS[i % COATS.length], 3.5);
    ctx.fillStyle = INK; ctx.fillRect(4, -3, 16, 6);
    wobRect(-13, -9, 16, 18, 20 + i, 1); fillStroke(col(p), 3);
    ctx.restore();
    if (s.boost > 0) { ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (const o of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(x - Math.cos(s.h) * 28 - Math.sin(s.h) * o, y - Math.sin(s.h) * 28 + Math.cos(s.h) * o); ctx.lineTo(x - Math.cos(s.h) * 52 - Math.sin(s.h) * o, y - Math.sin(s.h) * 52 + Math.cos(s.h) * o); ctx.stroke(); } ctx.lineCap = 'butt'; }
    const home = s.fin > 0, sad = s.spin > 0;
    actor('fix' + p.id, x, y + 6 - Math.abs(Math.sin(g)) * 4 * run, 38, p.char, { still: true, lean: 0, mood: sad ? 'dizzy' : home ? 'cheer' : s.boost > 0 ? 'effort' : s.br ? 'smug' : '', look: [Math.cos(s.h), Math.sin(s.h)] });
  });
  if (run > 0.5 && !s.fin && Math.random() < 0.5) spark('dust', x - Math.cos(s.h) * 24, y - Math.sin(s.h) * 24, 1, { speed: 40, size: 5, life: 0.5, color: 'rgba(214,180,140,' });
}

function tower(d, ps, m) { // the running order, down the left edge of the screen
  const x = -150, y = 150, w = 166, rh = Math.min(48, 400 / ps.length);
  quiet(() => { wobRect(x - 6, y - 40, w + 12, ps.length * rh + 52, 30, 2); fillStroke('#17121f', 5); });
  txt(d.phase === 'race' || d.phase === 'brief' ? 'RUNNING ORDER' : 'OFFICIAL RESULT', x + w / 2, y - 22, 15, '#ffe08a', 'center');
  (d.order || []).forEach((id, i) => {
    const p = ps.find((q) => q.id === id); if (!p) return; const ty = y + i * rh, yy = m.rowY[id] = m.rowY[id] == null || Math.abs(m.rowY[id] - ty) < 3 ? ty : lerp(m.rowY[id], ty, 0.4), s = d.pl[id];
    quiet(() => { wobRect(x, yy, w, rh - 5, 31 + i, 1); fillStroke(s.fin ? '#c9f0b0' : PAPER, 3); wobRect(x, yy, 30, rh - 5, 41 + i, 1); fillStroke(col(p), 3); drawBlob(x + 48, yy + rh - 8, Math.min(30, rh * 0.7), p.char, {}); });
    txt(String(i + 1), x + 15, yy + (rh - 5) / 2 + 1, 18, '#fff', 'center', 4); txtFit(p.name, x + 66, yy + (rh - 5) / 2 + 1, w - 72, 14, INK);
  });
}

function jockeyCam(d, ps) { // an old TV set on the right: the leader, close up, from the side
  const p = ps.find((q) => q.id === (d.order || [])[0]); if (!p) return; const s = d.pl[p.id], i = s.n, run = clamp(s.v / 200), g = t * (8 + run * 12);
  crt(925, 170, 176, 132, (w, h) => {
    sky(0, h, ['#8fd3ff', '#d6f0ff']); ctx.fillStyle = '#58aa4e'; ctx.fillRect(0, h * 0.62, w, h); ctx.fillStyle = '#b98a55'; ctx.fillRect(0, h * 0.74, w, h);
    ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, h * 0.6); ctx.lineTo(w, h * 0.6); ctx.stroke(); for (let k = 0; k < 6; k++) { const x = ((k * 44 - t * 260 * run) % (w + 44) + w + 44) % (w + 44) - 22; ctx.beginPath(); ctx.moveTo(x, h * 0.6); ctx.lineTo(x, h * 0.74); ctx.stroke(); }
    const cx = w * 0.46, cy = h * 0.7 - Math.abs(Math.sin(g)) * 6 * run;
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (const [lx, ph] of [[26, 0], [18, 1.6], [-22, 0.8], [-30, 2.4]]) { ctx.beginPath(); ctx.moveTo(cx + lx, cy); ctx.lineTo(cx + lx + Math.sin(g + ph) * 20 * run, cy + 26 - Math.abs(Math.cos(g + ph)) * 8 * run); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - 34, cy - 12); ctx.quadraticCurveTo(cx - 54, cy - 18 + Math.sin(g) * 6, cx - 60, cy + Math.sin(g) * 8); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.ellipse(cx, cy - 10, 38, 18, 0, 0, 7); fillStroke(COATS[i % COATS.length], 4);
    ctx.beginPath(); ctx.moveTo(cx + 24, cy - 20); ctx.lineTo(cx + 46, cy - 50); ctx.lineTo(cx + 66, cy - 44); ctx.lineTo(cx + 62, cy - 32); ctx.lineTo(cx + 40, cy - 6); ctx.closePath(); fillStroke(COATS[i % COATS.length], 4);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + 54, cy - 42, 2.5, 0, 7); ctx.fill();
    drawBlob(cx - 2, cy - 22 - Math.abs(Math.sin(g + 1)) * 5 * run, 44, p.char, { mood: s.boost > 0 ? 'effort' : s.br ? 'smug' : '', look: [1, 0], rot: 0.12 });
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { const yy = 20 + k * 22, x = ((k * 70 - t * 500 * run) % (w + 60) + w + 60) % (w + 60) - 30; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + 30, yy); ctx.stroke(); }
  }, { label: p.name, live: 'JOCKEY CAM', seed: 5, color: '#6a4a3a' });
}

function ticker(d, m) { // the bar across the bottom of every sports broadcast
  if (d.line !== m.line) { m.line = d.line; m.lineAt = t; }
  quiet(() => { wobRect(40, 598, 870, 44, 50, 1.5); fillStroke('#17121f', 4); wobRect(40, 598, 150, 44, 51, 1.5); fillStroke('#d9463b', 4); if (Math.floor(t * 2) % 2) { ctx.beginPath(); ctx.arc(60, 620, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); } });
  txt('LIVE', 122, 621, 20, '#fff', 'center');
  const shown = m.line ? m.line.slice(0, Math.floor((t - m.lineAt) * 40)) : '';
  txtFit(shown || (d.lobby ? 'WARM UP. NOTHING COUNTS YET.' : 'RACE 7. THE FIX IS IN STAKES.'), 206, 621, 690, 20, '#ffe08a');
}

function brief(d, ps, m) { // before the off: every jockey is handed an envelope
  full(() => { ctx.fillStyle = 'rgba(20,8,30,.8)'; ctx.fillRect(0, 0, 1280, 720); });
  wobText('SECRET ORDERS', 475, 190, 70, '#ffe08a', 11, 2);
  const n = ps.length, k = clamp(1 - d.gate / FIX.GATE);
  ps.forEach((p, i) => {
    const x = 475 + (i - (n - 1) / 2) * Math.min(108, 820 / n), drop = ease.outBounce(clamp(k * 5 - i * 0.25));
    quiet(() => { drawBlob(x, 430, 76, p.char, { mood: drop >= 1 ? (i % 3 === 0 ? 'smug' : i % 3 === 1 ? 'worry' : 'shock') : '', look: [0, -0.6] });
      const ey = lerp(120, 318, drop); ctx.save(); ctx.translate(x, ey); ctx.rotate(Math.sin(t * 2 + i) * 0.06); wobRect(-32, -22, 64, 44, 60 + i, 1.5); fillStroke(PAPER, 4); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-32, -22); ctx.lineTo(0, 4); ctx.lineTo(32, -22); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 6, 9, 0, 7); fillStroke('#d9463b', 3); ctx.restore(); });
    txtFit(p.name, x, 456, 100, 15, '#fff4d6', 'center', 4);
  });
  txt('READ YOUR PHONE. DO WHAT IT SAYS. TELL NOBODY.', 475, 510, 22, '#fff4d6', 'center', 5);
  txt('GATE OPENS IN ' + Math.max(0, Math.ceil(d.gate / 1000)), 475, 600, 30, '#ff9a8a', 'center', 6);
  txt('Then guess what the others were up to.', 475, 544, 18, '#cdb8ee', 'center', 4);
}

function inquiry(d, ps, m) {
  full(() => { ctx.fillStyle = 'rgba(20,8,30,.72)'; ctx.fillRect(0, 0, 1280, 720); spot(640, 0, 640, 470, 330, 60, 'rgba(255,244,200,', 0.2); });
  wobText("THE STEWARDS' INQUIRY", 475, 150, 40, '#ffe08a', 8, 3);
  if (d.phase === 'guess') {
    const g = d.guess || { n: 0, ms: 1, at: 0 }, left = clamp(1 - (Date.now() - g.at) / g.ms);
    quiet(() => drawHosto(475, 330, 96, true));
    txt('WHO WAS UP TO WHAT?', 475, 470, 34, '#fff4d6', 'center', 6); txt('Guess one rival\'s order on your phone. Right is worth 4.', 475, 510, 19, '#cdb8ee', 'center', 4);
    quiet(() => { wobRect(275, 540, 400, 14, 99, 1); fillStroke('rgba(20,8,30,.6)', 3); if (left > 0.01) { wobRect(275, 540, 400 * left, 14, 98, 1); fillStroke('#ffe08a', 3); } });
    txt(`${g.n} of ${ps.length} in`, 475, 580, 18, '#ffe08a', 'center', 4); return;
  }
  const r = d.rev; if (!r) return; const p = ps.find((q) => q.id === r.pid); if (!p) return;
  if (m.revPid !== r.pid) { m.revPid = r.pid; m.revAt = t; m.stampAt = -9; }
  if (r.stamp && m.stampAt < 0) m.stampAt = t;
  const age = t - m.revAt, k = ease.outBack(clamp(age / 0.4)), st = m.stampAt > 0 ? t - m.stampAt : -1;
  // the jockey, sweating, and the file
  quiet(() => { actor('fixrev' + p.id, lerp(-120, 200, k), 520, 190, p.char, { still: true, lean: 0, mood: st >= 0 ? (r.done ? 'cheer' : 'ko') : 'scared', hop: st >= 0 && r.done }); });
  txtFit(p.name, 200, 556, 300, 28, '#fff4d6', 'center', 6); txt('FINISHED ' + ORD[r.place - 1], 200, 590, 22, '#ffe08a', 'center', 5);
  const cx = 610, cy = 370;
  quiet(() => {
    ctx.save(); ctx.translate(cx, cy + (1 - k) * 500); ctx.rotate(-0.03);
    wobRect(-220, -150, 440, 300, 70, 2); fillStroke('#e9d9b4', 6); wobRect(-220, -150, 150, 34, 71, 1.5); fillStroke('#d9c7a0', 4); // a folder
    wobRect(-196, -120, 392, 246, 72, 1.5); fillStroke(PAPER, 4);
    ctx.restore();
  });
  if (k > 0.9) {
    txt('SECRET ORDER', cx, cy - 92, 18, '#d9463b', 'center');
    const lines = r.text.split('|'), typed = Math.floor((age - 0.45) * 26); let used = 0;
    lines.forEach((l, i) => { const part = l.slice(0, Math.max(0, typed - used)); used += l.length; txtFit(part, cx, cy - 44 + i * 46, 360, lines.length > 1 ? 38 : 44, INK, 'center'); });
    if (st >= 0) { // the stamp comes down
      const sk = st < 0.14 ? 2.6 - 1.6 * (st / 0.14) : 1; quiet(() => { ctx.save(); ctx.translate(cx + 40, cy + 74); ctx.rotate(-0.16); ctx.scale(sk, sk); ctx.globalAlpha = 0.92; wobRect(-130, -36, 260, 72, 73, 2); ctx.strokeStyle = r.done ? '#2a8a3e' : '#d9463b'; ctx.lineWidth = 8; ctx.stroke(); ctx.font = '50px VCR, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = r.done ? '#2a8a3e' : '#d9463b'; ctx.fillText(r.done ? 'DONE' : 'BOTCHED', 0, 3); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1; ctx.restore(); });
      txt(r.done ? '+10' : '+0', cx + 190, cy - 118, 34, r.done ? '#7dff8a' : '#ff9a8a', 'center', 6);
      if (r.spotters.length && st > 0.5) { txt('SAW THROUGH IT, +4:', cx - 110, cy + 190, 17, '#ffe08a', 'left', 4); quiet(() => r.spotters.forEach((id, i) => { const q = ps.find((z) => z.id === id); if (q) drawBlob(cx + 110 + i * 44, cy + 204, 38, q.char, { mood: 'smug' }); })); }
    }
  }
}

function tally(d, ps, m) {
  full(() => { ctx.fillStyle = 'rgba(20,8,30,.72)'; ctx.fillRect(0, 0, 1280, 720); });
  wobText('WHO PULLED IT OFF', 475, 150, 44, '#ffe08a', 8, 3);
  const rows = d.tally || [], rh = Math.min(54, 400 / rows.length), k = clamp((t - m.tallyAt) / 0.5);
  rows.forEach((r, i) => { const p = ps.find((q) => q.id === r.pid); if (!p) return; const y = 190 + i * rh, x = lerp(1200, 200, ease.outCubic(clamp(k * 2 - i * 0.15)));
    quiet(() => { wobRect(x, y, 550, rh - 6, 80 + i, 1.5); fillStroke(i === 0 ? '#ffe08a' : PAPER, 4); drawBlob(x + 34, y + rh - 8, Math.min(40, rh * 0.8), p.char, { mood: r.done ? 'cheer' : 'sad' }); });
    txtFit(p.name, x + 66, y + (rh - 6) / 2, 170, 19, INK); txt(r.done ? 'ORDER DONE' : 'BOTCHED', x + 330, y + (rh - 6) / 2, 16, r.done ? '#2a8a3e' : '#d9463b', 'center'); if (r.got) txt('+ GUESS', x + 436, y + (rh - 6) / 2, 14, '#8a5bd1', 'center'); txt(String(r.pts), x + 514, y + (rh - 6) / 2, 26, INK, 'center'); });
}

export function drawFix(d, ps) {
  if (!d.pl) return;
  const m = memOf(d);
  events(d, {
    off() { m.offAt = t; m.cheer = t; slam("THEY'RE OFF!", { color: '#7dff8a', size: 96, y: 250, life: 1.3 }); },
    whip(e) { const s = d.pl[e.pid]; if (s) { pow(s.x, s.y - 20, 34, '#ffe08a'); pop('WHIP!', s.x, s.y - 40, { size: 16, color: '#ffe08a', life: 0.6 }); } },
    mud(e) { const s = d.pl[e.pid]; if (s) { spark('drop', s.x, s.y, 12, { color: '#5a3a22', speed: 220, life: 0.6, size: 9 }); pop('MUD!', s.x, s.y - 40, { size: 18, color: '#c9a35a' }); } },
    lead(e) { const s = d.pl[e.pid]; if (s) ring(s.x, s.y, 46, '#ffe08a'); },
    final() { m.finalAt = t; m.cheer = t; slam('FINAL LAP', { color: '#ff8a5a', size: 96, y: 250, life: 1.6, sub: 'A whip for anyone whose order is slipping' }); },
    first() { m.cheer = t + 1; },
    home(e) { const s = d.pl[e.pid]; if (s) { spark('confetti', s.x, s.y - 10, 16, { speed: 300, life: 0.8 }); pop(ORD[e.nth - 1], s.x, s.y - 44, { size: 24, color: '#ffe08a', life: 1.4 }); } },
    photo() { m.flashAt = t; shake(0.4); slam('PHOTO FINISH', { color: '#fff', size: 90, y: 250, life: 2.2 }); },
    open() { shake(0.12); },
    stamp(e) { shake(0.55); m.cheer = t; if (e.done) spark('confetti', 610, 300, 40, { speed: 480, life: 1 }); else spark('smoke', 650, 440, 10, { speed: 80, size: 12, life: 0.8, color: 'rgba(120,110,130,' }); },
    tally() { m.tallyAt = t; },
  });
  course(d, m);
  quiet(() => { for (const p of ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y)) steed(p, d.pl[p.id], d.pl[p.id].n, m); });
  if (d.lobby) ps.forEach((p) => { const s = d.pl[p.id]; txtFit(p.name, s.x, s.y + 30, 96, 12, '#fff4d6', 'center', 3); });
  drawFx();
  marquee('THE FIX IS IN', '#7dff8a');
  if (!d.lobby && (d.phase === 'race' || d.phase === 'photo' || d.phase === 'brief')) { tower(d, ps, m); if (d.phase === 'race') jockeyCam(d, ps); }
  if (d.phase === 'race' || d.phase === 'photo' || d.lobby) ticker(d, m);
  if (d.phase === 'brief') brief(d, ps, m);
  if (d.phase === 'photo') { const a = clamp(1 - (t - m.flashAt) / 0.5); if (a > 0) full(() => { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(0, 0, 1280, 720); }); }
  if (d.phase === 'guess' || d.phase === 'inquiry') inquiry(d, ps, m);
  if (d.phase === 'tally') tally(d, ps, m);
  drawSlam();
}
export const FIXDRAW = { fix: drawFix };

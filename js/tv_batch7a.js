// How production batch 3, first half, looks on the TV. Rules in batch7a.js.
//   DEADLY QUIZ SHOW: a game show over a pit. MECHA ZIMBLORT: a slot machine on legs. MOON LANDING: a film set, wires and all.
import { QUIZ, MECHA, MOON } from './batch7a.js?v=12250954';
import { AR } from './arena.js?v=12250954';
import { GOODS, goodIcon } from './market_art.js?v=12250954';
import { ctx, t, S, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, drawZimblort, quiet, charById, still } from './draw.js?v=12250954';
import { strip, full, events, actor, react, spark, pop, pow, ring, drawFx, slam, drawSlam, sky, glow, spot, vignette, marquee, shake, clamp, lerp, ease, scene } from './show.js?v=12250954';

const mems = new WeakMap();
const memOf = (d, init) => { let m = mems.get(d); if (!m) { m = init(); mems.set(d, m); } return m; };

// ---------------------------------------------------------------- DEADLY QUIZ SHOW
function drawQuiz(d, ps) {
  if (!d.pl) return;
  const { TY, TH } = QUIZ, m = memOf(d, () => ({ dropAt: -9 })), tx = (i) => AR.X0 + 20 + (AR.W - 40) / 4 * (i + 0.5) - d.tw / 2;
  const COL = ['#e8553a', '#f0c22a', '#4a8fd1', '#5bb04a'];
  events(d, {
    buzz() { m.dropAt = t; shake(0.5); },
    // five blobs right on one tile stacked five RIGHT! words into a pile: one word per tile, everyone still gets confetti
    right(e) { spark('confetti', e.x, e.y - 30, 12, { speed: 300, life: 0.9 }); m.rights = (m.rights || []).filter((r) => t - r.t < 0.8); if (!m.rights.some((r) => Math.abs(r.x - e.x) < 90)) { m.rights.push({ x: e.x, t }); pop('RIGHT!', e.x, e.y - 60, { size: 20, color: '#7dff8a' }); } },
    fall(e) { pop('AAAH', e.x, e.y - 40, { size: 18, color: '#ff9a8a' }); },
    shove(e) { pow(e.x, e.y - 20, 40, '#fff4d6'); },
    ask() { shake(0.15); },
  });
  full(() => { // the studio: a wall of lights, a pit with something orange in it
    sky(0, 720, ['#141a3a', '#24306a', '#141a3a']);
    for (let i = 0; i < 28; i++) for (let r = 0; r < 2; r++) { ctx.beginPath(); ctx.arc(30 + i * 46, 22 + r * 26, 7, 0, 7); ctx.fillStyle = (i + r + Math.floor(t * 3)) % 4 ? '#3a4a8a' : '#ffe08a'; ctx.fill(); }
    const pg = ctx.createLinearGradient(0, TY - 20, 0, 720); pg.addColorStop(0, '#0a0c1e'); pg.addColorStop(0.75, '#3a1a10'); pg.addColorStop(1, '#f0902a'); ctx.fillStyle = pg; ctx.fillRect(0, TY - 26, 1280, 720);
    for (let i = 0; i < 12; i++) { const x = hash(i, 1) * 1280, k = (t * 0.4 + hash(i, 2)) % 1; ctx.beginPath(); ctx.arc(x, 712 - k * 40, 4 + k * 12, 0, 7); ctx.strokeStyle = `rgba(255,220,160,${0.6 * (1 - k)})`; ctx.lineWidth = 3; ctx.stroke(); }
  });
  // the big screen: the clip, then the question
  quiet(() => { wobRect(150, 106, 650, 190, 10, 2); fillStroke('#0d1026', 6); wobRect(160, 116, 630, 170, 11, 1); ctx.strokeStyle = '#4a8fd1'; ctx.lineWidth = 3; ctx.stroke(); });
  if (d.phase === 'clip') {
    quiet(() => { ctx.save(); ctx.beginPath(); ctx.rect(162, 118, 626, 166); ctx.clip(); const n = d.seq.length, per = 4.4 / n; d.seq.forEach((k, i) => { const a = (d.clipT - 0.3 - i * per) / (per * 1.6); if (a < 0 || a > 1) return; const x = lerp(840, 110, a), y = 200 + Math.sin(a * 6 + i) * 22; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(a * 5 + i) * 0.2); goodIcon(ctx, k, 0, 0, 92); ctx.restore(); }); ctx.restore(); });
    txt('WATCH', 475, 138, 18, '#9ad6ff', 'center');
  } else {
    txtFit(d.text, 475, 150, 600, 30, '#fff4d6', 'center');
    d.opts.forEach((op, i) => { const x = 200 + (i % 2) * 290, y = 204 + Math.floor(i / 2) * 44, hit = d.phase === 'drop' && i === d.right; quiet(() => { wobRect(x, y - 17, 270, 36, 20 + i, 1); fillStroke(d.phase === 'drop' ? (hit ? '#5bb04a' : '#3a3a4a') : COL[i], 3.5); }); txt('ABCD'[i], x + 22, y + 2, 22, '#fff', 'center', 4); txtFit(op, x + 48, y + 2, 210, 20, d.phase === 'drop' && !hit ? '#9a9aa8' : INK); });
  }
  if (d.phase === 'ask') { const k = clamp(d.left / QUIZ.ANS); quiet(() => { wobRect(160, 300, 630, 12, 30, 1); fillStroke('#0d1026', 3); if (k > 0.01) { wobRect(160, 300, 630 * k, 12, 31, 1); fillStroke(k < 0.3 ? '#ff5a3a' : '#ffe08a', 3); } }); }
  quiet(() => {
    drawHosto(868, 250, 54, d.phase !== 'clip'); wobRect(836, 286, 64, 60, 40, 2); fillStroke('#8a5bd1', 4);
    // the four tiles. The wrong ones swing open
    const open = d.phase === 'drop' ? clamp((t - m.dropAt) / 0.35) : 0;
    for (let i = 0; i < 4; i++) { const x = tx(i), gone = d.phase === 'drop' && i !== d.right;
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x + 6, TY + 10, d.tw, TH);
      if (gone) { ctx.save(); ctx.translate(x, TY); ctx.transform(1, 0, 0, 1 - open * 0.85, 0, 0); ctx.globalAlpha = 1 - open * 0.6; wobRect(0, 0, d.tw, TH, 50 + i, 2); fillStroke('#3a3a4a', 5); ctx.restore(); }
      else { wobRect(x, TY, d.tw, TH, 50 + i, 2); fillStroke(d.phase === 'drop' ? (Math.floor(t * 8) % 2 ? '#7dff8a' : '#5bb04a') : COL[i], 6); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + 8, TY + 8, d.tw - 16, 14); }
    }
  });
  for (let i = 0; i < 4; i++) if (!(d.phase === 'drop' && i !== d.right)) { txt('ABCD'[i], tx(i) + d.tw / 2, TY + TH - 26, 40, 'rgba(255,255,255,.75)', 'center', 6); }
  quiet(() => {
    for (const p of ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y)) { const s = d.pl[p.id], f = s.fall; if (f > 1.2) continue; ctx.globalAlpha = f > 0 ? 1 - f / 1.2 : 1; actor('qz' + p.id, s.x, s.y + 18 + f * f * 380, 46 * (1 - f * 0.35), p.char, { mood: f > 0 ? 'shock' : d.phase === 'drop' ? 'cheer' : s.shove > 0 ? 'effort' : d.phase === 'ask' && d.left < 3000 ? 'worry' : '', look: d.phase === 'clip' ? [0, -1] : [s.fx, s.fy], rot: f * 5, hop: d.phase === 'drop' && !f }); ctx.globalAlpha = 1; }
  });
  drawFx(); marquee('DEADLY QUIZ SHOW', '#9ad6ff');
  quiet(() => { wobRect(20, 108, 116, 34, 60, 1.5); fillStroke('#17121f', 4); }); txt(d.lobby ? 'WARM UP' : `Q ${d.q} OF ${d.qs}`, 78, 126, 16, '#ffe08a', 'center');
  if (d.triple) txt('x3', 78, 162, 26, '#ff9a8a', 'center', 5);
  strip(ps, (p) => d.pts[p.id] || 0);
  drawSlam();
}

// ---------------------------------------------------------------- MECHA ZIMBLORT
function drawMecha(d, ps) {
  if (!d.pl) return;
  const { SYM, RX, RY, FY0 } = MECHA, m = memOf(d, () => ({ stompAt: -9, jackAt: -9, dead: -9 })), hurt = d.now - d.hurtAt < 160, walk = Math.sin(t * 2.4);
  events(d, {
    stomp(e) { m.stompAt = t; shake(0.6); ring(e.x, e.y, 110, '#fff4d6', 0.5); spark('dust', e.x, e.y, 14, { speed: 220, size: 9, life: 0.7 }); },
    flat(e) { pop('SQUISH', e.x, e.y - 30, { size: 22, color: '#ff9a8a' }); },
    reel(e) { const x = RX[e.k]; if (e.mine) { pow(x, RY, 100, '#7dff8a', 'HIT!'); shake(0.35); spark('star', x, RY, 12, { speed: 360 }); } else spark('line', x, RY, 6, { color: '#fff', speed: 260, life: 0.25, g: 0 }); },
    jackpot() { m.jackAt = t; slam('JACKPOT!', { size: 130, color: '#ffe08a', y: 380, life: 1.8 }); shake(0.8); spark('coin', 475, 260, 60, { speed: 520, life: 1.2, dir: -1.57, spread: 3 }); },
    phase(e) { slam(e.ph === 2 ? 'IT DEALS!' : 'IT IS ANGRY!', { size: 80, color: '#ff8a5a', y: 400, life: 1.4, sub: 'New symbols. Look at your phone' }); },
    sliced(e) { pow(e.x, e.y - 20, 50, '#fffaf0'); },
    coin(e) { pop('+3', e.x, e.y - 40, { size: 18, color: '#ffe08a', life: 0.6 }); },
    dead() { m.dead = t; slam('IT PAYS OUT!', { size: 100, color: '#7dff8a', y: 380, life: 3 }); shake(1); },
    lost() { slam('THE HOUSE WINS', { size: 90, color: '#ff9a8a', y: 380, life: 3, sub: 'Scores halved' }); },
  });
  full(() => { // the casino floor at night
    scene('casino floor', '', 0, 0, 1280, 720, () => {
    sky(0, 720, ['#1a0f2e', '#3a1f5a', '#2a1440']);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const x = 80 + i * 150 + (j % 2) * 75, y = FY0 + 20 + j * 100; ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x + 40, y); ctx.lineTo(x, y + 30); ctx.lineTo(x - 40, y); ctx.closePath(); ctx.fillStyle = 'rgba(255,90,168,.08)'; ctx.fill(); }
    for (const [x, c] of [[60, 'rgba(255,90,168,'], [1220, 'rgba(125,255,138,']]) spot(x, 0, 640, 300, 300, 80, c, 0.07);
    }, 1);
  });
  quiet(() => {
    const dead = m.dead > 0, dk = dead ? clamp((t - m.dead) / 2) : 0, by = (hurt ? 4 : 0) + Math.abs(walk) * 6 + dk * 60, sh = hurt ? (Math.random() - 0.5) * 8 : 0;
    // legs, one up and one down
    for (const [lx, ph] of [[330, 0], [620, Math.PI]]) { const lift = Math.max(0, Math.sin(t * 2.4 + ph)) * 26; ctx.fillStyle = '#3a3050'; ctx.fillRect(lx - 16, 290, 32, 60 - lift); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(lx - 16, 290, 32, 60 - lift); wobRect(lx - 40, 346 - lift, 80, 26, lx, 2); fillStroke('#5a4a7a', 5); }
    ctx.save(); ctx.translate(475 + sh, by); ctx.rotate(dk * 0.2);
    // the cabinet, the dome and the arm
    wobRect(-250, 150, 500, 170, 5, 3); fillStroke(hurt ? '#fff' : '#d9463b', 7); wobRect(-236, 162, 472, 30, 6, 1); fillStroke('#ffe08a', 4);
    ctx.font = '22px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText('M E C H A   Z I M B L O R T', 0, 184);
    for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc(-240 + i * 32, 312, 5, 0, 7); ctx.fillStyle = (i + Math.floor(t * 6)) % 2 ? '#ffe08a' : '#8a6a3a'; ctx.fill(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(250, 230); ctx.lineTo(290, 230); ctx.lineTo(290, 180 + Math.sin(t * 3) * 10); ctx.stroke(); ctx.beginPath(); ctx.arc(290, 172 + Math.sin(t * 3) * 10, 13, 0, 7); fillStroke('#e8324a', 4);
    ctx.beginPath(); ctx.arc(0, 150, 62, Math.PI, 0); ctx.closePath(); ctx.fillStyle = 'rgba(180,230,255,.35)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
    drawZimblort(475 + sh, by + 150, 78);
    // the reels
    d.reels.forEach((r, i) => { const x = RX[i] + sh, y = RY + by, stopped = r.stop > 0, by2 = r.by && ps.find((p) => p.id === r.by);
      wobRect(x - 60, y - 48, 120, 96, 20 + i, 2); fillStroke('#fffaf0', 6); ctx.save(); ctx.beginPath(); ctx.rect(x - 56, y - 44, 112, 88); ctx.clip();
      if (stopped) { goodIcon(ctx, r.sym, x, y, 76); } else { const k = r.pos % 1, a = SYM[Math.floor(r.pos) % SYM.length], b = SYM[(Math.floor(r.pos) + 1) % SYM.length]; goodIcon(ctx, a, x, y + k * 92, 70); goodIcon(ctx, b, x, y - 92 + k * 92, 70); }
      ctx.restore();
      if (stopped) { wobRect(x - 60, y - 48, 120, 96, 20 + i, 2); ctx.strokeStyle = by2 ? charById(by2.char).color : '#ffe08a'; ctx.lineWidth = 8; ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(x - 12, y + 62); ctx.lineTo(x, y + 50); ctx.lineTo(x + 12, y + 62); ctx.closePath(); fillStroke('#ffe08a', 3); // stand under here
    });
    // on the floor: the shadow of a foot, cards, chips, coins
    if (d.stomp) { const k = 1 - d.stomp.t / 1.25; ctx.beginPath(); ctx.ellipse(d.stomp.x, d.stomp.y + 10, d.stomp.r * (0.4 + k * 0.6), d.stomp.r * 0.55 * (0.4 + k * 0.6), 0, 0, 7); ctx.fillStyle = `rgba(10,4,24,${0.25 + k * 0.45})`; ctx.fill(); ctx.strokeStyle = Math.floor(t * 10) % 2 ? '#ff5a3a' : '#ffe08a'; ctx.lineWidth = 4; ctx.stroke(); }
    for (const c of d.cards) for (let y = FY0 + 10; y < AR.Y1; y += 44) { if (y + 22 > c.gap && y + 22 < c.gap + 84) continue; ctx.save(); ctx.translate(c.x, y + 20); ctx.rotate(c.dir * 0.15); wobRect(-13, -19, 26, 38, y, 1); fillStroke('#fffaf0', 3); ctx.fillStyle = (y / 44) % 2 < 1 ? '#d9463b' : INK; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill(); ctx.restore(); }
    for (const c of d.chips) { ctx.beginPath(); ctx.ellipse(c.x, c.y + 3, 13, 6, 0, 0, 7); fillStroke('#8a2a3a', 3); ctx.beginPath(); ctx.ellipse(c.x, c.y, 13, 6, 0, 0, 7); fillStroke('#e8553a', 3); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.ellipse(c.x, c.y, 9, 4, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    for (const c of d.coins) { ctx.beginPath(); ctx.ellipse(c.x, c.y - Math.abs(Math.sin(t * 6 + c.x)) * 8, 9, 9 * Math.abs(Math.cos(t * 5 + c.x)) + 2, 0, 0, 7); fillStroke('#f0c22a', 3); }
    for (const p of ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y)) { const s = d.pl[p.id], flat = s.flat > 0;
      actor('mz' + p.id, s.x, s.y + 16, 44, p.char, { mood: flat ? 'ko' : d.won ? 'cheer' : d.stomp && Math.hypot(s.x - d.stomp.x, s.y - d.stomp.y) < 90 ? 'scared' : '', sy: flat ? 0.22 : 1, sx: flat ? 1.5 : 1, look: [0, -1], hop: !!d.won });
      if (!flat) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(s.x - 11 + k * 11, s.y - 42, 4.5, 0, 7); fillStroke(k < s.chips ? '#e8553a' : 'rgba(255,255,255,.2)', 2); } }
    for (const q of d.shots) { ctx.beginPath(); ctx.arc(q.x, q.y, 8, 0, 7); fillStroke('#e8553a', 3); }
  });
  // its health, and the clock
  quiet(() => { wobRect(230, 106, 490, 20, 70, 1); fillStroke('#17121f', 4); const k = clamp(d.hp / d.maxHp); if (k > 0.005) { wobRect(230, 106, 490 * k, 20, 71, 1); fillStroke(k < 0.33 ? '#ff5a3a' : k < 0.66 ? '#ffb02e' : '#7dff8a', 4); } for (const q of [0.33, 0.66]) { ctx.fillStyle = INK; ctx.fillRect(230 + 490 * q - 2, 104, 4, 24); } });
  if (!d.lobby) { const s = Math.ceil(d.left / 1000); txt(String(Math.max(0, s)), 760, 117, 22, s <= 15 ? '#ff9a8a' : '#fff4d6', 'center', 5); } else txt('WARM UP', 130, 117, 16, '#ffe08a', 'center', 4);
  drawFx(); marquee('MECHA ZIMBLORT', '#7dff8a'); strip(ps, (p) => d.pts[p.id] || 0);
  drawSlam();
}

// ---------------------------------------------------------------- MOON LANDING, TAKE 3
function drawMoon(d, ps) {
  if (!d.pl) return;
  const { GROUND, RIG } = MOON, m = memOf(d, () => ({ take: -9 }));
  events(d, {
    take(e) { m.take = t; slam('TAKE ' + e.tk, { size: 100, color: '#fff4d6', y: 320, life: 1.2, shake: 0.2 }); },
    land(e) { spark('confetti', e.x, e.y - 30, 20, { speed: 320, life: 1 }); pop('+' + e.val, e.x, e.y - 70, { size: 30, color: '#7dff8a', life: 1.4 }); react('mn' + e.pid, 'cheer', 2.5); },
    crash(e) { pow(e.x, e.y, 90, '#ff8a3a', 'CRASH'); shake(0.5); spark('smoke', e.x, e.y, 10, { speed: 120, size: 10, life: 0.9, color: 'rgba(200,200,210,' }); },
    tip(e) { pow(e.x, e.y - 10, 70, '#ffe08a', 'TIMBER'); shake(0.3); },
    bonk(e) { pow(e.x, e.y - 20, 50, '#fff4d6'); },
  });
  full(() => { // a sound stage dressed as the moon: black drapes, stars on strings, an Earth on a stick, the rig up top
    scene('moon set', '', 0, 0, 1280, 720, () => {
    sky(0, 720, ['#07060f', '#11101f', '#1a1830']);
    for (let i = 0; i < 46; i++) { const x = hash(i, 1) * 1280, y = 120 + hash(i, 2) * 360; ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, 96); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = '#fff4d6'; ctx.beginPath(); for (let q = 0; q < 8; q++) { const rr = q % 2 ? 2 : 5 + hash(i, 3) * 3, a = q * Math.PI / 4 + Math.sin(t + i) * 0.3; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); }
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(1120, 560); ctx.lineTo(1120, 300); ctx.stroke(); ctx.beginPath(); ctx.arc(1120, 250, 60, 0, 7); ctx.fillStyle = '#4a8fd1'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = '#5bb04a'; for (const [dx, dy, r] of [[-20, -14, 22], [22, 12, 18], [-8, 28, 12]]) { ctx.beginPath(); ctx.arc(1120 + dx, 250 + dy, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#2a2233'; ctx.fillRect(0, 60, 1280, 44); ctx.strokeStyle = INK; ctx.lineWidth = 4; for (let x = 0; x < 1280; x += 44) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x + 22, 104); ctx.lineTo(x + 44, 60); ctx.stroke(); } ctx.strokeRect(-4, 60, 1290, 44);
    for (let i = 0; i < 6; i++) { const x = 130 + i * 205; ctx.fillStyle = '#17121f'; ctx.fillRect(x - 14, 100, 28, 24); spot(x, 122, x + Math.sin(t * 0.4 + i) * 30, GROUND, 110, 20, 'rgba(255,244,214,', 0.05); }
    // the moon, which is plaster
    ctx.fillStyle = '#9a98a8'; ctx.beginPath(); ctx.moveTo(0, GROUND + 4); for (let x = 0; x <= 1280; x += 40) ctx.lineTo(x, GROUND + 4 + Math.sin(x / 90) * 5); ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, GROUND + 4); for (let x = 0; x <= 1280; x += 40) ctx.lineTo(x, GROUND + 4 + Math.sin(x / 90) * 5); ctx.stroke();
    for (let i = 0; i < 9; i++) { const x = 60 + i * 150, y = GROUND + 40 + (i % 3) * 36; ctx.beginPath(); ctx.ellipse(x, y, 34, 10, 0, 0, 7); ctx.fillStyle = '#7e7c8e'; ctx.fill(); ctx.strokeStyle = 'rgba(42,22,12,.4)'; ctx.lineWidth = 3; ctx.stroke(); }
    });
  });
  quiet(() => {
    // Hosto directs. The clapperboard says which take
    drawHosto(40, 520, 50, t - m.take < 1.4); wobRect(8, 396, 92, 58, 12, 2); fillStroke('#17121f', 4); for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#17121f' : PAPER; ctx.fillRect(12 + i * 21, 400, 21, 10); }
    ctx.font = '18px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4d6'; ctx.fillText(d.lobby ? 'TEST' : 'TAKE ' + d.take, 54, 438);
    for (const pd of d.pads) still(`pad${pd.x}|${Math.floor(t * 4) % 2}`, `${pd.by}|${pd.val}`, pd.x - pd.w / 2 - 12, GROUND - 26, pd.w + 24, 72, () => { const lit = pd.by ? '#5bb04a' : ['', '#8a8296', '#4a8fd1', '#f0c22a', '', '#e8553a'][pd.val] || '#8a8296'; wobRect(pd.x - pd.w / 2, GROUND - 6, pd.w, 14, Math.round(pd.w), 1.5); fillStroke(lit, 4); for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(pd.x + sx * (pd.w / 2 - 6), GROUND - 8, 4, 0, 7); fillStroke(Math.floor(t * 4) % 2 ? '#ffe08a' : '#8a6a3a', 2); } ctx.font = '16px VCR, monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.fillStyle = '#fff4d6'; ctx.strokeText('x' + pd.val, pd.x, GROUND + 28); ctx.fillText('x' + pd.val, pd.x, GROUND + 28); });
    for (const L of d.lights) { ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.vy * 0.004); wobRect(-16, -14, 32, 28, 3, 1); fillStroke('#2a2233', 4); ctx.fillStyle = '#fff3a8'; ctx.fillRect(-12, 12, 24, 5); ctx.restore(); }
    for (const p of ps) {
      const s = d.pl[p.id], c = charById(p.char).color, crash = s.st === 'crash', x = s.x, y = s.y, rot = crash ? s.a + (0.5 + s.sw - s.a) * s.up : s.st === 'tip' ? 1.5 : s.a;
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(s.wire, RIG); if (crash && s.up < 0.05) ctx.quadraticCurveTo(s.wire + 34, y - 90, x, y - 26); else ctx.lineTo(x, y - 26); ctx.stroke(); // the wire. Everybody can see the wire. It goes slack on a crash
      wobRect(s.wire - 9, RIG - 7, 18, 11, 60, 1); fillStroke('#8a8296', 3); // the trolley it hangs from
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1.6, 1.6);
      if (s.thrust) { const fl = 18 + Math.random() * 16; ctx.beginPath(); ctx.moveTo(-9, 12); ctx.lineTo(0, 12 + fl); ctx.lineTo(9, 12); ctx.closePath(); fillStroke('#ffb02e', 2.5); }
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-22, 18); ctx.moveTo(12, 6); ctx.lineTo(22, 18); ctx.moveTo(-26, 18); ctx.lineTo(-18, 18); ctx.moveTo(18, 18); ctx.lineTo(26, 18); ctx.stroke(); ctx.lineCap = 'butt';
      wobRect(-17, -16, 34, 26, 30, 1.5); fillStroke('#d6d2e0', 4); ctx.fillStyle = c; ctx.fillRect(-17, 4, 34, 6); ctx.strokeRect(-17, -16, 34, 26); ctx.beginPath(); ctx.arc(0, -4, 11, 0, 7); ctx.fillStyle = '#17121f'; ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(x + Math.sin(rot) * 6, y - 6, 16, 0, 7); ctx.clip(); actor('mn' + p.id, x + Math.sin(rot) * 6, y + 14, 38, p.char, { still: true, lean: 0, mood: crash || s.st === 'tip' ? 'ko' : s.st === 'down' ? 'cheer' : s.vy > 50 ? 'scared' : s.thrust ? 'effort' : '' }); ctx.restore();
      if (s.st === 'down') { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 40, y + 28); ctx.lineTo(x + 40, y - 40); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 40, y - 40); ctx.lineTo(x + 70 + Math.sin(t * 6) * 3, y - 32); ctx.lineTo(x + 40, y - 22); ctx.closePath(); fillStroke(c, 2.5); }
    }
  });
  if (ps.length <= 4) ps.forEach((p) => { const s = d.pl[p.id]; if (s.st === 'fly' && s.y > 150) txtFit(p.name, s.x, s.y - 44, 90, 12, '#fff4d6', 'center', 3); }); // more than four and the tags only cover each other: the strip below has the names
  drawFx(); marquee('MOON LANDING, TAKE 3', '#cdb8ee');
  if (d.take <= 1) txt('YOUR SPEED IS ON YOUR PHONE', 475, 40, 17, '#9ad6ff', 'center', 4); // said once. By the second take they know
  strip(ps, (p) => d.pts[p.id] || 0);
  drawSlam();
}
export const DRAW7A = { quiz: drawQuiz, mecha: drawMecha, moon: drawMoon };

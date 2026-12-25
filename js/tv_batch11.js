// How production batch 7's last game looks on the TV. Rules in batch11.js, the course in sets_level.js.
//   SET BUILDERS: a sound stage from the side. Scaffold platforms over a pit of crash mats, a catwalk in the rafters, a flag at the far end.
import { SETS } from './batch11.js?v=12250954';
import { LEVEL, TRAPS, drawTrap } from './sets_level.js?v=12250954';
import { ctx, t, INK, PAPER, hash, wobRect, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, charById, still } from './draw.js?v=12250954';
import { full, events, actor, react, spark, pop, pow, ring, drawFx, slam, drawSlam, sky, glow, spot, marquee, tagAt, shake, clamp, scene, OX } from './show.js?v=12250954';
const mems = new WeakMap();
const memOf = (d, init) => { let m = mems.get(d); if (!m) { m = init(); mems.set(d, m); } return m; };
const col = (p) => charById(p.char).color, ORD = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'];
const clock = (d, x, y) => { const s = Math.ceil(d.left / 1000); quiet(() => { wobRect(x - 48, y - 18, 96, 34, 60, 1.5); fillStroke('#17121f', 4); }); txt(String(clamp(s, 0, 999)), x, y + 7, 20, s <= 5 ? '#ff9a8a' : '#ffe08a', 'center'); };
function sandbag(x, y, s = 1) { quiet(() => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(-11, -10); ctx.quadraticCurveTo(-16, 8, -9, 14); ctx.lineTo(9, 14); ctx.quadraticCurveTo(16, 8, 11, -10); ctx.closePath(); fillStroke('#c9a07a', 4); ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(0, -20); ctx.lineTo(8, -10); ctx.closePath(); fillStroke('#a8845e', 3); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, -9); ctx.stroke(); ctx.restore(); }); }
function sheet(x, y, seed) { quiet(() => { ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.quadraticCurveTo(x - 26, y - 46 - hash(seed) * 10, x - 6, y - 50); ctx.quadraticCurveTo(x + 8, y - 60, x + 18, y - 44); ctx.quadraticCurveTo(x + 30, y - 30, x + 32, y); ctx.closePath(); fillStroke('#e9e2d2', 4); ctx.strokeStyle = 'rgba(42,22,12,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 12, y - 44); ctx.lineTo(x - 16, y - 6); ctx.moveTo(x + 10, y - 46); ctx.lineTo(x + 16, y - 8); ctx.stroke(); }); txt('?', x, y - 16, 24, INK, 'center'); }
function tower(d, ps) { // everybody's points, down the left edge, and where they are in this round
  full(() => { quiet(() => { wobRect(14, 150, 136, 34 + ps.length * 46, 900, 2); fillStroke('#17121f', 5); }); txt('POINTS', 82, 172, 15, '#ffe08a', 'center');
    ps.forEach((p, i) => { const y = 182 + i * 46, s = d.pl[p.id], note = d.phase === 'build' ? (d.placedBy[p.id] ? 'TRAP IN' : 'BUILDING') : s.fin ? ORD[s.fin - 1] + ' FLAG' : s.out ? 'FELL' : d.phase === 'tally' ? 'NO FLAG' : 'RUNNING', good = d.phase === 'build' ? d.placedBy[p.id] : s.fin;
      quiet(() => { wobRect(22, y, 120, 40, 910 + i, 1); fillStroke(good ? '#bff0a8' : s.out && d.phase !== 'build' ? '#e8c9c0' : PAPER, 3); drawBlob(46, y + 36, 30, p.char, { mood: s.out && d.phase !== 'build' ? 'sad' : '' }); });
      txt(String(d.pts[p.id]), 72, y + 18, 17, INK, 'left'); txtFit(note, 72, y + 33, 66, 10, INK, 'left'); }); });
}
function drawSets(d, ps) {
  if (!d.pl) return; const m = memOf(d, () => ({ splash: [] })), build = d.phase === 'build', running = d.phase === 'run';
  events(d, {
    placed(e) { spark('dust', e.x, e.y - 20, 12, { speed: 160, life: 0.7 }); pop('?', e.x, e.y - 60, { size: 26 }); },
    reveal(e) { for (const tr of d.traps) if (tr.round === d.round && tr.by != null) { spark('dust', tr.x, tr.y - 24, 16, { speed: 220, life: 0.8 }); spark('star', tr.x, tr.y - 30, 6, { speed: 240, life: 0.6 }); pop(TRAPS[tr.kind][0], tr.x, tr.y - 74, { size: 15, life: 1.8, color: TRAPS[tr.kind][1] }); } if (e.n) slam(e.n === 1 ? 'ONE NEW TRAP' : e.n + ' NEW TRAPS', { size: 56, color: '#ffe08a', y: 270, life: 1.5 }); shake(0.25); },
    go() { slam('RUN!', { size: 120, color: '#7dff8a', y: 300, life: 0.8 }); },
    jump(e) { spark('dust', e.x, e.y, 4, { speed: 90, life: 0.35 }); },
    boom(e) { spark('smoke', e.x - 10, e.y, 8, { speed: 160, life: 0.6 }); spark('line', e.x - 10, e.y, 6, { speed: 300, life: 0.3, dir: Math.PI, spread: 0.8, color: '#ffe08a' }); },
    creak(e) { pop('creak', e.x, e.y - 12, { size: 14, color: '#ff9a8a', life: 0.5 }); },
    crack(e) { spark('chip', e.x, e.y + 6, 12, { speed: 220, life: 0.7, color: '#c98a4a' }); },
    boing(e) { ring(e.x, e.y - 10, 50, '#7dff8a', 0.5); pop('BOING', e.x, e.y - 50, { size: 20, color: '#7dff8a' }); react('sb' + e.pid, 'shock', 1.1); },
    hit(e) { pow(e.x, e.y, 60, '#ff8a3a', 'OOF'); shake(0.3); react('sb' + e.pid, 'dizzy', 1.2); },
    bonk(e) { pow(e.x, e.y, 54, '#c9a07a', 'BONK'); spark('dust', e.x, e.y, 8, { speed: 150, life: 0.5 }); react('sb' + e.pid, 'dizzy', 1.2); react('sr' + e.by, 'cheer', 1.4); },
    thud(e) { spark('dust', e.x, e.y, 6, { speed: 120, life: 0.4 }); },
    fell(e) { m.splash.push({ x: e.x, at: t }); spark('chip', e.x, 628, 22, { speed: 380, life: 0.9, dir: -Math.PI / 2, spread: 1.6, color: '#6aa8d8', size: 12 }); shake(0.5); const p = ps.find((q) => q.id === e.pid), b = e.by && ps.find((q) => q.id === e.by);
      if (b) { slam(`${b.name}'S TRAP GETS ${p.name}`, { size: 44, color: '#7dff8a', y: 260, life: 1.6 }); react('sb' + b.id, 'cheer', 2); react('sr' + b.id, 'cheer', 2); } else pop(e.own ? 'OWN TRAP!' : 'GONE', e.x, 590, { size: 22, color: '#ff9a8a', life: 1.2 }); },
    flag(e) { spark('confetti', LEVEL.FINISH + 10, 460, 40, { speed: 420, life: 1.2 }); pop(ORD[e.place - 1] + '!', LEVEL.FINISH, 410, { size: 30, life: 1.4 }); react('sb' + e.pid, 'cheer', 2); },
    cut(e) { spark('dust', e.x, e.y - 24, 20, { speed: 260, life: 0.9 }); spark('chip', e.x, e.y - 20, 10, { speed: 300, life: 0.8, color: '#c98a4a' }); pop('CUT!', e.x, e.y - 70, { size: 28, color: '#ff9a8a', life: 1.8 }); shake(0.3); },
    tally(e) { slam(e.all ? 'TOO EASY! NO FLAG POINTS' : e.n ? (e.n === 1 ? 'ONE MADE IT' : e.n + ' MADE IT') : 'NOBODY MADE IT', { size: e.all ? 50 : 70, color: e.all ? '#ff9a8a' : '#ffe08a', y: 290, life: 2.6 }); if (e.n && !e.all) spark('confetti', 475, 260, 50, { speed: 500, life: 1.4 }); },
  });
  full(() => { // the sound stage: a painted sky flat, lamps, the rafters, the pit
    scene('sound stage', '', 0, 0, 1280, 720, () => {
    sky(0, 720, ['#20304a', '#2c4460', '#1a2436']);
    quiet(() => { wobRect(215, 214, 880, 300, 20, 3); fillStroke('#8ec9ea', 6); ctx.save(); ctx.beginPath(); ctx.rect(218, 217, 874, 294); ctx.clip();
      for (let i = 0; i < 5; i++) { const x = 250 + ((i * 230 + t * 9) % 1000), y = 262 + (i % 3) * 52; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(x, y, 54, 17, 0, 0, 7); ctx.ellipse(x + 30, y - 12, 30, 15, 0, 0, 7); ctx.ellipse(x - 30, y - 6, 26, 12, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#7fbf6a'; ctx.beginPath(); ctx.moveTo(215, 512); for (let x = 215; x <= 1100; x += 40) ctx.lineTo(x, 470 + Math.sin(x * 0.011) * 22 + Math.sin(x * 0.03) * 8); ctx.lineTo(1100, 512); ctx.fill(); ctx.restore(); });
    for (let i = 0; i < 5; i++) { const x = 300 + i * 190; spot(x, 150, x + Math.sin(t * 0.5 + i) * 30, 540, 120, 26, 'rgba(255,244,200,', 0.1); }
    // the pit: crash mats, a long way down
    sky(560, 720, ['#141a28', '#0c0f18'], 165, 1115); for (let i = 0; i < 15; i++) { const x = 180 + i * 64, y = 646 + Math.sin(t * 1.4 + i * 1.9) * 3; quiet(() => { wobRect(x, y, 58, 40, 300 + i, 1.5); fillStroke(i % 2 ? '#4a8fd1' : '#3f7ab8', 4); }); }
    });
    for (const s of m.splash) { const k = (t - s.at) / 0.5; if (k < 1) { ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - k)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(165 + s.x, 646, 20 + k * 60, 6 + k * 10, 0, 0, 7); ctx.stroke(); } } m.splash = m.splash.filter((s) => t - s.at < 0.5);
    // the director, on his crates, where he can see everything
    quiet(() => { wobRect(1150, 566, 104, 44, 81, 1.5); fillStroke('#c98a4a', 4); wobRect(1162, 610, 84, 40, 82, 1.5); fillStroke('#b07a3e', 4); }); txt('DIRECTOR', 1202, 594, 12, INK, 'center'); drawHosto(1202, 520, 44, build || d.phase === 'tally');
    still('rafters', '', 0, 0, 1280, SETS.RAFT + 24, () => {
    ctx.fillStyle = '#17121f'; ctx.fillRect(0, 0, 1280, 132);
    // the rafters: a catwalk right across
    quiet(() => { ctx.strokeStyle = '#3a3050'; ctx.lineWidth = 5; for (let x = 190; x <= 1100; x += 70) { ctx.beginPath(); ctx.moveTo(x, 132); ctx.lineTo(x, SETS.RAFT); ctx.stroke(); } ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(180, SETS.RAFT - 26); ctx.lineTo(1110, SETS.RAFT - 26); ctx.stroke(); wobRect(180, SETS.RAFT, 930, 10, 40, 1); fillStroke('#6a5a48', 4); });
    });
  });
  marquee('SET BUILDERS', '#c98a4a', d.lobby ? '' : `ROUND ${d.round + 1} OF ${d.rounds}`);
  // scaffold: poles down into the pit, then the planks
  still('scaffold', d.traps.filter((tr) => tr.kind === 2 && tr.gone).map((tr) => `${tr.x},${tr.y}`).join(), -OX, 130, 1280, 540, () => {
  for (const [i, q] of LEVEL.PLATS.entries()) quiet(() => { ctx.strokeStyle = '#4a4458'; ctx.lineWidth = 6; for (const x of [q[0] + 14, q[2] - 14]) { ctx.beginPath(); ctx.moveTo(x, q[1] + 12); ctx.lineTo(x, 660); ctx.stroke(); } ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(q[0] + 14, q[1] + 16); ctx.lineTo(q[2] - 14, Math.min(660, q[1] + 70)); ctx.moveTo(q[2] - 14, q[1] + 16); ctx.lineTo(q[0] + 14, Math.min(660, q[1] + 70)); ctx.stroke(); });
  for (const [i, q] of LEVEL.PLATS.entries()) quiet(() => { const holes = d.traps.filter((tr) => tr.kind === 2 && tr.gone && tr.y === q[1] && tr.x > q[0] && tr.x < q[2]).sort((a, b) => a.x - b.x); let x0 = q[0];
    for (const h of [...holes, null]) { const x1 = h ? h.x - 30 : q[2]; if (x1 - x0 > 4) { wobRect(x0, q[1], x1 - x0, 14, 50 + i * 7 + x0, 1.2); fillStroke('#d9a05a', 4); ctx.strokeStyle = 'rgba(42,22,12,.3)'; ctx.lineWidth = 2; for (let x = x0 + 40; x < x1 - 6; x += 44) { ctx.beginPath(); ctx.moveTo(x, q[1] + 2); ctx.lineTo(x, q[1] + 12); ctx.stroke(); } } if (h) x0 = h.x + 30; } });
  });
  // the start mark and the flag
  quiet(() => { wobRect(LEVEL.START - 34, 554, 68, 20, 70, 1); fillStroke('#17121f', 3); }); txt('START', LEVEL.START, 569, 12, '#fff4d6', 'center');
  quiet(() => { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(LEVEL.FINISH + 14, 540); ctx.lineTo(LEVEL.FINISH + 14, 446); ctx.stroke(); ctx.beginPath(); ctx.moveTo(LEVEL.FINISH + 14, 448); for (let i = 1; i <= 6; i++) ctx.lineTo(LEVEL.FINISH + 14 - i * 8, 448 + Math.sin(t * 6 + i * 0.9) * 3 + (i === 6 ? 16 : 0)); ctx.lineTo(LEVEL.FINISH + 14, 480); ctx.closePath(); fillStroke('#e8553a', 4); });
  // the traps. This round's stay under a dust sheet until everyone has built
  for (const tr of d.traps) { if (build && tr.round === d.round && tr.by != null) { sheet(tr.x, tr.y, tr.id); continue; } quiet(() => drawTrap(ctx, tr.kind, tr.x, tr.y, 1, t + tr.id, tr.kind === 2 ? tr.gone : tr.on)); if (tr.kind === 2 && tr.on && !tr.gone) { ctx.strokeStyle = '#ff9a8a'; ctx.lineWidth = 3; ctx.strokeRect(tr.x - 30 + Math.sin(t * 60) * 2, tr.y, 60, 14); } }
  for (const b of d.balls) quiet(() => { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x + 14, b.y - 5); ctx.lineTo(b.x + 40, b.y - 5); ctx.moveTo(b.x + 14, b.y + 5); ctx.lineTo(b.x + 34, b.y + 5); ctx.stroke(); ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, 7); fillStroke('#2a2433', 4); ctx.beginPath(); ctx.arc(b.x - 3, b.y - 4, 3, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(); });
  // runners, back to front by who is ahead
  const tags = ps.length <= 4, shown = [];
  for (const p of ps.slice().sort((a, b) => d.pl[a.id].x - d.pl[b.id].x)) { const s = d.pl[p.id]; if (s.raft || (s.out && !d.lobby)) continue; if (d.phase === 'tally' && !s.fin) continue;
    const air = !s.on && running; ctx.fillStyle = 'rgba(0,0,0,.25)'; if (s.on) { ctx.beginPath(); ctx.ellipse(s.x, s.y + 2, 18, 5, 0, 0, 7); ctx.fill(); }
    actor('sb' + p.id, s.x, s.y, 44, p.char, { mood: s.stun > 0 ? 'dizzy' : air && s.vy > 260 ? 'shock' : build ? '' : s.fin ? 'cheer' : '', look: [s.f, air ? clamp(s.vy / 600, -1, 1) : 0], vz: air ? s.vy : 0, still: !running });
    if (tags) { let up = 0; while (shown.some((q) => Math.abs(q[0] - s.x) < 84 && Math.abs(q[1] - (s.y - 64 - up)) < 17)) up += 18; shown.push([s.x, s.y - 64 - up]); tagAt(p.name, s.x, s.y - 64 - up, 12, PAPER, INK); } } // names stack up when runners bunch
  // up in the rafters: whoever is out or home, with a sandbag ready
  for (const p of ps) { const s = d.pl[p.id]; if (!s.raft || d.phase === 'build') continue; actor('sr' + p.id, s.hx, SETS.RAFT, 36, p.char, { mood: s.fin ? 'cheer' : '', look: [0, 1] }); if (s.cd <= 0 && running) sandbag(s.hx, SETS.RAFT + 26, 0.9); if (running) { ctx.strokeStyle = col(p); ctx.globalAlpha = 0.5; ctx.lineWidth = 3; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(s.hx, SETS.RAFT + 44); ctx.lineTo(s.hx, 404); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; } }
  for (const b of d.bags) sandbag(b.x, b.y, 1);
  drawFx();
  if (build) { wobText(d.lobby ? 'TRY A TRAP' : 'BUILD!', 475, 276, 58, '#ffe08a', 9, 3); txt('ONE TRAP EACH, ON YOUR PHONE', 475, 310, 18, '#fff4d6', 'center', 4); const k = ps.filter((p) => d.placedBy[p.id]).length; txt(`${k} OF ${ps.length} IN`, 475, 336, 16, '#7dff8a', 'center', 4); }
  if ((build || d.phase === 'ready') && !d.lobby) txt('A TRAP THAT DROPS A RIVAL: +2 FOR ITS BUILDER', 475, 160, 14, '#fff4d6', 'center', 4); // only while the rafters are empty
  tower(d, ps); full(() => clock(d, 82, 122)); drawSlam();
}
export const DRAW11 = { sets: drawSets };

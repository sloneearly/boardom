// How the games in fpgames3.js look on the TV. The room from above on the left, as in the other first-person games.
import * as OPS from './ops.js?v=12271139';
import { DOLLY, MONSTER, FINGERS, QUIET } from './fpgames3.js?v=12271139';
import { plan, body, prop, feedLine, glide } from './tv_fp.js?v=12271139';
import { TEAM_COL } from './phone_fp.js?v=12271139';
import { puppet, ctx, t, INK, PAPER, wobRect, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, panel, charById } from './draw.js?v=12271139';
import { events, spark, pop, pow, drawFx, slam, drawSlam, glow, shake, clamp, tagAt } from './show.js?v=12271139';
const roster = (ps, title, y, val, col) => { const step = Math.min(34, 250 / Math.max(1, ps.length)); panel(704, y, 216, ps.length * step + 44, PAPER, 6); txt(title, 812, y + 18, 16, '#8e4a24', 'center'); ps.forEach((p, i) => { const yy = y + 46 + i * step; quiet(() => drawBlob(726, yy + 10, Math.min(26, step * 0.7), p.char, {})); txtFit(p.name, 746, yy, 120, 15, col ? col(p) : INK); txt(String(val(p)), 908, yy, 18, '#8e4a24', 'right'); }); };

// ---------------------------------------------------------------- ROLL CAMERA
function drawDolly(d, ps) {
  if (!d.pl) return; let M; const side = (p) => (d.teams[0].includes(p.id) ? 0 : 1);
  quiet(() => {
    M = plan();
    const [x0, x1, y] = d.track; ctx.strokeStyle = '#6a5a8a'; ctx.lineWidth = 5; for (const dy of [-0.22, 0.22]) { ctx.beginPath(); ctx.moveTo(M.X(x0), M.Y(y + dy)); ctx.lineTo(M.X(x1), M.Y(y + dy)); ctx.stroke(); } for (let x = x0; x <= x1; x += 0.5) { ctx.fillStyle = '#8a7aaa'; ctx.fillRect(M.X(x) - 2, M.Y(y - 0.32), 4, M.CS * 0.64); }
    for (const k of DOLLY.CHECK) { const cx = M.X(d.push ? x1 - (x1 - x0) * k : x0 + (x1 - x0) * k); ctx.fillStyle = '#ffd23a'; ctx.fillRect(cx - 3, M.Y(y - 0.6), 6, M.CS * 1.2); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(cx - 3, M.Y(y - 0.6), 6, M.CS * 1.2); }
    const ex = M.X(d.push ? x0 : x1), ey = M.Y(y); glow(ex, ey, M.CS * 1.4, 'rgba(255,224,90,.9)', 0.4); tagAt('STAGE', ex, ey - M.CS, 11, '#ffe08a');
    ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y).forEach((p) => { const s = d.pl[p.id]; if (d.now - s.shotAt < 160) { const r = OPS.ray(s.x, s.y, s.a); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(M.X(s.x), M.Y(s.y)); ctx.lineTo(M.X(s.x + Math.cos(s.a) * Math.min(r.d, OPS.RANGE)), M.Y(s.y + Math.sin(s.a) * Math.min(r.d, OPS.RANGE))); ctx.stroke(); } body(p, s, M, { ring: TEAM_COL[side(p)], hp: true, now: d.now }); });
    // the dolly: a camera on a cart. It shakes when it is blocked
    const dx = M.X(d.dx) + (d.blocked ? Math.sin(t * 40) * 2 : 0), dy = M.Y(d.dy); wobRect(dx - M.CS * 0.5, dy - M.CS * 0.3, M.CS, M.CS * 0.6, 760, 1); fillStroke('#3a3050', 4); ctx.beginPath(); ctx.arc(dx + (d.push ? -1 : 1) * M.CS * 0.3, dy, M.CS * 0.2, 0, 7); fillStroke('#9ad6ff', 3); ctx.beginPath(); ctx.arc(dx - (d.push ? -1 : 1) * M.CS * 0.2, dy - M.CS * 0.32, 4, 0, 7); ctx.fillStyle = Math.floor(t * 3) % 2 ? '#ff3a3a' : '#5a1a1a'; ctx.fill();
    tagAt(d.blocked ? 'BLOCKED' : d.by ? `${d.by} PUSHING` : 'STOPPED', dx, dy - M.CS * 0.7, 11, d.blocked ? '#ff9a8a' : d.by ? '#7dff8a' : '#fff4d6');
  });
  events(d, {
    check(e) { slam('CHECKPOINT', { size: 54, color: '#ffe08a', y: 170, life: 1.1, sub: '+10 seconds' }); },
    home(e) { slam('IT IS IN!', { size: 70, color: '#7dff8a', y: 170, life: 1.6 }); spark('confetti', M.X(d.dx), M.Y(d.dy), 40, { speed: 440, life: 1.3 }); shake(0.4); },
    splat(e) { pow(M.X(e.x), M.Y(e.y), 44, '#ff8a3a', ''); },
    half() { },
  });
  if (d.over && !d.lobby) wobText('OVERTIME', 361, 160, 40, '#ff5a3a', 9, 3, 600);
  panel(704, 136, 216, 170, PAPER, 5); txt(d.lobby ? 'WARM UP' : `HALF ${d.half + 1} OF 2`, 812, 154, 16, '#8e4a24', 'center');
  [0, 1].forEach((k) => { const y = 184 + k * 56, v = d.lobby ? (k === d.push ? d.prog : 0) : k === d.half ? d.prog : d.best[k]; txt(k ? 'BLUE' : 'RED', 716, y, 15, TEAM_COL[k]); quiet(() => { wobRect(716, y + 10, 190, 20, 770 + k, 1); fillStroke('#17121f', 3); }); ctx.fillStyle = TEAM_COL[k]; ctx.fillRect(719, y + 13, 184 * clamp(v), 14); txt(Math.round(v * 100) + '%', 906, y, 15, INK, 'right'); if (k === d.push && !d.lobby) txt('PUSHING', 812, y, 12, '#8e4a24', 'center'); });
  roster(ps, 'SPLATS', 318, (p) => d.pl[p.id].k || 0, (p) => TEAM_COL[side(p)]);
  drawFx(); feedLine(d); drawSlam();
}

// ---------------------------------------------------------------- MONSTER MOVIE
function drawMonster(d, ps) {
  if (!d.pl) return; let M; const it = ps.find((p) => p.id === d.it), G = d.pl[d.it];
  quiet(() => {
    M = plan();
    // little buildings painted on the floor: it is a model city
    for (let i = 0; i < 26; i++) { const c = OPS.openCells[(i * 7) % OPS.openCells.length]; ctx.fillStyle = 'rgba(60,80,60,.12)'; ctx.fillRect(M.X(c[0] + 0.2), M.Y(c[1] + 0.2), M.CS * 0.6, M.CS * 0.6); }
    if (d.stomp) { const k = clamp(1 - (d.stomp.at - d.now) / MONSTER.WIND), x = M.X(d.stomp.x), y = M.Y(d.stomp.y); ctx.fillStyle = `rgba(20,10,10,${0.2 + 0.4 * k})`; ctx.beginPath(); ctx.arc(x, y, MONSTER.STOMP_R * M.CS * (0.4 + 0.6 * k), 0, 7); ctx.fill(); ctx.strokeStyle = '#d9463b'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(x, y, MONSTER.STOMP_R * M.CS, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    ps.slice().sort((a, b) => d.pl[a.id].y - d.pl[b.id].y).forEach((p) => { const s = d.pl[p.id]; if (p.id === d.it) return; if (s.dead > 0) { const g = glide(p.id, s); ctx.save(); ctx.translate(M.X(g.x), M.Y(g.y)); ctx.scale(1.3, 0.35); drawBlob(0, 14, M.CS * 0.8, p.char, { mood: 'ko' }); ctx.restore(); return; }
      if (d.now - s.shotAt < 160) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(M.X(s.x), M.Y(s.y)); ctx.lineTo(M.X(s.x + Math.cos(s.a) * 5), M.Y(s.y + Math.sin(s.a) * 5)); ctx.stroke(); } body(p, s, M, { ring: '#fff4d6' }); });
    // the monster, big, with a mark on its back where it is soft
    const g = glide(d.it, G), x = M.X(g.x), y = M.Y(g.y), bob = d.breath > 0 ? Math.sin(t * 12) * 3 : 0; ctx.fillStyle = 'rgba(20,10,10,.25)'; ctx.beginPath(); ctx.ellipse(x, y + M.CS * 0.5, M.CS * 0.9, M.CS * 0.4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, M.CS * 1.1, G.a + Math.PI - 0.9, G.a + Math.PI + 0.9); ctx.stroke(); ctx.strokeStyle = '#d9463b'; ctx.beginPath(); ctx.arc(x, y, M.CS * 1.1, G.a - 1.2, G.a + 1.2); ctx.stroke();
    prop(MONSTER.LOOK, x, y + M.CS * 0.7 + bob, M.CS * 2.2); if (d.breath > 0) tagAt('OUT OF BREATH', x, y - M.CS * 1.6, 12, '#9ad6ff');
  });
  events(d, {
    stomp(e) { pow(M.X(e.x), M.Y(e.y), 130, '#ffe08a', 'STOMP'); shake(0.7); spark('dust', M.X(e.x), M.Y(e.y), 18, { speed: 220, size: 11, life: 0.9 }); },
    weak(e) { pow(M.X(e.x), M.Y(e.y) - 20, 50, '#7dff8a', ''); },
    clang(e) { pop('CLANG', M.X(e.x), M.Y(e.y) - 50, { size: 15, color: '#cdb8ee', life: 0.6 }); },
    broke(e) { slam(MONSTER.SPOTS[e.i] + ' BROKEN', { size: 54, color: '#7dff8a', y: 170, life: 1.3 }); shake(0.4); },
    end(e) { slam(e.won ? 'CUT! ARMY WINS' : 'THE MONSTER WINS', { size: 64, color: e.won ? '#7dff8a' : '#ff5a3a', y: 300, life: 2.4 }); },
    wind() { }, breath() { },
  });
  panel(704, 136, 216, 190, PAPER, 5); txt('IN THE SUIT', 812, 154, 16, '#2f6a2f', 'center'); if (it) { quiet(() => drawBlob(736, 200, 40, it.char, {})); txtFit(it.name, 764, 186, 146, 18, INK); }
  MONSTER.SPOTS.forEach((nm, i) => { const y = 226 + i * 30, left = d.spots[i]; txt(nm, 716, y, 13, left > 0 ? INK : '#9a9aa6'); quiet(() => { for (let k = 0; k < d.HITS; k++) { wobRect(820 + k * (84 / d.HITS), y - 8, 84 / d.HITS - 4, 16, 780 + i * 9 + k, 1); fillStroke(k < left ? '#d9463b' : '#c9c4d6', 2.5); } }); });
  txtFit(d.lobby ? 'WARM UP' : 'SHOOT IT IN THE BACK', 812, 312, 196, 17, '#2f6a2f', 'center');
  roster(ps.filter((p) => p.id !== d.it), 'THE ARMY', 338, (p) => d.hits[p.id] || 0);
  drawFx(); feedLine(d); drawSlam();
}

// ---------------------------------------------------------------- LIGHT FINGERS
function drawFingers(d, ps) {
  if (!d.pl) return; let M;
  quiet(() => {
    M = plan(); const list = [];
    for (let i = 0; i < 5; i++) { const c = OPS.openCells[(i * 23 + 11) % OPS.openCells.length]; glow(M.X(c[0] + 0.5), M.Y(c[1] + 0.5), M.CS * 2, 'rgba(255,224,138,.9)', d.dim ? 0.08 : 0.2); }
    // everybody from the ceiling looks the same: a top hat and a mask. A name only comes up when somebody is caught
    const hat = (k) => { ctx.beginPath(); ctx.ellipse(0, 0, k * 0.34, k * 0.34, 0, 0, 7); fillStroke('#3a3050', 3); ctx.beginPath(); ctx.arc(0, 0, k * 0.2, 0, 7); fillStroke('#17121f', 2.5); ctx.strokeStyle = '#d9463b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, k * 0.2, 0, 7); ctx.stroke(); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(k * 0.42, 0); ctx.stroke(); };
    const guest = (x, y, a, lifting) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); if (!puppet('guest', M.CS, -0.5, -0.5, 1, 1, hat)) hat(M.CS); ctx.restore(); if (lifting) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, M.CS * (0.5 + 0.1 * Math.sin(t * 20)), 0, 7); ctx.stroke(); } };
    for (const g of d.guests) if (!g.gone) list.push([g.y, () => guest(M.X(g.x), M.Y(g.y), g.a, false)]);
    for (const g of d.guards) list.push([g.y, () => { const x = M.X(g.x), y = M.Y(g.y); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, M.CS * 3.2, g.a - 0.5, g.a + 0.5); ctx.closePath(); ctx.fillStyle = 'rgba(255,90,58,.25)'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, M.CS * 0.36, 0, 7); fillStroke('#4a6fd1', 3); tagAt('GUARD', x, y - M.CS * 0.7, 9, '#9ad6ff'); }]);
    ps.forEach((p) => { const s = d.pl[p.id], gq = glide(p.id, s); list.push([s.y, () => { guest(M.X(gq.x), M.Y(gq.y), s.a, !!s.lift && d.lobby); if (d.lobby) tagAt(p.name, M.X(gq.x), M.Y(gq.y) - M.CS * 0.75, 11, '#ffe08a'); if (s.cuff > 0) { quiet(() => drawBlob(M.X(gq.x), M.Y(gq.y) + M.CS * 0.4, M.CS * 0.8, p.char, { mood: 'sad' })); tagAt(p.name + ' IN CUFFS', M.X(gq.x), M.Y(gq.y) - M.CS * 0.8, 10, '#ff9a8a'); } }]); });
    list.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]());
    if (d.dim) { ctx.fillStyle = 'rgba(8,4,20,.5)'; ctx.fillRect(M.X(0), M.Y(0), M.CS * OPS.MW, M.CS * OPS.MH); }
  });
  events(d, {
    bust(e) { pow(M.X(e.x), M.Y(e.y), 80, '#ff5a3a', 'CAUGHT'); shake(0.35); const p = ps.find((q) => q.id === e.pid); slam('CAUGHT!', { size: 60, color: '#ff5a3a', y: 170, life: 1.4, sub: p ? `${p.name} drops ${e.had}` : '' }); spark('coin', M.X(e.x), M.Y(e.y), e.had * 3 + 4, { speed: 260, life: 0.9 }); },
    wrong(e) { pop('WRONG CALL', M.X(e.x), M.Y(e.y) - 40, { size: 16, color: '#ff9a8a', life: 1 }); },
    lift(e) { }, guard() { }, dim() { slam('LIGHTS DOWN', { size: 50, color: '#cdb8ee', y: 170, life: 1.2 }); },
  });
  panel(704, 136, 216, 74, PAPER, 5); txt(d.lobby ? 'WARM UP' : 'THE GALA', 812, 154, 16, '#5a3fa8', 'center'); txtFit('YOU ARE ON YOUR PHONE', 812, 184, 196, 17, INK, 'center');
  roster(ps, 'WALLETS', 222, (p) => d.pts[p.id] || 0);
  drawFx(); feedLine(d); drawSlam();
}

// ---------------------------------------------------------------- QUIET ON SET
function drawQuiet(d, ps) {
  if (!d.pl) return; let M; const it = ps.find((p) => p.id === d.it);
  quiet(() => {
    M = plan(); const hw = OPS.MW / 2, hh = OPS.MH / 2, zr = (z) => [M.X(z % 2 ? hw : 0), M.Y(z > 1 ? hh : 0), M.CS * hw, M.CS * hh];
    const dx = M.X(d.desk[0]), dy = M.Y(d.desk[1]); wobRect(dx - M.CS * 0.5, dy - M.CS * 0.3, M.CS, M.CS * 0.6, 790, 1); fillStroke('#8a5a3a', 4); wobRect(dx - 9, dy - 12, 18, 22, 791, 1); fillStroke('#fffaf0', 2.5);
    const ox = M.X(d.door[0]), oy = M.Y(d.door[1]); wobRect(ox - M.CS * 0.6, oy - M.CS * 0.9, M.CS * 0.3, M.CS * 1.8, 792, 1); fillStroke('#5bb04a', 3);
    // the TV is the broadcast: only who is in the live shot is on it. In the warm-up everybody is
    ps.forEach((p) => { if (p.id === d.it) return; const s = d.pl[p.id], z = (s.x < hw ? 0 : 1) + (s.y < hh ? 0 : 2); if (d.lobby || z === d.live) body(p, s, M, { ring: d.now - (s.mv || -9999) < 260 ? '#ff9a8a' : '#fff4d6' }); });
    for (let z = 0; z < 4; z++) { const [x, y, w, h] = zr(z), live = d.live === z, warm = d.warm === z;
      if (!live && !d.lobby) { ctx.fillStyle = 'rgba(10,6,20,.78)'; ctx.fillRect(x, y, w, h); }
      ctx.strokeStyle = live ? '#ff3a3a' : warm ? '#ffb05a' : 'rgba(255,255,255,.25)'; ctx.lineWidth = live ? 6 : 3; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
      const cx = x + (z % 2 ? w - 34 : 34), cy = y + (z > 1 ? h - 28 : 28); wobRect(cx - 18, cy - 12, 36, 24, 800 + z, 1); fillStroke('#17121f', 3); ctx.beginPath(); ctx.arc(cx + 10, cy - 4, 5, 0, 7); ctx.fillStyle = live ? '#ff3a3a' : warm && Math.sin(t * 24) > 0 ? '#ff3a3a' : '#4a2020'; ctx.fill(); ctx.font = '12px VCR, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4d6'; ctx.fillText(String(z + 1), cx - 5, cy + 5);
      if (live) tagAt('LIVE', cx, cy + (z > 1 ? -26 : 26), 12, '#ffe08a', '#d9463b'); }
    tagAt('SCRIPT', dx, dy - M.CS * 0.7, 11, '#ffe08a'); tagAt('DOOR', ox + 14, oy - M.CS * 1.2, 10);
  });
  events(d, {
    fired(e) { const p = ps.find((q) => q.id === e.pid); slam("YOU'RE FIRED", { size: 60, color: '#ff5a3a', y: 170, life: 1.2, sub: p ? p.name : '' }); shake(0.3); },
    script(e) { const p = ps.find((q) => q.id === e.pid); slam('GOT THE SCRIPT', { size: 56, color: '#7dff8a', y: 170, life: 1.8, sub: p ? p.name : '' }); spark('confetti', M.X(d.desk[0]), M.Y(d.desk[1]), 40, { speed: 440, life: 1.3 }); },
    kept() { slam('THE DIRECTOR KEEPS IT', { size: 48, color: '#ffe08a', y: 170, life: 1.8 }); },
    live() { }, warm() { },
  });
  panel(704, 136, 216, 108, PAPER, 5); txt('DIRECTOR', 812, 154, 16, '#8e4a24', 'center'); if (it) { quiet(() => drawBlob(736, 204, 40, it.char, {})); txtFit(it.name, 764, 190, 146, 18, INK); } txt(d.lobby ? 'WARM UP' : `ROUND ${d.round + 1} OF ${d.rounds}`, 764, 222, 14, '#8e4a24');
  roster(ps, 'POINTS', 256, (p) => d.pts[p.id] || 0, (p) => (p.id === d.it ? '#d9463b' : INK));
  drawFx(); feedLine(d); drawSlam();
}
// ---------------------------------------------------------------- RAT IN THE CASINO
// The TV must not give a Rat away, so it never shows where anybody is (except in the warm-up). It shows the floor,
// the chips, the bodies that have been found, who is still in, and the meetings.
function drawRat(d, ps) {
  if (!d.pl) return; let M;
  quiet(() => {
    M = plan();
    for (const c of d.chips) { glow(M.X(c.x), M.Y(c.y), M.CS * 0.6, 'rgba(255,224,138,.9)', 0.3); prop(15, M.X(c.x), M.Y(c.y) + M.CS * 0.36, M.CS * 0.95); }
    for (const b of d.bodies) if (b.found || d.lobby) prop(16, M.X(b.x), M.Y(b.y) + M.CS * 0.3, M.CS * 0.9);
    for (const r of d.rattles) { const k = (d.now - r.at) / 1500; if (k > 1 || k < 0) continue; ctx.strokeStyle = `rgba(255,224,138,${1 - k})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(M.X(r.x), M.Y(r.y), M.CS * (0.4 + k * 1.4), 0, 7); ctx.stroke(); }
    if (d.lobby) ps.forEach((p) => body(p, d.pl[p.id], M, { ring: '#fff4d6' }));
    else { ctx.fillStyle = `rgba(8,4,20,${0.25 + Math.min(0.4, d.meetings * 0.13)})`; ctx.fillRect(M.X(0), M.Y(0), M.CS * OPS.MW, M.CS * OPS.MH); for (let i = 0; i < 4; i++) glow(M.X(3 + i * 3.7), M.Y(2 + (i % 2) * 6), M.CS * 2.4, 'rgba(255,224,138,.9)', 0.16); }
  });
  events(d, {
    tag() { }, rattle(e) { pop('RATTLE', M.X(e.x), M.Y(e.y) - 20, { size: 14, color: '#ffe08a', life: 0.9 }); },
    meeting() { slam('BODY FOUND', { size: 76, color: '#ff5a3a', y: 200, life: 1.6 }); shake(0.5); },
    end() { const e = d.end; slam(e && e.win === 'rats' ? 'THE RATS WIN' : 'THE HOUSE WINS', { size: 70, color: e && e.win === 'rats' ? '#ff5a3a' : '#7dff8a', y: 200, life: 3.6 }); },
  });
  if (!d.lobby && !d.meet) txt('NOBODY IS ON THE CAMERAS. WATCH YOUR PHONE', 361, 160, 15, '#fff4d6', 'center', 4);
  panel(704, 136, 216, 96, PAPER, 5); txt(d.lobby ? 'WARM UP' : `${d.ratsN} ${d.ratsN === 1 ? 'RAT' : 'RATS'} AMONG YOU`, 812, 154, 15, '#8e4a24', 'center');
  quiet(() => { wobRect(718, 172, 188, 22, 810, 1); fillStroke('#17121f', 3); }); ctx.fillStyle = '#ffd23a'; ctx.fillRect(721, 175, 182 * clamp(d.bank / Math.max(1, d.target)), 16); txt(`CHIPS ${d.bank} OF ${d.target}`, 812, 214, 14, INK, 'center');
  const step = Math.min(34, 250 / ps.length); panel(704, 244, 216, ps.length * step + 44, PAPER, 6); txt('STILL IN', 812, 262, 16, '#8e4a24', 'center');
  ps.forEach((p, i) => { const y = 290 + i * step, how = d.outs[p.id], isRat = d.end && d.end.rats.includes(p.id); quiet(() => { ctx.globalAlpha = how ? 0.4 : 1; drawBlob(726, y + 10, Math.min(26, step * 0.7), p.char, { mood: how ? 'ko' : '' }); ctx.globalAlpha = 1; }); txtFit(p.name, 746, y, 96, 15, how ? '#9a9aa6' : INK); txtFit(isRat ? 'RAT!' : how === 'rat' ? 'A RAT' : how === 'clean' ? 'OUT' : how === 'tagged' ? 'TAGGED' : '', 908, y, 60, 12, isRat || how === 'rat' ? '#d9463b' : '#8e4a24', 'right'); });
  // a meeting takes the whole stage
  const mt = d.meet; if (mt) { const by = ps.find((p) => p.id === mt.by), dead = ps.find((p) => p.id === mt.body), out = ps.find((p) => p.id === mt.out);
    quiet(() => { ctx.fillStyle = 'rgba(18,10,36,.9)'; ctx.fillRect(30, 130, 664, 480); if (dead) { ctx.save(); ctx.translate(361, 330); ctx.scale(1.4, 0.45); drawBlob(0, 40, 150, dead.char, { mood: 'ko' }); ctx.restore(); } });
    wobText('MEETING', 361, 180, 54, '#ffe08a', 9, 2, 600); txtFit(`${by ? by.name : '?'} found ${dead ? dead.name : 'a body'}`, 361, 236, 600, 20, '#fff4d6', 'center');
    if (mt.phase === 'vote') { txt(`VOTES IN: ${mt.n} OF ${mt.of}`, 361, 470, 26, '#fff4d6', 'center', 4); txt('WHO IS THE RAT? VOTE ON YOUR PHONE', 361, 510, 16, '#cdb8ee', 'center'); }
    else { const rows = Object.entries(mt.tally || {}).sort((a, b) => b[1] - a[1]).slice(0, 5); rows.forEach(([id, v], i) => { const p = ps.find((q) => q.id === id); txtFit(`${p ? p.name : 'SKIP'}  ${v}`, 361, 420 + i * 24, 400, 18, '#fff4d6', 'center'); });
      wobText(out ? `${out.name} IS OUT` : 'NO DECISION', 361, 560, 40, out ? (mt.wasRat ? '#7dff8a' : '#ff9a8a') : '#cdb8ee', 8, 3, 620); if (out) txt(mt.wasRat ? 'AND WAS A RAT' : 'AND WAS NOT A RAT', 361, 596, 18, '#fff4d6', 'center', 3); } }
  drawFx(); if (!mt) feedLine(d); drawSlam();
}
export const FPDRAW3 = { dolly: drawDolly, monster: drawMonster, fingers: drawFingers, quiet: drawQuiet, rat: drawRat };

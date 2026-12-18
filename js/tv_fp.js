// How the first-person minigames (fpgames.js) look on the TV: the room from above, and a panel that says who is doing what.
// The phones have the close-up. The TV is where the whole room sees the story.
import * as OPS from './ops.js?v=12181344';
import { ctx, t, S, INK, PAPER, wobRect, fillStroke, panel, txt, txtFit, wobText, drawBlob, quiet } from './draw.js?v=12181344';
import { paintProp, TEAM_COL, drawScary, ghostSheet } from './phone_fp.js?v=12181344';
import { SOUPMAP } from './fpgames.js?v=12181344';
import { actor, react, spark, pop, pow, ring, slam, diff, rose, chg, lift, shake, glow } from './show.js?v=12181344';

const WALLC = { 1: '#8a5bd1', 2: '#e0b070', 3: '#d9463b', 4: '#3fb0a8', 5: '#ff8f7a', 6: '#7fa2f0', 7: '#5aa84f', 9: '#f0b429' };
const pics = {}, propPic = (k) => pics[k] || (pics[k] = (() => { const c = document.createElement('canvas'); c.width = 140; c.height = 170; paintProp(c.getContext('2d'), k); return c; })());
const seen = {};
// Bodies glide between the places the phones report. A body the TV moved (a respawn) jumps.
const glide = (id, s) => { const o = seen[id] || (seen[id] = { x: s.x, y: s.y }); if (Math.hypot(s.x - o.x, s.y - o.y) > 3) { o.x = s.x; o.y = s.y; } o.x += (s.x - o.x) * 0.3; o.y += (s.y - o.y) * 0.3; return o; };
// The floor plan, sized to fit the left of the stage. Returns how to turn a spot in the room into a spot on the screen.
function plan(bg) {
  const CS = Math.min(650 / OPS.MW, 452 / OPS.MH), x0 = 36 + (650 - CS * OPS.MW) / 2, y0 = 138 + (452 - CS * OPS.MH) / 2;
  lift(x0 - 6, y0 - 6, OPS.MW * CS + 12, OPS.MH * CS + 12);
  wobRect(x0 - 6, y0 - 6, OPS.MW * CS + 12, OPS.MH * CS + 12, 400, 2); fillStroke(bg, 5);
  for (let y = 0; y < OPS.MH; y++) for (let x = 0; x < OPS.MW; x++) {
    const raw = OPS.MAP[y].charCodeAt(x) - 48; if (!raw) continue;
    if (raw === 9 && OPS.doorsOpen()) { ctx.strokeStyle = 'rgba(42,22,12,.3)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.strokeRect(x0 + x * CS + 3, y0 + y * CS + 3, CS - 6, CS - 6); ctx.setLineDash([]); continue; }
    ctx.fillStyle = WALLC[raw] || WALLC[1]; ctx.fillRect(x0 + x * CS, y0 + y * CS, CS + 0.5, CS + 0.5);
    if (raw === 9) { ctx.fillStyle = 'rgba(42,22,12,.5)'; for (let i = 0; i < 3; i++) ctx.fillRect(x0 + x * CS, y0 + y * CS + (i * 2 + 1) * CS / 6, CS, CS / 6); }
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(x0 + x * CS, y0 + y * CS, CS, CS);
  }
  return { CS, X: (x) => x0 + x * CS, Y: (y) => y0 + y * CS };
}
const prop = (k, x, y, h) => ctx.drawImage(propPic(k), x - h * 0.41, y - h * 0.82, h * 0.82, h);
const feedLine = (d) => { const f = (d.feed || []).filter((x) => (d.now || 0) - x.at < 3500).slice(-1)[0]; if (f) txtFit(f.text, 361, 618, 620, 20, '#8e4a24', 'center'); };
// a blob seen from above, with a line for where it is looking
function body(p, s, M, o = {}) {
  const g = glide(p.id, s), x = M.X(g.x), y = M.Y(g.y), sz = Math.max(24, M.CS * 0.8);
  if (o.fx) { // the older games: the TV adds the knocks itself. The newer ones send their own
    if (rose('fpd' + p.id, s.dead > 0)) { pow(x, y, 76, '#d9463b'); spark('star', x, y - 10, 8, { speed: 280 }); shake(0.2); }
    if (rose('fph' + p.id, (o.now || 0) - s.hurtAt < 300) && !(s.dead > 0)) spark('star', x, y - 10, 4, { speed: 220, size: 6 });
    if (rose('fps' + p.id, (o.now || 0) - s.shotAt < 160) && !(s.dead > 0)) { const mx = x + Math.cos(s.a) * sz * 0.9, my = y + Math.sin(s.a) * sz * 0.9; pow(mx, my, 30, '#ffe08a'); }
  }
  if (s.dead > 0) { ctx.globalAlpha = 0.5; txt('X', x, y, 24, '#d9463b', 'center'); ctx.globalAlpha = 1; return [x, y]; }
  if (o.ring) { ctx.beginPath(); ctx.ellipse(x, y + sz * 0.3, sz * 0.52, sz * 0.24, 0, 0, 7); ctx.fillStyle = o.ring; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(s.a) * sz * 0.75, y + Math.sin(s.a) * sz * 0.75); ctx.stroke();
  ctx.globalAlpha = (ctx.globalAlpha || 1) * (s.inv > 0 ? 0.5 : 1); actor('fp:' + p.id, x, y + sz * 0.42, sz, p.char, { mood: (o.now || 0) - s.hurtAt < 300 ? 'shock' : o.mood || '', lean: 0.7 }); ctx.globalAlpha = 1;
  if (o.hp) { ctx.fillStyle = INK; ctx.fillRect(x - 15, y - sz * 0.75, 30, 6); ctx.fillStyle = s.hp > 40 ? '#5bb04a' : '#d9463b'; ctx.fillRect(x - 14, y - sz * 0.75 + 1, 28 * s.hp / 100, 4); }
  return [x, y];
}

// ---------------------------------------------------------------- CAPTURE THE SOUP
function drawCtf(d, ps) {
  const side = (p) => (d.teams && d.teams[0].includes(p.id) ? 0 : 1), now = d.now || 0;
  quiet(() => {
    const M = plan('#efe2c2');
    SOUPMAP.HOME.forEach((h, k) => { ctx.beginPath(); ctx.arc(M.X(h[0]), M.Y(h[1]), M.CS * 1.25, 0, 7); ctx.fillStyle = k ? 'rgba(74,111,209,.28)' : 'rgba(217,70,59,.28)'; ctx.fill(); });
    (d.soup || []).forEach((S, k) => { if (!S.by) { glow(M.X(S.x), M.Y(S.y), M.CS * (1.6 + 0.3 * Math.sin(t * 4 + k)), '#ffe08a', 0.5); prop(10 + k, M.X(S.x), M.Y(S.y) + M.CS * 0.3, M.CS * (S.home ? 1.6 : 1.3)); } });
    { const sc0 = d.score || [0, 0];
      for (const k of [0, 1]) if (diff('ctfsc' + k, sc0[k]) > 0) { const h = SOUPMAP.HOME[k]; slam((k ? 'BLUE' : 'RED') + ' SCORES!', { x: 361, y: 330, size: 64, color: TEAM_COL[k], life: 1.4, shake: 0.45 }); spark('confetti', M.X(h[0]), M.Y(h[1]), 44, { speed: 520 }); ring(M.X(h[0]), M.Y(h[1]), 140, TEAM_COL[k]); }
      if (rose('ctfdoor', !!d.doors) && !d.lobby) slam('SHUTTER OPEN', { x: 361, y: 330, size: 52, color: '#ffe08a', life: 1.1, shake: 0.25 });
      if (rose('ctfsud', !!d.sudden)) slam('NEXT SOUP WINS', { x: 361, y: 330, size: 50, color: '#ff5a4a', life: 1.4 }); }
    ps.forEach((p) => {
      const s = d.pl && d.pl[p.id]; if (!s) return;
      if (now - s.shotAt < 160 && !s.dead) { const g = glide(p.id, s), r = OPS.ray(g.x, g.y, s.a); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(M.X(g.x), M.Y(g.y)); ctx.lineTo(M.X(g.x + Math.cos(s.a) * Math.min(r.d, OPS.RANGE)), M.Y(g.y + Math.sin(s.a) * Math.min(r.d, OPS.RANGE))); ctx.stroke(); }
      const [x, y] = body(p, s, M, { ring: TEAM_COL[side(p)], hp: true, now, fx: true, mood: s.carry ? 'effort' : '' });
      if (rose('ctfc' + p.id, !!s.carry && !s.dead)) { ring(x, y, 60, '#ffe08a'); pop('GOT THE SOUP!', x, y - 54, { color: TEAM_COL[side(p)], size: 18, life: 1.1 }); spark('star', x, y - 20, 8, { speed: 260 }); }
      if (s.carry && !s.dead) prop(10 + (1 - side(p)), x, y - M.CS * 0.55 - Math.abs(Math.sin(t * 8)) * 4, M.CS * 1.1);
    });
  });
  // the score, what the shutter is doing, and who is on which team
  const sc = d.score || [0, 0], half = (d.duration || 1) / 2;
  panel(704, 136, 216, 96, PAPER, 5);
  txt(String(sc[0]), 762, 172, 44, TEAM_COL[0], 'center'); txt('-', 812, 170, 30, INK, 'center'); txt(String(sc[1]), 862, 172, 44, TEAM_COL[1], 'center');
  txtFit(d.lobby ? 'WARM UP' : d.sudden ? 'NEXT SOUP WINS' : d.doors ? 'SHUTTER OPEN' : `SHUTTER OPENS IN ${Math.max(1, Math.ceil(((d.left || 0) - half) / 1000))}`, 812, 212, 196, 15, '#8e4a24', 'center');
  [0, 1].forEach((k) => {
    const team = ps.filter((p) => side(p) === k), y0 = 244 + k * 172, step = Math.min(36, 124 / Math.max(1, team.length));
    panel(704, y0, 216, 162, PAPER, 6 + k);
    txt(k ? 'BLUE' : 'RED', 812, y0 + 18, 18, TEAM_COL[k], 'center');
    team.forEach((p, i) => { const y = y0 + 44 + i * step, s = (d.pl && d.pl[p.id]) || {}; drawBlob(726, y + 10, Math.min(26, step * 0.7), p.char, { mood: s.dead > 0 ? 'sad' : '' }); txtFit(p.name, 746, y, 126, 15, s.dead > 0 ? '#9a7a60' : INK); txt(String(s.k || 0), 908, y, 17, '#8e4a24', 'right'); });
  });
  feedLine(d);
}

// ---------------------------------------------------------------- PROPS DEPARTMENT
// The TV never says which props are people. But it shows the whole floor, and a prop that walks is a prop that lies.
function drawProps(d, ps) {
  const role = d.role || {}, now = d.now || 0, hide = d.phase === 'hide';
  quiet(() => {
    const M = plan('#e9d9b4'), list = [];
    (d.things || []).forEach((th, ti) => { if (rose('prg' + ti, !!th.gone) && !d.lobby) { spark('other', M.X(th.x), M.Y(th.y), 10, { color: '#c9965a', speed: 280, size: 9 }); pop('JUST A PROP', M.X(th.x), M.Y(th.y) - 34, { color: '#8e4a24', size: 15, life: 0.9 }); } });
    if (rose('prseek', d.phase !== 'hide') && !d.lobby && !d.msg) slam('READY OR NOT', { x: 361, y: 330, size: 54, color: '#ffe08a', life: 1.1, shake: 0.25 });
    (d.things || []).forEach((th) => { if (!th.gone) list.push([th.y, () => prop(th.k, M.X(th.x), M.Y(th.y) + M.CS * 0.3, M.CS * 0.95)]); });
    ps.forEach((p) => {
      const s = d.pl && d.pl[p.id]; if (!s) return;
      if (role[p.id] === 'hide') { const g = glide(p.id, s), wig = s.glow > 0 ? Math.sin(t * 40) * 5 : 0; list.push([g.y, () => { prop(s.look, M.X(g.x) + wig, M.Y(g.y) + M.CS * 0.3, M.CS * 0.95); if (s.glow > 0) txt('!', M.X(g.x), M.Y(g.y) - M.CS * 0.7, 26, '#d9463b', 'center', 4); }]); }
      else list.push([s.y, () => {
        const g = glide(p.id, s);
        if (!hide) { ctx.beginPath(); ctx.moveTo(M.X(g.x), M.Y(g.y)); ctx.arc(M.X(g.x), M.Y(g.y), M.CS * 3.2, s.a - 0.5, s.a + 0.5); ctx.closePath(); ctx.fillStyle = 'rgba(255,224,138,.35)'; ctx.fill(); }
        if (now - s.shotAt < 160) { const r = OPS.ray(g.x, g.y, s.a); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(M.X(g.x), M.Y(g.y)); ctx.lineTo(M.X(g.x + Math.cos(s.a) * Math.min(r.d, OPS.RANGE)), M.Y(g.y + Math.sin(s.a) * Math.min(r.d, OPS.RANGE))); ctx.stroke(); }
        if (p.id !== d.seeker && rose('prf' + p.id, role[p.id] === 'seek') && !d.lobby) { pow(M.X(g.x), M.Y(g.y), 90, '#ffe08a', 'FOUND'); spark('star', M.X(g.x), M.Y(g.y), 10, { speed: 300 }); shake(0.25); }
        body(p, s, M, { ring: p.id === d.seeker ? '#ffe08a' : '#fff4d6', fx: true, now });
      }]);
    });
    list.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]());
  });
  if (hide) wobText(`HIDE!  ${Math.ceil((d.hideLeft || 0) / 1000)}`, 361, 160, 40, '#d9463b', 9, 3, 600);
  const boss = ps.find((p) => p.id === d.seeker), hiding = ps.filter((p) => role[p.id] === 'hide').length, found = ps.filter((p) => p.id !== d.seeker && role[p.id] === 'seek');
  if (d.msg) wobText(d.msg, 361, 360, 54, '#d9463b', 9, 3, 600); // between rounds
  panel(704, 136, 216, 108, PAPER, 5);
  txt('SEEKER', 812, 154, 16, '#8e4a24', 'center');
  if (boss) { drawBlob(736, 204, 40, boss.char, {}); txtFit(boss.name, 764, 190, 146, 18, INK); }
  if (d.rounds > 1) txt(`ROUND ${d.round || 1} OF ${d.rounds}`, 764, 222, 14, '#8e4a24');
  panel(704, 256, 216, 74, PAPER, 6);
  txt(d.lobby ? 'WARM UP' : 'STILL HIDING', 812, 276, 16, '#8e4a24', 'center');
  txt(d.lobby ? '' : `${hiding} of ${d.total || 0}`, 812, 306, 28, hiding ? '#2faa4a' : '#d9463b', 'center');
  if (found.length) {
    const step = Math.min(34, 190 / found.length);
    panel(704, 342, 216, found.length * step + 44, PAPER, 7);
    txt('FOUND', 812, 360, 16, '#d9463b', 'center');
    found.forEach((p, i) => { const y = 388 + i * step; drawBlob(726, y + 10, Math.min(26, step * 0.7), p.char, { mood: 'sad' }); txtFit(p.name, 746, y, 160, 15, INK); });
  }
  feedLine(d);
}

// ---------------------------------------------------------------- CATCH THE INTERN
// Playtest 3: the TV never shows where the Intern is (only in the warm-up, and in a flash when somebody tags them).
// The clues are on the hunters' phones. The TV shows the hunters, the cards, and when a ping goes out.
function drawIntern(d, ps) {
  const it = ps.find((p) => p.id === d.it), now = d.now || 0, tagged = now - (d.tagAt == null ? -1e9 : d.tagAt) < 900, show = d.lobby || tagged;
  quiet(() => {
    const M = plan('#d8c690');
    ps.forEach((p) => {
      const s = d.pl && d.pl[p.id]; if (!s) return;
      if (p.id !== d.it) { body(p, s, M, { ring: d.freeze > 0 ? '#c9b9a0' : '#fff4d6', mood: d.freeze > 0 ? 'dizzy' : '' }); return; }
      if (rose('intag', tagged) && !d.lobby) { const g0 = glide(p.id, s); pow(M.X(g0.x), M.Y(g0.y), 110, '#ffe08a', 'TAG'); spark('star', M.X(g0.x), M.Y(g0.y), 12, { speed: 340 }); shake(0.3); }
      if (!show) return;
      const g = glide(p.id, s), x = M.X(g.x), y = M.Y(g.y);
      ctx.strokeStyle = '#d9463b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, M.CS * (0.9 + 0.25 * Math.sin(t * 9)), 0, 7); ctx.stroke();
      body(p, s, M, { ring: '#ffe08a' });
    });
    if (rose('inping', d.reveal > 0) && !d.lobby) { for (const r of [120, 240, 380]) ring(M.X(OPS.MW / 2), M.Y(OPS.MH / 2), r, '#ffe08a', 0.7); shake(0.15); }
    if (d.reveal > 0 && !d.lobby) { ctx.fillStyle = 'rgba(255,224,138,.12)'; ctx.fillRect(M.X(0), M.Y(0), M.CS * OPS.MW, M.CS * OPS.MH); }
  });
  if (d.reveal > 0 && !d.lobby) wobText('PING! LOOK AT YOUR PHONE', 361, 160, 34, '#d9463b', 9, 3, 620);
  else if (tagged && !d.lobby) wobText('TAGGED!', 361, 160, 40, '#d9463b', 9, 3, 600);
  panel(704, 136, 216, 150, PAPER, 5);
  txt('THE INTERN', 812, 154, 16, '#8e4a24', 'center');
  if (it) { drawBlob(736, 204, 40, it.char, {}); txtFit(it.name, 764, 190, 146, 18, INK); }
  quiet(() => { for (let i = 0; i < 3; i++) { wobRect(742 + i * 50, 232, 38, 26, 520 + i, 1); fillStroke(d.lobby || i < (d.cards || 0) ? '#fff4d6' : '#c9b9a0', 3); if (d.lobby || i < (d.cards || 0)) { ctx.fillStyle = INK; ctx.fillRect(749 + i * 50, 240, 24, 3); ctx.fillRect(749 + i * 50, 247, 16, 3); } } });
  txtFit(d.lobby ? 'WARM UP' : d.reveal > 0 ? 'PING!' : `NEXT PING IN ${Math.max(1, Math.ceil(((d.nextReveal || 0) - now) / 1000))}`, 812, 272, 196, 15, d.reveal > 0 ? '#d9463b' : '#8e4a24', 'center');
  const hunters = ps.filter((p) => p.id !== d.it), step = Math.min(38, 250 / Math.max(1, hunters.length));
  panel(704, 298, 216, hunters.length * step + 44, PAPER, 6);
  txt('HUNTERS', 812, 316, 16, '#8e4a24', 'center');
  hunters.forEach((p, i) => { const y = 344 + i * step; drawBlob(726, y + 10, Math.min(26, step * 0.7), p.char, {}); txtFit(p.name, 746, y, 126, 15, INK); txt(String((d.tags || {})[p.id] || 0), 908, y, 18, '#d9463b', 'right'); });
  feedLine(d);
}

// ---------------------------------------------------------------- GHOST IN THE MACHINE ROOM: the crew, the machines, and the ghost only when it is on film
function drawGhost(d, ps) {
  const it = ps.find((p) => p.id === d.it), show = d.lobby || d.seen > 0, crew = ps.filter((p) => p.id !== d.it);
  quiet(() => {
    const M = plan('#3b3556');
    for (const mc of d.machines || []) { // a machine: a box, a light that comes on, and a ring that fills while somebody works on it
      const x = M.X(mc.x), y = M.Y(mc.y), r = M.CS * 0.42;
      wobRect(x - r, y - r, r * 2, r * 2, 530, 1); fillStroke(mc.on ? '#8bd16a' : '#8e9aa8', 4);
      ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, 7); fillStroke(mc.on ? '#fff7b0' : '#4a4660', 3);
      if (rose('ghm' + Math.round(mc.x * 10) + ':' + Math.round(mc.y * 10), !!mc.on) && !d.lobby) { ring(x, y, 70, '#8bd16a'); spark('star', x, y, 10, { speed: 280, color: '#d8ffb0' }); pop('RUNNING!', x, y - 34, { color: '#8bd16a', size: 17, life: 1 }); }
      if (mc.on) glow(x, y, r * 3, '#d8ffb0', 0.3 + 0.1 * Math.sin(t * 5 + x)); else if (mc.prog > 0 && Math.random() < 0.25) spark('line', x, y, 1, { color: '#ffd23f', speed: 160, size: 5, life: 0.3, g: 200 });
      if (!mc.on && mc.prog > 0) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r * 1.35, -Math.PI / 2, -Math.PI / 2 + mc.prog * 6.283); ctx.stroke(); }
    }
    ps.forEach((p) => {
      const s = d.pl && d.pl[p.id]; if (!s) return;
      if (p.id !== d.it) { const G0 = d.pl && d.pl[d.it]; body(p, s, M, { ring: s.inv > 0 ? '#b9a7ff' : '#fff4d6', mood: !d.lobby && G0 && Math.hypot(s.x - G0.x, s.y - G0.y) < 3 ? 'scared' : d.surge > 0 ? 'worry' : '' }); return; }
      if (rose('ghfilm', d.stun > 0) && !d.lobby) { const g0 = glide(p.id, s); ring(M.X(g0.x), M.Y(g0.y), 90, '#b9a7ff'); spark('star', M.X(g0.x), M.Y(g0.y), 12, { speed: 320, color: '#e0d6ff' }); }
      if (!show) return;
      const g = glide(p.id, s), x = M.X(g.x), y = M.Y(g.y);
      ctx.strokeStyle = '#b9a7ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, M.CS * (0.9 + 0.25 * Math.sin(t * 9)), 0, 7); ctx.stroke();
      ctx.globalAlpha = d.lobby ? 0.6 : 1; body(p, s, M, { ring: '#b9a7ff' }); ctx.globalAlpha = 1;
    });
    if (rose('ghsurge', d.surge > 0) && !d.lobby) shake(0.25);
    if (d.surge > 0) { ctx.fillStyle = 'rgba(8,4,20,.55)'; ctx.fillRect(M.X(0), M.Y(0), M.CS * OPS.MW, M.CS * OPS.MH); }
  });
  // the room is dark: a heavy edge all round, and the lights stutter when the ghost is close to somebody (playtest 3)
  { const G = d.pl && d.pl[d.it], close = !!G && crew.some((p) => { const s = d.pl[p.id]; return s && Math.hypot(s.x - G.x, s.y - G.y) < 3; });
    const vg = ctx.createRadialGradient(361, 364, 120, 361, 364, 420); vg.addColorStop(0, 'rgba(8,4,20,0)'); vg.addColorStop(1, 'rgba(8,4,20,.75)'); ctx.fillStyle = vg; ctx.fillRect(30, 130, 664, 470);
    if (close && !d.lobby && !(S && S.opts && S.opts.calm) && Math.sin(t * 31) * Math.sin(t * 7.3) > 0.82) { ctx.fillStyle = 'rgba(4,2,10,.8)'; ctx.fillRect(30, 130, 664, 470); }
    if (close && !d.lobby) quiet(() => { ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 9); ctx.drawImage(ghostSheet(), 300 + Math.sin(t * 1.3) * 200, 200 + Math.sin(t * 0.7) * 60, 120, 146); ctx.globalAlpha = 1; }); }
  if (d.stun > 0 && !d.lobby) wobText('ON FILM!', 361, 160, 40, '#b9a7ff', 9, 3, 600);
  else if (d.surge > 0) wobText('LIGHTS OUT', 361, 160, 40, '#ffd23f', 9, 3, 600);

  panel(704, 136, 216, 150, PAPER, 5);
  txt('THE GHOST', 812, 154, 16, '#5a3fa8', 'center');
  if (it) { drawBlob(736, 204, 40, it.char, {}); txtFit(it.name, 764, 190, 146, 18, INK); }
  txtFit(d.lobby ? 'WARM UP' : `TAXED ${d.taxes || 0}`, 812, 236, 196, 17, '#5a3fa8', 'center');
  quiet(() => { for (let i = 0; i < (d.N || 4); i++) { const x = 812 + (i - ((d.N || 4) - 1) / 2) * 44; wobRect(x - 15, 252, 30, 22, 540 + i, 1); fillStroke(i < (d.on || 0) ? '#8bd16a' : '#c9c4d6', 3); } });
  const step = Math.min(38, 250 / Math.max(1, crew.length));
  panel(704, 298, 216, crew.length * step + 44, PAPER, 6);
  txt('THE CREW', 812, 316, 16, '#8e4a24', 'center');
  crew.forEach((p, i) => { const y = 344 + i * step; drawBlob(726, y + 10, Math.min(26, step * 0.7), p.char, {}); txtFit(p.name, 746, y, 126, 15, INK); txt(String((d.stuns || {})[p.id] || 0), 908, y, 18, '#5a3fa8', 'right'); });
  const scareAge = ((d.now || 0) - (d.scareAt == null ? -1e9 : d.scareAt)) / 1000;
  if (d.lobby || scareAge < 0 || scareAge >= 1.1) feedLine(d); // under the scare the caption is the ghost's
  // the scare: for a moment the whole stage is the ghost's face
  { const age = ((d.now || 0) - (d.scareAt == null ? -1e9 : d.scareAt)) / 1000;
    if (age >= 0 && age < 1.1 && !d.lobby) { const who = ps.find((p) => p.id === d.scareWho);
      ctx.fillStyle = `rgba(5,2,10,${age < 0.8 ? 0.94 : 0.94 * (1.1 - age) / 0.3})`; ctx.fillRect(-500, -200, 2000, 1200); // past the stage's edges: the whole screen
      if (age < 0.8) quiet(() => drawScary(ctx, 475, 360, 150 + Math.min(1, age / 0.15) * 170, t));
      if (who && age > 0.35) wobText(`GOT ${who.name}`, 475, 640, 44, '#ff5a4a', 9, 3, 800); } }
}

export { plan, body, prop, feedLine, glide };
export const FPDRAW = { ctf: drawCtf, props: drawProps, intern: drawIntern, ghost: drawGhost };

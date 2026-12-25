// PROP SWORD DUEL on the TV: a little theatre. The bout is in the middle, seen from the side. On the far left and
// right are two old TV sets, each showing what one fighter sees on their phone (Slone's note). The people who bet
// stand under the fighter they backed. Between bouts the whole screen is the bracket.
import { SWORD } from './swords.js?v=12250856';
import { swordView } from './sword_view.js?v=12250856';
import { ctx, t, S, INK, PAPER, hash, wobRect, fillStroke, txt, txtFit, wobText, drawBlob, drawHosto, quiet, charById, playerById } from './draw.js?v=12250856';
import { full, events, actor, react, spark, pop, pow, ring, drawFx, clearFx, slam, drawSlam, sky, glow, spot, vignette, fan, crt, marquee, shake, clamp, lerp, ease } from './show.js?v=12250856';

const XA = 335, XB = 615, FLOOR = 588, SIZE = 112, LH = [0.98, 0.56, 0.2];
const mems = new WeakMap();
const memOf = (d) => { let m = mems.get(d); if (!m) { m = { hitAt: -9, hitBy: null, hitOn: null, blockAt: -9, blockLine: 1, windAt: {}, drop: {}, koAt: -9, vsAt: -9, advAt: -9, chips: [[], []], champAt: -9, feintAt: {} }; mems.set(d, m); } return m; };
const who = (ps, id) => ps.find((p) => p.id === id) || (id === '$dummy' ? { id, name: 'THE DUMMY', char: null } : null);
const colOf = (p) => (p && p.char ? charById(p.char).color : '#c9a35a');

function theatre(sd) {
  sky(0, 720, sd ? ['#3a0f1c', '#6a1f2a', '#2a0f18'] : ['#2a1b52', '#4b2f78', '#2a1b3a']);
  // the back wall: a castle painted on flats
  ctx.fillStyle = sd ? '#7a2a3a' : '#5a3f8a'; ctx.fillRect(330, 240, 620, 330);
  for (let i = 0; i < 9; i++) ctx.fillRect(330 + i * 72, 214, 44, 30);
  ctx.fillStyle = 'rgba(20,8,30,.25)'; for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) ctx.fillRect(338 + c * 70 + (r % 2) * 34, 262 + r * 50, 52, 3);
  ctx.fillStyle = '#ffe08a'; ctx.globalAlpha = 0.85; for (const x of [470, 810]) { ctx.beginPath(); ctx.moveTo(x - 16, 400); ctx.lineTo(x - 16, 340); ctx.quadraticCurveTo(x, 314, x + 16, 340); ctx.lineTo(x + 16, 400); ctx.closePath(); ctx.fill(); } ctx.globalAlpha = 1;
  // the boards
  const fg = ctx.createLinearGradient(0, 560, 0, 720); fg.addColorStop(0, '#b0743a'); fg.addColorStop(1, '#6a4322'); ctx.fillStyle = fg; ctx.fillRect(0, 560, 1280, 160);
  ctx.strokeStyle = 'rgba(42,22,12,.3)'; ctx.lineWidth = 3; for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(640 + i * 90, 560); ctx.lineTo(640 + i * 170, 720); ctx.stroke(); }
  ctx.fillStyle = INK; ctx.fillRect(0, 556, 1280, 6);
  // curtains and two spotlights that cross on the fighters
  for (const sx of [0, 1]) { ctx.save(); if (sx) { ctx.translate(1280, 0); ctx.scale(-1, 1); } ctx.fillStyle = '#8f2b22'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(150, 0); ctx.quadraticCurveTo(110, 300, 70 + Math.sin(t * 0.8 + sx) * 4, 600); ctx.lineTo(0, 640); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = 'rgba(42,22,12,.3)'; ctx.lineWidth = 4; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(i * 36, 0); ctx.quadraticCurveTo(i * 30, 300, i * 18, 600); ctx.stroke(); } ctx.restore(); }
  ctx.fillStyle = '#8f2b22'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1280, 0); ctx.lineTo(1280, 34); for (let i = 16; i >= 0; i--) ctx.quadraticCurveTo(i * 80 + 40, 74, i * 80, 34); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  spot(430, 30, 640 + Math.sin(t * 0.6) * 12, 574, 210, 30, 'rgba(255,244,200,', 0.16); spot(850, 30, 640 - Math.sin(t * 0.6) * 12, 574, 210, 30, 'rgba(255,244,200,', 0.16);
}

// One fighter from the side. dir 1 faces right.
function fighter(d, p, x, dir, m, other) {
  const f = d.f[p.id]; if (!f) return;
  const st = f.st, line = st === 'wind' || st === 'strike' ? f.wl : f.line, col = colOf(p), key = 'sw' + p.id;
  const wp = st === 'wind' ? clamp(1 - f.tt / SWORD.WIND) : 0, sq = st === 'strike' ? clamp(1 - f.tt / 0.3) : 0;
  const ko = d.stage === 'ko' && d.ko && d.ko.l === p.id, won = (d.stage === 'ko' && d.ko && d.ko.w === p.id) || d.champ === p.id;
  let bx = x + dir * (st === 'strike' ? 46 * Math.sin(sq * Math.PI) : st === 'wind' ? -12 * wp : st === 'hurt' ? -30 * clamp(f.tt / SWORD.HURT) : 0);
  const y = FLOOR, s = SIZE;
  ctx.beginPath(); ctx.ellipse(bx, y + 4, s * 0.5, s * 0.13, 0, 0, 7); ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.fill();
  const mood = ko ? 'ko' : won ? 'cheer' : st === 'wind' ? 'angry' : st === 'strike' ? 'effort' : st === 'stun' ? 'dizzy' : st === 'hurt' ? 'shock' : '';
  const blob = () => { if (p.char) actor(key, bx, y - (won ? Math.abs(Math.sin(t * 8)) * 26 : 0), s, p.char, { mood, look: [dir, 0], still: true, lean: 0, rot: ko ? dir * -1.35 : st === 'stun' ? Math.sin(t * 7) * 0.18 : st === 'wind' ? -dir * 0.14 * wp : st === 'strike' ? dir * 0.2 : 0, sx: st === 'strike' ? 1.1 : 1, sy: st === 'hurt' ? 0.9 : 1 }); else { ctx.save(); ctx.translate(bx, y); ctx.rotate(st === 'hurt' ? -dir * 0.3 : Math.sin(t * 2) * 0.03); ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-5, -10, 10, 14); ctx.beginPath(); ctx.ellipse(0, -s * 0.52, s * 0.36, s * 0.5, 0, 0, 7); fillStroke('#c9a35a', 6); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-18, -s * 0.66); ctx.lineTo(-6, -s * 0.56); ctx.moveTo(6, -s * 0.66); ctx.lineTo(18, -s * 0.56); ctx.moveTo(-14, -s * 0.36); ctx.lineTo(14, -s * 0.36); ctx.stroke(); ctx.restore(); } };
  // the sword: where the hand is and where the blade points, for this line and this moment
  let hx = bx + dir * s * 0.4, hy = y - s * LH[line], ang = [-1.15, -0.2, 0.62][line];
  if (st === 'wind') { hx -= dir * s * 0.22 * wp; ang = lerp(ang, [-2.5, -0.2, 2.2][line], wp); if (line === 1) hx -= dir * s * 0.2 * wp; }
  if (st === 'strike') { const k = Math.min(1, sq * 2.2); ang = lerp([-2.5, -0.2, 2.2][line], [0.5, -0.05, -0.5][line], k); if (line === 1) hx += dir * s * 0.3 * Math.sin(sq * Math.PI); }
  if (st === 'stun') { hy = y - s * 0.3; ang = 1.5 + Math.sin(t * 9) * 0.2; }
  if (ko) { hy = y - 12; ang = 0.1; hx = bx - dir * s * 0.7; }
  const sword = () => {
    ctx.save(); ctx.translate(hx, hy); ctx.scale(dir, 1); ctx.rotate(ang);
    if (st === 'wind') { ctx.globalAlpha = 0.35 + 0.4 * wp; ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.ellipse(s * 0.5, 0, s * 0.6, 16 + wp * 10, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    if (st === 'strike' && sq < 0.6) { ctx.strokeStyle = col; ctx.globalAlpha = 0.5; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, s * 0.7, line === 0 ? -1.6 : line === 2 ? 0.2 : -0.2, line === 0 ? -0.2 : line === 2 ? 1.6 : 0.2); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineCap = 'butt'; }
    ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.fillStyle = '#3b2a1a'; ctx.fillRect(-14, -5, 16, 10); ctx.strokeRect(-14, -5, 16, 10);
    ctx.fillStyle = '#f0c22a'; ctx.fillRect(0, -13, 7, 26); ctx.strokeRect(0, -13, 7, 26);
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(7, -7, s * 0.86, 14, 7); else ctx.rect(7, -7, s * 0.86, 14); fillStroke(col, 4); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(14, -4, s * 0.7, 3);
    ctx.restore();
  };
  if (dir > 0) { blob(); sword(); } else { sword(); blob(); }
  if (st === 'stun') for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.09; txt('*', bx + Math.cos(a) * 44, y - s * 1.08 + Math.sin(a) * 9, 26, '#ffe08a', 'center', 4); }
  // hearts and a name
  const max = f.max || 3; for (let i = 0; i < max; i++) { const hx2 = bx + (i - (max - 1) / 2) * 26, hy2 = y - s - 54; ctx.beginPath(); ctx.moveTo(hx2, hy2 + 9); ctx.bezierCurveTo(hx2 - 15, hy2 - 2, hx2 - 7, hy2 - 12, hx2, hy2 - 4); ctx.bezierCurveTo(hx2 + 7, hy2 - 12, hx2 + 15, hy2 - 2, hx2, hy2 + 9); ctx.closePath(); fillStroke(i < f.hp ? '#e8324a' : 'rgba(20,8,30,.5)', 3); }
  txtFit(p.name, bx, y + 24, 190, 17, '#fff4d6', 'center', 5);
}

function arena(d, ps, m) {
  const a = who(ps, d.a), b = who(ps, d.b); if (!a || !b || !d.f[a.id] || !d.f[b.id]) return;
  full(() => theatre(d.sd));
  quiet(() => {
    // the three lines, between the fighters: this is what a swing is aimed at and what a guard covers
    const mx = (XA + XB) / 2;
    SWORD.LINES.forEach((n, i) => {
      const y = FLOOR - SIZE * LH[i], fa = d.f[a.id], fb = d.f[b.id], hotA = fa.st === 'wind' && fa.wl === i, hotB = fb.st === 'wind' && fb.wl === i;
      ctx.setLineDash([8, 10]); ctx.strokeStyle = hotA || hotB ? '#ff8a5a' : 'rgba(255,244,214,.3)'; ctx.lineWidth = hotA || hotB ? 5 : 3; ctx.beginPath(); ctx.moveTo(XA + 76, y); ctx.lineTo(XB - 76, y); ctx.stroke(); ctx.setLineDash([]);
      wobRect(mx - 30, y - 11, 60, 22, 80 + i, 1); fillStroke(hotA || hotB ? '#ff8a5a' : 'rgba(20,8,30,.7)', 2.5); txt(n, mx, y + 1, 14, '#fff4d6', 'center');
      for (const [f, x, dir] of [[fa, XA, 1], [fb, XB, -1]]) if (f.st === 'guard' && f.line === i) { ctx.beginPath(); ctx.arc(x + dir * 100, y, 14, -1.1 * dir + (dir < 0 ? Math.PI : 0), 1.1 * dir + (dir < 0 ? Math.PI : 0), dir < 0); ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = 5; ctx.stroke(); } // a little shield where each guard is
    });
    // Hosto referees from a crate at the back
    wobRect(mx - 36, 388, 72, 50, 90, 2); fillStroke('#c98a4a', 4); drawHosto(mx, 346, 42, t - m.hitAt < 1 || t - m.blockAt < 0.8);
    fighter(d, a, XA, 1, m, b); fighter(d, b, XB, -1, m, a);
  });
  // the two TV sets: each one is a fighter's phone
  const view = (me, op) => { const A = d.f[me.id], B = d.f[op.id]; return { me: [A.line, A.st, A.tt * 1000, A.hp, A.wl], op: [B.line, B.st, B.tt * 1000, B.hp, B.wl], oc: op.char, on: op.name, max: A.max, rx: t * 1000 }; };
  const cw = 232, ch = 174, cy = 168;
  crt(14, cy, cw, ch, (w, h) => swordView(ctx, 0, 0, w, h, view(a, b), t * 1000, { myColor: colOf(a), opColor: colOf(b) }), { label: a.name + "'S PHONE", live: 'CAM 1', seed: 1, color: '#6a4a3a' });
  crt(704, cy, cw, ch, (w, h) => swordView(ctx, 0, 0, w, h, view(b, a), t * 1000, { myColor: colOf(b), opColor: colOf(a) }), { label: b.name + "'S PHONE", live: 'CAM 2', seed: 2, color: '#4a4a6a' });
  // the people who bet stand under the fighter they backed, and jump when that fighter lands one
  const backers = [[], []], rest = [];
  for (const p of (S && S.players) || []) { if (p.id === a.id || p.id === b.id) continue; const bet = d.bets && d.bets[p.id]; if (bet) backers[bet.on === a.id ? 0 : 1].push([p, bet]); else if (ps.some((q) => q.id === p.id) || !d.br) rest.push(p); }
  quiet(() => {
    backers.forEach((list, k) => list.forEach(([p, bet], i) => {
      const x = (k ? 742 : 30) + i * 44 + 20, y = 598 + (i % 2) * 26, happy = t - m.hitAt < 1.3 && m.hitBy === (k ? b.id : a.id), sadd = t - m.hitAt < 1.3 && m.hitOn === (k ? b.id : a.id);
      fan(i + k * 5, x, y, 44, p.char, [k ? XB : XA, FLOOR - 60], happy || (d.stage === 'ko' && d.ko.w === (k ? b.id : a.id)) ? 'cheer' : sadd ? 'shock' : '');
      if (bet.stake) { ctx.beginPath(); ctx.arc(x + 15, y - 44, 11, 0, 7); fillStroke('#f0c22a', 3); }
    }));
    rest.slice(0, 6).forEach((p, i) => fan(i + 20, i % 2 ? 900 - Math.floor(i / 2) * 40 : 50 + Math.floor(i / 2) * 40, 652, 42, p.char, [(XA + XB) / 2, FLOOR - 60], t - m.hitAt < 0.9 ? 'shock' : ''));
  });
  backers.forEach((list, k) => list.forEach(([p, bet], i) => { if (bet.stake) txt(String(bet.stake), (k ? 742 : 30) + i * 44 + 35, 598 + (i % 2) * 26 - 43, 13, INK, 'center'); }));
  if (d.pays) d.pays.forEach(([pid, amt], i) => { const p = playerById(pid); if (p) txt(`${p.name} ${amt > 0 ? '+' : ''}${amt}`, 475, 150 + i * 24, 20, amt > 0 ? '#7dff8a' : '#ff9a8a', 'center', 5); });
  marquee('PROP SWORD DUEL', '#ff9a8a');
  if (d.stage === 'spar') { wobRect(300, 108, 350, 30, 91, 1); fillStroke('#f0b429', 4); txt('EVERYONE SPARS ON THEIR OWN PHONE', 475, 124, 15, INK, 'center'); }
  else if (d.text && !d.pays) txt(d.sd ? 'SUDDEN DEATH' : d.text, 475, 124, 20, d.sd ? '#ff8a5a' : '#fff4d6', 'center', 5);
}

function slot(x, y, w, h, p, state, seed) { // a name plate in the bracket
  quiet(() => { wobRect(x, y, w, h, seed, 1.5); fillStroke(state === 'win' ? '#ffe08a' : state === 'out' ? '#9a8f86' : state === 'now' ? '#ffb09a' : state === 'empty' ? 'rgba(255,250,240,.18)' : PAPER, state === 'now' ? 5 : 3.5); });
  if (!p) { if (state === 'bye') txt('BYE', x + w / 2, y + h / 2 + 1, 15, 'rgba(255,244,214,.6)', 'center'); return; }
  quiet(() => { ctx.globalAlpha = state === 'out' ? 0.5 : 1; drawBlob(x + 22, y + h - 3, h * 0.84, p.char, { mood: state === 'out' ? 'sad' : state === 'win' ? 'cheer' : '' }); ctx.globalAlpha = 1; });
  txtFit(p.name, x + 44, y + h / 2 + 1, w - 50, 16, state === 'out' ? '#5a4a40' : INK);
}
function bracket(d, ps, m) {
  const br = d.br, R = br.rounds.length, colW = R === 3 ? 250 : 320, sw = R === 3 ? 196 : 240, sh = 44, x0 = R === 3 ? 34 : 110, top = 176, span = 410;
  full(() => { theatre(false); ctx.fillStyle = 'rgba(20,8,30,.55)'; ctx.fillRect(0, 0, 1280, 720); });
  marquee('PROP SWORD DUEL', '#ff9a8a'); wobText(d.stage === 'draw' ? 'THE DRAW' : d.stage === 'champ' ? 'CHAMPION' : 'THE BRACKET', 475, 138, 34, '#ffe08a', 7, 3);
  const shown = br.shown || 0, order = br.size === 8 ? [0, 7, 3, 4, 1, 6, 2, 5] : [0, 3, 1, 2];
  const posY = (r, i, k) => { const n = br.rounds[r].length, cell = span / n, mid = top + cell * (i + 0.5); return mid + (k ? 1 : -1) * (r === 0 ? 23 : Math.min(cell / 4, 60)) - sh / 2; };
  let filledSeen = 0;
  br.rounds.forEach((round, r) => {
    const x = x0 + r * colW; txt(br.names[r], x + sw / 2, top - 14, 15, '#cdb8ee', 'center', 4);
    round.forEach((mt, i) => {
      const now = br.cur && br.cur[0] === r && br.cur[1] === i;
      [mt.a, mt.b].forEach((id, k) => {
        const y = posY(r, i, k); let p = id ? who(ps, id) : null, state = !id ? (r === 0 && shown >= 99 ? 'bye' : 'empty') : mt.w ? (mt.w === id ? 'win' : 'out') : now ? 'now' : '';
        if (r === 0 && id) { const idx = i * 2 + k, pos = br.rounds[0].flatMap((q) => [q.a, q.b]).slice(0, idx).filter(Boolean).length; if (pos >= shown) { p = null; state = 'empty'; } else if (d.stage === 'draw' && pos === shown - 1) { const age = t - (m.drop[idx] || (m.drop[idx] = t)); quiet(() => { ctx.save(); ctx.translate(0, -60 * (1 - ease.outBounce(clamp(age / 0.45)))); }); slot(x, y, sw, sh, p, 'now', r * 20 + i * 2 + k); quiet(() => ctx.restore()); return; } }
        slot(x, y, sw, sh, p, state, r * 20 + i * 2 + k);
      });
      // the line to the next round
      quiet(() => { const ya = posY(r, i, 0) + sh / 2, yb = posY(r, i, 1) + sh / 2, xr = x + sw, xm = xr + (colW - sw) / 2, yn = (ya + yb) / 2; ctx.strokeStyle = mt.w ? '#ffe08a' : 'rgba(255,244,214,.45)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(xr, ya); ctx.lineTo(xm, ya); ctx.lineTo(xm, yb); ctx.lineTo(xr, yb); ctx.moveTo(xm, yn); ctx.lineTo(xr + colW - sw, yn); ctx.stroke(); });
    });
  });
  // the winner's plate at the end
  const fx = x0 + R * colW, champ = d.champ ? who(ps, d.champ) : null, fy = top + span / 2 - 24;
  quiet(() => { wobRect(fx - 4, fy - 30, R === 3 ? 150 : 200, 30, 97, 1); fillStroke('#d9463b', 3.5); }); txt('CHAMPION', fx + (R === 3 ? 71 : 96), fy - 14, 16, '#fff4d6', 'center');
  slot(fx, fy + 4, R === 3 ? 142 : 192, 48, champ, champ ? 'win' : 'empty', 98);
  if (d.stage === 'draw' && shown < 99) { const pool = ps.filter((p) => !br.rounds[0].flatMap((q) => [q.a, q.b]).filter(Boolean).slice(0, shown).includes(p.id)); if (pool.length) { const p = pool[Math.floor(t * 12) % pool.length]; quiet(() => { glow(840, 520, 110, '#ffe08a', 0.4); drawBlob(840, 570, 120, p.char, { mood: 'shock' }); }); txt('WHO IS NEXT?', 840, 608, 20, '#ffe08a', 'center', 5); } }
  if (champ) { quiet(() => { glow(475, 600, 130, '#ffe08a', 0.5); actor('swchamp', 475, 650 - Math.abs(Math.sin(t * 7)) * 22, 96, champ.char, { mood: 'cheer', still: true }); }); if (Math.random() < 0.6) spark('confetti', 100 + Math.random() * 750, 100, 2, { speed: 120, dir: 1.57, spread: 1.4, life: 1.8 }); }
}

function versus(d, ps, m) {
  const a = who(ps, d.a), b = who(ps, d.b); if (!a || !b) return;
  const k = clamp((t - m.vsAt) / 0.5), slide = ease.outBack(k);
  full(() => { theatre(false); ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.fillRect(0, 0, 1280, 720); ctx.save(); ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(700, 150); ctx.lineTo(580, 520); ctx.lineTo(0, 520); ctx.closePath(); ctx.fillStyle = colOf(a); ctx.globalAlpha = 0.5 * k; ctx.fill(); ctx.beginPath(); ctx.moveTo(1280, 150); ctx.lineTo(700, 150); ctx.lineTo(580, 520); ctx.lineTo(1280, 520); ctx.closePath(); ctx.fillStyle = colOf(b); ctx.fill(); ctx.restore(); });
  quiet(() => { drawBlob(lerp(-200, 215, slide), 470, 220, a.char, { mood: 'angry', look: [1, 0] }); drawBlob(lerp(1150, 735, slide), 470, 220, b.char, { mood: 'angry', look: [-1, 0] }); });
  wobText('VS', 475, 340, 110 * (1 + 0.06 * Math.sin(t * 6)), '#ffe08a', 14, 2);
  txtFit(a.name, 215, 506, 330, 30, '#fff4d6', 'center', 7); txtFit(b.name, 735, 506, 330, 30, '#fff4d6', 'center', 7);
  marquee('PROP SWORD DUEL', '#ff9a8a'); wobText(d.text || '', 475, 140, 36, '#ff9a8a', 7, 4);
  // the bets, as chips: how many people are on each side, and how much
  [0, 1].forEach((sd) => { const n = (d.betN || [0, 0])[sd], x = sd ? 735 : 215; quiet(() => { for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.ellipse(x - 60 + (i % 5) * 30, 552 - Math.floor(i / 5) * 9, 14, 6, 0, 0, 7); fillStroke(['#f0c22a', '#e8553a', '#4a6fd1', '#5bb04a'][i % 4], 3); } }); txt(n ? `${n} bet${n === 1 ? '' : 's'}, ${(d.betTotal || [0, 0])[sd]} coins` : 'no bets yet', x, 578, 18, '#fff4d6', 'center', 5); });
  const left = clamp(1 - (Date.now() - (d.betAt || 0)) / ((d.betMs || 11000)));
  quiet(() => { wobRect(275, 598, 400, 14, 99, 1); fillStroke('rgba(20,8,30,.6)', 3); if (left > 0.01) { wobRect(275, 598, 400 * left, 14, 98, 1); fillStroke('#ffe08a', 3); } });
  txt('EVERYONE ELSE: BET ON YOUR PHONE', 475, 632, 20, '#ffe08a', 'center', 5);
}

export function drawSwords(d, ps) {
  if (!d.f) return;
  const m = memOf(d);
  // the fight's HIT!, BLOCKED! and K.O.! hung over the bracket for a second after the cut to it: a new screen starts clean
  if (m.stage !== d.stage) { if (m.stage && ['draw', 'bracket', 'champ', 'bets'].includes(d.stage)) clearFx(); m.stage = d.stage; }
  events(d, {
    hit(e) { m.hitAt = t; m.hitBy = e.by; m.hitOn = e.on; const x = e.on === d.a ? XA : XB, y = FLOOR - SIZE * LH[e.line]; pow(x, y, 96, '#ffe08a', 'HIT!'); spark('star', x, y, 12, { speed: 420, life: 0.7, size: 10 }); spark('line', x, y, 10, { color: '#fff', speed: 500, life: 0.25, g: 0, size: 12 }); ring(x, y, 80, '#fff4d6'); shake(0.5); react('sw' + e.by, 'cheer', 0.8); pop('-1', x, FLOOR - SIZE - 70, { color: '#ff6a5a', size: 30, life: 1 }); },
    block(e) { m.blockAt = t; const x = (XA + XB) / 2 + (e.by === d.a ? -52 : 52), y = FLOOR - SIZE * LH[e.line]; pow(x, y, 70, '#cfd6ff', 'CLANG'); spark('line', x, y, 14, { color: '#ffe08a', speed: 460, life: 0.3, g: 0, size: 10 }); shake(0.25); pop('BLOCKED!', x, y - 50, { color: '#9ad6ff', size: 26 }); },
    clash(e) { const y = FLOOR - SIZE * LH[e.line]; pow((XA + XB) / 2, y, 90, '#fff', 'CLASH'); shake(0.4); spark('star', (XA + XB) / 2, y, 14, { speed: 400 }); },
    feint(e) { pop('FEINT!', e.by === d.a ? XA : XB, FLOOR - SIZE - 86, { color: '#f0c22a', size: 22, life: 0.6 }); },
    slam(e) { slam(e.text, { sub: e.sub, color: '#ff8a5a', size: 78, y: 330, life: 1.8 }); },
    fight(e) { slam('FIGHT!', { color: '#ffe08a', size: 110, y: 330, life: 1 }); },
    ko(e) { m.koAt = t; slam('K.O.!', { color: '#ff6a5a', size: 130, y: 320, life: 1.6, sub: (who(ps, e.w) || {}).name + ' WINS' }); spark('confetti', 475, 260, 50, { speed: 520, life: 1.2 }); },
    vs() { m.vsAt = t; shake(0.3); },
    bet(e) { spark('coin', e.side ? 735 : 215, 590, 6, { speed: 220, dir: -1.57, spread: 1.2, life: 0.6, size: 7 }); },
    drop() { shake(0.18); },
    champ() { m.champAt = t; slam('CHAMPION!', { color: '#ffe08a', size: 96, y: 300, life: 2.4 }); },
  });
  if (d.br && (d.stage === 'draw' || d.stage === 'bracket' || d.stage === 'champ')) bracket(d, ps, m);
  else if (d.stage === 'bets') versus(d, ps, m);
  else arena(d, ps, m);
  drawFx(); drawSlam();
}
export const SWORDDRAW = { swords: drawSwords };

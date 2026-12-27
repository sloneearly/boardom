// How each minigame looks on the TV. The rules are in minigames.js.
// Everything is drawn inside one big panel. S.mg.data is whatever the minigame put in "d".
import { gnow, SPEED } from './game.js?v=12271139';
import { ease, seg, bumpScale, drawParticles } from './fx.js?v=12271139';
import { OX, drawSet, setOf, drawCast, phonePic, ctlOf } from './scenes.js?v=12271139';
import { BIGDRAW, MGDRAW, OWN_STAGE, SELF_FX } from './tv_big.js?v=12271139';
import { actor, react, spark, pop, pow, ring, drawFx, slam, drawSlam, diff, rose, chg, shake, glow, lift, marquee } from './show.js?v=12271139';
import { planPic, wallColumn } from './places.js?v=12271139';
import * as OPS from './ops.js?v=12271139';
import { ctx, t, S, W, H, INK, CREAM, PAPER, hash, boil, wobRect, fillStroke, panel, font, txt, txtFit, wrap, txtMid, txtWrap, wobText, charById, playerById, drawBlob, drawHosto, drawSoup, drawZimblort, quiet, heckles } from './draw.js?v=12271139';
import { crashBox, drawCrashCam, under } from './tv_crash.js?v=12271139';
import { pairResults, drawPairResults } from './tv_pairs.js?v=12271139';
import { cardsOf, colorOf } from './howto.js?v=12271139';

const FEET = 570, NAMEY = 596; // where a row of blobs stands, and the names under it
const ROW = { quickdraw: FEET, janken: FEET, stools: FEET, copy: FEET, colors: FEET, favorite: FEET, greed: FEET, math: 510, waiting: 510, orderup: 510 };
const swatSt = {}, steerSt = {}; // what each player's score was a frame ago, so the TV can react when it changes
// The players taking part (everyone, or just the two in a duel).
const parts = () => (S.mg && S.mg.pids ? S.mg.pids.map(playerById).filter(Boolean) : S.players);
export function mgPanel() { panel(40, 68, 870, 506, PAPER, 3); }
// The cast stands in a row. With a big group the row uses the whole stage, so eight blobs are still big enough to pick yours out.
// Stack Attack and the switched off games have scenery in the wings and keep to the middle.
const NARROW = new Set(['stack', 'math', 'waiting', 'orderup', 'mash', 'trapdoor', 'rigged', 'boxes']);
const rowW = (n) => (S.mg && NARROW.has(S.mg.id) ? (n > 5 ? 930 : 750) : n > 5 ? 1160 : n > 3 ? 900 : 750);
const big = (n) => Math.min(82, rowW(n) / n * 0.55);
function colX(i, n) { return (950 - rowW(n)) / 2 + (i + 0.5) * (rowW(n) / n); }

// A gold star with five points, for rounds won
function star(x, y, r) { quiet(() => { ctx.beginPath(); for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, rr = q % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); fillStroke('#f0c22a', 3); }); }
// Names under a row of characters. When they are packed in, every other name drops a line so they stay big.
function nameUnder(p, x, y, n, i = 0) {
  if (n > 5 && rowW(n) / n > 140) txtFit(p.name, x, y, rowW(n) / n - 8, 17, INK, 'center');
  else if (n > 5) txtFit(p.name, x, y + (i % 2) * 18, Math.min(200, 2 * rowW(n) / n - 12), 16, INK, 'center');
  else txtFit(p.name, x, y, Math.min(180, rowW(n) / n - 8), 18, INK, 'center');
}
export function drawMgIntro() {
  const m = S.mg;
  mgPanel();
  panel(70, 88, 190, 40, m.color, 11); txtFit(m.tag, 165, 109, 170, 22, '#fff', 'center', 4);
  if (m.duel) { panel(690, 88, 190, 40, '#e8553a', 12); txtFit(`DUEL: ${m.duel.pot} COINS`, 785, 109, 170, 18, '#fff', 'center', 4); }
  else if (m.teams) { panel(690, 88, 190, 40, '#4a6fd1', 12); txt('TEAM GAME', 785, 109, 18, '#fff', 'center', 4); }
  wobText(m.name, 475, 190, 62, m.color, 8, 4, 800);
  let y = 262;
  m.desc.forEach((d) => { const n = txtWrap(d, 475, y, 780, 24, INK, 'center'); y += n * 30 + 14; });
  const ps = parts(), n = ps.length;
  const ready = ps.filter((p) => p.ready).length;
  txt(`Ready: ${ready} / ${n}    (answer on your phone)`, 475, 468, 20, '#8e4a24', 'center');
  ps.forEach((p, i) => {
    const x = 475 + (i - (n - 1) / 2) * 92;
    if (m.teams) { ctx.beginPath(); ctx.ellipse(x, 558, 30, 10, 0, 0, 7); ctx.fillStyle = m.teams[0].includes(p.id) ? '#d9463b' : '#4a6fd1'; ctx.fill(); }
    drawBlob(x, 556, 42, p.char, { hop: p.ready, alpha: p.ready ? 1 : 0.45 });
  });
}
export function drawCountdown() {
  const c = S.mg.countdown; if (c == null) return;
  quiet(() => {
    const b = bumpScale('count', 0.5);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 44, W, 418); ctx.clip(); // the rays stay on the back wall, off the cast
    ctx.translate(W / 2, 318); ctx.rotate(t * (c === 0 ? 1.8 : 0.45)); ctx.globalAlpha = c === 0 ? 0.5 : 0.26;
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-36, -280 * b); ctx.lineTo(36, -280 * b); ctx.closePath(); ctx.fillStyle = i % 2 ? '#ffe08a' : '#fff'; ctx.fill(); }
    ctx.restore();
    { const cs = cardsOf(S.mg); cs.forEach((q, i) => txtFit(q.who ? `${q.who}: ${q.goal}` : q.goal, W / 2, cs.length > 1 ? 88 + i * 40 : 104, 1120, cs.length > 1 ? 30 : 44, cs.length > 1 ? (i ? '#cfe0ff' : '#ffd0c4') : '#ffe08a', 'center', 9)); } // what counts, one more time
    wobText(c === 0 ? 'GO!' : String(c), W / 2, 330, 230 * b, c === 0 ? '#5bb04a' : '#fff4d6', 18, c);
  });
}
function timeBar(left, dur, y) {
  const k = Math.max(0, Math.min(1, left / dur));
  // a slim bar between the title and the field, clear of both. Stack Attack's crane hangs where the right end would be
  const bw = S.mg && S.mg.id === 'stack' ? 640 : 790, by = y - 5;
  wobRect(80, by, bw, 10, 99, 1); fillStroke('#e8d3b0', 3);
  if (k > 0.004) { wobRect(80, by, bw * k, 10, 98, 1); fillStroke(k < 0.25 ? '#d9463b' : '#5bb04a', 3); }
  // the last five seconds are counted out loud at the end of the bar (not in a warm-up, where nothing is at stake)
  const m = S.mg, secs = Math.ceil(left / 1000);
  if (m && !m.practice && !m.finished && dur > 12000 && left > 0 && secs <= 5) { if (chg('tbsec', secs)) tbAt = t; const a = t - tbAt, sc = a >= 0 && a < 0.35 ? 1 + 0.7 * (1 - a / 0.35) : 1; quiet(() => wobText(String(secs), 80 + bw + 30, by + 6, 34 * sc, '#d9463b', 6, secs)); }
}
let tbAt = -9;
export function drawMg() {
  const m = S.mg, d = m.data || {};
  if (!m.lobby && !OWN_STAGE.has(m.id)) marquee(m.name, m.color);
  const ps = parts(), n = ps.length;
  const cx = (i) => colX(i, n);
  const K = (p) => m.id + ':' + p.id, who = (p, x, y, s, o) => actor(K(p), x, y, s, p.char, o); // a blob that leans, lands and can hold a face

  if (m.practice && !m.lobby && !m.teach) { panel(700, 80, 190, 30, '#f0b429', 13); txt('PRACTICE ROUND', 795, 96, 15, INK, 'center'); }
  // the games where the cast stands in a row: each blob gets its own pool of light on the floor
  if (ROW[m.id]) quiet(() => ps.forEach((p, i) => { const x = cx(i), y = ROW[m.id], g = ctx.createLinearGradient(0, 44, 0, y); g.addColorStop(0, 'rgba(255,250,220,.13)'); g.addColorStop(1, 'rgba(255,250,220,.03)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 8, 44); ctx.lineTo(x + 8, 44); ctx.lineTo(x + 62, y); ctx.lineTo(x - 62, y); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,250,220,.4)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 52, 13, 0, 0, 7); ctx.fill(); }));
  if (m.id === 'swat') {
    // The whacking happens on the phones. On the TV every blob stands at its own hole with a mallet:
    // a Zimblort keeps popping up, and each swat a player lands brings the mallet down on it. A bomb goes off in their face.
    timeBar(d.left ?? 0, d.duration || 1, 114);
    const size = big(n) * 1.08;
    ps.forEach((p, i) => {
      const x = cx(i), v = (d.scores || {})[p.id] || 0, st = swatSt[p.id] || (swatSt[p.id] = { last: 0, hit: -9, bomb: -9 });
      if (v > st.last) { st.hit = t; pow(x, 392, size * 0.95, '#ffe08a'); spark('star', x, 380, 6, { speed: 260 }); react(K(p), 'cheer', 0.5); }
      if (v < st.last) { st.bomb = t; pow(x, 392, size * 1.4, '#d9463b'); spark('smoke', x, 380, 10, { size: 14 }); shake(0.3); react(K(p), 'ko', 1.1); }
      st.last = v;
      const sinceHit = t - st.hit, sinceBomb = t - st.bomb, up = sinceHit < 0.45 ? 0.15 : 0.55 + 0.45 * Math.sin(t * 4 + i * 1.9);
      quiet(() => {
        ctx.beginPath(); ctx.ellipse(x, 404, size * 0.62, size * 0.2, 0, 0, 7); fillStroke('#3b2a1a', 4);
        ctx.save(); ctx.beginPath(); ctx.rect(x - size, 300 - size, size * 2, 104 + size); ctx.clip(); drawZimblort(x, 404 + size * (1 - Math.max(0.1, up)), size); ctx.restore();
        ctx.beginPath(); ctx.ellipse(x, 404, size * 0.62, size * 0.2, 0, 0, Math.PI); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
        if (sinceHit < 0.3) for (let k = 0; k < 5; k++) { const a = k * 1.26 + i, r = size * (0.5 + sinceHit * 2); star(x + Math.cos(a) * r, 380 + Math.sin(a) * r * 0.5 - size * 0.4, 7); }
        if (sinceBomb < 0.6) { ctx.beginPath(); ctx.arc(x, 392, size * (0.5 + sinceBomb), 0, 7); ctx.fillStyle = `rgba(217,70,59,${0.8 - sinceBomb})`; ctx.fill(); txt('BOMB!', x, 350, 22, '#d9463b', 'center', 5); }
        // the blob and its mallet: wound back, then down on the Zimblort
        const sw = sinceHit < 0.25 ? 1 - sinceHit / 0.25 : 0;
        who(p, x + size * 0.42, FEET, size * 0.8, { hop: false, sy: 1 - sw * 0.12, sx: 1 + sw * 0.1 });
        ctx.save(); ctx.translate(x + size * 0.26, FEET - 32); ctx.rotate(-0.5 - sw * 1.1); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-size * 0.2, -size * 0.9); ctx.stroke(); wobRect(-size * 0.48, -size * 1.18, size * 0.56, size * 0.34, 450 + i, 1); fillStroke('#c9802a', 4); ctx.restore();
      });
      txt(String(v), x, 284 - size * 0.4, 32, v < 0 ? '#d9463b' : INK, 'center');
      nameUnder(p, x, NAMEY, n, i);
    });
  }
  if (m.id === 'mash') {
    const vals = d.taps || {};
    const max = Math.max(50, ...Object.values(vals));
    timeBar(d.left ?? 0, d.duration || 1, 114);
    ps.forEach((p, i) => {
      const v = vals[p.id] || 0, h = Math.max(0, v) / max * 200, x = cx(i);
      wobRect(x - 28, 510 - h, 56, h, i, 2); fillStroke(charById(p.char).color, 3);
      drawBlob(x, 510 - h, 44, p.char, { hop: true });
      txt(String(v), x, 510 - h - 96, 26, INK, 'center');
      nameUnder(p, x, 534, n, i);
    });
  }
  if (m.id === 'waiting') {
    const el = d.start != null ? (gnow() - d.start) / SPEED : 0;
    const hidden = el > d.hideAfter && !d.revealed;
    wobText(d.revealed ? ((d.target || 10000) / 1000).toFixed(2) : hidden ? '?.??' : (el / 1000).toFixed(2), 475, 215, 110, hidden ? '#8a5bd1' : '#3f7fd1', 10);
    txt(hidden ? '...' : d.revealed ? '' : 'Keep counting. The clock is about to hide.', 475, 310, 20, INK, 'center');
    ps.forEach((p, i) => {
      const x = cx(i); const st = d.stops && d.stops[p.id];
      if (st != null) txt(d.revealed ? (st / 1000).toFixed(2) + 's' : 'STOPPED', x, 400, d.revealed ? (n > 6 ? 19 : 24) : 15, d.revealed ? (Math.abs(st - (d.target || 10000)) < 500 ? '#2faa4a' : '#d9463b') : '#8e4a24', 'center');
      drawBlob(x, 510, 48, p.char, { hop: st == null });
      nameUnder(p, x, 536, n, i);
    });
  }
  if (m.id === 'quickdraw') {
    if (!m.practice) txt(`ROUND ${d.round || 1} / ${d.rounds || 3}`, 475, 128, 20, '#8e4a24', 'center');
    if (d.state === 'wait') wobText('WAIT...', 475, 238, 116, '#8e4a24', 10);
    else if (d.state === 'draw') wobText('DRAW!!!', 475, 238, 140, '#2faa4a', 12);
    else if (d.state === 'done') {
      const wn = playerById(d.winner);
      wobText(wn ? `${wn.name} WINS!` : 'NOBODY?!', 475, 220, 60, wn ? '#d9463b' : '#8e4a24', 8, 0, 800);
      if (wn) txt(`${d.reaction} ms`, 475, 290, 24, INK, 'center');
    }
    ps.forEach((p, i) => {
      const x = cx(i); const foul = (d.fouls || []).includes(p.id), pts = (d.points || {})[p.id] || 0;
      for (let k = 0; k < pts; k++) star(x + (k - (pts - 1) / 2) * 30, 400 - (foul ? 26 : 0), 13);
      if (foul) txtFit('TOO EARLY', x, 408, rowW(n) / n - 8, 15, '#d9463b', 'center');
      if (rose('qdf' + K(p), foul)) { pow(x, FEET - 40, 80, '#d9463b', 'OOPS'); react(K(p), 'ko', 2); }
      if (rose('qdw' + K(p), d.state === 'done' && d.winner === p.id)) { pow(x + 56, FEET - 50, 110, '#ffe08a', 'BANG'); spark('smoke', x + 56, FEET - 50, 10, { size: 12 }); spark('star', x, 416, 8, { speed: 280 }); react(K(p), 'cheer', 2.5); ps.forEach((q) => { if (q !== p) react(K(q), 'shock', 1.6, false); }); }
      const tense = d.state === 'wait' && !foul;
      who(p, x + (tense ? Math.sin(t * 34 + i * 2) * 1.5 : 0), FEET, big(n), { hop: d.state === 'draw' && !foul, alpha: foul ? 0.4 : 1, mood: foul ? 'sad' : tense ? 'effort' : '', sy: tense ? 0.94 : 1, sx: tense ? 1.05 : 1 });
      nameUnder(p, x, NAMEY, n, i);
    });
  }
  if (m.id === 'boxes') {
    const cnt = d.count || 4, bw = 760 / cnt;
    for (let i = 0; i < cnt; i++) {
      const x = 95 + i * bw + bw / 2, open = (d.open || []).includes(i), v = open && d.values ? d.values[i] : null;
      ctx.save(); ctx.translate(x, 210 + (open ? 0 : Math.sin(t * 4 + i) * 4));
      wobRect(-52, -52, 104, 104, 200 + i, 3); fillStroke(open ? (v < 0 ? '#3a2a2a' : '#fff4d6') : '#c86a32', 4);
      if (!open) { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(52, 0); ctx.stroke(); txt(String(i + 1), 0, -24, 32, '#fff4d6', 'center', 5); }
      else if (v < 0) { txt('BOOM', 0, -14, 28, '#ff5a4a', 'center', 5); txt(String(v), 0, 22, 26, '#fff', 'center'); }
      else txt(v > 0 ? '+' + v : 'zip', 0, 0, v > 0 ? 42 : 28, v > 0 ? '#2faa4a' : '#8e4a24', 'center');
      ctx.restore();
      // everyone who picked this box lines up under it, in rows of 3
      const pickers = ps.filter((p) => d.picks && d.picks[p.id] === i);
      const per = Math.max(1, Math.min(3, Math.floor(bw / 38)));
      pickers.forEach((p, k) => {
        const row = Math.floor(k / per), inRow = Math.min(per, pickers.length - row * per), col = k % per;
        drawBlob(x + (col - (inRow - 1) / 2) * 38, 330 + row * 56, 32, p.char, { hop: !open });
      });
    }
    const waiting = ps.filter((p) => !d.picks || d.picks[p.id] == null).map((p) => p.name);
    if (waiting.length) stillPicking(waiting); else txt('Here we go.', 475, 548, 18, INK, 'center');
  }
  if (m.id === 'greed') {
    txt('Matching numbers pay zero.', 475, 138, 22, INK, 'center');
    const counts = {}; if (d.revealed) for (const v of Object.values(d.picks || {})) counts[v] = (counts[v] || 0) + 1;
    const bs = Math.min(104, rowW(n) / n - 26);
    ps.forEach((p, i) => {
      const x = cx(i), v = d.picks && d.picks[p.id];
      ctx.save(); ctx.translate(x, 290);
      wobRect(-bs / 2, -bs / 2, bs, bs, 300 + i, 2); fillStroke(d.revealed ? (counts[v] > 1 ? '#d9463b' : '#5bb04a') : v != null ? '#f0b429' : '#e8d3b0', 4);
      txt(d.revealed ? String(v) : v != null ? 'OK' : '...', 0, 2, d.revealed ? bs * 0.5 : bs * 0.3, '#fff', 'center', 4);
      ctx.restore();
      if (rose('gr' + K(p), !!d.revealed)) { if (counts[v] > 1) { pow(x, 290, bs * 1.5, '#d9463b', 'ZERO'); react(K(p), 'ko', 3); shake(0.2); } else { spark('coin', x, 290, 6 + v, { speed: 320, dir: -1.57, spread: 1.6 }); pop('+' + v, x, 236, { size: 30, color: '#2faa4a', life: 1.6 }); react(K(p), 'cheer', 3); } }
      who(p, x, FEET, big(n), { hop: d.revealed && counts[v] === 1, mood: d.revealed && counts[v] > 1 ? 'sad' : !d.revealed && v != null ? 'smug' : '' });
      nameUnder(p, x, NAMEY, n, i);
    });
  }
  if (m.id === 'quip') {
    const lines = wrap(d.prompt || '', 780, 28);
    lines.forEach((l, i) => txt(l, 475, 136 + i * 34, 28, '#d9463b', 'center'));
    const top = 136 + lines.length * 34 + 6;
    if (d.stage === 'write') {
      txt(`Answers in: ${d.written || 0} / ${ps.length}`, 475, 320, 28, INK, 'center');
      txt('Type it on your phone.', 475, 366, 20, '#8e4a24', 'center');
      ps.forEach((p, i) => who(p, cx(i), 520, 44, { hop: true }));
    } else if (d.stage === 'read' && d.answers) { // one at a time, as big as it goes. The ones already read wait in a line
      const i = d.shown - 1, a = d.answers[i]; if (a) { const k = Math.min(1, (gnow() - d.at) / SPEED / 220); ctx.save(); ctx.translate(475, 356); ctx.scale(0.86 + 0.14 * k, 0.86 + 0.14 * k); panel(-380, -92, 760, 184, '#fff', 400 + i); txtMid(a.text, 0, 0, 690, 40, 3, INK, 'center'); ctx.restore(); }
      txt(`${d.shown} of ${d.answers.length}`, 475, 484, 20, '#8e4a24', 'center');
    } else if (d.answers) {
      const k = d.answers.length, cols = k > 4 ? 2 : 1, rows = Math.ceil(k / cols);
      const bottom = d.stage === 'vote' ? 536 : 560;
      const bw = cols === 2 ? 400 : 800, bh = Math.min(84, (bottom - top) / rows - 8);
      const best = Math.max(...d.votes);
      d.answers.forEach((a, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const x = 75 + col * (bw + 10), y = top + row * (bh + 8);
        const reveal = d.stage === 'reveal';
        if (rose('quip' + i, reveal && d.votes[i] === best && best > 0)) { spark('confetti', x + bw / 2, y + bh / 2, 26, { speed: 380, w: bw * 0.6 }); spark('star', x + bw / 2, y + bh / 2, 8, { speed: 300, w: bw * 0.5 }); }
        panel(x, y, bw, bh, reveal && d.votes[i] === best && best > 0 ? '#fff3a8' : '#fff', 400 + i);
        const tw = bw - 24 - (reveal ? 140 : 0);
        if (reveal) {
          const au = playerById(d.authors[i]);
          if (au) { txt(au.name + ' wrote:', x + 12, y + 14, 12, '#8e4a24'); drawBlob(x + bw - 118, y + bh / 2 + 18, Math.min(36, bh * 0.5), au.char, {}); }
          txtMid(a.text, x + 12, y + bh / 2 + 9, tw, 17, bh >= 70 ? 2 : 1, INK);
          txt(d.votes[i] + (d.votes[i] === 1 ? ' vote' : ' votes'), x + bw - 12, y + bh / 2, 15, '#d9463b', 'right');
        } else txtMid(a.text, x + 12, y + bh / 2, tw, 18, bh >= 60 ? 3 : 2, INK);
      });
      if (d.stage === 'vote') txt(`Votes in: ${d.voted || 0} / ${ps.length}`, 475, 554, 18, '#8e4a24', 'center');
    }
  }
  if (m.id === 'janken') {
    const ICON = { rock: 'ROCK', paper: 'PAPER', scissors: 'SCISSORS' }, fmt = (b) => (b === 1 ? 'ONE ROUND' : 'BEST OF ' + b);
    const voting = d.state === 'vote', agreed = d.state === 'agreed';
    if (!voting && !agreed) { txt(`ROUND ${d.round || 1}`, 150, 128, 22, '#8e4a24', 'center'); txt(d.bo === 1 ? 'ONE ROUND' : `FIRST TO ${d.need}`, 800, 128, 20, '#8e4a24', 'center'); }
    if (rose('jkz', !!d.zthrow)) { ring(475, 359, 170, '#8a5bd1', 0.3); shake(0.15); }
    drawHosto(475, 268, 62, voting || !d.zthrow);
    panel(330, 336, 290, 46, '#fff', 8);
    txt(voting ? 'HOW LONG A MATCH?' : agreed ? fmt(d.bo) : d.zthrow ? ICON[d.zthrow] : 'thinking...', 475, 360, 22, voting || agreed ? '#d9463b' : '#8a5bd1', 'center');
    ps.forEach((p, i) => {
      const x = cx(i), dn = d.done && d.done[p.id], th = d.throws && d.throws[p.id], w = (d.wins || {})[p.id] || 0, h = (d.hw || {})[p.id] || 0;
      const line = voting ? (d.votes && d.votes[p.id] ? 'VOTED' : '...') : agreed ? fmt(d.votes[p.id] || d.bo) : dn > 0 ? `BEAT HIM ${w}-${h}` : dn < 0 ? `LOST ${w}-${h}` : th && d.zthrow ? ICON[th] : th ? 'LOCKED' : '...';
      // a party hat reached the throw word at 424; with six or more, YOU 0 - 1 HOSTO ran into the next one as one long line
      txtFit(line, x, 416, rowW(n) / n - 8, 18, dn < 0 ? '#d9463b' : dn > 0 ? '#2faa4a' : INK, 'center');
      if (!voting && !agreed && d.bo > 1 && !dn) txtFit(n > 5 ? `${w} - ${h}` : `YOU ${w} - ${h} HOSTO`, x, 394, rowW(n) / n - 8, n > 5 ? 17 : 15, '#8e4a24', 'center');
      if (rose('jkw' + K(p), dn > 0)) { spark('confetti', x, 460, 18, { speed: 340 }); react(K(p), 'cheer', 3); }
      if (rose('jkl' + K(p), dn < 0)) { pow(x, FEET - 40, 80, '#d9463b'); react(K(p), 'ko', 3); }
      if (rose('jkt' + K(p), !!(th && d.zthrow) && !dn)) { const wins = { rock: 'scissors', paper: 'rock', scissors: 'paper' }; if (wins[th] === d.zthrow) { spark('star', x, 424, 6, { speed: 240 }); react(K(p), 'cheer', 1.2); } else if (wins[d.zthrow] === th) react(K(p), 'shock', 1.2); }
      who(p, x, FEET, big(n), { alpha: dn < 0 ? 0.35 : 1, mood: dn < 0 ? 'sad' : '', hop: dn > 0 || (!dn && !th && !voting) });
      nameUnder(p, x, NAMEY, n, i);
    });
  }
  if (m.id === 'math') {
    txt(`QUESTION ${d.q || 1} / ${d.total || 5}`, 475, 128, 20, '#8e4a24', 'center');
    wobText((d.question || '') + ' = ' + (d.answer != null ? d.answer : '?'), 475, 230, 76, '#3fb0a8', 9);
    ps.forEach((p, i) => {
      const x = cx(i), ok = d.answer != null && (d.correct || []).includes(p.id);
      txtFit(((d.points || {})[p.id] || 0) + ' pts', x, 400, rowW(n) / n - 8, 20, ok ? '#2faa4a' : INK, 'center');
      drawBlob(x, 510, 48, p.char, { hop: ok });
      nameUnder(p, x, 536, n, i);
    });
  }
  const lab = (text, x, y, color = INK, size = 15) => txtFit(text, x, y, rowW(n) / n - 8, size, color, 'center');
  if (m.id === 'stack') {
    const vals = d.scores || {}, max = Math.max(10, ...Object.values(vals));
    timeBar(d.left ?? 0, d.duration || 1, 114);
    ps.forEach((p, i) => {
      const v = vals[p.id] || 0, x = cx(i), bw = Math.min(56, rowW(n) / n - 24);
      for (let k = 0; k < v; k++) { const h = 200 / max; wobRect(x - bw / 2, 510 - (k + 1) * h, bw, h - 2, i * 7 + k, 1); fillStroke(k % 2 ? '#f0c22a' : '#e8553a', 2); }
      const top = 510 - v * (200 / max);
      const dv = diff('stk' + K(p), v);
      if (dv > 0) { spark('dust', x, top + 4, 6, { w: bw }); react(K(p), 'cheer', 0.35); }
      if (dv < 0) { pow(x, top, 80, '#d9463b', 'CRASH'); spark('other', x, top, 12, { color: '#e8553a', speed: 300 }); shake(0.25); react(K(p), 'shock', 1.2); }
      who(p, x, top, 40, { hop: false, mood: 'effort' });
      txt(String(v), x, top - 90, 24, INK, 'center');
      nameUnder(p, x, 534, n, i);
    });
  }
  if (m.id === 'stools') {
    const music = d.state === 'music';
    txt(`ROUND ${d.round || 1}`, 150, 128, 20, '#8e4a24', 'center');
    txt(`${d.stools || 0} stool${d.stools === 1 ? '' : 's'} for ${(d.alive || []).length}`, 800, 128, 18, '#8e4a24', 'center');
    if (rose('stsit', d.state === 'stop')) { ring(475, 220, 320, '#2faa4a', 0.35); shake(0.3); }
    wobText(music ? 'MUSIC...' : d.state === 'stop' ? 'SIT!!!' : 'TIME!', 475, 220, music ? 84 : 110, music ? '#8a5bd1' : d.state === 'stop' ? '#2faa4a' : '#8e4a24', 10);
    if (music) for (let k = 0; k < 5; k++) { const nx = 170 + k * 150, ny = 300 + Math.sin(t * 5 + k * 1.7) * 14; ctx.beginPath(); ctx.ellipse(nx, ny, 9, 7, -0.4, 0, 7); fillStroke('#8a5bd1', 2); ctx.beginPath(); ctx.moveTo(nx + 8, ny - 2); ctx.lineTo(nx + 8, ny - 30); ctx.lineTo(nx + 20, ny - 24); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); }
    { // the stools still free stand in a row on the stage, so the room can count them
      const free = Math.max(0, (d.stools || 0) - Math.min(d.stools || 0, (d.sat || []).length));
      for (let k = 0; k < free; k++) { const sx = 475 + (k - (free - 1) / 2) * 74, sy = 352; quiet(() => { wobRect(sx - 24, sy, 48, 10, 700 + k, 1); fillStroke('#c8803a', 3); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - 17, sy + 10); ctx.lineTo(sx - 21, sy + 30); ctx.moveTo(sx + 17, sy + 10); ctx.lineTo(sx + 21, sy + 30); ctx.stroke(); }); }
    }
    ps.forEach((p, i) => {
      const x = cx(i), out = d.out && d.out[p.id] != null, early = (d.early || []).includes(p.id), si = (d.sat || []).indexOf(p.id), seated = si >= 0 && si < d.stools;
      const text = out ? 'OUT' : early ? 'TOO EARLY' : si >= 0 ? (seated ? 'SAT' : 'NO STOOL') : '';
      if (text) lab(text, x, 396, out || early || (si >= 0 && !seated) ? '#d9463b' : '#2faa4a');
      if (seated) { const f = FEET - 20; wobRect(x - 34, f, 68, 11, i, 1); fillStroke('#c8803a', 3); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 25, f + 11); ctx.lineTo(x - 29, f + 26); ctx.moveTo(x + 25, f + 11); ctx.lineTo(x + 29, f + 26); ctx.stroke(); }
      if (rose('sts' + K(p), seated)) { spark('dust', x, FEET, 8, { w: 60 }); react(K(p), 'cheer', 1.4); }
      if (rose('stn' + K(p), si >= 0 && !seated)) { pow(x, FEET - 40, 80, '#d9463b'); react(K(p), 'shock', 1.6); }
      if (rose('ste' + K(p), early)) { pow(x, FEET - 40, 90, '#d9463b', 'EARLY'); react(K(p), 'ko', 1.6); }
      who(p, x + (music && !out && !early ? Math.sin(t * 5 + i * 1.3) * 10 : 0), seated ? FEET - 20 : FEET, big(n) * 0.95, { hop: music && !out && !early, alpha: out ? 0.35 : 1, mood: out || early ? 'sad' : '', rot: music && !out && !early ? Math.sin(t * 5 + i * 1.3) * 0.16 : 0, lean: 0 });
      nameUnder(p, x, NAMEY, n, i);
    });
  }
  if (m.id === 'tug') {
    const [red, blue] = m.teams || [[], []];
    timeBar(d.left ?? 0, d.duration || 1, 114);
    txt('RED TEAM', 190, 160, 24, '#d9463b', 'center'); txt('BLUE TEAM', 760, 160, 24, '#4a6fd1', 'center');
    const px = 475 + (d.pos || 0) * 250;
    ctx.strokeStyle = '#8e4a24'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(110, 318); ctx.lineTo(840, 318); ctx.stroke();
    for (const [gx, col] of [[225, '#d9463b'], [725, '#4a6fd1']]) { ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(gx, 250); ctx.lineTo(gx, 370); ctx.stroke(); ctx.setLineDash([]); }
    { const pull = diff('tugp', d.pos || 0); if (Math.abs(pull) > 0.004) spark('dust', px, 322, 1, { w: 30 }); if (rose('tugw', !!d.winner)) { spark('confetti', px, 280, 34, { speed: 420 }); shake(0.35); }
      ctx.strokeStyle = '#8e4a24'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (const [x0, dir] of [[0, 1], [950, -1]]) { ctx.beginPath(); ctx.moveTo(px - dir * 30, 318); ctx.quadraticCurveTo((px + x0) / 2, 400 + Math.sin(t * 30) * (d.winner ? 0 : 2), x0 + dir * 20, 480); ctx.stroke(); } ctx.lineCap = 'butt'; } // the rope comes down to the hands that are pulling it
    quiet(() => drawSoup(px + (d.winner ? 0 : Math.sin(t * 40) * 1.5), 300, 64, false));
    if (d.winner) wobText(d.winner === 'tie' ? 'A TIE?!' : d.winner.toUpperCase() + ' WINS!', 475, 222, 56, d.winner === 'red' ? '#d9463b' : d.winner === 'blue' ? '#4a6fd1' : '#8e4a24', 8);
    const side = (ids, x0, dir, col) => ids.forEach((id, k) => {
      const p = playerById(id); if (!p) return; const x = x0 + dir * k * 112;
      ctx.beginPath(); ctx.ellipse(x, 522, 44, 14, 0, 0, 7); ctx.fillStyle = col; ctx.fill();
      const won = d.winner && d.winner !== 'tie' && (d.winner === 'red') === (dir > 0), lost = d.winner && d.winner !== 'tie' && !won;
      if (diff('tugt' + K(p), (d.taps || {})[id] || 0) > 0) spark('dust', x - dir * 18, 522, 1, { w: 26, size: 7 });
      who(p, x, 520, 72, { hop: !!won, mood: lost ? 'ko' : won ? 'cheer' : 'effort', rot: d.winner ? (lost ? dir * 0.9 : 0) : -dir * (0.3 + Math.sin(t * 14 + k) * 0.05), lean: 0 });
      txt(String((d.taps || {})[id] || 0), x, 582, 26, INK, 'center');
      txtFit(p.name, x, 554, 106, 16, INK, 'center');
    });
    side(red, 0, 1, '#d9463b'); side(blue, 950, -1, '#4a6fd1');
  }
  if (m.id === 'copy') {
    const PADC = ['#d9463b', '#4a6fd1', '#2faa4a', '#f0b429'];
    txt(`ROUND ${d.round || 1}: ${(d.seq || []).length} pads`, 475, 128, 20, '#8e4a24', 'center');
    if (d.state === 'input') timeBar(d.left ?? 0, d.duration || 1, 156);
    for (let i = 0; i < 4; i++) {
      const x = 475 + (i % 2 ? 98 : -98), y = 212 + (i > 1 ? 100 : 0), on = d.lit === i;
      if (rose('cpl' + i, on)) ring(x, y, 96, PADC[i], 0.6);
      if (on) glow(x, y, 160, PADC[i], 0.35);
      ctx.globalAlpha = on ? 1 : 0.45; wobRect(x - 88, y - 43, 176, 86, 700 + i, on ? 4 : 2); fillStroke(PADC[i], on ? 6 : 3);
      padShape(i, x, y, 24); ctx.globalAlpha = 1;
    }
    txt(d.state === 'show' ? 'WATCH...' : d.state === 'input' ? 'YOUR TURN' : 'TIME', 475, 376, 22, INK, 'center');
    ps.forEach((p, i) => {
      const x = cx(i), out = d.out && d.out[p.id] != null, bad = (d.failed || []).includes(p.id), pr = (d.prog || {})[p.id];
      lab(out ? 'OUT' : bad ? 'WRONG' : pr != null && d.state !== 'show' ? `${pr} / ${d.seq.length}` : '', x, 402, out || bad ? '#d9463b' : pr >= (d.seq || []).length ? '#2faa4a' : INK, 18);
      if (diff('cpp' + K(p), pr || 0) > 0) { spark('star', x, 490, 3, { speed: 200 }); if (pr >= (d.seq || []).length) { spark('confetti', x, 470, 12, { speed: 300 }); react(K(p), 'cheer', 1.5); } }
      if (rose('cpb' + K(p), bad)) { pow(x, FEET - 40, 80, '#d9463b', 'X'); react(K(p), 'ko', 1.8); }
      who(p, x, FEET, big(n), { alpha: out ? 0.35 : 1, mood: out || bad ? 'sad' : d.state === 'show' ? 'effort' : '', hop: pr >= (d.seq || []).length });
      nameUnder(p, x, NAMEY, n, i);
    });
  }
  if (m.id === 'colors') {
    txt(`QUESTION ${d.q || 1} / ${d.total || 6}`, 475, 128, 20, '#8e4a24', 'center');
    if (d.word && chg('colw', d.word + d.ink + (d.q || 0))) ring(475, 228, 300, '#fff', 0.3);
    if (d.word) wobText(d.word, 475, 228, 104, d.ink, 10); // no shapes beside it any more (playtest 3): read the ink
    txt(d.answer ? (d.honest ? 'No trick. It was ' + d.answer + '.' : 'It was printed in ' + d.answer + '.') : '', 475, 318, 20, d.honest ? '#d9463b' : INK, 'center');
    ps.forEach((p, i) => {
      const x = cx(i), ok = d.answer != null && (d.correct || []).includes(p.id);
      lab(((d.points || {})[p.id] || 0) + ' pts', x, 402, ok ? '#2faa4a' : INK, 22);
      if (rose('colr' + K(p), d.answer != null)) { if (ok) { spark('star', x, 402, 5, { speed: 260 }); react(K(p), 'cheer', 1.5); } else react(K(p), 'ko', 1.5); }
      who(p, x, FEET, big(n), { hop: ok });
      nameUnder(p, x, NAMEY, n, i);
    });
  }
  if (m.id === 'hotsoup') {
    txt(`POT ${d.round || 1}`, 150, 128, 20, '#8e4a24', 'center');
    txt(`passes: ${d.passes || 0}`, 800, 128, 18, '#8e4a24', 'center');
    if (d.boom) wobText('SPLASH!', 475, 366, 84, '#e8553a', 10);
    else txt((d.heat || 0) > 0.45 ? 'IT IS ABOUT TO GO' : 'PASS IT', 475, 366, 26, '#8e4a24', 'center');
    ps.forEach((p, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2, x = 475 + Math.cos(a) * 400, y = 398 + Math.sin(a) * 142;
      const out = d.out && d.out[p.id] != null, hold = d.holder === p.id && !d.boom, hot = (d.heat || 0) > 0.45;
      if (rose('hph' + K(p), hold)) { ring(x, y - 40, 56, '#e8553a'); spark('drop', x, y - 80, 4, { color: '#f0902a', speed: 160 }); }
      if (rose('hpb' + K(p), !!d.boom && d.holder === p.id)) { pow(x, y - 60, 150, '#f0902a'); spark('drop', x, y - 70, 34, { color: '#f0902a', speed: 520, size: 12 }); spark('smoke', x, y - 70, 10, { size: 16 }); shake(0.5); react(K(p), 'ko', 3); ps.forEach((q) => { if (q !== p) react(K(q), 'shock', 1.2, false); }); }
      who(p, x + (hold && hot ? Math.sin(t * 36) * 2.5 : 0), y, 66, { alpha: out ? 0.35 : 1, mood: out ? 'sad' : hold ? (hot ? 'scared' : 'effort') : hot && !d.boom ? 'worry' : '', hop: hold });
      txtFit(out ? 'OUT' : p.name, x, y + 18, 170, 16, out ? '#d9463b' : INK, 'center');
      if (d.holder === p.id) {
        const sh = (d.heat || 0) * 5, jx = (hash(i, boil()) - 0.5) * sh * 2, jy = (hash(i + 9, boil()) - 0.5) * sh * 2;
        const py = y - 104 + jy - (hold ? Math.abs(Math.sin(t * 7)) * 8 : 0);
        wobRect(x - 24 + jx, py - 12, 48, 26, 800, 1.5); fillStroke(d.boom ? '#55506a' : '#e8553a', 3);
        ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 24 + jx, py - 4); ctx.lineTo(x - 32 + jx, py - 4); ctx.moveTo(x + 24 + jx, py - 4); ctx.lineTo(x + 32 + jx, py - 4); ctx.stroke();
        if (!d.boom) for (let k = 0; k < 3; k++) { ctx.strokeStyle = 'rgba(42,22,12,.45)'; ctx.lineWidth = 2; ctx.beginPath(); const sx = x - 12 + k * 12 + jx, sy = py - 16 - ((t * 30 + k * 9) % 16); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + 5, sy - 6, sx, sy - 12); ctx.stroke(); }
      }
    });
  }
  if (m.id === 'favorite') {
    const picked = Object.keys(d.acts || {}).length;
    drawHosto(110, 300, 96, !!d.rule && !d.winners);
    if (d.rule) { txt(`HINT ${d.round || 1} / ${d.rounds || 3}`, 560, 150, 18, '#8e4a24', 'center'); txtMid('"' + d.rule + '"', 560, 232, 600, 28, 4, INK, 'center'); if (d.want) wobText(d.want + '!', 560, 330, 50, '#2faa4a', 8); }
    else { wobText(picked >= n ? 'HMMMM...' : 'IMPRESS ME', 560, 220, 70, '#8a5bd1', 9); txt(picked >= n ? 'The host is deciding.' : `Answers in: ${picked} / ${n}`, 560, 300, 20, INK, 'center'); }
    ps.forEach((p, i) => {
      const x = cx(i), act = (d.acts || {})[p.id], win = d.winners && d.winners.includes(p.id);
      if (d.winners) lab(win ? 'FAVORITE!' : 'meh', x, 392, win ? '#2faa4a' : '#8e4a24', 18);
      lab(act ? (d.winners ? act : 'OK') : '...', x, 416, INK, 16);
      if (rose('fav' + K(p), !!d.winners)) { if (win) { for (let h = 0; h < 3; h++) pop('<3', x + (h - 1) * 30, 480 - h * 12, { color: '#ff5ab4', size: 26, life: 1.4 + h * 0.2 }); spark('star', x, 450, 8, { speed: 260 }); react(K(p), 'cheer', 2.5); } else react(K(p), 'sad', 2.5, false); }
      who(p, x, FEET, big(n), { hop: !!win, mood: d.winners && !win ? 'sad' : !d.winners && act ? 'smug' : '' });
      nameUnder(p, x, NAMEY, n, i);
    });
  }
  if (m.id === 'trapdoor' || m.id === 'rigged') {
    const trap = m.id === 'trapdoor', cnt = trap ? d.tiles || 6 : d.slices || 6, bw = 780 / cnt;
    const COL = ['#d9463b', '#f0b429', '#4a6fd1', '#5bb04a', '#e86fa8', '#8a5bd1'];
    const reveal = trap ? true : d.revealed;
    txt(trap ? `ROUND ${d.round || 1}` : 'Fewest bets wins', trap ? 150 : 475, 128, 20, '#8e4a24', 'center');
    for (let i = 0; i < cnt; i++) {
      const x = 85 + i * bw + bw / 2, gone = trap && d.dropped && d.dropped.includes(i), wins = !trap && d.win && d.win.includes(i);
      if (trap) { wobRect(x - 54, 300, 108, 34, 600 + i, 2); fillStroke(gone ? '#1a0e08' : '#c8803a', 4); if (!gone) txt(String(i + 1), x, 318, 20, '#fff4d6', 'center', 4); }
      else { wobRect(x - 54, 170, 108, 70, 600 + i, 2); fillStroke(COL[i], wins ? 7 : 4, wins ? '#2faa4a' : INK); txt(String(i + 1), x, 206, 34, '#fff', 'center', 5); if (wins) txt('WINS', x, 262, 18, '#2faa4a', 'center'); }
      const here = reveal ? ps.filter((p) => d.picks && d.picks[p.id] === i && !(d.out && d.out[p.id] != null && d.out[p.id] < d.round)) : [];
      here.forEach((p, k) => {
        const per = 3, row = Math.floor(k / per), inRow = Math.min(per, here.length - row * per), col = k % per;
        const bx = x + (col - (inRow - 1) / 2) * 36;
        if (trap) drawBlob(bx, (gone ? 372 : 304) - row * 46 * (gone ? -1 : 1), 32, p.char, { alpha: gone ? 0.4 : 1, mood: gone ? 'sad' : '', hop: !gone && !!d.dropped });
        else drawBlob(bx, 330 + row * 52, 32, p.char, { hop: !!wins });
      });
    }
    const waiting = ps.filter((p) => (!d.picks || d.picks[p.id] == null) && !(d.out && d.out[p.id] != null)).map((p) => p.name);
    const outs = trap ? ps.filter((p) => d.out && d.out[p.id] != null && d.out[p.id] < d.round) : [];
    outs.forEach((p, k) => drawBlob(110 + k * 44, 500, 28, p.char, { alpha: 0.35, mood: 'sad' }));
    if (outs.length) txt('fell earlier', 110 + outs.length * 44 + 40, 486, 13, '#8e4a24');
    if (reveal && waiting.length) stillPicking(waiting);
    else txtFit(!reveal ? `Bets locked in: ${Object.keys(d.picks || {}).length} / ${n}` : trap ? (d.dropped ? 'Look out below!' : 'Hold on...') : 'The bets are in.', 475, 548, 800, 18, INK, 'center');
  }
  if (m.id === 'landing') {
    const el = d.start != null ? (gnow() - d.start) / SPEED : 0;
    const alt = d.done ? 0 : Math.max(0, Math.round(1000 * (1 - el / (d.dur || 1))));
    txt(`DROP ${d.drop || 1} / ${d.drops || 1}`, 150, 128, 20, '#8e4a24', 'center');
    txt(d.done ? 'GROUND' : alt + ' m', 475, 132, 26, alt < 250 ? '#d9463b' : '#3f7fd1', 'center');
    ctx.strokeStyle = '#5bb04a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-90, 552); ctx.lineTo(1040, 552); ctx.stroke();
    ps.forEach((p, i) => {
      const x = cx(i), op = d.opened ? d.opened[p.id] : undefined, splat = op === 0;
      const a = op != null ? op : alt, y = 282 + (1 - a / 1000) * 268;
      if (op > 0) { ctx.beginPath(); ctx.arc(x, y - 88, 42, Math.PI, 0); ctx.closePath(); fillStroke(charById(p.char).color, 3); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 42, y - 88); ctx.lineTo(x, y - 44); ctx.lineTo(x + 42, y - 88); ctx.stroke(); }
      if (splat) { ctx.beginPath(); ctx.ellipse(x, 550, 48, 11, 0, 0, 7); fillStroke(charById(p.char).color, 3); lab('SPLAT', x, 514, '#d9463b', 18); }
      else {
        const falling = op == null && !d.done;
        if (falling) quiet(() => { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) { const u = (t * 3 + k * 0.33 + i * 0.2) % 1, lx = x + (k - 1) * 24; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.moveTo(lx, y - 76 - u * 46); ctx.lineTo(lx, y - 100 - u * 46); ctx.stroke(); } ctx.globalAlpha = 1; ctx.lineCap = 'butt'; }); // the air going past
        quiet(() => who(p, x + (op > 0 && !d.done ? Math.sin(t * 2.2 + i) * 5 : 0), y, Math.min(62, big(n)), { mood: falling ? (a < 300 ? 'scared' : 'shock') : op > 0 ? 'cheer' : '', sy: falling ? 1.14 : 1, sx: falling ? 0.92 : 1, lean: 0, still: true, rot: op > 0 && !d.done ? Math.sin(t * 2.2 + i) * 0.1 : 0 }));
        if (op > 0 && d.done) lab(op + ' m', x, Math.min(514, y + 26), '#2faa4a', 18);
      }
      if (rose('ldo' + K(p), op > 0)) { ring(x, y - 84, 76, '#fff'); if (!d.done) pop(op + ' m', x, y - 142, { color: '#fff4d6', size: 24 }); }
      if (rose('lds' + K(p), splat)) { pow(x, 540, 120, charById(p.char).color); spark('dust', x, 548, 14, { w: 80, size: 12 }); shake(0.4); }
      if (rose('ldd' + K(p), op > 0 && !!d.done)) spark('dust', x, 552, 8, { w: 60 });
      nameUnder(p, x, NAMEY, n, i);
    });
  }
  if (m.id === 'steer') drawSteer(d, ps, n);
  if (m.id === 'ops') drawOps(d, ps);
  if (BIGDRAW[m.id]) { if (!m.lobby && !OWN_STAGE.has(m.id)) timeBar(d.left ?? 0, d.duration || 1, 114); BIGDRAW[m.id](d, ps); }
  if (MGDRAW[m.id]) MGDRAW[m.id](d, ps);
  if (!SELF_FX.has(m.id)) { drawFx(); drawSlam(); }
  if (m.id === 'orderup') {
    const len = (d.order || []).length, cw = Math.min(140, 760 / Math.max(1, len));
    txt(d.state === 'show' ? 'MEMORIZE!' : d.state === 'input' ? 'YOUR TURN' : '', 475, 132, 20, '#8e4a24', 'center');
    (d.order || []).forEach((f, i) => {
      const x = 475 + (i - (len - 1) / 2) * cw, hide = d.state === 'input';
      wobRect(x - cw / 2 + 6, 180, cw - 12, 110, 500 + i, 2); fillStroke(hide ? '#e8d3b0' : '#fff3a8', 4);
      txt(String(i + 1), x, 200, 16, '#8e4a24', 'center');
      txtFit(hide ? '?' : f, x, 246, cw - 28, hide ? 44 : 28, hide ? '#b09a7a' : INK, 'center');
    });
    ps.forEach((p, i) => {
      const x = cx(i), bad = (d.failed || []).includes(p.id), fin = (d.finished || []).includes(p.id);
      if (d.state !== 'show') lab(bad ? 'WRONG' : fin ? 'PERFECT' : `${(d.prog || {})[p.id] || 0} / ${len}`, x, 418, bad ? '#d9463b' : fin ? '#2faa4a' : INK, 16);
      drawBlob(x, 510, 46, p.char, { hop: fin, mood: bad ? 'sad' : '' });
      nameUnder(p, x, 536, n, i);
    });
  }
}
function drawSteer(d, ps, n) {
  timeBar(d.left ?? 0, d.duration || 1, 114);
  const step = Math.min(64, 400 / n), x0 = 230, x1 = 850;
  const carAt = (i) => [x0 + Math.max(0, Math.min(1, (d.prog[ps[i].id] || 0) / (d.len || 1))) * (x1 - x0 - 30), 150 + i * step + step / 2];
  const box = crashBox(d, ps, carAt, 164 + n * step, step), word = (x, y, fn) => (under(box, x, y) ? quiet(fn) : fn()); // words behind the crash cam do not count as on screen
  lift(8, 136, 934, n * step + 28);
  panel(8, 136, 934, n * step + 28, PAPER, 5);
  // finish line
  quiet(() => { for (let k = 0; k < Math.ceil(n * step / 12); k++) { ctx.fillStyle = k % 2 ? INK : '#fff'; ctx.fillRect(x1 + 6, 150 + k * 12, 12, 12); ctx.fillStyle = k % 2 ? '#fff' : INK; ctx.fillRect(x1 + 18, 150 + k * 12, 12, 12); } });
  ps.forEach((p, i) => {
    const [x, y] = carAt(i);
    const out = d.done && d.done[p.id] === -1, fin = d.done && d.done[p.id] > 0, c = charById(p.char).color;
    const lv = d.lives[p.id] == null ? 3 : d.lives[p.id], ss = steerSt[p.id] || (steerSt[p.id] = { l: 3, at: -9 }); if (lv < ss.l) { ss.at = t; pow(x + 30, y, 70, '#ffe08a'); spark('smoke', x, y, 6, { size: 11 }); spark('star', x, y - 10, 6, { speed: 260 }); shake(0.2); } ss.l = lv;
    if (rose('stfin' + p.id, !!fin)) { spark('confetti', x1, y, 26, { speed: 380 }); ring(x1 + 16, y, 50, '#2faa4a'); }
    if (rose('stout' + p.id, !!out)) { pow(x, y, 96, '#d9463b', 'WRECKED'); spark('smoke', x, y, 10, { size: 15 }); shake(0.3); }
    if (!out && !fin && Math.random() < 0.2) spark('smoke', x - 38, y + 12, 1, { size: 6, life: 0.5 });
    const crash = t - ss.at; // seconds since this car last hit something
    wobRect(x0 - 20, y - step * 0.36, x1 - x0 + 40, step * 0.72, 200 + i, 1); fillStroke('#7a7a86', 3);
    quiet(() => { ctx.fillStyle = '#fffaf0'; for (let dx = ((t * -60) % 40); dx < x1 - x0; dx += 40) if (dx > 0) ctx.fillRect(x0 + dx, y - 2, 20, 4); });
    word(60, y, () => txtFit(p.name, 20, y, 180, 16, out ? '#b04a2a' : INK));
    quiet(() => {
      const lives = d.lives[p.id] == null ? 3 : d.lives[p.id];
      for (let h = 0; h < 3; h++) { ctx.beginPath(); ctx.arc(30 + h * 16, y + 16, 5, 0, 7); ctx.fillStyle = h < lives ? '#e8324a' : '#c9b9a0'; ctx.fill(); }
      ctx.save(); ctx.translate(x, y + 2); ctx.rotate(out ? Math.PI : fin ? 0 : crash < 0.7 ? crash * 18 : Math.sin(t * 5 + i * 2) * 0.16);
      const s = Math.min(1, step / 56);
      wobRect(-34 * s, -8 * s, 68 * s, 22 * s, 300 + i, 1); fillStroke(c, 3);
      for (const wx of [-20, 20]) { ctx.beginPath(); ctx.arc(wx * s, 15 * s, 8 * s, 0, 7); fillStroke('#2a160c', 2); }
      drawBlob(0, -4 * s, 30 * s, p.char, { mood: out ? 'ko' : fin ? 'cheer' : crash < 0.9 ? 'shock' : 'dizzy', hop: !!fin });
      ctx.restore();
      if (!out && !fin) for (let q = 0; q < 2; q++) { const u = (t * 0.7 + q * 0.5 + i * 0.3) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(x + 14 + Math.sin(u * 7 + q) * 6, y - 22 * s - u * 26, 3 + u * 4, 0, 7); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; } // hic
      if (crash < 0.9 && !out) { for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; txt('*', x + Math.cos(a) * (20 + crash * 50), y + Math.sin(a) * (12 + crash * 26), 20, '#ffe08a', 'center', 3); } txt('CRASH!', x + 70, y - step * 0.2, Math.min(18, step * 0.34), '#d9463b', 'center', 3); }
      if (out) { ctx.fillStyle = 'rgba(90,90,100,.6)'; for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.arc(x + Math.sin(t * 3 + q) * 8, y - 24 - ((t * 30 + q * 14) % 40), 7 + q * 2, 0, 7); ctx.fill(); } }
    });
    if (fin) word(x1 + 62, y, () => txt('#' + (Object.values(d.done).filter((v) => v > 0 && v < d.done[p.id]).length + 1), x1 + 62, y, 22, '#2faa4a', 'center'));
    if (out) { const r = x < x1 - 170; word(x + (r ? 80 : -80), y, () => txt('WRECKED', x + (r ? 48 : -48), y + 2, Math.min(17, step * 0.3), '#ffe08a', r ? 'left' : 'right', 3)); } // a flipped car read as a drawing bug without it (AI playtest 1)
  });
  drawCrashCam(d, ps, box);
}
// Blob Ops on the TV: the whole warehouse from above, with a scoreboard.
const opsPos = {};
function drawOps(d, ps) {
  timeBar(d.left ?? 0, d.duration || 1, 114);
  const CS = 42, x0 = 30, y0 = 132, now = d.now || 0;
  quiet(() => {
    lift(x0 - 6, y0 - 6, OPS.MW * CS + 12, OPS.MH * CS + 12);
    wobRect(x0 - 6, y0 - 6, OPS.MW * CS + 12, OPS.MH * CS + 12, 400, 2); fillStroke('#efe2c2', 5);
    ctx.drawImage(planPic('ops', CS), x0, y0, OPS.MW * CS, OPS.MH * CS);
    ps.forEach((p, i) => {
      const s = d.pl && d.pl[p.id]; if (!s) return;
      const o = opsPos[p.id] || (opsPos[p.id] = { x: s.x, y: s.y });
      if (Math.hypot(s.x - o.x, s.y - o.y) > 3) { o.x = s.x; o.y = s.y; } // respawned: jump, do not slide across the map
      o.x += (s.x - o.x) * 0.3; o.y += (s.y - o.y) * 0.3;
      const x = x0 + o.x * CS, y = y0 + o.y * CS;
      if (rose('opd' + p.id, s.dead > 0)) { pow(x, y, 80, charById(p.char).color, 'SPLAT'); spark('drop', x, y, 14, { color: charById(p.char).color, speed: 320, size: 10 }); shake(0.2); }
      if (rose('opr' + p.id, !(s.dead > 0))) ring(x, y, 46, '#fff4d6');
      if (diff('opk' + p.id, s.k || 0) > 0) { pop('+1', x, y - 44, { color: '#d9463b', size: 22, life: 0.9 }); react('ops:' + p.id, 'cheer', 0.9); }
      if (rose('oph' + p.id, now - s.hurtAt < 300) && !(s.dead > 0)) spark('star', x, y - 6, 4, { speed: 220, size: 6 });
      if (rose('ops' + p.id, now - s.shotAt < 160) && !(s.dead > 0)) pow(x + Math.cos(s.a) * 26, y + Math.sin(s.a) * 26, 30, '#ffe08a');
      if (s.dead > 0) { ctx.globalAlpha = 0.5; txt('X', x, y, 26, '#d9463b', 'center'); ctx.globalAlpha = 1; return; }
      if (now - s.shotAt < 160) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; const r = OPS.ray(o.x, o.y, s.a); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(s.a) * Math.min(r.d, OPS.RANGE) * CS, y + Math.sin(s.a) * Math.min(r.d, OPS.RANGE) * CS); ctx.stroke(); }
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(s.a) * 22, y + Math.sin(s.a) * 22); ctx.stroke();
      ctx.globalAlpha = s.inv > 0 ? 0.5 : 1;
      actor('ops:' + p.id, x, y + 13, 30, p.char, { mood: now - s.hurtAt < 300 ? 'shock' : s.hp <= 40 ? 'worry' : '', lean: 0.7 });
      ctx.globalAlpha = 1;
      ctx.fillStyle = INK; ctx.fillRect(x - 15, y - 26, 30, 6); ctx.fillStyle = s.hp > 40 ? '#5bb04a' : '#d9463b'; ctx.fillRect(x - 14, y - 25, 28 * s.hp / 100, 4);
    });
  });
  // scoreboard
  const rows = ps.map((p) => ({ p, s: (d.pl && d.pl[p.id]) || { k: 0 } })).sort((a, b) => b.s.k - a.s.k), sx = 690, step = Math.min(50, 390 / rows.length);
  panel(sx - 14, 146, 264, rows.length * step + 22, PAPER, 5);
  rows.forEach((r, i) => {
    const y = 172 + i * step;
    drawBlob(sx + 12, y + 13, Math.min(30, step * 0.62), r.p.char, {});
    txtFit(r.p.name, sx + 36, y, 150, 17, INK);
    txt(String(r.s.k), sx + 232, y, 24, '#d9463b', 'right');
  });
  const f = (d.feed || []).filter((x) => now - x.at < 3500).slice(-1)[0];
  if (f) txtFit(`${f.a} splatted ${f.b}`, 345, 618, 620, 20, '#8e4a24', 'center');
  killCam(d, ps);
}
// The kill cam: when somebody is on a streak, the TV cuts to the last two seconds through their eyes,
// like a replay on a worn tape. It plays a little slow, holds on the splat, and cuts back.
const cam = { id: 0, t0: 0 };
function killCam(d, ps) {
  const c = d.cam; if (!c || !c.frames.length || !ps[c.k]) return;
  if (cam.id !== c.id || cam.d !== d) { cam.id = c.id; cam.d = d; cam.t0 = t; }
  const el = t - cam.t0, span = (c.frames[c.frames.length - 1].t - c.frames[0].t) / 1000, PLAY = span / 0.7, HOLD = 1.1, IN = 0.22;
  if (el > PLAY + HOLD + IN) return;
  const x0 = 96, y0 = 190, w = 500, h = 310, hit = el > PLAY;
  // find the two taped moments either side of now and blend them
  const at = c.frames[0].t + Math.min(span, el * 0.7) * 1000; let i = 0; while (i < c.frames.length - 2 && c.frames[i + 1].t < at) i++;
  const A = c.frames[i], B = c.frames[Math.min(i + 1, c.frames.length - 1)], q = B.t > A.t ? Math.max(0, Math.min(1, (at - A.t) / (B.t - A.t))) : 1;
  const mix = (j) => { const a = A.s[j], b = B.s[j]; return { x: a[0] + (b[0] - a[0]) * q, y: a[1] + (b[1] - a[1]) * q, a: a[2] + OPS.wrap(b[2] - a[2]) * q, dead: a[3] }; };
  const eye = mix(c.k);
  quiet(() => {
    ctx.save();
    const jit = el < IN || el > PLAY + HOLD ? (hash(Math.floor(t * 40), 1) - 0.5) * 26 : (hash(Math.floor(t * 12), 2) > 0.9 ? 3 : 0);
    ctx.translate(jit, 0);
    wobRect(x0 - 8, y0 - 8, w + 16, h + 16, 430, 1.5); fillStroke(INK, 0);
    ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
    const COLW = 5, NC = Math.ceil(w / COLW), pk = Math.tan(OPS.FOV / 2), mid = y0 + h / 2, zb = [];
    ctx.fillStyle = '#3a2166'; ctx.fillRect(x0, y0, w, h / 2); ctx.fillStyle = '#e9d9b4'; ctx.fillRect(x0, mid, w, h / 2);
    for (let k = 0; k < NC; k++) {
      const ang = eye.a + Math.atan(((k + 0.5) / NC * 2 - 1) * pk), r = OPS.ray(eye.x, eye.y, ang), dist = Math.max(0.05, r.d * Math.cos(ang - eye.a)); zb[k] = dist;
      const hh = Math.min(h * 6, h / dist * 0.95), lw = Math.max(2, hh * 0.02);
      wallColumn(ctx, 'ops', r, x0 + k * COLW, COLW + 0.5, mid - hh / 2, hh);
      ctx.fillStyle = INK; ctx.fillRect(x0 + k * COLW, mid - hh / 2, COLW + 0.5, lw); ctx.fillRect(x0 + k * COLW, mid + hh / 2 - lw, COLW + 0.5, lw);
    }
    // everyone else, far ones first
    const vis = [];
    ps.forEach((p, j) => { if (j === c.k) return; const o = mix(j); if (o.dead) return; const dx = o.x - eye.x, dy = o.y - eye.y, depth = dx * Math.cos(eye.a) + dy * Math.sin(eye.a); if (depth > 0.2) vis.push([depth, -dx * Math.sin(eye.a) + dy * Math.cos(eye.a), p, j]); });
    vis.sort((a, b) => b[0] - a[0]);
    for (const [depth, lat, p, j] of vis) {
      const sx = x0 + w / 2 + lat / depth * (w / 2) / pk, col = Math.floor((sx - x0) / COLW); if (col < 0 || col >= NC || zb[col] < depth) continue;
      const size = h / depth * 0.45, fy = mid + h / depth * 0.43, splat = hit && j === c.v;
      if (splat) { const u = Math.min(1, (el - PLAY) / 0.35); ctx.save(); ctx.translate(sx, fy); ctx.scale(1 + u * 0.9, 1 - u * 0.75); drawBlob(0, 0, size, p.char, { mood: 'sad' }); ctx.restore(); }
      else drawBlob(sx, fy, size, p.char, {});
    }
    // the blaster, the shot and the crosshair
    const col = charById(ps[c.k].char).color, flashK = hit ? Math.max(0, 1 - (el - PLAY) / 0.25) : 0;
    if (flashK > 0) { ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 + w * 0.66, y0 + h - 60); ctx.lineTo(x0 + w / 2, mid); ctx.stroke(); ctx.fillStyle = `rgba(255,255,255,${0.7 * flashK})`; ctx.fillRect(x0, y0, w, h); }
    ctx.save(); ctx.translate(x0 + w * 0.7, y0 + h + 14 + flashK * 10); ctx.rotate(-0.42); ctx.beginPath(); ctx.moveTo(-30, 10); ctx.lineTo(-11, -96); ctx.lineTo(11, -96); ctx.lineTo(30, 10); ctx.closePath(); fillStroke(col, 5); ctx.restore();
    ctx.strokeStyle = hit ? '#ff5a4a' : '#fff4d6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x0 + w / 2, mid, 10, 0, 7); ctx.moveTo(x0 + w / 2 - 20, mid); ctx.lineTo(x0 + w / 2 - 6, mid); ctx.moveTo(x0 + w / 2 + 6, mid); ctx.lineTo(x0 + w / 2 + 20, mid); ctx.stroke();
    // worn tape: scan lines and a band of static that rolls down
    ctx.fillStyle = 'rgba(20,8,30,.16)'; for (let y = y0; y < y0 + h; y += 4) ctx.fillRect(x0, y, w, 1.5);
    const by = y0 + ((t * 90) % (h + 40)) - 20; ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x0, by, w, 14);
    if (el < IN || el > PLAY + HOLD) for (let k = 0; k < 40; k++) { ctx.fillStyle = hash(k, Math.floor(t * 30)) > 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(20,8,30,.6)'; ctx.fillRect(x0, y0 + hash(k, Math.floor(t * 30), 3) * h, w, 3 + hash(k, 5) * 9); }
    ctx.restore();
  });
  panel(x0 + 6, y0 - 26, 176, 34, '#d9463b', 431); txt('KILL CAM', x0 + 106, y0 - 8, 20, '#fff', 'center');
  quiet(() => { if (Math.floor(t * 2) % 2) { ctx.beginPath(); ctx.arc(x0 + 26, y0 - 9, 7, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); } });
  panel(x0 + w - 300, y0 + h - 8, 294, 34, PAPER, 432); txtFit(`${ps[c.k].name}  ${c.streak} IN A ROW`, x0 + w - 153, y0 + h + 10, 270, 18, INK, 'center');
  if (hit) wobText('SPLAT!', x0 + w / 2, y0 + 70, 46, '#ffe08a', 8, 5);
}
// The warm-up before a big game: the game running for practice on the left, the controls and who is ready on the right.
export function drawReadyUp(CONTROLS, RULES) {
  const m = S.mg, ps = parts(), n = ps.length, fx = 36, fy = 96, fw = 730, k = fw / 950, fh = Math.round(570 * k);
  drawSet(setOf(m.id), 0.55);
  wobText(m.name, fx + fw / 2, 52, 46, m.color, 8, 4, 700);
  quiet(() => {
    ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
    ctx.translate(fx, fy); ctx.scale(k, k); ctx.translate(0, -86);
    ctx.save(); ctx.translate(-OX, 0); drawSet(setOf(m.id), 0.2); ctx.restore();
    if (m.data && Object.keys(m.data).length) drawMg(); else { ctx.save(); ctx.translate(-OX, 0); drawCast(); ctx.restore(); } // nothing to practice: the cast waits on the set
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.strokeRect(fx, fy, fw, fh);
  });
  // the tag hangs under the frame: higher up it covered the bottom row of the game's own score strip (AI playtest 1 video)
  panel(fx + fw / 2 - 110, fy + fh - 6, 220, 34, '#f0b429', 701); txt('WARM UP', fx + fw / 2, fy + fh + 12, 18, INK, 'center');
  panel(fx + 20, fy + fh + 31, fw - 40, 50, PAPER, 702);
  { // how to win, up for the whole warm-up. A game with two sides has a line for each
    const cs = cardsOf(m); if (cs.length === 1) txtFit('TO WIN: ' + cs[0].goal, fx + fw / 2, fy + fh + 57, fw - 70, 26, INK, 'center');
    else cs.forEach((c, i) => txtFit(`${c.who}: ${c.goal}`, fx + fw / 2, fy + fh + 45 + i * 23, fw - 70, 19, i ? '#2f4f9a' : '#a8281c', 'center'));
  }
  const one = m.solo && playerById(m.solo); // one against everyone: say who
  if (m.duel || m.teams || one) { panel(fx + fw - 214, fy - 18, 222, 36, m.duel ? '#d9463b' : m.teams ? '#4a6fd1' : '#8a5bd1', 705); txtFit(m.duel ? `WINNER TAKES ${m.duel.pot}` : m.teams ? 'RED vs BLUE' : one.name + ' vs ALL', fx + fw - 103, fy + 1, 200, 18, '#fff', 'center'); }
  // controls: a row for each stick and button in the big games, a picture of the phone for the rest
  const rules = (RULES && RULES[m.id]) || null; // rules spelled out, one numbered line each (Black Market)
  const rx = 800, rw = 444, rows = rules ? [] : CONTROLS[m.id] || [], rh = 54, ch = rules ? rules.length * 50 + 44 : rows.length ? rows.length * rh + 52 : 222;
  panel(rx, 96, rw, ch, PAPER, 703);
  txt(rules ? 'THE RULES' : rows.length ? 'CONTROLS' : 'ON YOUR PHONE', rx + 20, 122, 20, '#8a5bd1');
  if (rules) rules.forEach((line, i) => { const y = 162 + i * 50; quiet(() => { ctx.beginPath(); ctx.arc(rx + 34, y, 16, 0, 7); fillStroke(i === rules.length - 1 ? '#7dff8a' : '#ffe08a', 3.5); }); txt(String(i + 1), rx + 34, y + 1, 20, INK, 'center'); txtMid(line, rx + 62, y, rw - 78, 18, 2, INK); });
  else if (!rows.length) {
    quiet(() => phonePic(ctlOf(m.id), rx + 84, 214, 0.62));
    (m.desc || []).slice(0, 2).forEach((line, i) => txtMid(line, rx + 168, 178 + i * 66, rw - 190, 17, 3, i ? '#8e4a24' : INK));
  }
  rows.forEach(([pic, what, how], i) => {
    const y = 168 + i * rh, ix = rx + 44;
    quiet(() => {
      if (pic === 'stick') { ctx.beginPath(); ctx.arc(ix, y, 19, 0, 7); fillStroke('#e9d9b4', 3.5); ctx.beginPath(); ctx.arc(ix + Math.cos(t * 3) * 7, y + Math.sin(t * 3) * 7, 9, 0, 7); fillStroke('#ffe08a', 3); }
      else if (pic === 'drag') { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ix - 17, y); ctx.lineTo(ix + 17, y); ctx.moveTo(ix - 17, y); ctx.lineTo(ix - 9, y - 8); ctx.moveTo(ix - 17, y); ctx.lineTo(ix - 9, y + 8); ctx.moveTo(ix + 17, y); ctx.lineTo(ix + 9, y - 8); ctx.moveTo(ix + 17, y); ctx.lineTo(ix + 9, y + 8); ctx.stroke(); ctx.lineCap = 'butt'; }
      else { ctx.beginPath(); ctx.arc(ix, y + 3, 18, 0, 7); fillStroke(INK, 3); ctx.beginPath(); ctx.arc(ix, y + (Math.sin(t * 5 + i) > 0.6 ? 2 : -1), 18, 0, 7); fillStroke(colorOf(m.id, what) !== '#e8553a' ? colorOf(m.id, what) : pic === 'btn2' ? '#4a6fd1' : '#e8553a', 3.5); } // the color it has on the phone
    });
    txt(what, rx + 82, how ? y - 9 : y + 1, 24, INK);
    if (how) txtFit(how, rx + 82, y + 16, rw - 100, 17, '#8e4a24');
  });
  // who is ready
  const py = 96 + ch + 14, cols = n > 4 ? 2 : 1, per = Math.ceil(n / cols), ph2 = 612 - py, rh2 = Math.min(58, (ph2 - 60) / per);
  panel(rx, py, rw, ph2, PAPER, 704);
  const rd = ps.filter((p) => p.ready).length, left = m.lobby ? Math.max(0, m.lobby.dur - (gnow() - m.lobby.t0) / SPEED) : 0;
  txt(rd === n ? 'ALL READY!' : 'ALL READY?', rx + 20, py + 26, 20, rd === n ? '#2faa4a' : '#8a5bd1');
  txt(`starts in ${Math.ceil(left / 1000)}`, rx + rw - 20, py + 26, 15, '#8e4a24', 'right');
  ps.forEach((p, i) => {
    const c = Math.floor(i / per), x = rx + 16 + c * (rw / cols), y = py + 48 + rh2 / 2 + (i - c * per) * rh2, w = rw / cols - 24;
    quiet(() => { wobRect(x, y - rh2 / 2 + 3, w, rh2 - 6, 710 + i, 1); fillStroke(p.ready ? '#c9f0b0' : '#efe2c2', 3); });
    const shout = heckles.find((h) => h.pid === p.id); // a shout shows in the shouter's own row, so it covers nothing
    drawBlob(x + 24, y + rh2 * 0.3, Math.min(34, rh2 * 0.62), p.char, { hop: p.ready || !!shout });
    if (rh2 <= 44 && shout) txtFit(`"${shout.text}"`, x + 48, y, w - 56, 16, '#d9463b'); // a short row: the shout stands in for the name a moment
    else txtFit(p.name, x + 48, y - (rh2 > 44 ? 7 : 0), rh2 <= 44 && cols === 1 ? w - 260 : w - 56, 16, INK);
    if (rh2 > 44 && shout) txtFit(`"${shout.text}"`, x + 48, y + 13, w - 56, 15, '#d9463b');
    else if (rh2 > 44) { const d2 = m.did && m.did[p.id], on = m.active && m.active[p.id] === 1; txtFit(p.ready ? 'READY' : d2 || (on ? 'trying it out' : 'LOOK AT YOUR PHONE'), x + 48, y + 13, w - 56, 15, p.ready || d2 ? '#2a8a3e' : on ? '#6a3a1a' : '#c23a2a'); } // who has done the thing, who has moved, who has not
    else if (!p.ready && cols === 1 && !shout) { const d2 = m.did && m.did[p.id], on = m.active && m.active[p.id] === 1; txtFit(d2 || (on ? 'trying it out' : 'LOOK AT YOUR PHONE'), x + w - 12, y, 190, 14, d2 ? '#2a8a3e' : on ? '#6a3a1a' : '#c23a2a', 'right'); }
    else if (p.ready) quiet(() => { ctx.strokeStyle = '#2faa4a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + w - 26, y); ctx.lineTo(x + w - 20, y + 6); ctx.lineTo(x + w - 10, y - 8); ctx.stroke(); ctx.lineCap = 'butt'; });
  });
  const h = m.house, beat = h && Math.floor(t / 4) % 2; // the number to beat, taking turns with the reminder
  txtFit(beat ? `HOUSE RECORD: ${h.label.toUpperCase()}, ${h.who}` : 'TAP READY WHEN YOU HAVE GOT IT', fx + fw / 2, 630, fw - 20, 20, beat ? '#c23a2a' : '#8e4a24', 'center', 5);
}
// Each Copy Blob pad has its own shape as well as its own color, so color is never the only clue.
function padShape(i, x, y, r) {
  ctx.beginPath();
  if (i === 0) ctx.arc(x, y, r, 0, 7);
  else if (i === 1) ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
  else if (i === 2) { ctx.moveTo(x, y - r * 1.05); ctx.lineTo(x + r * 1.1, y + r * 0.85); ctx.lineTo(x - r * 1.1, y + r * 0.85); ctx.closePath(); }
  else { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.5 : r * 1.15; k ? ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); }
  fillStroke('#fff4d6', 3);
}
// Who is still picking. Eight long names on one line shrank to unreadable 8-point text: two lines first, then a count.
function stillPicking(names) {
  const line = 'Still picking: ' + names.join(', ');
  font(18); if (ctx.measureText(line).width <= 800) { txt(line, 475, 548, 18, INK, 'center'); return; }
  const lines = wrap(line, 800, 16);
  if (lines.length <= 2) lines.forEach((l, i) => txt(l, 475, 538 + i * 22, 16, INK, 'center'));
  else txt(`Still picking: ${names.length} players`, 475, 548, 18, INK, 'center');
}
// Winners first, big and loud. Then the scoreboard slides in and the coins get paid.
export function drawResults() {
  const m = S.mg, rs = m.results || [], age = m.resultsAt ? (gnow() - m.resultsAt) / SPEED / 1000 : 9;
  drawSet(setOf(m.id), 0.35);
  const tops = m.tops || [], winners = tops.map(playerById).filter(Boolean);
  const t0 = m.duel ? 1.3 : 2.3, listK = ease.outCubic(seg(age, t0, t0 + 0.5)); // the table comes up quickly: it is what people are waiting for
  quiet(() => {
    const title = !winners.length ? 'NOBODY WINS' : m.duel && winners.length === 2 ? 'A TIE!' : winners.length === 1 ? winners[0].name + ' WINS!'
      : m.teams ? (m.tie ? 'A TIE!' : m.teams[0].includes(winners[0].id) ? 'RED TEAM WINS!' : 'BLUE TEAM WINS!') : 'WINNERS!';
    const tk = ease.outBack(seg(age, 0.1, 0.45));
    const tcol = !winners.length ? '#8e4a24' : m.tie ? '#b8860b' : m.teams && !m.duel && winners.length > 1 ? (m.teams[0].includes(winners[0].id) ? '#d9463b' : '#4a6fd1') : '#d9463b';
    if (tk > 0) wobText(title, W / 2, 124 - listK * 44, 72 * tk * (1 - listK * 0.4), tcol, 10, 2, 1100);
    if (listK < 1) {
      ctx.globalAlpha = 1 - listK;
      const n = winners.length, sz = n > 4 ? 104 : n > 2 ? 150 : n > 1 ? 200 : 270, tall = (p) => (['tall'].includes(charById(p.char).shape) ? 0.84 : 1); // one winner fills half the screen
      winners.forEach((p, i) => { const k = ease.outBack(seg(age, 0.2 + i * 0.08, 0.6 + i * 0.08)); if (k > 0) drawBlob(W / 2 + (i - (n - 1) / 2) * Math.min(sz * 1.45, 900 / n), n > 2 ? 545 : 612, sz * k * tall(p), p.char, { hop: true }); });
      rs.filter((r) => !tops.includes(r.pid)).map((r) => playerById(r.pid)).filter(Boolean)
        .forEach((p, i) => drawBlob(W / 2 + (i % 2 ? 1 : -1) * (winners.length ? 430 + Math.floor(i / 2) * 50 : 60 + Math.floor(i / 2) * 110), 566, 46, p.char, { mood: 'sad', alpha: 0.8 }));
      ctx.globalAlpha = 1;
    }
  });
  drawParticles(); // confetti over the winners, under the table
  if (listK <= 0) return;
  if (m.record) txtFit(`NEW HOUSE RECORD: ${m.record.label.toUpperCase()}, ${m.record.who}`, W / 2, 136, 900, 26, '#ffe08a', 'center', 7);
  ctx.save(); ctx.translate(OX, (1 - listK) * 640);
  // the board is as tall as the list, and sits in the middle of the stage
  const step = Math.min(56, 372 / Math.max(1, rs.length)), ph = rs.length * step + (m.betWinners || m.betLosers || m.betBack ? 64 : 34), py = 160 + (436 - ph) / 2;
  panel(110, py, 730, ph, PAPER, 3);
  if (m.betBack) txtFit('A TIE. BETS GO BACK:  ' + m.betBack.join('   '), 475, py + ph - 22, 680, 16, '#4a6fd1', 'center');
  else if (m.betWinners || m.betLosers) txtFit([m.betWinners && 'BET RIGHT:  ' + m.betWinners.join('  '), m.betLosers && 'BET WRONG:  ' + m.betLosers.join('  ')].filter(Boolean).join('     '), 475, py + ph - 22, 680, 17, '#4a6fd1', 'center');
  const teams2 = !m.duel && !m.free ? pairResults(rs) : null;
  if (teams2) drawPairResults(teams2, py + 14, (ph - (m.betWinners || m.betLosers || m.betBack ? 58 : 28)) / teams2.length, m.paid, tops);
  else rs.forEach((r, i) => {
    const p = playerById(r.pid); if (!p) return;
    const y = py + 40 + i * step - Math.max(0, 14 - step * 0.25);
    drawBlob(170, y + 16, Math.min(34, step * 0.66), p.char, { hop: tops.includes(r.pid) });
    txtFit(p.name, 206, y, 200, 22, INK);
    txtFit(r.label, 590, y, 330, 18, '#8e4a24', 'center');
    if (m.free) txt('#' + (i + 1), 810, y, 24, '#8e4a24', 'right'); // played from the admin menu for fun: places, no coins
    else txt((r.delta >= 0 ? '+' : '') + r.delta, 810, y, 26, !m.paid ? '#b09a7a' : r.delta > 0 ? '#2faa4a' : r.delta < 0 ? '#d9463b' : '#8e4a24', 'right');
  });
  ctx.restore();
}
void W; void H; void CREAM; void wrap; void txtWrap;

// BOARDOM TV screen. Runs the game (game.js) and draws it on one canvas.
//   draw.js      the hand-drawn drawing kit and the characters
//   tv_board.js  the Backlot board
//   tv_mg.js     the minigames
//   this file    lobby, sidebar, host bubble, overlays, sound, and the frame loop
import * as Game from './game.js?v=11271605';
import { HOST_NAME, ITEMS } from './content.js?v=11271605';
import { W, H, cv, ctx, INK, CREAM, PAPER, t, S, scale, offX, offY, setFrame, setScale, BOXES, box, quiet, hash, boil, wobRect, fillStroke, panel, font, txt, txtFit, wrap, txtWrap, wobText, playerById, drawBlob, drawHosto, drawSoup } from './draw.js?v=11271605';
import { drawBoard, drawWheel, drawLegend, tokenScreen } from './tv_board.js?v=11271605';
import { mgPanel, drawMgIntro, drawMg, drawCountdown, drawResults } from './tv_mg.js?v=11271605';

const JOIN_URL = (location.host + location.pathname.replace(/\/tv\/?(index\.html)?$/, '')).replace(/\/$/, '');

let time = 0, last = performance.now();
const pops = [];          // floating +coins text
const heckles = [];       // speech bubbles from phones
let typed = 0, lastSayId = -1;
let showPin = false;

// ---------------------------------------------------------------- sizing + keys
function resize() {
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
  const s = Math.min(cv.width / W, cv.height / H);
  setScale(s, (cv.width - W * s) / 2, (cv.height - H * s) / 2);
}
addEventListener('resize', resize); resize();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'f') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); return; }
  if (k === 'p') { showPin = !showPin; return; }
  if (k === ' ') { e.preventDefault(); Game.key('space'); return; }
  if (['enter', 'b', 'x', 'n', 'r'].includes(k)) Game.key(k);
});

// ---------------------------------------------------------------- sound (all synthesized placeholders)
let AC = null;
addEventListener('pointerdown', () => {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); play('join'); }
});
function tone(f, d, type = 'square', v = 0.08, slide = 0, delay = 0) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain();
  const t0 = AC.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t0 + d);
  g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + d + 0.02);
}
function noise(d, v = 0.1, delay = 0) {
  if (!AC) return;
  const len = AC.sampleRate * d, b = AC.createBuffer(1, len, AC.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = v;
  s.buffer = b; s.connect(g).connect(AC.destination); s.start(AC.currentTime + delay);
}
const SFX = {
  join: () => { tone(520, .08); tone(780, .12, 'square', .08, 0, .08); },
  pick: () => tone(660, .1, 'triangle', .12),
  turn: () => { tone(440, .1, 'triangle', .1); tone(660, .15, 'triangle', .1, 0, .1); },
  dice: () => { tone(300, .06); tone(500, .06, 'square', .08, 0, .06); tone(900, .15, 'square', .08, 0, .12); },
  step: () => tone(200 + Math.random() * 60, .05, 'triangle', .1),
  coin: () => { tone(988, .07, 'square', .06); tone(1319, .2, 'square', .06, 0, .07); },
  bad: () => tone(300, .35, 'sawtooth', .07, -200),
  sad: () => { tone(400, .2, 'triangle', .1, -50); tone(300, .35, 'triangle', .1, -80, .2); },
  soup: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'square', .07, 0, i * .1)),
  whoosh: () => noise(.35, .12),
  event: () => [400, 500, 400, 600].forEach((f, i) => tone(f, .08, 'triangle', .1, 0, i * .08)),
  drum: () => { for (let i = 0; i < 10; i++) noise(.05, .08, i * .07); tone(150, .3, 'sine', .2, -80, .7); },
  frenzy: () => [300, 400, 300, 400, 600].forEach((f, i) => tone(f, .12, 'sawtooth', .06, 0, i * .12)),
  mgstart: () => [392, 523, 659, 784, 659, 784].forEach((f, i) => tone(f, .1, 'square', .06, 0, i * .09)),
  tick: () => tone(880, .08, 'square', .07),
  go: () => tone(1320, .3, 'square', .08),
  draw: () => { noise(.2, .25); tone(1500, .25, 'square', .1); },
  bomb: () => { noise(.6, .3); tone(120, .5, 'sawtooth', .12, -80); },
  heckle: () => tone(700 + Math.random() * 300, .06, 'triangle', .06),
  note: () => tone([523, 659, 784, 659][Math.floor(Math.random() * 4)], .16, 'triangle', .07),
  pad0: () => tone(330, .3, 'triangle', .12), pad1: () => tone(415, .3, 'triangle', .12), pad2: () => tone(494, .3, 'triangle', .12), pad3: () => tone(622, .3, 'triangle', .12),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .2, 'square', .06, 0, i * .13)),
};
function play(n) { if (SFX[n]) SFX[n](); }

function onEvent(m) {
  if (m.kind === 'sfx') play(m.name);
  if (m.kind === 'pop') pops.push({ pid: m.pid, text: m.text, color: m.color, age: 0 });
  if (m.kind === 'heckle') { for (let i = heckles.length - 1; i >= 0; i--) if (heckles[i].pid === m.pid) heckles.splice(i, 1); heckles.push({ pid: m.pid, text: m.text, age: 0 }); play('heckle'); }
}

// ---------------------------------------------------------------- background: a game show studio
function drawBG() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1b52'); g.addColorStop(1, '#5b2d86');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // slow sunburst
  ctx.save(); ctx.translate(W * 0.36, H * 0.44); ctx.rotate(t * 0.03);
  ctx.fillStyle = 'rgba(255,255,255,.045)';
  for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI * 2 / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1400, -150); ctx.lineTo(1400, 150); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // stage floor
  ctx.fillStyle = '#3a2166'; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 585 + Math.sin(x * 0.011) * 6 + (hash(x, 3, boil()) - 0.5) * 2);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,8,30,.45)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let x = 0; x <= W; x += 40) { const y = 585 + Math.sin(x * 0.011) * 6 + (hash(x, 3, boil()) - 0.5) * 2; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  // marquee bulbs along the top
  for (let i = 0; i < 33; i++) {
    const on = (i + Math.floor(t * 2)) % 3 === 0;
    ctx.beginPath(); ctx.arc(20 + i * 38.75, 5, 4, 0, 7); ctx.fillStyle = on ? '#ffe08a' : '#8a6a3a'; ctx.fill();
  }
}

// ---------------------------------------------------------------- top bar, sidebar, host bubble
function drawTopBar() {
  panel(20, 12, 200, 40, CREAM, 4);
  txt(`TURN ${Math.max(1, Math.min(S.turn, S.maxTurns))} / ${S.maxTurns}`, 120, 33, 22, INK, 'center');
  if (S.frenzy) { panel(236, 12, 300, 40, '#d9463b', 5); txt('LAST 3 TURNS: DOUBLE SPACES', 386, 33, 16, '#fff', 'center'); }
  if (S.phase === 'board' && S.dice != null && !S.wheel) { panel(716, 12, 194, 40, '#fff', 7); txt('MOVES LEFT', 728, 33, 18, INK); txt(String(S.dice), 886, 33, 26, '#d9463b', 'center'); }
  if (S.phase === 'roll') {
    const n = S.players.filter((p) => p.roll != null).length;
    ctx.fillStyle = 'rgba(20,8,30,.5)'; ctx.fillRect(0, 232, 925, 150);
    quiet(() => wobText('EVERYBODY ROLL!', 462, 290, 70, '#fff4d6', 10));
    txt(`${n} of ${S.players.length} rolled`, 462, 352, 22, '#ffe08a', 'center', 5);
  }
}
const SB = { x: 935, w: 330 };
function sbRow(i) { const n = S.players.length, h = Math.min(72, 600 / n - 6); return { y: 14 + i * (h + 6), h }; }
function drawSidebar() {
  const ps = S.players; if (!ps.length) return;
  const { x, w } = SB;
  const curP = S.players[S.cur];
  ps.forEach((p, i) => {
    const { y, h } = sbRow(i);
    const isCur = curP && curP.id === p.id, y2 = y + h * 0.7;
    panel(x, y, w, h, isCur ? '#fff3a8' : p.asking ? '#dff0ff' : CREAM, 30 + i);
    drawBlob(x + 36, y + h - 8, h * 0.6, p.char, { hop: isCur });
    txtFit(p.name, x + 72, y + h * 0.32, 196, 22, !p.connected ? '#9a7a60' : p.bot ? '#6a3fb0' : INK);
    txt('#' + p.place, x + w - 12, y + h * 0.32, 20, p.place === 1 ? '#d9463b' : '#8e4a24', 'right');
    if (!p.connected) txt('(phone asleep?)', x + 72, y2, 14, '#b04a2a');
    else {
      drawSoup(x + 82, y2, 18, false); txt('x' + p.soups, x + 95, y2, 19, INK);
      ctx.beginPath(); ctx.arc(x + 148, y2, 9, 0, 7); fillStroke('#f0c22a', 2);
      txt(String(p.coins), x + 162, y2, 19, INK);
      // items in the pocket
      (p.items || []).slice(0, 2).forEach((it, k) => {
        const ix = x + 206 + k * 40;
        wobRect(ix, y2 - 10, 36, 20, 300 + i * 3 + k, 1); fillStroke('#9af0e0', 2);
        txt(ITEMS[it] ? ITEMS[it].code : '?', ix + 18, y2 + 1, 12, INK, 'center');
      });
      // this turn's roll
      if (p.roll != null) { wobRect(x + w - 40, y2 - 12, 26, 24, 320 + i, 1); fillStroke('#fff', 2.5); txt(String(p.roll), x + w - 27, y2 + 1, p.roll > 9 ? 13 : 17, '#d9463b', 'center'); }
    }
  });
  // how to get back in, always visible
  txt('ROOM ' + S.code, x + w / 2, 648, 26, CREAM, 'center', 5);
  txtFit(JOIN_URL, x + w / 2, 678, w, 16, '#cdb8ee', 'center', 3);
  if (S.net !== 'open') txt('signal lost. retrying...', x + w / 2, 702, 13, '#ff9a8a', 'center', 3);
}
function drawHostBubble() {
  if (!S.say) return;
  if (S.sayId !== lastSayId) { lastSayId = S.sayId; typed = 0; }
  typed += 1.4;
  const shown = S.say.slice(0, Math.floor(typed));
  drawHosto(72, 668, 50, shown.length < S.say.length);
  panel(150, 600, 760, 100, PAPER, 7);
  ctx.beginPath(); ctx.moveTo(152, 652); ctx.lineTo(128, 660); ctx.lineTo(152, 672); fillStroke(PAPER, 0);
  txt(HOST_NAME, 168, 617, 14, '#8a5bd1');
  // size from the full line so the text does not jump while it types
  let size = 22; while (size > 12 && wrap(S.say, 725, size).length > (size > 18 ? 2 : 3)) size -= 1;
  const y0 = size > 18 ? 645 : 640;
  quiet(() => txtWrap(shown, 168, y0, 725, size, INK));
  if (window.__collect) wrap(S.say, 725, size).forEach((l, i) => { font(size); box('text', 168, y0 + i * size * 1.25 - size * 0.36, 168 + ctx.measureText(l).width, y0 + i * size * 1.25 + size * 0.36, l); });
}
function drawPops(dt) {
  quiet(() => {
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i]; p.age += dt;
      if (p.age > 2) { pops.splice(i, 1); continue; }
      const pl = playerById(p.pid); if (!pl) continue;
      let x, y, rise = 40, size = 28;
      if (S.phase === 'board' && !S.wheel) { [x, y] = tokenScreen(pl); y -= 64; x = Math.min(880, Math.max(40, x)); }
      else {
        // off the board: show it as a little tag over the player's row
        const r = sbRow(S.players.indexOf(pl)); size = 18; font(size);
        const w = ctx.measureText(p.text).width + 20; x = SB.x + SB.w - 66 - w / 2; y = r.y + r.h * 0.3; rise = 0;
        wobRect(x - w / 2, y - 15, w, 30, 940 + S.players.indexOf(pl), 1.5); fillStroke(INK, 0);
      }
      ctx.globalAlpha = rise ? Math.min(1, 2 - p.age) : 1;
      txt(p.text, x, y - p.age * rise, size, p.color, 'center', rise ? 6 : 0);
      ctx.globalAlpha = 1;
    }
    for (let i = heckles.length - 1; i >= 0; i--) {
      const h = heckles[i]; h.age += dt;
      if (h.age > 2.2) { heckles.splice(i, 1); continue; }
      const idx = S.players.findIndex((p) => p.id === h.pid); if (idx < 0) continue;
      const r = sbRow(idx);
      font(18); const w = ctx.measureText(h.text).width + 24;
      const x = SB.x - 16 - w, y = r.y + r.h / 2 - 17 - Math.sin(Math.min(1, h.age * 4) * Math.PI / 2) * 4;
      ctx.globalAlpha = Math.min(1, (2.2 - h.age) * 3);
      wobRect(x, y, w, 34, 900 + idx, 2); fillStroke('#fff', 3);
      ctx.beginPath(); ctx.moveTo(x + w - 2, y + 10); ctx.lineTo(x + w + 12, y + 17); ctx.lineTo(x + w - 2, y + 24); fillStroke('#fff', 0);
      txt(h.text, x + w / 2, y + 18, 18, INK, 'center');
      ctx.globalAlpha = 1;
    }
  });
}

// ---------------------------------------------------------------- lobby
function drawLobby() {
  wobText('BOARDOM', 420, 82, 100, '#fff4d6', 14);
  txt('a party game hosted by Hosto Mosto', 420, 148, 20, '#e6d6ff', 'center', 4);

  // how to join
  panel(40, 178, 760, 168, PAPER, 2);
  txt('1. On your phone, go to', 64, 208, 20, INK);
  txtFit(JOIN_URL, 64, 246, 500, 32, '#4a6fd1');
  txt('2. Type in the room code', 64, 288, 20, INK);
  if (S.net === 'open') txt('No app needed. Any phone browser works.', 64, 322, 15, '#8e4a24');
  else txt('Connecting to the internet...', 64, 322, 15, '#d9463b');
  wobRect(590, 196, 190, 132, 21, 2); fillStroke('#fff3a8', 4);
  txt('ROOM CODE', 685, 218, 16, '#8e4a24', 'center');
  wobText(S.code, 685, 276, 66, '#d9463b', 8, 2, 170);

  // player slots
  for (let i = 0; i < S.maxPlayers; i++) {
    const p = S.players[i];
    const x0 = 40 + (i % 4) * 193, y0 = 366 + Math.floor(i / 4) * 124, cx = x0 + 90;
    panel(x0, y0, 180, 112, p ? '#fff3a8' : 'rgba(251,232,200,.35)', 60 + i);
    if (p) {
      if (p.char) drawBlob(cx, y0 + 80, 50, p.char, { hop: true, alpha: p.connected ? 1 : 0.45 });
      else txt('picking...', cx, y0 + 50, 16, '#8e4a24', 'center');
      txtFit(p.name + (p.bot ? ' (bot)' : ''), cx, y0 + 97, 164, 16, INK, 'center');
    } else txt('?', cx, y0 + 56, 40, 'rgba(251,232,200,.5)', 'center');
  }
  const vip = S.players.find((p) => p.connected && !p.bot);
  const ready = S.players.length > 0 && S.players.every((p) => p.char);
  if (vip) txtFit(`VIP: ${vip.name} starts the game from their phone`, 420, 640, 760, 20, '#fff4d6', 'center', 4);
  else if (S.players.length && ready) txt('Press ENTER to start a bot game', 420, 640, 20, '#fff4d6', 'center', 4);
  else txt('Waiting for players...', 420, 640, 20, '#fff4d6', 'center', 4);
  txt('TV keys: ENTER start  B add bot  X remove bot  F fullscreen  P admin', 420, 672, 13, '#cdb8ee', 'center', 3);
  if (!AC) txt('Click anywhere on this screen to turn on sound', 420, 698, 13, '#ffe08a', 'center', 3);

  // right column: how to play, Hosto Mosto, and what he is saying
  panel(830, 30, 420, 196, CREAM, 9);
  txt('HOW TO PLAY', 1040, 58, 24, '#d9463b', 'center');
  const n1 = txtWrap('Roll dice. Walk the board. Buy the Golden Soup for 20 coins. Win minigames for coins. Most soup wins.', 850, 94, 380, 17, INK);
  txtWrap('Your phone is your controller. Do not drop it in the soup.', 850, 94 + n1 * 21.25 + 16, 380, 17, '#4a6fd1');
  if (S.say !== undefined && S.sayId !== lastSayId) { lastSayId = S.sayId; typed = 0; }
  typed += 1;
  const shown = (S.say || '').slice(0, Math.floor(typed * 0.9));
  drawHosto(1040, 420, 104, shown.length < (S.say || '').length);
  panel(830, 548, 420, 150, PAPER, 7);
  ctx.beginPath(); ctx.moveTo(1020, 550); ctx.lineTo(1040, 528); ctx.lineTo(1060, 550); fillStroke(PAPER, 0);
  txt(HOST_NAME, 850, 570, 14, '#8a5bd1');
  let size = 19; while (size > 12 && wrap(S.say || '', 380, size).length > 4) size -= 1;
  quiet(() => txtWrap(shown, 850, 598, 380, size, INK));
}

function drawAwards() {
  mgPanel();
  wobText('BONUS SOUPS', 475, 126, 48, '#d9463b', 8);
  (S.awards || []).forEach((a, i) => {
    const y = 196 + i * 122;
    txt(a.title, 110, y, 26, '#4a6fd1');
    txt(a.desc, 110, y + 30, 15, '#8e4a24');
    const ws = a.winners.map(playerById).filter(Boolean);
    const gap = Math.min(64, 330 / Math.max(1, ws.length));
    ws.forEach((p, k) => drawBlob(520 + k * gap, y + 34, 42, p.char, { hop: true }));
    if (!ws.length) txt('nobody', 560, y + 10, 22, '#8e4a24');
    else txtFit(ws.map((p) => p.name).join(' & '), 500, y + 56, 320, 15, INK);
  });
}
function drawEnd() {
  wobText('FINAL RESULTS', 475, 84, 58, '#fff4d6', 10);
  const ranked = S.players.slice().sort((a, b) => a.place - b.place);
  const podium = [[475, 330, 140], [285, 370, 100], [665, 400, 70]];
  ranked.slice(0, 3).forEach((p, i) => {
    const [x, y, h] = podium[i];
    wobRect(x - 90, y, 180, h + 30, 500 + i, 3); fillStroke(['#f0c22a', '#d9d9e0', '#c8803a'][i], 4);
    txt('#' + p.place, x, y + 30, 38, INK, 'center');
    txt(`${p.soups} soup / ${p.coins} coins`, x, y + 62, 14, INK, 'center');
    const bs = i === 0 ? 104 : 78;
    drawBlob(x, y, bs, p.char, { hop: i === 0 });
    txtFit(p.name, x, y - bs * 1.72, 180, 24, '#fff', 'center', 6);
  });
  const rest = ranked.slice(3);
  rest.forEach((p, i) => txtFit(`#${p.place} ${p.name}  ${p.soups} soup  ${p.coins} coins`, rest.length > 2 ? (i % 2 ? 670 : 280) : 475, 512 + Math.floor(rest.length > 2 ? i / 2 : i) * 22, 370, 16, '#fff4d6', 'center', 3));
}

// ---------------------------------------------------------------- overlays
function dim(a = 0.6) { ctx.fillStyle = `rgba(20,8,30,${a})`; ctx.fillRect(0, 0, W, H); }
function drawPaused() {
  dim(0.7); BOXES.length = 0;
  wobText('PAUSED', W / 2, 310, 130, '#fff4d6', 14);
  txt('The show will be right back. Phones are frozen too.', W / 2, 420, 22, '#e6d6ff', 'center', 4);
}
function drawPin() {
  dim(0.75); BOXES.length = 0;
  panel(340, 200, 600, 300, PAPER, 5);
  txt('ADMIN', W / 2, 240, 30, '#d9463b', 'center');
  txt('On any phone or laptop, open', W / 2, 290, 18, INK, 'center');
  txtFit(JOIN_URL + '/admin', W / 2, 326, 560, 26, '#4a6fd1', 'center');
  txt(`ROOM ${S.code}     PIN ${S.pin}`, W / 2, 390, 32, INK, 'center');
  txt('Press P to hide this. Keep the PIN away from cheaters.', W / 2, 456, 15, '#8e4a24', 'center');
}
function drawResume() {
  wobText('BOARDOM', W / 2, 150, 100, '#fff4d6', 14);
  panel(290, 260, 700, 250, PAPER, 5);
  txt(`The game in room ${S.code} got interrupted.`, W / 2, 310, 24, INK, 'center');
  txt(`Picking up where it left off in ${Math.ceil(S.resumeLeft)}...`, W / 2, 360, 24, '#d9463b', 'center');
  txt('ENTER: resume now', W / 2, 420, 20, INK, 'center');
  txt('N: forget it and open a new room', W / 2, 456, 20, INK, 'center');
}

// ---------------------------------------------------------------- main loop
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; time += dt;
  if (window.__collect) BOXES.length = 0;
  setFrame(time, Game.state());
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#160c2b'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, offX, offY);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  drawBG();
  if (S.phase === 'resume') drawResume();
  else if (S.phase === 'lobby') drawLobby();
  else {
    const overlay = ['mg_intro', 'mg', 'mg_results', 'awards', 'end'].includes(S.phase);
    if (S.phase !== 'end') drawBoard(overlay ? 0 : dt);
    if (!overlay && !S.wheel) drawLegend();
    if (S.wheel) drawWheel();
    drawTopBar();
    drawSidebar();
    if (S.phase === 'mg_intro' && S.mg) drawMgIntro();
    if (S.phase === 'mg' && S.mg) drawMg();
    if (S.phase === 'mg_results' && S.mg) drawResults();
    if (S.phase === 'awards') drawAwards();
    if (S.phase === 'end') { drawEnd(); txt('VIP: tap PLAY AGAIN on your phone (or press R here)', 475, 581, 14, '#cdb8ee', 'center', 3); }
    drawHostBubble();
    if (S.phase === 'mg' && S.mg) drawCountdown();
    drawPops(dt);
  }
  if (S.paused) drawPaused();
  if (showPin) drawPin();
  ctx.restore();
  if (window.__collect) window.__boxes = BOXES.slice();
  requestAnimationFrame(frame);
}

window.__state = () => S;
document.fonts.load('24px VCR').finally(() => { Game.boot({ onEvent }); requestAnimationFrame(frame); });
void H; void hash; void boil;

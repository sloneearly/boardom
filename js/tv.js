// BOARDOM TV screen. Runs the game (game.js) and draws it on one canvas.
//   draw.js      the hand-drawn drawing kit and the characters
//   tv_board.js  the Backlot board
//   tv_mg.js     the minigames
//   this file    lobby, sidebar, host bubble, overlays, sound, and the frame loop
import * as Game from './game.js?v=12271139';
import { HOST_NAME, ITEMS, CONTROLS, RULES, CAST } from './content.js?v=12271139';
import { drawTeach, drawLesson, drawSign, drawGoalChip, drawBetChip, drawCall } from './tv_teach.js?v=12271139';
import { W, H, cv, ctx, INK, CREAM, PAPER, t, S, scale, offX, offY, setFrame, setScale, still, posed, puppet, LITE, BOXES, box, quiet, heckles, hash, boil, wobRect, fillStroke, panel, font, txt, txtFit, wrap, txtWrap, wobText, playerById, charById, drawBlob, drawHosto, drawSoup, drawZimblort, POSE, ARENA } from './draw.js?v=12271139';
import { drawStaff, isStaff } from './cast.js?v=12271139';
import { pairs, pairWith, mates, sides, sideName, duo, drawPairRow, drawPairStrip, drawPairMarks, setPairIcons, lobbyTag, pairMenu } from './tv_pairs.js?v=12271139';
import { drawScene, drawTurnCard, drawFocus, setIcons } from './tv_scene.js?v=12271139';
import { drawBoard, drawLegend, drawWheel, drawShow, tokenScreen, hopToken, squashToken, cannonFx, ghostFx, drawGhost, sinkToken, nodeScreen, camNow, miniMachine } from './tv_board.js?v=12271139';
import { mgPanel, drawMg, drawCountdown, drawResults, drawReadyUp } from './tv_mg.js?v=12271139';
import * as A from './audio.js?v=12271139';
import * as FX from './fx.js?v=12271139';
import { OX, drawSet, drawCut, drawHow, drawCast, setOf, tuneOf } from './scenes.js?v=12271139';
import { CREDIT_ROWS, CREDIT_LINE } from './credits.js?v=12271139';
import { SKETCHES } from './slone.js?v=12271139';
import { logo, initFront, frontOn, frontKind, frontInput, frontPoint, drawFront, frontMusic, toMenu } from './tv_front.js?v=12271139';
import { drawLastEnd, drawVoid, drawEgg } from './tv_odd.js?v=12271139';
import { drawFree, freePoint, freeCastXY } from './tv_free.js?v=12271139';
import { recordMg, hasClip, drawReplay, drawReel, stepReel, reelOn, reelSkip, reelReset, drawAd, drawWeather, splash, drawAudience, audienceReact, drawCameo, drawBoothCorner, drawPracticeHosto, drawSilly, drawSpeaker } from './tv_fun.js?v=12271139';
import { star } from './fun_draw.js?v=12271139';
import { clearFx } from './show.js?v=12271139';

// /tv/?watch=CODE: this screen only watches another TV. The watch page lives with the phone page (playtest 3).
{ const w = new URLSearchParams(location.search).get('watch'); if (w) location.replace('../' + location.search); }
const JOIN_URL = (location.host + location.pathname.replace(/\/tv\/?(index\.html)?$/, '')).replace(/\/$/, '');

let time = 0, last = performance.now(), lastPhase = '';
const pops = [];          // floating +coins text
let lastSayId = -1, sayShown = 0;
let showPin = false, showCredits = false, showKeys = false;
let note = null;        // a short message in the corner (sound on/off)

// ---------------------------------------------------------------- sizing + keys
// The picture is never drawn with more pixels than a 1080p screen has. A 4K TV (or a laptop at 200% scaling) would
// otherwise ask for four times the pixels every frame, and a modest TV computer drops to a crawl: measured on the
// board, 31 frames a second at 1080p against 14 at 4K. The browser scales the picture up, which at couch distance
// looks the same. ?hires=1 on the TV page turns the cap off.
const HIRES = new URLSearchParams(location.search).has('hires');
function resize() {
  const dpr = HIRES ? window.devicePixelRatio || 1 : Math.min(window.devicePixelRatio || 1, Math.max(1, Math.sqrt((1920 * 1080) / (innerWidth * innerHeight))));
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
  const s = Math.min(cv.width / W, cv.height / H);
  setScale(s, (cv.width - W * s) / 2, (cv.height - H * s) / 2);
}
addEventListener('resize', resize); resize();
function toggleFull() { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); }
// Where a mouse or a finger is, in the game's 1280 x 720 picture.
function toGame(e) { const k = cv.width / innerWidth; return [(e.clientX * k - offX) / scale, (e.clientY * k - offY) / scale]; }
addEventListener('pointermove', (e) => { if (frontOn()) { const [x, y] = toGame(e); frontPoint(x, y, false); } });
addEventListener('pointerdown', (e) => {
  const [x, y] = toGame(e);
  if (frontOn()) { if (showCredits || showKeys) { showCredits = showKeys = false; return; } frontPoint(x, y, true); return; }
  if (S && S.phase === 'free') freePoint(x, y, true);
});
addEventListener('wheel', (e) => { if (S && S.phase === 'free' && !frontOn()) Game.key(e.deltaY > 0 ? 'down' : 'up'); }, { passive: true });
// One button on the title screen or the main menu, from a gamepad or from the VIP's phone.
function frontButton(btn) {
  if (showCredits || showKeys) { if (btn === 'ok' || btn === 'back') showCredits = showKeys = false; return; }
  frontInput(btn);
}
// Gamepads: the d-pad and left stick move, A (or START) picks, B goes back. Any button skips the opening.
const padWas = {};
function pollPads() {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  for (const g of pads) {
    const was = padWas[g.index] || (padWas[g.index] = { b: [], dir: null, at: 0 });
    const down = g.buttons.map((b) => b.pressed), now = performance.now();
    const fresh = (i) => down[i] && !was.b[i];
    const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
    let dir = fresh(12) ? 'up' : fresh(13) ? 'down' : fresh(14) ? 'left' : fresh(15) ? 'right' : null;
    const stick = Math.abs(ay) > 0.6 ? (ay < 0 ? 'up' : 'down') : Math.abs(ax) > 0.6 ? (ax < 0 ? 'left' : 'right') : null;
    if (!dir && stick && (stick !== was.dir || now - was.at > 320)) { dir = stick; was.at = now; }
    was.dir = stick;
    const ok = fresh(0) || fresh(9), back = fresh(1) || fresh(8), any = down.some((d, i) => d && !was.b[i]);
    was.b = down;
    if (!any && !dir) continue;
    A.unlock();
    if (frontOn()) {
      if (frontKind() !== 'menu' && frontKind() !== 'tree') { frontButton('any'); continue; }
      if (dir) frontButton(dir); if (ok) frontButton('ok'); if (back) frontButton('back');
      continue;
    }
    if (S.phase === 'free') { if (dir) Game.key(dir); if (ok) Game.key('enter'); if (back) Game.key('escape'); }
    else if (S.phase === 'lobby') { if (ok) Game.key('enter'); if (back) toMenu(S.mode); }
    else if (fresh(9)) Game.key('space'); // START pauses a running show
  }
}
// Keys that move around a menu: the main menu, its two small menus, and the free play list.
const NAVKEYS = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', enter: 'ok', ' ': 'ok', escape: 'back', backspace: 'back' };
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'backspace'].includes(k)) e.preventDefault();
  if (frontOn()) { // the opening and the main menu
    if (e.repeat && frontKind() !== 'menu' && frontKind() !== 'tree') return;
    if (showCredits || showKeys) { if (['escape', 'enter', ' ', 'backspace', 'i', 'k'].includes(k)) { showCredits = showKeys = false; A.play('back'); } return; }
    if (frontKind() === 'tree') { if (NAVKEYS[k]) frontInput(NAVKEYS[k]); return; } // the tree room walks with the arrows
    if (frontKind() !== 'menu') { if (k === 'f') toggleFull(); frontInput('any'); return; }
    if (NAVKEYS[k]) { frontInput(NAVKEYS[k]); return; }
    if (!['f', 'm', 'c', 'i', 'k'].includes(k)) return; // the menu's own keys only: no bots or room codes from here
  }
  if (S && S.fun && S.fun.ad && !showCredits && !showKeys && !showPin) { A.unlock(); Game.key('skip'); return; } // a commercial break: any button
  if (S && S.phase === 'end' && reelOn() && !showCredits && !showKeys && !showPin) { reelSkip(); return; } // the blooper reel
  if (S && S.phase === 'free' && !showCredits && !showKeys && !showPin) { // the free play list
    const nav = NAVKEYS[k];
    if (nav === 'ok') { e.preventDefault(); Game.key('enter'); return; }
    if (nav === 'back') { Game.key('escape'); return; }
    if (nav) { Game.key(nav); return; }
  }
  if (k === 'escape' && S && S.phase === 'void') { Game.key('escape'); return; } // free play's unnamed game
  if (k === 'escape' && S && S.phase === 'lobby' && !showKeys && !showPin && !showCredits) { toMenu(S.mode); return; }
  if (k === 'f') { toggleFull(); return; }
  if (k === 'p') { showPin = !showPin; showCredits = false; showKeys = false; return; }
  if (k === 'i') { showCredits = !showCredits; showPin = false; showKeys = false; return; }
  if (k === '?' || k === '/' || k === 'k') { showKeys = !showKeys; showPin = false; showCredits = false; return; }
  if (k === 'escape') { showKeys = showPin = showCredits = false; return; }
  if (k === 'm') { A.unlock(); const v = A.cycleSound(); Game.setOpt('vol', v); note = { text: v.all ? (v.music ? 'SOUND ON' : 'MUSIC OFF') : 'SOUND OFF', until: performance.now() + 1600 }; return; }
  if (k === 'h') { Game.setOpt('hide', !Game.opts.hide); note = { text: Game.opts.hide ? 'ROOM CODE HIDDEN' : 'ROOM CODE SHOWN', until: performance.now() + 1600 }; return; }
  if (k === 'v') { const n = Game.passVip(); if (n) note = { text: 'VIP: ' + n, until: performance.now() + 1800 }; return; }
  if (k === 'c') { Game.setOpt('calm', !Game.opts.calm); note = { text: Game.opts.calm ? 'CALM MODE: NO SHAKE, NO FLASHES' : 'CALM MODE OFF', until: performance.now() + 1800 }; return; }
  A.unlock();
  if (k === ' ') { e.preventDefault(); Game.key('space'); return; }
  if (['enter', 'b', 'x', 'n', 'r'].includes(k)) Game.key(k);
});

// ---------------------------------------------------------------- sound and juice
// Sound is in audio.js, effects are in fx.js. This part decides what each game event feels like.
addEventListener('pointerdown', () => A.unlock());
const FULL = ['mg_cut', 'mg_intro', 'mg', 'mg_replay', 'mg_results'];
const isFull = () => S && S.mg && FULL.includes(S.phase);
function tokenXY(pid) { const p = playerById(pid); if (S.phase === 'free') return freeCastXY(pid); return p && !isFull() ? tokenScreen(p) : [W / 2, 300]; }
function speak(pid, text) { // a few talking noises in that player's own voice
  const i = S.players.findIndex((p) => p.id === pid), who = A.voiceFor('p' + pid, Math.max(0, i));
  [...text.replace(/[^a-z0-9]/gi, '')].slice(0, 7).forEach((ch, k, all) => setTimeout(() => A.blip(who, ch, k === all.length - 1), k * 65));
}
// extra oomph that goes with certain sounds
const JUICE = {
  bomb: () => { FX.shake(0.75); FX.flash('#fff', 0.6, 0.3); },
  soup: () => { FX.shake(0.4); FX.flash('#ffe08a', 0.5, 0.5); A.crowd('cheer'); },
  bad: () => FX.shake(0.16),
  boom: () => FX.shake(0.2),
  sad: () => A.crowd('aww'),
  frenzy: () => { FX.flash('#d9463b', 0.35, 0.5); FX.shake(0.3); },
  draw: () => { FX.flash('#fff', 0.5, 0.15); FX.shake(0.3); },
  event: () => A.crowd('gasp'),
  scream: () => { A.scream(); FX.shake(0.9); FX.flash('#d9463b', 0.5, 0.35); }, // the ghost got someone
};
const FXH = {
  banner: (m) => FX.banner(m.text, { ...m, full: m.full || isFull() }),
  curtain: (m) => FX.curtain(m.close),
  dice: (m) => FX.dice(m.vals, { cx: m.cx, fast: m.fast, wild: m.wild, gold: m.gold, edge: m.edge }),
  turn: (m) => { if (m.ghost) { FX.banner(m.name, { char: 'nobody', bg: '#55525a', hold: 1.0 }); return; } const p = playerById(m.pid); if (!p) return; const q = m.mate && playerById(m.mate); FX.banner(q ? `${p.name} & ${q.name}` : p.name, { char: p.char, char2: q ? q.char : null, bg: charById(p.char).color, sfx: 'swish', shake: m.fast ? 0 : 0.12, hold: m.fast ? 0.35 : 1.0 }); if (!m.fast) speak(m.pid, p.name); },
  land: (m) => {
    const [x, y] = tokenXY(m.pid); FX.burst('dust', x, y + 6, 8, { w: 44 }); squashToken(m.pid); splash(x, y);
    if (m.label && !['Blue', 'Red', 'Gold', 'Start', 'Stairs'].includes(m.label)) pops.push({ pid: m.pid, text: m.label.toUpperCase(), color: '#fff4d6', age: 0, tag: true });
  },
  fork: (m) => hopToken(m.pid),
  clear: () => FX.clear(),
  lead: (m) => { A.play('sting'); FX.bump('row' + m.pid); const i = sbIndex(m.pid); if (i >= 0) { const r = sbRow(i); FX.burst('star', SB.x + 40, r.y + r.h / 2, 18, { speed: 420 }); } const [x, y] = tokenXY(m.pid); FX.burst('star', x, y - 60, 14, { speed: 420 }); pops.push({ pid: m.pid, text: 'FIRST PLACE', color: '#ffe08a', age: 0, tag: true }); },
  soup: (m) => { FX.burst('confetti', m.x, m.y, 46, { speed: 560, life: 1.4 }); FX.burst('star', m.x, m.y, 16, { speed: 520 }); },
  cannon: (m) => cannonFx(m.pid),
  ghost: (m) => { ghostFx(m.pid); FX.shake(0.5); },
  count: () => FX.bump('count'),
  go: () => { FX.bump('count'); FX.shake(0.45); FX.flash('#fff', 0.35, 0.2); },
  win: (m) => { if (m.none) return A.crowd('aww'); if (!Game.opts.calm) FX.rain('confetti', m.big ? 7 : 2.8); A.crowd('cheer'); FX.shake(0.25); },
  reveal: () => { FX.shake(0.32); FX.flash('#fff', 0.4, 0.2); A.play('slam'); },
  chime: (m) => A.chime(!m.up),
  zero: (m) => { sinkToken(m.pid); A.play('gulp', { rate: 0.5 }); },
  // the fun events (fun.js)
  shiny: () => A.play('sparkle'),
  wave: (m) => { const [x, y] = tokenXY(m.pid); pops.push({ pid: m.pid, text: '<3', color: '#ff5ab4', age: 0 }); FX.burst('star', x, y - 60, 8, { speed: 260 }); },
  sneeze: (m) => { const [x, y] = tokenXY(m.pid); FX.shake(0.3); FX.burst('star', x, y - 50, 10, { speed: 300 }); A.play('hop'); hopToken(m.pid); },
  party: () => { if (!Game.opts.calm) FX.rain('confetti', 2.5); A.toy('TOOT!'); },
  famous: (m) => { const [x, y] = tokenXY(m.pid); FX.burst('star', x, y - 60, 16, { speed: 420 }); A.crowd('gasp'); },
  replay: () => { FX.dropBanner(); A.play('swish'); A.play('tick'); },
  ad: () => A.play('zap'),
  hostoBack: () => A.crowd('gasp'),
  silly: () => { if (!Game.opts.calm) FX.rain('confetti', 1.5); A.crowd('cheer'); },
  unzero: (m) => hopToken(m.pid),
};
function onEvent(m) {
  if (window.__benchEvent) window.__benchEvent(m); // AI playtest bench: hears what the TV hears
  if (m.kind === 'menu') { toMenu(S.mode); return; } // the VIP's phone: back to the main menu
  if (m.kind === 'watch') { sendPicture(m.peer, m.conn); return; } // a screen that only watches
  if (m.kind === 'front') { if (frontOn()) { A.unlock(); frontButton(m.btn); } return; } // the VIP's phone is the remote for the title screen and the menu
  if (m.kind === 'sfx') { A.play(m.name); if (JUICE[m.name]) JUICE[m.name](); if (['soup', 'bad', 'sad', 'event', 'win', 'sting', 'coin'].includes(m.name)) audienceReact(); }
  if (m.kind === 'fx' && FXH[m.name]) FXH[m.name](m);
  if (m.kind === 'pop') {
    pops.push({ pid: m.pid, text: m.text, color: m.color, age: 0 }); FX.bump('row' + m.pid);
    if (!isFull() && S.phase !== 'awards') {
      const [x, y] = tokenXY(m.pid), n = parseInt(m.text, 10);
      if (n > 0) FX.burst('coin', x, y - 40, Math.min(16, 3 + n), { up: true, speed: 420 });
      else if (n < 0) { FX.burst('bad', x, y - 40, Math.min(12, 3 - n), { up: true, speed: 320 }); squashToken(m.pid); }
      else FX.burst('star', x, y - 50, 9, { speed: 340 });
      if (/SOUP/.test(m.text)) { FX.burst('confetti', x, y - 60, 40, { speed: 520, life: 1.2 }); FX.burst('star', x, y - 60, 14, { speed: 520 }); }
    }
  }
  if (m.kind === 'heckle') {
    for (let i = heckles.length - 1; i >= 0; i--) if (heckles[i].pid === m.pid) heckles.splice(i, 1);
    heckles.push({ pid: m.pid, text: m.text, age: 0 }); if (m.special) A.toy(m.text); else { A.play('pop'); speak(m.pid, m.text); } hopToken(m.pid); FX.bump('row' + m.pid);
  }
}
// ---------------------------------------------------------------- screens that only watch (playtest 3)
// One live stream of this canvas and the TV's sound, shared by every watcher. The sound joins once it is on.
let liveStream = null;
function sendPicture(peerId, conn) {
  try {
    if (!liveStream) liveStream = cv.captureStream(30);
    const au = A.streamAudio();
    if (au && !liveStream.getAudioTracks().length) for (const tr of au.getAudioTracks()) liveStream.addTrack(tr);
    const call = Game.watchCall(peerId, liveStream);
    if (!call && conn) conn.send({ type: 'nopic' });
  } catch (e) { console.warn('BOARDOM: no live picture', e); if (conn) conn.send({ type: 'nopic' }); }
}
// The right tune for what is on screen.
function pickMusic() {
  if (frontOn()) { A.music(frontMusic()); return; }
  const ph = S.phase;
  if (ph === 'free') { A.music('lobby'); return; }
  if (ph === 'void') { A.music(null); return; }
  if (S.fun && S.fun.ad) { A.music(null); return; } // a commercial break has its own jingle
  if (ph === 'silly') { A.music('results'); return; }
  if (ph === 'mg_replay') { A.music(null); return; }
  if (S.odd && S.odd.last && !['mg_intro', 'mg', 'mg_results'].includes(ph)) { A.music(null); return; } // the last show: nothing but the minigames
  A.music(S.paused ? null : ph === 'lobby' ? 'lobby' : ph === 'resume' ? null : isFull() ? (ph === 'mg_results' ? 'results' : tuneOf(S.mg.id)) : ph === 'awards' ? 'results' : ph === 'end' ? 'end' : S.show && S.show.kind === 'check' ? 'backroom' : S.frenzy ? 'frenzy' : 'board');
}
// Typing and talking: how much of the host's line is on screen, with a voice blip per letter.
const SPEAKER = { hosto: HOST_NAME, zim: 'ZIMBLORT', carl: 'CATERING CARL', tax: 'THE TAX GHOST', zam: 'ZAMBLORT', ...Object.fromEntries(Object.entries(CAST).map(([k, c]) => [k, c.name])) };
// Is this one talking right now? The scenes move their mouth with it.
const talkingNow = (who) => S.sayWho === who && !!S.say && (Game.gnow() - S.sayAt) / Game.SPEED < S.say.length * 30 + 120;
function talk(stay) {
  if (!S.say) return null;
  const el = (Game.gnow() - S.sayAt) / Game.SPEED, full = S.say.length;
  if (S.sayId !== lastSayId) { lastSayId = S.sayId; sayShown = 0; FX.bump('say'); }
  if (!stay && el > 650 + full * 62 + 2400) return null;
  const n = Math.min(full, Math.floor(el / 30));
  if (n - sayShown > 6) sayShown = n - 1;
  while (sayShown < n) { const ch = S.say[sayShown++]; if (sayShown % 2 || sayShown === full) A.blip(S.sayWho, ch, sayShown === full); if (sayShown === full && S.fun && S.fun.laugh && (S.sayWho === 'hosto' || S.sayWho === 'carl') && full > 3) setTimeout(() => A.crowd('laugh'), 250); }
  return { n, talking: n < full, text: S.say.slice(0, n) };
}

// ---------------------------------------------------------------- background: a game show studio
function drawBG() {
  if (LITE.on && isFull()) return; // a minigame's own set covers all of it
  still('bg', '', 0, 0, W, H, () => posed(paintBG));
}
function paintBG() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1b52'); g.addColorStop(1, '#5b2d86');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // slow sunburst
  ctx.save(); ctx.translate(W * 0.36, H * 0.44); ctx.rotate(t * 0.03);
  ctx.fillStyle = 'rgba(255,255,255,.045)';
  ctx.beginPath(); // the rays never overlap, so they go out as one shape
  for (let i = 1; i <= 14; i++) { const a = i * Math.PI * 2 / 14, c = Math.cos(a), s = Math.sin(a); ctx.moveTo(0, 0); ctx.lineTo(1400 * c + 150 * s, 1400 * s - 150 * c); ctx.lineTo(1400 * c - 150 * s, 1400 * s + 150 * c); ctx.closePath(); }
  ctx.fill();
  ctx.restore();
  // stage floor
  ctx.fillStyle = '#3a2166'; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 585 + Math.sin(x * 0.011) * 6 + (hash(x, 3, boil()) - 0.5) * 2);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,8,30,.45)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let x = 0; x <= W; x += 40) { const y = 585 + Math.sin(x * 0.011) * 6 + (hash(x, 3, boil()) - 0.5) * 2; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  // marquee bulbs along the top
  still('top bulbs' + Math.floor(t * 2) % 3, '', 0, 0, W, 12, () => {
  for (const lit of [true, false]) {
    ctx.beginPath();
    for (let i = 0; i < 33; i++) if (((i + Math.floor(t * 2)) % 3 === 0) === lit) { ctx.moveTo(24 + i * 38.75, 5); ctx.arc(20 + i * 38.75, 5, 4, 0, 7); }
    ctx.fillStyle = lit ? '#ffe08a' : '#8a6a3a'; ctx.fill();
  }
  }, 1);
}

// ---------------------------------------------------------------- top bar, sidebar, host bubble
function drawTopBar() {
  still('top bar', `${S.turn}|${S.maxTurns}|${!!S.frenzy}`, 10, 4, 510, 84, () => {
  panel(20, 12, 200, 64, CREAM, 4); drawGoalChip(28, 60);
  txt(`ROUND ${Math.max(1, Math.min(S.turn, S.maxTurns))} / ${S.maxTurns}`, 120, 33, 22, INK, 'center');
  if (S.frenzy) { panel(236, 12, 264, 40, '#d9463b', 5); txt('SPACES PAY DOUBLE', 368, 33, 18, '#fff', 'center'); }
  });
  // steps left: a card over the head of whoever is walking
  const mover = S.players[S.cur];
  if (S.phase === 'board' && S.dice > 0 && mover && !S.wheel && !S.show && !S.focus && !FX.diceBusy()) {
    FX.setTarget('steps', S.dice);
    const [tx, ty] = tokenScreen(mover), x = Math.max(40, Math.min(885, tx)), y = Math.max(96, ty - 92);
    quiet(() => { const k = FX.bumpScale('steps', 0.5); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); wobRect(-22, -22, 44, 44, 9, 2); fillStroke('#fffaf0', 4); txt(String(S.dice), 0, 2, S.dice > 9 ? 20 : 28, '#d9463b', 'center'); ctx.beginPath(); ctx.moveTo(-7, 22); ctx.lineTo(0, 31); ctx.lineTo(7, 22); fillStroke('#fffaf0', 0); ctx.restore(); });
  }
}
function queueCurtain(x) { ctx.fillStyle = '#a81f2c'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x + d * 25, 18); ctx.lineTo(x + d * 25, 44); ctx.quadraticCurveTo(x + d * 10, 36, x, 18); ctx.closePath(); fillStroke('#a81f2c', 3); } ctx.beginPath(); ctx.arc(x, 37, 4.5, 0, 7); fillStroke('#ffe08a', 2); }
// Who is still to move this round, in order, and the minigame at the end of the line.
function drawQueue() {
  const o = S.b.order || [], cur = S.players[S.cur]; if (S.phase !== 'board' || !cur || S.junction || S.b.hide || o.length < 2 || S.wheel || S.show) return;
  // Everybody, in the order they move, every round: a tick for whoever has been, a ring round whoever is up. Nobody has to ask.
  const mine = pairWith(cur.id), at = o.findIndex((id) => id === cur.id || (mine && mine.ids.includes(id))); if (at < 0) return; const next = o.map(playerById).filter(Boolean), step = pairs() ? 50 : 40, w = next.length * step + 74, x0 = 908 - w;
  quiet(() => { still('queue', w, x0 - 6, 4, w + 12, 54, () => { wobRect(x0, 10, w, 42, 12, 1.5); fillStroke('rgba(34,16,40,.86)', 3); queueCurtain(x0 + next.length * step + 40); }); next.forEach((p, i) => { const q = pairWith(p.id), k = o.indexOf(p.id), x = x0 + 24 + i * step; if (k === at) { wobRect(x - 19, 13, 38, 36, 14, 1); fillStroke('#ffe08a', 3); } ctx.globalAlpha = k < at ? 0.45 : 1; if (q) duo(x0 + 24 + i * step, 45, 21, ...mates(q), { noShadow: true }); else drawBlob(x0 + 24 + i * step, 45, 25, p.char, { noShadow: true }); ctx.globalAlpha = 1; if (k < at) for (const [lw, c] of [[8, INK], [4.5, '#7dff8a']]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 9, 33); ctx.lineTo(x - 2, 41); ctx.lineTo(x + 11, 23); ctx.stroke(); ctx.lineCap = 'butt'; } }); });
}
const SB = { x: 935, w: 330 };
// Rows on the scoreboard: a player under Space Zero is not listed, and the Ninth Seat can add a row for one turn.
const sbList = () => sides(S.players.filter((p) => !(S.odd && S.odd.gone === p.id) || pairs())); // doubles: one row a pair
const sbIndex = (pid) => { const q = pairWith(pid); return sbList().findIndex((p) => (q ? q.ids.includes(p.id) : p.id === pid)); };
function sbRow(i) { const n = sbList().length + (S.odd && S.odd.ninthRow ? 1 : 0), h = Math.min(pairs() ? 104 : 72, 600 / Math.max(1, n) - 6); return { y: 14 + i * (h + 6), h }; }
// A tiny picture of each item for the pocket slots in the sidebar. Drawn around 0,0, about 28 by 16.
const ITEM_ICONS = {
  double() { for (const dx of [-8, 8]) { ctx.beginPath(); ctx.rect(dx - 6, -6, 12, 12); fillStroke('#fffaf0', 2); ctx.fillStyle = INK; for (const [px, py] of [[-3, -3], [3, 3]]) { ctx.beginPath(); ctx.arc(dx + px, py, 1.4, 0, 7); ctx.fill(); } } },
  slow() { ctx.beginPath(); ctx.rect(-6, -6, 12, 12); fillStroke('#fffaf0', 2); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-14, -3); ctx.lineTo(-9, -3); ctx.moveTo(-14, 2); ctx.lineTo(-10, 2); ctx.stroke(); },
  peel() { ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, -6, 10, 0.5, 2.6); ctx.stroke(); ctx.strokeStyle = '#ffe24a'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(0, -6, 10, 0.5, 2.6); ctx.stroke(); ctx.lineCap = 'butt'; },
  swap() { ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(9, -3); ctx.lineTo(5, -7); ctx.moveTo(10, 3); ctx.lineTo(-9, 3); ctx.lineTo(-5, 7); ctx.stroke(); },
  glove() { ctx.beginPath(); ctx.rect(-6, -2, 11, 9); fillStroke('#fffaf0', 2); for (const dx of [-5, -1.5, 2]) { ctx.beginPath(); ctx.rect(dx, -8, 3, 7); fillStroke('#fffaf0', 1.5); } ctx.beginPath(); ctx.rect(5, 0, 5, 3); fillStroke('#fffaf0', 1.5); },
  magnet() { ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 1, 6, 0, Math.PI); ctx.moveTo(-6, 1); ctx.lineTo(-6, -6); ctx.moveTo(6, 1); ctx.lineTo(6, -6); ctx.stroke(); ctx.strokeStyle = '#e8324a'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.arc(0, 1, 6, 0, Math.PI); ctx.moveTo(-6, 1); ctx.lineTo(-6, -3); ctx.moveTo(6, 1); ctx.lineTo(6, -3); ctx.stroke(); },
  laundry() { ctx.beginPath(); ctx.rect(-8, -8, 16, 16); fillStroke('#fffaf0', 2); ctx.beginPath(); ctx.arc(0, 1, 4.5, 0, 7); fillStroke('#9ad0ff', 1.8); ctx.fillStyle = INK; ctx.fillRect(-6, -6, 3, 1.6); },
  shield() { ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(7, -7); ctx.lineTo(7, 0); ctx.lineTo(0, 8); ctx.lineTo(-7, 0); ctx.closePath(); fillStroke('#4a6fd1', 2); },
};
setIcons(ITEM_ICONS); setPairIcons(ITEM_ICONS);
function badgeStar(x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); fillStroke('#f0c22a', 2.5); }
function drawSidebar() {
  const ps = sbList(); if (!S.players.length) return;
  const { x, w } = SB;
  const curP = S.players[S.cur], hide = !!S.b.hide; // the ending: names only
  const ranked = ps.some((p) => p.place !== 1); // no point in eight '#1' tags before anybody has scored
  ps.forEach((p, i) => {
    const { y, h } = sbRow(i);
    if (pairs()) { const pr = pairWith(p.id); FX.setTarget('c' + p.id, p.coins); FX.setTarget('s' + p.id, p.soups);
      drawPairRow(p, { x, y, w, h }, { i, cur: !!curP && pr.ids.includes(curP.id), curId: curP && S.stage !== 'pair' ? curP.id : null, hide, ranked, icons: ITEM_ICONS, coins: FX.counted('c' + p.id), bump: (q) => FX.bumpScale('row' + q.id, 0.3), bumpS: FX.bumpScale('s' + p.id, 0.4), bumpC: FX.bumpScale('c' + p.id, 0.4), own: Object.values(S.b.slots || {}).filter((q) => pr.ids.includes(q.owner)).length, star: badgeStar, machine: (mx, my, mh, c, n) => { for (let k = 0; k < n; k++) miniMachine(mx - k * 18, my, mh, c); } }); return; }
    const isCur = curP && curP.id === p.id, y2 = y + h * 0.7;
    const own = Object.values(S.b.slots || {}).filter((q) => q.owner === p.id).length, items = (p.items || []).slice(0, 2), pocket = p.connected && !hide; // own: their slot machines
    still('row' + i, JSON.stringify([isCur, own, items, hide, ranked, p.name, p.place, p.connected, p.bot, !!p.egg]), x - 6, y - 6, w + 18, h + 18, () => {
      panel(x, y, w, h, isCur ? '#fff3a8' : CREAM, 30 + i);
      txtFit(p.name, x + 72, y + h * 0.32, own ? 126 - (own - 1) * 18 : p.egg ? 172 : 196, 22, !p.connected ? '#9a7a60' : p.bot ? '#6a3fb0' : INK);
      if (ranked && !hide) txt('#' + p.place, x + w - 12, y + h * 0.32, 20, p.place === 1 ? '#d9463b' : '#8e4a24', 'right');
      if (pocket) items.forEach((it, k) => { // items in the pocket
        const ix = x + 206 + k * 40;
        wobRect(ix, y2 - 11, 36, 22, 300 + i * 3 + k, 1); fillStroke('#9af0e0', 2);
        quiet(() => { ctx.save(); ctx.translate(ix + 18, y2); if (ITEM_ICONS[it]) ITEM_ICONS[it](); ctx.restore(); });
      });
    });
    drawBlob(x + 36, y + h - 8, h * 0.6 * FX.bumpScale('row' + p.id, 0.3), p.char, { hop: isCur || p.asking });
    FX.setTarget('c' + p.id, p.coins); FX.setTarget('s' + p.id, p.soups);
    if (p.egg) quiet(() => drawEgg(x + w - 48, y + h * 0.32, 16)); // it changes nothing. It is just there
    if (own && !hide) quiet(() => { for (let k = 0; k < own; k++) miniMachine(x + 214 - k * 18, y + h * 0.32 + 9, 20, charById(p.char).color); });
    if (p.badge && !hide) quiet(() => badgeStar(x + 18, y + 16, 11)); // whoever is holding Pat's badge
    if (hide) txt('? ? ?', x + 72, y2, 19, '#a08a68');
    else if (!p.connected) txt('(phone asleep?)', x + 72, y2, 14, '#b04a2a');
    else {
      drawSoup(x + 82, y2, 18, false); txtFit('x' + p.soups, x + 95, y2, 42, 19 * FX.bumpScale('s' + p.id, 0.4), INK);
      ctx.save(); ctx.translate(x + 148, y2); const coin = (r) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); fillStroke('#f0c22a', r / 4.5); }; if (!puppet('coin', 9, -1.3, -1.3, 2.6, 2.6, coin)) coin(9); ctx.restore();
      txt(String(FX.counted('c' + p.id)), x + 162, y2, 19 * FX.bumpScale('c' + p.id, 0.4), INK);
    }
  });
  if (S.odd && S.odd.ninthRow) { // somebody who is not here, for one turn
    const { y, h } = sbRow(ps.length), y2 = y + h * 0.7;
    panel(x, y, w, h, '#d8d4d0', 39);
    quiet(() => drawBlob(x + 36, y + h - 8, h * 0.6, 'nobody', {}));
    txtFit(S.odd.ninthRow, x + 72, y + h * 0.32, 196, 22, '#55525a');
    quiet(() => { drawSoup(x + 82, y2, 18, false); txt('x0', x + 95, y2, 19, '#55525a'); ctx.beginPath(); ctx.arc(x + 148, y2, 9, 0, 7); fillStroke('#bbb', 2); txt('0', x + 162, y2, 19, '#55525a'); });
  }
  // how to get back in, always visible
  txt('ROOM ' + codeText(), x + w / 2, 648, 26, CREAM, 'center', 5);
  txtFit(JOIN_URL, x + w / 2, 678, w, 16, '#cdb8ee', 'center', 3);
  if (S.net !== 'open') txt('signal lost. retrying...', x + w / 2, 702, 13, '#ff9a8a', 'center', 3);
}
// The room code as the TV may show it. A streamer hides it (H) and gives it out in private.
const codeText = () => (S.opts && S.opts.hide ? '????' : S.code);
function drawHostBubble() {
  if (drawPairStrip(() => A.play('tick'))) return; // doubles: the pot is down here while the pair decides
  const pr = talk(); if (!pr) { if (S.phase === 'board') still('legend', '', 16, 606, 900, 110, () => drawLegend(22, 612, 886)); return; }
  const k = FX.bumpScale('say', 0.12);
  quiet(() => { if (S.sayWho === 'zim') drawZimblort(72, 700, 96); else if (S.sayWho === 'tax') drawGhost(72, 712, 104, { look: [0.6, 0], open: pr.talking ? 0.35 + 0.3 * Math.sin(t * 16) : 0 }); else if (isStaff(S.sayWho)) drawStaff(S.sayWho, 72, 706, 78 * k, { talking: pr.talking, noShadow: true }); else drawSpeaker(S.sayWho, 72, 668, 50 * k, pr.talking); });
  panel(150, 600, 760, 100, PAPER, 7);
  ctx.beginPath(); ctx.moveTo(152, 652); ctx.lineTo(128, 660); ctx.lineTo(152, 672); fillStroke(PAPER, 0);
  txt(SPEAKER[S.sayWho] || HOST_NAME, 168, 617, 14, '#8a5bd1');
  // size from the full line so the text does not jump while it types
  let size = 26; while (size > 12 && wrap(S.say, 725, size).length > (size > 18 ? 2 : 3)) size -= 1;
  const y0 = size > 18 ? 645 : 640;
  quiet(() => txtWrap(pr.text, 168, y0, 725, size, INK));
  if (window.__collect) wrap(S.say, 725, size).forEach((l, i) => { font(size); box('text', 168, y0 + i * size * 1.25 - size * 0.36, 168 + ctx.measureText(l).width, y0 + i * size * 1.25 + size * 0.36, l); });
}
// During a minigame the host's line is a caption along the front of the stage.
function drawCaption() {
  const pr = talk(); if (!pr) return;
  const mw = S.fun && S.fun.mg && S.fun.mg.booth ? 1000 : 1150; // the commentary booth sits in the corner
  quiet(() => (S.sayWho === 'zim' ? drawZimblort(52, 712, 44) : drawSpeaker(S.sayWho, 52, 702, 24, pr.talking)));
  quiet(() => txtFit(pr.text, 96, 686, mw, 24, '#fff4d6', 'left', 5));
  if (window.__collect) { font(24); box('text', 96, 676, 96 + Math.min(mw, ctx.measureText(S.say).width), 696, S.say); }
}
// Minigames take over the whole screen: their own set, no board, no sidebar.
function drawFull(dt) {
  const m = S.mg;
  // A minigame's floating words and bursts only age while it is drawn: ones still in the air when it ended
  // (Greed Machine's +6 and +8) hung frozen over the next game. Each game, and the real round after the
  // warm-up, starts with a clean sky.
  if (S.phase === 'mg_cut' || (S.phase === 'mg' && m.countdown != null)) clearFx();
  if (S.phase === 'mg_cut') drawCut((Game.gnow() - m.cutAt) / Game.SPEED / 1000);
  else if (S.phase === 'mg_intro') { if (m.teach) drawTeach(); else if (m.lobby) drawReadyUp(CONTROLS, RULES); else drawHow(); }
  else if (S.phase === 'mg' && m.countdown != null) { drawSet(setOf(m.id)); drawCast(); drawCountdown(); }
  else if (S.phase === 'mg') { drawSet(setOf(m.id), 0.2); ctx.save(); ctx.translate(OX, 0); ARENA.on = true; ARENA.at = {}; ARENA.names = []; try { drawMg(); } finally { ARENA.on = false; } ctx.restore(); whoIsWho(m, dt); }
  else if (S.phase === 'mg_replay') { if (!drawReplay()) { drawSet(setOf(m.id), 0.2); ctx.save(); ctx.translate(OX, 0); drawMg(); ctx.restore(); } }
  else if (S.phase === 'mg_results') drawResults(dt);
  drawPracticeHosto();
  drawBoothCorner(!!talk());
  drawCaption();
}
// The first two and a half seconds of a round: a name and an arrow over every blob, wherever the game has put it.
let tagsFor = null, tagAge = 0;
function whoIsWho(m, dt) {
  if (tagsFor !== m.id + m.cutAt) { tagsFor = m.id + m.cutAt; tagAge = 0; }
  tagAge += dt; if (tagAge > 2.6 || m.finished) return;
  const list = m.pids.map(playerById).filter((p) => p && ARENA.at[p.char]).map((p) => { const [x, y, sz, ry] = ARENA.at[p.char]; return { p, x: (x - offX) / scale, y: (y - ry) / scale - offY / scale, sz, own: ARENA.names.some(([n, nx, ny]) => n === p.name && Math.abs(nx - x) < 46 * scale && ny > y && ny - y < 128 * scale) }; }).filter((q) => !q.own && q.y > 60 && q.y < 600).sort((a, b) => a.x - b.x);
  quiet(() => {
    const placed = []; ctx.globalAlpha = Math.min(1, (2.6 - tagAge) * 3);
    for (const q of list) { // tags that would touch step up, so eight blobs on one spot still read
      font(17); const w = ctx.measureText(q.p.name).width + 20, x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, q.x)); let y = q.y - 40; for (let k = 0; k < 6 && placed.some((o) => Math.abs(o.x - x) < (o.w + w) / 2 + 4 && Math.abs(o.y - y) < 30); k++) y -= 31; y = Math.max(78, y); placed.push({ x, y, w });
      const col = charById(q.p.char).color, bob = Math.sin(time * 8) * 2;
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(q.x, q.y - 8 + bob); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(q.x, q.y + 2 + bob); ctx.lineTo(q.x - 9, q.y - 12 + bob); ctx.lineTo(q.x + 9, q.y - 12 + bob); ctx.closePath(); fillStroke(col, 3.5);
      wobRect(x - w / 2, y - 14, w, 28, 960, 1); fillStroke('#fffaf0', 4, INK); ctx.fillStyle = col; ctx.fillRect(x - w / 2 + 3, y + 8, w - 6, 4); txt(q.p.name, x, y - 1, 17, INK, 'center');
    }
    ctx.globalAlpha = 1;
  });
}
const heckleRects = []; // where this frame's shouts went (test hook below)
if (new URLSearchParams(location.search).has('local')) { // test hooks: test/video1.py
  window.__heckle = (pid, text) => heckles.push({ pid, text, age: 0 });
  window.__heckleBoxes = () => heckleRects.map((r) => ({ ...r }));
}
function drawPops(dt) {
  const full = isFull(), stackOf = [];
  quiet(() => {
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i];
      if (S.phase === 'end') { pops.splice(i, 1); continue; } // the scoreboard is gone on the last screen, so there is no row to pin a number to
      if (S.show || S.wheel || S.scene) { if (p.tag) pops.splice(i, 1); continue; } // an overlay covers the board: the numbers wait and pop when it lifts
      p.age += dt;
      if (p.age > (p.tag ? 1.5 : 2)) { pops.splice(i, 1); continue; }
      const pl = playerById(p.pid); if (!pl || full) continue;
      const inK = FX.ease.outBack(Math.min(1, p.age * 6));
      if (S.phase === 'board' && !S.wheel) {
        let [x, y] = tokenScreen(pl); x = Math.min(860, Math.max(60, x));
        ctx.globalAlpha = Math.min(1, (p.tag ? 1.5 : 2) - p.age);
        if (p.tag) { font(20); const w = ctx.measureText(p.text).width + 24; wobRect(x - w / 2, y - 132, w, 34, 950, 1.5); fillStroke(INK, 0); txt(p.text, x, y - 114, 20 * inK, p.color, 'center'); }
        else { const slot = stackOf.filter((q) => Math.abs(q - x) < 46).length; stackOf.push(x); txt(p.text, x, y - 70 - p.age * 44 - slot * 34, 34 * inK, p.color, 'center', 8); } // numbers on blobs that share a space stack up
        ctx.globalAlpha = 1;
      } else if (!p.tag) {
        // off the board: show it as a little tag over the player's row
        const r = sbRow(sbIndex(pl.id)); font(18);
        const w = ctx.measureText(p.text).width + 20, x = SB.x + SB.w - 66 - w / 2, y = r.y + r.h * 0.72; // on the soup and coins line, never over the name
        wobRect(x - w / 2, y - 15, w, 30, 940 + S.players.indexOf(pl), 1.5); fillStroke(INK, 0);
        txt(p.text, x, y, 18, p.color, 'center');
      }
    }
    const n = S.players.length;
    heckleRects.length = 0;
    for (let i = heckles.length - 1; i >= 0; i--) {
      const h = heckles[i]; h.age += dt;
      if (h.age > 2.4) { heckles.splice(i, 1); continue; }
      const idx = S.players.findIndex((p) => p.id === h.pid); if (idx < 0) continue;
      const col = charById(S.players[idx].char).color, k = FX.ease.outBack(Math.min(1, h.age * 7));
      font(20); const w = ctx.measureText(h.text).width + 28;
      ctx.globalAlpha = Math.min(1, (2.4 - h.age) * 3);
      ctx.save();
      if (S.phase === 'free') {
        const [x, y] = freeCastXY(h.pid);
        ctx.translate(Math.max(500, Math.min(1180, x)), y - 24); ctx.scale(k, k);
        wobRect(-w / 2, -19, w, 38, 900 + idx, 2); fillStroke('#fff', 5, col);
        txt(h.text, 0, 1, 20, INK, 'center');
      } else if (full && S.phase === 'mg_intro' && S.mg && S.mg.lobby) {
        // the warm-up shows a shout in the shouter's own row of the ready list (drawReadyUp)
      } else if (full) {
        // Shouted from the wings. Minigames draw in the middle 950 pixels, so the strips at each side are free.
        // Low on the screen, under the big banners and above the host's caption. AI playtest 1: a row of shouts
        // along the bottom covered score strips and the warm-up line.
        const half = Math.ceil(n / 2), left = idx < half, slot = left ? idx : idx - half;
        const bw = Math.min(150, w + 22), x = left ? 6 + bw / 2 : 1274 - bw / 2, y = 488 + slot * 44;
        heckleRects.push({ x0: x - bw / 2, x1: x + bw / 2, y0: y - 17, y1: y + 17 });
        ctx.translate(x, y); ctx.scale(k, k);
        wobRect(-bw / 2, -17, bw, 34, 900 + idx, 2); fillStroke('#fff', 4, col);
        drawBlob(-bw / 2 + 14, 12, 18, S.players[idx].char, {});
        txtFit(h.text, 9, 1, bw - 34, 17, INK, 'center');
      } else {
        const r = sbRow(sbIndex(h.pid)), x = SB.x - 22 - w / 2, y = r.y + r.h / 2;
        ctx.translate(x, y); ctx.scale(k, k);
        wobRect(-w / 2, -19, w, 38, 900 + idx, 2); fillStroke('#fff', 5, col);
        ctx.beginPath(); ctx.moveTo(w / 2 - 2, -8); ctx.lineTo(w / 2 + 14, 0); ctx.lineTo(w / 2 - 2, 8); fillStroke('#fff', 0);
        txt(h.text, 0, 1, 20, INK, 'center');
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
  });
}

// ---------------------------------------------------------------- lobby
function drawLobby() {
  logo(420, 80, 0.78);
  txt(S.mode === 'free' ? 'MINIGAME FREE PLAY' : 'a party game hosted by Hosto Mosto', 420, 148, 20, S.mode === 'free' ? '#ffe08a' : '#e6d6ff', 'center', 4);

  // how to join
  panel(40, 178, 760, 168, PAPER, 2);
  txt('1. On your phone, go to', 64, 208, 20, INK);
  txtFit(JOIN_URL, 64, 246, 500, 32, '#4a6fd1');
  txt('2. Type in the room code', 64, 288, 20, INK);
  if (S.net !== 'open') txt('Connecting to the internet...', 64, 322, 15, '#d9463b');
  else txt(S.watching ? `JUST WATCH on the join page for a live picture. ${S.watching} watching` : 'JUST WATCH on the join page: a live picture of this TV', 64, 322, 14, '#8e4a24');
  wobRect(590, 196, 190, 132, 21, 2); fillStroke('#fff3a8', 4);
  txt('ROOM CODE', 685, 218, 16, '#8e4a24', 'center');
  wobText(codeText(), 685, 276, 66, '#d9463b', 8, 2, 170);
  if (S.opts && S.opts.hide) txt('hidden. H shows it', 685, 316, 13, '#8e4a24', 'center');

  // player slots
  for (let i = 0; i < S.maxPlayers; i++) {
    const p = S.players[i];
    const x0 = 40 + (i % 4) * 193, y0 = 366 + Math.floor(i / 4) * 124, cx = x0 + 90;
    panel(x0, y0, 180, 110, p ? '#fff3a8' : 'rgba(251,232,200,.35)', 60 + i);
    if (p) {
      // a little under the old 50: a tall blob in a party hat stuck up out of its card and into the join panel
      if (p.char) drawBlob(cx, y0 + 80, 45, p.char, { hop: true, alpha: p.connected ? 1 : 0.45 });
      else txt('picking...', cx, y0 + 50, 16, '#8e4a24', 'center');
      txtFit(p.name, cx, y0 + 97, 164, 16, INK, 'center'); lobbyTag(p, cx, y0 + 6);
      if (p.bot) { wobRect(x0 + 120, y0 + 8, 52, 24, 70 + i, 1); fillStroke('#6a3fb0', 2); txt('BOT', x0 + 146, y0 + 21, 14, '#fff4d6', 'center'); }
    } else if (S.odd && S.odd.flicker && i === S.players.length && time % 17 < 0.04) { quiet(() => { wobRect(x0, y0, 180, 110, 99, 2); fillStroke('#d8d4d0', 4); drawBlob(cx, y0 + 80, 45, 'nobody', {}); }); } // a frame, every 17 s
    else txt('?', cx, y0 + 56, 40, 'rgba(251,232,200,.5)', 'center');
  }
  const vip = S.players.find((p) => p.vip);
  const ready = S.players.length > 0 && S.players.every((p) => p.char);
  if (vip) txtFit(S.mode === 'free' ? `VIP: ${vip.name} picks the minigames from their phone` : `VIP: ${vip.name} starts the game from their phone`, 420, 640, 760, 20, '#fff4d6', 'center', 4);
  else if (S.players.length && ready) txt(S.mode === 'free' ? 'Press ENTER to pick a minigame' : 'Press ENTER to start', 420, 640, 20, '#fff4d6', 'center', 4);
  else txt('Waiting for players...', 420, 640, 20, '#fff4d6', 'center', 4);
  if (S.players.some((p) => p.bot)) txt('The VIP phone adds and removes bots. So do B and X.', 420, 615, 14, '#cdb8ee', 'center', 3);
  txtFit(CREDIT_LINE, 420, 672, 780, 15, '#e0d2f7', 'center', 3);
  if (Game.opts.pairs && S.mode !== 'free') { quiet(() => { wobRect(664, 128, 136, 34, 22, 1.5); fillStroke('#ff8a6a', 4); }); txt('DOUBLES', 732, 146, 20, INK, 'center'); }
  txt(A.ready() ? 'ESC: main menu    I: who made this    K: keys for the host' : 'Click this screen to turn on sound', 420, 698, 15, A.ready() ? '#cdb8ee' : '#ffe08a', 'center', 3);

  // right column: Hosto Mosto and what he is saying
  const pr = talk(true), shown = pr ? pr.text : S.say || '';
  drawHosto(1040, 330, 150, !!pr && pr.talking);
  panel(830, 548, 420, 150, PAPER, 7);
  ctx.beginPath(); ctx.moveTo(1020, 550); ctx.lineTo(1040, 528); ctx.lineTo(1060, 550); fillStroke(PAPER, 0);
  txt(HOST_NAME, 850, 570, 14, '#8a5bd1');
  let size = 22; while (size > 12 && wrap(S.say || '', 380, size).length > 4) size -= 1;
  quiet(() => txtWrap(shown, 850, 600, 380, size, INK));
}

function drawAwards() {
  const list = S.awards || [], n = Math.max(1, list.length), rh = 118, ph = 96 + n * rh, py = 300 - ph / 2;
  panel(60, py, 800, ph, PAPER, 3);
  wobText(n > 1 ? 'BONUS SOUPS' : 'BONUS SOUP', 460, py + 50, 44, '#d9463b', 8);
  list.forEach((a, i) => {
    const y = py + 118 + i * rh;
    txt(a.title, 100, y, 28, '#4a6fd1');
    txt(a.desc, 100, y + 32, 18, '#8e4a24');
    const ws = a.winners.map(playerById).filter(Boolean);
    const gap = Math.min(64, 330 / Math.max(1, ws.length));
    ws.forEach((p, k) => drawBlob(520 + k * gap, y + 26, 46, p.char, { hop: true }));
    if (ws.length) txtFit(ws.map((p) => p.name).join(' & '), 500, y + 50, 330, 18, INK); else txt('?', 560, y + 8, 54, '#d9463b', 'center'); // the reason first, the name after a drumroll
  });
}
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function spotBeam(x, y) { const g = ctx.createLinearGradient(0, 20, 0, y); g.addColorStop(0, 'rgba(255,244,200,.34)'); g.addColorStop(1, 'rgba(255,244,200,.08)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 30, 0); ctx.lineTo(x + 30, 0); ctx.lineTo(x + 150, y); ctx.lineTo(x - 150, y); ctx.closePath(); ctx.fill(); }
function drawEnd() {
  const ranked = sides(S.players).slice().sort((a, b) => a.place - b.place), first = ranked.filter((p) => p.place === 1);
  wobText(`${first.map(sideName).join(' & ')} ${first.length > 1 || pairs() ? 'WIN' : 'WINS'}!`, 475, 74, 60, '#ffe08a', 10, 0, 820);
  const podium = [[475, 372, 112], [262, 414, 70], [688, 434, 50]];
  // the stage the podium stands on
  quiet(() => { spotBeam(475, 372); wobRect(110, 508, 730, 26, 520, 3); fillStroke('#7a3a2a', 4); for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(152 + i * 72, 521, 5, 0, 7); fillStroke((i + Math.floor(t * 2)) % 2 ? '#ffe08a' : '#8a6a3a', 2); } });
  ranked.slice(0, 3).forEach((p, i) => {
    const [x, y, h] = podium[i], bs = i === 0 ? 158 : 100, won = i === 0;
    wobRect(x - 102, y, 204, h + 26, 500 + i, 3); fillStroke(['#f0c22a', '#d9d9e0', '#c8803a'][i], 4);
    txt('#' + p.place, x - 52, y + 38, won ? 48 : 38, INK, 'center');
    txt(plural(p.soups, 'soup'), x - 12, y + 26, 20, INK); txt(plural(p.coins, 'coin'), x - 12, y + 49, 17, '#5a3a1e');
    if (pairs()) { duo(x, y, bs * 0.72, ...mates(pairWith(p.id)), { hop: won }); if (!won || first.length > 1) txtFit(sideName(p), x, y - bs * 1.36, 214, 22, '#fff', 'center', 6); }
    else { drawBlob(x, y, bs, p.char, { hop: won, mood: won ? 'cheer' : '' }); if (!won || first.length > 1) txtFit(p.name, x, y - bs * 1.55, 200, 24, '#fff', 'center', 7); }
    if (p.egg) quiet(() => drawEgg(x + 78, y + 22, 26)); // carried all night, here at the end too
    if (p.auto) quiet(() => star(x - 82, y + 16, 14, '#f0c22a')); // an autograph from the famous guest
  });
  const rest = ranked.slice(3), cw = Math.min(176, 850 / Math.max(1, rest.length));
  rest.forEach((p, i) => {
    const x = 475 + (i - (rest.length - 1) / 2) * cw;
    quiet(() => { wobRect(x - cw / 2 + 4, 546, cw - 8, 44, 530 + i, 1.5); fillStroke(PAPER, 3.5); if (!pairs()) drawBlob(x - cw / 2 + 26, 586, 32, p.char, { noShadow: true, mood: i === rest.length - 1 ? 'sad' : '' }); });
    const tx = x - cw / 2 + (pairs() ? 14 : 48), tw = cw - (pairs() ? 24 : 58);
    txtFit(`#${p.place} ${sideName(p)}`, tx, 560, tw, 15, INK); txtFit(`${plural(p.soups, 'soup')}, ${plural(p.coins, 'coin')}`, tx, 578, tw, 14, '#8e4a24');
  });
  // Where the scoreboard usually is: the night read back. Every line happened in this game.
  const { x, w } = SB, lines = (S.tapes || []).length ? S.tapes : ['A clean show. Not one of you got caught.'], notes = [];
  let ny = 0; for (const line of lines) { const ls = wrap(line, w - 44, 21); if (ny + ls.length * 27 > 410) break; notes.push([ny, ls]); ny += ls.length * 27 + 18; }
  panel(x, 60, w, 78 + ny, PAPER, 31);
  txt('AFTER THE SHOW', x + w / 2, 92, 24, '#d9463b', 'center');
  for (const [y0, ls] of notes) ls.forEach((l, i) => txt(l, x + 22, 136 + y0 + i * 27, 21, INK));
  CREDIT_LINE.split('. ').forEach((l, i, all) => txtFit(l + (i < all.length - 1 ? '.' : ''), x + w / 2, 588 + i * 20, w, 14, '#e0d2f7', 'center', 3));
  txt('I: who made this', x + w / 2, 634, 14, '#cdb8ee', 'center', 3);
  txtFit('VIP: PLAY AGAIN on your phone (or press R)', x + w / 2, 664, w, 14, '#e9dcff', 'center', 3);
  txt('ROOM ' + codeText(), x + w / 2, 694, 20, CREAM, 'center', 5);
}

// ---------------------------------------------------------------- overlays
function dim(a = 0.6) { ctx.fillStyle = `rgba(20,8,30,${a})`; ctx.fillRect(0, 0, W, H); }
// Who made what, and how. Opened with I. The words are in credits.js, shared with the phone.
const sketchImgs = SKETCHES.slice(0, 3).map((f) => { const im = new Image(); im.src = new URL('../assets/slone/' + f, import.meta.url).href; return im; });
function drawCredits() {
  dim(0.86); BOXES.length = 0;
  panel(110, 30, 1060, 660, PAPER, 6);
  txt('WHO MADE THIS', W / 2, 64, 30, '#d9463b', 'center');
  const imgs = sketchImgs.filter((im) => im.complete && im.naturalWidth), tw = imgs.length ? 760 : 990;
  let y = 104;
  for (const [h, body] of CREDIT_ROWS) { txt(h, 140, y, 14, '#8a5bd1'); const lines = wrap(body, tw, 17); lines.forEach((l, i) => txt(l, 140, y + 21 + i * 21, 17, INK)); y += 30 + lines.length * 21; }
  imgs.forEach((im, i) => { const bw = 200, bh = 150, k = Math.min(bw / im.naturalWidth, bh / im.naturalHeight), x = 930, yy = 110 + i * 170; quiet(() => { ctx.save(); ctx.translate(x + bw / 2, yy + bh / 2); ctx.rotate((i % 2 ? 1 : -1) * 0.03); ctx.fillStyle = '#fff'; ctx.fillRect(-bw / 2 - 6, -bh / 2 - 6, bw + 12, bh + 12); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-bw / 2 - 6, -bh / 2 - 6, bw + 12, bh + 12); ctx.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); ctx.restore(); }); });
  if (imgs.length) txt("Slone's sketches", 1030, 96, 14, '#8e4a24', 'center');
  txt('Press I to close', W / 2, 668, 15, '#8e4a24', 'center');
}
// The keys the host can press. Off the lobby, so players are not shown developer shortcuts.
function drawKeys() {
  dim(0.8); BOXES.length = 0;
  panel(190, 90, 900, 540, PAPER, 9); // wide enough for the longest line: it ran out of the box at 620
  txt('KEYS FOR THE HOST', W / 2, 130, 28, '#d9463b', 'center');
  const rows = [['ENTER', 'start the game'], ['ESC', 'back to the main menu'], ['B / X', 'add a bot / remove a bot'], ['V', 'pass VIP to the next phone (or any phone, from the VIP menu)'], ['P', 'how to open the admin page'], ['H', 'hide or show the room code'], ['C', 'calm mode: no shake, no flashes'], ['M', 'sound: all, no music, off (volumes: OPTIONS)'], ['F', 'fullscreen'], ['SPACE', 'pause (during a game)'], ['I', 'who made this']];
  rows.forEach(([k, d], i) => { txt(k, 330, 178 + i * 36, 20, '#4a6fd1', 'right'); txtFit(d, 354, 178 + i * 36, 700, 20, INK); });
  txt('Press K to close', W / 2, 604, 15, '#8e4a24', 'center');
}
function drawPaused() {
  dim(0.86); BOXES.length = 0; // dark enough that the scoreboard under it does not fight the word
  wobText('PAUSED', W / 2, 310, 110, '#fff4d6', 14, 0, 860);
  txt('SPACE, the VIP phone or the admin page starts it again', W / 2, 420, 20, '#e9dcff', 'center', 4);
  const vp = S.players.find((p) => p.vip);
  if (vp) txtFit(`${vp.name}'s phone can also quit, change the sound or hand over VIP`, W / 2, 456, 1000, 17, '#cdb8ee', 'center', 3);

}
function drawPin() {
  dim(0.75); BOXES.length = 0;
  panel(340, 200, 600, 300, PAPER, 5);
  txt('ADMIN', W / 2, 240, 30, '#d9463b', 'center');
  txt('On any phone or laptop, open', W / 2, 290, 18, INK, 'center');
  txtFit(JOIN_URL + '/admin', W / 2, 326, 560, 26, '#4a6fd1', 'center');
  // with the code hidden (a stream), the admin PIN stays off the screen too
  const vp = S.players.find((p) => p.vip);
  txtFit(vp ? `The PIN is on ${vp.name}'s phone.` : 'The PIN shows on the VIP phone.', W / 2, 384, 560, 26, INK, 'center');
  txt('Wrong VIP? Press V in the lobby. The PIN changes.', W / 2, 426, 16, '#8e4a24', 'center');
  txt('Press P to hide this.', W / 2, 462, 15, '#8e4a24', 'center');
}
function drawResume() {
  logo(W / 2, 150, 0.85);
  panel(290, 260, 700, 250, PAPER, 5);
  txt(`The game in room ${S.code} got interrupted.`, W / 2, 310, 24, INK, 'center');
  txt(`Picking up where it left off in ${Math.ceil(S.resumeLeft)}...`, W / 2, 360, 24, '#d9463b', 'center');
  txt('ENTER: resume now', W / 2, 420, 20, INK, 'center');
  txt('N: forget it and open a new room', W / 2, 456, 20, INK, 'center');
}

// ---------------------------------------------------------------- main loop
function frame(now) {
  const p0 = performance.now();
  const dt = Math.min(0.25, (now - last) / 1000); last = now; time += dt; // a slow TV drops frames. The picture must still keep up with the game
  if (window.__collect) BOXES.length = 0;
  setFrame(time, Game.state());
  FX.opts.calm = !!Game.opts.calm;
  for (const k in POSE) delete POSE[k]; // the bow every blob takes while FINISH! is up
  if (S.phase === 'mg' && S.mg && S.mg.finished && S.mg.poses) for (const pid in S.mg.poses) { const q = playerById(pid); if (q && q.char) POSE[q.char] = S.mg.poses[pid]; }
  FX.update(dt); pickMusic(); A.setHush(!!(S.odd && S.odd.last)); A.setVols(Game.opts.vol); Game.setFront(frontOn());
  recordMg();
  if (isFull()) FX.boardGone();
  if (S.phase !== lastPhase) { if (S.phase === 'mg_results') FX.dropBanner(); lastPhase = S.phase; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#160c2b'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, offX, offY);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  const sh = FX.shakeNow();
  ctx.save(); ctx.translate(W / 2 + sh.x, H / 2 + sh.y); ctx.rotate(sh.r); ctx.translate(-W / 2, -H / 2);
  pollPads();
  if (frontOn()) drawFront(dt);
  else if (S.phase === 'free') { drawFree(...freeSay()); drawPops(dt); }
  else if (S.phase === 'void') drawVoid((Date.now() - S.voidAt) / 1000);
  else drawRoom(dt);
  if (S.phase !== 'end' && S.phase !== 'mg_results' && !partsDrawn) FX.drawParticles(); // on a results screen the confetti is drawn under the table
  partsDrawn = false;
  if (!frontOn()) drawAd(); // a commercial break covers the whole screen, confetti and all
  ctx.restore();
  FX.drawOver(dt);
  if (S.paused) drawPaused();
  if (showPin) drawPin();
  if (showCredits) drawCredits();
  if (showKeys) drawKeys();
  if (note && performance.now() < note.until) quiet(() => { const nw = Math.max(220, note.text.length * 15 + 44); panel(W / 2 - nw / 2, 60, nw, 44, PAPER, 8); txt(note.text, W / 2, 83, 22, INK, 'center'); });
  ctx.restore();
  if (window.__collect) window.__boxes = BOXES.slice();
  if (window.__prof) window.__prof.push(performance.now() - p0); // test hook: how long each frame took to draw
  requestAnimationFrame(frame);
}
function freeSay() { const pr = talk(); return pr ? [pr.text, pr.talking] : [null, false]; }
// Everything that happens in the room: the lobby, the board, the minigames, the results.
let lastEndAt = 0, endWall = 0; // the blooper reel goes by the wall clock: a TV tab in the background draws few frames
// The last show: half the studio lights are off.
function halfLit() {
  const g = ctx.createRadialGradient(470, 300, 120, 470, 300, 640); g.addColorStop(0, 'rgba(4,2,8,.3)'); g.addColorStop(1, 'rgba(4,2,8,.8)');
  ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = g; ctx.fillRect(0, 0, 925, 600); ctx.restore();
}
function drawRoom(dt) {
  drawBG();
  if (S.phase === 'resume') drawResume();
  else if (S.phase === 'lobby') drawLobby();
  else if (isFull()) { drawFull(dt); drawPops(dt); }
  else {
    const overlay = ['awards', 'silly', 'end'].includes(S.phase);
    if (S.phase === 'end' && S.odd && S.odd.last) { if (!lastEndAt) lastEndAt = time; drawLastEnd(time - lastEndAt); return; }
    if (S.phase === 'end') { if (!lastEndAt) { lastEndAt = time; endWall = performance.now(); reelReset(); } stepReel((performance.now() - endWall) / 1000); if (reelOn() && drawReel()) return; } else lastEndAt = 0;
    if (S.phase !== 'end') { drawBoard(overlay ? 0 : dt); drawWeather(dt); drawCameo(); drawAudience(); }
    if (S.odd && S.odd.last && S.phase !== 'end') halfLit();
    if (S.wheel || S.show || S.scene || (S.menu && S.menu.total != null)) FX.noDie();
    if (S.focus) drawFocus((id) => nodeScreen(id));
    if (S.wheel) drawWheel();
    if (S.show) drawShow();
    if (S.scene) drawScene(!!(S.scene && talkingNow(S.scene.who || S.scene.kind)));
    if (!overlay && !S.scene) { drawTopBar(); drawBetChip(); drawQueue(); }
    if (S.sign) drawSign(tokenScreen);
    if (S.lesson) drawLesson();
    if (S.call) drawCall();
    if (S.menu && !S.menu.pair) drawTurnCard(ITEM_ICONS); else if (pairMenu() && !S.menu.look && !FX.bannerOn()) drawPairMarks(nodeScreen, tokenScreen);
    if (S.phase === 'end') FX.drawParticles(); // confetti falls behind the scores
    if (S.phase !== 'end') drawSidebar();
    if (S.phase === 'awards') { ctx.fillStyle = 'rgba(20,8,30,.55)'; ctx.fillRect(0, 0, 925, 596); drawAwards(); }
    if (S.phase === 'silly') drawSilly();
    if (S.phase === 'end') drawEnd();
    // coins and confetti on the board fall under Hosto's speech box: they fell through his words ("11 co$ns out")
    if (S.phase !== 'end' && S.phase !== 'mg_results') { FX.drawParticles(); partsDrawn = true; }
    drawHostBubble();
    drawPops(dt);
  }
}
let partsDrawn = false;

window.__state = () => S;
window.__cam = camNow;
window.__front = () => frontKind(); // test hook: 'gate', 'opening', 'menu' or null
// The opening and the main menu play when the TV is switched on fresh. A TV tab that was refreshed in the middle of a
// show, or in a lobby people were just sitting in, goes straight back to the room: nobody wants the opening then.
// The test bench (?local=1) starts in the room unless ?intro=1 (or ?intro=menu) asks for the front.
const Q = new URLSearchParams(location.search);
A.prefetch();
document.fonts.load('24px VCR').finally(() => {
  const info = Game.boot({ onEvent, hasClip });
  const st = Game.state(), wanted = Q.has('intro') || (!st.local && !Q.has('nomenu'));
  const refreshed = info.from === 'resume' || (info.from === 'lobby' && info.people > 0 && info.age < 20 * 60e3);
  initFront(wanted && !refreshed ? (Q.get('intro') === 'menu' ? 'menu' : 'gate') : null, {
    start: (mode) => Game.setMode(mode),
    credits: () => { showCredits = true; },
    keys: () => { showKeys = true; },
    joinUrl: JOIN_URL,
  });
  requestAnimationFrame(frame);
});
void H; void hash; void boil; void mgPanel; void ITEMS; void drawSoup;

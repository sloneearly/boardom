// BOARDOM phone controller. Shows whatever "view" the TV sends and sends back taps.
import { joinRoom, watchPeer, cleanCode, LOCAL, LOCAL_CODE } from './net.js?v=12212144';
import { AUDIO_BASE, PHONE } from './sounds.js?v=12212144';
import * as OPS from './ops.js?v=12212144';
import { drawBlob, useCtx, setFrame, setHats, zimblortPicture } from './draw.js?v=12212144';
import { livingRoom, couch, lighting, tvSet, staticNoise, TVX, TVY, TVW, TVH, SEAT_Y } from './room.js?v=12212144';
import { CREDIT_ROWS } from './credits.js?v=12212144';
import { NODES, TYPES, typeAt } from './board.js?v=12212144';
import { CHARACTERS } from './content.js?v=12212144';
import { fpScreen, mapScreen, standoffScreen, padKeys } from './phone_fp.js?v=12212144';
import { kartScreen } from './phone_kart.js?v=12212144';
import { padScreen, marketScreen } from './phone_big5.js?v=12212144';
import { touchScreen } from './phone_touch.js?v=12212144';
import './phone_apps.js?v=12212144';
import './phone_apps2.js?v=12212144';
import './phone_apps3.js?v=12212144';
import { drawPhoto, drawCow } from './fun_draw.js?v=12212144';

const $ = (id) => document.getElementById(id);
const main = $('main');
const params = new URLSearchParams(location.search);
const SLOT = params.get('slot') || '';             // debug page: keeps fake phones apart
const AUTO = params.get('auto');                   // debug page: join with this name right away
// AI playtest bench (bench/): lets the bench read what a canvas screen is doing. Nothing changes without ?bench=1.
const BENCH = params.has('bench');
const probe = (fn) => { if (BENCH) window.__probe = fn; };
const K = (k) => 'boardom_' + SLOT + k;
const store = {
  get: (k) => { try { return localStorage.getItem(K(k)); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(K(k), v); } catch (e) {} },
  del: (k) => { try { localStorage.removeItem(K(k)); } catch (e) {} },
};

let link = null, code = '', wantName = '', joined = false, triedJoin = false, sawRoom = false;
let view = null, me = null, renderedKey = '';
let timerRAF = null, localTimers = [], cleanups = [];
let remoteUI = null; // the free play remote, while it is on screen
let diceUI = null, lastCoins = null, lastSoups = null;
let mgHandler = null;     // the screen on show can listen for small real-time messages from the TV
let warm = 0;             // 1: a warm-up is on and we have not tapped READY. 2: we have. 0: no warm-up
let askSeen = null, lastHk = null; // the last question token seen, the last heckle buttons the TV sent
let deals = null, dealsOn = false, dealStep = {};
let vipOpen = false, vipActs = [], lastBots = [], sure = ''; // the VIP menu (playtest 3): open or not, the actions for where we are, the bots in the room // the back room: what the TV last told us, whether the panel is open, where we are in it

// ---------------------------------------------------------------- feedback: every touch makes a sound and a flash
// (iPhones cannot vibrate from a web page, so sound and motion carry it there.)
let AC = null;
const pbuf = {};
function unlock() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  for (const [k, f] of Object.entries(PHONE)) {
    fetch(AUDIO_BASE + 'sfx/' + f + '.mp3').then((r) => r.arrayBuffer()).then((ab) => new Promise((res, rej) => { const q = AC.decodeAudioData(ab, res, rej); if (q && q.catch) q.catch(rej); })).then((b) => { pbuf[k] = b; }).catch(() => {});
  }
}
document.addEventListener('pointerdown', unlock, true);
// Real recorded sounds (see js/sounds.js). rate changes the pitch.
// This phone's own sound: ON, LOW or OFF (playtest 3). Kept on the phone.
let phoneVol = (() => { const r = store.get('pvol'); const v = r == null ? 1 : Number(r); return [1, 0.4, 0].includes(v) ? v : 1; })();
const phoneVolLabel = () => (phoneVol >= 1 ? 'ON' : phoneVol > 0 ? 'LOW' : 'OFF');
function snd(n, rate = 1, vol = 1) {
  const b = pbuf[n]; if (!AC || !b || !phoneVol) return; vol *= phoneVol;
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(AC.destination); s.start();
}
const buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };
// Sounds made on the spot for GHOST IN THE MACHINE ROOM (playtest 3): a heartbeat, a scream, a whisper, a light buzzing.
function synth(kind) {
  if (!AC || !phoneVol) return;
  const t0 = AC.currentTime, out = AC.createGain(); out.gain.value = phoneVol; out.connect(AC.destination);
  const noise = (dur) => { const b = AC.createBuffer(1, Math.ceil(AC.sampleRate * dur), AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = AC.createBufferSource(); n.buffer = b; return n; };
  const env = (g, at, peak, hold, end) => { g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(peak, t0 + at + 0.02); g.gain.setValueAtTime(peak, t0 + at + hold); g.gain.exponentialRampToValueAtTime(0.0001, t0 + end); };
  if (kind === 'heart') for (const [at, f] of [[0, 58], [0.17, 48]]) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; env(g, at, 0.9, 0.03, at + 0.18); o.connect(g).connect(out); o.start(t0 + at); o.stop(t0 + at + 0.22); }
  if (kind === 'scream') {
    const n = noise(1.3), bp = AC.createBiquadFilter(), g = AC.createGain(); bp.type = 'bandpass'; bp.Q.value = 2.5; bp.frequency.setValueAtTime(2600, t0); bp.frequency.exponentialRampToValueAtTime(500, t0 + 1.2); env(g, 0, 0.9, 0.5, 1.25); n.connect(bp).connect(g).connect(out); n.start(t0);
    const o = AC.createOscillator(), og = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(1100, t0); o.frequency.exponentialRampToValueAtTime(170, t0 + 1.2); lfo.frequency.value = 23; lg.gain.value = 60; lfo.connect(lg).connect(o.frequency); env(og, 0, 0.35, 0.45, 1.2); o.connect(og).connect(out); o.start(t0); lfo.start(t0); o.stop(t0 + 1.3); lfo.stop(t0 + 1.3);
  }
  if (kind === 'whisper') { const n = noise(1.8), bp = AC.createBiquadFilter(), g = AC.createGain(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 4; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.12, t0 + 0.7); g.gain.linearRampToValueAtTime(0.0001, t0 + 1.7); n.connect(bp).connect(g).connect(out); n.start(t0); }
  if (kind === 'buzz') { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = 60; env(g, 0, 0.08, 0.12, 0.2); o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.25); }
}
let calm = false; // the host can turn off flashes for the whole room
function flash(color) {
  const f = document.getElementById('flash'); if (!f || calm) return;
  f.style.background = color || '#fff'; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
}

// ---------------------------------------------------------------- connection
function connect(newCode, name) {
  if (link) link.close();
  code = newCode; wantName = name || ''; joined = false; triedJoin = false; sawRoom = false; view = null; renderedKey = '';
  link = joinRoom(code, {
    onOpen: () => { sawRoom = true; link.send({ type: 'hello', role: 'phone', pid: store.get('pid_' + code) }); },
    onMsg,
    onStatus: (s) => {
      $('banner').style.display = joined && s !== 'open' ? 'block' : 'none';
      if (!joined && s === 'noroom' && !sawRoom) showJoin(`Can't find room ${code}. Check the code on the TV. (${link.info()})`);
    },
  });
}
const send = (o) => link && link.send(o);
window.__via = () => (link ? link.via() + ' / ' + link.info() : ''); // for troubleshooting

function onMsg(m) {
  if (!m) return;
  if (m.type === 'joined') {
    joined = true;
    store.set('pid_' + code, m.pid); store.set('code', code); store.set('seen', String(Date.now()));
    $('banner').style.display = 'none';
  }
  if (m.type === 'need_join') {
    joined = false; store.del('pid_' + code); view = null; renderedKey = '';
    if (m.kicked) { wantName = ''; return showJoin('You were removed from the game. You can join again.'); }
    if (wantName && !triedJoin) { triedJoin = true; return send({ type: 'join', name: wantName }); }
    if (m.inProgress) return showInProgress();
    showJoin();
  }
  if (m.type === 'error') showJoin(m.msg);
  if (m.type === 'paused') showPaused(m.on);
  if (m.type === 'mg') { if (mgHandler) mgHandler(m.d); return; }
  if (m.type === 'toast') showToast(m.text, m.good);
  if (m.type === 'warm') { warm = m.warm || 0; drawWarm(); }
  if (m.type === 'hold') { showHold(m.text, m.ms, m.me); renderedKey = ''; return; } // the real round's screen can match the practice one: draw it fresh
  if (m.type === 'view') {
    calm = !!m.calm;
    // A question for this phone (the die, a fork, the soup) closes the Back Room, or its timer runs out unseen
    // under the panel (AI playtest 1). The bet slip is optional, so it does not.
    if (m.view && m.view.token && m.view.token !== askSeen && !['wait', 'big', 'bet'].includes(m.view.screen)) { askSeen = m.view.token; if (dealsOn) { dealsOn = false; dealStep = {}; showToast('Your phone needs you. The Back Room can wait.'); } }
    me = m.me; view = m.view; warm = m.warm || 0; deals = m.deals || null;
    if (view && view.hk) lastHk = view.hk;
    if (me && me.char) setHats({ [me.char]: me.hat });
    showPaused(m.paused);
    store.set('seen', String(Date.now()));
    if (view && view.botList) lastBots = view.botList;
    drawHeader(); drawWarm(); drawDeals(); render(); drawVip();
  }
}

// Lock the page against zooming. iPhone Safari ignores user-scalable=no, so fast taps or two thumbs on a
// game canvas could zoom the page in and leave it stuck. Block the pinch gesture, the double-tap, and any
// default touch handling on canvases. If the page still ends up zoomed, snap it back.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchstart', (e) => { if (e.touches.length > 1 || (e.target && e.target.tagName === 'CANVAS')) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (e.target && e.target.tagName === 'CANVAS')) e.preventDefault(); }, { passive: false }); // one finger may still scroll a long list
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => { const now = Date.now(), tag = e.target && e.target.tagName; if (now - lastTouchEnd < 350 && tag !== 'INPUT' && tag !== 'TEXTAREA') e.preventDefault(); lastTouchEnd = now; }, { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault());
if (window.visualViewport) {
  const vp = document.querySelector('meta[name=viewport]'), base = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';
  window.visualViewport.addEventListener('resize', () => {
    const a = document.activeElement, typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA');
    if (window.visualViewport.scale > 1.02 && !typing && vp) { vp.setAttribute('content', base + ', minimum-scale=1'); setTimeout(() => vp.setAttribute('content', base), 300); }
  });
}

// Keep the screen awake during the game where the browser allows it.
let wake = null;
async function stayAwake() { try { if ('wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) {} }
document.addEventListener('pointerdown', stayAwake);
document.addEventListener('visibilitychange', () => { if (!document.hidden && joined) stayAwake(); });

// ---------------------------------------------------------------- little DOM helpers
function drawHeader() {
  if (!me) return;
  $('hdr').style.display = 'flex';
  $('dot').style.background = me.color; document.documentElement.style.setProperty('--me', me.color);
  document.body.classList.toggle('gold', !!me.gold); // a gold phone for the night (fun.js)
  if (me.char) { myBlob(); if (blobPic && blobUrlOf !== blobOf) { blobUrl = blobPic.toDataURL(); blobUrlOf = blobOf; } if (blobUrl) { $('dot').style.background = `center 20% / 150% no-repeat url(${blobUrl}) ${me.color}22`; $('dot').classList.add('pic'); } }
  $('nm').textContent = me.name + (me.vip && !me.inGame ? ' (VIP)' : ''); // in a game the pause button marks the VIP, and the name needs the room
  $('st').textContent = `SOUP ${me.soups}  $${me.coins}`;
  $('dirty').textContent = me.dirty ? `dirty $${me.dirty}` : '';
  $('pauseBtn').style.display = me.vip && me.inGame ? '' : 'none';
  if (lastCoins != null && (me.coins !== lastCoins || me.soups !== lastSoups)) {
    const d = me.coins - lastCoins, up = me.soups > lastSoups || d > 0;
    const st = $('st'); st.classList.remove('bump'); void st.offsetWidth; st.classList.add('bump');
    if (d) { const f = el('div', { class: 'delta ' + (d > 0 ? 'up' : 'down'), text: (d > 0 ? '+' : '') + d }); document.body.appendChild(f); setTimeout(() => f.remove(), 900); }
    snd(up ? 'coin' : 'lose'); if (!up) buzz(80);
  }
  lastCoins = me.coins; lastSoups = me.soups;
}
function el(tag, attrs = {}, kids = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v);
  }
  for (const k of [].concat(kids)) if (k) e.appendChild(k);
  return e;
}
// pointerdown feels much snappier than click on phones
function tapBtn(label, fn, cls = 'btn') {
  const b = el('button', { class: cls, text: label });
  let fired = false;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (b.disabled) return; unlock(); b.classList.add('down'); snd('tap'); buzz(8); fn(b); fired = true; });
  b.addEventListener('pointerup', () => b.classList.remove('down'));
  b.addEventListener('pointerleave', () => b.classList.remove('down'));
  b.addEventListener('click', () => { if (!fired && !b.disabled) fn(b); fired = false; });
  return b;
}
function answer(v) { send({ type: 'input', token: view.token, value: v }); snd('ok'); flash(me ? me.color : '#fff'); }
function clearScreen() {
  main.innerHTML = '';
  if (BENCH) window.__probe = null;
  localTimers.forEach(clearInterval); localTimers = [];
  cleanups.forEach((f) => f()); cleanups = []; mgHandler = null;
  if (timerRAF) { cancelAnimationFrame(timerRAF); timerRAF = null; }
  if (peekClose && view && view.screen !== 'wait' && view.screen !== 'vip') { peekClose(); peekClose = null; } // your turn: the sheet goes away
  document.body.classList.remove('hurry'); $('timer').style.width = '0'; if ($('tleft')) $('tleft').textContent = '';
}
// warn: seconds left when it starts to tick and buzz (the turn menu)
function startTimerBar(duration, warn) {
  if (!duration) return;
  const start = performance.now(), bar = $('timer'); let beat = 0;
  const tick = () => {
    const k = Math.max(0, 1 - (performance.now() - start) / duration);
    bar.style.width = k * 100 + '%'; bar.style.background = k < 0.25 ? '#d9463b' : '#5bb04a';
    const s = Math.ceil(k * duration / 1000), tl = $('tleft'); if (tl) { tl.textContent = k > 0 && duration >= 4000 ? s + 's' : ''; tl.style.color = k < 0.25 ? '#ff9a8a' : '#cdb8ee'; }
    if (warn && s <= warn && s !== beat && k > 0) { if (!beat || beat > s) { if (!beat) { flash('#d9463b'); buzz([120, 60, 120]); } else buzz(20); snd('tap', 1.5, 0.6); } beat = s; document.body.classList.add('hurry'); }
    if (k > 0) timerRAF = requestAnimationFrame(tick);
  };
  tick();
}

// ---------------------------------------------------------------- pause, warm-up bar, private messages
function showPaused(on) {
  $('paused').style.display = on ? 'flex' : 'none'; $('resumeBtn').style.display = on && me && me.vip ? '' : 'none';
  const pm = $('pmenu'); pm.innerHTML = ''; if (!on) return;
  // The VIP's pause menu (playtest 3): the way out of a minigame or a show is here, plus the VIP menu.
  if (me && me.vip) { for (const b of [...placeActs(), ['VIP MENU', () => openVip()]].map(actBtn)) pm.append(b); }
  pm.append(phoneSoundBtn());
}
// What the VIP can do from here: quit a free play minigame, or end the show.
function placeActs() {
  if (!me || !me.vip) return [];
  if (me.arcade) return [['QUIT THIS MINIGAME', () => send({ type: 'quitmg' }), 'warn']];
  if (me.inGame) return [...(me.warmup ? [['START IT NOW', () => send({ type: 'startnow' })]] : []), ['END THE SHOW NOW', () => send({ type: 'endshow', how: 'results' }), 'warn', true], ['BACK TO THE LOBBY', () => send({ type: 'endshow', how: 'lobby' }), 'warn', true]];
  return [['MAIN MENU', () => send({ type: 'menu' })]];
}
// [label, fn, class, ask first]. A button that cannot be undone asks for a second tap.
function actBtn([label, fn, cls, ask]) {
  const b = tapBtn(sure === label ? 'SURE? TAP AGAIN' : label, () => {
    if (ask && sure !== label) { sure = label; b.textContent = 'SURE? TAP AGAIN'; setTimeout(() => { if (sure === label) { sure = ''; b.textContent = label; } }, 3000); return; }
    sure = ''; vipOpen = false; drawVip(); fn();
  }, 'btn' + (cls ? ' ' + cls : ''));
  return b;
}
function phoneSoundBtn() {
  const b = tapBtn('PHONE SOUND: ' + phoneVolLabel(), () => { phoneVol = phoneVol >= 1 ? 0.4 : phoneVol > 0 ? 0 : 1; store.set('pvol', String(phoneVol)); b.textContent = 'PHONE SOUND: ' + phoneVolLabel(); snd('ok'); }, 'btn small');
  return b;
}
// ---------------------------------------------------------------- the VIP menu
// One sheet for everything the VIP can do that is not the game itself: hand over VIP, the TV's volume, bots, the way out.
function openVip(acts) { vipOpen = true; vipActs = acts || placeActs(); sure = ''; drawVip(); }
function drawVip() {
  const box = $('vipmenu');
  if (!vipOpen || !me || !me.vip) { vipOpen = false; box.style.display = 'none'; box.innerHTML = ''; return; }
  const top = box.scrollTop; box.innerHTML = ''; box.style.display = 'flex';
  box.append(el('h2', { text: 'VIP MENU' }));
  for (const a of vipActs) box.append(actBtn(a));
  box.append(el('h3', { text: 'TV SOUND' }));
  const vol = me.vol || {};
  for (const [k, label] of [['all', 'VOLUME'], ['music', 'MUSIC'], ['fx', 'EFFECTS'], ['voice', 'VOICES']]) {
    const n = Number(vol[k]) || 0, set = (v) => { send({ type: 'vol', k, v: Math.max(0, Math.min(10, v)) }); };
    box.append(el('div', { class: 'volrow' }, [el('span', { text: label }), tapBtn('-', () => set(n - 1), 'btn small'), el('b', { text: n <= 0 ? 'OFF' : String(n) }), tapBtn('+', () => set(n + 1), 'btn small')]));
  }
  box.append(el('h3', { text: 'GIVE VIP TO' }));
  const people = me.people || [];
  if (!people.length) box.append(el('p', { text: 'Nobody else is here yet.' }));
  else { const g = el('div', { class: 'chips' }); for (const q of people) { const b = tapBtn(q.name, () => { send({ type: 'givevip', to: q.id }); vipOpen = false; drawVip(); }); if (q.char) b.prepend(faceOf(q.char, q.hat)); g.append(b); } box.append(g); }
  if (!me.inGame) { box.append(el('h3', { text: 'BOTS' })); box.append(botChips()); }
  box.append(el('h3', { text: 'THIS PHONE' }), phoneSoundBtn());
  if (!me.inGame) box.append(el('div', { class: 'row' }, [tapBtn('Change blob', () => { vipOpen = false; send({ type: 'pickchar', char: null }); }, 'btn small'), tapBtn('Change outfit', () => { vipOpen = false; send({ type: 'pickhat', hat: null }); }, 'btn small')]));
  box.append(tapBtn('CLOSE', () => { vipOpen = false; drawVip(); }));
  box.scrollTop = top;
}
// + BOT, then every bot by name. Tap a bot to take it out (playtest 3: - BOT took out a bot you could not see).
function botChips() {
  const g = el('div', { class: 'chips' }), full = !!view && view.count >= (view.max || 8);
  const add = tapBtn('+ BOT', () => send({ type: 'addbot' })); add.disabled = full; g.append(add);
  for (const q of lastBots) { const b = tapBtn(q.name, () => send({ type: 'rmbot', pid: q.id }), 'btn x'); b.setAttribute('aria-label', 'Remove the bot ' + q.name); if (q.char) b.prepend(faceOf(q.char, null)); g.append(b); }
  return g;
}
for (const id of ['pauseBtn', 'resumeBtn']) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); snd('tap'); send({ type: 'pause' }); });
// The warm-up bar sits under the header during practice. The gamepad, Blob Ops and the rule card have their own READY.
const ownReady = () => view && ['gp', 'ops', 'ready', 'fp', 'fpmap', 'pad', 'touch'].includes(view.screen);
// What the first-person screens (phone_fp.js) need from this page.
const fpEnv = () => ({ main, el, send, snd, synth, isCalm: () => calm, buzz, flash, cleanups, onMg: (fn) => { mgHandler = fn; }, startTimerBar, isPaused: () => $('paused').style.display === 'flex', unlock, myColor: () => (me ? me.color : '#e8553a') });
function drawWarm() {
  const w = $('warm'), on = warm > 0 && !ownReady();
  w.style.display = on ? 'flex' : 'none'; document.body.classList.toggle('warming', on); if (!on) return;
  w.className = warm === 2 ? 'set' : '';
  w.innerHTML = '';
  w.append(el('span', { text: warm === 2 ? 'READY! Waiting for the rest.' : 'PRACTICE. Nothing counts yet.' }));
  const b = el('button', { text: 'READY' });
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); snd('ok'); buzz(30); warm = 2; drawWarm(); send({ type: 'ready' }); });
  w.append(b);
}
// Height left for a game canvas: the window minus whatever bars are showing above the game.
const roomH = () => innerHeight - ($('warm').style.display === 'none' ? 0 : $('warm').offsetHeight);
let toastT = 0;
function showToast(text, good) {
  const t = $('toast'); t.textContent = text; t.className = good ? 'good' : ''; t.style.display = 'block'; document.body.classList.add('toasting');
  snd(good ? 'coin' : 'tap'); buzz(good ? [30, 30, 60] : 25);
  clearTimeout(toastT); toastT = setTimeout(() => { t.style.display = 'none'; document.body.classList.remove('toasting'); }, 4200);
}

// ---------------------------------------------------------------- the back room: bribes, hit jobs, side bets, snitching
// None of this shows on the TV. The TV (the referee) checks every deal, so the phone only has to ask.
$('dealsBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); snd('tap'); dealsOn = !dealsOn; dealStep = {}; drawDeals(); });
function drawDeals() {
  const open = !!deals && deals.open && joined, btn = $('dealsBtn'), box = $('deals'), off = $('offer');
  btn.style.display = open ? '' : 'none'; btn.textContent = dealsOn ? 'CLOSE' : 'DEALS';
  btn.classList.toggle('hot', open && !dealsOn && deals.offers.length > 0);
  // an offer from somebody else sits on top of whatever the phone is showing
  const o = open && deals.offers[0];
  if (o) {
    if (off.dataset.id !== o.id) { off.dataset.id = o.id; buzz([60, 40, 60]); snd('turn'); }
    off.innerHTML = ''; off.style.display = 'block';
    const ans = (yes) => { send({ type: 'deal', kind: 'answer', id: o.id, yes }); off.style.display = 'none'; snd(yes ? 'ok' : 'tap'); };
    const y = el('button', { class: 'yes', text: 'TAKE IT' }), n = el('button', { text: 'NO' });
    y.addEventListener('pointerdown', (e) => { e.preventDefault(); ans(true); }); n.addEventListener('pointerdown', (e) => { e.preventDefault(); ans(false); });
    off.append(el('div', { text: 'OFFER: ' + o.text }), el('div', { class: 'row' }, [y, n]));
  } else { off.style.display = 'none'; off.dataset.id = ''; }
  if (!open) dealsOn = false;
  box.style.display = dealsOn ? 'flex' : 'none'; box.innerHTML = '';
  if (!dealsOn) return;
  const S = dealStep, go = (patch) => { dealStep = { ...S, ...patch }; drawDeals(); };
  const pickRow = (title, list, fn, grid) => { box.append(el('h2', { text: title })); const g = el('div', { class: grid ? 'grid' : 'list' }); for (const [label, val, sub, off] of list) { const b = tapBtn(label, () => fn(val)); const q = deals.others.find((x) => x.id === val); if (q && q.char) b.prepend(faceOf(q.char, q.hat)); if (sub) b.append(el('small', { text: sub })); if (off) b.disabled = true; g.append(b); } box.append(g); };
  const back = () => box.append(tapBtn('Back', () => { dealStep = {}; drawDeals(); }, 'btn small'));
  const nameOf = (id) => (deals.others.find((q) => q.id === id) || {}).name || '?';
  const fire = (msg) => { send({ type: 'deal', ...msg }); dealsOn = false; dealStep = {}; drawDeals(); };
  const people = (skip) => deals.others.filter((q) => q.id !== skip).map((q) => [q.name, q.id]);
  const range = (kind) => { const a = deals.amounts[kind]; return `${a[0]} to ${a[a.length - 1]} coins`; };
  const broke = !!me && me.coins < deals.fine; // a wrong tip has to be paid for
  const amounts = (kind) => deals.amounts[kind].map((a) => [String(a), a, '', !!me && a > me.coins]); // the 4th value greys the button out: you cannot afford it
  if (!S.kind) {
    box.append(el('h2', { text: 'THE BACK ROOM' }), el('p', { text: 'The TV does not see any of this.' }));
    if (me && me.dirty) box.append(el('p', { class: 'mine', text: `You hold ${me.dirty} dirty coins. Security can take them.` }));
    if (deals.badge) { // Pat's badge: one file a round, for these eyes only
      const d = deals.badge; box.append(el('p', { class: 'file', text: `PAT'S BADGE. ${d.text}` }));
      const row = el('div', { class: 'row' }, [tapBtn(d.used ? 'USED' : 'POINT IT AT...', () => go({ kind: 'accuse' }), 'btn small'), tapBtn(d.on ? `SELL SILENCE (${d.hush})` : 'NOTHING TO SELL', () => fire({ kind: 'hush', to: d.on }), 'btn small')]);
      row.firstChild.disabled = d.used; row.lastChild.disabled = !d.on || d.used || !!d.hushed; box.append(row);
    }
    pickRow('', [['BRIBE', 'bribe', `${range('bribe')}. Slip someone coins. A bribed bot leaves you alone`], ['HIT JOB', 'hit', `${range('hit')}, up front. Pay someone to duel a rival`], ['SIDE BET', 'side', `${range('side')}. You against one rival, next minigame`], [deals.snitched ? 'SNITCH (used this turn)' : 'SNITCH', 'snitch', broke ? `You need ${deals.fine} coins: a wrong tip costs ${deals.fine}` : `Free. Half of a bust is yours. Wrong? Pay ${deals.fine}`, broke || deals.snitched]], (k) => { if (k === 'snitch' && (deals.snitched || broke)) return; go({ kind: k }); });
    for (const line of [...deals.jobs.map((j) => 'YOUR JOB: ' + j), ...deals.hired, ...deals.side.map((s) => 'SIDE BET: ' + s)]) box.append(el('p', { class: 'mine', text: line }));
    return;
  }
  if (S.kind === 'bribe') {
    if (!S.to) pickRow('Bribe who?', people(), (id) => go({ to: id }), true);
    else if (!S.amount) pickRow(`How much for ${nameOf(S.to)}?`, amounts('bribe'), (a) => { if (me && a <= me.coins) go({ amount: a }); }, true);
    else pickRow('With a note:', deals.notes.map((n, i) => [n, i]), (i) => fire({ kind: 'bribe', to: S.to, amount: S.amount, note: i }));
  } else if (S.kind === 'hit') {
    if (!S.to) pickRow('Who does the job?', deals.others.map((q) => [q.name, q.id, q.busy ? 'has a job already' : '', q.busy]), (id) => { const q = deals.others.find((x) => x.id === id); if (q && !q.busy) go({ to: id }); }, true);
    else if (!S.target) pickRow(`${nameOf(S.to)} duels who?`, people(S.to), (id) => go({ target: id }), true);
    else pickRow('Pay how much? Up front.', amounts('hit'), (a) => { if (me && a <= me.coins) fire({ kind: 'hit', to: S.to, target: S.target, amount: a }); }, true);
  } else if (S.kind === 'side') {
    if (!S.to) pickRow('Bet against who?', people(), (id) => go({ to: id }), true);
    else { pickRow('Stake:', amounts('side'), (a) => { if (me && a <= me.coins) fire({ kind: 'side', to: S.to, amount: a }); }, true); box.append(el('p', { text: `Whoever places higher in the next minigame takes both stakes.` })); }
  } else if (S.kind === 'accuse') {
    pickRow('Point the badge at who?', people(), (id) => fire({ kind: 'accuse', to: id }), true);
    box.append(el('p', { text: 'Security checks them before the next turn. Dirty: you get half. Clean: they get the badge. Nobody knows what your file says.' }));
  } else if (S.kind === 'snitch') {
    pickRow('Snitch on who?', people(), (id) => fire({ kind: 'snitch', to: id }), true);
    box.append(el('p', { text: `Dirty? Security checks them before the next turn. Clean? You pay them ${deals.fine}.` }));
  }
  back();
}

// ---------------------------------------------------------------- who made this
// The same credits the TV shows, on every phone: from the join screen, the lobby and the end of the show.
function showCredits() {
  const box = $('credits'); box.innerHTML = '';
  box.append(tapBtn('CLOSE', () => { box.style.display = 'none'; }, 'btn small'), el('h2', { text: 'WHO MADE THIS' })); // a CLOSE at the top too: the list is long
  for (const [h, body] of CREDIT_ROWS) box.append(el('h3', { text: h }), el('p', { text: body }));
  box.append(tapBtn('CLOSE', () => { box.style.display = 'none'; }));
  box.style.display = 'flex'; box.scrollTop = 0;
}
const whoBtn = () => tapBtn('who made this?', showCredits, 'who');

// ---------------------------------------------------------------- joining
function showJoin(err) {
  clearScreen(); $('hdr').style.display = 'none'; renderedKey = ''; document.body.dataset.screen = 'join';
  const codeIn = el('input', { type: 'text', class: 'code', maxlength: 4, placeholder: 'CODE', value: code || '', autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Room code' });
  const nameIn = el('input', { type: 'text', maxlength: 12, placeholder: 'YOUR NAME', value: store.get('name') || '', autocomplete: 'off', 'aria-label': 'Your name' });
  codeIn.addEventListener('input', () => { codeIn.value = cleanCode(codeIn.value); if (codeIn.value.length === 4 && !nameIn.value) nameIn.focus(); });
  const go = () => {
    const c = cleanCode(codeIn.value), n = nameIn.value.trim();
    if (c.length !== 4) return codeIn.focus();
    if (!n) return nameIn.focus();
    store.set('name', n);
    showConnecting(c);
    connect(c, n);
  };
  nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  main.append(el('h1', { text: 'BOARDOM' }));
  if (err) main.append(el('p', { class: 'err', text: err }));
  const watch = () => { const c = cleanCode(codeIn.value); if (c.length !== 4) return codeIn.focus(); showWatch(c); };
  main.append(el('p', { text: 'Room code from the TV:' }), codeIn, el('p', { text: 'Your name:' }), nameIn, tapBtn('JOIN', go), tapBtn('JUST WATCH', watch, 'btn small'), whoBtn());
}
// ---------------------------------------------------------------- just watching (playtest 3)
// No seat, no blob: a live picture of the TV, for a second screen or for somebody sitting this one out.
// ?watch=CODE opens it straight away (the TV's /tv/?watch=CODE comes here too).
let watching = null;
function showWatch(c) {
  if (link) link.close(); link = null; code = c;
  clearScreen(); $('hdr').style.display = 'none'; document.body.dataset.screen = 'watch';
  const vid = el('video', { class: 'watchvid', autoplay: '', playsinline: '', muted: '' }); vid.muted = true;
  const info = el('p', { class: 'small', text: `Asking room ${c} for the picture...` });
  const sound = tapBtn('TAP FOR SOUND', () => { vid.muted = !vid.muted; sound.textContent = vid.muted ? 'TAP FOR SOUND' : 'SOUND ON'; vid.play().catch(() => {}); }, 'btn small');
  const full = tapBtn('FULL SCREEN', () => { const f = vid.requestFullscreen || vid.webkitEnterFullscreen || vid.webkitRequestFullscreen; if (f) try { f.call(vid); } catch (e) {} }, 'btn small');
  main.append(el('h2', { text: `WATCHING ${c}` }), vid, info, el('div', { class: 'row' }, [sound, full]), tapBtn('Play instead', () => { stopWatch(); showJoin(); }, 'btn small'));
  let myId = null, got = false;
  const ask = () => { if (myId && watching && watching.link) watching.link.send({ type: 'peer', peer: myId }); };
  const lk = joinRoom(c, {
    onOpen: () => { lk.send({ type: 'hello', role: 'watch', peer: myId }); },
    onMsg: (m) => { if (!m) return; if (m.type === 'watching' && !got) info.textContent = myId ? 'Connected. The picture is on its way...' : 'Connected.'; if (m.type === 'nopic') info.textContent = 'The TV could not send a picture on this network. Try the same Wi-Fi as the TV.'; },
    onStatus: (st) => { if (st === 'noroom' && !got) info.textContent = `Can't find room ${c}. Check the code on the TV.`; },
  });
  const pr = watchPeer({
    onId: (id) => { myId = id; ask(); },
    onStream: (stream) => { got = true; vid.srcObject = stream; vid.play().catch(() => {}); info.textContent = 'Live from the TV.'; },
    onEnd: () => { got = false; info.textContent = 'The picture stopped. Asking again...'; setTimeout(ask, 1500); },
    onFail: () => { info.textContent = 'The live picture needs the online version of the game.'; },
  });
  watching = { link: lk, peer: pr };
  // ask again now and then until a picture arrives (the TV may not have been on the signaling server yet)
  localTimers.push(setInterval(() => { if (!got) ask(); }, 6000));
  cleanups.push(stopWatch);
}
function stopWatch() { if (!watching) return; const w = watching; watching = null; try { w.link.close(); } catch (e) {} try { w.peer.close(); } catch (e) {} }
function showConnecting(c) {
  clearScreen(); $('hdr').style.display = 'none'; document.body.dataset.screen = 'connecting';
  const info = el('p', { class: 'small', text: '' });
  // Shows what each route is doing, so a screenshot of a stuck phone tells us why.
  localTimers.push(setInterval(() => { info.textContent = link ? link.info() : ''; }, 400));
  main.append(el('h1', { text: 'BOARDOM' }), el('p', { text: `Looking for room ${c}...` }), info, tapBtn('Use a different code', () => { if (link) link.close(); link = null; showJoin(); }, 'btn small'));
}
function showInProgress() {
  clearScreen(); $('hdr').style.display = 'none';
  const nameIn = el('input', { type: 'text', maxlength: 12, placeholder: 'YOUR NAME', value: store.get('name') || '', 'aria-label': 'Your name' });
  main.append(
    el('h1', { text: 'BOARDOM' }),
    el('p', { text: `Room ${code} is in the middle of a game. Watch the TV and heckle.` }),
    el('p', { class: 'small', text: 'Were you in this game? Type the exact name you used to get your seat back.' }),
    nameIn,
    tapBtn('GET MY SEAT BACK', () => { const n = nameIn.value.trim(); if (!n) return nameIn.focus(); store.set('name', n); send({ type: 'join', name: n }); }),
    tapBtn('JUST WATCH', () => showWatch(code), 'btn small'),
    tapBtn('Use a different code', () => { if (link) link.close(); link = null; code = ''; showJoin(); }, 'btn small'),
  );
}

// ---------------------------------------------------------------- game screens
// A question that has just come up ignores taps for a third of a second: the thumb was already on its way to something else.
const GUARDED = ['choice', 'bet', 'turn', 'victim', 'vote', 'cut'];
let guardUntil = 0;
for (const ev of ['pointerdown', 'click']) document.addEventListener(ev, (e) => { if (performance.now() < guardUntil && e.target && e.target.closest && e.target.closest('#main button, #main .dicecv')) { e.stopPropagation(); e.preventDefault(); } }, true);
function render() {
  if (!view) return;
  const { duration, peek, ...rest } = view; // peek (the map while you wait) changes all the time. It is read when somebody opens it
  const key = JSON.stringify(rest);
  if (key === renderedKey) return;
  renderedKey = key;
  // the dice keep tumbling on screen until the TV sends back what they landed on
  if (view.screen === 'dice' && view.vals && diceUI && diceUI.alive) return diceUI.land(view.vals);
  if (view.screen === 'remote' && remoteUI && remoteUI.alive) return remoteUI.update(view); // keeps the search box and the list's scroll
  if (view.token && GUARDED.includes(view.screen)) guardUntil = performance.now() + 350;
  clearScreen();
  document.body.dataset.screen = view.screen || 'wait'; // the stylesheet gives each kind of screen its own material
  if (view.vibrate) { buzz([60, 40, 60]); snd('turn'); flash('#ffe08a'); }
  if (view.flash) { snd('turn'); flash(me ? me.color : '#fff'); buzz([80, 50, 80]); }
  if (duration && view.token && view.limit !== false) startTimerBar(duration, view.warn);
  (SCREENS[view.screen] || SCREENS.wait)(view);
}
function colorBig(b) { if (me) b.style.background = me.color; }

// Heckle buttons and the shout box. Shown on every waiting screen so no phone is ever dead.
// What a waiting phone says up top, big: YOUR TURN, NOT YOUR TURN, YOU ARE PLAYING (AI playtest 1).
function statusBar(v) {
  const s = v.status; if (!s) return;
  main.append(el('div', { class: 'status' + (s.mine ? ' mine' : '') }, [el('b', { text: s.big }), el('span', { text: s.line })]));
}
// The VIP can cut a title or a how-to card short for the whole room.
function skipBtn(v) { if (v.skip) main.append(tapBtn(v.skip, (b) => { b.disabled = true; send({ type: 'startnow' }); snd('ok'); }, 'btn small')); }
// Planning ahead: the same map and pocket as on your turn, on a sheet over the waiting screen.
function peekPage(kind) {
  const p = view && view.peek; if (!p) return; let box = $('peek'); if (!box) { box = el('div', { id: 'peek' }); document.body.append(box); }
  box.innerHTML = ''; box.style.display = 'flex'; const close = () => { box.style.display = 'none'; box.innerHTML = ''; }; peekClose = close;
  if (kind === 'map') mapPage(p, box); else { box.append(el('h2', { text: 'YOUR ITEMS' })); if (!p.items.length) box.append(el('p', { text: 'Nothing yet. Carl sells them, and the Intern gives them away.' })); for (const i of p.items) box.append(el('div', { class: 'itemrow' }, [el('b', { text: i.name }), el('span', { text: i.short })])); }
  box.append(tapBtn('BACK', close, 'btn small'));
}
let peekClose = null;
// Doubles, in the lobby: tap the person you want. When both of you have, you are a pair.
function partnerDoor(v) {
  const q = v.partner; if (!q) return null;
  const b = tapBtn(q.mate ? `WITH ${q.mate}` : q.asked.length ? `${q.asked[0]} WANTS YOU` : q.wish ? `ASKED ${q.wish}` : 'PICK A PARTNER', () => partnerSheet(), 'btn' + (q.asked.length ? ' pulse' : ''));
  b.append(el('small', { text: q.mate ? 'tap to change' : q.asked.length ? 'tap to say yes' : q.wish ? 'waiting for a yes' : 'or get a random one' })); if (q.mate) b.classList.add('sel'); return b;
}
function partnerSheet() {
  const q = view && view.partner; if (!q) return; let box = $('peek'); if (!box) { box = el('div', { id: 'peek' }); document.body.append(box); }
  box.innerHTML = ''; box.style.display = 'flex'; box.dataset.kind = 'partner'; const close = () => { box.style.display = 'none'; box.innerHTML = ''; box.dataset.kind = ''; }; peekClose = close;
  const g = el('div', { class: 'grid' + (q.list.length > 6 ? ' tight' : '') });
  for (const o of q.list) { const b = tapBtn(o.label, () => send({ type: 'mate', pid: o.id })); if (o.char) b.prepend(faceOf(o.char, o.hat)); b.append(el('small', { text: o.mine ? 'YOUR PARTNER' : o.taken ? 'taken' : o.asks ? 'wants you' : o.picked ? 'asked' : o.bot ? 'bot. always says yes' : 'free' })); b.classList.toggle('sel', o.mine || o.picked); if (o.asks) b.classList.add('pulse'); b.disabled = o.taken; g.append(b); }
  box.append(el('h2', { text: q.mate ? `YOU AND ${q.mate}` : 'WHO DO YOU WANT?' }), el('p', { class: 'small', text: q.list.length ? 'Tap a name. If they tap you back, you share coins, soup and every turn.' : 'Nobody else is here yet.' }), g, tapBtn('DONE', close, 'btn small'));
}
// The floor from above, and what each roll would land on. On the turn menu and on the waiting screen.
function mapPage(v, box) {
  const W = Math.min(520, innerWidth - 32), H = Math.round(W * 0.66), dpr = Math.min(2, devicePixelRatio || 1);
  const cv = el('canvas', { width: W * dpr, height: H * dpr, class: 'mapcv', style: `width:${W}px;height:${H}px`, 'aria-label': 'Map of the casino floor' });
  const rows = el('div', { class: 'ahead' }); v.ahead.forEach((a, i) => rows.append(el('div', {}, [el('b', { text: String(i + 1) }), el('span', { text: a.map((s) => s.replace('SOUP. ', 'a soup, ').replace('TAX GHOST. ', 'the Tax Ghost, ')).join(' or ') })])));
  box.append(el('h2', { text: v.soup ? `SOUP IN ${v.soup.d} STEP${v.soup.d === 1 ? '' : 'S'}` : 'THE FLOOR' }), cv, el('p', { class: 'small', text: v.slow ? 'What each number lands you on:' : 'If you roll...' }), rows);
  drawMap(cv.getContext('2d'), W, H, dpr, v.map);
}
// NOW IT COUNTS and the 3, 2, 1: big words over the controls, which stay where the thumbs are.
let holdTimer = 0;
function showHold(text, ms, mine) {
  let box = $('hold'); if (!box) { box = el('div', { id: 'hold' }); document.body.append(box); }
  clearTimeout(holdTimer);
  if (!text) { box.style.display = 'none'; document.body.classList.remove('held'); return; }
  box.textContent = ''; if (mine) { const b = myBlob(); if (b) { b.className = 'holdblob'; box.append(el('small', { text: 'THIS IS YOU' }), b); } } box.append(el('div', { text })); box.style.display = 'flex'; document.body.classList.add('held'); buzz(20);
  holdTimer = setTimeout(() => { box.style.display = 'none'; document.body.classList.remove('held'); }, ms || 2500);
}
// A player's own blob, small, for name buttons. Two players called LARRY stop looking alike (AI playtest 1).
function faceOf(cid, hat) {
  const cv = el('canvas', { width: 64, height: 64, class: 'face', 'aria-hidden': 'true' });
  if (!cid) return cv;
  setFrame(0, { characters: CHARACTERS, players: [] });
  const old = useCtx(cv.getContext('2d')); try { drawBlob(32, 62, 46, cid, hat ? { hat } : {}); } catch (e) {} useCtx(old);
  return cv;
}
function crowdTools(v) {
  if (!v.hk) return;
  const g = el('div', { class: 'heckles' });
  const hop = () => { const b = main.querySelector('.myblob'); if (b) { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); } };
  v.hk.forEach((h, i) => g.append(tapBtn(h, () => { send({ type: 'heckle', i }); snd('shout'); hop(); }, 'btn small')));
  const inp = el('input', { type: 'text', maxlength: 10, placeholder: 'SHOUT...', class: 'shout', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Shout up to 10 letters at the TV' });
  const go = () => { const s = inp.value.trim(); if (!s) return inp.focus(); send({ type: 'shout', text: s }); snd('shout'); flash(me ? me.color : '#fff'); inp.value = ''; };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  main.append(g, el('div', { class: 'shoutrow' }, [inp, tapBtn('!', go, 'btn small')]));
}

// Your own blob on your own phone, so the controller looks like part of this game and not a form.
let blobPic = null, blobOf = '', blobUrl = '', blobUrlOf = '', zimPic = '';
function myBlob() {
  if (!me || !me.char) return null;
  if (blobOf !== me.char + '/' + me.hat + '/' + !!me.shiny) {
    blobPic = document.createElement('canvas'); blobPic.width = 220; blobPic.height = 250; blobOf = me.char + '/' + me.hat + '/' + !!me.shiny;
    setFrame(0, { characters: CHARACTERS, players: [] });
    const old = useCtx(blobPic.getContext('2d')); try { drawBlob(110, 232, 150, me.char, { shiny: !!me.shiny }); } catch (e) { blobOf = ''; } useCtx(old);
  }
  const c = el('canvas', { width: 220, height: 250, class: 'myblob', 'aria-hidden': 'true' });
  c.getContext('2d').drawImage(blobPic, 0, 0);
  return c;
}
// The bet slip. done gets { on, stake } or 'none'. On the turn menu it also has a way back.
function betForm(v, done, cancel, onCancel) {
  let on = null, stake = v.stakes[0] || 0;
  const who = el('div', { class: 'grid' + (v.options.length > (innerHeight < 700 ? 4 : 6) ? ' tight' : '') }), row = el('div', { class: 'stakes' });
  const place = tapBtn('PICK SOMEONE', (btn) => { if (!on) return; btn.disabled = true; btn.classList.add('picked'); done({ on, stake }); });
  place.disabled = true;
  const sync = () => {
    who.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.id === on)); row.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', Number(b.dataset.s) === stake));
    place.disabled = !on; if (on) place.textContent = `BET ${stake} TO WIN ${stake * (on === v.self ? v.sx : v.x)}`;
  };
  for (const o of v.options) { const b = tapBtn(o.label, () => { on = o.id; sync(); }); b.dataset.id = o.id; if (o.char) b.prepend(faceOf(o.char, o.hat)); if (o.id === v.self) b.append(el('small', { text: `illegal. pays x${v.sx}. Security can take it` })); who.append(b); }
  for (const s of v.stakes) { const b = tapBtn(String(s), () => { stake = s; sync(); }, 'btn small'); b.dataset.s = s; row.append(b); }
  main.append(el('h2', { text: v.prompt }), el('p', { class: 'small', text: `Right: your stake back, plus ${v.x}x. Wrong: you lose it.` }), who, row, place, cancel ? el('div', { class: 'row' }, [tapBtn('No bet', () => done('none'), 'btn small'), tapBtn(cancel, onCancel, 'btn small')]) : tapBtn('No bet', () => done('none'), 'btn small'));
  sync();
}
// The casino floor on a phone: a dot for every space, cans where the soup is, everybody's blob color, and you.
function drawMap(g, W, H, dpr, m) {
  const X = (n) => 16 + (n.x - 30) / 940 * (W - 32), Y = (n) => 16 + (n.y - n.z * 0.9 + 10) / 600 * (H - 32), ink = '#2a160c', me0 = me ? me.color : '#f0c22a';
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#4a1838'; g.fillRect(0, 0, W, H); g.lineJoin = 'round'; g.lineCap = 'round';
  for (const [w, c] of [[9, ink], [6, '#d9c49a']]) for (const n of Object.values(NODES)) for (const e of n.next) { if (e.jump) continue; const q = NODES[e.to]; g.strokeStyle = m.gate && e.branch === m.gate ? '#7a3a3a' : c; g.lineWidth = w; g.beginPath(); g.moveTo(X(n), Y(n)); g.lineTo(X(q), Y(q)); g.stroke(); }
  for (const n of Object.values(NODES)) { if (n.type === '-') continue; g.beginPath(); g.arc(X(n), Y(n), 5.5, 0, 7); g.fillStyle = TYPES[typeAt(n.id, m.twist)].color; g.fill(); g.strokeStyle = ink; g.lineWidth = 2; g.stroke(); }
  for (const [pos, col] of m.others) { const n = NODES[pos]; if (!n) continue; g.beginPath(); g.arc(X(n), Y(n) - 5, 6, 0, 7); g.fillStyle = col; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
  for (const id of m.soups) { const n = NODES[id]; if (!n) continue; const x = X(n), y = Y(n) - 11; g.fillStyle = '#f0c22a'; g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.rect(x - 7, y - 10, 14, 18); g.fill(); g.stroke(); g.fillStyle = '#d9463b'; g.fillRect(x - 6, y - 4, 12, 6); }
  const n = NODES[m.at]; if (n) { const x = X(n), y = Y(n); g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x - 9, y - 21); g.lineTo(x + 9, y - 21); g.closePath(); g.fillStyle = me0; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fff4d6'; g.font = '14px VCR, monospace'; g.textAlign = 'center'; g.strokeStyle = ink; g.lineWidth = 4; const ty = y < 46 ? y + 20 : y - 27; g.strokeText('YOU', x, ty); g.fillText('YOU', x, ty); }
}
const SCREENS = {
  wait(v) {
    statusBar(v);
    if (v.final) main.append(el('h2', { text: `You placed #${v.final}` }));
    if (v.photo) main.append(photoBox(v.photo)); else { const mb = myBlob(); if (mb) main.append(mb); }
    main.append(el('p', { text: v.msg || 'Look at the TV.' }));
    skipBtn(v); { const d = partnerDoor(v); if (d) main.append(d); if ($('peek') && $('peek').dataset.kind === 'partner') { if (v.partner) partnerSheet(); else if (peekClose) peekClose(); } }
    if (v.peek) main.append(el('div', { class: 'row peek' }, [tapBtn('MY MAP', () => peekPage('map'), 'btn small'), tapBtn(`MY ITEMS (${view.peek.items.length})`, () => peekPage('items'), 'btn small')]));
    if (v.canRepick) main.append(el('div', { class: 'row3' }, [tapBtn('Blob', () => send({ type: 'pickchar', char: null }), 'btn small'), tapBtn('Outfit', () => send({ type: 'pickhat', hat: null }), 'btn small'), tapBtn('Sound: ' + phoneVolLabel(), (b) => { phoneVol = phoneVol >= 1 ? 0.4 : phoneVol > 0 ? 0 : 1; store.set('pvol', String(phoneVol)); b.textContent = 'Sound: ' + phoneVolLabel(); snd('ok'); }, 'btn small')]));
    crowdTools(v);
    if (!v.final) main.append(awardBox());
    if (v.canRepick || v.final) main.append(whoBtn());
  },
  // one big word, plus the heckle buttons so there is always something to press
  big(v) {
    statusBar(v);
    main.append(el('h1', { class: v.text.length > 9 ? 'mid' : '', text: v.text }));
    if (v.sub) main.append(el('p', { text: v.sub }));
    skipBtn(v);
    if (v.rate) { // one tap, once a game. The admin page counts them
      const row = el('div', { class: 'row rate' }), done = (up) => (b) => { row.querySelectorAll('button').forEach((x) => { x.disabled = true; }); b.classList.add('picked'); send({ type: 'rate', up }); snd('ok'); };
      row.append(tapBtn('MORE LIKE THIS', done(true), 'btn small'), tapBtn('LESS LIKE THIS', done(false), 'btn small')); main.append(row);
    }
    crowdTools(v);
  },
  ready(v) {
    main.append(el('h2', { text: v.name }), el('p', { class: 'how', text: v.how }));
    if (v.team) main.append(el('p', { class: 'team ' + (v.team[0] === 'R' ? 'red' : 'blue'), text: v.team }));
    const b = tapBtn(warm === 2 ? 'READY!' : 'READY?', (btn) => { btn.disabled = true; btn.textContent = 'READY!'; warm = 2; send({ type: 'ready' }); snd('ok'); flash(me ? me.color : '#fff'); }, 'btn big half'); colorBig(b);
    if (warm === 2) b.disabled = true;
    main.append(b);
  },
  // The wardrobe: any accessory on any blob. Shown once in the lobby, after picking a blob.
  outfit(v) {
    const grid = el('div', { class: 'hats' });
    setFrame(0, { characters: CHARACTERS, players: [] });
    for (const hat of v.hats) {
      const cv = el('canvas', { width: 150, height: 176, 'aria-hidden': 'true' });
      const old = useCtx(cv.getContext('2d')); try { drawBlob(75, 164, 104, v.char, { hat }); } catch (e) {} useCtx(old);
      const b = tapBtn('', () => send({ type: 'pickhat', hat }), 'btn' + (hat === v.own ? ' picked' : '') + (hat === v.rare ? ' rare' : ''));
      b.setAttribute('aria-label', hat === 'none' ? 'No accessory' : hat === v.rare ? 'A rare hat, tonight only' : hat);
      if (hat === v.rare) b.append(el('small', { text: 'RARE' }));
      b.append(cv); grid.append(b);
    }
    main.append(el('h2', { text: 'Dress your blob' }), el('p', { class: 'small', text: 'Tap one to finish.' }), grid, tapBtn('Change blob', () => send({ type: 'pickchar', char: null }), 'btn small'));
  },
  // A bet slip: pick who wins, pick a stake, place it. The stake leaves your pocket right away.
  bet(v) { betForm(v, answer); },
  // Your turn: the die, and four doors. Nothing happens until the die is tapped, or the clock runs out. Using an item or
  // placing a bet brings you back here with the same clock. The map page also pulls the TV's camera back.
  turn(v) {
    const page = (fn) => { main.innerHTML = ''; fn(); };
    const back = () => tapBtn('BACK', () => { looking(false); page(home); }, 'btn small');
    let look = false; const looking = (on) => { if (look !== on) { look = on; send({ type: 'look', on }); } };
    cleanups.push(() => looking(false));
    const door = (label, sub, fn, off) => { const b = tapBtn(label, fn); b.append(el('small', { text: sub })); if (off) b.disabled = true; return b; };
    const items = () => {
      main.append(el('h2', { text: 'YOUR ITEMS' }), el('p', { class: 'small', text: v.used ? `You used your ${v.used}. One a turn.` : 'One a turn, before you roll.' }));
      const box = el('div', { class: 'list' });
      for (const it of v.items) box.append(door(it.name.toUpperCase(), it.use ? it.short : `${it.short} Works by itself.`, (b) => { if (it.target) return page(() => victim(it)); b.classList.add('picked'); answer({ item: it.id }); }, !it.use || !!v.used || (it.target && !v.others.length)));
      main.append(box, back());
    };
    const victim = (it) => {
      const g = el('div', { class: 'grid' + (v.others.length > 6 ? ' tight' : '') });
      for (const o of v.others) { const b = tapBtn(o.name, () => { b.classList.add('picked'); answer({ item: it.id, target: o.id }); }); if (o.char) b.prepend(faceOf(o.char, o.hat)); b.append(el('small', { text: `${o.coins} coins, ${o.soups} soup` })); g.append(b); }
      main.append(el('h2', { text: `${it.name.toUpperCase()}: on who?` }), g, back());
    };
    const map = () => { looking(true); mapPage(v, main); main.append(back()); };
    const bet = () => betForm(v.bet, (b) => answer(b === 'none' ? { bet: 'none' } : { bet: b }), 'Back', () => page(home));
    const home = () => {
      const s = v.soup, row = el('div', { class: 'grid doors' }), n = v.items.length;
      row.append(
        door(n ? `ITEMS (${n})` : 'ITEMS', v.used ? `used: ${v.used}` : n ? v.items.map((i) => i.name).join(', ') : 'none yet', () => page(items), !n),
        door('MAP', 'what each roll hits', () => page(map)),
        door('DEALS', 'the Back Room', () => { dealsOn = true; dealStep = {}; drawDeals(); }, !(deals && deals.open)),
        door('BET', !v.bet ? 'needs 3 players' : v.bet.done ? v.bet.done : 'next minigame', () => page(bet), !v.bet || !!v.bet.done));
      const line = el('p', { class: 'small', text: s ? `Soup in ${s.d} step${s.d === 1 ? '' : 's'}. ${s.cost} coins${s.short ? `, and you are ${s.short} short` : ''}.` : 'No soup on the floor.' });
      if (v.slow) {
        const g = el('div', { class: 'row3' }); for (const k of [1, 2, 3]) { const b = tapBtn(String(k), () => { g.querySelectorAll('button').forEach((x) => { x.disabled = true; }); b.classList.add('picked'); answer({ num: k }); }, 'btn num'); g.append(b); }
        main.append(el('h2', { text: 'PICK YOUR ROLL' }), line, g, row);
      } else { main.append(line); SCREENS.dice(v, { h: Math.max(150, main.clientHeight - (innerHeight < 620 ? 288 : 312)), roll: () => { row.classList.add('gone'); answer('roll'); }, label: 'YOUR TURN. TAP TO ROLL' }); main.append(row); }
    };
    home();
  },
  // Doubles: one pot of steps, two blobs. Tap a blob to give it one more, or drag along the bar. Both phones show the same cut.
  cut(v) {
    const [a, b] = v.two; let n = v.cut, yes = [], drag = false;
    const tile = (q, i) => { const t = tapBtn('', () => put(n + (i ? -1 : 1)), 'btn cutt'); t.append(faceOf(q.char, q.hat), el('b'), el('span', { text: q.me ? 'YOU' : q.name }), el('small')); return t; };
    const ta = tile(a, 0), tb = tile(b, 1), bar = el('div', { class: 'cutbar', role: 'slider', 'aria-label': 'Split the steps' });
    for (let i = 0; i < v.total; i++) bar.append(el('i'));
    const ca = (CHARACTERS.find((c) => c.id === a.char) || {}).color || '#5bb04a', cb = (CHARACTERS.find((c) => c.id === b.char) || {}).color || '#4a6fd1';
    const mate = el('p', { class: 'small', text: '' }), go = tapBtn('GO WITH THIS', () => { go.disabled = true; go.classList.add('picked'); send({ type: 'cut', yes: 1 }); });
    const show = () => {
      [[ta, n, 0], [tb, v.total - n, 1]].forEach(([t, k, i]) => { t.querySelector('b').textContent = k; const s = t.querySelector('small'); s.textContent = v.labels[i][k]; t.classList.toggle('soup', v.soup[i] <= k); });
      [...bar.children].forEach((d, i) => { d.style.background = i < n ? ca : cb; });
      const mine = v.two.find((q) => q.me), other = v.two.find((q) => !q.me), said = yes.includes(mine.id), them = yes.includes(other.id);
      go.disabled = said; go.classList.toggle('picked', said); go.textContent = said ? 'WAITING FOR ' + other.name : 'GO WITH THIS';
      mate.textContent = v.alone ? `${other.name} goes along with anything.` : them ? `${other.name} says yes to this.` : 'You both have to say yes.';
    };
    const put = (k) => { k = Math.max(0, Math.min(v.total, k)); if (k === n) return; n = k; yes = []; buzz(8); show(); send({ type: 'cut', n }); };
    const at = (e) => { const r = bar.getBoundingClientRect(); put(Math.round((e.clientX - r.left) / r.width * v.total)); };
    bar.addEventListener('pointerdown', (e) => { e.preventDefault(); drag = true; try { bar.setPointerCapture(e.pointerId); } catch (err) {} at(e); });
    bar.addEventListener('pointermove', (e) => { if (drag) at(e); }); for (const ev of ['pointerup', 'pointercancel']) bar.addEventListener(ev, () => { drag = false; });
    mgHandler = (d) => { if (d.cut == null) return; if (!drag) n = d.cut; yes = d.yes || []; show(); };
    main.append(el('h2', { text: `${v.total} STEPS TO SHARE` }), el('div', { class: 'cuts' }, [ta, tb]), bar, mate, go); show();
  },
  // Who loses a soup. Tapping a face moves the hand on the TV. The button at the bottom does it.
  victim(v) {
    let on = null; const g = el('div', { class: 'grid' + (v.options.length > 6 ? ' tight' : '') });
    const go = tapBtn('PICK SOMEBODY', () => { if (!on) return; go.disabled = true; go.classList.add('picked'); answer(on); }); go.disabled = true;
    const sel = (id) => { on = id; g.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.id === id)); go.disabled = false; go.textContent = `TAKE IT FROM ${v.options.find((o) => o.id === id).label}`; send({ type: 'aim', pid: id }); };
    for (const o of v.options) { const b = tapBtn(o.label, () => sel(o.id)); b.dataset.id = o.id; if (o.char) b.prepend(faceOf(o.char, o.hat)); if (o.sub) b.append(el('small', { text: o.sub })); g.append(b); }
    main.append(el('h2', { text: v.prompt }), g, go);
  },
  dice(v, o = {}) {
    // The dice get the whole screen (or o.h of it, on the turn menu). They bounce off the walls for a moment, slow down, then land.
    const n = v.n || 1, r = main.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(Math.max(240, Math.min(520, r.width - 32))), Hh = Math.round(o.h || Math.max(240, r.height - 120));
    const size = Math.min(128, W * 0.34, Hh * 0.34), pad = size * 0.74, ROLL = 1.9;
    const cvs = el('canvas', { width: W * dpr, height: Hh * dpr, class: 'dicecv', style: `width:${W}px;height:${Hh}px`, 'aria-label': 'Tap to roll the dice' });
    const g = cvs.getContext('2d'), label = el('h1', { text: o.label || 'TAP TO ROLL' }); if (o.label) label.classList.add('tight');
    label.classList.add('mid');
    const home = (i) => [W / 2 + (i - (n - 1) / 2) * size * 1.35, Hh / 2];
    const dice = Array.from({ length: n }, (_, i) => ({ x: home(i)[0], y: home(i)[1], vx: 0, vy: 0, rot: 0, vr: 0, f: 1 + i, sw: 0 }));
    const ui = diceUI = { alive: true, state: 'idle', t0: performance.now(), vals: null, landAt: 0, raf: 0, last: performance.now(),
      throwAll() { ui.state = 'tumble'; ui.t0 = performance.now(); snd('rattle'); label.textContent = '...';
        for (const d of dice) { const a = Math.random() * 6.283, sp = 900 + Math.random() * 500; d.vx = Math.cos(a) * sp; d.vy = Math.sin(a) * sp; d.vr = (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 8); } },
      land(vals) { ui.vals = vals; if (ui.state === 'idle') ui.throwAll(); } };
    const roll = () => { if (ui.state !== 'idle') return; ui.throwAll(); buzz(30); if (o.roll) o.roll(); else answer(true); };
    cvs.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); roll(); });
    const face = (x, y, s, f, rot) => {
      // the shadow is on the table, not on the die: same offset, straight down and right, however the die spins
      g.save(); g.translate(x + s * 0.07, y + s * 0.12); g.rotate(rot); g.fillStyle = 'rgba(20,8,30,.35)'; g.beginPath(); g.roundRect ? g.roundRect(-s / 2, -s / 2, s, s, s * 0.15) : g.rect(-s / 2, -s / 2, s, s); g.fill(); g.restore();
      g.save(); g.translate(x, y); g.rotate(rot);
      g.fillStyle = v.gold ? '#f0c22a' : '#fffaf0'; g.strokeStyle = '#2a160c'; g.lineWidth = Math.max(5, s * 0.055); g.beginPath(); g.roundRect ? g.roundRect(-s / 2, -s / 2, s, s, s * 0.15) : g.rect(-s / 2, -s / 2, s, s); g.fill(); g.stroke();
      const d = s * 0.27, rr = s * 0.095, P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[f];
      g.fillStyle = f === 1 ? '#d9463b' : '#2a160c';
      for (const [px, py] of P) { g.beginPath(); g.arc(px * d, py * d, f === 1 ? rr * 1.5 : rr, 0, 7); g.fill(); }
      g.restore();
    };
    const loop = (now) => {
      if (!ui.alive) return;
      const dt = Math.min(0.05, (now - ui.last) / 1000); ui.last = now;
      const tt = (now - ui.t0) / 1000;
      if (ui.state === 'tumble' && ui.vals && tt > ROLL) {
        ui.state = 'landed'; ui.landAt = now; snd('land'); buzz([40, 30, 90]); flash('#fff');
        dice.forEach((d, i) => { d.f = ui.vals[i] || 1; d.rot0 = d.rot; d.rot1 = Math.round(d.rot / (Math.PI / 2)) * (Math.PI / 2); });
        label.textContent = String(ui.vals.reduce((a, b) => a + b, 0)); label.classList.remove('mid'); label.classList.add('pop');
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh);
      dice.forEach((d, i) => {
        let s = size;
        if (ui.state === 'idle') { d.y = home(i)[1] + Math.sin(now / 260 + i) * 9; d.rot = Math.sin(now / 420 + i * 2) * 0.12; d.f = 1 + ((Math.floor(now / 500) + i * 2) % 6); }
        else if (ui.state === 'tumble') {
          // slows down like a real die: fast and wild at first, a lazy last bounce or two
          const drag = Math.exp(-dt * (tt < ROLL * 0.55 ? 0.5 : 2.3)); d.vx *= drag; d.vy *= drag; d.vr *= drag;
          d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt;
          let hit = false;
          if (d.x < pad) { d.x = pad; d.vx = Math.abs(d.vx); hit = true; } if (d.x > W - pad) { d.x = W - pad; d.vx = -Math.abs(d.vx); hit = true; }
          if (d.y < pad) { d.y = pad; d.vy = Math.abs(d.vy); hit = true; } if (d.y > Hh - pad) { d.y = Hh - pad; d.vy = -Math.abs(d.vy); hit = true; }
          if (hit) { const a = Math.atan2(d.vy, d.vx) + (Math.random() - 0.5) * 0.9, sp = Math.hypot(d.vx, d.vy); d.vx = Math.cos(a) * sp; d.vy = Math.sin(a) * sp; d.vr = -d.vr * (0.7 + Math.random() * 0.6); snd('rattle'); buzz(12); d.f = 1 + Math.floor(Math.random() * 6); }
          d.sw += dt * (4 + Math.hypot(d.vx, d.vy) / 55); if (d.sw > 1) { d.sw = 0; d.f = 1 + Math.floor(Math.random() * 6); }
          for (const o of dice) if (o !== d) { const dx = d.x - o.x, dy = d.y - o.y, q = Math.hypot(dx, dy); if (q < size * 1.1 && q > 0) { d.vx += dx / q * 60; d.vy += dy / q * 60; } }
        } else {
          const a = (now - ui.landAt) / 1000, k = Math.min(1, a / 0.18);
          d.rot = d.rot0 + (d.rot1 - d.rot0) * k; s = size * (1 + 0.3 * Math.exp(-a * 9) * Math.cos(a * 24));
        }
        face(d.x, d.y, s, d.f, d.rot);
      });
      ui.raf = requestAnimationFrame(loop);
    };
    ui.raf = requestAnimationFrame(loop);
    cleanups.push(() => { ui.alive = false; cancelAnimationFrame(ui.raf); if (diceUI === ui) diceUI = null; });
    main.append(cvs, label);
    if (v.vals) ui.land(v.vals); // the TV rolled for us (we were too slow)
  },
  timing(v) {
    // A bar fills and empties (lucky box), or a needle sweeps (lie detector). One tap stops it.
    const W = Math.round(Math.max(240, Math.min(520, main.clientWidth - 32))), Hh = 120, dpr = Math.min(2, window.devicePixelRatio || 1);
    const cvs = el('canvas', { width: W * dpr, height: Hh * dpr, class: 'dicecv', style: `width:${W}px;height:${Hh}px` }), g = cvs.getContext('2d');
    const t0 = performance.now(), zone = v.zone || [0.94, 1]; let stopped = null, raf = 0;
    send({ type: 'sync' }); // the TV starts its copy of this bar now, so both screens move together
    const pos = () => { const u = ((performance.now() - t0) / (v.period || 900)) % 2; return 1 - Math.abs(u - 1); };
    probe(() => ({ kind: 'timing', pos: pos(), zone, stopped, period: v.period || 900 }));
    const btn = tapBtn(v.mode === 'needle' ? 'STOP!' : 'HIT!', (b) => { if (stopped != null) return; stopped = pos(); b.disabled = true; const good = stopped >= zone[0] && stopped <= zone[1]; snd(good ? 'ok' : 'land'); buzz(good ? [40, 30, 90] : 40); if (good) flash('#ffe08a'); answer(Math.round(stopped * 1000) / 1000); }, 'btn big half');
    colorBig(btn);
    const loop = () => {
      const k = stopped != null ? stopped : pos(), x0 = 12, bw = W - 24, y0 = 44, bh = 40;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh);
      g.fillStyle = '#2a160c'; g.fillRect(x0 - 5, y0 - 5, bw + 10, bh + 10);
      g.fillStyle = '#fff4d6'; g.fillRect(x0, y0, bw, bh);
      g.fillStyle = v.mode === 'needle' ? '#5bb04a' : '#ffe08a'; g.fillRect(x0 + bw * zone[0], y0, bw * (zone[1] - zone[0]), bh);
      if (v.mode === 'needle') { g.save(); g.beginPath(); g.rect(x0 + bw * zone[0], y0, bw * (zone[1] - zone[0]), bh); g.clip(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; for (let q = -bh; q < bw; q += 13) { g.beginPath(); g.moveTo(x0 + bw * zone[0] + q, y0 + bh); g.lineTo(x0 + bw * zone[0] + q + bh, y0); g.stroke(); } g.restore(); g.fillStyle = '#c9f0b0'; g.font = '14px VCR, monospace'; g.textAlign = 'center'; g.fillText('SAFE', x0 + bw * (zone[0] + zone[1]) / 2, y0 + bh + 26); }
      if (v.mode === 'needle') { const x = x0 + bw * k; g.fillStyle = '#d9463b'; g.beginPath(); g.moveTo(x, y0 + bh + 8); g.lineTo(x - 13, y0 - 22); g.lineTo(x + 13, y0 - 22); g.closePath(); g.fill(); g.strokeStyle = '#2a160c'; g.lineWidth = 4; g.stroke(); }
      else { g.fillStyle = k >= zone[0] ? '#e8553a' : '#5bb04a'; g.fillRect(x0, y0, bw * k, bh); g.fillStyle = '#fff4d6'; g.font = '15px VCR, monospace'; g.textAlign = 'right'; g.fillText('FULL', x0 + bw, y0 - 12); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    cleanups.push(() => cancelAnimationFrame(raf));
    main.append(el('h1', { class: 'mid', text: v.title || 'TIMING' }), el('p', { text: v.sub || '' }), cvs, btn);
  },
  pickchar(v) {
    const grid = el('div', { class: 'chars' });
    setFrame(0, { characters: CHARACTERS, players: [] });
    for (const c of v.chars) {
      const b = tapBtn('', () => { if (!c.taken) send({ type: 'pickchar', char: c.id }); }, 'btn char' + (c.taken ? ' taken' : ''));
      const pic = el('canvas', { width: 120, height: 130, class: 'pickpic', 'aria-hidden': 'true' });
      { const old = useCtx(pic.getContext('2d')); try { drawBlob(60, 122, 78, c.id, {}); } catch (e) { /* a plain button is fine */ } useCtx(old); }
      b.append(pic, el('span', { text: c.taken ? 'TAKEN' : c.name }));
      if (c.taken) b.disabled = true;
      grid.append(b);
    }
    main.append(el('h2', { text: 'Pick your blob' }), grid);
  },
  vip(v) {
    if (v.menu) { // the TV is on its main menu: the VIP can pick a place from here
      main.append(el('h2', { text: 'The TV is on the main menu' }), el('p', { text: 'Where to?' }));
      const a = tapBtn('START A SHOW', () => send({ type: 'place', mode: 'show' }), 'btn big'); colorBig(a);
      main.append(a, tapBtn('MINIGAME FREE PLAY', () => send({ type: 'place', mode: 'free' })), tapBtn('VIP MENU', () => openVip([]), 'btn small'));
      return;
    }
    main.append(el('h2', { text: 'You are the VIP' }), el('p', { text: `${v.count} player${v.count === 1 ? '' : 's'} in${v.bots ? ` (${v.bots} bot${v.bots === 1 ? '' : 's'})` : ''}. ${v.allPicked ? 'Start when everyone is here.' : `Still picking a blob: ${(v.picking || []).join(', ')}. Start anyway and the show picks for them.`}` }));
    if (v.mode === 'free') { const b = tapBtn('PICK A MINIGAME', () => send({ type: 'freeplay' }), 'btn big'); colorBig(b); main.append(b); }
    else {
      const r = el('div', { class: 'row3' });
      for (const [turns, label] of [[5, 'QUICK'], [10, 'NORMAL'], [15, 'LONG']]) { const b = tapBtn(label, () => send({ type: 'start', turns })); b.append(el('small', { text: turns + ' turns' })); r.append(b); }
      const mode = el('div', { class: 'row modes' }); for (const [on, label, sub] of [[false, 'SINGLES', 'on your own'], [true, 'DOUBLES', 'in pairs']]) { const b = tapBtn(label, () => send({ type: 'opt', k: 'pairs', v: on }), 'btn small'); b.append(el('small', { text: sub })); b.classList.toggle('sel', !!v.pairs === on); mode.append(b); }
      main.append(mode); { const d = partnerDoor(v); if (d) { d.classList.add('small'); mode.className = 'row3 modes'; mode.append(d); } if ($('peek') && $('peek').dataset.kind === 'partner') { if (v.partner) partnerSheet(); else if (peekClose) peekClose(); } }
      main.append(el('p', { class: 'small startlab', text: 'Start the show:' }), r);
      const secs = v.secs || [45], at = Math.max(0, secs.indexOf(v.turn)), step = (d) => send({ type: 'opt', k: 'turn', v: secs[(at + d + secs.length) % secs.length] });
      main.append(el('div', { class: 'volrow turnrow' }, [el('span', { text: 'TIME PER TURN' }), tapBtn('-', () => step(-1), 'btn small'), el('b', { text: v.turn ? `${v.turn} s` : 'NO LIMIT' }), tapBtn('+', () => step(1), 'btn small')]));
    }
    main.append(el('p', { class: 'small', text: v.bots ? 'Bots. Tap one to take it out:' : 'Short on people? Add a bot:' }), botChips());
    main.append(el('div', { class: 'row3' }, [tapBtn('BLOB', () => send({ type: 'pickchar', char: null }), 'btn small'), tapBtn('MAIN MENU', () => send({ type: 'menu' }), 'btn small'), tapBtn('VIP MENU', () => openVip(), 'btn small')]));
    if (me && me.pin) main.append(el('p', { class: 'small', text: `Admin page PIN: ${me.pin} (only you see this)` }));
  },
  // Things that should not be here (odd.js). No words on any of these.
  // The empty couch from the opening, with the TV on. Only this phone sees it, for a few seconds.
  couch() {
    const w = Math.min(innerWidth, 520), h = Math.round(w * 9 / 16), dpr = Math.min(2, devicePixelRatio || 1);
    const cvs = el('canvas', { width: Math.round(w * dpr), height: Math.round(h * dpr), style: `width:${w}px;height:${h}px;display:block;margin:30vh auto 0` });
    main.append(cvs);
    const g = cvs.getContext('2d'); let raf = 0; const t0 = performance.now();
    const draw = (now) => {
      setFrame((now - t0) / 1000, { characters: CHARACTERS, players: [] });
      g.setTransform(cvs.width / 1280, 0, 0, cvs.height / 720, 0, 0);
      const old = useCtx(g);
      try { livingRoom(0); couch(495, SEAT_Y + 40); lighting('#7a8aa0', 0.55); tvSet(TVX, TVY, TVW, TVH, 1, staticNoise); } catch (e) { /* a black screen is fine too */ }
      useCtx(old); raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw); cleanups.push(() => cancelAnimationFrame(raf));
  },
  // Space Zero: down under the board. A faint ring of spaces in the dark and one button.
  stay() {
    const w = Math.min(innerWidth - 24, 360), cvs = el('canvas', { width: w, height: w, style: `width:${w}px;height:${w}px;display:block;margin:12vh auto 24px;opacity:.5` });
    const g = cvs.getContext('2d'); g.strokeStyle = '#3a3640'; g.lineWidth = 3;
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * w * 0.38, w / 2 + Math.sin(a) * w * 0.38, 13, 7, 0, 0, 7); g.stroke(); }
    const b = tapBtn('STAY', () => send({ type: 'stay' }), 'btn'); b.style.background = '#16141a'; b.style.color = '#6a6470'; b.style.borderColor = '#2a2630';
    main.append(cvs, b);
  },
  // Free play's game with no name. Nothing at all. The VIP finds a way out after a while.
  void(v) {
    if (!v.vip) return;
    const id = setTimeout(() => { const b = tapBtn('...', () => send({ type: 'void' }), 'btn small'); b.style.opacity = '.35'; b.style.marginTop = '60vh'; main.append(b); }, 20000);
    cleanups.push(() => clearTimeout(id));
  },
  // Free play: the VIP's phone is a remote for the minigame list on the TV. The list is here too, with a search box
  // (playtest 3). Picking a game only moves the highlight, so this screen updates in place and the search box keeps its text.
  remote(v) {
    const info = el('p', { class: 'small' }), name = el('h1', { class: 'mid' }), q = el('input', { type: 'text', class: 'search', placeholder: 'SEARCH...', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Search the minigames' });
    const list = el('div', { class: 'flist' }), bots = el('div', { class: 'minibots' });
    const play = tapBtn('PLAY IT', () => send({ type: 'free', act: 'play' }), 'btn play'); colorBig(play);
    let cur = v;
    const fill = () => {
      const want = q.value.trim().toUpperCase(); list.innerHTML = '';
      (cur.list || []).forEach(([nm, col, big], i) => {
        if (want && !nm.toUpperCase().includes(want)) return;
        const b = tapBtn('', () => send({ type: 'free', act: i === cur.at - 1 ? 'play' : 'sel', i }), 'btn' + (i === cur.at - 1 ? ' sel' : ''));
        b.append(el('span', { text: nm })); if (big) b.append(el('i', { text: 'BIG' })); b.style.borderLeft = '10px solid ' + col; list.append(b);
      });
      if (!list.children.length) list.append(el('p', { class: 'small', text: 'No minigame by that name.' }));
    };
    const update = (nv) => {
      const moved = !cur || cur.at !== nv.at; cur = nv;
      info.textContent = `MINIGAME ${nv.at} OF ${nv.of}. TAP AGAIN TO PLAY`; name.textContent = nv.name; name.style.color = nv.color;
      fill(); bots.innerHTML = ''; bots.append(botChips());
      if (moved) { const s2 = list.querySelector('.sel'); if (s2) s2.scrollIntoView({ block: 'nearest' }); }
    };
    q.addEventListener('input', fill);
    main.append(info, name, play, q, list, bots, el('div', { class: 'row3' }, [tapBtn('BLOB', () => send({ type: 'pickchar', char: null }), 'btn small'), tapBtn('LOBBY', () => send({ type: 'free', act: 'back' }), 'btn small'), tapBtn('VIP MENU', () => openVip([['MAIN MENU', () => send({ type: 'menu' })], ['BACK TO THE LOBBY', () => send({ type: 'free', act: 'back' })]]), 'btn small')]));
    const ui = remoteUI = { alive: true, update };
    cleanups.push(() => { ui.alive = false; if (remoteUI === ui) remoteUI = null; });
    update(v);
  },
  // HOT POT: the names to pass to stay on screen the whole time (playtest 3). Only the holder's taps count.
  pot(v) {
    const head = el('h1', { class: 'mid' }), box = el('div', { class: (v.names.length > 3 ? 'grid' : 'list') + (v.names.length > 6 ? ' tight' : '') });
    let hold = !!v.hold;
    const show = () => {
      head.textContent = hold ? 'YOU HAVE THE POT!' : 'NOT YOU. YET.'; head.style.color = hold ? '#ff8a6a' : '#f3ead2';
      document.body.classList.toggle('hot', hold); box.querySelectorAll('button').forEach((b) => b.classList.toggle('cold', !hold));
    };
    v.names.forEach((o, i) => {
      const b = tapBtn(o.label, () => { if (!hold) { buzz(15); return; } send({ type: 'pad', i }); hold = false; show(); flash('#ff8a6a'); });
      if (o.char) b.prepend(faceOf(o.char, o.hat)); box.append(b);
    });
    mgHandler = (d) => { if (d.hold == null) return; const was = hold; hold = !!d.hold; if (hold && !was) { buzz([80, 40, 80]); snd('turn'); flash('#ffe08a'); } show(); };
    cleanups.push(() => document.body.classList.remove('hot'));
    main.append(head, el('p', { text: 'Pass it to:' }), box); show();
    if (hold) buzz([80, 40, 80]);
  },
  button(v) {
    if (v.sub) main.append(el('p', { text: v.sub }));
    const b = tapBtn(v.label, (btn) => { btn.disabled = true; btn.classList.add('picked'); answer(true); }, 'btn' + (v.big ? ' big' : ''));
    if (v.big) colorBig(b);
    main.append(b);
  },
  choice(v) {
    main.append(el('h2', { text: v.prompt }));
    if (v.sub) main.append(el('p', { class: 'small', text: v.sub }));
    const box = el('div', { class: v.grid ? 'grid' + (v.options.length > 6 ? ' tight' : '') : 'list' });
    for (const o of v.options) {
      const b = tapBtn(o.label, (btn) => { box.querySelectorAll('button').forEach((x) => (x.disabled = true)); btn.classList.add('picked'); answer(o.id); });
      if (o.char) b.prepend(faceOf(o.char, o.hat));
      if (o.sub) b.append(el('small', { text: o.sub }));
      box.append(b);
    }
    main.append(box);
  },
  text(v) {
    const max = v.max || 60;
    const ta = el('textarea', { maxlength: max, placeholder: 'Be funny...' });
    const count = el('p', { class: 'small', text: `0 / ${max}` });
    ta.addEventListener('input', () => (count.textContent = `${ta.value.length} / ${max}`));
    main.append(el('h2', { text: v.prompt }), ta, count, tapBtn('SUBMIT', () => { if (!ta.value.trim()) return ta.focus(); answer(ta.value); }));
  },
  mash(v) {
    let n = 0; const num = el('div', { class: 'big-num', text: '0' });
    const dur = v.duration || 8000, start = performance.now();
    if (v.sub) main.append(el('p', { class: 'mid', text: v.sub }));
    const b = el('button', { class: 'btn big', text: v.label || 'MASH!' }); colorBig(b);
    if (v.color) b.style.background = v.color;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (performance.now() - start > dur || $('paused').style.display === 'flex') return;
      n++; num.textContent = n; send({ type: 'tap' }); snd('tap', 1 + Math.min(1.2, n * 0.02), 0.8); num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump');
      b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 50);
    });
    startTimerBar(dur);
    main.append(num, b);
  },
  tap(v) {
    if (v.sub) main.append(el('p', { class: 'mid', text: v.sub }));
    const b = el('button', { class: 'btn big', text: v.label });
    b.style.background = v.color || '#7a4a2a';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); send({ type: 'tap' }); b.classList.add('down'); snd('ok'); flash('#fff'); buzz(20); });
    b.addEventListener('pointerup', () => b.classList.remove('down'));
    main.append(b);
  },
  whack(v) {
    let score = 0; const dur = v.duration || 15000, start = performance.now();
    const sc = el('div', { class: 'big-num', text: '0' });
    const grid = el('div', { class: 'whack' }); const holes = [];
    const clear = (h) => { h.dataset.kind = ''; h.innerHTML = ''; h.classList.remove('bomb'); };
    for (let i = 0; i < 9; i++) {
      const h = el('div', { class: 'hole' }); h.dataset.kind = '';
      h.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (performance.now() - start > dur) return;
        if (h.dataset.kind === 'z') { score++; if (navigator.vibrate) navigator.vibrate(15); }
        else if (h.dataset.kind === 'b') { score -= 2; if (navigator.vibrate) navigator.vibrate(200); }
        else return;
        clear(h);
        sc.textContent = score; send({ type: 'score', value: score });
      });
      holes.push(h); grid.append(h);
    }
    const spawn = () => {
      if (performance.now() - start > dur) { holes.forEach(clear); return; }
      const free = holes.filter((h) => !h.dataset.kind); if (!free.length) return;
      const h = free[Math.floor(Math.random() * free.length)];
      const bomb = Math.random() < 0.2;
      h.dataset.kind = bomb ? 'b' : 'z';
      if (bomb) { h.classList.add('bomb'); h.textContent = 'BOMB'; }
      else h.append(el('img', { src: zimPic || (zimPic = zimblortPicture(96)), alt: 'Zimblort' }));
      setTimeout(() => { if (h.dataset.kind) clear(h); }, 650 + Math.random() * 500);
    };
    localTimers.push(setInterval(spawn, 380));
    startTimerBar(dur);
    main.append(sc, grid);
  },
  // Copy Blob: four colored pads
  pads(v) {
    const COLORS = ['#d9463b', '#4a6fd1', '#2faa4a', '#f0b429'];
    let n = 0; const count = el('p', { text: `0 / ${v.len}` });
    const grid = el('div', { class: 'pads' });
    COLORS.forEach((c, i) => {
      const b = el('button', { class: 'pad', 'aria-label': ['Circle', 'Square', 'Triangle', 'Star'][i] }); b.style.background = c;
      b.innerHTML = '<svg viewBox="-12 -12 24 24" width="46%" aria-hidden="true"><g fill="#fff4d6" stroke="#2a160c" stroke-width="1.6" stroke-linejoin="round">' + ['<circle r="8"/>', '<rect x="-7.5" y="-7.5" width="15" height="15"/>', '<path d="M0-9 9 7H-9Z"/>', '<path d="M0-10 2.6-3.4 9.5-3.1 4.1 1.3 5.9 8.1 0 4.3-5.9 8.1-4.1 1.3-9.5-3.1-2.6-3.4Z"/>'][i] + '</g></svg>';
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); if (n >= v.len) return;
        n++; count.textContent = `${n} / ${v.len}`; send({ type: 'pad', i });
        b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 140);
      });
      grid.append(b);
    });
    main.append(el('h2', { text: 'Repeat the pattern' }), count, grid);
  },
  // Stack Attack: a can slides back and forth, tap to drop it on the tower
  stack(v) {
    const dur = v.duration || 20000, start = performance.now();
    const cw = Math.min(360, main.clientWidth - 8), ch = Math.min(430, Math.max(260, roomH() - 250)), bh = 30;
    const cvs = el('canvas', { width: cw, height: ch, class: 'stackcv', 'aria-label': 'Tap to drop the can' });
    const g = cvs.getContext('2d');
    const sc = el('div', { class: 'big-num', text: '0' });
    let tower = [{ x: cw / 2 - 70, w: 140 }], cur = { x: 0, w: 140, dir: 1 }, speed = cw * 0.55, score = 0, dead = false, last = start, raf = 0;
    const drop = () => {
      if (dead || performance.now() - start > dur) return;
      const top = tower[tower.length - 1], x0 = Math.max(cur.x, top.x), x1 = Math.min(cur.x + cur.w, top.x + top.w);
      if (x1 - x0 < 4) { dead = true; if (navigator.vibrate) navigator.vibrate(200); return; }
      tower.push({ x: x0, w: x1 - x0 }); score++; sc.textContent = score; send({ type: 'score', value: score });
      if (navigator.vibrate) navigator.vibrate(12);
      speed *= 1.07; cur = { x: score % 2 ? cw - (x1 - x0) : 0, w: x1 - x0, dir: score % 2 ? -1 : 1 };
    };
    cvs.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
    probe(() => ({ kind: 'stack', cur: { ...cur }, top: { ...tower[tower.length - 1] }, dead, speed }));
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const over = dead || now - start > dur;
      if (!over) { cur.x += cur.dir * speed * dt; if (cur.x < 0) { cur.x = 0; cur.dir = 1; } if (cur.x + cur.w > cw) { cur.x = cw - cur.w; cur.dir = -1; } }
      g.clearRect(0, 0, cw, ch);
      g.fillStyle = '#2a1b52'; g.fillRect(0, 0, cw, ch);
      const show = Math.floor((ch - 80) / bh), first = Math.max(0, tower.length - show);
      g.lineWidth = 3; g.strokeStyle = '#2a160c';
      tower.slice(first).forEach((b, i) => { const y = ch - (i + 1) * bh; g.fillStyle = (first + i) % 2 ? '#f0c22a' : '#e8553a'; g.fillRect(b.x, y, b.w, bh - 2); g.strokeRect(b.x, y, b.w, bh - 2); });
      if (!over) { const y = ch - (tower.length - first + 1) * bh - 14; g.fillStyle = '#fff4d6'; g.fillRect(cur.x, y, cur.w, bh - 2); g.strokeRect(cur.x, y, cur.w, bh - 2); }
      else { g.fillStyle = '#fff4d6'; g.font = '22px VCR, monospace'; g.textAlign = 'center'; g.fillText(dead ? 'MISSED! Tower done.' : 'TIME!', cw / 2, 40); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    cleanups.push(() => cancelAnimationFrame(raf));
    startTimerBar(dur);
    main.append(sc, cvs, el('p', { class: 'small', text: 'Tap the box to drop the can.' }));
  },
  // Inebriated Steering: your own windshield. The controls answer late and the road sways.
  // Inebriated Steering: the drive home through town. Your phone is the windshield.
  steer(v) {
    const LEN = v.len || 1000, dur = v.duration || 60000, seed = v.seed || 1;
    const cw = Math.min(520, Math.max(260, main.clientWidth - 4)), ch = Math.max(260, Math.min(roomH() - 110, 620));
    const cvs = el('canvas', { width: cw, height: ch, class: 'steercv', 'aria-label': 'Drag left and right to steer' });
    const g = cvs.getContext('2d'), INK = '#2a160c';
    const rnd = (i, s = 0) => { const q = Math.sin(i * 127.1 + seed * 0.013 + s * 311.7) * 43758.5453; return q - Math.floor(q); };
    const curve = (z) => (Math.sin(z * 0.011 + seed) * 0.9 + Math.sin(z * 0.027 + seed * 2) * 0.5) * 0.5; // town streets bend, they do not wind
    // The town: a building every BL along both sides, and a cross street every 10th lot.
    const BL = 16, BX = 1.55, isX = (slot) => slot >= 4 && (slot - 4) % 10 === 0;
    const PAL = ['#b5533c', '#d9a25f', '#3f8f8a', '#8a5bd1', '#c96f8e', '#6f7fb5', '#e0c9a0', '#a8573f'], AWN = ['#e8553a', '#fff4d6', '#3fa34d', '#f0c22a', '#4a6fd1'];
    const SIGNS = ['SOUP', 'BAR', 'PAWN', 'HATS', 'TAXES', 'EGGS', 'LOANS', 'WIGS', 'BAIT', 'VHS'];
    const CARS = ['#f0c22a', '#4a6fd1', '#e8553a', '#fff4d6', '#3fa34d'];
    const obs = []; for (let i = 0, z = 90; z < LEN - 30; i++, z += 42 + rnd(i) * 36) { const kind = Math.floor(rnd(i, 2) * 4); obs.push({ z, x: [-0.62, 0, 0.62][Math.floor(rnd(i, 1) * 3)], kind, c: CARS[Math.floor(rnd(i, 3) * CARS.length)], hit: false }); }
    let wreckShown = false, z = 0, x = 0, speed = 0, lives = 3, input = 0, spin = 0, over = '', last = performance.now(), sent = 0, raf = 0, rumble = 0;
    const start = last, hist = [];
    const setIn = (e) => { const r = cvs.getBoundingClientRect(); input = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.6)); };
    probe(() => ({ kind: 'steer', x, z, input, lives, over, ahead: obs.filter((o) => !o.hit && o.z - z > -0.5 && o.z - z < 40).slice(0, 4).map((o) => ({ dz: o.z - z, x: o.x })) }));
    cvs.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); try { cvs.setPointerCapture(e.pointerId); } catch (err) {} setIn(e); });
    cvs.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') setIn(e); });
    const report = (crash) => send({ type: 'score', d: Math.round(z), l: lives, crash: !!crash });
    // GY sets how high the driver's eye is above the street. It used to be so high the car seemed to fly:
    // traffic slid under the hood without touching it. Now the eye sits low and the hood is as wide as the car really is.
    const HALF = 0.44, hz = ch * 0.38, GY = (ch - hz) * 0.4, CARW = 0.42, cxAt = (dz, k) => cw / 2 + curve(z + dz) * dz * dz * 0.02 - x * cw * HALF * k;
    // where a spot dz ahead and xo road-halves to the side lands on screen: [x, y of the ground, pixels per unit]
    const P = (dz, xo) => { const k = 5 / dz; return [cxAt(dz, k) + xo * cw * HALF * k, hz + k * GY, cw * HALF * k]; };
    const quad = (a, b, h0, h1, fill, lw) => { g.beginPath(); g.moveTo(a[0], a[1] - h0 * a[2]); g.lineTo(b[0], b[1] - h0 * b[2]); g.lineTo(b[0], b[1] - h1 * b[2]); g.lineTo(a[0], a[1] - h1 * a[2]); g.closePath(); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } };
    const building = (slot, s) => {
      const z0 = slot * BL, id = slot * 2 + (s > 0 ? 1 : 0), H = 2.3 + Math.floor(rnd(id, 3) * 4) * 0.9, col = PAL[Math.floor(rnd(id, 4) * PAL.length)];
      const at = (t) => P(Math.max(1.4, z0 + t * BL - z), s * BX), n = at(0), f = at(1), lw = Math.max(1, Math.min(4, n[2] * 0.03));
      if (z0 - z > 1.4) { // the end wall, seen across a cross street, with the shop sign on it
        const w = 7 * n[2], x0 = s > 0 ? n[0] : n[0] - w, h = H * n[2];
        g.fillStyle = col; g.fillRect(x0, n[1] - h, w, h); g.fillStyle = 'rgba(20,8,40,.28)'; g.fillRect(x0, n[1] - h, w, h); g.lineWidth = lw; g.strokeStyle = INK; g.strokeRect(x0, n[1] - h, w, h);
        if (isX(slot - 1) && n[2] > 14) { const sw = 1.5 * n[2], sx = s > 0 ? n[0] + 0.25 * n[2] : n[0] - 0.25 * n[2] - sw, sy = n[1] - 1.75 * n[2]; g.fillStyle = '#fff4d6'; g.fillRect(sx, sy, sw, 0.55 * n[2]); g.strokeRect(sx, sy, sw, 0.55 * n[2]); g.fillStyle = INK; g.font = Math.round(0.36 * n[2]) + 'px VCR, monospace'; g.textAlign = 'center'; g.fillText(SIGNS[Math.floor(rnd(id, 8) * SIGNS.length)], sx + sw / 2, sy + 0.41 * n[2]); }
      }
      quad(n, f, 0, H, col, lw);
      quad(at(0.12), at(0.88), 0.15, 0.85, rnd(id, 5) > 0.25 ? '#ffe9a0' : '#3a2f5a', lw * 0.7);
      quad(at(0.05), at(0.95), 0.95, 1.22, AWN[Math.floor(rnd(id, 6) * AWN.length)], lw * 0.7);
      for (let h = 1.6, fl = 0; h + 0.5 < H - 0.1; h += 0.9, fl++) for (let c = 0; c < 3; c++) quad(at(0.2 + c * 0.3 - 0.09), at(0.2 + c * 0.3 + 0.09), h, h + 0.5, rnd(id, 10 + fl * 3 + c) > 0.45 ? '#ffe08a' : '#3a2f5a', 0);
    };
    const lamp = (dz, s) => {
      const [sx, y, u] = P(dz, s * 1.22), top = y - 2.5 * u, ax = sx - s * 0.42 * u;
      g.strokeStyle = INK; g.lineWidth = Math.max(1.5, u * 0.07); g.beginPath(); g.moveTo(sx, y); g.lineTo(sx, top); g.lineTo(ax, top); g.stroke();
      g.fillStyle = 'rgba(255,224,138,.22)'; g.beginPath(); g.arc(ax, top + 0.1 * u, Math.min(46, 0.5 * u), 0, 7); g.fill();
      g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(ax, top + 0.08 * u, Math.max(1.5, 0.11 * u), 0, 7); g.fill();
    };
    const prop = (dz, s, kind) => {
      const [sx, y, u] = P(dz, s * (kind === 0 ? 1.38 : 1.24)); g.strokeStyle = INK; g.lineWidth = Math.max(1, u * 0.04);
      if (kind === 0) { g.fillStyle = '#6b4a2f'; g.fillRect(sx - 0.05 * u, y - 0.9 * u, 0.1 * u, 0.9 * u); g.fillStyle = '#2f7a55'; g.beginPath(); g.arc(sx, y - 1.25 * u, 0.5 * u, 0, 7); g.fill(); g.stroke(); }
      else if (kind === 1) { g.fillStyle = '#e8324a'; g.fillRect(sx - 0.08 * u, y - 0.32 * u, 0.16 * u, 0.32 * u); g.strokeRect(sx - 0.08 * u, y - 0.32 * u, 0.16 * u, 0.32 * u); g.fillRect(sx - 0.13 * u, y - 0.22 * u, 0.26 * u, 0.08 * u); }
      else if (kind === 2) { g.fillStyle = '#4a6fd1'; g.fillRect(sx - 0.13 * u, y - 0.55 * u, 0.26 * u, 0.4 * u); g.strokeRect(sx - 0.13 * u, y - 0.55 * u, 0.26 * u, 0.4 * u); g.fillStyle = INK; g.fillRect(sx - 0.03 * u, y - 0.15 * u, 0.06 * u, 0.15 * u); }
      else { g.fillStyle = '#c9965a'; g.fillRect(sx - 0.3 * u, y - 0.26 * u, 0.6 * u, 0.09 * u); g.strokeRect(sx - 0.3 * u, y - 0.26 * u, 0.6 * u, 0.09 * u); g.fillStyle = INK; g.fillRect(sx - 0.26 * u, y - 0.17 * u, 0.05 * u, 0.17 * u); g.fillRect(sx + 0.21 * u, y - 0.17 * u, 0.05 * u, 0.17 * u); }
    };
    const signal = (dz, tt) => { // a traffic light hanging over the near side of each cross street
      const [sx, y, u] = P(dz, 1.2), top = y - 2.9 * u, ax = sx - 0.8 * u, on = Math.floor(tt / 2.5) % 3;
      g.strokeStyle = INK; g.lineWidth = Math.max(1.5, u * 0.08); g.beginPath(); g.moveTo(sx, y); g.lineTo(sx, top); g.lineTo(ax, top); g.stroke();
      g.fillStyle = INK; g.fillRect(ax - 0.13 * u, top, 0.26 * u, 0.68 * u);
      ['#e8324a', '#f0c22a', '#3fd16a'].forEach((c, i) => { g.fillStyle = i === on ? c : '#4a3a3a'; g.beginPath(); g.arc(ax, top + (0.13 + i * 0.21) * u, 0.075 * u, 0, 7); g.fill(); });
    };
    const sideCar = (dz, s, c) => { // somebody waiting at the cross street
      const [sx, y, u] = P(dz, s * 2.5), w = 1.0 * u; g.strokeStyle = INK; g.lineWidth = Math.max(1, u * 0.05);
      g.fillStyle = c; g.fillRect(sx - w / 2, y - 0.42 * u, w, 0.3 * u); g.strokeRect(sx - w / 2, y - 0.42 * u, w, 0.3 * u);
      g.fillStyle = '#7fb4e0'; g.fillRect(sx - w * 0.24, y - 0.64 * u, w * 0.5, 0.22 * u); g.strokeRect(sx - w * 0.24, y - 0.64 * u, w * 0.5, 0.22 * u);
      g.fillStyle = INK; for (const wx of [-0.3, 0.3]) { g.beginPath(); g.arc(sx + wx * w, y - 0.1 * u, 0.11 * u, 0, 7); g.fill(); }
      g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(sx - s * w / 2, y - 0.28 * u, 0.06 * u, 0, 7); g.fill();
    };
    const obstacle = (o, dz, tt) => {
      const k = 5 / dz, y = hz + k * GY, sx = cxAt(dz, k) + o.x * cw * HALF * k, s = Math.min(cw * 0.95, cw * HALF * k * 0.87);
      g.lineWidth = Math.max(1, s * 0.05); g.strokeStyle = INK;
      if (o.kind === 0) { for (const dx of [-0.2, 0.2]) { g.fillStyle = '#f08a2a'; g.beginPath(); g.moveTo(sx + (dx - 0.16) * s, y); g.lineTo(sx + dx * s, y - s * 0.6); g.lineTo(sx + (dx + 0.16) * s, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(sx + (dx - 0.08) * s, y - s * 0.34, s * 0.16, s * 0.09); } }
      else if (o.kind === 1) { g.fillStyle = '#fff4d6'; g.fillRect(sx - s * 0.3, y - s * 0.52, s * 0.6, s * 0.2); g.strokeRect(sx - s * 0.3, y - s * 0.52, s * 0.6, s * 0.2); g.fillStyle = '#f08a2a'; for (let q = 0; q < 3; q++) g.fillRect(sx - s * 0.27 + q * s * 0.2, y - s * 0.5, s * 0.1, s * 0.16); g.fillStyle = INK; g.fillRect(sx - s * 0.26, y - s * 0.32, s * 0.05, s * 0.32); g.fillRect(sx + s * 0.21, y - s * 0.32, s * 0.05, s * 0.32); g.fillStyle = Math.sin(tt * 9) > 0 ? '#ffd23f' : '#8a6a1a'; g.beginPath(); g.arc(sx, y - s * 0.6, s * 0.07, 0, 7); g.fill(); g.stroke(); }
      else if (o.kind === 2) { // a slow car, seen from behind
        g.fillStyle = INK; g.fillRect(sx - s * 0.27, y - s * 0.1, s * 0.12, s * 0.1); g.fillRect(sx + s * 0.15, y - s * 0.1, s * 0.12, s * 0.1);
        g.fillStyle = o.c; g.fillRect(sx - s * 0.3, y - s * 0.4, s * 0.6, s * 0.32); g.strokeRect(sx - s * 0.3, y - s * 0.4, s * 0.6, s * 0.32);
        g.fillRect(sx - s * 0.22, y - s * 0.6, s * 0.44, s * 0.2); g.strokeRect(sx - s * 0.22, y - s * 0.6, s * 0.44, s * 0.2);
        g.fillStyle = '#4a5f8a'; g.fillRect(sx - s * 0.17, y - s * 0.56, s * 0.34, s * 0.13);
        g.fillStyle = '#ff3a2a'; g.fillRect(sx - s * 0.27, y - s * 0.33, s * 0.1, s * 0.07); g.fillRect(sx + s * 0.17, y - s * 0.33, s * 0.1, s * 0.07);
        if (o.c === '#f0c22a') { g.fillStyle = '#fff4d6'; g.fillRect(sx - s * 0.08, y - s * 0.68, s * 0.16, s * 0.08); g.strokeRect(sx - s * 0.08, y - s * 0.68, s * 0.16, s * 0.08); }
      } else { g.fillStyle = '#3f8f5a'; g.fillRect(sx - s * 0.28, y - s * 0.46, s * 0.56, s * 0.46); g.strokeRect(sx - s * 0.28, y - s * 0.46, s * 0.56, s * 0.46); g.fillStyle = '#2f6b45'; g.fillRect(sx - s * 0.31, y - s * 0.54, s * 0.62, s * 0.1); g.strokeRect(sx - s * 0.31, y - s * 0.54, s * 0.62, s * 0.1); }
    };
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000), tt = (now - start) / 1000; last = now;
      const curb = Math.abs(x) > 1.05;
      if (!over && $('paused').style.display !== 'flex') {
        hist.push([now, input]); while (hist.length > 2 && hist[1][0] < now - 380) hist.shift();
        const late = hist[0][1], sway = Math.sin(tt * 1.1) * 0.45 + Math.sin(tt * 2.7) * 0.2;
        const top = curb ? 0.4 : 1; speed += ((spin > 0 ? 0.1 : top) - speed) * dt * (spin > 0 ? 4 : 0.9);
        z += speed * 30 * dt;
        x += (late * 1.6 + sway * 0.5) * dt * (0.4 + speed) - curve(z) * speed * dt * 0.5;
        x = Math.max(-1.4, Math.min(1.4, x));
        if (curb && now - rumble > 180) { rumble = now; buzz(18); } // up on the sidewalk
        if (spin > 0) spin -= dt;
        for (const o of obs) {
          if (o.hit) continue;
          if (o.kind === 2 && o.z - z < 140) o.z += 9 * dt; // traffic keeps rolling
          if (o.z - z < 3.1 && o.z - z > -0.6 && Math.abs(o.x - x) < CARW) { o.hit = true; lives--; spin = 0.9; snd('crash'); buzz(200); flash('#d9463b'); report(true); if (lives <= 0) over = 'WRECKED'; }
        }
        if (z >= LEN) { z = LEN; over = 'HOME!'; snd('land'); flash('#ffe08a'); report(); }
        if (now - start > dur) over = over || 'TIME!';
        if (now - sent > 200) { sent = now; report(); }
      }
      g.save(); g.clearRect(0, 0, cw, ch);
      g.translate(cw / 2, ch / 2 + (curb && !over ? Math.sin(tt * 40) * 2.5 : 0)); g.rotate(calm ? 0 : Math.sin(tt * 1.3) * 0.06 + (spin > 0 ? Math.sin(spin * 22) * 0.35 : 0)); g.scale(1.2, 1.2); g.translate(-cw / 2, -ch / 2);
      // dusk sky, a moon, and the far end of town
      const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#2b1a55'); sky.addColorStop(0.6, '#a04a8a'); sky.addColorStop(1, '#ffa070'); g.fillStyle = sky; g.fillRect(-60, -60, cw + 120, hz + 62);
      g.fillStyle = '#fff4d6'; for (let i = 0; i < 14; i++) g.fillRect(rnd(i, 20) * cw, rnd(i, 21) * hz * 0.5, 2, 2);
      const drift = -curve(z + 60) * 46;
      g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(cw * 0.76 + drift * 0.4, hz * 0.34, 20, 0, 7); g.fill();
      for (let i = -2; i < 16; i++) { const bw = cw / 11, h = 18 + rnd(i + 40, 22) * hz * 0.42, bx = i * bw + drift; g.fillStyle = i % 2 ? '#3a2466' : '#46307a'; g.fillRect(bx, hz - h, bw + 1, h + 2); g.fillStyle = '#ffd98a'; for (let w = 0; w < 4; w++) if (rnd(i * 7 + w, 23) > 0.5) g.fillRect(bx + 4 + (w % 2) * bw * 0.45, hz - h + 5 + Math.floor(w / 2) * 9, 3, 4); }
      // the street, one strip at a time from near to far
      for (let y = ch + 60; y > hz; y -= 3) {
        const k = (y - hz) / GY, dz = 5 / k, wz = z + dz, band = Math.floor(wz / 5) % 2, cx = cxAt(dz, k), hw = cw * HALF * k, slot = Math.floor(wz / BL), into = wz - slot * BL;
        if (isX(slot)) { g.fillStyle = '#4a4860'; g.fillRect(-60, y - 3, cw + 120, 3.6); if (Math.abs(into - BL / 2) < 0.22) { g.fillStyle = '#f0c22a'; for (let q = -9; q < 9; q += 2) if (Math.abs(q + 0.5) > 1.3) g.fillRect(cx + q * hw * 0.42, y - 3, hw * 0.42, 3.6); } continue; }
        g.fillStyle = '#2f2748'; g.fillRect(-60, y - 3, cw + 120, 3.6);
        g.fillStyle = Math.floor(wz / 2) % 2 ? '#b3adc2' : '#a8a2b8'; g.fillRect(cx - hw * BX, y - 3, hw * BX * 2, 3.6);
        g.fillStyle = '#ebe6f2'; g.fillRect(cx - hw * 1.12, y - 3, hw * 2.24, 3.6);
        g.fillStyle = band ? '#4f4d63' : '#494760'; g.fillRect(cx - hw, y - 3, hw * 2, 3.6);
        const walk = (isX(slot + 1) && into > BL - 3.2) || (isX(slot - 1) && into < 3.2);
        if (walk) { g.fillStyle = '#fffaf0'; for (let q = -5; q < 5; q++) g.fillRect(cx + (q + 0.2) * hw * 0.2, y - 3, hw * 0.12, 3.6); }
        else if (band) { g.fillStyle = '#fffaf0'; g.fillRect(cx - hw * 0.345, y - 3, hw * 0.05, 3.6); g.fillRect(cx + hw * 0.295, y - 3, hw * 0.05, 3.6); }
      }
      // everything standing on the street, far ones first
      const things = [], s0 = Math.floor((z + 1.5) / BL), s1 = Math.floor((z + 118) / BL);
      for (let sl = s0; sl <= s1; sl++) {
        const zs = sl * BL;
        if (isX(sl)) { if (zs - z > 4.5) things.push([zs - z, () => signal(zs - z, tt)]); for (const s of [-1, 1]) if (rnd(sl, 30 + s) > 0.35 && zs + 8 - z > 2) things.push([zs + 8 - z, () => sideCar(zs + 8 - z, s, CARS[Math.floor(rnd(sl, 33 + s) * CARS.length)])]); continue; }
        for (const s of [-1, 1]) {
          things.push([zs + BL - z, () => building(sl, s)]);
          if ((sl + (s > 0 ? 1 : 0)) % 2 === 0 && zs + 2 - z > 3) things.push([zs + 2 - z, () => lamp(zs + 2 - z, s)]);
          const pk = Math.floor(rnd(sl * 2 + s, 34) * 7); if (pk < 4 && zs + 10 - z > 3) things.push([zs + 10 - z, () => prop(zs + 10 - z, s, pk)]);
        }
      }
      for (const o of obs) { const dz = o.z - z; if (!o.hit && dz > 1.2 && dz < 115) things.push([dz, () => obstacle(o, dz, tt)]); }
      if (v.skin) { const dz = LEN * 0.42 - z; if (dz > 1.5 && dz < 115) things.push([dz, () => { const xo = -1.5 + ((tt * 0.16) % 3), [sx, sy, u] = P(dz, xo), old = useCtx(g); try { drawCow(sx, sy, u * 0.9); } finally { useCtx(old); } }]); } // a rare night: a cow is crossing. It is in no hurry and it is not in the way
      const fz = LEN - z;
      if (fz > 1 && fz < 115) things.push([fz, () => { // home: a checkered line and a banner over the street
        const a = P(fz, -1), b = P(fz, 1), u = a[2], h = Math.max(4, 0.22 * u);
        for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? INK : '#fff'; g.fillRect(a[0] + i * (b[0] - a[0]) / 10, a[1] - h, (b[0] - a[0]) / 10 + 1, h); }
        g.strokeStyle = INK; g.lineWidth = Math.max(1.5, u * 0.07); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0], a[1] - 2.6 * u); g.moveTo(b[0], b[1]); g.lineTo(b[0], b[1] - 2.6 * u); g.stroke();
        g.fillStyle = '#ffe08a'; g.fillRect(a[0], a[1] - 2.6 * u, b[0] - a[0], 0.7 * u); g.strokeRect(a[0], a[1] - 2.6 * u, b[0] - a[0], 0.7 * u);
        if (u > 12) { g.fillStyle = INK; g.font = Math.round(0.5 * u) + 'px VCR, monospace'; g.textAlign = 'center'; g.fillText('HOME', (a[0] + b[0]) / 2, a[1] - 2.08 * u); }
      }]);
      things.sort((a, b) => b[0] - a[0]); for (const th of things) th[1]();
      g.restore();
      if (!calm) { g.globalAlpha = 0.3; g.drawImage(cvs, Math.sin(tt * 2.1) * 12, Math.cos(tt * 1.7) * 7); g.globalAlpha = 1; } // seeing double (not in calm mode)
      // dashboard: your hands answer right away, the car does not
      g.fillStyle = 'rgba(20,8,30,.35)'; g.beginPath(); g.ellipse(cw / 2, ch - 50, cw * 0.36, 16, 0, 0, 7); g.fill(); // the car's shadow on the street
      g.fillStyle = me ? me.color : '#e8553a'; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(cw * 0.04, ch + 10); g.lineTo(cw * 0.2, ch - 44); g.quadraticCurveTo(cw * 0.5, ch - 70, cw * 0.8, ch - 44); g.lineTo(cw * 0.96, ch + 10); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(42,22,12,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cw * 0.5, ch - 56); g.lineTo(cw * 0.5, ch - 14); g.stroke(); g.strokeStyle = INK; g.lineWidth = 5;
      for (const d of [-1, 1]) { g.fillStyle = '#fff4c0'; g.beginPath(); g.ellipse(cw / 2 + d * cw * 0.25, ch - 43, 13, 7, d * 0.25, 0, 7); g.fill(); g.stroke(); } // headlights
      g.save(); g.translate(cw / 2, ch - 40); g.rotate(input * 1.3); for (const [c, w] of [[INK, 17], ['#fff4d6', 9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.moveTo(-46, 4); g.lineTo(-12, 4); g.moveTo(46, 4); g.lineTo(12, 4); g.moveTo(0, 14); g.lineTo(0, 46); g.stroke(); } // three spokes: one bar read as a "no" sign (AI playtest 1)
      g.fillStyle = '#fff4d6'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(0, 4, 13, 0, 7); g.fill(); g.stroke(); g.restore();
      g.fillStyle = 'rgba(20,8,30,.55)'; g.fillRect(10, 10, cw - 20, 16); g.fillStyle = '#ffe08a'; g.fillRect(12, 12, (cw - 24) * (z / LEN), 12);
      for (let i = 0; i < 3; i++) { g.fillStyle = i < lives ? '#e8324a' : 'rgba(20,8,30,.4)'; g.beginPath(); g.arc(24 + i * 26, 46, 9, 0, 7); g.fill(); }
      if (over) { g.fillStyle = 'rgba(20,8,30,.6)'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#fff4d6'; g.font = '44px VCR, monospace'; g.textAlign = 'center'; g.fillText(over, cw / 2, ch / 2); }
      // Wrecked with half the drive to go: the windshield folds away and the heckle buttons come up (AI playtest 1:
      // seven of eight sat out a whole drive with nothing to press).
      if (over === 'WRECKED' && !wreckShown && lastHk) { wreckShown = true; setTimeout(() => { if (!cvs.isConnected) return; cvs.style.height = Math.round(ch * 0.4) + 'px'; cvs.style.width = 'auto'; main.append(el('p', { text: 'Wrecked. Heckle the drivers.' })); crowdTools({ hk: lastHk }); }, 1400); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    cleanups.push(() => cancelAnimationFrame(raf));
    startTimerBar(dur);
    main.append(cvs);
  },
  // Blob Ops: a first-person view of the prop warehouse. Left thumb moves, right thumb looks,
  // and you fire by putting the crosshair on somebody.
  ops(v) {
    OPS.useMap('ops');
    const N = v.names.length, ME = v.me, dur = v.duration || 80000;
    const cw = Math.max(260, main.clientWidth), ch = Math.max(300, innerHeight - 76), land = innerWidth > innerHeight;
    if (v.chars && v.hats) setHats(Object.fromEntries(v.chars.map((c, i) => [c, v.hats[i]])));
    const VH = land ? ch : Math.round(ch * 0.6), COLW = 3, NC = Math.ceil(cw / COLW), zb = new Float32Array(NC), PK = Math.tan(OPS.FOV / 2);
    const cvs = el('canvas', { width: cw, height: ch, class: 'opscv', 'aria-label': 'Left side moves, right side looks, red button fires' });
    const g = cvs.getContext('2d');
    setFrame(0, { characters: CHARACTERS, players: [] });
    const spr = v.chars.map((cid) => { const c = document.createElement('canvas'); c.width = 140; c.height = 170; const old = useCtx(c.getContext('2d')); try { drawBlob(70, 160, 104, cid, {}); } catch (e) {} useCtx(old); return c; });
    const WALL = { 1: ['#8a5bd1', '#7447ba'], 2: ['#e0b070', '#c9965a'], 3: ['#d9463b', '#bd3a30'], 4: ['#3fb0a8', '#34968f'] }, INK = '#2a160c';
    const st = { x: v.spawn[0], y: v.spawn[1], a: v.spawn[2], hp: 100, dead: 0, sp: 0, inv: 1 };
    const oth = v.names.map(() => ({ x: 0, y: 0, tx: 0, ty: 0, hp: 100, dead: 1, inv: 0, seen: false, fire: 0 }));
    let hitT = 0, kills = 0, left = dur, feed = [], hurt = 0, flashT = 0, lastFire = 0, sent = 0, hit = -1, shots = 0, last = performance.now(), raf = 0, onTarget = false, walk = 0, deadFor = 0;
    const touch = { move: null, look: null, fire: null }, KEYS = ['move', 'look', 'fire'];
    const py = land ? ch - 70 : VH + (ch - VH) / 2, fireX = cw * (land ? 0.84 : 0.75), FIRE_R = 50;
    const scX = land ? fireX - 104 : cw * 0.5, scY = land ? py + 10 : py - Math.min(62, (ch - VH) / 2 - 34), SC_R = 30, ZOOM = 2.3;
    let wantFire = false, scoped = false, zk = 0; // zk eases 0..1 as the scope comes up
    const rb = v.ready ? { x: cw / 2 - 84, y: 34, w: 168, h: 40 } : null; let rdy = false; // warm-up: tap READY when set
    probe(() => ({ kind: 'ops', cw, ch, py, fireX, FIRE_R, scX, scY, SC_R, rb, rdy, onTarget, st: { x: st.x, y: st.y, a: st.a, dead: st.dead }, turnPerPx: 0.0085 / (1 + (ZOOM - 1) * zk) }));
    const pos = (e) => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) * cw / r.width, (e.clientY - r.top) * ch / r.height]; };
    cvs.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); const [x, y] = pos(e); try { cvs.setPointerCapture(e.pointerId); } catch (err) {} if (rb && !rdy && x > rb.x && x < rb.x + rb.w && y > rb.y - 6 && y < rb.y + rb.h + 6) { rdy = true; snd('ok'); buzz(30); send({ type: 'ops', rdy: 1, x: st.x, y: st.y, a: st.a, sp: st.sp, sh: shots }); return; } if (Math.hypot(x - scX, y - scY) < SC_R + 8) { scoped = !scoped; snd('tap'); buzz(15); return; } let side = x < cw / 2 ? 'move' : 'look'; if (side === 'look' && Math.hypot(x - fireX, y - py) < FIRE_R + 12) { side = 'fire'; wantFire = true; } if (!touch[side]) touch[side] = { id: e.pointerId, x0: x, y0: y, x, y, px: x }; });
    cvs.addEventListener('pointermove', (e) => { const [x, y] = pos(e); for (const k of KEYS) if (touch[k] && touch[k].id === e.pointerId) { touch[k].x = x; touch[k].y = y; } });
    const up = (e) => { for (const k of KEYS) if (touch[k] && touch[k].id === e.pointerId) touch[k] = null; };
    cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
    const report = () => { sent = performance.now(); send({ type: 'ops', x: Math.round(st.x * 100) / 100, y: Math.round(st.y * 100) / 100, a: Math.round(st.a * 100) / 100, sp: st.sp, sh: shots, hit: hit < 0 ? undefined : hit }); hit = -1; };
    mgHandler = (m) => {
      m.p.forEach((a, i) => {
        const x = a[0] / 100, y = a[1] / 100, hp = a[3], fl = a[4];
        if (i === ME) {
          if (hp < st.hp) { hurt = 1; snd('hurt'); buzz(60); }
          if ((fl & 1) && !st.dead) { deadFor = 0; snd('crash'); buzz([120, 60, 200]); }
          if (a[5] !== st.sp) { st.sp = a[5]; st.x = x; st.y = y; st.a = a[2] / 100; snd('respawn'); }
          st.hp = hp; st.dead = fl & 1; st.inv = fl & 2;
        } else { const o = oth[i]; o.tx = x; o.ty = y; o.hp = hp; o.dead = fl & 1; o.inv = fl & 2; if (fl & 4) o.fire = 1; if (!o.seen || o.dead) { o.x = x; o.y = y; o.seen = true; } }
      });
      if (m.k > kills) { snd('frag'); flash('#ffe08a'); }
      kills = m.k; left = m.l; feed = m.f || [];
    };
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const frozen = $('paused').style.display === 'flex' || left <= 0;
      let moving = false;
      if (!st.dead && !frozen) {
        for (const k of ['look', 'fire']) if (touch[k]) { st.a += (touch[k].x - touch[k].px) * 0.0085 / (1 + (ZOOM - 1) * zk); touch[k].px = touch[k].x; } // dragging from the fire button turns you too
        if (touch.move) {
          const fx = Math.max(-1, Math.min(1, (touch.move.x - touch.move.x0) / 46)), fy = Math.max(-1, Math.min(1, (touch.move.y - touch.move.y0) / 46));
          const fwd = -fy, str = fx, c = Math.cos(st.a), s = Math.sin(st.a), sp = OPS.MOVE * dt * (scoped ? 0.55 : 1);
          const nx = st.x + (c * fwd - s * str) * sp, ny = st.y + (s * fwd + c * str) * sp;
          if (!OPS.blocked(nx, st.y)) st.x = nx; if (!OPS.blocked(st.x, ny)) st.y = ny;
          moving = Math.abs(fx) + Math.abs(fy) > 0.15; if (moving) walk += dt * 11;
        }
        // the crosshair goes red on a blob. FIRE shoots, and a held button keeps shooting
        let best = -1, bd = 99;
        oth.forEach((o, i) => { if (i === ME || !o.seen || o.dead || o.inv) return; const d = OPS.aimedAt(st, o); if (d && d < bd) { bd = d; best = i; } });
        onTarget = best >= 0;
        if ((touch.fire || wantFire) && now - lastFire > OPS.COOLDOWN) { lastFire = now; flashT = 1; shots++; hit = best; snd('shoot', 0.95 + Math.random() * 0.1, 0.7); buzz(onTarget ? 25 : 10); if (onTarget) hitT = 1; wantFire = false; report(); }
      }
      if (st.dead) { deadFor += dt; wantFire = false; scoped = false; }
      zk += ((scoped ? 1 : 0) - zk) * Math.min(1, dt * 12); if (Math.abs((scoped ? 1 : 0) - zk) < 0.004) zk = scoped ? 1 : 0;
      const zm = 1 + (ZOOM - 1) * zk, pk = PK / zm;
      if (now - sent > 140 && !frozen) report();
      for (const o of oth) { o.x += (o.tx - o.x) * Math.min(1, dt * 11); o.y += (o.ty - o.y) * Math.min(1, dt * 11); if (o.fire > 0) o.fire -= dt * 5; }
      // ---- draw the room
      const mid = VH / 2 + (moving ? Math.sin(walk) * 3 : 0);
      g.fillStyle = '#3a2166'; g.fillRect(0, 0, cw, mid); g.fillStyle = '#e9d9b4'; g.fillRect(0, mid, cw, VH - mid);
      g.fillStyle = 'rgba(42,22,12,.13)'; for (let i = 1; i < 6; i++) g.fillRect(0, mid + (VH - mid) * (1 - i / 6) * 0.5, cw, 2);
      for (let c = 0; c < NC; c++) {
        const ang = st.a + Math.atan(((c + 0.5) / NC * 2 - 1) * pk), r = OPS.ray(st.x, st.y, ang), dist = Math.max(0.05, r.d * Math.cos(ang - st.a));
        zb[c] = dist;
        const h = Math.min(VH * 6, VH / dist * 0.95 * zm), y0 = mid - h / 2, edge = r.frac < 0.035 || r.frac > 0.965, lw = Math.max(2, h * 0.02);
        g.fillStyle = edge ? INK : WALL[r.type][r.side]; g.fillRect(c * COLW, y0, COLW, h);
        if (!edge && r.type === 2 && Math.abs(r.frac - 0.5) < 0.03) { g.fillStyle = INK; g.fillRect(c * COLW, y0, COLW, h); }
        if (!edge && r.type === 3 && Math.floor(r.frac * 8) % 2) { g.fillStyle = 'rgba(60,5,15,.25)'; g.fillRect(c * COLW, y0, COLW, h); }
        g.fillStyle = INK; g.fillRect(c * COLW, y0, COLW, lw); g.fillRect(c * COLW, y0 + h - lw, COLW, lw);
      }
      // ---- the other blobs, far ones first
      const vis = [];
      oth.forEach((o, i) => { if (i === ME || !o.seen || o.dead) return; const dx = o.x - st.x, dy = o.y - st.y, depth = dx * Math.cos(st.a) + dy * Math.sin(st.a); if (depth > 0.15) vis.push([depth, -dx * Math.sin(st.a) + dy * Math.cos(st.a), i, o]); });
      vis.sort((a, b) => b[0] - a[0]);
      for (const [depth, lat, i, o] of vis) {
        const sx = cw / 2 + lat / depth * (cw / 2) / pk, sh = VH / depth * 0.74 * zm, sw = sh * 140 / 170, x0 = sx - sw / 2, y0 = mid + VH / depth * 0.475 * zm - sh;
        let shown = false;
        g.globalAlpha = o.inv ? 0.45 + 0.3 * Math.sin(now / 60) : 1;
        for (let c = Math.max(0, Math.floor(x0 / COLW)); c < Math.min(NC, Math.ceil((x0 + sw) / COLW)); c++) {
          if (depth >= zb[c]) continue;
          const u = (c * COLW - x0) / sw; if (u < 0 || u >= 1) continue;
          g.drawImage(spr[i], u * 140, 0, Math.max(1, COLW / sw * 140), 170, c * COLW, y0, COLW, sh); shown = true;
        }
        g.globalAlpha = 1;
        const cc = Math.floor(sx / COLW);
        if (shown && cc >= 0 && cc < NC && depth < zb[cc]) {
          if (o.fire > 0) { g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(sx, y0 + sh * 0.55, sh * 0.16 * o.fire, 0, 7); g.fill(); }
          const fs = Math.max(9, Math.min(15, sh * 0.16)); g.font = fs + 'px VCR, monospace'; g.textAlign = 'center'; g.fillStyle = '#fff4d6'; g.strokeStyle = INK; g.lineWidth = 3;
          g.strokeText(v.names[i], sx, y0 - 10); g.fillText(v.names[i], sx, y0 - 10);
          const bw = Math.max(18, sw * 0.7); g.fillStyle = INK; g.fillRect(sx - bw / 2 - 1, y0 - 7, bw + 2, 5); g.fillStyle = o.hp > 40 ? '#5bb04a' : '#d9463b'; g.fillRect(sx - bw / 2, y0 - 6, bw * o.hp / 100, 3);
        }
      }
      // ---- your blaster, crosshair, and the rest of the HUD
      const kick = flashT * 14; if (flashT > 0) flashT = Math.max(0, flashT - dt * 6);
      if (!st.dead) {
        // The blaster points at the crosshair, so the shot leaves along the barrel. Scoped, it sits dead centre.
        const gx = cw / 2 + cw * 0.2 * (1 - zk) + (moving ? Math.cos(walk * 0.5) * 5 : 0), gy = VH + 22 + kick + (moving ? Math.abs(Math.sin(walk * 0.5)) * 6 : 0);
        const tx = cw / 2, ty = VH / 2, far = Math.hypot(tx - gx, ty - gy), L = VH * (0.3 - 0.06 * zk);
        g.save(); g.beginPath(); g.rect(0, 0, cw, VH); g.clip();
        g.translate(gx, gy); g.rotate(Math.atan2(ty - gy, tx - gx) + Math.PI / 2);
        if (flashT > 0.3) { g.strokeStyle = '#ffe08a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -L - 10); g.lineTo(0, -far); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -L - 14, 16 * flashT, 0, 7); g.fill(); }
        g.fillStyle = me ? me.color : '#e8553a'; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(-36, 16); g.lineTo(-13, -L); g.lineTo(13, -L); g.lineTo(36, 16); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = 'rgba(42,22,12,.25)'; g.beginPath(); g.moveTo(6, 16); g.lineTo(3, -L); g.lineTo(13, -L); g.lineTo(36, 16); g.closePath(); g.fill();
        g.fillStyle = '#fff4d6'; g.fillRect(-9, -L - 14, 18, 16); g.strokeRect(-9, -L - 14, 18, 16);
        g.restore();
        if (zk > 0.02) { // the scope: a round window with a thin cross
          const R = Math.min(cw, VH) * 0.46;
          g.fillStyle = `rgba(20,8,30,${0.86 * zk})`; g.beginPath(); g.rect(0, 0, cw, VH); g.arc(cw / 2, VH / 2, R, 0, Math.PI * 2, true); g.fill('evenodd');
          g.globalAlpha = zk; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(cw / 2, VH / 2, R, 0, 7); g.stroke();
          g.lineWidth = 1.5; g.beginPath(); g.moveTo(cw / 2 - R, VH / 2); g.lineTo(cw / 2 - 24, VH / 2); g.moveTo(cw / 2 + 24, VH / 2); g.lineTo(cw / 2 + R, VH / 2); g.moveTo(cw / 2, VH / 2 - R); g.lineTo(cw / 2, VH / 2 - 24); g.stroke(); g.globalAlpha = 1;
        }
        g.strokeStyle = onTarget ? '#ff5a4a' : '#fff4d6'; g.lineWidth = onTarget ? 4 : 2.5; g.beginPath(); g.arc(cw / 2, VH / 2, onTarget ? 13 : 9, 0, 7); g.moveTo(cw / 2 - 18, VH / 2); g.lineTo(cw / 2 - 6, VH / 2); g.moveTo(cw / 2 + 6, VH / 2); g.lineTo(cw / 2 + 18, VH / 2); g.stroke();
      }
      if (hitT > 0) { const r = 14 + (1 - hitT) * 10; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); for (const [sx2, sy2] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.moveTo(cw / 2 + sx2 * r, VH / 2 + sy2 * r); g.lineTo(cw / 2 + sx2 * (r + 9), VH / 2 + sy2 * (r + 9)); } g.stroke(); hitT = Math.max(0, hitT - dt * 5); }
      if (hurt > 0) { g.fillStyle = `rgba(217,70,59,${0.45 * hurt})`; g.fillRect(0, 0, cw, VH); hurt = Math.max(0, hurt - dt * 2.5); }
      g.font = '18px VCR, monospace'; g.textAlign = 'left'; g.lineWidth = 4; g.strokeStyle = INK; g.fillStyle = '#fff4d6';
      g.strokeText('SPLATS ' + kills, 10, 24); g.fillText('SPLATS ' + kills, 10, 24);
      g.textAlign = 'right'; const secs = Math.max(0, Math.ceil(left / 1000)); g.strokeText(String(secs), cw - 10, 24); g.fillText(String(secs), cw - 10, 24);
      g.font = '12px VCR, monospace'; g.textAlign = 'center'; const fy = rb ? rb.y + rb.h + 16 : 20; feed.slice(-2).forEach((f, i) => { g.strokeText(f, cw / 2, fy + i * 15); g.fillText(f, cw / 2, fy + i * 15); }); // under the READY box while it is up
      g.fillStyle = INK; g.fillRect(10, VH - 24, 124, 14); g.fillStyle = st.hp > 40 ? '#5bb04a' : '#d9463b'; g.fillRect(12, VH - 22, 120 * st.hp / 100, 10);
      if (rb) { g.fillStyle = rdy ? '#5bb04a' : '#fff4d6'; g.strokeStyle = INK; g.lineWidth = 4; g.fillRect(rb.x, rb.y, rb.w, rb.h); g.strokeRect(rb.x, rb.y, rb.w, rb.h); g.fillStyle = rdy ? '#fff' : INK; g.font = '20px VCR, monospace'; g.textAlign = 'center'; g.fillText(rdy ? 'READY!' : 'TAP: READY', cw / 2, rb.y + 27); }
      if (st.dead || left <= 0) {
        g.fillStyle = 'rgba(20,8,30,.7)'; g.fillRect(0, 0, cw, VH); g.fillStyle = '#fff4d6'; g.textAlign = 'center'; g.font = '40px VCR, monospace';
        g.fillText(left <= 0 ? 'TIME!' : 'SPLAT!', cw / 2, VH / 2 - 6);
        if (left > 0) { g.font = '16px VCR, monospace'; g.fillText('back in ' + Math.max(1, Math.ceil(OPS.RESPAWN / 1000 - deadFor)), cw / 2, VH / 2 + 26); }
      }
      // ---- thumbs
      if (!land) { g.fillStyle = '#2a1b52'; g.fillRect(0, VH, cw, ch - VH); g.fillStyle = INK; g.fillRect(0, VH - 2, cw, 5); }
      const stick = (cx, t, lookPad) => {
        g.globalAlpha = land ? 0.45 : 1; g.strokeStyle = '#fff4d6'; g.lineWidth = 4; g.fillStyle = 'rgba(255,244,214,.12)';
        g.beginPath(); g.arc(cx, py, 48, 0, 7); g.fill(); g.stroke();
        let kx = 0, ky = 0; if (t) { kx = Math.max(-40, Math.min(40, t.x - t.x0)); ky = lookPad ? 0 : Math.max(-40, Math.min(40, t.y - t.y0)); }
        g.fillStyle = t ? '#ffe08a' : '#fff4d6'; g.beginPath(); g.arc(cx + kx, py + ky, 22, 0, 7); g.fill(); g.strokeStyle = INK; g.stroke();
        g.fillStyle = '#cdb8ee'; g.font = '13px VCR, monospace'; g.textAlign = 'center'; g.fillText(lookPad ? '< LOOK >' : 'MOVE', cx, py + 72 > ch - 4 ? py - 58 : py + 72);
        g.globalAlpha = 1;
      };
      stick(cw * 0.25, touch.move, false);
      { // the fire button: press to shoot, drag from it (or anywhere on this side) to look
        const t = touch.fire, down = !!t || now - lastFire < 90, kx = t ? Math.max(-14, Math.min(14, (t.x - t.x0) * 0.3)) : 0;
        g.globalAlpha = land ? 0.7 : 1; g.lineWidth = 5; g.strokeStyle = INK;
        g.fillStyle = '#8f2b22'; g.beginPath(); g.arc(fireX + kx, py + 6, FIRE_R, 0, 7); g.fill(); g.stroke();
        g.fillStyle = down ? '#ff8a70' : '#e8553a'; g.beginPath(); g.arc(fireX + kx, py + (down ? 4 : 0), FIRE_R, 0, 7); g.fill(); g.stroke();
        g.fillStyle = '#fff4d6'; g.font = '20px VCR, monospace'; g.textAlign = 'center'; g.fillText('FIRE', fireX + kx, py + (down ? 11 : 7));
        g.fillStyle = '#cdb8ee'; g.font = '13px VCR, monospace'; g.fillText('< DRAG TO LOOK >', cw * 0.75, py + 80 > ch - 4 ? py - 64 : py + 80);
        // the scope button: tap to zoom in, tap again to come back out
        g.lineWidth = 4; g.strokeStyle = INK; g.fillStyle = scoped ? '#ffe08a' : '#4a6fd1'; g.beginPath(); g.arc(scX, scY, SC_R, 0, 7); g.fill(); g.stroke();
        g.strokeStyle = scoped ? INK : '#fff4d6'; g.lineWidth = 3; g.beginPath(); g.arc(scX, scY - 4, 10, 0, 7); g.moveTo(scX - 15, scY - 4); g.lineTo(scX + 15, scY - 4); g.moveTo(scX, scY - 19); g.lineTo(scX, scY + 11); g.stroke();
        g.fillStyle = scoped ? INK : '#fff4d6'; g.font = '10px VCR, monospace'; g.fillText('SCOPE', scX, scY + 23);
        g.globalAlpha = 1;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    cleanups.push(() => cancelAnimationFrame(raf));
    startTimerBar(dur);
    main.append(cvs);
  },
  fp(v) { fpScreen(v, fpEnv()); },
  kart(v) { kartScreen(v, { ...fpEnv(), isHeld: () => document.body.classList.contains('held'), roomH }); },
  fpmap(v) { mapScreen(v, fpEnv()); },
  pad(v) { padScreen(v, { ...fpEnv(), roomH, probe, me: () => me }); },
  market(v) { marketScreen(v, fpEnv()); },
  touch(v) { touchScreen(v, { ...fpEnv(), roomH, probe, me: () => me }); },
  standoff(v) { standoffScreen({ ...v, warm: warm > 0 }, fpEnv()); },
  gp(v) {
    // A gamepad for the big games. Thumb stick on the left, one button on the right. The game is on the TV.
    const cw = Math.max(260, main.clientWidth), ch = Math.max(300, innerHeight - 76), land = innerWidth > innerHeight, INK = '#2a160c';
    const cvs = el('canvas', { width: cw, height: ch, class: 'opscv gpcv', 'aria-label': 'Left side: thumb stick. Right side: ' + (v.btn || 'button') });
    const g = cvs.getContext('2d');
    const sx = cw * 0.27, bx = cw * 0.74, BR = Math.min(76, cw * 0.2), SR = Math.min(60, cw * 0.17), TAG = 34, RBH = 60;
    // Portrait is laid out top to bottom so nothing lands on anything else on any phone height: blob, title,
    // two lines of status, the READY slot, then the stick and the button, with the team band kept clear at the bottom.
    // The READY slot is kept in the real game too, so the controls sit where they were in the warm-up.
    // Short phones get a smaller blob, or none.
    const ctrlH = BR + Math.max(BR + 8, SR + 30) + 8, textH = 82, slotH = 6 + RBH + 6 + 12;
    const fitH = Math.min(126, ch - TAG - ctrlH - slotH - textH - 8), spH = land || fitH < 48 ? 0 : fitH;
    const titleY = 8 + spH + 30, stY = titleY + 26, textBot = 8 + spH + textH;
    const ctrlTop = textBot + slotH, py = land ? ch * 0.6 : ctrlTop + BR + 4 + Math.max(0, ch - TAG - ctrlTop - ctrlH) / 2;
    setFrame(0, { characters: CHARACTERS, players: [] });
    const spr = document.createElement('canvas'); spr.width = 140; spr.height = 170;
    if (me && me.char) { const old = useCtx(spr.getContext('2d')); try { drawBlob(70, 160, 104, me.char, {}); } catch (e) {} useCtx(old); }
    let stick = null, btnId = null, status = v.ready ? 'Try the controls. Tap READY when set.' : 'Watch the TV', ready = false, cdEnd = 0, cdLen = 1, lastSent = 0, lx = 0, ly = 0, la = 0, raf = 0, dirty = false, off = false;
    const rb = v.ready ? { x: cw / 2 - 116, y: land ? 10 : textBot + 6, w: 232, h: RBH } : null;
    // Text that has to fit the phone's width: shrink it, and let the status take a second line.
    const fitText = (t, px, min) => { for (; px > min; px -= 2) { g.font = px + 'px VCR, monospace'; if (g.measureText(t).width <= cw - 20) break; } return px; };
    const wrap = (t) => {
      let out = [], px = 16;
      for (; px >= 12; px -= 2) {
        g.font = px + 'px VCR, monospace'; out = []; let line = '';
        for (const w of String(t).split(' ')) { const next = line ? line + ' ' + w : w; if (line && g.measureText(next).width > cw - 24) { out.push(line); line = w; } else line = next; }
        if (line) out.push(line);
        if (out.length <= 2 && out.every((l) => g.measureText(l).width <= cw - 24)) break;
      }
      return { px: Math.max(12, px), lines: out.slice(0, 2) };
    };
    probe(() => ({ kind: 'gp', cw, ch, sx, py, bx, SR, BR, rb, ready, off, cool: Math.max(0, cdEnd - performance.now()) }));
    const pos = (e) => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) * cw / r.width, (e.clientY - r.top) * ch / r.height]; };
    // A laptop works too: WASD or the arrow keys are the stick, SPACE is the button, ENTER is READY.
    const held = padKeys(cleanups, (k) => { if (k === ' ' && btnId == null) { btnId = -2; buzz(15); snd('tap'); push(true); } if (k === 'Enter' && rb && !ready) { ready = true; status = 'Ready! Keep practicing.'; send({ type: 'joy', x: lx, y: ly, a: la, rdy: 1 }); snd('ok'); } });
    const keyVec = () => { let x = (held.d || held.ArrowRight ? 1 : 0) - (held.a || held.ArrowLeft ? 1 : 0), y = (held.s || held.ArrowDown ? 1 : 0) - (held.w || held.ArrowUp ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return [x, y]; };
    const vec = () => { if (!stick) return keyVec(); let dx = (stick.x - stick.x0) / (SR * 0.8), dy = (stick.y - stick.y0) / (SR * 0.8); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } return [dx, dy]; };
    const push = (force) => {
      const [x, y] = vec(), a = btnId != null ? 1 : 0, now = performance.now();
      if (!force && Math.abs(x - lx) < 0.04 && Math.abs(y - ly) < 0.04 && a === la) { dirty = false; return; }
      if (!force && now - lastSent < 60) { dirty = true; return; }
      lastSent = now; lx = x; ly = y; la = a; dirty = false;
      send({ type: 'joy', x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, a });
    };
    cvs.addEventListener('pointerdown', (e) => {
      e.preventDefault(); unlock(); const [x, y] = pos(e); try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
      if (rb && !ready && x > rb.x && x < rb.x + rb.w && y > rb.y - 8 && y < rb.y + rb.h + 8) { ready = true; status = 'Ready! Keep practicing.'; send({ type: 'joy', x: lx, y: ly, a: la, rdy: 1 }); snd('ok'); buzz(30); return; }
      if (x < cw * 0.5) { if (!stick) stick = { id: e.pointerId, x0: x, y0: y, x, y, t0: performance.now() }; }
      else if (btnId == null) { btnId = e.pointerId; buzz(15); snd('tap'); push(true); }
    });
    cvs.addEventListener('pointermove', (e) => { if (stick && stick.id === e.pointerId) { const [x, y] = pos(e); stick.x = x; stick.y = y; push(false); } });
    // One thumb is enough: a quick tap on the stick side presses the button.
    const tapBtnNow = () => { if (btnId != null) return; btnId = -1; buzz(15); snd('tap'); push(true); setTimeout(() => { if (btnId === -1) { btnId = null; push(true); } }, 150); };
    const up = (e) => { if (stick && stick.id === e.pointerId) { const quick = performance.now() - stick.t0 < 230 && Math.hypot(stick.x - stick.x0, stick.y - stick.y0) < 14; stick = null; push(true); if (quick) tapBtnNow(); } if (btnId === e.pointerId) { btnId = null; push(true); } };
    cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
    let tag = null; // a band along the bottom that stays all game: which team you are, which way you score
    mgHandler = (m) => { if (m.tag !== undefined) tag = m.tag; if (m.off != null) off = !!m.off; if (m.msg != null) status = m.msg; if (m.buzz) buzz(m.buzz); if (m.flash) flash(m.flash); if (m.cd) { cdLen = m.cd * 1000; cdEnd = performance.now() + cdLen; } };
    const loop = (now) => {
      if (btnId === -2 && !held[' ']) { btnId = null; push(true); }
      if (dirty || !stick) push(false);
      g.clearRect(0, 0, cw, ch);
      g.textAlign = 'center'; g.lineJoin = 'round';
      if (!land) {
        if (spH) g.drawImage(spr, cw / 2 - spH * 52 / 126, 8, spH * 104 / 126, spH);
        g.font = fitText(v.title || '', 26, 16) + 'px VCR, monospace'; g.lineWidth = 6; g.strokeStyle = INK; g.fillStyle = '#fff4d6'; g.strokeText(v.title || '', cw / 2, titleY); g.fillText(v.title || '', cw / 2, titleY);
        const st = wrap(status); g.font = st.px + 'px VCR, monospace'; g.fillStyle = '#ffe08a'; g.lineWidth = 4;
        st.lines.forEach((l, i) => { g.strokeText(l, cw / 2, stY + i * 20); g.fillText(l, cw / 2, stY + i * 20); });
      }
      if (rb) {
        g.fillStyle = INK; g.beginPath(); g.roundRect ? g.roundRect(rb.x, rb.y + 6, rb.w, rb.h, 16) : g.rect(rb.x, rb.y + 6, rb.w, rb.h); g.fill();
        g.fillStyle = ready ? '#5bb04a' : '#fff4d6'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect ? g.roundRect(rb.x, rb.y + (ready ? 4 : 0), rb.w, rb.h, 16) : g.rect(rb.x, rb.y, rb.w, rb.h); g.fill(); g.stroke();
        g.fillStyle = ready ? '#fff' : INK; g.font = '26px VCR, monospace'; g.fillText(ready ? 'READY!' : 'TAP: READY', cw / 2, rb.y + 39 + (ready ? 4 : 0));
      }
      // thumb stick: it sits wherever the thumb lands. Everything fades when you are out of the game.
      g.globalAlpha = off ? 0.3 : 1;
      const bxs = stick ? stick.x0 : sx, bys = stick ? stick.y0 : py, [vx, vy] = vec();
      g.strokeStyle = '#fff4d6'; g.lineWidth = 5; g.fillStyle = 'rgba(255,244,214,.12)'; g.beginPath(); g.arc(bxs, bys, SR, 0, 7); g.fill(); g.stroke();
      g.fillStyle = stick ? '#ffe08a' : '#fff4d6'; g.strokeStyle = INK; g.beginPath(); g.arc(bxs + vx * SR * 0.8, bys + vy * SR * 0.8, SR * 0.46, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#e9dcff'; g.font = '15px VCR, monospace'; g.fillText(`${v.stick || 'MOVE'}. TAP = ${v.btn || 'GO'}`, Math.max(92, bxs), Math.min(ch - (land ? 8 : TAG + 6), bys + SR + 30)); // under the stick, wherever the thumb put it
      // the button
      const down = btnId != null, cool = Math.max(0, (cdEnd - now) / cdLen);
      g.lineWidth = 5; g.strokeStyle = INK; g.fillStyle = '#8f2b22'; g.beginPath(); g.arc(bx, py + 8, BR, 0, 7); g.fill(); g.stroke();
      g.fillStyle = cool > 0 ? '#a8736a' : down ? '#ff8a70' : '#e8553a'; g.beginPath(); g.arc(bx, py + (down ? 6 : 0), BR, 0, 7); g.fill(); g.stroke();
      if (cool > 0) { g.fillStyle = 'rgba(42,22,12,.35)'; g.beginPath(); g.moveTo(bx, py); g.arc(bx, py, BR - 3, -Math.PI / 2, -Math.PI / 2 + cool * Math.PI * 2); g.closePath(); g.fill(); }
      g.fillStyle = '#fff4d6'; g.font = (v.btn && v.btn.length > 5 ? 22 : 26) + 'px VCR, monospace'; g.fillText(v.btn || 'GO', bx, py + 9 + (down ? 6 : 0));
      g.globalAlpha = 1;
      if (tag) { g.fillStyle = tag.c || '#2a160c'; g.fillRect(0, ch - 34, cw, 34); g.fillStyle = '#fff4d6'; g.font = '20px VCR, monospace'; g.fillText(tag.text, cw / 2, ch - 10); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    cleanups.push(() => cancelAnimationFrame(raf));
    if (v.ready && v.lobbyMs) startTimerBar(v.lobbyMs);
    main.append(cvs);
  },
  again(v) {
    main.append(el('h1', { text: `#${v.place}` }));
    if (v.photo) main.append(photoBox(v.photo));
    const again = tapBtn('PLAY AGAIN', () => send({ type: 'again' }));
    if (v.holdMs > 0) { again.disabled = true; const t = setTimeout(() => { again.disabled = false; }, v.holdMs); cleanups.push(() => clearTimeout(t)); }
    main.append(el('p', { text: 'Game over! Same crew, one more round?' }), again, whoBtn());
  },
  // The VIP's remote during an instant replay or a commercial break
  skip(v) {
    main.append(el('h1', { class: 'mid', text: v.text }), el('p', { text: 'Watch the TV' }));
    const b = tapBtn(v.btn || 'SKIP', (btn) => { btn.disabled = true; send({ type: 'skip' }); snd('ok'); }, 'btn big half'); colorBig(b); main.append(b);
  },
  // An award a player wrote, put to a vote at the end of the show. Anyone but yourself.
  vote(v) {
    main.append(el('h2', { text: `"${v.title}"` }), el('p', { class: 'small', text: `Written by ${v.by}. Who gets it?` }));
    const g = el('div', { class: 'grid' + (v.options.length > 6 ? ' tight' : '') });
    for (const o of v.options) g.append(tapBtn(o.label, (btn) => { g.querySelectorAll('button').forEach((x) => { x.disabled = true; }); btn.classList.add('picked'); send({ type: 'vote', pid: o.id }); snd('ok'); }));
    main.append(g);
  },
};
// Your own silly award, handed out at the end of the show if the room votes for someone. One per player.
function awardBox() {
  const box = el('div', { class: 'award' });
  const inp = el('input', { type: 'text', maxlength: 24, placeholder: me && me.award ? me.award : 'WRITE AN AWARD', class: 'shout', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Write an award, up to 24 letters' });
  const go = () => { const s = inp.value.trim(); if (!s) return inp.focus(); send({ type: 'award', text: s }); snd('ok'); inp.value = ''; inp.blur(); };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  box.append(el('p', { class: 'small', text: me && me.award ? `Your award: ${me.award}` : 'Make up an award. The room votes on it at the end.' }), el('div', { class: 'shoutrow' }, [inp, tapBtn('SAVE', go, 'btn small')]));
  return box;
}
// The group photo from the end of the show, drawn here from the same list the TV used. Tap to save it.
function photoBox(photo) {
  const cv = el('canvas', { width: 640, height: 400, class: 'photo', 'aria-label': 'The group photo' });
  setFrame(0, { characters: CHARACTERS, players: [] });
  const g = cv.getContext('2d'); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 640, 400);
  try { drawPhoto(g, 16, 16, 608, 342, photo, {}); } catch (e) { /* the photo will not draw: skip it */ }
  g.fillStyle = '#2a160c'; g.font = '20px VCR, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`BOARDOM  ${photo.when || ''}`, 320, 380);
  const a = el('a', { class: 'btn small', text: 'SAVE PHOTO', download: 'boardom-photo.png' });
  a.addEventListener('pointerdown', () => { try { a.href = cv.toDataURL('image/png'); } catch (e) { /* no saving here */ } });
  a.addEventListener('click', () => { try { a.href = cv.toDataURL('image/png'); } catch (e) { /* no saving here */ } });
  return el('div', { class: 'photobox' }, [cv, a]);
}

// ---------------------------------------------------------------- start
(function start() {
  const urlCode = cleanCode(params.get('c') || location.hash.slice(1) || (location.search.match(/^\?([A-Za-z]{4})$/) || [])[1] || '');
  const watchCode = cleanCode(params.get('watch') || '');
  if (watchCode.length === 4) return showWatch(watchCode); // a screen that only watches
  if (LOCAL) { code = LOCAL_CODE; if (AUTO) { store.set('name', AUTO); showConnecting(code); return connect(code, AUTO); } }
  const savedCode = store.get('code'), fresh = Date.now() - Number(store.get('seen') || 0) < 6 * 3600e3;
  const tryCode = urlCode || (fresh ? savedCode : '') || (LOCAL ? LOCAL_CODE : '');
  if (tryCode && store.get('pid_' + tryCode)) { showConnecting(tryCode); return connect(tryCode, store.get('name') || ''); }
  code = urlCode || (LOCAL ? LOCAL_CODE : '');
  showJoin();
})();

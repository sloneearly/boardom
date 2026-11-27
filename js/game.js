// BOARDOM game host. Runs inside the TV browser tab and is the single source of truth.
// Phones and the admin page are thin clients: the host sends each one a "view" to show,
// and they send back inputs.
import * as C from './content.js?v=11271511';
import { hostRoom, makeCode, LOCAL, LOCAL_CODE } from './net.js?v=11271511';

const params = new URLSearchParams(location.search);
export const SPEED = Number(params.get('speed')) || 1; // test hook: 0.05 = 20x faster
const ONLY = params.get('only');                       // test hook: always play this minigame
const SAVE_KEY = LOCAL ? 'boardom_save_local' : 'boardom_save';
const SOUP_COST = 20;
const MAX_PLAYERS = 8;
const BOARD = 'SBBQBRBZBBQBRBBQBBZBRBBQBRBQ'.split(''); // S start, B blue, R red, Q event, Z Zimblort
const N = BOARD.length;
const ABORT = { abort: true };

// ---------------------------------------------------------------- utils
const rand = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rand(a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.58;
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] !== undefined ? o[k] : ''));
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const newId = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

// ---------------------------------------------------------------- state
const G = {
  code: '', pin: '', net: 'opening',
  phase: 'lobby', // lobby | resume | intro | board | mg_intro | mg | mg_results | awards | end
  players: [],
  turn: 0, maxTurns: 10, cur: -1,
  step: null,           // where the game loop is: {kind:'intro'|'turn'|'mg'|'awards'|'end', turn, i}
  dice: null, diceSpin: false,
  soupIdx: 12, frenzy: false, bag: [], forcedMg: null,
  sayText: '', sayId: 0,
  mg: null, mgInput: null, awards: [],
  paused: false, gen: 0, history: [], resumeLeft: 0,
};
let H = { onEvent() {} };
let room = null;
let SEQ = 0;
const admins = new Set();
const pendings = new Set();

// Game clock that stops while paused, so pausing freezes every timer in the game.
let pausedAt = 0, pausedTotal = 0;
export const gnow = () => (G.paused ? pausedAt : Date.now()) - pausedTotal;

function sleep(ms) {
  const gen = G.gen, end = gnow() + ms * SPEED;
  const step = Math.min(40, Math.max(8, (ms * SPEED) / 3));
  return new Promise((res, rej) => {
    const iv = setInterval(() => {
      if (G.gen !== gen) { clearInterval(iv); rej(ABORT); } else if (gnow() >= end) { clearInterval(iv); res(); }
    }, step);
  });
}
// Runs fn(dtSeconds, elapsedMs) about 25 times a second for ms of game time. Return true to stop early.
function tick(ms, fn) {
  const gen = G.gen, start = gnow();
  let last = start;
  return new Promise((res, rej) => {
    const iv = setInterval(() => {
      if (G.gen !== gen) { clearInterval(iv); return rej(ABORT); }
      const n = gnow(), dt = (n - last) / 1000 / SPEED, el = (n - start) / SPEED; last = n;
      let stop = false;
      if (dt > 0) { try { stop = fn(dt, Math.min(el, ms)) === true; } catch (e) { clearInterval(iv); return rej(e); } }
      if (stop || el >= ms) { clearInterval(iv); res(); }
    }, 40);
  });
}

// ---------------------------------------------------------------- players
const charOf = (p) => C.CHARACTERS.find((c) => c.id === p.char) || null;
const freshStats = () => ({ mgCoins: 0, reds: 0, walked: 0, events: 0 });
function makePlayer(name, extra) {
  return { id: newId(), name, char: null, coins: 10, soups: 0, pos: 0, bot: false, conn: null, connected: false, dcAt: 0, view: null, pending: null, ready: false, lastHeckle: 0, stats: freshStats(), ...extra };
}
function placeOf(p) {
  return 1 + G.players.filter((q) => q.soups > p.soups || (q.soups === p.soups && q.coins > p.coins)).length;
}
function isVip(p) { const f = G.players.find((q) => q.connected && !q.bot); return !!f && f.id === p.id; }
function publicPlayer(p) {
  return { id: p.id, name: p.name, char: p.char, coins: p.coins, soups: p.soups, pos: p.pos, bot: p.bot, connected: p.connected || p.bot, place: placeOf(p), ready: !!p.ready, asking: !!p.pending };
}
function me(p) {
  const c = charOf(p);
  return { id: p.id, name: p.name, char: p.char, color: c ? c.color : '#888', coins: p.coins, soups: p.soups, place: placeOf(p), vip: isVip(p) };
}

// What the TV renderer reads every frame.
export function state() {
  return {
    phase: G.phase, code: G.code, pin: G.pin, net: G.net, local: LOCAL,
    players: G.players.map(publicPlayer), board: BOARD, turn: G.turn, maxTurns: G.maxTurns,
    cur: G.cur, dice: G.dice, diceSpin: G.diceSpin, soupIdx: G.soupIdx, say: G.sayText, sayId: G.sayId, frenzy: G.frenzy,
    mg: G.mg, awards: G.awards, characters: C.CHARACTERS, soupCost: SOUP_COST, paused: G.paused, resumeLeft: G.resumeLeft,
    maxPlayers: MAX_PLAYERS,
  };
}

function sfx(name) { H.onEvent({ kind: 'sfx', name }); }
function pop(p, text, color) { H.onEvent({ kind: 'pop', pid: p.id, text, color }); }
function say(text) { G.sayText = text; G.sayId++; touch(); }

function sendView(p) {
  if (!p.conn || !p.view) return;
  const v = p.pending && p.view.token === p.pending.token ? { ...p.view, duration: p.pending.left() } : p.view;
  p.conn.send({ type: 'view', view: v, me: me(p), paused: G.paused });
}
function setView(p, view) { p.view = view; sendView(p); }
function waitView(msg) { return { screen: 'wait', msg: msg || pick(C.WAIT_LINES), hk: G.phase !== 'lobby' ? C.HECKLES : null }; }

function addCoins(p, n, why) {
  const before = p.coins;
  p.coins = Math.max(0, p.coins + n);
  const d = p.coins - before;
  if (why === 'mg') p.stats.mgCoins += Math.max(0, d);
  if (d !== 0) pop(p, (d > 0 ? '+' : '') + d, d > 0 ? '#ffd23f' : '#ff5a4a');
  sendView(p); touch();
  return d;
}

// ---------------------------------------------------------------- asking phones for input
function autoAnswer(view, getDef) {
  if (view.screen === 'choice' && view.options && view.options.length) return pick(view.options).id;
  if (view.screen === 'text') return pick(C.BOT_QUIPS);
  if (view.screen === 'button') return true;
  return getDef();
}
// Ask one player for input. Resolves with their answer, or the default when time runs out.
// Bots answer by themselves. bot() may return { delay, value } to control how.
function ask(p, view, timeoutMs, def, bot) {
  return new Promise((resolve, reject) => {
    const gen = G.gen, token = ++SEQ;
    const getDef = () => (typeof def === 'function' ? def() : def);
    let end = gnow() + timeoutMs * SPEED, last = gnow(), done = false, botAt = null, botVal;
    const entry = { p, token, left: () => Math.max(0, end - gnow()), fin, getDef };
    function stop() { done = true; clearInterval(iv); pendings.delete(entry); if (p.pending === entry) p.pending = null; }
    function fin(v) { if (done) return; stop(); p.view = waitView(); sendView(p); touch(); resolve(v); }
    const iv = setInterval(() => {
      if (done) return;
      if (G.gen !== gen) { stop(); return reject(ABORT); }
      const n = gnow(), dt = n - last; last = n;
      if (p.bot) {
        if (botAt == null) {
          const b = (bot && bot()) || {};
          botAt = n + (b.delay != null ? b.delay : 600 + Math.random() * 1400) * SPEED;
          botVal = 'value' in b ? b.value : autoAnswer(view, getDef);
        }
        if (n >= botAt) return fin(botVal);
      } else { botAt = null; if (!p.connected) end -= dt * 3; } // absent players time out 4x faster
      if (n >= end) fin(getDef());
    }, 40);
    p.pending = entry; pendings.add(entry);
    p.view = { ...view, token };
    sendView(p); touch();
  });
}

// ---------------------------------------------------------------- saving
function snapshot() {
  return JSON.stringify({
    v: 2, t: Date.now(), code: G.code, pin: G.pin,
    phase: G.phase === 'lobby' ? 'lobby' : 'game',
    players: G.players.map((p) => ({ id: p.id, name: p.name, char: p.char, coins: p.coins, soups: p.soups, pos: p.pos, bot: p.bot, stats: p.stats })),
    turn: G.turn, maxTurns: G.maxTurns, step: G.step, soupIdx: G.soupIdx, frenzy: G.frenzy, bag: G.bag, forcedMg: G.forcedMg,
  });
}
function persist(s) { try { localStorage.setItem(SAVE_KEY, s); } catch (e) {} }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.v === 2 ? s : null; } catch (e) { return null; } }
function checkpoint() {
  const s = snapshot();
  G.history.push(s); if (G.history.length > 40) G.history.shift();
  persist(s);
}
// Admin edits are made mid-step. Write them into the newest checkpoint too,
// so a TV refresh, a redo or an undo-then-redo does not quietly lose them.
function patchSave(pid, fields) {
  if (!G.history.length) return;
  try {
    const snap = JSON.parse(G.history[G.history.length - 1]);
    const sp = snap.players.find((q) => q.id === pid);
    if (!sp) return;
    Object.assign(sp, fields);
    const str = JSON.stringify(snap);
    G.history[G.history.length - 1] = str; persist(str);
  } catch (e) {}
}
function restore(snap) {
  interrupt();
  applySnapshot(JSON.parse(snap));
  for (const p of G.players) setView(p, waitView('Hang on. The show is being fixed.'));
}
function applySnapshot(s) {
  const old = new Map(G.players.map((p) => [p.id, p]));
  G.code = s.code; G.pin = s.pin;
  G.players = s.players.map((sp) => {
    const data = { ...sp, stats: { ...freshStats(), ...sp.stats } };
    const o = old.get(sp.id);
    if (o) { Object.assign(o, data, { pending: null, ready: false }); return o; } // keep the object: live connections point at it
    return makePlayer(sp.name, { ...data, dcAt: Date.now() });
  });
  G.turn = s.turn; G.maxTurns = s.maxTurns; G.step = s.step; G.soupIdx = s.soupIdx; G.frenzy = s.frenzy; G.bag = s.bag || []; G.forcedMg = s.forcedMg || null;
}

let touchTimer = null;
function touch() {
  if (touchTimer) return;
  touchTimer = setTimeout(() => {
    touchTimer = null;
    if (G.phase === 'lobby') persist(snapshot());
    if (admins.size) { const s = adminState(); for (const a of admins) a.send(s); }
  }, 120);
}

// ---------------------------------------------------------------- room + connections
export function boot(hooks) {
  H = hooks;
  const save = params.has('fresh') ? null : loadSave();
  if (save && Date.now() - save.t < 12 * 3600e3 && (!LOCAL || save.code === LOCAL_CODE)) {
    applySnapshot(save);
    if (save.phase === 'lobby') { G.phase = 'lobby'; say('We are back. Did anybody see that? No? Good.'); }
    else { G.phase = 'resume'; G.resumeLeft = 10; resumeCountdown(); }
  } else newRoom();
  openRoom(false);
  setInterval(lobbyJanitor, 4000);
}
function newRoom() {
  G.code = LOCAL ? LOCAL_CODE : makeCode();
  G.pin = params.get('pin') || String(1000 + rand(9000));
  G.players = []; G.phase = 'lobby'; G.step = null; G.history = []; G.turn = 0; G.mg = null; G.awards = []; G.frenzy = false;
  say('Grab your phone and join the show!');
  persist(snapshot());
}
function openRoom(fresh) {
  if (room) room.close();
  room = hostRoom(G.code, {
    onConn,
    onStatus: (s) => {
      if (s === 'taken') {
        // Somebody else on Earth has this code right now. Roll a new one.
        G.code = makeCode(); persist(snapshot()); openRoom(true); return;
      }
      G.net = s; touch();
    },
  });
}
function resumeCountdown() {
  const iv = setInterval(() => {
    if (G.phase !== 'resume') return clearInterval(iv);
    G.resumeLeft -= 0.25;
    if (G.resumeLeft <= 0) { clearInterval(iv); resumeGame(); }
  }, 250);
}
function resumeGame() {
  if (G.phase !== 'resume') return;
  G.phase = 'board';
  for (const p of G.players) setView(p, waitView('We are back! Eyes on the TV.'));
  say('Sorry about that. Somebody tripped over a cable. Where were we?');
  runLoop();
}
function lobbyJanitor() {
  if (G.phase !== 'lobby') return;
  const before = G.players.length, now = Date.now();
  G.players = G.players.filter((p) => p.bot || p.connected || now - p.dcAt < 30000);
  if (G.players.length !== before) refreshLobbyViews();
}

function onConn(conn) {
  let role = null;
  conn.player = null;
  const attach = (p) => {
    if (p.conn && p.conn !== conn) { p.conn.player = null; p.conn.close(); } // the same phone coming back on a new connection
    p.conn = conn; p.connected = true; p.bot = false; p.via = conn.via || 'local'; conn.player = p;
    conn.send({ type: 'joined', pid: p.id, code: G.code });
    if (!p.view) p.view = waitView();
    sendView(p); touch();
    if (G.phase === 'lobby') refreshLobbyViews();
  };
  conn.onmsg = (m) => {
    if (!m || typeof m !== 'object') return;
    if (m.type === 'hello' && m.role === 'admin') {
      if (String(m.pin) === String(G.pin) || (LOCAL && m.pin === 'local')) { role = 'admin'; admins.add(conn); conn.send({ type: 'admin_ok' }); conn.send(adminState()); }
      else conn.send({ type: 'admin_bad' });
      return;
    }
    if (role === 'admin') { if (m.type === 'admin') { try { adminCmd(m); } catch (e) { console.error('admin command failed', e); } touch(); } return; }
    if (m.type === 'hello' && m.role === 'phone') {
      role = 'phone';
      const p = m.pid && G.players.find((q) => q.id === m.pid);
      if (p) attach(p); else conn.send({ type: 'need_join', inProgress: G.phase !== 'lobby' });
      return;
    }
    if (role !== 'phone') return;
    if (m.type === 'join' && !conn.player) {
      let name = clean(m.name, 12).toUpperCase() || 'NO NAME';
      if (G.phase !== 'lobby') {
        // Mid-game you can only take back an empty seat (yours, or a bot the admin named for you).
        const seat = G.players.find((q) => q.name === name && (q.bot || !q.connected));
        if (seat) return attach(seat);
        return conn.send({ type: 'need_join', inProgress: true });
      }
      if (G.players.length >= MAX_PLAYERS) return conn.send({ type: 'error', msg: 'Room is full (8 max). Heckle from the couch.' });
      if (G.players.some((q) => q.name === name)) name = (name.slice(0, 10) + ' ' + (G.players.length + 1)).slice(0, 12);
      const p = makePlayer(name);
      G.players.push(p);
      sfx('join');
      attach(p);
      return;
    }
    if (conn.player) handlePhone(conn.player, m);
  };
  conn.onclose = () => {
    admins.delete(conn);
    const p = conn.player;
    if (p && p.conn === conn) {
      p.conn = null; p.connected = false; p.dcAt = Date.now(); touch();
      if (G.phase === 'lobby') refreshLobbyViews();
    }
  };
}

function handlePhone(p, m) {
  if (m.type === 'heckle') {
    const now = Date.now();
    if (G.phase !== 'lobby' && now - p.lastHeckle > 1200 && C.HECKLES[m.i]) { p.lastHeckle = now; H.onEvent({ kind: 'heckle', pid: p.id, text: C.HECKLES[m.i] }); }
    return;
  }
  if (G.paused) return;
  if (m.type === 'input') { if (p.pending && m.token === p.pending.token) p.pending.fin(m.value); return; }
  if (m.type === 'tap' || m.type === 'score') { if (G.mgInput) G.mgInput(p, m); return; }
  if (G.phase === 'lobby') {
    if (m.type === 'pickchar') {
      if (m.char === null) p.char = null;
      else {
        const c = C.CHARACTERS.find((x) => x.id === m.char);
        if (c && !G.players.some((q) => q !== p && q.char === c.id)) { p.char = c.id; sfx('pick'); }
      }
      refreshLobbyViews();
    }
    if (isVip(p)) {
      if (m.type === 'start') startGame(m.turns);
      if (m.type === 'addbot') addBot();
      if (m.type === 'rmbot') removeBot();
    }
  }
  if (G.phase === 'end' && m.type === 'again' && isVip(p)) backToLobby();
}

function refreshLobbyViews() {
  if (G.phase !== 'lobby') return;
  const allPicked = G.players.length > 0 && G.players.every((q) => q.char);
  for (const p of G.players) {
    if (p.bot) continue;
    if (!p.char) p.view = { screen: 'pickchar', chars: C.CHARACTERS.map((c) => ({ id: c.id, name: c.name, color: c.color, taken: G.players.some((q) => q !== p && q.char === c.id) })) };
    else if (isVip(p)) p.view = { screen: 'vip', count: G.players.length, bots: G.players.filter((q) => q.bot).length, allPicked, max: MAX_PLAYERS };
    else p.view = { ...waitView('You are in! The VIP starts the game when everyone is here.'), canRepick: true };
    sendView(p);
  }
  touch();
}

function addBot() {
  if (G.players.length >= MAX_PLAYERS) return null;
  const freeChar = shuffle(C.CHARACTERS).find((c) => !G.players.some((q) => q.char === c.id));
  const name = C.BOT_NAMES.find((n) => !G.players.some((q) => q.name === n)) || 'BOT ' + (G.players.length + 1);
  const p = makePlayer(name, { bot: true, char: freeChar ? freeChar.id : null });
  G.players.push(p); sfx('join');
  if (G.phase === 'lobby') refreshLobbyViews();
  touch();
  return p;
}
function removeBot() {
  const i = G.players.map((p) => p.bot).lastIndexOf(true);
  if (i >= 0) { G.players.splice(i, 1); refreshLobbyViews(); }
}

// Keyboard shortcuts on the TV.
export function key(k) {
  if (G.phase === 'resume') { if (k === 'enter') { G.resumeLeft = 0; resumeGame(); } if (k === 'n') { localStorage.removeItem(SAVE_KEY); newRoom(); openRoom(true); } return; }
  if (k === 'space' && G.phase !== 'lobby') setPaused(!G.paused);
  if (G.phase === 'lobby') { if (k === 'enter') startGame(10); if (k === 'b') addBot(); if (k === 'x') removeBot(); }
  if (G.phase === 'end' && k === 'r') backToLobby();
}

function setPaused(on) {
  if (on === G.paused) return;
  if (on) { pausedAt = Date.now(); G.paused = true; } else { pausedTotal += Date.now() - pausedAt; G.paused = false; }
  for (const p of G.players) if (p.conn) p.conn.send({ type: 'paused', on });
  if (!on) for (const p of G.players) sendView(p); // fresh timers
  touch();
}

// ---------------------------------------------------------------- game loop
function startGame(turns) {
  if (G.phase !== 'lobby' || !G.players.length || !G.players.every((q) => q.char)) return;
  G.maxTurns = [5, 10, 15].includes(turns) ? turns : 10;
  for (const p of G.players) { p.coins = 10; p.soups = 0; p.pos = 0; p.stats = freshStats(); }
  G.players = shuffle(G.players); // random turn order
  G.soupIdx = 8 + rand(N - 10);
  G.bag = []; G.turn = 0; G.frenzy = false; G.history = []; G.awards = [];
  G.step = { kind: 'intro' };
  G.phase = 'intro';
  for (const p of G.players) setView(p, waitView('Game starting! Eyes on the TV.'));
  runLoop();
}

function nextStep(st) {
  if (st.kind === 'intro') return { kind: 'turn', turn: 1, i: 0 };
  if (st.kind === 'turn') return st.i + 1 < G.players.length ? { kind: 'turn', turn: st.turn, i: st.i + 1 } : { kind: 'mg', turn: st.turn };
  if (st.kind === 'mg') return st.turn < G.maxTurns ? { kind: 'turn', turn: st.turn + 1, i: 0 } : { kind: 'awards' };
  if (st.kind === 'awards') return { kind: 'end' };
  return st;
}

let crashKey = '', crashCount = 0;
async function runLoop() {
  const gen = G.gen;
  try {
    for (;;) {
      if (!G.players.length) return backToLobby();
      checkpoint();
      const st = G.step;
      G.cur = -1; G.dice = null; G.diceSpin = false;
      if (st.kind === 'intro') {
        G.phase = 'intro';
        for (const line of C.INTRO_LINES) { say(line); await sleep(3600); }
        say(C.ORDER_LINE); await sleep(3000);
      } else if (st.kind === 'turn') {
        G.turn = st.turn; G.phase = 'board'; G.mg = null;
        if (st.i >= G.players.length) { G.step = { kind: 'mg', turn: st.turn }; continue; }
        if (st.i === 0 && !G.frenzy && G.maxTurns >= 5 && st.turn === G.maxTurns - 2) await frenzyIntro();
        G.cur = st.i; touch();
        await playerTurn(G.players[st.i]);
      } else if (st.kind === 'mg') {
        G.turn = st.turn;
        await runMinigame();
      } else if (st.kind === 'awards') {
        G.turn = G.maxTurns;
        await runAwards();
      } else if (st.kind === 'end') {
        showEnd();
        return;
      }
      G.step = nextStep(st);
    }
  } catch (e) {
    if (e === ABORT || G.gen !== gen) return;
    console.error('game step crashed', e);
    const k = JSON.stringify(G.step);
    crashCount = k === crashKey ? crashCount + 1 : 1; crashKey = k;
    say('Something broke backstage. One moment. Nobody panic.');
    setTimeout(() => {
      if (G.gen !== gen) return;
      interrupt();
      if (crashCount >= 2) G.step = nextStep(G.step); // the same step broke twice, so skip it
      runLoop();
    }, 2500);
  }
}

// Stops whatever the loop is doing. Call runLoop() afterwards to carry on from G.step.
function interrupt() {
  G.gen++; G.mgInput = null; G.mg = null; G.dice = null; G.diceSpin = false; G.cur = -1;
  pendings.clear();
  for (const p of G.players) { p.pending = null; p.ready = false; setView(p, waitView('Hang on. The show is being fixed.')); }
}

async function frenzyIntro() {
  G.frenzy = true; sfx('frenzy');
  say('LAST THREE TURNS! Blue and red spaces are now DOUBLED. I love drama.');
  await sleep(3800);
  if (G.players.length > 1) {
    const last = G.players.slice().sort((a, b) => placeOf(b) - placeOf(a))[0];
    say(`Pity coins! ${last.name} is in last place, so they get 10 coins. I am not a monster.`);
    addCoins(last, 10); sfx('coin'); await sleep(3200);
  }
}

async function playerTurn(p) {
  G.dice = null; G.diceSpin = true;
  say(fmt(pick(C.TURN_LINES), p)); sfx('turn');
  await ask(p, { screen: 'button', label: 'ROLL!', sub: 'Smack it.', big: true, vibrate: true }, 25000, 'auto');
  const roll = 1 + rand(10);
  G.diceSpin = false; G.dice = roll; sfx('dice');
  await sleep(900);
  await move(p, roll);
  await landOn(p);
  G.dice = null;
  await sleep(500);
}

async function move(p, steps) {
  for (let s = 0; s < steps; s++) {
    p.pos = (p.pos + 1) % N; p.stats.walked++;
    G.dice = steps - s - 1; sfx('step');
    await sleep(270);
    if (p.pos === G.soupIdx) await soupStop(p);
  }
}

async function soupStop(p) {
  if (p.coins < SOUP_COST) { say(fmt(pick(C.NO_SOUP_MONEY), p)); sfx('sad'); await sleep(2200); return; }
  const canTwo = p.coins >= SOUP_COST * 2;
  say(`${p.name} found the GOLDEN SOUP. ${SOUP_COST} coins each.${canTwo ? ' Rich enough for two!' : ''}`);
  const options = [{ id: '1', label: `BUY 1 SOUP (${SOUP_COST})` }];
  if (canTwo) options.push({ id: '2', label: `BUY 2 SOUPS (${SOUP_COST * 2})` });
  options.push({ id: 'no', label: 'No thanks' });
  const v = await ask(p, { screen: 'choice', prompt: 'The Golden Soup! How many?', options, vibrate: true }, 15000, '1', () => ({ value: canTwo ? '2' : '1' }));
  if (v === '1' || v === '2') {
    const k = v === '2' && canTwo ? 2 : 1;
    addCoins(p, -SOUP_COST * k); p.soups += k; sfx('soup'); pop(p, `+${k} SOUP`, '#ffe08a');
    say(k === 2 ? `${p.name} bought TWO soups. Double soup. I am speechless.` : fmt(pick(C.SOUP_GET), p)); await sleep(2600);
    moveSoup(); say('The soup has wandered off to a new spot. Soup does that.'); await sleep(2200);
  } else { say(fmt(pick(C.SOUP_SKIP), p)); await sleep(2000); }
}
function moveSoup() {
  const occupied = new Set(G.players.map((q) => q.pos));
  let idx, tries = 0;
  do { idx = 1 + rand(N - 1); tries++; } while ((Math.abs(idx - G.soupIdx) < 6 || occupied.has(idx)) && tries < 50);
  G.soupIdx = idx; sfx('whoosh');
}

async function landOn(p) {
  const t = BOARD[p.pos];
  const mult = G.frenzy ? 2 : 1;
  if (t === 'B' || t === 'S') { const n = 3 * mult; addCoins(p, n); sfx('coin'); say(fmt(pick(C.BLUE_LINES), { n })); await sleep(1800); }
  else if (t === 'R') { const n = 3 * mult; p.stats.reds++; addCoins(p, -n); sfx('bad'); say(fmt(pick(C.RED_LINES), { n })); await sleep(1800); }
  else if (t === 'Q') { p.stats.events++; await randomEvent(p); }
  else if (t === 'Z') { p.stats.events++; await zimblortDeal(p); }
}

const EVENTS = [
  { w: 3, run: async (p) => { say(`Tax audit! The show takes 5 coins from ${p.name} for "paperwork".`); addCoins(p, -5); sfx('bad'); } },
  { w: 3, run: async (p) => { say(`${p.name} found a coupon for 10 free coins. We honor all coupons.`); addCoins(p, 10); sfx('coin'); } },
  { w: 2, run: async (p) => {
    const others = G.players.filter((q) => q !== p);
    if (!others.length) { say('Swap places with... nobody. You are alone. I am sorry.'); return; }
    const o = pick(others); const tmp = p.pos; p.pos = o.pos; o.pos = tmp; sfx('whoosh');
    say(`SWAP! ${p.name} and ${o.name} switch places. No take-backs.`);
  } },
  { w: 2, run: async (p) => {
    say(`Charity event! Everyone gives ${p.name} 2 coins whether they like it or not.`);
    for (const q of G.players) if (q !== p) { const d = -addCoins(q, -2); addCoins(p, d); }
    sfx('coin');
  } },
  { w: 2, run: async (p) => {
    const last = G.players.filter((q) => q !== p).sort((a, b) => placeOf(b) - placeOf(a))[0];
    if (!last) { say('You feel generous, but there is nobody to give coins to. Weird vibe.'); return; }
    say(`${p.name} feels generous and gives 5 coins to ${last.name}. ${p.name} did not choose this.`);
    const d = -addCoins(p, -5); addCoins(last, d); sfx('coin');
  } },
  { w: 2, run: async () => { moveSoup(); say('A loud noise scared the soup. It ran away to a new spot.'); } },
  { w: 2, run: async (p) => {
    say(`${p.name} gets to roll AGAIN. Blessed. Or cursed. Mostly blessed.`); await sleep(1500);
    G.diceSpin = true; G.dice = null;
    await ask(p, { screen: 'button', label: 'ROLL AGAIN!', sub: 'Bonus roll', big: true, vibrate: true }, 20000, 'auto');
    const r = 1 + rand(6); G.diceSpin = false; G.dice = r; sfx('dice'); await sleep(800);
    await move(p, r); await landOn(p); return 'nested';
  } },
  { w: 2, run: async () => { say('Coin shower! Everybody gets 3 coins. I am in a good mood.'); for (const q of G.players) addCoins(q, 3); sfx('coin'); } },
  { w: 1, run: async (p) => {
    const rich = G.players.slice().sort((a, b) => b.coins - a.coins)[0];
    if (rich === p) { say(`${p.name} would trade coins with the richest player, but that is ${p.name}. Nothing happens. Boring.`); return; }
    const a = p.coins, b = rich.coins; addCoins(p, b - a); addCoins(rich, a - b); sfx('whoosh');
    say(`ROBIN HOOD MODE! ${p.name} swaps coin totals with ${rich.name}. Chaos reigns.`);
  } },
  { w: 1, run: async (p) => {
    say(`${p.name} has been teleported to the soup. I call this a "soup-portunity".`);
    await sleep(1600); p.pos = G.soupIdx; sfx('whoosh'); await sleep(700); await soupStop(p); return 'nested';
  } },
];
async function randomEvent(p) {
  sfx('event');
  say(`${p.name} landed on a ? space. Let's see what fate has cooked up.`);
  await sleep(1700);
  const total = EVENTS.reduce((s, e) => s + e.w, 0);
  let r = Math.random() * total, ev = EVENTS[0];
  for (const e of EVENTS) { r -= e.w; if (r <= 0) { ev = e; break; } }
  const res = await ev.run(p);
  if (res !== 'nested') await sleep(2800);
}

async function zimblortDeal(p) {
  sfx('event');
  say(`${p.name} bumped into Zimblort. He is selling deals out of a trench coat.`);
  await sleep(1500);
  const v = await ask(p, {
    screen: 'choice', prompt: 'Zimblort whispers a deal:', vibrate: true,
    options: [{ id: 'safe', label: 'SAFE: +4 coins' }, { id: 'risky', label: 'RISKY: 50/50 for +15 or -10' }],
  }, 15000, 'safe');
  if (v === 'risky') {
    say(`${p.name} chose RISKY. Zimblort flips a suspicious coin...`); sfx('drum'); await sleep(2200);
    if (Math.random() < 0.5) { addCoins(p, 15); sfx('coin'); say('HEADS! +15 coins. Zimblort is furious. He is also happy for you.'); }
    else { addCoins(p, -10); sfx('bad'); say('TAILS. -10 coins. Gambling is bad, kids.'); }
  } else { addCoins(p, 4); sfx('coin'); say(`${p.name} played it safe. +4 coins. Zimblort yawns.`); }
  await sleep(2600);
}

// ---------------------------------------------------------------- minigames
const RANK_PAY = [10, 6, 3, 1];
function payByRank(scores, higherBetter = true) {
  const ids = Object.keys(scores);
  const val = (id) => (higherBetter ? scores[id] : -scores[id]);
  const deltas = {};
  for (const id of ids) {
    const rank = ids.filter((o) => val(o) > val(id)).length;
    deltas[id] = RANK_PAY[Math.min(rank, RANK_PAY.length - 1)];
  }
  return { deltas };
}
const labelsOf = (fn) => Object.fromEntries(G.players.map((p) => [p.id, fn(p)]));

const MINIGAMES = [
  {
    id: 'mash', name: 'MASHTERPIECE', tag: 'SKILL', color: '#e8553a',
    desc: ['Tap the button as fast as you can.', 'Most taps in 8 seconds wins.', 'Your thumb has trained for this.'],
    async run(d) {
      const ps = G.players, rate = {}, acc = {};
      d.taps = {}; d.duration = 8000; d.left = 8000;
      for (const p of ps) { d.taps[p.id] = 0; rate[p.id] = 5 + Math.random() * 4.5; acc[p.id] = 0; }
      let live = true;
      G.mgInput = (p, m) => { if (m.type === 'tap' && live) d.taps[p.id]++; };
      for (const p of ps) setView(p, { screen: 'mash', label: 'MASH!', duration: 8000 * SPEED });
      await tick(8000, (dt, el) => {
        d.left = 8000 - el;
        for (const p of ps) if (p.bot) { acc[p.id] += rate[p.id] * dt; const k = Math.floor(acc[p.id]); acc[p.id] -= k; d.taps[p.id] += k; }
      });
      d.left = 0;
      await sleep(250); live = false; G.mgInput = null;
      for (const p of ps) setView(p, waitView('Thumb status: destroyed.'));
      return { ...payByRank(d.taps, true), labels: labelsOf((p) => d.taps[p.id] + ' taps') };
    },
  },
  {
    id: 'waiting', name: 'THE WAITING GAME', tag: 'SKILL', color: '#3f7fd1',
    desc: ['A timer starts. Then it disappears.', 'Tap STOP when you think exactly 10.00 seconds have passed.', 'Closest wins. Counting out loud is allowed. Bring shame.'],
    async run(d) {
      d.start = gnow(); d.hideAfter = 3000; d.target = 10000; d.stops = {}; d.revealed = false;
      const vals = await Promise.all(G.players.map((p) => ask(p, { screen: 'button', label: 'STOP', sub: 'Tap at exactly 10.00 seconds', big: true }, 20000, null,
        () => ({ delay: Math.max(4000, 10000 + gauss() * 1300), value: true })).then((v) => {
        const t = v === null ? 20000 : (gnow() - d.start) / SPEED; d.stops[p.id] = t; return t;
      })));
      d.revealed = true;
      const scores = {}; G.players.forEach((p, i) => { scores[p.id] = Math.abs(vals[i] - 10000); });
      await sleep(2500);
      return { ...payByRank(scores, false), labels: labelsOf((p) => (d.stops[p.id] / 1000).toFixed(2) + 's') };
    },
  },
  {
    id: 'quickdraw', name: 'QUICK DRAW', tag: 'REFLEX', color: '#c9802a',
    desc: ['Wait for the TV to say DRAW.', 'First to tap wins the round. Tap early and you are out for that round.', 'Three rounds. Cowboy hats optional.'],
    async run(d) {
      const ps = G.players;
      d.points = {}; for (const p of ps) d.points[p.id] = 0;
      for (let r = 1; r <= 3; r++) {
        d.round = r; d.state = 'wait'; d.winner = null; d.fouls = []; d.reaction = 0;
        const fouled = new Set();
        const tapBy = (p) => {
          if (d.state === 'wait') { if (!fouled.has(p.id)) { fouled.add(p.id); d.fouls = [...fouled]; setView(p, waitView('TOO EARLY. Shameful.')); sfx('bad'); } }
          else if (d.state === 'draw' && !fouled.has(p.id) && !d.winner) { d.winner = p.id; d.reaction = Math.round((gnow() - d.drawAt) / SPEED); }
        };
        for (const p of ps) setView(p, { screen: 'tap', label: 'WAIT...', color: '#7a4a2a' });
        G.mgInput = (p, m) => { if (m.type === 'tap') tapBy(p); };
        const waitMs = 1800 + Math.random() * 3500;
        const botFoul = {}; for (const p of ps) if (p.bot && Math.random() < 0.08) botFoul[p.id] = Math.random() * waitMs;
        await tick(waitMs, (dt, el) => { for (const p of ps) if (botFoul[p.id] != null && el >= botFoul[p.id]) { delete botFoul[p.id]; tapBy(p); } });
        d.state = 'draw'; d.drawAt = gnow(); sfx('draw');
        for (const p of ps) if (!fouled.has(p.id)) setView(p, { screen: 'tap', label: 'TAP!!!', color: '#2faa4a' });
        const bots = ps.filter((p) => p.bot).map((p) => ({ p, at: 230 + Math.random() * 420 })).sort((a, b) => a.at - b.at);
        await tick(3000, (dt, el) => { for (const b of bots) if (!d.winner && el >= b.at) tapBy(b.p); return !!d.winner; });
        G.mgInput = null; d.state = 'done';
        if (d.winner) { d.points[d.winner]++; sfx('coin'); }
        for (const p of ps) setView(p, waitView(d.winner === p.id ? 'You won the round!' : 'Next round soon...'));
        await sleep(2400);
      }
      return { ...payByRank(d.points, true), labels: labelsOf((p) => d.points[p.id] + (d.points[p.id] === 1 ? ' win' : ' wins')) };
    },
  },
  {
    id: 'boxes', name: 'PICK A BOX', tag: 'LUCK', color: '#8a5bd1',
    desc: ['Pick a box on your phone.', 'Some have coins. One has a bomb.', 'Boxes are copied, so friends can pick the same one. We own a 3D printer.'],
    async run(d) {
      const n = Math.max(4, Math.min(6, G.players.length + 1));
      const pool = shuffle([12, 6, -6, 3, 0, 1]).slice(0, n);
      if (!pool.includes(-6)) pool[0] = -6;
      if (!pool.includes(12)) pool[1] = 12;
      d.count = n; d.values = null; d.picks = {}; d.open = [];
      const opts = Array.from({ length: n }, (_, i) => ({ id: String(i), label: 'BOX ' + (i + 1) }));
      await Promise.all(G.players.map((p) => ask(p, { screen: 'choice', prompt: 'Pick a box!', options: opts, grid: true }, 20000, () => String(rand(n))).then((v) => {
        d.picks[p.id] = Math.max(0, Math.min(n - 1, Number(v) || 0));
      })));
      say('Opening the boxes. I packed them myself. Mostly.');
      d.values = pool;
      for (const i of shuffle([...Array(n).keys()])) { d.open.push(i); sfx(pool[i] < 0 ? 'bomb' : pool[i] > 0 ? 'coin' : 'sad'); await sleep(1100); }
      await sleep(1200);
      const deltas = {}; for (const p of G.players) deltas[p.id] = pool[d.picks[p.id]];
      return { deltas, labels: labelsOf((p) => 'Box ' + (d.picks[p.id] + 1)) };
    },
  },
  {
    id: 'greed', name: 'GREED MACHINE', tag: 'MIND GAMES', color: '#2faa6a',
    desc: ['Secretly pick a number from 1 to 10.', 'You get that many coins...', '...unless someone else picks the same number. Then you both get nothing.'],
    async run(d) {
      d.picks = {}; d.revealed = false;
      const opts = Array.from({ length: 10 }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }));
      await Promise.all(G.players.map((p) => ask(p, { screen: 'choice', prompt: 'Pick a number. Be greedy. Or not.', options: opts, grid: true }, 20000, () => String(1 + rand(10))).then((v) => {
        d.picks[p.id] = Math.max(1, Math.min(10, Number(v) || 1));
      })));
      d.revealed = true; sfx('drum'); await sleep(3200);
      const counts = {}; for (const v of Object.values(d.picks)) counts[v] = (counts[v] || 0) + 1;
      const deltas = {}; for (const p of G.players) deltas[p.id] = counts[d.picks[p.id]] === 1 ? d.picks[p.id] : 0;
      return { deltas, labels: labelsOf((p) => 'picked ' + d.picks[p.id] + (counts[d.picks[p.id]] > 1 ? ' (CLASH)' : '')) };
    },
  },
  {
    id: 'quip', name: 'QUIP SOUP', tag: 'FUNNY', color: '#e86fa8',
    desc: ['Answer the prompt on your phone. Be funny.', 'Then everyone votes for their favorite answer.', '3 coins per vote. Most votes gets a bonus.'],
    async run(d) {
      d.prompt = pick(C.QUIP_PROMPTS); d.stage = 'write'; d.answers = null; d.written = 0;
      say(d.prompt + '...');
      const answers = {};
      await Promise.all(G.players.map((p) => ask(p, { screen: 'text', prompt: d.prompt, max: 60 }, 60000, '', () => ({ delay: 2500 + Math.random() * 6000, value: pick(C.BOT_QUIPS) })).then((v) => {
        answers[p.id] = clean(v, 60) || pick(C.EMPTY_QUIP); d.written++;
      })));
      const order = shuffle(G.players.map((p) => p.id));
      d.answers = order.map((id) => ({ text: answers[id] }));
      d.stage = 'vote'; d.votes = order.map(() => 0); d.voted = 0;
      say('Vote for your favorite! You cannot vote for yourself. I checked.');
      if (G.players.length > 1) {
        await Promise.all(G.players.map((p) => {
          const opts = order.map((id, i) => ({ id: String(i), label: d.answers[i].text })).filter((_, i) => order[i] !== p.id);
          return ask(p, { screen: 'choice', prompt: 'Which one is funniest?', options: opts }, 30000, null, () => ({ delay: 1500 + Math.random() * 3000, value: pick(opts).id })).then((v) => {
            const i = Number(v); if (v !== null && order[i] && order[i] !== p.id) d.votes[i]++; d.voted++;
          });
        }));
      }
      d.stage = 'reveal'; d.authors = order; sfx('drum');
      await sleep(4500);
      const max = Math.max(...d.votes);
      const deltas = {}, labels = {};
      order.forEach((id, i) => { deltas[id] = d.votes[i] * 3 + (max > 0 && d.votes[i] === max ? 4 : 0); labels[id] = d.votes[i] + (d.votes[i] === 1 ? ' vote' : ' votes'); });
      return { deltas, labels };
    },
  },
  {
    id: 'janken', name: 'JANKEN GAUNTLET', tag: 'LUCK', color: '#d9463b',
    desc: ['Rock paper scissors against Hosto Mosto.', 'Lose and you are out. Win or tie and you survive.', 'Last ones standing win. The host cheats sometimes. Allegedly.'],
    async run(d) {
      d.alive = G.players.map((p) => p.id); d.round = 0; d.throws = {}; d.zthrow = null; d.out = {};
      const opts = [{ id: 'rock', label: 'ROCK' }, { id: 'paper', label: 'PAPER' }, { id: 'scissors', label: 'SCISSORS' }];
      const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
      const survived = {}; for (const p of G.players) survived[p.id] = 0;
      for (let r = 1; r <= 5 && d.alive.length > 1; r++) {
        d.round = r; d.throws = {}; d.zthrow = null;
        const alive = G.players.filter((p) => d.alive.includes(p.id));
        await Promise.all(alive.map((p) => ask(p, { screen: 'choice', prompt: `Round ${r}: throw!`, options: opts, grid: true }, 12000, () => pick(opts).id).then((v) => {
          d.throws[p.id] = beats[v] ? v : 'rock';
        })));
        d.zthrow = pick(Object.keys(beats)); sfx('drum'); await sleep(1600);
        const losers = alive.filter((p) => beats[d.zthrow] === d.throws[p.id]);
        if (losers.length === alive.length) say('Everyone lost! I feel bad. You all survive this round.');
        else { d.alive = d.alive.filter((id) => !losers.some((l) => l.id === id)); for (const l of losers) d.out[l.id] = r; }
        for (const id of d.alive) survived[id] = r;
        sfx(losers.length ? 'bad' : 'coin');
        await sleep(2600);
      }
      for (const id of d.alive) survived[id] += 1;
      return { ...payByRank(survived, true), labels: labelsOf((p) => (d.alive.includes(p.id) ? 'SURVIVED' : 'out round ' + d.out[p.id])) };
    },
  },
  {
    id: 'math', name: 'CLASH OF CALCULATIONS', tag: 'BRAINS', color: '#3fb0a8',
    desc: ['Five math questions. Answer on your phone.', 'Fastest correct answer gets 3 points, other correct answers get 2.', 'Wrong answers lose a point. Math is brutal.'],
    async run(d) {
      d.points = {}; for (const p of G.players) d.points[p.id] = 0;
      for (let q = 1; q <= 5; q++) {
        const a = 2 + rand(12), b = 2 + rand(12);
        const op = pick(['+', '-', 'x']);
        const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
        const set = new Set([ans]);
        while (set.size < 4) set.add(ans + (rand(2) ? 1 : -1) * (1 + rand(op === 'x' ? 12 : 6)));
        const opts = shuffle([...set]).map((v) => ({ id: String(v), label: String(v) }));
        d.q = q; d.question = `${a} ${op} ${b}`; d.answer = null; d.correct = [];
        const order = [];
        await Promise.all(G.players.map((p) => ask(p, { screen: 'choice', prompt: `${a} ${op} ${b} = ?`, options: opts, grid: true }, 9000, null,
          () => ({ delay: 1500 + Math.random() * 4500, value: Math.random() < 0.7 ? String(ans) : pick(opts).id })).then((v) => {
          if (v !== null) order.push({ id: p.id, ok: Number(v) === ans });
        })));
        let first = true;
        for (const o of order) { if (o.ok) { d.points[o.id] += first ? 3 : 2; d.correct.push(o.id); first = false; } else d.points[o.id] -= 1; }
        d.answer = ans; sfx('coin'); await sleep(1800);
      }
      return { ...payByRank(d.points, true), labels: labelsOf((p) => d.points[p.id] + ' pts') };
    },
  },
  {
    id: 'swat', name: 'SWAT THE ZIMBLORTS', tag: 'SKILL', color: '#4a6fd1',
    desc: ['Little Zimblorts pop up on your phone. Tap them.', 'Do NOT tap the red bombs.', '15 seconds. Zimblort did not agree to this.'],
    async run(d) {
      const ps = G.players, rate = {}, acc = {};
      d.scores = {}; d.duration = 15000; d.left = 15000;
      for (const p of ps) { d.scores[p.id] = 0; rate[p.id] = 0.8 + Math.random() * 0.9; acc[p.id] = 0; }
      G.mgInput = (p, m) => { if (m.type === 'score') d.scores[p.id] = Math.max(-99, Math.min(999, Number(m.value) || 0)); };
      for (const p of ps) setView(p, { screen: 'whack', duration: 15000 * SPEED });
      await tick(15000, (dt, el) => {
        d.left = 15000 - el;
        for (const p of ps) if (p.bot) { acc[p.id] += rate[p.id] * dt; if (acc[p.id] >= 1) { acc[p.id] -= 1; d.scores[p.id] += Math.random() < 0.1 ? -2 : 1; } }
      });
      d.left = 0;
      await sleep(1200); G.mgInput = null;
      for (const p of ps) setView(p, waitView('The Zimblorts will remember this.'));
      return { ...payByRank(d.scores, true), labels: labelsOf((p) => d.scores[p.id] + ' swats') };
    },
  },
];

function nextMinigame() {
  const forced = G.forcedMg || ONLY; G.forcedMg = null;
  if (forced) { const m = MINIGAMES.find((x) => x.id === forced); if (m) return m; }
  if (!G.bag.length) G.bag = shuffle(MINIGAMES.map((m) => m.id));
  const id = G.bag.pop();
  return MINIGAMES.find((m) => m.id === id) || MINIGAMES[0];
}

async function runMinigame() {
  const mg = nextMinigame();
  G.mg = { id: mg.id, name: mg.name, tag: mg.tag, color: mg.color, desc: mg.desc, data: {}, results: null, countdown: null };
  G.phase = 'mg_intro'; for (const p of G.players) p.ready = false;
  sfx('mgstart');
  say(`Minigame time! This one is called ${mg.name}.`);
  await Promise.all(G.players.map((p) => ask(p, { screen: 'button', label: "I'M READY", sub: mg.desc.join(' '), vibrate: true }, 25000, true).then(() => { p.ready = true; })));
  G.phase = 'mg';
  for (let c = 3; c >= 1; c--) { G.mg.countdown = c; sfx('tick'); await sleep(800); }
  G.mg.countdown = 0; sfx('go'); await sleep(500);
  G.mg.countdown = null;
  const { deltas, labels } = await mg.run(G.mg.data);
  G.mgInput = null;
  G.phase = 'mg_results';
  G.mg.results = G.players.map((p) => ({ pid: p.id, delta: deltas[p.id] || 0, label: (labels && labels[p.id]) || '' })).sort((a, b) => b.delta - a.delta);
  say(pick(C.MG_RESULT_LINES));
  await sleep(1200);
  for (const r of G.mg.results) { const p = G.players.find((q) => q.id === r.pid); if (p) addCoins(p, r.delta, 'mg'); }
  sfx('coin');
  await sleep(4500);
  G.mg = null; G.phase = 'board';
}

async function runAwards() {
  G.phase = 'awards'; G.awards = []; G.cur = -1; G.mg = null;
  for (const p of G.players) setView(p, waitView('Bonus soups are being handed out. Fingers crossed.'));
  say("That's the game! But wait. I have BONUS SOUPS to hand out.");
  await sleep(3800);
  const defs = [
    { title: 'MINIGAME STAR', desc: 'Most coins from minigames', stat: 'mgCoins' },
    { title: 'RED SPACE MAGNET', desc: 'Most red spaces. A pity soup.', stat: 'reds' },
    { title: 'MARATHON BLOB', desc: 'Walked the most spaces', stat: 'walked' },
  ];
  for (const a of defs) {
    const max = Math.max(...G.players.map((p) => p.stats[a.stat]));
    const winners = max > 0 ? G.players.filter((p) => p.stats[a.stat] === max) : [];
    G.awards.push({ title: a.title, desc: a.desc, winners: winners.map((p) => p.id), value: max });
    sfx('drum'); await sleep(2200);
    if (winners.length) { for (const w of winners) { w.soups++; pop(w, '+1 SOUP', '#ffe08a'); sendView(w); } sfx('soup'); say(`${a.title}: ${winners.map((w) => w.name).join(' and ')}! +1 soup.`); }
    else say(`${a.title}: nobody. Embarrassing for everyone.`);
    await sleep(3200);
  }
}
function showEnd() {
  G.phase = 'end'; G.cur = -1; G.mg = null;
  const ranked = G.players.slice().sort((a, b) => placeOf(a) - placeOf(b));
  say(`${ranked[0].name} WINS BOARDOM! I am proud and also a little jealous.`);
  sfx('win');
  for (const p of G.players) setView(p, isVip(p) ? { screen: 'again', place: placeOf(p) } : { ...waitView('The VIP can start another round.'), final: placeOf(p) });
  touch();
}

function backToLobby() {
  G.gen++; pendings.clear();
  G.phase = 'lobby'; G.step = null; G.mg = null; G.mgInput = null; G.awards = []; G.turn = 0; G.cur = -1; G.dice = null; G.diceSpin = false; G.frenzy = false; G.history = [];
  if (G.paused) setPaused(false);
  G.players = G.players.filter((p) => p.connected || p.bot);
  for (const p of G.players) { p.coins = 10; p.soups = 0; p.pos = 0; p.stats = freshStats(); p.pending = null; p.ready = false; }
  say('Back in the lobby. Same crew? Pick your blobs and go again.');
  refreshLobbyViews();
  persist(snapshot());
}

// ---------------------------------------------------------------- admin
function adminState() {
  const cur = G.players[G.cur];
  return {
    type: 'admin_state', code: G.code, phase: G.phase, turn: G.turn, maxTurns: G.maxTurns, step: G.step, paused: G.paused, net: G.net,
    players: G.players.map((p) => ({ id: p.id, name: p.name, char: p.char, coins: p.coins, soups: p.soups, pos: p.pos, bot: p.bot, connected: p.connected, via: p.via || '', vip: isVip(p), waiting: !!p.pending })),
    minigames: MINIGAMES.map((m) => ({ id: m.id, name: m.name })), forcedMg: G.forcedMg, boardLen: N, soupIdx: G.soupIdx,
    cur: cur ? cur.id : null, mg: G.mg ? G.mg.name : null, undo: Math.max(0, G.history.length - 1), say: G.sayText,
  };
}
if (LOCAL) window.__admin = (m) => { adminCmd(m); touch(); }; // test hook, debug mode only
const inGame = () => !['lobby', 'resume'].includes(G.phase) && G.step;
function adminCmd(m) {
  const p = m.pid ? G.players.find((q) => q.id === m.pid) : null;
  const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
  switch (m.cmd) {
    case 'pause': setPaused(!!m.on); break;
    case 'skipwait': // answer every open question with its default, right now
      for (const e of [...pendings]) e.fin(e.getDef());
      break;
    case 'skipstep': if (inGame() && G.step.kind !== 'end') { interrupt(); G.step = nextStep(G.step); runLoop(); } break;
    case 'redo': if (inGame() && G.history.length) { const s = G.history.pop(); restore(s); say('Let us try that again. From the top!'); runLoop(); } break;
    case 'undo': if (inGame() && G.history.length > 1) { G.history.pop(); const s = G.history.pop(); restore(s); say('Rewinding the tape. That never happened.'); runLoop(); } break;
    case 'endgame': if (inGame() && G.step.kind !== 'end') { interrupt(); G.step = { kind: 'awards' }; runLoop(); } break;
    case 'lobby': backToLobby(); break;
    case 'start': startGame(Number(m.turns)); break;
    case 'addbot': {
      const b = addBot();
      if (b && G.phase !== 'lobby') { b.view = waitView(); say(`${b.name} has joined the show late. Rude, but fine.`); }
      break;
    }
    case 'nextmg': G.forcedMg = MINIGAMES.some((x) => x.id === m.id) ? m.id : null; break;
    case 'mgnow': if (inGame() && G.step.kind !== 'end') { if (m.id) G.forcedMg = m.id; interrupt(); G.step = { kind: 'mg', turn: Math.max(1, G.turn) }; runLoop(); } break;
    case 'say': if (clean(m.text, 140)) say(clean(m.text, 140)); break;
    case 'set':
      if (!p) break;
      if (m.coins != null) p.coins = num(m.coins, 0, 9999);
      if (m.soups != null) p.soups = num(m.soups, 0, 99);
      if (m.pos != null) p.pos = ((num(m.pos, -999, 999) % N) + N) % N;
      if (m.name != null && clean(m.name, 12)) p.name = clean(m.name, 12).toUpperCase();
      patchSave(p.id, { coins: p.coins, soups: p.soups, pos: p.pos, name: p.name });
      sendView(p);
      break;
    case 'bot': // hand a seat to a bot, or take it back
      if (!p) break;
      p.bot = !p.bot;
      if (!p.bot && !p.conn) p.connected = false;
      patchSave(p.id, { bot: p.bot });
      break;
    case 'kick': {
      if (!p) break;
      const idx = G.players.indexOf(p);
      if (p.conn) { p.conn.player = null; p.conn.send({ type: 'need_join', kicked: true }); p.conn = null; }
      p.connected = false;
      if (G.phase === 'lobby') { G.players.splice(idx, 1); refreshLobbyViews(); break; }
      if (!inGame()) { G.players.splice(idx, 1); break; }
      interrupt();
      G.players.splice(idx, 1);
      if (G.step.kind === 'turn' && idx < G.step.i) G.step = { ...G.step, i: G.step.i - 1 };
      if (!G.players.length) backToLobby(); else runLoop();
      break;
    }
  }
}

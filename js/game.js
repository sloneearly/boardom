// BOARDOM game host. Runs inside the TV browser tab and is the single source of truth.
// Phones and the admin page are thin clients: the host sends each one a "view" to show,
// and they send back inputs.
//
// A game is a list of steps:  intro, then for every turn: roll (everyone at once),
// one move step per player, a minigame. Then bonus soups and the podium.
// The game saves at the start of every step, which is what makes resume, redo and undo work.
import * as C from './content.js?v=12061321';
import { hostRoom, makeCode, LOCAL, LOCAL_CODE } from './net.js?v=12061321';
import * as B from './board.js?v=12061321';
import { MINIGAMES } from './minigames.js?v=12061321';
import { blocked } from './words.js?v=12061321';

const params = new URLSearchParams(location.search);
export const SPEED = Number(params.get('speed')) || 1; // test hook: 0.05 = 20x faster
const ONLY = params.get('only');                       // test hook: always play this minigame
const SAVE_KEY = LOCAL ? 'boardom_save_local' : 'boardom_save';
const SOUP_COST = 20;
const MAX_PLAYERS = 8;
const MAX_ITEMS = 2;
const ABORT = { abort: true };

// ---------------------------------------------------------------- utils
export const rand = (n) => Math.floor(Math.random() * n);
export const pick = (a) => a[rand(a.length)];
export const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.58;
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] !== undefined ? o[k] : ''));
export const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const newId = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

// ---------------------------------------------------------------- state
const freshBoard = () => ({ soups: [], tax: null, gate: null, light: B.LIGHT_START, traps: {}, bank: 0, plan: {}, order: [], bets: {}, seen: [] });
const G = {
  code: '', pin: '', net: 'opening',
  phase: 'lobby', // lobby | resume | intro | roll | board | mg_intro | mg | mg_results | awards | end
  players: [],
  turn: 0, maxTurns: 10, cur: -1,
  step: null,           // where the game loop is: {kind:'intro'|'roll'|'turn'|'mg'|'awards'|'end', turn, i}
  b: freshBoard(),      // everything about the board that changes during a game
  dice: null, junction: null, wheel: null, show: null,
  frenzy: false, bag: [], forcedMg: null,
  sayText: '', sayId: 0, sayAt: 0, sayWho: 'hosto',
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

// Host lines need time to be typed out and read. A sleep that follows a line never ends before that.
// Pass exact = true for timing that must not stretch (animations, minigame clocks).
let sayNeed = 0;
export const CUT_MS = 4800;
const LOBBY_MS = 45000; // the longest a warm-up lasts if somebody never taps READY

// Room settings. The host changes them on the admin page or with keys on the TV. Saved on the TV.
//   hide: keep the room code off the TV.   calm: no screen shake or flashes, on the TV and on phones.
//   talk: what typed text may reach the TV: 'open', 'mod' (hateful words blocked), 'strict' (swearing too), 'off' (no shouts).
//   slow: every question waits longer for an answer (stream delay, slow thumbs).
//   lock: nobody new can join (people already in can still come back).
//   off: minigames that never get picked.
const OPTS_KEY = 'boardom_opts';
export const opts = { hide: false, calm: false, slow: false, lock: false, talk: 'mod', off: [] };
try { Object.assign(opts, JSON.parse(localStorage.getItem(OPTS_KEY)) || {}); } catch (e) {}
if (!Array.isArray(opts.off)) opts.off = [];
export function setOpt(k, v) {
  if (k === 'hide' || k === 'calm' || k === 'slow' || k === 'lock') opts[k] = !!v;
  else if (k === 'talk' && ['open', 'mod', 'strict', 'off'].includes(v)) opts.talk = v;
  else if (k === 'off' && Array.isArray(v)) opts.off = v.filter((id) => MINIGAMES.some((m) => m.id === id)).slice(0, MINIGAMES.length - 3);
  else return;
  try { localStorage.setItem(OPTS_KEY, JSON.stringify(opts)); } catch (e) {}
  if (k === 'calm') for (const p of G.players) sendView(p);
  touch();
}
// Anything typed by a player goes through here before it can show on the TV.
export const safeText = (s, fallback) => (blocked(s, opts.talk === 'off' ? 'mod' : opts.talk) ? fallback : s);
export function sleep(ms, exact) {
  const gen = G.gen;
  let end = gnow() + ms * SPEED;
  if (!exact && G.phase !== 'mg' && sayNeed > end) end = sayNeed;
  const step = Math.min(40, Math.max(8, (ms * SPEED) / 3));
  return new Promise((res, rej) => {
    const iv = setInterval(() => {
      if (G.gen !== gen) { clearInterval(iv); rej(ABORT); } else if (gnow() >= end) { clearInterval(iv); res(); }
    }, step);
  });
}
// Runs fn(dtSeconds, elapsedMs) about 25 times a second for ms of game time. Return true to stop early.
export function tick(ms, fn, every = 40) {
  const gen = G.gen, start = gnow();
  let last = start;
  return new Promise((res, rej) => {
    const iv = setInterval(() => {
      if (G.gen !== gen) { clearInterval(iv); return rej(ABORT); }
      const n = gnow(), dt = (n - last) / 1000 / SPEED, el = (n - start) / SPEED; last = n;
      let stop = false;
      if (dt > 0) { try { stop = fn(dt, Math.min(el, ms)) === true; } catch (e) { clearInterval(iv); return rej(e); } }
      if (stop || el >= ms) { clearInterval(iv); res(); }
    }, every);
  });
}

// ---------------------------------------------------------------- players
const charOf = (p) => C.CHARACTERS.find((c) => c.id === p.char) || null;
const freshStats = () => ({ mgCoins: 0, reds: 0, walked: 0, events: 0 });
function makePlayer(name, extra) {
  return { id: newId(), name, char: null, coins: 10, soups: 0, pos: B.START, items: [], dirty: 0, bot: false, conn: null, connected: false, via: '', dcAt: 0, view: null, pending: null, ready: false, lastHeckle: 0, stats: freshStats(), ...extra };
}
function placeOf(p) {
  return 1 + G.players.filter((q) => q.soups > p.soups || (q.soups === p.soups && q.coins > p.coins)).length;
}
const byId = (id) => G.players.find((p) => p.id === id);
function isVip(p) { const f = G.players.find((q) => q.connected && !q.bot); return !!f && f.id === p.id; }
function publicPlayer(p) {
  const plan = G.b.plan[p.id];
  return {
    id: p.id, name: p.name, char: p.char, coins: p.coins, soups: p.soups, pos: p.pos, items: p.items, bot: p.bot, dirty: p.dirty || 0,
    connected: p.connected || p.bot, place: placeOf(p), ready: !!p.ready, asking: !!p.pending && !p.pending.soft,
    roll: plan && !plan.done ? plan.roll : null,
  };
}
function me(p) {
  const c = charOf(p);
  return { id: p.id, name: p.name, char: p.char, color: c ? c.color : '#888', coins: p.coins, soups: p.soups, place: placeOf(p), vip: isVip(p), items: p.items.map((i) => C.ITEMS[i].name) };
}

// What the TV renderer reads every frame.
export function state() {
  return {
    phase: G.phase, code: G.code, pin: G.pin, net: G.net, local: LOCAL,
    players: G.players.map(publicPlayer), turn: G.turn, maxTurns: G.maxTurns,
    cur: G.cur, dice: G.dice, junction: G.junction, wheel: G.wheel, show: G.show, b: G.b,
    say: G.sayText, sayId: G.sayId, sayAt: G.sayAt, sayWho: G.sayWho, frenzy: G.frenzy,
    mg: G.mg, awards: G.awards, characters: C.CHARACTERS, soupCost: SOUP_COST, paused: G.paused, resumeLeft: G.resumeLeft,
    maxPlayers: MAX_PLAYERS, opts,
  };
}

export function sfx(name) { H.onEvent({ kind: 'sfx', name }); }
function pop(p, text, color) { H.onEvent({ kind: 'pop', pid: p.id, text, color }); }
export function say(text, who) {
  G.sayText = text; G.sayWho = who || 'hosto'; G.sayId++; G.sayAt = gnow();
  sayNeed = text ? gnow() + Math.min(6500, 650 + text.length * 62) * SPEED : 0;
  touch();
}
// Tells the TV to show something off: a banner, the dice, the curtain. No effect on the rules.
export function fx(name, data) { H.onEvent({ kind: 'fx', name, ...(data || {}) }); }

function sendView(p) {
  if (!p.conn || !p.view) return;
  const v = p.pending && p.view.token === p.pending.token ? { ...p.view, duration: p.pending.left() } : p.view;
  p.conn.send({ type: 'view', view: v, me: me(p), paused: G.paused, calm: opts.calm });
}
export function setView(p, view) { p.view = view; sendView(p); }
// A small real-time message for the screen a phone is already showing (no redraw). Used by Blob Ops.
export function cast(p, d) { if (p.conn) p.conn.send({ type: 'mg', d }); }
export function waitView(msg) { return { screen: 'wait', msg: msg || pick(C.WAIT_LINES), hk: G.phase !== 'lobby' ? C.HECKLES : null }; }
const bigView = (text, sub) => ({ screen: 'big', text, sub: sub || '', hk: C.HECKLES });
// Minigames that read raw taps register a handler here. Pass null to stop.
export function onInput(fn) { G.mgInput = fn; }

function addCoins(p, n, why) {
  const before = p.coins;
  p.coins = Math.max(0, p.coins + n);
  const d = p.coins - before;
  if (why === 'mg') p.stats.mgCoins += Math.max(0, d);
  if (d !== 0) pop(p, (d > 0 ? '+' : '') + d, d > 0 ? '#ffd23f' : '#ff5a4a');
  sendView(p); touch();
  return d;
}
// Moves up to n coins from one player to another. Returns how many moved.
function pay(from, to, n) { const d = -addCoins(from, -n); if (to) addCoins(to, d); return d; }
// A Shield eats one bad thing. Returns true if the player was protected.
function shielded(p, what) {
  const i = p.items.indexOf('shield');
  if (i < 0) return false;
  p.items.splice(i, 1); pop(p, 'SHIELD!', '#9ad0ff'); sfx('pick'); sendView(p);
  say(`${p.name}'s Shield blocks ${what}. Money well spent.`);
  return true;
}
function giveItem(p, id) {
  if (p.items.length >= MAX_ITEMS) return false;
  p.items.push(id); pop(p, C.ITEMS[id].name.toUpperCase(), '#9af0e0'); sendView(p); touch();
  return true;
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
export function ask(p, view, timeoutMs, def, bot, soft) {
  return new Promise((resolve, reject) => {
    const gen = G.gen, token = ++SEQ;
    const getDef = () => (typeof def === 'function' ? def() : def);
    if (opts.slow) timeoutMs *= 1.6;
    let end = gnow() + timeoutMs * SPEED, last = gnow(), done = false, botAt = null, botVal;
    const entry = { p, token, soft: !!soft, left: () => Math.max(0, end - gnow()), fin, getDef };
    function stop() { done = true; clearInterval(iv); pendings.delete(entry); }
    function fin(v) {
      if (done) return; stop();
      // Only clear the phone screen if this question is still the one showing.
      if (p.pending === entry) { p.pending = null; if (!view.keep) { p.view = waitView(); sendView(p); } }
      touch(); resolve(v);
    }
    const iv = setInterval(() => {
      if (done) return;
      if (G.gen !== gen) { stop(); if (p.pending === entry) p.pending = null; return reject(ABORT); }
      const n = gnow(), dt = n - last; last = n;
      if (p.bot) {
        if (botAt == null) {
          const b = (bot && bot()) || {};
          botAt = n + (b.delay != null ? b.delay : G.phase === 'board' ? 500 + Math.random() * 700 : 900 + Math.random() * 1300) * SPEED; // bots do not dither on the board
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
    v: 3, t: Date.now(), code: G.code, pin: G.pin,
    phase: G.phase === 'lobby' ? 'lobby' : 'game',
    players: G.players.map((p) => ({ id: p.id, name: p.name, char: p.char, coins: p.coins, soups: p.soups, pos: p.pos, items: p.items, dirty: p.dirty || 0, bot: p.bot, stats: p.stats })),
    turn: G.turn, maxTurns: G.maxTurns, step: G.step, b: G.b, frenzy: G.frenzy, bag: G.bag, forcedMg: G.forcedMg,
  });
}
function persist(s) { try { localStorage.setItem(SAVE_KEY, s); } catch (e) {} }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.v === 3 ? s : null; } catch (e) { return null; } }
function checkpoint() {
  const s = snapshot();
  G.history.push(s); if (G.history.length > 60) G.history.shift();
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
    Object.assign(sp, JSON.parse(JSON.stringify(fields)));
    const str = JSON.stringify(snap);
    G.history[G.history.length - 1] = str; persist(str);
  } catch (e) {}
}
function restore(snap) {
  interrupt();
  applySnapshot(JSON.parse(snap));
  for (const p of G.players) setView(p, waitView('Hang on. Fixing the show.'));
}
function applySnapshot(s) {
  const old = new Map(G.players.map((p) => [p.id, p]));
  G.code = s.code; G.pin = s.pin;
  G.players = s.players.map((sp) => {
    const data = { ...sp, items: (sp.items || []).slice(), pos: B.NODES[sp.pos] ? sp.pos : B.START, stats: { ...freshStats(), ...sp.stats } };
    const o = old.get(sp.id);
    if (o) { Object.assign(o, data, { pending: null, ready: false }); return o; } // keep the object: live connections point at it
    return makePlayer(sp.name, { ...data, dcAt: Date.now() });
  });
  G.turn = s.turn; G.maxTurns = s.maxTurns; G.step = s.step; G.frenzy = s.frenzy; G.bag = s.bag || []; G.forcedMg = s.forcedMg || null;
  G.b = { ...freshBoard(), ...JSON.parse(JSON.stringify(s.b || {})) };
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
  openRoom();
  setInterval(lobbyJanitor, 4000);
}
function newRoom() {
  G.code = LOCAL ? LOCAL_CODE : makeCode();
  G.pin = params.get('pin') || String(1000 + rand(9000));
  G.players = []; G.phase = 'lobby'; G.step = null; G.history = []; G.turn = 0; G.mg = null; G.awards = []; G.frenzy = false; G.b = freshBoard();
  say('Grab your phone and join the show!');
  persist(snapshot());
}
function openRoom() {
  if (room) room.close();
  room = hostRoom(G.code, {
    onConn,
    onStatus: (s) => {
      if (s === 'taken') { G.code = makeCode(); persist(snapshot()); openRoom(); return; } // somebody else has this code right now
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
  say('Somebody tripped on a cable. Where were we?');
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
      const p = m.pid && byId(m.pid);
      if (p) attach(p); else conn.send({ type: 'need_join', inProgress: G.phase !== 'lobby' });
      return;
    }
    if (role !== 'phone') return;
    if (m.type === 'join' && !conn.player) {
      let name = safeText(clean(m.name, 12).toUpperCase(), '') || 'NO NAME';
      if (G.phase !== 'lobby') {
        // Mid-game you can only take back an empty seat (yours, or a bot the admin named for you).
        const seat = G.players.find((q) => q.name === name && (q.bot || !q.connected));
        if (seat) return attach(seat);
        return conn.send({ type: 'need_join', inProgress: true });
      }
      if (opts.lock) return conn.send({ type: 'error', msg: 'This room is locked. Ask the host to let you in.' });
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
  if (m.type === 'shout') { // free text, up to 10 characters
    const now = Date.now(), s = clean(m.text, 10).toUpperCase();
    if (opts.talk !== 'off' && G.phase !== 'lobby' && s && now - p.lastHeckle > 1500) { p.lastHeckle = now; H.onEvent({ kind: 'heckle', pid: p.id, text: safeText(s, 'BLEEP!'), own: true }); }
    return;
  }
  if (G.paused) return;
  if (m.type === 'input') { if (p.pending && m.token === p.pending.token) p.pending.fin(m.value); return; }
  if (m.type === 'tap' || m.type === 'score' || m.type === 'stick' || m.type === 'pad' || m.type === 'ops' || m.type === 'joy') { if (G.mgInput) G.mgInput(p, m); return; }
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
  if (G.phase === 'resume') { if (k === 'enter') { G.resumeLeft = 0; resumeGame(); } if (k === 'n') { localStorage.removeItem(SAVE_KEY); newRoom(); openRoom(); } return; }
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
  for (const p of G.players) { p.coins = 10; p.soups = 0; p.pos = B.START; p.items = []; p.dirty = 0; p.stats = freshStats(); }
  G.players = shuffle(G.players);
  G.b = freshBoard();
  const want = G.players.length >= 5 ? 2 : 1; // big groups get a second soup on the lot
  while (G.b.soups.length < want) G.b.soups.push(newSoupSpot(B.START));
  G.bag = []; G.turn = 0; G.frenzy = false; G.history = []; G.awards = [];
  G.step = { kind: 'intro' };
  G.phase = 'intro';
  for (const p of G.players) setView(p, bigView('SHOWTIME', 'Eyes on the TV'));
  runLoop();
}

function nextStep(st) {
  if (st.kind === 'intro') return { kind: 'roll', turn: 1 };
  if (st.kind === 'roll') return { kind: 'turn', turn: st.turn, i: 0 };
  if (st.kind === 'turn') return st.i + 1 < G.b.order.length ? { kind: 'turn', turn: st.turn, i: st.i + 1 } : { kind: 'mg', turn: st.turn };
  if (st.kind === 'mg') return st.turn < G.maxTurns ? { kind: 'roll', turn: st.turn + 1 } : { kind: 'awards' };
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
      G.cur = -1; G.dice = null; G.junction = null; G.wheel = null; G.show = null;
      if (st.kind === 'intro') {
        G.phase = 'intro';
        fx('curtain', { close: false }); fx('banner', { text: 'BOARDOM', sub: `${G.maxTurns} TURNS`, bg: '#8a5bd1', hold: 1.6, sfx: 'round' });
        await sleep(2400, true);
        for (const line of C.INTRO_LINES) { say(line); await sleep(1800); }
      } else if (st.kind === 'roll') {
        G.turn = st.turn; G.mg = null;
        if (!G.frenzy && G.maxTurns >= 5 && st.turn === G.maxTurns - 2) await frenzyIntro();
        await rollPhase(st.turn);
      } else if (st.kind === 'turn') {
        G.turn = st.turn; G.phase = 'board'; G.mg = null;
        const p = byId(G.b.order[st.i]);
        if (st.i === 0) startBets();
        if (p) { G.cur = G.players.indexOf(p); touch(); await playerTurn(p); }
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
    say('Something broke backstage. One moment.');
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
  G.gen++; G.mgInput = null; G.mg = null; G.dice = null; G.junction = null; G.wheel = null; G.show = null; G.cur = -1;
  if (G.phase.startsWith('mg')) G.phase = 'board';
  fx('curtain', { close: false });
  pendings.clear();
  for (const p of G.players) { p.pending = null; p.ready = false; setView(p, waitView('Hang on. The show is being fixed.')); }
}

async function frenzyIntro() {
  G.frenzy = true; G.phase = 'board'; sfx('frenzy');
  fx('banner', { text: 'LAST 3 TURNS', sub: 'EVERY SPACE PAYS DOUBLE', hold: 2 }); say('I love drama.');
  await sleep(2800);
  if (G.players.length > 1) {
    const last = G.players.slice().sort((a, b) => placeOf(b) - placeOf(a))[0];
    say(`Pity coins for ${last.name}. +10.`);
    addCoins(last, 10); sfx('coin'); await sleep(3000);
  }
}

// ---------------------------------------------------------------- a round begins
async function rollPhase(turn) {
  G.phase = 'board';
  G.b.plan = {}; G.b.bets = {};
  const n = G.players.length, off = (turn - 1) % n; // a different player moves first each turn
  G.b.order = G.players.map((_, i) => G.players[(i + off) % n].id);
  say('');
  fx('banner', { text: turn === G.maxTurns ? 'FINAL TURN' : `TURN ${turn}`, sub: turn === G.maxTurns ? '' : `of ${G.maxTurns}`, bg: '#4a6fd1', sfx: 'round', shake: 0.15 });
  await sleep(2000, true);
}
// The player's own moment: maybe an item, then the dice. The phone rolls, the TV shows it land.
async function rollFor(p) {
  const plan = G.b.plan[p.id] = { roll: 0 };
  const usable = [...new Set(p.items.filter((it) => C.ITEMS[it].use))];
  if (usable.length) {
    const opts = [{ id: 'roll', label: 'JUST ROLL' }, ...usable.map((it) => ({ id: it, label: C.ITEMS[it].name.toUpperCase(), sub: C.ITEMS[it].short }))];
    const v = await ask(p, { screen: 'choice', prompt: 'Use an item?', options: opts, vibrate: true }, 15000, 'roll', () => ({ value: Math.random() < 0.65 ? pick(usable) : 'roll' }));
    if (C.ITEMS[v] && p.items.includes(v)) {
      plan.item = v;
      if (C.ITEMS[v].target) {
        const others = G.players.filter((q) => q !== p);
        if (!others.length) plan.item = null;
        else plan.target = await ask(p, { screen: 'choice', prompt: 'On who?', options: others.map((o) => ({ id: o.id, label: o.name })), grid: others.length > 4 }, 12000, () => pick(others).id,
          () => ({ value: others.slice().sort((a, b) => b.coins - a.coins)[0].id }));
      }
      if (plan.item) { p.items.splice(p.items.indexOf(v), 1); sendView(p); await useItem(p, plan); }
    }
  }
  let vals;
  if (plan.item === 'slow') {
    const v = await ask(p, { screen: 'choice', prompt: 'Pick your roll', options: [1, 2, 3].map((k) => ({ id: String(k), label: String(k) })), grid: true }, 12000, '2');
    vals = [Math.max(1, Math.min(3, Number(v) || 2))];
  } else {
    const n = plan.item === 'double' ? 2 : 1;
    await ask(p, { screen: 'dice', n, vibrate: true, keep: true }, 20000, 'auto', () => ({ delay: 300 + rand(300), value: true }));
    vals = Array.from({ length: n }, () => 1 + rand(6));
  }
  plan.vals = vals; plan.roll = vals.reduce((a, b) => a + b, 0);
  // The phone rolls first (about 1.9 s of bouncing). The TV dice land just after it.
  const wild = !p.bot;
  fx('dice', { pid: p.id, vals, fast: !!p.bot, wild });
  setView(p, { screen: 'dice', n: vals.length, vals });
  touch();
  await sleep(p.bot ? 2100 : wild ? 4000 : 2750, true);
  return plan;
}

// While people take turns moving, everyone can bet on the next minigame.
// Betting on yourself pays double, but it is against the rules: the money is "dirty" until Security checks you.
const BET_PAY = 3, SELF_PAY = 6;
function startBets() {
  G.b.bets = {};
  if (G.players.length < 3) return;
  const first = G.b.order[0];
  for (const p of G.players) {
    if (p.id === first) continue; // they are busy moving
    const opts = G.players.filter((q) => q !== p).map((q) => ({ id: q.id, label: q.name }));
    opts.push({ id: p.id, label: 'MYSELF (illegal)', sub: `pays +${SELF_PAY}. Security may take it back` });
    ask(p, { screen: 'choice', prompt: 'BET: who wins the minigame?', sub: `+${BET_PAY} coins if you are right`, options: opts, grid: opts.length > 5 }, 45000, null, () => ({ delay: 800 + rand(2500), value: Math.random() < 0.3 ? p.id : pick(opts).id }), true)
      .then((v) => { if (v && byId(v)) G.b.bets[p.id] = v; }).catch(() => {});
  }
}

// ---------------------------------------------------------------- moving
async function playerTurn(p) {
  G.phase = 'board';
  // Bots do not get a show: short banner, quick dice. People should not sit through a robot's big moment.
  fx('turn', { pid: p.id, fast: !!p.bot }); sfx('turn');
  say(!p.bot && Math.random() < 0.3 ? fmt(pick(C.TURN_LINES), { name: p.name }) : '');
  if (!p.pending || p.pending.soft) setView(p, { ...bigView('YOUR TURN!'), flash: true });
  await sleep(p.bot ? 1150 : 1900, true); // long enough for the banner to clear before the dice drop
  let plan = G.b.plan[p.id];
  if (!plan || !plan.roll) plan = await rollFor(p);
  G.dice = plan.roll; touch();
  await move(p, plan.roll);
  plan.done = true; G.dice = null;
  if (!p.pending) setView(p, waitView('Nice move.'));
  await sleep(p.bot ? 650 : 1200);
}

async function useItem(p, plan) {
  const it = C.ITEMS[plan.item], target = plan.target && byId(plan.target);
  pop(p, it.name.toUpperCase(), '#9af0e0'); sfx('event');
  if (plan.item === 'double') { say('Double Dice!'); await sleep(900); }
  else if (plan.item === 'slow') { say('Slow Dice. Sneaky.'); await sleep(900); }
  else if (plan.item === 'peel') {
    G.b.traps[p.pos] = p.id;
    say(`${p.name} dropped a Banana Peel right here. Classic.`); await sleep(1600);
  } else if (plan.item === 'swap' && target) {
    const t = p.pos; p.pos = target.pos; target.pos = t; sfx('whoosh');
    say(`SWAPPER! ${p.name} and ${target.name} trade places.`); await sleep(2000);
  } else if (plan.item === 'glove' && target) {
    if (shielded(target, 'the Thief Glove')) { await sleep(1800); return; }
    const d = pay(target, p, 7); sfx('bad');
    say(`Thief Glove! ${p.name} takes ${d} from ${target.name}.`); await sleep(2000);
  } else if (plan.item === 'magnet' && G.b.soups.length) {
    const soup = G.b.soups.slice().sort((a, b) => B.stepsBetween(p.pos, a) - B.stepsBetween(p.pos, b))[0];
    p.pos = B.before(soup, 1); sfx('whoosh');
    say(`SOUP MAGNET! ${p.name} warps right next to the soup.`); await sleep(2000);
  }
}

function exitsOf(node) {
  if (node.id === B.JUNCTION_GATE && G.b.gate) return node.next.filter((e) => e.branch !== G.b.gate);
  return node.next;
}
function botDir(p, opts) {
  // Bots head for the nearest soup when they can afford it. Otherwise they wander.
  if (p.coins >= SOUP_COST && G.b.soups.length && Math.random() < 0.8) {
    const dist = (to) => Math.min(...G.b.soups.map((s) => B.stepsBetween(to, s)));
    return String(opts.map((o, i) => [dist(o.to), i]).sort((a, b) => a[0] - b[0])[0][1]);
  }
  return String(rand(opts.length));
}

async function move(p, steps) {
  let left = steps;
  while (left > 0) {
    const node = B.NODES[p.pos];
    const opts = exitsOf(node);
    let e = opts[0];
    if (opts.length > 1) {
      G.junction = { node: node.id, opts: opts.map((o) => o.to) };
      fx('fork', { pid: p.id }); sfx('pick');
      const v = await ask(p, { screen: 'choice', prompt: 'Which way?', options: opts.map((o, i) => ({ id: String(i), label: o.label })), vibrate: true }, 12000, '0', () => ({ delay: 900 + rand(700), value: botDir(p, opts) }));
      e = opts[Number(v)] || opts[0];
      G.junction = null;
    }
    p.pos = e.to; p.stats.walked++; left--; G.dice = left;
    sfx(e.jump || e.slide ? 'whoosh' : 'step');
    if (!p.pending) setView(p, left ? bigView(String(left), left === 1 ? 'STEP LEFT' : 'STEPS LEFT') : waitView('Landed.'));
    await sleep(e.jump ? 760 : e.slide ? 520 : 370, true);
    if (e.jump) await squash(p);
    if (await passing(p, left)) return; // something ended the move early
  }
  await landOn(p);
}

// Jumping off the Balcony onto a space with rivals on it: they pay for the privilege.
async function squash(p) {
  const victims = G.players.filter((q) => q !== p && q.pos === p.pos);
  if (!victims.length) return;
  sfx('bomb');
  for (const v of victims) pay(v, p, 5);
  say(`SQUASH! ${victims.map((v) => v.name).join(' and ')} pay 5.`);
  await sleep(1900);
}

// Things that happen when you walk through a space. Returns true if the move must stop here.
async function passing(p, left) {
  const id = p.pos, node = B.NODES[id];
  if (G.b.traps[id] && G.b.traps[id] !== p.id) {
    const owner = byId(G.b.traps[id]); delete G.b.traps[id];
    if (!shielded(p, 'a Banana Peel')) {
      sfx('bad'); const d = pay(p, owner, 5);
      say(`Banana Peel! ${p.name} drops ${d} coins and stops.`);
      await sleep(2200); return true;
    }
    await sleep(1500);
  }
  if (G.b.soups.includes(id)) await soupStop(p, id);
  else if (G.b.tax === id && p.coins > 0) {
    if (!shielded(p, 'the Tax Man')) { const d = -addCoins(p, -5); G.b.bank += d; sfx('bad'); say(`Tax. ${d} coins, please.`, 'tax'); }
    await sleep(1500);
  }
  if (node.type === 'P') await shop(p);
  if (node.type === 'X') await lightSwitch(p);
  if (node.type === 'K' && left > 0 && p.coins > 0) { const d = -addCoins(p, -2); G.b.bank += d; sfx('step'); }
  return false;
}

function newSoupSpot(avoid) {
  const taken = new Set([...G.b.soups, G.b.tax, avoid]);
  const free = B.SOUP_SPOTS.filter((s) => !taken.has(s));
  const far = free.filter((s) => !avoid || B.stepsBetween(avoid, s) >= 6);
  return pick(far.length ? far : free.length ? free : B.SOUP_SPOTS);
}
async function soupStop(p, id) {
  if (p.coins < SOUP_COST) { say(fmt(pick(C.NO_SOUP_MONEY), p)); sfx('sad'); await sleep(1700); return; }
  const canTwo = p.coins >= SOUP_COST * 2;
  say(`GOLDEN SOUP! ${SOUP_COST} coins.`);
  const options = [{ id: '1', label: `BUY 1 SOUP (${SOUP_COST})` }];
  if (canTwo) options.push({ id: '2', label: `BUY 2 SOUPS (${SOUP_COST * 2})` });
  options.push({ id: 'no', label: 'No thanks' });
  const v = await ask(p, { screen: 'choice', prompt: 'GOLDEN SOUP!', options, vibrate: true }, 15000, '1', () => ({ value: canTwo ? '2' : '1' }));
  if (v === '1' || v === '2') {
    const k = v === '2' && canTwo ? 2 : 1;
    addCoins(p, -SOUP_COST * k); p.soups += k; sfx('soup'); pop(p, `+${k} SOUP`, '#ffe08a');
    say(k === 2 ? 'TWO soups. I am speechless.' : fmt(pick(C.SOUP_GET), p)); await sleep(2300);
    // The soup moves to another set, and the Tax Man sets up shop where it was.
    G.b.soups = G.b.soups.filter((s) => s !== id);
    G.b.soups.push(newSoupSpot(id)); G.b.tax = id; sfx('whoosh');
    say('The soup moved. The Tax Man took its spot.'); await sleep(1900);
  } else { say(fmt(pick(C.SOUP_SKIP), p)); await sleep(1600); }
}

async function shop(p) {
  if (p.items.length >= MAX_ITEMS || p.coins < 4) return;
  const stock = shuffle(Object.keys(C.ITEMS)).slice(0, 3);
  say('Snacks? Items? Both?', 'carl');
  const options = stock.map((it) => ({ id: it, label: `${C.ITEMS[it].name.toUpperCase()}  ${C.ITEMS[it].price}`, sub: C.ITEMS[it].short }));
  options.push({ id: 'no', label: 'No thanks' });
  const afford = stock.filter((it) => C.ITEMS[it].price <= p.coins);
  const v = await ask(p, { screen: 'choice', prompt: `SHOP (you have ${p.coins})`, options, vibrate: true }, 14000, 'no', () => ({ value: afford.length && p.coins >= 26 ? pick(afford) : 'no' }));
  const it = C.ITEMS[v];
  if (it && stock.includes(v) && it.price <= p.coins) { addCoins(p, -it.price); giveItem(p, v); sfx('coin'); say(`${p.name} bought ${it.name}.`); await sleep(1400); }
  else if (it) { say('I am not a charity.', 'carl'); await sleep(1400); }
}

// Every time someone walks past the light switch the Spotlight counts down.
// At zero it sweeps High Roller Row and everyone standing there loses half their coins.
async function lightSwitch(p) {
  G.b.light--; sfx('tick');
  if (G.b.light > 0) { if (G.b.light <= 2) { say(`${p.name} bumped the light switch. Spotlight in ${G.b.light}...`); await sleep(1300); } return; }
  G.b.light = 0; sfx('frenzy');
  say('SPOTLIGHT! High Roller Row, smile!'); await sleep(1900);
  const victims = G.players.filter((q) => B.MIDDLE.includes(q.pos));
  if (!victims.length) say('Nobody there. What a waste of electricity.');
  else {
    sfx('bomb');
    const hit = [];
    for (const v of victims) { if (shielded(v, 'the Spotlight')) continue; const d = -addCoins(v, -Math.floor(v.coins / 2)); G.b.bank += d; hit.push(v.name); }
    if (hit.length) say(`${hit.join(' and ')} lost half their coins!`);
  }
  await sleep(2400);
  G.b.light = B.LIGHT_START;
}

async function landOn(p) {
  const node = B.NODES[p.pos], t = node.type;
  fx('land', { pid: p.id, type: t, label: (B.TYPES[t] || {}).name || '' }); sfx('land');
  await sleep(p.bot ? 550 : 900, true);
  const mult = G.frenzy ? 2 : 1;
  const gain = async (n, line, plain) => {
    addCoins(p, n); sfx(n >= 0 ? 'coin' : 'bad');
    if (plain && Math.random() > (p.bot ? 0.1 : 0.3)) { say(''); await sleep(p.bot ? 800 : 1300, true); } // the coins already said it
    else { say(line); await sleep(1500); }
  };
  if (t === 'U' || (t === 'B' && Math.random() < 0.06)) await luckyBox(p); // a lucky box sometimes pops up on a blue space too
  else if (t === 'C') await security(p);
  else if (t === 'B' || t === 'S' || t === 'X') await gain(3 * mult, fmt(pick(C.BLUE_LINES), { n: 3 * mult }), true);
  else if (t === 'G') await gain(8 * mult, `Gold space! +${8 * mult} coins. The view is nice up here.`);
  else if (t === 'R') { p.stats.reds++; await gain(-3 * mult, fmt(pick(C.RED_LINES), { n: 3 * mult }), true); }
  else if (t === 'Q') { p.stats.events++; await randomEvent(p); }
  else if (t === 'Z') { p.stats.events++; await zimblortDeal(p); }
  else if (t === 'I') {
    if (p.items.length >= MAX_ITEMS) { addCoins(p, 3); sfx('coin'); say('Pockets full. Have 3 coins instead.'); await sleep(1500); }
    else {
      const pool = shuffle([...new Set(C.ITEM_DROPS)]).slice(0, 5), k = rand(pool.length), it = pool[k];
      say('The Intern has a free item. Which one?');
      await slotPick(p, 'FREE ITEM', pool.map((x) => C.ITEMS[x].name.toUpperCase()), k);
      giveItem(p, it); sfx('coin'); say(`${p.name} gets a ${C.ITEMS[it].name}.`); await sleep(1700);
    }
  } else if (t === 'P') { await gain(3, 'Free sample from Craft Services. +3 coins.'); }
  else if (t === 'K') {
    if (G.b.bank > 0) { const n = G.b.bank; G.b.bank = 0; sfx('soup'); addCoins(p, n); say(`BANK! ${p.name} takes all ${n} coins!`); await sleep(2200); }
    else await gain(3, 'The Bank vault is empty. Here are 3 pity coins.');
  } else if (t === 'D') {
    const states = ['m', 'o', null].filter((s) => s !== G.b.gate);
    G.b.gate = pick(states); sfx('event'); addCoins(p, 2);
    say(G.b.gate === 'm' ? 'CUT! The Director closes High Roller Row. Everybody takes the Strip.' : G.b.gate === 'o' ? 'CUT! The Director closes the Strip. Everybody takes High Roller Row.' : 'CUT! The Director opens every road. Go wherever.');
    await sleep(2400);
  } else if (t === 'W') await cannon(p);
  else if (t === 'T') {
    const to = pick(B.TRAP_EXITS); sfx('bomb');
    say(`${p.name} fell through a trapdoor!`); await sleep(1200);
    p.pos = to; sfx('whoosh'); say(`...and popped out somewhere else. ${p.name} looks confused.`); await sleep(1500);
  } else if (t === 'L') await wheel(p);
  else if (t === 'V') await duel(p);
  else if (t === '-') { say(`${p.name} stopped halfway up the stairs. Dignified.`); await sleep(1300); }
}

async function cannon(p) {
  if (p.coins < 5) { await sleep(200); addCoins(p, 3); say('The cannon costs 5. Have 3 pity coins.'); await sleep(1500); return; }
  say('Prop Cannon. 5 coins a ride.');
  const v = await ask(p, { screen: 'choice', prompt: 'CANNON?', options: [{ id: 'yes', label: 'FIRE! (5 coins)' }, { id: 'no', label: 'No thanks' }], vibrate: true }, 12000, 'no', () => ({ value: Math.random() < 0.6 ? 'yes' : 'no' }));
  if (v === 'yes') {
    // in goes the blob, the fuse burns, and it flies right across the floor
    addCoins(p, -5); say('In you go.'); fx('cannon', { pid: p.id }); sfx('whoosh'); await sleep(1500, true);
    sfx('bomb'); p.pos = B.CANNON_TO; touch(); await sleep(1650, true);
    sfx('land'); say('BOOM! Nailed the landing. Mostly.'); await sleep(1700);
  }
  else { say('Sensible. Boring.'); await sleep(1300); }
}

async function wheel(p) {
  G.wheel = { labels: C.WHEEL.map((w) => w.label), idx: null, pid: p.id, t0: gnow() };
  say('WHEEL OF WHATEVER!'); sfx('drum');
  await sleep(2600, true);
  // The free soup slice is real but rare.
  let idx = rand(C.WHEEL.length); if (C.WHEEL[idx].label === 'SOUP?!' && Math.random() < 0.6) idx = 5;
  G.wheel.idx = idx; const w = C.WHEEL[idx];
  fx('reveal'); await sleep(500, true);
  say(fmt(w.text, p));
  if (w.label === '+10') { addCoins(p, 10); sfx('coin'); }
  else if (w.label === '-5') { addCoins(p, -5); sfx('bad'); }
  else if (w.label === 'ITEM') { if (!giveItem(p, pick(C.ITEM_DROPS))) addCoins(p, 4); sfx('coin'); }
  else if (w.label === '+3 ALL') { for (const q of G.players) addCoins(q, 3); sfx('coin'); }
  else if (w.label === 'SWAP $') { const o = pick(G.players.filter((q) => q !== p)); if (o) { const a = p.coins, b = o.coins; addCoins(p, b - a); addCoins(o, a - b); } sfx('whoosh'); }
  else if (w.label === '+20') { addCoins(p, 20); sfx('soup'); }
  else if (w.label === 'SOUP?!') { p.soups++; pop(p, '+1 SOUP', '#ffe08a'); sfx('soup'); sendView(p); }
  else sfx('sad');
  await sleep(2600);
  G.wheel = null;
}

// VS space: pick a rival, both put coins in the pot, and a minigame decides who takes it.
async function duel(p) {
  const others = G.players.filter((q) => q !== p && q.coins > 0);
  const duelGames = MINIGAMES.filter((m) => m.duel && !m.big && m.id !== 'steer' && !opts.off.includes(m.id)); // a duel stops the turn order, so it is always a short game
  if (!others.length || p.coins < 1 || !duelGames.length) { addCoins(p, 3); sfx('coin'); say('Nobody to duel. Have 3 coins.'); await sleep(1500); return; }
  say('DUEL! Pick a victim.'); sfx('event');
  const pid = await ask(p, { screen: 'choice', prompt: 'DUEL WHO?', options: others.map((o) => ({ id: o.id, label: o.name, sub: `${o.coins} coins` })), grid: others.length > 4, vibrate: true }, 12000, () => pick(others).id,
    () => ({ value: others.slice().sort((a, b) => b.coins - a.coins)[0].id }));
  const rival = byId(pid) || pick(others);
  const stake = Math.min(10, p.coins, rival.coins);
  addCoins(p, -stake); addCoins(rival, -stake);
  say(`${p.name} vs ${rival.name}. ${stake} coins each!`); await sleep(2200);
  await runMinigame({ ps: [p, rival], duel: { pot: stake * 2 }, mg: pick(duelGames) });
}

const EVENTS = [
  { w: 3, label: 'Tax audit: lose 5 coins', run: async (p) => { say('Tax audit! 5 coins for paperwork.'); G.b.bank += -addCoins(p, -5); sfx('bad'); } },
  { w: 3, label: 'Coupon: +10 coins', run: async (p) => { say('A coupon for 10 free coins!'); addCoins(p, 10); sfx('coin'); } },
  { w: 2, label: 'Swap places with someone', run: async (p) => {
    const others = G.players.filter((q) => q !== p);
    if (!others.length) { say('Swap places with... nobody. You are alone. I am sorry.'); return; }
    const o = pick(others); const tmp = p.pos; p.pos = o.pos; o.pos = tmp; sfx('whoosh');
    say(`SWAP! ${p.name} and ${o.name} switch places. No take-backs.`);
  } },
  { w: 2, label: 'Everyone gives you 2 coins', run: async (p) => { say(`Charity! Everyone gives ${p.name} 2 coins.`); for (const q of G.players) if (q !== p) pay(q, p, 2); sfx('coin'); } },
  { w: 2, label: 'Give 5 coins to last place', run: async (p) => {
    const last = G.players.filter((q) => q !== p).sort((a, b) => placeOf(b) - placeOf(a))[0];
    if (!last) { say('Nobody to be generous to. Weird vibe.'); return; }
    say(`${p.name} gives 5 coins to ${last.name}. Not by choice.`); pay(p, last, 5); sfx('coin');
  } },
  { w: 2, label: 'A Golden Soup moves', run: async () => { if (G.b.soups.length) { const i = rand(G.b.soups.length); const old = G.b.soups[i]; G.b.soups[i] = newSoupSpot(old); } sfx('whoosh'); say('A loud noise scared a soup. It ran to another table.'); } },
  { w: 2, label: 'Everyone gets 3 coins', run: async () => { say('Coin shower! Everybody gets 3 coins. I am in a good mood.'); for (const q of G.players) addCoins(q, 3); sfx('coin'); } },
  { w: 2, label: 'Back to Start', run: async (p) => { p.pos = B.START; sfx('whoosh'); say('SECURITY! Back to Start with you.'); } },
  { w: 2, label: 'Coins in a prop box: +4', run: async (p) => { addCoins(p, 4); say(`${p.name} found 4 coins in a prop box.`); sfx('coin'); } },
  { w: 1, label: 'Robin Hood: swap coins with the richest', run: async (p) => {
    const rich = G.players.slice().sort((a, b) => b.coins - a.coins)[0];
    if (rich === p) { say('Robin Hood has nobody richer to rob.'); return; }
    const a = p.coins, b = rich.coins; addCoins(p, b - a); addCoins(rich, a - b); sfx('whoosh');
    say(`ROBIN HOOD! ${p.name} swaps coins with ${rich.name}.`);
  } },
  { w: 1, label: 'The Spotlight warms up', run: async () => { G.b.light = 1; sfx('frenzy'); say('Uh oh. The Spotlight is one bump away.'); } },
  { w: 2, label: 'Security check', run: async (p) => { await security(p); } },
];
// The TV lists a few things that could happen. A highlight runs down the list like a slot machine
// and stops on the real one, holds a moment so everyone can read it, then gets out of the way.
async function slotPick(p, title, labels, idx) {
  const dur = p.bot ? 2200 : 3400;
  G.show = { kind: 'slot', title, pid: p.id, opts: labels, idx, t0: gnow(), dur, done: false };
  sfx('drum'); touch();
  await sleep(dur, true);
  G.show.done = true; fx('reveal');
  await sleep(1400, true);
  G.show = null;
}
async function randomEvent(p) {
  sfx('event');
  say(`${p.name} landed on a ? space...`);
  await sleep(1100);
  // Five events go on the list (likelier ones get on it more often), then one of those five is drawn.
  // So what the TV shows is the real draw, not a winner hidden among decoys.
  const draw = (pool) => { let r = Math.random() * pool.reduce((s, e) => s + e.w, 0); for (const e of pool) { r -= e.w; if (r <= 0) return e; } return pool[0]; };
  const list = []; while (list.length < 5) list.push(draw(EVENTS.filter((e) => !list.includes(e))));
  const ev = draw(list);
  await slotPick(p, 'WHAT HAPPENS?', list.map((e) => e.label), list.indexOf(ev));
  await ev.run(p);
  await sleep(2400);
}
// A lucky box: a bar fills and empties fast on your phone. Tap when it is full for the most coins.
async function luckyBox(p) {
  const period = 950 * (opts.slow ? 1.6 : 1); // long timers also slow the bar
  G.show = { kind: 'lucky', pid: p.id, t0: gnow(), val: null, period }; sfx('event');
  say('LUCKY BOX! Hit it when the bar is full.');
  await sleep(900, true);
  const v = await ask(p, { screen: 'timing', mode: 'fill', title: 'LUCKY BOX', sub: 'Tap when the bar is FULL', period, vibrate: true }, 9000, 0.25, () => ({ delay: 1200 + rand(1600), value: Math.min(1, Math.abs(gauss()) * 0.3 + Math.random() * 0.7) }));
  const pos = Math.max(0, Math.min(1, Number(v) || 0)), n = (pos >= 0.94 ? 20 : 2 + Math.round(pos * 12)) * (G.frenzy ? 2 : 1);
  G.show.val = n; fx('reveal'); addCoins(p, n); sfx(pos >= 0.94 ? 'soup' : 'coin');
  say(pos >= 0.94 ? `JACKPOT! ${n} coins. Show-off.` : pos < 0.3 ? `${n} coins. That was a weak hit.` : `${n} coins out of the box.`);
  await sleep(2300);
  G.show = null;
}
// Security checks you for money from betting on yourself. Beat the lie detector or hand it over.
async function security(p) {
  sfx('event');
  if (!p.dirty) { say(`Security checks ${p.name}. Clean. Have 3 coins for being boring.`); addCoins(p, 3); sfx('coin'); await sleep(2000); return; }
  const amount = p.dirty;
  G.show = { kind: 'check', pid: p.id, amount, t0: gnow(), res: null };
  say(`SECURITY CHECK! ${p.name} has ${amount} coins from illegal bets.`);
  await sleep(2400);
  const v = await ask(p, { screen: 'timing', mode: 'needle', title: 'LIE DETECTOR', sub: 'Stop the needle in the GREEN', zone: [0.39, 0.61], period: 760 * (opts.slow ? 1.6 : 1), vibrate: true }, 9000, 0, () => ({ delay: 1000 + rand(1500), value: Math.random() < 0.5 ? 0.5 : 0.85 }));
  const pass = Number(v) >= 0.39 && Number(v) <= 0.61;
  G.show.res = pass ? 'CLEAN' : 'BUSTED'; fx('reveal');
  if (pass) { sfx('coin'); say(`The needle says ${p.name} is honest. The needle is wrong. The money is clean now.`); }
  else { const d = -addCoins(p, -amount); G.b.bank += d; sfx('bad'); say(`BUSTED! ${d} coins go to the Bank.`); }
  p.dirty = 0;
  await sleep(2600);
  G.show = null;
}

async function zimblortDeal(p) {
  sfx('event');
  say('Psst. Wanna make a deal?', 'zim');
  await sleep(1300);
  const rich = G.players.filter((q) => q !== p && q.coins > 0).sort((a, b) => b.coins - a.coins)[0];
  const options = [{ id: 'safe', label: 'SAFE: +4 coins' }, { id: 'risky', label: 'RISKY: 50/50 for +15 or -10' }];
  if (rich && p.coins >= 5) options.push({ id: 'rob', label: `PAY 5: Zimblort robs ${rich.name} for you` });
  const v = await ask(p, { screen: 'choice', prompt: 'Zimblort whispers a deal:', options, vibrate: true }, 14000, 'safe');
  if (v === 'risky') {
    say(`${p.name} chose RISKY. Zimblort flips a suspicious coin...`); sfx('drum'); await sleep(2000);
    if (Math.random() < 0.5) { addCoins(p, 15); sfx('coin'); say('HEADS! +15. Zimblort is furious.'); }
    else { addCoins(p, -10); sfx('bad'); say('TAILS. -10 coins. Gambling is bad, kids.'); }
  } else if (v === 'rob' && rich && p.coins >= 5) {
    addCoins(p, -5);
    if (shielded(rich, 'Zimblort')) { await sleep(1800); return; }
    const take = Math.min(rich.coins, 8 + rand(8)); pay(rich, p, take); sfx('bad');
    say(`Got ${take} coins off ${rich.name}. Kept the wallet.`, 'zim');
  } else { addCoins(p, 4); sfx('coin'); say(`${p.name} played it safe. +4 coins. Zimblort yawns.`); }
  await sleep(2200);
}

// ---------------------------------------------------------------- minigames
const RANK_PAY = [10, 6, 3, 1];
function payByRank(scores, higherBetter = true) {
  const ids = Object.keys(scores);
  const val = (id) => (higherBetter ? scores[id] : -scores[id]);
  const deltas = {};
  for (const id of ids) deltas[id] = RANK_PAY[Math.min(ids.filter((o) => val(o) > val(id)).length, RANK_PAY.length - 1)];
  return deltas;
}
// Games that ask for the same thing from your thumbs. The picker avoids two from one family in a row.
const FAMILY = { mash: 'mash', tug: 'mash', waiting: 'tap', quickdraw: 'tap', landing: 'tap', stack: 'tap', stools: 'tap', boxes: 'pick', greed: 'pick', janken: 'pick', trapdoor: 'pick', rigged: 'pick', copy: 'memory', orderup: 'memory', math: 'brains', colors: 'brains', favorite: 'pick', hotsoup: 'pick' };
let lastFam = null;
// How big a game is. Big ones last about a minute and need real play. Small ones are one or two taps.
const SMALL_TAGS = ['SIMPLE', 'LUCK', 'PURE NONSENSE', 'FUNNY'];
export const sizeOf = (m) => (m.big || m.id === 'steer' ? 'big' : SMALL_TAGS.includes(m.tag) ? 'small' : 'mid');
const SIZE_W = { big: 3, mid: 1, small: 0.5 }; // with the full list that is about 6 big : 3 mid : 1 small
let lastSize = null;
function nextMinigame(n) {
  const fits = (m) => n >= (m.min || 1) && n <= (m.max || 8) && !opts.off.includes(m.id);
  const took = (m) => { lastFam = FAMILY[m.id] || m.id; lastSize = sizeOf(m); G.bag = [...G.bag.filter((id) => id !== m.id), m.id].slice(-7); return m; };
  const forced = G.forcedMg || ONLY; G.forcedMg = null;
  if (forced) { const m = MINIGAMES.find((x) => x.id === forced); if (m) return took(m); }
  const ok = MINIGAMES.filter(fits);
  if (!ok.length) return MINIGAMES[0];
  // The first minigame of a show is always a big one.
  const bigs = ok.filter((m) => sizeOf(m) === 'big');
  if (bigs.length && !G.b.seen.some((id) => bigs.some((m) => m.id === id)) && (G.turn <= 1 || G.turn >= Math.ceil(G.maxTurns / 2))) return took(pick(bigs));
  // Otherwise a weighted draw: big games most often, nothing that was on in the last few rounds,
  // never the same kind of game twice running, and after any game that is not big the next one is big.
  const recent = G.bag.slice(-Math.min(7, Math.max(0, ok.length - 3)));
  let pool = ok.filter((m) => !recent.includes(m.id) && (FAMILY[m.id] || m.id) !== lastFam && !(lastSize && lastSize !== 'big' && sizeOf(m) !== 'big'));
  if (!pool.length) pool = ok.filter((m) => !recent.includes(m.id));
  if (!pool.length) pool = ok;
  let r = Math.random() * pool.reduce((s, m) => s + SIZE_W[sizeOf(m)], 0);
  for (const m of pool) { r -= SIZE_W[sizeOf(m)]; if (r <= 0) return took(m); }
  return took(pool[pool.length - 1]);
}
// Two teams, as even as possible. Used by team minigames.
function makeTeams(ps) { const s = shuffle(ps), half = Math.ceil(s.length / 2); return [s.slice(0, half).map((p) => p.id), s.slice(half).map((p) => p.id)]; }

// Runs one minigame: curtain, cutscene, how-to, countdown, the game, FINISH, winners, payout.
// o.ps limits who plays (duels), o.duel = { pot }.
async function runMinigame(o = {}) {
  const ps = o.ps || G.players.slice();
  const mg = o.mg || nextMinigame(ps.length);
  const firstTime = !G.b.seen.includes(mg.id);
  const teams = mg.format === 'teams' ? makeTeams(ps) : null;
  for (const p of G.players) p.ready = false;
  say('');
  fx('banner', { text: o.duel ? 'DUEL!' : 'MINIGAME!', bg: o.duel ? '#d9463b' : '#8a5bd1', sfx: 'mgstart', hold: 1.0 });
  await sleep(1500, true);
  fx('curtain', { close: true }); await sleep(800, true);
  G.mg = { id: mg.id, name: mg.name, tag: mg.tag, color: mg.color, desc: mg.desc, pids: ps.map((p) => p.id), teams, data: {}, results: null, countdown: null, practice: false, duel: o.duel || null, betWinners: null, cutAt: gnow(), resultsAt: null, finished: false };
  G.phase = 'mg_cut';
  for (const p of G.players) setView(p, ps.includes(p) ? bigView(mg.name, 'Watch the TV') : waitView('You are in the audience.'));
  fx('curtain', { close: false });
  await sleep(firstTime ? CUT_MS : 2300, true); // the full cutscene plays once a game. After that, just the title and the cast
  const countdown = async () => {
    G.phase = 'mg'; say('');
    for (let c = 3; c >= 1; c--) { G.mg.countdown = c; sfx('n' + c); fx('count'); await sleep(800, true); }
    G.mg.countdown = 0; sfx('go'); fx('go'); await sleep(600, true);
    G.mg.countdown = null;
  };
  const finish = async (text) => {
    G.mgInput = null; G.mg.finished = true;
    fx('banner', { text, full: true, sfx: 'whistle', bg: '#2a1b52', hold: 0.9 });
    for (const p of ps) setView(p, bigView(text));
    await sleep(1800, true);
  };
  if (mg.big) {
    // Big games get a warm-up instead of a how-to card: everyone plays with nothing at stake,
    // the TV lists the controls, and each player taps READY when they have the hang of it.
    // It ends when everyone is ready. One slow player cannot hold the room: once more than half
    // the people are ready the clock drops to 10 seconds, and a game seen before gets a shorter warm-up.
    const lobbyMs = firstTime ? LOBBY_MS : 20000, lob = G.mg.lobby = { t0: gnow(), dur: lobbyMs, skip: false };
    G.phase = 'mg_intro'; G.mg.practice = true;
    const rdy = new Set(), people = ps.filter((p) => !p.bot); let stop = false, rushed = false;
    const ready = (p) => {
      if (stop || rdy.has(p.id) || !G.mg || !G.mg.lobby) return;
      rdy.add(p.id); p.ready = true; sfx('pick'); touch();
      if (ps.every((q) => rdy.has(q.id))) stop = true;
      else if (!rushed && people.length > 1 && people.filter((q) => rdy.has(q.id)).length * 2 > people.length && lob.dur - (gnow() - lob.t0) / SPEED > 10000) { rushed = true; lob.t0 = gnow(); lob.dur = 10000; }
    };
    for (const p of ps) if (p.bot) sleep(2600 + rand(3600), true).then(() => ready(p)).catch(() => {});
    await mg.run(G.mg.data, ps, { practice: true, lobby: true, teams, ready, done: () => stop || lob.skip || (gnow() - lob.t0) / SPEED >= lob.dur, dur: lobbyMs });
    stop = true; G.mgInput = null;
    if (!G.b.seen.includes(mg.id)) G.b.seen.push(mg.id);
    G.mg.lobby = null; G.mg.data = {}; G.mg.practice = false;
    for (const p of ps) { p.ready = true; setView(p, bigView('NOW IT COUNTS')); }
    fx('banner', { text: 'NOW IT COUNTS', full: true, sfx: 'whistle', bg: '#2a1b52', hold: 0.8 });
    await sleep(1700, true);
  } else {
    // How-to card. Nothing starts until everyone taps READY (or the timer runs out).
    G.phase = 'mg_intro';
    const offer = firstTime && mg.practice !== false;
    const votes = await Promise.all(ps.map((p) => {
      const team = teams ? (teams[0].includes(p.id) ? 'RED TEAM' : 'BLUE TEAM') : '';
      return ask(p, { screen: 'ready', name: mg.name, how: C.HOW[mg.id] || mg.desc[0], team, practice: offer, vibrate: true }, 25000, 'go', () => ({ delay: 700 + rand(1800), value: 'go' }))
        .then((v) => { p.ready = true; sfx('pick'); return v; });
    }));
    if (!G.b.seen.includes(mg.id)) G.b.seen.push(mg.id);
    const humans = ps.filter((p) => !p.bot).length;
    const wantPractice = votes.filter((v, i) => v === 'practice' && !ps[i].bot).length;
    if (offer && humans > 0 && wantPractice * 2 >= humans) {
      G.mg.practice = true;
      await sleep(900, true);
      await countdown();
      await mg.run(G.mg.data, ps, { practice: true, teams });
      await finish('PRACTICE OVER');
      G.mg.data = {}; G.mg.practice = false; G.mg.finished = false; G.phase = 'mg_intro';
      for (const p of ps) { p.ready = true; setView(p, bigView('NOW IT COUNTS')); }
      await sleep(1600, true);
    }
  }
  await countdown();
  const res = await mg.run(G.mg.data, ps, { practice: false, teams });
  await finish('FINISH!');
  // Work out the payout. Games return either coin deltas directly, or scores to rank.
  let deltas = res.deltas || payByRank(res.scores, res.higher !== false);
  if (o.duel) {
    const [a, b] = ps, sa = deltas[a.id] || 0, sb = deltas[b.id] || 0;
    deltas = { [a.id]: sa > sb ? o.duel.pot : sa === sb ? o.duel.pot / 2 : 0, [b.id]: sb > sa ? o.duel.pot : sa === sb ? o.duel.pot / 2 : 0 };
  }
  // listed best first. Players on the same payout stay in the order they finished.
  const rankOf = (pid) => (res.scores ? (res.scores[pid] || 0) * (res.higher !== false ? 1 : -1) : 0);
  G.mg.results = ps.map((p) => ({ pid: p.id, delta: deltas[p.id] || 0, label: (res.labels && res.labels[p.id]) || '' })).sort((a, b) => b.delta - a.delta || rankOf(b.pid) - rankOf(a.pid));
  const best = Math.max(...G.mg.results.map((r) => r.delta));
  const tops = G.mg.results.filter((r) => r.delta === best && best > 0).map((r) => r.pid);
  G.mg.tops = tops;
  G.phase = 'mg_results'; G.mg.resultsAt = gnow(); G.mg.paid = false;
  // The winners get their moment first. The coins come after.
  fx('win', { none: !tops.length }); sfx(tops.length ? 'fanfare' : 'sad');
  // The host talks about the people in the room, by name: the winner, or whoever came last.
  const winner = tops.length === 1 ? byId(tops[0]) : null, lastR = G.mg.results[G.mg.results.length - 1], loser = lastR && !tops.includes(lastR.pid) && ps.length > 2 ? byId(lastR.pid) : null;
  const named = winner && loser && Math.random() < 0.6 ? fmt(pick(C.MG_NAMED_LINES), { win: winner.name, lose: loser.name }) : null;
  say(!tops.length ? 'Nobody wins. Impressive, in a way.' : o.duel ? '' : named || pick(C.MG_RESULT_LINES));
  for (const p of ps) setView(p, bigView(tops.includes(p.id) ? 'YOU WIN!' : tops.length ? 'Not this time.' : 'Oof.'));
  await sleep(3200, true);
  G.mg.paid = true;
  for (const r of G.mg.results) { const p = byId(r.pid); if (p) addCoins(p, r.delta, 'mg'); }
  sfx('coin');
  if (!o.duel) {
    // Side bets pay out to anyone who picked a top earner.
    const winners = G.players.filter((p) => tops.includes(G.b.bets[p.id]));
    if (winners.length) {
      await sleep(1300, true);
      for (const w of winners) { const self = G.b.bets[w.id] === w.id; addCoins(w, self ? SELF_PAY : BET_PAY); if (self) w.dirty = (w.dirty || 0) + SELF_PAY; }
      G.mg.betWinners = winners.map((w) => w.name + (G.b.bets[w.id] === w.id ? ' (on self!)' : '')); sfx('coin');
    }
    G.b.bets = {};
  }
  await sleep(4200, true);
  fx('curtain', { close: true }); await sleep(800, true);
  G.mg = null; G.phase = 'board'; say('');
  for (const p of G.players) if (!p.pending) setView(p, waitView('Back to the board.'));
  fx('curtain', { close: false }); await sleep(600, true);
}

async function runAwards() {
  G.phase = 'awards'; G.awards = []; G.cur = -1; G.mg = null;
  for (const p of G.players) setView(p, bigView('BONUS SOUPS', 'Fingers crossed'));
  fx('banner', { text: 'BONUS SOUPS', bg: '#f0b429', color: '#2a160c', hold: 1.6, sfx: 'round' }); say('One last thing.');
  await sleep(2600, true);
  const defs = [
    { title: 'MINIGAME STAR', desc: 'Most coins from minigames', stat: 'mgCoins' },
    { title: 'RED SPACE MAGNET', desc: 'Most red spaces. A pity soup.', stat: 'reds' },
    { title: 'MARATHON BLOB', desc: 'Walked the most spaces', stat: 'walked' },
  ];
  for (const a of defs) {
    const max = Math.max(...G.players.map((p) => p.stats[a.stat]));
    const winners = max > 0 ? G.players.filter((p) => p.stats[a.stat] === max) : [];
    G.awards.push({ title: a.title, desc: a.desc, winners: winners.map((p) => p.id), value: max });
    sfx('drum'); await sleep(1900, true);
    if (winners.length) { for (const w of winners) { w.soups++; pop(w, '+1 SOUP', '#ffe08a'); sendView(w); } sfx('soup'); say(`${a.title}: ${winners.map((w) => w.name).join(' and ')}! +1 soup.`); }
    else say(`${a.title}: nobody. Embarrassing for everyone.`);
    await sleep(3000);
  }
}
function showEnd() {
  G.phase = 'end'; G.cur = -1; G.mg = null;
  const ranked = G.players.slice().sort((a, b) => placeOf(a) - placeOf(b));
  say(`${ranked[0].name} WINS BOARDOM!`);
  sfx('win'); fx('win', { big: true });
  for (const p of G.players) setView(p, isVip(p) ? { screen: 'again', place: placeOf(p) } : { ...waitView('The VIP can start another round.'), final: placeOf(p) });
  touch();
}

function backToLobby() {
  G.gen++; pendings.clear();
  G.phase = 'lobby'; G.step = null; G.mg = null; G.mgInput = null; G.awards = []; G.turn = 0; G.cur = -1; G.dice = null; G.junction = null; G.wheel = null; G.frenzy = false; G.history = []; G.b = freshBoard();
  if (G.paused) setPaused(false);
  G.players = G.players.filter((p) => p.connected || p.bot);
  for (const p of G.players) { p.coins = 10; p.soups = 0; p.pos = B.START; p.items = []; p.dirty = 0; p.stats = freshStats(); p.pending = null; p.ready = false; }
  say('Back in the lobby. Same crew? Pick your blobs and go again.');
  refreshLobbyViews();
  persist(snapshot());
}

// ---------------------------------------------------------------- admin
function adminState() {
  const cur = G.players[G.cur];
  return {
    type: 'admin_state', code: G.code, phase: G.phase, turn: G.turn, maxTurns: G.maxTurns, step: G.step, paused: G.paused, net: G.net,
    players: G.players.map((p) => ({ id: p.id, name: p.name, char: p.char, coins: p.coins, soups: p.soups, pos: p.pos, items: p.items, bot: p.bot, connected: p.connected, via: p.via || '', vip: isVip(p), waiting: !!p.pending && !p.pending.soft })),
    minigames: MINIGAMES.map((m) => ({ id: m.id, name: m.name })), forcedMg: G.forcedMg,
    spaces: B.ORDER.map((id) => ({ id, label: B.label(id) })), items: Object.entries(C.ITEMS).map(([id, it]) => ({ id, name: it.name })),
    soups: G.b.soups, cur: cur ? cur.id : null, mg: G.mg ? G.mg.name : null, undo: Math.max(0, G.history.length - 1), say: G.sayText, opts,
  };
}
if (LOCAL) window.__admin = (m) => { adminCmd(m); touch(); }; // test hook, debug mode only
const inGame = () => !['lobby', 'resume'].includes(G.phase) && G.step;
function adminCmd(m) {
  const p = m.pid ? byId(m.pid) : null;
  const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
  switch (m.cmd) {
    case 'pause': setPaused(!!m.on); break;
    case 'opt': setOpt(m.k, m.v); break;
    case 'skipwait': // answer every open question with its default, right now. Also ends a warm-up.
      if (G.mg && G.mg.lobby) G.mg.lobby.skip = true;
      for (const e of [...pendings]) if (!e.soft) e.fin(e.getDef());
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
    case 'land': // put a player on a space and play what happens there (for testing a space)
      if (p && B.NODES[m.pos] && G.phase === 'board') { p.pos = m.pos; if (m.dirty != null) p.dirty = num(m.dirty, 0, 999); G.cur = G.players.indexOf(p); landOn(p).catch(() => {}); }
      break;
    case 'set':
      if (!p) break;
      if (m.coins != null) p.coins = num(m.coins, 0, 9999);
      if (m.soups != null) p.soups = num(m.soups, 0, 99);
      if (m.pos != null && B.NODES[m.pos]) p.pos = m.pos;
      if (m.name != null && clean(m.name, 12)) p.name = clean(m.name, 12).toUpperCase();
      if (m.give && C.ITEMS[m.give] && p.items.length < MAX_ITEMS) p.items.push(m.give);
      if (m.clearItems) p.items = [];
      patchSave(p.id, { coins: p.coins, soups: p.soups, pos: p.pos, name: p.name, items: p.items });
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
      // Their move slot stays in this turn's order and is skipped when it comes up.
      if (!G.players.length) backToLobby(); else runLoop();
      break;
    }
  }
}

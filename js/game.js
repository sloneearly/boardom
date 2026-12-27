// BOARDOM game host. Runs inside the TV browser tab and is the single source of truth.
// Phones and the admin page are thin clients: the host sends each one a "view" to show,
// and they send back inputs.
//
// A game is a list of steps:  intro, then for every turn: roll (everyone at once),
// one move step per player, a minigame. Then bonus soups and the podium.
// The game saves at the start of every step, which is what makes resume, redo and undo work.
import * as C from './content.js?v=12271139';
import { hostRoom, makeCode, LOCAL, LOCAL_CODE } from './net.js?v=12271139';
import * as B from './board.js?v=12271139';
import { MINIGAMES } from './minigames.js?v=12271139';
import { blocked } from './words.js?v=12271139';
import { ODD, saveOdd, roll, showHas, menuHas } from './odd.js?v=12271139';
import * as FUN from './fun.js?v=12271139';
import { HOSTO, CAST_LINES } from './slone.js?v=12271139';
import * as MEM from './memory.js?v=12271139';
import * as PAIR from './pairs.js?v=12271139';
import { TEACH, LESSON, LESSON_TURN, LESSON_BETS, LESSON_DEALS, SPACES, MEETS, TRICKY, TRICKY_AFTER, cardFor } from './howto.js?v=12271139';

const params = new URLSearchParams(location.search);
export const SPEED = Number(params.get('speed')) || 1; // test hook: 0.05 = 20x faster
const ONLY = params.get('only');                       // test hook: always play this minigame
const SAVE_KEY = LOCAL ? 'boardom_save_local' : 'boardom_save';
const SOUP_COST = 20, SOUP_OPENER = 10; // each player's first soup goes for the opening price
const MAX_PLAYERS = 8;
const MAX_ITEMS = 2;
const ABORT = { abort: true };
const WARM = { warm: true }; // thrown inside a practice round when the warm-up ends
let scope = 0, scopeSeq = 0, cutScope = -1, warmReady = null;

// ---------------------------------------------------------------- utils
export const rand = (n) => Math.floor(Math.random() * n);
export const pick = (a) => a[rand(a.length)];
// A pool of lines is dealt like a deck: no line comes up twice until every other one has been used.
const decks = new Map();
export const vary = (a) => {
  let d = decks.get(a);
  if (!d || !d.length) { const last = d ? d.last : -1; d = a.map((_, i) => i).sort(() => Math.random() - 0.5); if (d.length > 1 && d[d.length - 1] === last) d.reverse(); }
  const i = d.pop(); d.last = i; decks.set(a, d); return a[i];
};
export const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.58;
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] !== undefined ? o[k] : ''));
// "1 coins" read as a machine wrote it (AI playtest 1). coins(n) says it right, and one1 fixes any line that slips through.
const coins = (n) => `${n} coin${n === 1 ? '' : 's'}`;
const one1 = (t) => (typeof t === 'string' ? t.replace(/(^|[^\d.,])(-?1) (dirty )?coins\b/g, '$1$2 $3coin') : t);
// Slone's own host lines (slone.js) get the spot about half the time when he has written some.
const own = (list, fallback) => (Array.isArray(list) && list.length && Math.random() < 0.5 ? vary(list) : fallback);
export const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const newId = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

// ---------------------------------------------------------------- state
// pals: 'bot>player' pairs: a bribed bot will not pick a fight with whoever paid it.
// log: what went on in the Back Room, read out at the end of the show.
const freshDeals = () => ({ offers: [], jobs: [], side: [], tips: [], snitched: {}, pals: [], log: [] });
const freshBoard = () => ({ soups: [], tax: null, gate: null, pairs: null, light: B.LIGHT_START, traps: {}, bank: 0, plan: {}, order: [], bets: {}, seen: [], deals: freshDeals(), sold: 0, slots: {}, gateTill: 0, robbed: {}, moved: {}, log: [], met: {}, lesson: false, lead: null, sys: { bets: true, deals: true }, badge: null, twist: null, hist: [], hide: false });
const G = {
  code: '', pin: '', vipId: null, net: 'opening',
  phase: 'lobby', // lobby | free | resume | intro | roll | board | mg_intro | mg | mg_results | awards | end
  mode: 'show',   // what the lobby leads to: 'show' (the board game) or 'free' (minigame free play). Picked on the TV's main menu
  freeSel: 0,     // free play: which minigame the list is on
  odd: null,      // what is wrong with this show, if anything (see odd.js). Rolled in startGame
  menuFun: 0,     // the hidden number from the last time the main menu came up
  fun: null,      // the friendly events of this show (fun.js). Rolled in startGame
  bloops: [],     // the dumb moments of the night, for the blooper reel
  ad: null, cameo: null, silly: null, vote: null, photo: null,
  players: [],
  turn: 0, maxTurns: 10, cur: -1,
  step: null,           // where the game loop is: {kind:'intro'|'roll'|'turn'|'mg'|'awards'|'end', turn, i}
  b: freshBoard(),      // everything about the board that changes during a game
  dice: null, junction: null, wheel: null, show: null, sign: null, lesson: null,
  frenzy: false, bag: [], forcedMg: null,
  sayText: '', sayId: 0, sayAt: 0, sayWho: 'hosto',
  mg: null, mgInput: null, awards: [],
  paused: false, gen: 0, history: [], resumeLeft: 0,
};
let H = { onEvent() {} };
// The lobby and the free play list both seat people between games: phones can join, pick a blob and leave.
const lobbyish = () => G.phase === 'lobby' || G.phase === 'free';
let room = null;
let SEQ = 0;
const admins = new Set();
const watchers = new Set(); // screens that only watch the TV (playtest 3)
const pendings = new Set();

// Game clock that stops while paused, so pausing freezes every timer in the game.
let pausedAt = 0, pausedTotal = 0;
// The TV draws an instant replay with the clock set back to when the frame was taken (setClock), then puts it back.
let clockAt = null;
export function setClock(ms) { clockAt = ms; }
export const gnow = () => (clockAt != null ? clockAt : (G.paused ? pausedAt : Date.now()) - pausedTotal);

// Host lines need time to be typed out and read. A sleep that follows a line never ends before that.
// Pass exact = true for timing that must not stretch (animations, minigame clocks).
let sayNeed = 0;
export const CUT_MS = 4800;
const RUSH_MS = 15000; // what is left on that clock once nearly everybody is ready
const LOBBY_MS = 60000; // the longest a warm-up lasts if somebody never taps READY

// Room settings. The host changes them on the admin page or with keys on the TV. Saved on the TV.
//   hide: keep the room code off the TV.   calm: no screen shake or flashes, on the TV and on phones.
//   talk: what typed text may reach the TV: 'open', 'mod' (hateful words blocked), 'strict' (swearing too), 'off' (no shouts).
//   slow: every question waits longer for an answer (stream delay, slow thumbs).
//   lock: nobody new can join (people already in can still come back).
//   warm: 'new' (a game everyone here has played gets a short card) or 'all' (a warm-up every time).
//   turn: seconds a player has for their turn menu before the dice roll by themselves. 0 is no limit.
//   pairs: DOUBLES. Two blobs to a team, one wallet, one turn (pairs.js).
//   pace: 'easy' gives everything on the board a third more time (fourth playtest: too fast to follow). 'quick' is the old speed.
//   off: minigames that never get picked.
const OPTS_KEY = 'boardom_opts';
//   vol: how loud the TV is, 0 to 10 each: all, music, fx (effects and crowd), voice. Applied by audio.js.
export const opts = { hide: false, calm: false, slow: false, lock: false, warm: 'new', turn: 45, pairs: false, pace: 'easy', talk: 'mod', off: [], vol: { all: 8, music: 7, fx: 8, voice: 8 } };
try { Object.assign(opts, JSON.parse(localStorage.getItem(OPTS_KEY)) || {}); } catch (e) {}
if (!Array.isArray(opts.off)) opts.off = [];
if (!opts.vol || typeof opts.vol !== 'object') opts.vol = { all: 8, music: 7, fx: 8, voice: 8 };
// The benched minigames (content.js) start switched off. This runs once per TV, so a host who ticks one back on keeps it.
if (opts.bench !== 1) { opts.off = [...new Set([...opts.off, ...C.BENCHED])]; opts.bench = 1; try { localStorage.setItem(OPTS_KEY, JSON.stringify(opts)); } catch (e) {} }
export const TURN_SECS = [20, 30, 45, 60, 90, 0];
export function setOpt(k, v) {
  if (k === 'hide' || k === 'calm' || k === 'slow' || k === 'lock' || k === 'pairs') opts[k] = !!v;
  else if (k === 'warm' && ['new', 'all'].includes(v)) opts.warm = v;
  else if (k === 'pace' && ['easy', 'quick'].includes(v)) opts.pace = v;
  else if (k === 'turn' && TURN_SECS.includes(Number(v))) opts.turn = Number(v);
  else if (k === 'talk' && ['open', 'mod', 'strict', 'off'].includes(v)) opts.talk = v;
  else if (k === 'off' && Array.isArray(v)) opts.off = v.filter((id) => MINIGAMES.some((m) => m.id === id)).slice(0, MINIGAMES.length - 3);
  else if (k === 'vol' && v && typeof v === 'object') { const nv = { ...opts.vol }; for (const q of ['all', 'music', 'fx', 'voice']) if (v[q] != null && Number.isFinite(Number(v[q]))) nv[q] = Math.max(0, Math.min(10, Math.round(Number(v[q])))); opts.vol = nv; const vp = vipOf(); if (vp) sendView(vp); }
  else return;
  try { localStorage.setItem(OPTS_KEY, JSON.stringify(opts)); } catch (e) {}
  if (k === 'calm') for (const p of G.players) sendView(p);
  if (k === 'pairs' && G.phase === 'lobby') refreshLobbyViews();
  touch();
}
// Anything typed by a player goes through here before it can show on the TV.
export const safeText = (s, fallback) => (blocked(s, opts.talk === 'off' ? 'mod' : opts.talk) ? fallback : s);
// How much longer things on the board take than they used to. Minigames keep their own time.
const pace = () => (opts.pace === 'quick' ? 1 : 1.35);
const onBoard = () => G.phase === 'board' || G.phase === 'intro' || G.phase === 'roll';
// free: this wait is not part of the practice round that is running, so ending that round does not end it.
export function sleep(ms, exact, free) {
  const gen = G.gen;
  if (!exact && onBoard()) ms *= pace();
  let end = gnow() + ms * SPEED;
  if (!exact && G.phase !== 'mg' && sayNeed > end) end = sayNeed;
  const step = Math.min(40, Math.max(8, (ms * SPEED) / 3)), sc = free ? 0 : scope;
  return new Promise((res, rej) => {
    const iv = setInterval(() => {
      if (G.gen !== gen) { clearInterval(iv); rej(ABORT); } else if (sc && sc === cutScope) { clearInterval(iv); rej(WARM); } else if (gnow() >= end) { clearInterval(iv); res(); }
    }, step);
  });
}
// Runs fn(dtSeconds, elapsedMs) about 25 times a second for ms of game time. Return true to stop early.
export function tick(ms, fn, every = 40) {
  const gen = G.gen, start = gnow(), sc = scope;
  let last = start;
  return new Promise((res, rej) => {
    const iv = setInterval(() => {
      if (G.gen !== gen) { clearInterval(iv); return rej(ABORT); }
      if (sc && sc === cutScope) { clearInterval(iv); return rej(WARM); }
      const n = gnow(), dt = (n - last) / 1000 / SPEED, el = (n - start) / SPEED; last = n;
      let stop = false;
      if (dt > 0) { try { stop = fn(dt, Math.min(el, ms)) === true; } catch (e) { clearInterval(iv); return rej(e); } }
      if (stop || el >= ms) { clearInterval(iv); res(); }
    }, every);
  });
}

// ---------------------------------------------------------------- players
const charOf = (p) => C.CHARACTERS.find((c) => c.id === p.char) || null;
const hatOf = (p) => p.hat || (charOf(p) || {}).hat || 'none';
// winRun / loseRun: minigame wins and last places in a row. redRun: red spaces in a row. lastTurns: turns spent in last place.
const freshStats = () => ({ mgCoins: 0, reds: 0, walked: 0, events: 0, mgWins: 0, winRun: 0, loseRun: 0, redRun: 0, lastTurns: 0, lastTotal: 0, ghost: 0, busted: 0, betLost: 0, betWon: 0, duels: 0 });
function makePlayer(name, extra) {
  return { id: newId(), name, char: null, coins: 10, soups: 0, pos: B.START, items: [], dirty: 0, hat: null, bot: false, conn: null, connected: false, via: '', dcAt: 0, view: null, pending: null, ready: false, lastHeckle: 0, stats: freshStats(), fun: rollPlayerFun(), award: '', ...extra };
}
function placeOf(p) {
  return 1 + sides().filter((q) => q.soups > p.soups || (q.soups === p.soups && q.coins > p.coins)).length;
}
const byId = (id) => G.players.find((p) => p.id === id);
// Doubles (pairs.js). In singles G.b.pairs is null and all of these are about one player.
const pairOf = (p) => (p && G.b.pairs && G.b.pairs.find((x) => x.ids.includes(p.id))) || null;
const mateOf = (p) => { const x = pairOf(p); return (x && byId(x.ids.find((id) => id !== p.id))) || null; };
const sides = () => (G.b.pairs ? G.b.pairs.map((x) => byId(x.ids[0]) || byId(x.ids[1])).filter(Boolean) : G.players); // one player for every wallet
const foes = (p) => { const m = mateOf(p); return G.players.filter((q) => q !== p && q !== m); };
const ours = (p, id) => { const m = mateOf(p); return !!id && (id === p.id || (!!m && id === m.id)); };
const sideName = (p) => { const x = pairOf(p); return x ? x.ids.map((id) => (byId(id) || {}).name).filter(Boolean).join(' & ') : p.name; };
const oneEach = (ps) => ps.filter((p, i) => !ps.slice(0, i).some((q) => ours(p, q.id))); // a pair is paid once
function linkPairs() { for (const x of G.b.pairs || []) { const two = x.ids.map(byId).filter(Boolean); if (two.length) PAIR.share(two, two[0].coins, two[0].soups); } }
// The VIP is the first person in, and stays the VIP through the shuffle at the start of a game.
// The TV can hand the job to the next person (V). The admin PIN changes when it does, and open admin pages are shut.
function vipOf() {
  let v = G.players.find((q) => q.id === G.vipId && q.connected && !q.bot);
  if (!v) { v = G.players.find((q) => q.connected && !q.bot); G.vipId = v ? v.id : null; }
  return v || null;
}
function isVip(p) { const v = vipOf(); return !!v && v.id === p.id; }
export function passVip(toId) {
  const hs = G.players.filter((q) => q.connected && !q.bot), cur = vipOf();
  if (hs.length < 2 || !cur) return null;
  const next = (toId && hs.find((q) => q.id === toId && q !== cur)) || hs[(hs.indexOf(cur) + 1) % hs.length]; G.vipId = next.id;
  G.pin = String(1000 + rand(9000));
  for (const a of admins) { try { a.send({ type: 'admin_bad' }); } catch (e) { /* gone */ } }
  admins.clear();
  if (lobbyish()) refreshLobbyViews(); else if (G.phase === 'end') for (const p of G.players) setView(p, isVip(p) ? { screen: 'again', place: placeOf(p) } : { ...waitView('The VIP can start another round.'), final: placeOf(p) });
  else if (G.phase === 'free' && !arcade) refreshLobbyViews();
  for (const p of G.players) sendView(p);
  toast(next, 'You are the VIP now. You have the remote.', true);
  say(`${next.name} is the VIP now.`);
  touch(); return next.name;
}
function publicPlayer(p) {
  const plan = G.b.plan[p.id];
  return {
    id: p.id, name: p.name, char: p.char, hat: funHat(p), coins: p.coins, soups: p.soups, pos: p.pos, items: p.items, bot: p.bot,
    connected: p.connected || p.bot, place: placeOf(p), ready: !!p.ready, asking: !!p.pending && !p.pending.soft, vip: isVip(p), egg: !!p.egg,
    shiny: !!(p.fun && p.fun.shiny), fan: !!(p.fun && p.fun.fan), sidekick: !!(p.fun && p.fun.sidekick), auto: !!p.autograph, soop: p.soop || 0, fav: !!G.fun && G.fun.fav === p.id,
    roll: plan && !plan.done ? plan.roll : null, toSoup: G.b.soups.length ? toSoup(p.pos) : null, badge: !!G.b.badge && G.b.badge.pid === p.id,
    mate: (mateOf(p) || {}).id || null, wish: p.wish || null,
  };
}
function me(p) {
  const c = charOf(p);
  // dirty: coins from deals and illegal bets. Only the player's own phone is told, so they know what Security could take.
  return { id: p.id, name: p.name, char: p.char, hat: funHat(p), shiny: !!(p.fun && p.fun.shiny), gold: !!(p.fun && p.fun.gold), award: p.award || '', color: c ? c.color : '#888', coins: p.coins, soups: p.soups, dirty: Math.min(p.dirty || 0, p.coins), place: placeOf(p), mate: (mateOf(p) || {}).name || '', vip: isVip(p), pin: isVip(p) ? G.pin : undefined, inGame: !lobbyish(), items: p.items.map((i) => C.ITEMS[i].name),
    // the VIP's menu (playtest 3): who the VIP can be handed to, the TV's volume, and whether this is free play or a show
    ...(isVip(p) ? { free: G.mode === 'free' || (!!arcade && arcade.from === 'lobby'), arcade: !!arcade && arcade.from === 'lobby', vol: opts.vol, warmup: G.phase === 'mg_intro' && !!(G.mg && G.mg.practice), people: G.players.filter((q) => q !== p && q.connected && !q.bot).map((q) => ({ id: q.id, name: q.name, char: q.char, hat: hatOf(q) })) } : {}) };
}

// What the TV renderer reads every frame.
export function state() {
  const demo = G.mg && G.mg.demo;
  return {
    phase: G.phase, code: G.code, pin: G.pin, net: G.net, local: LOCAL,
    players: (demo ? [...G.players, ...demo.crew] : G.players).map(publicPlayer), turn: G.turn, maxTurns: G.maxTurns,
    cur: G.cur, dice: G.dice, junction: G.junction, wheel: G.wheel, show: G.show, menu: G.menu, scene: G.scene, sign: G.sign, lesson: G.lesson, call: G.call, focus: G.focus, stage: G.stage, b: G.b,
    say: G.sayText, sayId: G.sayId, sayAt: G.sayAt, sayWho: G.sayWho, frenzy: G.frenzy,
    mg: demo ? { ...G.mg, pids: demo.pids, teams: demo.teams, solo: demo.solo, people: G.mg.pids } : G.mg, awards: G.awards, tapes: G.tapes || [], characters: C.CHARACTERS, soupCost: soupPrice(1, G.players[G.cur] || G.players.find((p) => soupPrice(1, p) < SOUP_COST)), paused: G.paused, resumeLeft: G.resumeLeft,
    maxPlayers: MAX_PLAYERS, opts, mode: G.mode, watching: watchers.size, freeSel: G.freeSel, arcade: !!arcade, odd: oddPublic(), voidAt: G.voidAt || 0, fun: funPublic(),
  };
}

export function sfx(name) { H.onEvent({ kind: 'sfx', name }); }
function pop(p, text, color) { H.onEvent({ kind: 'pop', pid: p.id, text: G.fun && G.fun.sandwich ? text.replace(/SOUPS?\b/, 'SANDWICH') : text, color }); }
export function say(text, who) {
  if (G.fun && text) ({ text, who } = funSay(text, who));
  if (who === 'hosto!') who = 'hosto';
  text = one1(text);
  if (G.odd && G.odd.last && text && (who || 'hosto') === 'hosto') text = fading(text);
  G.sayText = text; G.sayWho = who || 'hosto'; G.sayId++; G.sayAt = gnow();
  sayNeed = text ? gnow() + Math.min(6500, 650 + text.length * 62) * (onBoard() ? pace() : 1) * SPEED : 0;
  touch();
}
// Tells the TV to show something off: a banner, the dice, the curtain. No effect on the rules.
export function fx(name, data) { H.onEvent({ kind: 'fx', name, ...(data || {}) }); }

function sendView(p) {
  if (!p.conn || !p.view) return;
  let v = p.pending && p.view.token === p.pending.token ? { ...p.view, duration: p.pending.left() } : p.view;
  if (v.screen === 'cut' && G.menu) v = { ...v, duration: Math.max(0, G.menu.end - gnow()) };
  if (v.hk) v = { ...v, hk: hecklesOf(p) }; // a secret heckle, or the party horn, is one more button for this phone only
  if (v.screen === 'wait' || v.screen === 'big') { const st = statusOf(p, v); if (st) v = { ...v, status: st }; if (v.screen === 'wait' && G.phase === 'board' && !G.b.hide && G.step && ['turn', 'roll'].includes(G.step.kind)) v = { ...v, peek: peekOf(p), bet: G.step.kind === 'turn' ? betState(p) : null }; }
  if (G.mg && G.mg.fun && G.mg.fun.skin && (v.screen === 'fp' || v.screen === 'steer')) v = { ...v, skin: true };
  if (G.fun && G.fun.sandwich && typeof v.prompt === 'string') v = { ...v, prompt: v.prompt.replace(/GOLDEN SOUP/g, 'GOLDEN SANDWICH') };
  p.conn.send({ type: 'view', view: v, me: me(p), paused: G.paused, calm: opts.calm, warm: warmOf(p), deals: dealsFor(p) });
}
// 1 while a warm-up is running and this player has not tapped READY, 2 once they have, 0 otherwise.
const warmOf = (p) => (G.mg && G.mg.lobby && G.mg.pids.includes(p.id) ? (p.ready ? 2 : 1) : 0);
// The first-person views also say which game it is, so the phone knows what the walls are made of (places.js).
export function setView(p, view) { if (view && G.mg && (view.screen === 'fp' || view.screen === 'fpmap')) view.place = G.mg.id; p.view = view; sendView(p); }
// What a waiting phone says at the top, in big plain words: whose turn it is, or who is playing.
// (AI playtest 1: two thirds of the night was spent on screens that never said.)
function statusOf(p, v) {
  const ph = G.phase || '';
  if (!G.players.length || lobbyish() || !['board', 'mg_cut', 'mg_intro', 'mg', 'mg_replay', 'mg_results'].includes(ph)) return null;
  const m = G.mg;
  if (m && ph.startsWith('mg')) {
    const names = m.pids.map((id) => byId(id)).filter(Boolean).map((q) => q.name), line = m.duel ? `Duel: ${names.join(' vs ')}` : m.name;
    if (m.pids.includes(p.id) && ph === 'mg' && !m.practice && isOut(m.data, p.id)) return { big: 'YOU ARE OUT', line: `Watching ${m.name}` };
    return m.pids.includes(p.id) ? { big: 'YOU ARE PLAYING', line, mine: true } : { big: 'YOU ARE WATCHING', line };
  }
  const cur = G.cur >= 0 ? G.players[G.cur] : null;
  if (!cur) return null;
  if (mateOf(p) === cur) return v.screen === 'big' ? null : { big: 'YOUR TURN', line: `${cur.name} is walking.`, mine: true };
  if (cur === p) return v.screen === 'big' ? null : { big: 'YOUR TURN', line: 'Watch your blob on the TV.', mine: true }; // a big screen on your own turn says it already
  // how long until it is their go, or proof that they already had it
  const st = G.step, at = st && st.kind === 'turn' ? G.b.order.slice(st.i + 1).findIndex((id) => ours(p, id)) : -1, had = (G.b.moved || {})[p.id];
  const mine = at === 0 ? ' You are next.' : at > 0 ? ` You go in ${at + 1} turns.` : had ? ` You rolled ${had.roll} this round.` : '';
  return { big: 'NOT YOUR TURN', line: `${sideName(cur)} ${pairOf(cur) ? 'are' : 'is'} up.${mine}` };
}
// Re-sends every waiting phone, so its status line follows the turn.
function refreshWaiting() { for (const p of G.players) if (p.view && (p.view.screen === 'wait' || p.view.screen === 'big')) sendView(p); }
// A small real-time message for the screen a phone is already showing (no redraw). Used by Blob Ops.
export function cast(p, d) { if (p.conn) p.conn.send({ type: 'mg', d }); }
export function waitView(msg) { return { screen: 'wait', msg: msg || vary(C.WAIT_LINES), hk: G.phase !== 'lobby' ? C.HECKLES : null }; }
const bigView = (text, sub) => ({ screen: 'big', text, sub: sub || '', hk: C.HECKLES });
// Big words over whatever the phone shows, which stays put but cannot be tapped. ms: how long it stays up.
const holdUp = (p, text, ms, me, sub) => { if (p.conn) p.conn.send({ type: 'hold', text, ms: ms || 2500, me: !!me, sub: sub || '' }); };
// Minigames that read raw taps register a handler here. Pass null to stop.
export function onInput(fn) { G.mgInput = fn; }
// ---- the warm-up keeps an eye on who has got it. The TV's ready list says so for each player.
// did: a game calls this when somebody does the thing it is about ("STOLE ONE!"). It means nothing outside a warm-up.
export function did(p, text) { const m = G.mg; if (!p || p.bot || !m || !m.lobby || (m.did[p.id] && m.did[p.id] === text)) return; m.did[p.id] = text; sfx('pick'); touch(); }
// Has this phone been used at all? A message that only says "still here" does not count.
function noticed(p, m) {
  const w = G.mg, a = w.active; if (a[p.id] === 1) return; const was = a[p.id] || (a[p.id] = { x: m.x, y: m.y, a: m.a, h: m.h });
  const far = (k, by) => Number.isFinite(m[k]) && Number.isFinite(was[k]) && Math.abs(m[k] - was[k]) > by;
  const used = ['tap', 'pad', 'score', 'stick', 'input'].includes(m.type) ? !m.rdy : m.type === 'ops' ? far('x', 0.5) || far('y', 0.5) || far('a', 0.4) || m.sh > 0 || m.b1 || m.b2 > 0
    : m.type === 'joy' ? Math.hypot(m.x || 0, m.y || 0) > 0.3 || m.a > 0 : m.type === 'kart' ? far('h', 0.15) || m.b : m.type === 'g' ? (m.act === 'aim' ? far('x', 25) || far('y', 25) : !!m.act) || Math.hypot(m.x || 0, m.y || 0) > 0.3 || m.n > 0 : false;
  if (used) { a[p.id] = 1; touch(); }
}

function addCoins(p, n, why) {
  const before = p.coins;
  p.coins = Math.max(0, p.coins + n);
  const d = p.coins - before;
  if (why === 'mg') p.stats.mgCoins += Math.max(0, d);
  if (d < 0 && (p.dirty || 0) > p.coins) p.dirty = p.coins; // spent dirty money is gone for good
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
  say(`${p.name}'s Shield blocks ${what}.`);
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
    const gen = G.gen, token = ++SEQ, sc = scope;
    const getDef = () => (typeof def === 'function' ? def() : def);
    if (opts.slow && !view.exact) timeoutMs *= 1.6; // exact: the turn menu, which has its own setting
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
      if (sc && sc === cutScope) { stop(); if (p.pending === entry) p.pending = null; return reject(WARM); }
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
    phase: lobbyish() ? 'lobby' : 'game', mode: G.mode,
    players: G.players.map((p) => ({ id: p.id, name: p.name, char: p.char, hat: p.hat || null, coins: p.coins, soups: p.soups, pos: p.pos, items: p.items, dirty: p.dirty || 0, bot: p.bot, stats: p.stats, egg: !!p.egg, fun: p.fun, award: p.award || '', autograph: !!p.autograph, soop: p.soop || 0, golddie: !!p.golddie, wish: p.wish || null })),
    turn: G.turn, maxTurns: G.maxTurns, step: G.step, b: G.b, frenzy: G.frenzy, bag: G.bag, forcedMg: G.forcedMg, odd: G.odd, fun: G.fun, bloops: G.bloops,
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
    const m = mateOf(byId(pid)), sm = m && snap.players.find((q) => q.id === m.id); if (sm) for (const k of ['coins', 'soups']) if (fields[k] != null) sm[k] = fields[k];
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
  for (const p of G.players) PAIR.unshare(p);
  const old = new Map(G.players.map((p) => [p.id, p]));
  G.code = s.code; G.pin = s.pin; G.mode = s.mode === 'free' ? 'free' : 'show';
  G.players = s.players.map((sp) => {
    const data = { ...sp, items: (sp.items || []).slice(), pos: B.NODES[sp.pos] ? sp.pos : B.START, stats: { ...freshStats(), ...sp.stats } };
    const o = old.get(sp.id);
    if (o) { Object.assign(o, data, { pending: null, ready: false }); return o; } // keep the object: live connections point at it
    return makePlayer(sp.name, { ...data, dcAt: Date.now() });
  });
  G.turn = s.turn; G.maxTurns = s.maxTurns; G.step = s.step; G.frenzy = s.frenzy; G.bag = s.bag || []; G.forcedMg = s.forcedMg || null;
  G.odd = s.odd ? { ...s.odd, gone: null } : null;
  G.fun = s.fun || null; G.bloops = s.bloops || []; G.ad = null; G.cameo = null; G.silly = null; G.vote = null; G.photo = null;
  G.b = { ...freshBoard(), ...JSON.parse(JSON.stringify(s.b || {})) };
  G.b.deals = { ...freshDeals(), ...(G.b.deals || {}) }; linkPairs();
  for (const o of G.b.deals.offers) { const f = G.players.find((p) => p.id === o.from); if (f) f.coins += o.amount; } // offers in flight are refunded: their timers died with the old run
  G.b.deals.offers = [];
}

let touchTimer = null;
function touch() {
  if (touchTimer) return;
  touchTimer = setTimeout(() => {
    touchTimer = null;
    if (lobbyish()) persist(snapshot());
    if (admins.size) { const s = adminState(); for (const a of admins) a.send(s); }
  }, 120);
}

// ---------------------------------------------------------------- room + connections
export function boot(hooks) {
  H = hooks;
  const save = params.has('fresh') ? null : loadSave();
  let from = 'new', age = 0;
  if (save && Date.now() - save.t < 12 * 3600e3 && (!LOCAL || save.code === LOCAL_CODE)) {
    applySnapshot(save); age = Date.now() - save.t;
    if (save.phase === 'lobby') { G.phase = 'lobby'; from = 'lobby'; say("We're back. You didn't see that."); }
    else { G.phase = 'resume'; from = 'resume'; G.resumeLeft = 10; resumeCountdown(); }
  } else newRoom();
  openRoom();
  setInterval(lobbyJanitor, 4000);
  // The TV uses this to decide whether to play the opening: a refreshed tab goes straight back to the room.
  return { from, age, people: G.players.filter((p) => !p.bot).length };
}
// The live picture for a screen that only watches. room.call needs the direct route (net.js).
export function watchCall(peerId, stream) { return room && room.call ? room.call(peerId, stream) : null; }
// The TV tells the host when its main menu is up, so the VIP's phone can pick a place on it too (playtest 3).
export function setFront(on) { on = !!on; if (on === !!G.front) return; G.front = on; refreshLobbyViews(); }
// The main menu picked what the room is for. The room itself (code, phones, seats) stays the same.
export function setMode(mode) {
  if (arcade || !lobbyish()) return;
  const m = mode === 'free' ? 'free' : 'show';
  if (G.phase === 'free') G.phase = 'lobby';
  if (m !== G.mode || !G.players.length) say(m === 'free' ? vary(FREE_HELLO) : 'Grab your phone and join the show!');
  G.mode = m;
  refreshLobbyViews(); touch();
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
  if (!lobbyish()) return;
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
    if (lobbyish()) refreshLobbyViews();
  };
  conn.onmsg = (m) => {
    if (!m || typeof m !== 'object') return;
    if (m.type === 'hello' && m.role === 'admin') {
      if (String(m.pin) === String(G.pin) || (LOCAL && m.pin === 'local')) { role = 'admin'; admins.add(conn); conn.send({ type: 'admin_ok' }); conn.send(adminState()); }
      else conn.send({ type: 'admin_bad' });
      return;
    }
    if (role === 'admin' && !admins.has(conn)) role = null; // shut out when the VIP changed
    if (role === 'admin') { if (m.type === 'admin') { try { adminCmd(m); } catch (e) { console.error('admin command failed', e); } touch(); } return; }
    // A screen that only watches: it gets a live picture of the TV and nothing else. It never takes a seat.
    if (m.type === 'hello' && m.role === 'watch') { role = 'watch'; watchers.add(conn); conn.send({ type: 'watching', code: G.code }); touch(); }
    if (role === 'watch') { if (m.peer && (m.type === 'hello' || m.type === 'peer')) H.onEvent({ kind: 'watch', peer: String(m.peer).slice(0, 80), conn }); return; }
    if (m.type === 'hello' && m.role === 'phone') {
      role = 'phone';
      const p = m.pid && byId(m.pid);
      if (p) attach(p); else conn.send({ type: 'need_join', inProgress: !lobbyish() });
      return;
    }
    if (role !== 'phone') return;
    if (m.type === 'join' && !conn.player) {
      let name = safeText(clean(m.name, 12).toUpperCase(), '') || 'NO NAME';
      if (!lobbyish()) {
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
      if (p.fun.shiny) { toast(p, 'You are shiny.', true); fx('shiny', { pid: p.id }); }
      return;
    }
    if (conn.player) handlePhone(conn.player, m);
  };
  conn.onclose = () => {
    admins.delete(conn); if (watchers.delete(conn)) touch();
    const p = conn.player;
    if (p && p.conn === conn) {
      p.conn = null; p.connected = false; p.dcAt = Date.now(); touch();
      if (lobbyish()) refreshLobbyViews();
    }
  };
}

function handlePhone(p, m) {
  if (m.type === 'heckle') {
    const now = Date.now();
    const hk = hecklesOf(p);
    if (G.phase !== 'lobby' && now - p.lastHeckle > 1200 && hk[m.i]) { p.lastHeckle = now; H.onEvent({ kind: 'heckle', pid: p.id, text: hk[m.i], special: m.i >= C.HECKLES.length }); }
    return;
  }
  if (m.type === 'shout') { // free text, up to 10 characters
    const now = Date.now(), s = clean(m.text, 10).toUpperCase();
    if (opts.talk !== 'off' && G.phase !== 'lobby' && s && now - p.lastHeckle > 1500) { p.lastHeckle = now; const line = safeText(s, 'BLEEP!'); H.onEvent({ kind: 'heckle', pid: p.id, text: line, own: true }); if (line !== 'BLEEP!' && Math.random() < 0.35) G.b.quote = { a: p.id, text: line }; }
    return;
  }
  if (m.type === 'pause') { if (isVip(p) && !lobbyish() && G.phase !== 'resume') setPaused(!G.paused); return; } // the VIP can stop the show from their phone
  // The VIP's menu (playtest 3). These work while paused too: the pause screen is where the VIP finds them.
  if (m.type === 'givevip') { if (isVip(p)) passVip(m.to); return; }
  if (m.type === 'vol') { if (isVip(p) && ['all', 'music', 'fx', 'voice'].includes(m.k)) setOpt('vol', { [m.k]: Number(m.v) }); return; }
  // The VIP has seen enough: skips the title or the card, or ends the warm-up for everybody. Works from the pause screen too.
  if (m.type === 'startnow') { if (isVip(p) && G.lesson) { if (G.paused) setPaused(false); G.lesson.skip = true; sfx('pick'); return; } if (isVip(p) && G.mg && (G.phase === 'mg_cut' || G.phase === 'mg_intro')) { if (G.paused) setPaused(false); G.mg.skip = true; sfx('pick'); } return; }
  if (m.type === 'quitmg') { if (isVip(p) && arcade && arcade.from === 'lobby') { if (G.paused) setPaused(false); stopArcade(); say('Stopped. Pick another one.'); sfx('back'); } return; }
  if (m.type === 'endshow') { if (isVip(p) && inGame() && !arcade) { if (G.paused) setPaused(false); if (m.how === 'lobby') backToLobby(); else if (G.step.kind !== 'end' && G.step.kind !== 'awards' && G.step.kind !== 'silly') { interrupt(); say('The VIP calls it. Straight to the results!'); G.step = { kind: 'awards' }; runLoop(); } } return; }
  if (m.type === 'menu') { if (isVip(p) && lobbyish() && !arcade) { if (G.phase === 'free') { G.phase = 'lobby'; refreshLobbyViews(); } H.onEvent({ kind: 'menu' }); } return; }
  if (m.type === 'front') { if (isVip(p) && G.front && ['up', 'down', 'left', 'right', 'ok', 'back'].includes(m.btn)) H.onEvent({ kind: 'front', btn: m.btn }); return; }
  if (G.paused) return;
  if (m.type === 'aim') { const c = G.scene; if (c && c.kind === 'steal' && c.stage === 'pick' && c.pid === p.id && c.list.includes(m.pid)) { c.aim = m.pid; sfx('tick'); touch(); } return; } // the thief's cursor moves over the faces on the TV
  if (m.type === 'ready') { if (warmReady) warmReady(p); return; }
  if (m.type === 'rate') { if (G.mg && G.phase === 'mg_results' && G.mg.rated && !G.mg.rated[p.id]) { G.mg.rated[p.id] = 1; MEM.rate(G.mg.id, !!m.up, !!G.mg.duel); toast(p, m.up ? 'Noted. More of that.' : 'Noted. Less of that.', true); } return; }
  if (m.type === 'cut') { cutMsg(p, m); return; } // doubles: how the pot is split
  if (m.type === 'look') { const q = G.menu; if (q && q.pair && q.pair.includes(p.id) && q.total == null) { if (m.on) { q.look = true; q.looker = p.id; q.ahead = B.reach(p.pos, 12, G.b.gate); } else if (q.looker === p.id) { q.look = false; q.looker = null; } touch(); return; } if (q && q.pid === p.id && q.look !== !!m.on) { q.look = !!m.on; touch(); } return; } // the map page is open on their phone: the TV pulls back
  if (m.type === 'sync') { if (G.show && G.show.pid === p.id && G.show.stop == null && G.show.val == null) { G.show.t0 = gnow(); touch(); } return; } // the phone's needle just started: the TV's starts with it
  if (m.type === 'betslip') { const cur = G.players[G.cur], b = G.b.bets[p.id]; if (G.phase === 'board' && G.step && G.step.kind === 'turn' && !p.pending && !(cur && ours(p, cur.id)) && !(b && b.stake)) { delete G.b.bets[p.id]; offerBet(p); } return; } // the BET button on a waiting phone
  if (m.type === 'deal') { try { handleDeal(p, m); } catch (e) { console.error('deal failed', e); } return; }
  if (G.mg && G.mg.lobby && !lobbyish()) noticed(p, m);
  if (m.type === 'input') { if (p.pending && m.token === p.pending.token) p.pending.fin(m.value); return; }
  if (m.type === 'tap' || m.type === 'score' || m.type === 'stick' || m.type === 'pad' || m.type === 'ops' || m.type === 'joy' || m.type === 'kart' || m.type === 'g') { if (G.mgInput) G.mgInput(p, m); return; }
  if (m.type === 'award') { if (G.phase !== 'end' && G.phase !== 'silly') { p.award = safeText(clean(m.text, 24).toUpperCase(), ''); sendView(p); toast(p, p.award ? `Award saved: ${p.award}` : 'Award cleared.', true); } return; }
  if (m.type === 'vote') { if (G.vote && G.vote.open && G.vote.opts.includes(m.pid) && m.pid !== p.id && !G.vote.votes[p.id]) { G.vote.votes[p.id] = m.pid; sfx('pick'); setView(p, waitView('Vote in. Look at the TV.')); touch(); } return; }
  if (m.type === 'skip' && isVip(p)) { if (G.mg && G.mg.replay) G.mg.replay.skip = true; if (G.ad) G.ad.skip = true; return; }
  if (m.type === 'stay') { if (G.odd && G.odd.gone === p.id && stayMore) stayMore(); return; }
  if (G.phase === 'void' && isVip(p) && m.type === 'void') { leaveVoid(); return; }
  if (G.phase === 'free' && isVip(p) && m.type === 'free') { freeCmd(m.act, m.i); return; }
  if (lobbyish()) {
    if (m.type === 'pickchar') {
      if (m.char === null) p.char = null;
      else {
        const c = C.CHARACTERS.find((x) => x.id === m.char);
        if (c && !G.players.some((q) => q !== p && q.char === c.id)) { p.char = c.id; p.hat = null; sfx('pick'); }
      }
      refreshLobbyViews();
    }
    if (m.type === 'pickhat') { // null = back to the wardrobe
      if (m.hat === null) p.hat = null; else if ((C.HATS.includes(m.hat) || (p.fun && m.hat === p.fun.hat)) && p.char) { p.hat = m.hat; sfx('pick'); }
      refreshLobbyViews();
    }
    if (m.type === 'mate' && opts.pairs) pickMate(p, m.pid);
    if (isVip(p)) {
      if (m.type === 'opt' && (m.k === 'calm' || m.k === 'slow' || m.k === 'turn' || m.k === 'pairs')) { setOpt(m.k, m.k === 'turn' ? m.v : !!m.v); refreshLobbyViews(); } // the comfort switches and the turn timer, from the VIP's phone
      if (m.type === 'start') startGame(m.turns);
      if (m.type === 'freeplay') enterFree();
      if (m.type === 'addbot') addBot();
      if (m.type === 'rmbot') removeBot(m.pid);
    }
  }
  if (G.phase === 'end' && m.type === 'again' && isVip(p) && gnow() >= (G.againAt || 0)) backToLobby();
}

function refreshLobbyViews() {
  if (!lobbyish()) return;
  const allPicked = G.players.length > 0 && G.players.every((q) => q.char);
  const slow = G.players.filter((q) => !q.char).map((q) => q.name); // named on the VIP phone, who can start anyway
  const pr = pairsView();
  for (const p of G.players) {
    if (p.bot) continue;
    if (G.front && isVip(p)) p.view = { screen: 'tvpad' }; // the TV is on its title or main menu: the VIP's phone is its remote, blob or no blob yet
    else if (!p.char) p.view = { screen: 'pickchar', chars: C.CHARACTERS.map((c) => ({ id: c.id, name: c.name, color: c.color, taken: G.players.some((q) => q !== p && q.char === c.id) })) };
    else if (!p.hat) p.view = { screen: 'outfit', char: p.char, hats: p.fun && p.fun.hat ? [p.fun.hat, ...C.HATS] : C.HATS, rare: (p.fun && p.fun.hat) || null, own: (charOf(p) || {}).hat || 'none' };
    else if (G.phase === 'free') p.view = isVip(p) ? freeRemote() : { ...waitView('The VIP is picking a minigame.'), canRepick: true };
    else if (isVip(p)) p.view = { screen: 'vip', mode: G.mode, count: G.players.length, bots: G.players.filter((q) => q.bot).length, botList: botList(), allPicked, picking: slow, max: MAX_PLAYERS, calm: opts.calm, slow: opts.slow, turn: opts.turn, secs: TURN_SECS, pairs: opts.pairs, partner: pr && pr(p) };
    else p.view = { ...waitView(G.mode === 'free' ? 'You are in! The VIP picks the minigames.' : 'You are in! The VIP starts the game when everyone is here.'), canRepick: true, partner: pr && pr(p) };
    sendView(p);
  }
  touch();
}

// Doubles, before the show: who everybody has tapped. Both phones have to say yes.
function pairsView() {
  if (!opts.pairs || G.mode === 'free') return null;
  const { pairs } = PAIR.matched(G.players), at = (p) => { const x = pairs.find((q) => q.includes(p)); return x ? x.find((q) => q !== p) : null; };
  return (p) => ({ mate: (at(p) || {}).name || '', wish: (byId(p.wish) || {}).name || '', asked: at(p) ? [] : G.players.filter((q) => q !== p && q.wish === p.id && !at(q)).map((q) => q.name),
    list: G.players.filter((q) => q !== p).map((q) => ({ id: q.id, label: q.name, char: q.char, hat: q.hat, bot: q.bot, mine: at(p) === q, asks: q.wish === p.id && !at(q), picked: p.wish === q.id, taken: !!at(q) && at(q) !== p })) });
}
function pickMate(p, id) {
  const q = byId(id); if (!q || q === p) return;
  if (p.wish === id) { p.wish = null; sfx('back'); refreshLobbyViews(); return; } // a second tap takes it back
  const was = PAIR.matched(G.players).pairs.length; p.wish = id; const got = PAIR.matched(G.players).pairs, mine = got.find((x) => x.includes(p));
  if (mine) { sfx('event'); say(`${mine[0].name} and ${mine[1].name} are a pair.`); for (const m of mine) toast(m, `You are with ${mine.find((x) => x !== m).name}.`, true); }
  else { sfx('pick'); toast(q, `${p.name} wants you as a partner.`, true); }
  void was; refreshLobbyViews();
}
function addBot() {
  if (G.players.length >= MAX_PLAYERS) return null;
  const freeChar = shuffle(C.CHARACTERS).find((c) => !G.players.some((q) => q.char === c.id));
  const name = C.BOT_NAMES.find((n) => !G.players.some((q) => q.name === n)) || 'BOT ' + (G.players.length + 1);
  const p = makePlayer(name, { bot: true, char: freeChar ? freeChar.id : null });
  G.players.push(p); sfx('join');
  if (lobbyish()) refreshLobbyViews();
  touch();
  return p;
}
// Takes out the bot named, or the last one in. Only bots: a person who left keeps their seat for a moment.
function removeBot(pid) {
  const i = pid ? G.players.findIndex((p) => p.id === pid && p.bot) : G.players.map((p) => p.bot).lastIndexOf(true);
  if (i >= 0) { G.players.splice(i, 1); sfx('back'); refreshLobbyViews(); }
}
const botList = () => G.players.filter((q) => q.bot).map((q) => ({ id: q.id, name: q.name, char: q.char }));

// Keyboard shortcuts on the TV.
export function key(k) {
  if (G.ad && !G.ad.skip) { G.ad.skip = true; return; } // a commercial break: any button gets back to the show
  if (G.phase === 'resume') { if (k === 'enter') { G.resumeLeft = 0; resumeGame(); } if (k === 'n') { localStorage.removeItem(SAVE_KEY); newRoom(); openRoom(); } return; }
  if ((k === 'space' || k === 'p') && !lobbyish()) setPaused(!G.paused);
  if (G.phase === 'lobby') { if (k === 'enter') { if (G.mode === 'free') enterFree(); else startGame(10); } if (k === 'b') addBot(); if (k === 'x') removeBot(); }
  else if (G.phase === 'void') { if (k === 'escape') leaveVoid(); }
  else if (G.phase === 'free') { if (k === 'up' || k === 'down' || k === 'left' || k === 'right') freeCmd(k); if (k === 'enter') freeCmd('play'); if (k === 'escape') freeCmd('back'); if (k === 'b') addBot(); if (k === 'x') removeBot(); }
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
// Anyone still on the blob screen when the VIP starts gets a blob picked for them. Nobody can hold the room
// on that screen (AI playtest 1: one player sat on it while seven waited, and nothing said who).
function pickForSlow() {
  for (const p of G.players) if (!p.char) { const c = C.CHARACTERS.find((x) => !G.players.some((q) => q.char === x.id)); if (c) { p.char = c.id; p.hat = null; toast(p, `The show picked ${c.name} for you.`); } }
}
const STAGED = !LOCAL || params.has('stage'); // the test bench gets everything from the first round unless it asks
function startGame(turns) {
  if (G.phase === 'lobby' && G.players.length) pickForSlow();
  if (G.phase !== 'lobby' || !G.players.length || !G.players.every((q) => q.char)) return;
  G.maxTurns = [5, 10, 15].includes(turns) ? turns : 10;
  for (const p of G.players) { p.coins = 10; p.soups = 0; p.pos = B.START; p.items = []; p.dirty = 0; p.stats = freshStats(); }
  bigRun = 0; lastFam = null; duelBag = [];
  if (opts.pairs) while (G.players.length < MAX_PLAYERS && (G.players.length < 4 || G.players.length % 2)) addBot(); // two pairs at least, and nobody on their own
  const two = opts.pairs ? shuffle(PAIR.pairUp(G.players, shuffle)) : null;
  G.players = two ? two.flat() : shuffle(G.players);
  G.b = freshBoard();
  if (two) { G.b.pairs = two.map((x, i) => ({ ids: x.map((p) => p.id), color: PAIR.PAIR_COLORS[i] })); for (const p of G.players) p.coins = 10 * 2; linkPairs(); } // both put their ten coins in
  // A short game gets more soups on the floor, or nobody reaches one before it ends. Big groups get one more.
  const want = (G.maxTurns <= 10 ? 3 : 2) + (G.players.length >= 5 ? 1 : 0);
  while (G.b.soups.length < want) G.b.soups.push(newSoupSpot(B.START, !G.b.soups.length));
  G.b.tax = ghostSpot(); // the Tax Ghost is on the floor from the first turn
  for (const p of G.players) if (!p.hat) p.hat = (charOf(p) || {}).hat || 'none';
  G.bag = []; G.turn = 0; G.frenzy = false; G.history = []; G.awards = [];
  G.odd = rollShow();
  G.fun = rollShowFun(); G.bloops = []; G.ad = null; G.cameo = null; G.silly = null; G.vote = null; G.photo = null;
  for (const p of G.players) { p.autograph = false; p.soop = 0; p.golddie = !G.odd.last && FUN.hit('golddie'); if (p.golddie) FUN.markSeen('golddie'); }
  // Somebody new at the table: the first round is dice, coins, soup and one minigame. The rest opens one round at a time.
  if (STAGED && MEM.newcomers(G.players).length) { G.b.sys = { bets: false, deals: false }; G.b.lesson = !opts.pairs && !(G.odd && G.odd.last); }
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
  if (st.kind === 'awards') return { kind: 'silly' };
  if (st.kind === 'silly') return { kind: 'end' };
  return st;
}

// Two or more people from the last show are back: Hosto brings it up.
async function lastNight() {
  const n = MEM.lastNight(), here = G.players.filter((p) => !p.bot).map((p) => p.name); if (!n || (n.names || []).filter((q) => here.includes(q)).length < 2 || !here.includes(n.win)) return;
  say(fmt(vary(C.LAST_NIGHT), { win: n.win, n: n.soups })); await sleep(1800);
  const t = (n.thefts || []).find((x) => here.includes(x.a) && here.includes(x.b)); if (t) { say(fmt(vary(C.LAST_THEFT), { a: t.a, b: t.b })); await sleep(1800); }
}
// A lesson: one picture at a time on the TV and the same picture on every phone. Each stays up while the next arrives.
// cards come from howto.js. each(i) runs as card i goes up. The VIP can skip it.
async function runLesson(title, cards, each) {
  const o = { cost: SOUP_COST, first: SOUP_OPENER }, L = G.lesson = { k: -1, at: 0, skip: false, title, cards: cards.map((c) => ({ pic: c.pic, big: c.big, small: fmt(c.small, o) })) };
  for (let i = 0; i < cards.length && !L.skip; i++) {
    L.k = i; L.at = gnow(); sfx(cards[i].pic === 'soup' ? 'soup' : 'pick');
    for (const p of G.players) setView(p, { screen: 'lesson', title, cards: L.cards.slice(0, i + 1), skip: isVip(p) ? 'SKIP THIS' : '' });
    say(fmt(cards[i].say, o)); if (each) each(i);
    const end = Math.max(sayNeed + 700 * SPEED, gnow() + 3600 * SPEED); while (gnow() < end && !L.skip) await sleep(60, true);
  }
  G.lesson = null; say('');
}
// Somebody new is playing, so the first minute is about how to win: at the end the whole loop is up, soup, coins, dice, minigames.
async function boardLesson() {
  say(C.INTRO_LINES[0]); await sleep(1500);
  await runLesson('', LESSON);
  if (G.players.length > 1) { const f = G.players[0]; fx('banner', { text: `${f.name} GOES FIRST`, sub: 'THEN DOWN THE LIST', char: f.char, bg: charOf(f) ? charOf(f).color : '#4a6fd1', hold: 1.8 }); for (const p of G.players) setView(p, bigView(p === f ? 'YOU GO FIRST' : `YOU GO ${ORDER[G.players.indexOf(p)]}`, 'Every round')); await sleep(2600, true); }
}
const ORDER = ['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH'];
let crashKey = '', crashCount = 0;
async function runLoop() {
  const gen = G.gen;
  try {
    for (;;) {
      if (!G.players.length) return backToLobby();
      checkpoint();
      const st = G.step;
      G.cur = -1; clearFloor();
      if (st.kind === 'intro') {
        G.phase = 'intro';
        fx('curtain', { close: false }); fx('banner', { text: 'BOARDOM', sub: G.odd && G.odd.last ? 'THE LAST SHOW' : `${G.maxTurns} ROUNDS`, bg: G.odd && G.odd.last ? '#3a3440' : '#8a5bd1', hold: 1.6, sfx: 'round' });
        await sleep(2400, true);
        if (G.b.lesson) await boardLesson();
        else for (const line of C.INTRO_LINES) { say(fmt(line, { cost: SOUP_COST, first: SOUP_OPENER, bonus: bonusCount() })); await sleep(1800); }
        await lastNight();
        if (HOSTO.intro && HOSTO.intro.length) { say(vary(HOSTO.intro)); await sleep(1800); }
      } else if (st.kind === 'roll') {
        G.turn = st.turn; G.mg = null;
        if (!G.frenzy && G.maxTurns >= 5 && st.turn === G.maxTurns - (G.maxTurns <= 5 ? 0 : 2)) await frenzyIntro();
        await rollPhase(st.turn);
      } else if (st.kind === 'turn') {
        G.turn = st.turn; G.phase = 'board'; G.mg = null;
        const p = byId(G.b.order[st.i]);
        if (st.i === 0) startBets();
        await runTips();
        await oddTurn(st, p);
        if (p) { G.cur = G.players.indexOf(p); touch(); refreshWaiting(); if (pairOf(p)) { await pairTurn(p); offerBet(p); const m = mateOf(p); if (m) offerBet(m); } else { await playerTurn(p); offerBet(p); } } // anyone whose turn swallowed the bet question gets it again
      } else if (st.kind === 'mg') {
        G.turn = st.turn; G.phase = 'board';
        await runTips();
        if (G.b.sys.bets) await betCall('LAST CALL FOR BETS', 10);
        await runMinigame();
        G.b.hist = [...G.b.hist.filter((h) => h.t !== st.turn), { t: st.turn, s: Object.fromEntries(G.players.map((p) => [p.id, p.soups])) }];
      } else if (st.kind === 'awards') {
        G.turn = G.maxTurns;
        await runAwards();
      } else if (st.kind === 'silly') {
        G.turn = G.maxTurns;
        await runSilly();
      } else if (st.kind === 'end') {
        if (!st.shown) { await finalReveal(); st.shown = true; }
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
      if (crashCount >= 2) { // the same step broke twice, so skip it. If that was somebody's turn, the show owns up and pays for it
        const p = G.step.kind === 'turn' && byId(G.b.order[G.step.i]);
        if (p) { addCoins(p, 10); tookTurn(p, null, 'broke'); say(`${p.name}'s turn broke backstage. Have 10 coins, ${p.name}.`); }
        G.step = nextStep(G.step);
      }
      runLoop();
    }, 2500);
  }
}

// Takes everything off the board that belongs to one turn: the die, a fork, an overlay, the turn menu, the camera.
function clearFloor() { G.sign = null; G.lesson = null; G.call = null; G.dice = null; G.junction = null; G.wheel = null; G.show = null; G.menu = null; G.scene = null; G.focus = null; G.stage = null; }
// Stops whatever the loop is doing. Call runLoop() afterwards to carry on from G.step.
function interrupt() {
  G.gen++; G.mgInput = null; G.mg = null; clearFloor(); G.cur = -1;
  scope = 0; warmReady = null;
  for (const of of G.b.deals.offers.slice()) endOffer(of, false); // their timers die with this run, so the coins go back now
  if (G.phase.startsWith('mg')) G.phase = 'board';
  fx('curtain', { close: false }); fx('clear');
  pendings.clear();
  for (const p of G.players) { p.pending = null; p.ready = false; setView(p, waitView('Hang on. The show is being fixed.')); }
}

async function frenzyIntro() {
  G.frenzy = true; G.phase = 'board'; sfx('frenzy');
  fx('banner', { text: G.maxTurns <= 5 ? 'LAST ROUND' : 'LAST 3 ROUNDS', sub: 'EVERY SPACE PAYS DOUBLE', hold: 2 });
  { const lead = sides().slice().sort((a, b) => placeOf(a) - placeOf(b))[0]; say(lead && lead.soups ? `${sideName(lead)} ${pairOf(lead) ? 'lead' : 'leads'} with ${lead.soups} Golden Soup${lead.soups === 1 ? '' : 's'}. Everybody else, this is your window.` : 'There isn\'t a Golden Soup on the board yet, so this is wide open.'); }
  await sleep(2800);
  if (G.players.length > 1) {
    const last = G.players.slice().sort((a, b) => placeOf(b) - placeOf(a))[0];
    say(`Pity coins for ${sideName(last)}. +10.`);
    addCoins(last, 10); sfx('coin'); await sleep(2200);
    await finaleFloor(last);
  }
}
// What you can do on your turn, right before the first one. Everybody gets a Double Dice, so there is an item to try.
async function turnLesson() {
  let given = false; const gift = () => { if (given) return; given = true; for (const p of G.players) giveItem(p, 'double'); sfx('coin'); };
  await runLesson('ON YOUR TURN', LESSON_TURN, (i) => { if (LESSON_TURN[i].gift) gift(); }); gift();
  for (const p of G.players) setView(p, waitView());
}
// Round two opens the bets, round three the Back Room, each with its own lesson (howto.js). A table that knows the show has
// both from the start. The first bet is free, and everybody makes it at the same time, so nobody misses that it is there.
async function openSystems(turn) {
  const k = turn >= 2 && !G.b.sys.bets && G.players.length > 2 ? 'bets' : turn >= (G.players.length > 2 ? 3 : 2) && !G.b.sys.deals && G.players.length > 1 ? 'deals' : null; if (!k) return;
  sfx('event');
  if (k === 'bets') {
    await runLesson('BETS ARE OPEN', LESSON_BETS); G.b.sys.bets = true; G.b.freeTurn = turn;
    say('Your first bet is free. Pick somebody.'); await betCall('YOUR FIRST BET IS FREE', 25);
  } else {
    await runLesson('THE BACK ROOM IS OPEN', LESSON_DEALS.filter((c) => c.pic !== 'hit' || G.players.length > 2)); G.b.sys.deals = true;
    fx('banner', { text: 'PRESS DEALS', sub: 'ON YOUR PHONE, ANY TIME ON THE BOARD', hold: 2, bg: '#2f5d46' });
    for (const p of G.players) setView(p, waitView('The DEALS button is at the top of this screen.')); await sleep(2600, true);
  }
  touch();
}
// First place changed hands. Said once, right after whatever did it.
function leadCheck() {
  const top = sides().filter((p) => placeOf(p) === 1); if (top.length !== 1 || !top[0].soups || G.b.hide) return false;
  const p = top[0], old = byId(G.b.lead); if (ours(p, G.b.lead)) return false;
  G.b.lead = p.id; fx('lead', { pid: p.id }); toast(p, 'You are in first place.', true); if (!old) return false;
  say(fmt(vary(C.LEAD_LINES), { name: sideName(p), old: sideName(old) })); return true;
}
// The ending gets a different floor. The Director offers three changes, and whoever is last picks one.
async function finaleFloor(p) {
  if (G.b.twist) return;
  const list = shuffle(C.TWISTS.filter((x) => x.id !== 'cans' || G.b.soups.length < 6)).slice(0, 3);
  const c = G.scene = { kind: 'offer', who: 'dir', pid: p.id, t0: gnow(), title: `${p.name} CHANGES THE FLOOR`, cards: list.map((x) => ({ pic: x.pic, label: x.label, sub: x.sub, price: '' })), pick: null }; sfx('event');
  castLine('dir', 'twist', { name: p.name });
  const v = await ask(p, { screen: 'choice', prompt: 'You are last. Change the floor:', options: list.map((x) => ({ id: x.id, label: x.label, sub: x.sub })), vibrate: true }, 18000, () => pick(list).id, () => ({ delay: 1600, value: pick(list).id }));
  const x = list.find((q) => q.id === v) || list[0]; c.pick = list.indexOf(x); sfx('pick'); touch(); await sleep(1100, true);
  G.scene = null; G.b.twist = x.id; if (x.id === 'cans') for (let i = 0; i < 3; i++) G.b.soups.push(newSoupSpot(null));
  fx('banner', { text: x.label, sub: 'UNTIL THE SHOW ENDS', hold: 1.6, bg: '#1f1c26' }); sfx('curtain'); say(x.say, 'dir'); touch(); await sleep(2800);
}

// ---------------------------------------------------------------- a round begins
async function rollPhase(turn) {
  G.phase = 'board';
  G.b.plan = {}; G.b.bets = {}; newFile();
  await openSystems(turn); // a first bet made in here counts for this round
  if (G.b.gate && turn > (G.b.gateTill || 0)) { G.b.gate = null; } // the Director's two rounds are up
  // The same order every round, top to bottom on the scoreboard. It used to start one player later each round, so whoever
  // opened a round closed the next one and sat through everybody else twice. That felt like losing a turn (fourth playtest).
  G.b.order = sides().map((p) => p.id); G.b.moved = {};
  expireJobs(turn);
  if (G.players.length > 1 && turn > 1) { const worst = Math.max(...G.players.map(placeOf)); for (const p of G.players) p.stats.lastTurns = placeOf(p) === worst && worst > 1 ? (p.stats.lastTurns || 0) + 1 : 0; }
  if (turn === Math.ceil(G.maxTurns / 2) + 1) G.b.half = Object.fromEntries(G.players.map((p) => [p.id, placeOf(p)]));
  if (G.players.length > 1 && turn > 1) { const worst = Math.max(...G.players.map(placeOf)); for (const p of G.players) if (placeOf(p) === worst && worst > 1) p.stats.lastTotal = (p.stats.lastTotal || 0) + 1; }
  await funRound(turn);
  say('');
  fx('banner', { text: turn === G.maxTurns ? 'FINAL ROUND' : `ROUND ${turn}`, sub: turn === G.maxTurns ? '' : `of ${G.maxTurns}`, bg: '#4a6fd1', sfx: 'round', shake: 0.15 });
  await sleep(2000, true);
  await funAfterBanner(turn);
  if (turn === 1 && G.b.lesson) await turnLesson();
}
// The player's own moment. Their phone has the die and four doors: items, the map, the Back Room and a bet. The TV closes
// in on their blob and counts down. Nothing rolls until they do, or until the clock runs out (opts.turn, 45 s).
// Everything they do in there takes them back to the menu with the same clock running. Only rolling ends it.
const TURN_WARN = 10; // seconds left when the TV and the phone start making noise about it
// The map and the pocket, for somebody waiting for their turn: they can plan while the others play.
function peekOf(p) {
  const t = turnView(p, {}, false); return { ahead: t.ahead, map: t.map, soup: t.soup, items: t.items.map((i) => ({ name: i.name, short: i.short })) };
}
function turnView(p, plan, first) {
  const others = foes(p).map((q) => ({ id: q.id, name: q.name, char: q.char, hat: q.hat, coins: q.coins, soups: q.soups }));
  const n = plan.item === 'double' ? 2 : 1, slow = plan.item === 'slow', cost = soupPrice(1, p), bet = G.b.bets[p.id];
  const ahead = B.reach(p.pos, slow ? 3 : n * 6, G.b.gate).map((ids) => ids.map((id) => (G.b.soups.includes(id) ? 'SOUP. ' : G.b.tax === id ? 'TAX GHOST. ' : '') + B.SHORT[B.typeAt(id, G.b.twist)]));
  return {
    screen: 'turn', exact: true, keep: true, n, slow, gold: !!p.golddie, vibrate: first, limit: !!opts.turn, warn: TURN_WARN,
    soup: toSoup(p.pos) < 99 ? { d: toSoup(p.pos), cost, short: Math.max(0, cost - p.coins) } : null,
    items: p.items.map((id) => ({ id, name: C.ITEMS[id].name, short: C.ITEMS[id].short, use: !!C.ITEMS[id].use, target: !!C.ITEMS[id].target })), used: plan.item ? C.ITEMS[plan.item].name : '',
    opens: { bets: !G.b.sys.bets && G.players.length > 2 ? 2 : 0, deals: !G.b.sys.deals && G.players.length > 1 ? (G.players.length > 2 ? 3 : 2) : 0 }, // what is still greyed out, and when it is not
    others, ahead: ahead.map((a) => [...new Set(a)]), map: { at: p.pos, twist: G.b.twist, gate: G.b.gate, soups: G.b.soups, tax: G.b.tax, others: G.players.filter((q) => q !== p).map((q) => [q.pos, (charOf(q) || {}).color || '#888']) },
    bet: G.players.length < 3 || !G.b.sys.bets ? null : bet && bet.stake ? { done: betWords(p, bet) } : canBet(p) ? betForm(p) : { done: 'no coins' },
  };
}
// A seat filler decides in a blink: maybe an item, then the die. Returns what it rolls if an item says so, else null.
async function botMenu(p, plan) {
  const usable = [...new Set(p.items.filter((it) => C.ITEMS[it].use))], it = usable.length && Math.random() < 0.65 ? pick(usable) : null;
  if (it) { await sleep(500, true); await playItem(p, plan, it, (foes(p).sort((a, b) => b.coins - a.coins)[0] || {}).id); }
  if (plan.item === 'slow') return [1 + rand(3)]; await sleep(300 + rand(300), true); return null;
}
// One person at the turn menu m, until they roll or its clock runs out. Partners in doubles share a menu and a clock.
let itemBusy = Promise.resolve(); // two partners cannot play an item in the same second: the second one waits
async function menuFor(p, plan, m) {
  let first = true;
  for (;;) {
    const left = m.secs ? (m.end - gnow()) / SPEED : p.connected ? 600e3 : 20e3;
    const v = left <= 0 ? 'auto' : await ask(p, turnView(p, plan, first), left, 'auto', () => ({ value: 'auto' })); first = false;
    if (!m.pair || m.looker === p.id) { m.look = false; m.looker = null; }
    if (v && v.item && p.items.includes(v.item) && C.ITEMS[v.item].use && !plan.item) {
      const go = itemBusy.then(async () => { const busy = gnow(); await playItem(p, plan, v.item, v.target); if (m.secs) m.end += gnow() - busy; }); // the clock waits while the item plays out
      itemBusy = go.catch(() => {}); await go;
      if (!m.pair) m.ahead = B.reach(p.pos, plan.item === 'slow' ? 3 : plan.item === 'double' ? 12 : 6, G.b.gate);
    } else if (v && v.bet) placeBet(p, v.bet);
    else { if (v === 'auto' && !p.bot && !m.pair) plan.auto = p.connected ? 'clock' : 'asleep'; return plan.item === 'slow' ? [Math.max(1, Math.min(3, Number(v && v.num) || 2))] : null; }
  }
}
// The ten-second warning. Stops by itself when the menu closes.
function watchClock(m, who) {
  let warned = false;
  const iv = setInterval(() => {
    if (G.menu !== m) return clearInterval(iv);
    if (m.secs > TURN_WARN && !warned && !G.paused && m.end - gnow() < TURN_WARN * 1000 * SPEED) { warned = true; sfx('timer'); if (who) say(fmt(vary(C.TURN_HURRY), { name: who, n: TURN_WARN })); }
  }, 100);
}
async function rollFor(p) {
  const plan = G.b.plan[p.id] = { roll: 0 };
  let vals = null;
  if (p.bot) vals = await botMenu(p, plan);
  else {
    const secs = opts.turn, m = G.menu = { pid: p.id, end: secs ? gnow() + secs * 1000 * SPEED : 0, secs, look: false, ahead: B.reach(p.pos, 6, G.b.gate) };
    watchClock(m, p.name); vals = await menuFor(p, plan, m); G.menu = null;
  }
  if (plan.auto) { // the dice went without them. Say so, on the TV and on their phone
    const gone = plan.auto === 'asleep'; sfx('timer'); fx('banner', { text: gone ? `${p.name} IS AWAY` : 'TIME IS UP', sub: gone ? 'THE DICE ROLL FOR THEM' : `THE DICE ROLL FOR ${p.name}`, hold: 1.4, bg: '#8f2b22', char: p.char });
    toast(p, gone ? 'Your phone was asleep, so the dice rolled for you.' : 'Your time ran out, so the dice rolled for you.'); await sleep(1900, true);
  }
  if (!vals) vals = Array.from({ length: plan.item === 'double' ? 2 : 1 }, () => 1 + rand(6));
  plan.vals = vals; plan.roll = vals.reduce((a, b) => a + b, 0);
  // The phone rolls first (about 1.9 s of bouncing). The TV dice land just after it.
  const wild = !p.bot, edge = vals.length === 1 && !(G.odd && G.odd.last) && FUN.hit('edge');
  fx('dice', { pid: p.id, vals, cx: p.bot || opts.calm ? 462 : 610, fast: !!p.bot && !edge, wild: wild || edge, gold: !!p.golddie, edge });
  setView(p, { screen: 'dice', n: vals.length, vals, gold: !!p.golddie });
  touch();
  if (edge) { // the die lands on its corner and stays there. Hosto stares. Somebody from the front row pokes it over
    FUN.markSeen('edge'); bloop(p, `${p.name}'s die landed on its edge.`);
    await sleep(2600, true); say('...'); await sleep(2300, true); say('Thank you, sir.'); await sleep(2500, true);
    return plan;
  }
  await sleep(p.bot ? 1700 : wild ? 4000 : 2750, true);
  return plan;
}

// While people take turns moving, everyone can bet on the next minigame. A bet costs its stake up front.
// Right: the stake comes back with a profit. Wrong: the stake goes to the Bank.
// Betting on yourself pays more, but it is against the rules: the profit is "dirty" until Security checks you.
const BET_STAKES = [2, 5, 10], BET_X = 2, SELF_X = 3; // profit = stake times this
function startBets() {
  if (!G.b.sys.bets) return;
  const first = G.b.order[0];
  for (const p of G.players) if (!ours(p, first)) offerBet(p); // the first mover is busy. They are asked right after their move
}
// fighters: set for a duel, where only the audience bets and only on the two in the ring.
function betForm(p, fighters) {
  const options = (fighters || G.players).filter((q) => q !== p).map((q) => ({ id: q.id, label: q.name, char: q.char, hat: q.hat }));
  if (!fighters) options.push({ id: p.id, label: 'MYSELF', sub: 'illegal', char: p.char, hat: p.hat });
  const free = !fighters && freeBet();
  return { prompt: fighters ? 'WHO WINS THE DUEL?' : 'WHO WINS THE NEXT MINIGAME?', options, stakes: free ? [FREE_BET] : BET_STAKES.filter((s) => s <= p.coins), free, self: p.id, x: BET_X, sx: SELF_X };
}
const FREE_BET = 5, freeBet = () => G.b.freeTurn === G.turn; // the house pays for everybody's bet in the round that bets open
const canBet = (p) => G.b.sys.bets && G.players.length > 2 && (freeBet() || p.coins >= BET_STAKES[0]);
const betWords = (p, b) => (b.stake ? `${b.stake} on ${b.on === p.id ? 'yourself' : (byId(b.on) || {}).name || '?'}` : 'no bet');
// What a waiting phone says about this round's bet: the one it made, or a way to make one until the minigame starts.
function betState(p) {
  if (!canBet(p) && !G.b.bets[p.id]) return null;
  const b = G.b.bets[p.id], cur = G.players[G.cur]; if (b && b.stake) return { text: betWords(p, b) };
  return cur && ours(p, cur.id) ? null : { open: true, free: freeBet() };
}
// Everybody who has not bet yet gets the slip, and the TV shows who is in. Over as soon as nobody is left to answer.
// Without it, whoever moved last had no time to bet at all: the minigame closed the slip the moment it came up.
async function betCall(title, secs) {
  const wait = () => G.players.filter((p) => !p.bot && p.connected && canBet(p) && !G.b.bets[p.id]);
  if (!wait().length) return;
  const c = G.call = { title, t0: gnow(), end: gnow() + secs * 1000 * SPEED, secs }; sfx('event');
  for (const p of G.players) if (!p.pending && (!p.bot || freeBet())) offerBet(p, null, secs); touch();
  while (gnow() < c.end && (wait().length || G.players.some((p) => p.bot && p.pending && p.pending.soft))) await sleep(80, true);
  closeBets(); touch(); await sleep(900, true); G.call = null; touch();
}
// Takes the slip. mg: the duel it is for, or nothing for the round's minigame. Says no to anything that does not add up.
function placeBet(p, v, mg) {
  if (v === 'none' && !mg && G.phase === 'board') { G.b.bets[p.id] = { on: null, stake: 0 }; return; } // said no: do not ask again this round
  if (!v || typeof v !== 'object' || !byId(v.on) || (mg && (v.on === p.id || !mg.pids.includes(v.on)))) return;
  const store = mg ? (G.mg === mg && !mg.finished ? mg.bets : null) : G.phase === 'board' ? G.b.bets : null;
  const free = !mg && freeBet(), stake = free ? FREE_BET : BET_STAKES.includes(Number(v.stake)) ? Number(v.stake) : 0;
  if (!store || (store[p.id] && store[p.id].stake) || !stake || (!free && stake > p.coins)) return;
  if (!free) slip(p, null, stake); store[p.id] = free ? { on: v.on, stake, free } : { on: v.on, stake }; // quietly: who you bet on is between you and your phone until the results
  const on = byId(v.on); toast(p, `Bet placed: ${stake} coins on ${on === p ? 'yourself' : on ? on.name : '?'}.`, true); sendView(p); touch();
}
function offerBet(p, fighters, secs) {
  if (!G.b.sys.bets || G.players.length < 3 || (fighters ? p.coins < BET_STAKES[0] : !canBet(p) || G.b.bets[p.id])) return; // nobody is asked to bet before the show has said what a bet is
  const form = betForm(p, fighters), mg = fighters ? G.mg : null;
  ask(p, { screen: 'bet', ...form }, fighters ? 20000 : (secs || 45) * 1000, null,
    () => ({ delay: 800 + rand(2500), value: Math.random() < 0.6 ? { on: !fighters && Math.random() < 0.3 ? p.id : pick(form.options).id, stake: pick(form.stakes.slice(0, 2)) } : null }), true)
    .then((v) => placeBet(p, v, mg)).catch(() => {});
}
// Stops every open bet question (the minigame is starting).
function closeBets() { for (const e of [...pendings]) if (e.soft) e.fin(null); }
// Pays the bets in store against who came top. Returns what to show on the results screen.
// tie: nobody won (a team tie, a split duel pot, or everyone level), so every stake goes back. AI playtest 1:
// a 1 to 1 Meatbrawl paid every bet in the room, self-bets at x3, and doubled the coins on the table.
function settleBets(store, tops, tie) {
  const won = [], lost = [], back = [];
  for (const [pid, b] of Object.entries(store)) {
    const w = byId(pid); if (!w || !b.stake) continue;
    if (tie && b.free) { back.push(`${w.name} 0`); toast(w, 'A tie, so your free bet pays nothing.'); }
    else if (tie) { addCoins(w, b.stake); back.push(`${w.name} ${b.stake}`); toast(w, `A tie. Your ${coins(b.stake)} came back.`); sendView(w); }
    else if (tops.includes(b.on)) { const self = b.on === pid, profit = b.stake * (self ? SELF_X : BET_X); addCoins(w, (b.free ? 0 : b.stake) + profit); w.stats.betWon = (w.stats.betWon || 0) + profit; if (self) w.dirty = (w.dirty || 0) + profit; won.push(`${w.name} +${profit}`); toast(w, self ? `Your bet on yourself won ${profit}. That money is dirty: Security can take it.` : `Your bet won ${profit} coins.`, true); sendView(w); }
    else if (b.free) { lost.push(`${w.name} 0`); toast(w, 'Your bet lost. It was free, so you lose nothing this time.'); }
    else { G.b.bank += b.stake; w.stats.betLost = (w.stats.betLost || 0) + b.stake; lost.push(`${w.name} -${b.stake}`); if (b.stake >= 5) bloop(w, `${w.name} lost ${b.stake} coins on a bet.`); toast(w, `Your bet lost. ${b.stake} coins to the Bank.`, false); }
  }
  return { won, lost, back };
}

// ---------------------------------------------------------------- moving
let foughtThisTurn = false, sawGrumbo = false;
// What the host says when a person's turn starts. He talks about how their game is going when there is
// something to say (stuck in last, in the lead, broke, loaded, carrying dirty money), and stays quiet most other times.
function turnLine(p) {
  const st = p.stats, n = G.players.length, o = { name: p.name, n: st.lastTurns, coins: p.coins };
  if (G.fun && G.fun.fav === p.id && Math.random() < 0.45) { fx('wave', { pid: p.id }); return vary(['There they are. My favorite, {name}.', '{name}! I saved you a seat.', 'Hi {name}. Hi. Hello.']).replace('{name}', p.name); }
  let line = '';
  if (n > 1 && st.lastTurns >= 3 && Math.random() < 0.7) line = own(HOSTO.lastPlace, vary(C.TURN_STATE.last));
  else if (Math.min(p.dirty || 0, p.coins) >= 8 && Math.random() < 0.5) line = vary(C.TURN_STATE.dirty);
  else if (p.coins === 0 && G.turn > 1 && Math.random() < 0.6) line = vary(C.TURN_STATE.broke);
  else if (p.coins >= SOUP_COST * 2 && Math.random() < 0.5) line = vary(C.TURN_STATE.rich);
  else if (n > 2 && G.turn > 2 && placeOf(p) === 1 && p.soups > 0 && Math.random() < 0.4) line = vary(C.TURN_STATE.lead);
  else if (Math.random() < 0.25) line = own(HOSTO.turn, vary(C.TURN_LINES));
  return fmt(line, o);
}
// Every turn that was played, so nobody has to wonder whether one was skipped. The TV ticks people off in the line at the
// top, a waiting phone says what its owner rolled, and the admin page lists the last forty.
// how: '' they rolled, 'clock' their time ran out, 'asleep' their phone was gone, 'broke' the turn crashed.
function tookTurn(p, plan, how) {
  how = how || (plan && plan.auto) || ''; G.b.moved[p.id] = { roll: (plan && plan.roll) || 0, how };
  G.b.log = [...(G.b.log || []), { t: G.turn, name: p.name, roll: (plan && plan.roll) || 0, how }].slice(-40); touch();
}
async function playerTurn(p) {
  G.phase = 'board'; foughtThisTurn = false; sawGrumbo = false;
  G.stage = 'start'; // the camera closes in while they decide, follows them while they walk, and pulls back when it is over
  // Bots do not get a show: short banner, quick dice. People should not sit through a robot's big moment.
  fx('turn', { pid: p.id, fast: !!p.bot }); sfx('turn');
  say(p.bot ? '' : turnLine(p));
  await sleep(p.bot ? 1150 : 700, true); // a bot's banner clears before its die drops. A person's menu opens while theirs is still up: nobody rolls in under a second
  let plan = G.b.plan[p.id];
  if (!plan || !plan.roll) plan = await rollFor(p);
  G.dice = plan.roll; G.lastRoll = plan.roll; G.stage = 'go'; touch();
  await move(p, plan.roll);
  await zamblort(p);
  plan.done = true; G.dice = null; G.stage = 'over'; tookTurn(p, plan);
  if (leadCheck()) await sleep(p.bot ? 900 : 1500);
  if (!p.pending) setView(p, waitView('Your turn is over.'));
  await sleep(p.bot ? 650 : 1200);
  await ghostDrift();
  if (p.bot) botDeal(p);
}

// ---------------------------------------------------------------- doubles: a pair's turn
// Both phones have the turn menu, on one clock. Both roll, the dice go into one pot, and the pair cuts it: one blob can
// walk all of it, or they share. Then they walk, one after the other, and each lands on their own space.
const SPLIT_SECS = 25;
async function pairTurn(a) {
  const x = pairOf(a), two = x.ids.map(byId).filter(Boolean), people = two.filter((p) => !p.bot);
  G.phase = 'board'; foughtThisTurn = false; sawGrumbo = false; G.stage = 'pair';
  fx('turn', { pid: two[0].id, mate: (two[1] || {}).id, fast: !people.length }); sfx('turn');
  say(!people.length ? '' : fmt(vary(C.PAIR_LINES), { name: sideName(a) }));
  await sleep(people.length ? 700 : 1150, true);
  const plans = await rollPair(two, people), total = plans.reduce((n, q) => n + q.roll, 0);
  const cut = await cutPot(two, people, total, plans);
  for (let i = 0; i < two.length; i++) {
    const p = two[i], steps = cut[i]; G.menu = null; G.cur = G.players.indexOf(p); sawGrumbo = false; refreshWaiting();
    if (!steps) { G.stage = 'pair'; touch(); if (people.length) { say(fmt(vary(C.PAIR_STAY), { name: p.name })); await sleep(1100); } continue; }
    G.dice = steps; G.lastRoll = steps; G.stage = 'go'; touch();
    await move(p, steps); await zamblort(p); G.dice = null; await sleep(p.bot ? 350 : 700, true);
  }
  for (const q of plans) q.done = true; G.dice = null; G.stage = 'over'; two.forEach((p, i) => tookTurn(p, plans[i]));
  if (leadCheck()) await sleep(people.length ? 1500 : 900);
  for (const p of two) if (!p.pending) setView(p, waitView('Your turn is over.'));
  await sleep(people.length ? 1200 : 650);
  await ghostDrift();
  for (const p of two) if (p.bot) botDeal(p);
}
async function rollPair(two, people) {
  const secs = opts.turn, plans = two.map((p) => (G.b.plan[p.id] = { roll: 0 }));
  const m = G.menu = { pid: two[0].id, pair: two.map((p) => p.id), end: secs && people.length ? gnow() + secs * 1000 * SPEED : 0, secs: people.length ? secs : 0, look: false, ahead: [], rolled: {} };
  watchClock(m, null); itemBusy = Promise.resolve();
  const vals = await Promise.all(two.map(async (p, i) => {
    const v = (p.bot ? await (itemBusy = botMenu(p, plans[i])) : await menuFor(p, plans[i], m)) || Array.from({ length: plans[i].item === 'double' ? 2 : 1 }, () => 1 + rand(6));
    m.rolled[p.id] = true; if (!p.bot) setView(p, { screen: 'dice', n: v.length, vals: v, gold: !!p.golddie }); sfx('pick'); touch(); return v;
  }));
  vals.forEach((v, i) => { plans[i].vals = v; plans[i].roll = v.reduce((q, w) => q + w, 0); });
  m.look = false; m.end = 0; m.secs = 0; fx('dice', { pid: two[0].id, vals: vals.flat(), cx: 462, fast: !people.length, wild: !!people.length, gold: two.some((p) => p.golddie) }); touch();
  await sleep(people.length ? 4000 : 1700, true);
  return plans;
}
// Cutting the pot. The slider on either phone moves it for both, and moving it takes back a yes. It is settled when
// everybody at it has said yes, or when the clock runs out. It starts with everyone walking their own die.
const stepsTo = (p) => { const d = toSoup(p.pos); return d; };
async function cutPot(two, people, total, plans) {
  if (two.length < 2) return [total];
  const reach = two.map((p) => [[p.pos], ...B.reach(p.pos, total, G.b.gate)]), far = two.map(stepsTo), pay = two[0].coins >= soupPrice(1, two[0]);
  const label = (i, n) => { if (!n) return 'stays put'; const ends = [...new Set((reach[i][n] || []).map((id) => (G.b.tax === id ? 'Tax Ghost, ' : '') + B.SHORT[B.typeAt(id, G.b.twist)]))]; return (far[i] <= n ? (far[i] === n ? 'SOUP' : 'SOUP, then ') : '') + (far[i] === n ? '' : ends.slice(0, 3).join(' or ')); };
  const f = (i, n) => PAIR.worth(n, (reach[i][n] || []).map((id) => B.typeAt(id, G.b.twist)), far[i], pay);
  let n = plans[0].roll;
  if (!people.length) n = PAIR.bestSplit(total, f);
  const m = G.menu = { pid: two[0].id, pair: two.map((p) => p.id), cut: n, total, yes: {}, secs: people.length ? SPLIT_SECS : 0, end: people.length ? gnow() + SPLIT_SECS * 1000 * SPEED : 0, ends: two.map((_, i) => reach[i]), at: gnow() };
  touch();
  if (!people.length) { await sleep(1100, true); return [n, total - n]; }
  const labels = two.map((_, i) => Array.from({ length: total + 1 }, (__, k) => label(i, k)));
  for (const p of people) setView(p, { screen: 'cut', total, cut: m.cut, two: two.map((q) => ({ id: q.id, name: q.name, char: q.char, hat: q.hat, me: q === p })), labels, soup: far, alone: people.length === 1, vibrate: true, duration: SPLIT_SECS * 1000 * SPEED, warn: 5, token: ++SEQ });
  watchClock(m, null);
  while (gnow() < m.end && people.some((p) => !m.yes[p.id] && !p.bot && p.connected)) await sleep(60, true);
  await sleep(350, true); n = m.cut; return [n, total - n];
}
// The slider (cut: n) and the yes button on a phone.
function cutMsg(p, msg) {
  const m = G.menu; if (!m || m.total == null || !m.pair.includes(p.id)) return;
  if (msg.yes) { m.yes[p.id] = true; sfx('pick'); } else { const n = Math.max(0, Math.min(m.total, Math.round(Number(msg.n)))); if (!Number.isFinite(n) || n === m.cut) return; m.cut = n; m.yes = {}; m.at = gnow(); if (p.view && p.view.screen === 'cut') p.view.cut = n; const q = mateOf(p); if (q && q.view && q.view.screen === 'cut') q.view.cut = n; sfx('tick'); }
  for (const id of m.pair) { const q = byId(id); if (q) cast(q, { cut: m.cut, yes: m.pair.filter((i) => m.yes[i]) }); }
  touch();
}

// One item a turn, before the roll.
async function playItem(p, plan, id, target) {
  if (C.ITEMS[id].target && !foes(p).some((q) => q.id === target)) return;
  plan.item = id; plan.target = C.ITEMS[id].target ? target : null;
  p.items.splice(p.items.indexOf(id), 1); if (!p.bot) setView(p, bigView(C.ITEMS[id].name.toUpperCase(), 'Look at the TV'));
  await useItem(p, plan);
}
async function useItem(p, plan) {
  const it = C.ITEMS[plan.item], target = plan.target && byId(plan.target);
  pop(p, it.name.toUpperCase(), '#9af0e0'); sfx('event');
  if (plan.item === 'double') { say('Double Dice!'); await sleep(900); }
  else if (plan.item === 'slow') { say('Slow Dice.'); await sleep(900); }
  else if (plan.item === 'peel') {
    G.b.traps[p.pos] = p.id;
    say(`${p.name} dropped a Banana Peel right here.`); await sleep(1600);
  } else if (plan.item === 'swap' && target) {
    const t = p.pos; p.pos = target.pos; target.pos = t; sfx('whoosh');
    say(`SWAPPER! ${p.name} and ${target.name} trade places.`); await sleep(2000);
  } else if (plan.item === 'glove' && target) {
    if (shielded(target, 'the Thief Glove')) { await sleep(1800); return; }
    const d = pay(target, p, 7); sfx('bad');
    say(`Thief Glove! ${p.name} takes ${d} from ${target.name}.`); await sleep(2000);
  } else if (plan.item === 'magnet' && G.b.soups.length) {
    const soup = G.b.soups.slice().sort((a, b) => B.stepsBetween(p.pos, a, G.b.gate) - B.stepsBetween(p.pos, b, G.b.gate))[0];
    p.pos = B.before(soup, 1); sfx('whoosh');
    say(`SOUP MAGNET! ${p.name} warps right next to the soup.`); await sleep(2000);
  }
}

const exitsOf = (node) => B.exits(node.id, G.b.gate);
function botDir(p, opts) {
  // Bots head for the nearest soup when they can afford it. Otherwise they wander.
  if (p.coins >= soupPrice(1, p) && G.b.soups.length && Math.random() < 0.8) {
    const dist = toSoup;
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
      const far = opts.map((o) => (G.b.soups.includes(o.to) ? 1 : 1 + toSoup(o.to))); // steps to the nearest soup down each road
      G.junction = { node: node.id, opts: opts.map((o) => o.to), names: opts.map((o) => String(o.label || '').split(' (')[0]), far, left };
      fx('fork', { pid: p.id }); sfx('pick');
      const v = await ask(p, { screen: 'choice', prompt: 'Which way?', options: opts.map((o, i) => ({ id: String(i), label: o.label, sub: far[i] > 90 ? '' : far[i] <= left ? `SOUP IN ${far[i]}. You can make it` : `SOUP IN ${far[i]} STEPS` })), vibrate: true }, 12000, '0', () => ({ delay: 900 + rand(700), value: botDir(p, opts) }));
      e = opts[Number(v)] || opts[0];
      G.junction = null;
    }
    p.pos = e.to; p.stats.walked++; left--; G.dice = left;
    sfx(e.jump || e.slide ? 'whoosh' : 'step');
    if (!p.pending) setView(p, left ? bigView(String(left), left === 1 ? 'STEP LEFT' : 'STEPS LEFT') : waitView('Landed.'));
    await sleep((e.jump ? 760 : e.slide ? 520 : 370) * (p.bot ? 1 : Math.min(1.2, pace())), true);
    if (e.jump) await squash(p);
    if (await passing(p, left)) return; // something ended the move early
  }
  await landOn(p);
}

// Jumping off the Balcony onto a space with rivals on it: they pay for the privilege.
async function squash(p) {
  const victims = foes(p).filter((q) => q.pos === p.pos);
  if (!victims.length) return;
  sfx('bomb');
  for (const v of victims) pay(v, p, 5);
  say(`SQUASH! ${victims.map((v) => v.name).join(' and ')} pay 5.`);
  await sleep(1900);
}

// Things that happen when you walk through a space. Returns true if the move must stop here.
async function passing(p, left) {
  const id = p.pos, node = B.NODES[id];
  if (G.b.traps[id] && !ours(p, G.b.traps[id])) {
    const owner = byId(G.b.traps[id]); delete G.b.traps[id];
    if (!shielded(p, 'a Banana Peel')) {
      sfx('bad'); const d = pay(p, owner, 5);
      say(`Banana Peel! ${p.name} drops ${d} coin${d === 1 ? '' : 's'} and stops.`);
      await sleep(2200); return true;
    }
    await sleep(1500);
  }
  if (G.b.soups.includes(id)) await soupStop(p, id);
  else if (G.b.tax === id && p.coins > 0) await ghostTouch([p]);
  await meetRivals(p, id);
  if (node.type === 'P') await shop(p);
  if (node.type === 'Z' && left > 0) await zimPass(p);
  if (node.type === 'M' && left > 0) await grumbo(p, id);
  if (node.type === 'X') await lightSwitch(p);
  if (node.type === 'K' && left > 0 && p.coins > 0) { const d = -addCoins(p, -2); G.b.bank += d; sfx('step'); }
  return false;
}

// What k soups cost this player. Everybody's first can is half price: ten coins is what they start with, so everybody is
// in the race from the first round. (Footage notes: in 14 short bot shows one can sold in the first two
// rounds, and more than half the table ended the night with none.)
const soupPrice = (k = 1, p) => G.b.twist === 'sale' ? SOUP_OPENER * k : SOUP_COST * k - (p && (p.stats.cans || (mateOf(p) || { stats: {} }).stats.cans) ? 0 : SOUP_COST - SOUP_OPENER);
// Steps to the nearest soup from a space, with the roads as they are right now. 99: there is no soup.
const toSoup = (id) => Math.min(99, ...G.b.soups.map((s) => (s === id ? 1 + Math.min(...B.exits(id, G.b.gate).map((e) => B.stepsBetween(e.to, s, G.b.gate))) : B.stepsBetween(id, s, G.b.gate)))); // standing on one: all the way round again
// Where a soup goes next. first: the opening one, close enough to Start to be fought over in the first two rounds.
// Otherwise: not right in front of whoever just bought, and somewhere another player can reach in about two rolls.
function newSoupSpot(avoid, first) {
  const taken = new Set([...G.b.soups, G.b.tax, avoid]), d = (a, b) => B.stepsBetween(a, b, G.b.gate);
  const free = B.SOUP_SPOTS.filter((s) => !taken.has(s));
  if (first) { const near = free.filter((s) => d(avoid, s) >= 4 && d(avoid, s) <= 8); if (near.length) return pick(near); }
  const far = free.filter((s) => !avoid || d(avoid, s) >= 6);
  const near = far.filter((s) => G.players.some((p) => p.pos !== avoid && d(p.pos, s) >= 3 && d(p.pos, s) <= 9));
  return pick(near.length ? near : far.length ? far : free.length ? free : B.SOUP_SPOTS);
}
// A line from somebody on the casino floor, in their voice: Slone's (slone.js) half the time once he has written some.
const castLine = (who, kind, o) => say(fmt(own((CAST_LINES[who] || {})[kind], vary(C.CAST[who][kind])), o || {}), who);
// The camera goes to one spot on the floor for a moment, with a few words over it.
async function lookAt(id, label, ms) { G.focus = { id, label, z: 1.9 }; touch(); await sleep(ms); G.focus = null; }
// Reaching a Golden Soup stops the show: the seller, the offer, the can over their head, then where the next one went.
async function soupStop(p, id) {
  const cost = soupPrice(1, p), cost2 = soupPrice(2, p);
  if (isVip(p) && G.odd && p.coins >= cost) G.odd.could = true; // step two of the route watches the VIP here
  if (p.coins < cost) { castLine('soup', 'broke', { name: p.name, need: cost - p.coins }); sfx('sad'); await sleep(p.bot ? 1300 : 2000); return; }
  const canTwo = p.coins >= cost2, s = G.scene = { kind: 'soup', pid: p.id, t0: gnow(), stage: 'ask', cost, cost2, full: SOUP_COST, two: canTwo, had: p.soups, k: 0, at: 0 };
  sfx('event'); castLine('soup', cost < SOUP_COST ? 'first' : 'open', { name: p.name, cost });
  const options = [{ id: '1', label: `BUY 1 SOUP (${cost})` }];
  if (canTwo) options.push({ id: '2', label: `BUY 2 SOUPS (${cost2})` });
  options.push({ id: 'no', label: 'No thanks', sub: `You have ${coins(p.coins)}` });
  const v = await ask(p, { screen: 'choice', prompt: 'GOLDEN SOUP!', options, vibrate: true }, 20000, '1', () => ({ delay: 1100, value: canTwo ? '2' : '1' }));
  if (v !== '1' && v !== '2') { G.scene = null; castLine('soup', 'no', { name: p.name, coins: p.coins }); await sleep(1600); return; }
  const k = v === '2' && canTwo ? 2 : 1;
  Object.assign(s, { stage: 'buy', k, at: gnow() }); say(''); sfx('coin'); touch();
  addCoins(p, -soupPrice(k, p)); p.stats.cans = (p.stats.cans || 0) + k; G.b.sold += k; p.soups += k; sendView(p);
  await sleep(900, true); sfx('soup'); fx('soup', { x: 190, y: 250 }); // the can is over their head
  if (isVip(p)) vipBoughtSoup();
  if (G.fun && G.fun.birthday) fx('party');
  if (Math.random() < 0.4) castLine('soup', 'sold', { name: p.name }); else say(k === 2 ? `TWO Golden Soups for ${p.name}! That makes ${p.soups}.` : fmt(vary(p.soups > 1 ? C.SOUP_GET_MORE : C.SOUP_GET), { name: p.name, soups: p.soups }));
  await sleep(p.bot ? 1900 : 3300);
  // The soup moves to another spot, and the Tax Ghost takes the place where it was.
  G.scene = null; await sleep(250, true);
  const next = newSoupSpot(id); G.b.soups = G.b.soups.filter((q) => q !== id); G.b.soups.push(next); G.b.tax = id; sfx('haunt');
  const near = G.players.slice().sort((a, b) => B.stepsBetween(a.pos, next, G.b.gate) - B.stepsBetween(b.pos, next, G.b.gate))[0];
  say(cost < SOUP_COST ? `That was ${p.name}'s cheap one. The next can is ${SOUP_COST}.` : fmt(vary(C.SOUP_MOVED), { name: near.name, n: B.stepsBetween(near.pos, next, G.b.gate) }));
  await lookAt(next, 'THE NEXT SOUP', p.bot ? 1900 : 2700);
}

async function shop(p) {
  if (p.items.length >= MAX_ITEMS || p.coins < 4) return;
  const stock = shuffle(Object.keys(C.ITEMS)).slice(0, 3), afford = stock.filter((it) => C.ITEMS[it].price <= p.coins), wants = afford.length && p.coins >= 26 ? pick(afford) : null;
  if (p.bot && !wants) return; // a bot that would only look does not hold up the line
  await meet('shop', 'P');
  const c = G.scene = { kind: 'offer', who: 'carl', pid: p.id, t0: gnow(), title: 'SNACKS AND ITEMS', cards: stock.map((it) => ({ pic: it, label: C.ITEMS[it].name, sub: C.ITEMS[it].short, price: C.ITEMS[it].price, off: C.ITEMS[it].price > p.coins })), pick: null };
  say(vary(C.CARL.open), 'carl');
  const options = stock.map((it) => ({ id: it, label: `${C.ITEMS[it].name.toUpperCase()}  ${C.ITEMS[it].price}`, sub: C.ITEMS[it].short }));
  options.push({ id: 'no', label: 'No thanks' });
  const v = await ask(p, { screen: 'choice', prompt: `SHOP (you have ${p.coins})`, options, vibrate: true }, 18000, 'no', () => ({ delay: 1100, value: wants || 'no' }));
  const it = C.ITEMS[v];
  if (it && stock.includes(v) && it.price <= p.coins) { c.pick = stock.indexOf(v); touch(); addCoins(p, -it.price); spent(p, it.price); giveItem(p, v); sfx('coin'); say(fmt(vary(C.CARL.sold), { item: it.name }), 'carl'); await sleep(p.bot ? 1100 : 1700); }
  else if (it) { say(vary(C.CARL.broke), 'carl'); await sleep(1400); }
  else { G.scene = null; if (!p.bot) { say(vary(C.CARL.no), 'carl'); await sleep(1200); } }
  G.scene = null;
}

// Every time someone walks past the light switch the Spotlight counts down.
// At zero it sweeps High Roller Row and everyone standing there loses half their coins.
async function lightSwitch(p) {
  G.b.light--; sfx('tick');
  if (G.b.light > 0) { if (G.b.light <= 2) { say(`${p.name} bumped the light switch. Spotlight in ${G.b.light}...`); await sleep(1300); } return; }
  G.b.light = 0; sfx('frenzy');
  say('SPOTLIGHT! High Roller Row, smile!'); await sleep(1900);
  const victims = G.players.filter((q) => B.MIDDLE.includes(q.pos));
  if (!victims.length) say('It landed on an empty space.');
  else {
    sfx('bomb');
    const hit = [];
    for (const v of victims) { if (shielded(v, 'the Spotlight')) continue; const d = -addCoins(v, -Math.floor(v.coins / 2)); G.b.bank += d; hit.push(v.name); }
    if (hit.length) say(`${hit.join(' and ')} lost half their coins!`);
  }
  await sleep(2400);
  G.b.light = B.LIGHT_START;
}

// What this space is and what it does, on a card over the blob that landed on it. Everybody can read it from the couch, so
// it is up for a good while the first time in a show, and a moment after that.
function signUp(type, title, line, ms) { G.sign = { type, title, line, t0: gnow(), ms: ms * SPEED }; touch(); return sleep(ms, true); }
async function sign(p, t) {
  if (t === '-') return; const met = G.b.met || (G.b.met = {}), first = !met[t], mult = G.frenzy ? 2 : 1; met[t] = 1;
  const name = `${(B.TYPES[t] || {}).name || ''}${['B', 'R', 'G'].includes(t) ? ' space' : ''}`.toUpperCase();
  const line = t === 'B' ? `+${3 * mult} coins.` : t === 'R' ? `-${3 * mult} coins.` : t === 'G' ? `+${8 * mult} coins.` : SPACES[t] || '';
  await signUp(t, name, line, (first && !['B', 'R'].includes(t) ? 2600 : p.bot ? 900 : 1300) * pace());
  G.sign = null;
}
// Something met on the way past, the first time in a show: the shop, the ghost, a slot machine, a fight.
async function meet(kind, type) {
  const met = G.b.met || (G.b.met = {}); if (met[kind] || (type && met[type])) return; met[kind] = 1;
  sfx('event'); await signUp(type || kind, MEETS[kind][0], MEETS[kind][1], 2600 * pace()); G.sign = null;
}
async function landOn(p) {
  await famousCheck(p);
  if (zeroHere(p)) return spaceZero(p);
  const t = B.typeAt(p.pos, G.b.twist);
  fx('land', { pid: p.id, type: t, label: '' }); sfx('land');
  await sleep(p.bot ? 250 : 350, true);
  await sign(p, t);
  const mult = G.frenzy ? 2 : 1;
  if (t !== 'R') p.stats.redRun = 0;
  const gain = async (n, line, plain) => {
    addCoins(p, n); sfx(n >= 0 ? 'coin' : 'bad');
    if (plain && Math.random() > (p.bot ? 0.1 : 0.3)) { say(''); await sleep(p.bot ? 800 : 1300, true); } // the coins already said it
    else { say(line); await sleep(1500); }
  };
  if (t === 'U' || (t === 'B' && Math.random() < 0.06)) await luckyBox(p); // a lucky box sometimes pops up on a blue space too
  else if (t === 'C') await security(p);
  else if (t === 'B' || t === 'S' || t === 'X') await gain(3 * mult, fmt(vary(C.BLUE_LINES), { n: 3 * mult }), true);
  else if (t === 'G') await gain(8 * mult, fmt(vary(C.GOLD_LINES), { n: 8 * mult }));
  else if (t === 'R') { p.stats.reds++; p.stats.redRun = (p.stats.redRun || 0) + 1; if (p.stats.redRun >= 2) await gain(-3 * mult, fmt(vary(C.RED_AGAIN), { name: p.name, n: p.stats.redRun })); else await gain(-3 * mult, fmt(vary(C.RED_LINES), { n: 3 * mult }), true); }
  else if (t === 'Q') { p.stats.events++; await randomEvent(p); }
  else if (t === 'Z') { p.stats.events++; await zimblortDeal(p); }
  else if (t === 'I') {
    if (p.items.length >= MAX_ITEMS) { addCoins(p, 3); sfx('coin'); say('Pockets full. Have 3 coins instead.'); await sleep(1500); }
    else {
      const pool = shuffle([...new Set(C.ITEM_DROPS)]).slice(0, 5), k = rand(pool.length), it = pool[k];
      castLine('intern', 'open', { name: p.name });
      await slotPick(p, 'FREE ITEM', pool.map((x) => C.ITEMS[x].name.toUpperCase()), k, 'intern');
      giveItem(p, it); sfx('coin'); say(`${p.name} gets a ${C.ITEMS[it].name}.`); await sleep(1700);
    }
  } else if (t === 'M') await machine(p, p.pos);
  else if (t === 'P') { await gain(3, 'Free sample from Craft Services. +3 coins.'); }
  else if (t === 'K') {
    if (G.b.bank > 0) { // everything the fines, the tolls and the lost bets piled up
      const n = G.b.bank; G.scene = { kind: 'bank', pid: p.id, t0: gnow(), n, at: 0 }; castLine('bank', 'open', { name: p.name, n }); sfx('event'); await sleep(p.bot ? 1100 : 2000);
      G.scene.at = gnow(); G.b.bank = 0; sfx('soup'); addCoins(p, n); touch(); await sleep(p.bot ? 1500 : 2300); G.scene = null;
    } else { castLine('bank', 'empty', { name: p.name }); addCoins(p, 3); sfx('coin'); await sleep(1700); }
  } else if (t === 'D') {
    // He closes one of the two ways out of the first fork, for two rounds, and never the only way to a soup.
    const states = ['m', 'o', null].filter((g) => g !== G.b.gate && G.b.soups.every((q) => B.stepsBetween(B.START, q, g) < 99));
    G.b.gate = states.length ? pick(states) : null; G.b.gateTill = G.turn + 2; sfx('event'); addCoins(p, 2);
    castLine('dir', G.b.gate || 'open'); await lookAt(G.b.gate ? B.GATE_AT[G.b.gate] : B.JUNCTION_GATE, G.b.gate ? 'CLOSED FOR 2 ROUNDS' : 'OPEN', p.bot ? 1900 : 2700);
  } else if (t === 'W') await cannon(p);
  else if (t === 'T') {
    const to = pick(B.TRAP_EXITS); sfx('bomb');
    say(`${p.name} fell through a trapdoor!`); await sleep(1200);
    p.pos = to; sfx('whoosh'); say(`...and came out on the other side of the floor.`); await sleep(1500);
  } else if (t === 'L') await wheel(p);
  else if (t === 'V') await duel(p);
  else if (t === '-') { say(`${p.name} stops halfway up the stairs.`); await sleep(1300); }
}

async function cannon(p) {
  if (p.coins < 5) { await sleep(200); addCoins(p, 3); say(`FIVE COINS, ${p.name}! OH. YOU ARE POOR! HAVE THREE!`, 'cannon'); await sleep(1500); return; }
  G.scene = { kind: 'offer', who: 'cannon', pid: p.id, t0: gnow(), title: 'THE CANNON', note: 'IT LANDS ACROSS THE FLOOR', price: 5, pic: 'cannon' }; castLine('cannon', 'open', { name: p.name });
  const v = await ask(p, { screen: 'choice', prompt: 'CANNON?', options: [{ id: 'yes', label: 'FIRE! (5 coins)', sub: 'You land across the floor' }, { id: 'no', label: 'No thanks' }], vibrate: true }, 14000, 'no', () => ({ delay: 1000, value: Math.random() < 0.6 ? 'yes' : 'no' }));
  G.scene = null;
  if (v === 'yes') {
    // in goes the blob, the fuse burns, and it flies right across the floor
    addCoins(p, -5); spent(p, 5); castLine('cannon', 'sold'); fx('cannon', { pid: p.id }); sfx('whoosh'); await sleep(1500, true);
    sfx('bomb'); p.pos = B.CANNON_TO; touch(); await sleep(1650, true);
    sfx('land'); say(`BOOM! ${p.name} lands on the far side of the floor.`); await sleep(1700);
  }
  else { castLine('cannon', 'no'); await sleep(1300); }
}

// ---------------------------------------------------------------- Grumbo's slot machines
// Four spaces have a machine on them (B.MACHINES). Walk past or land on one and Grumbo will sell it to you. Whoever owns it
// when the show ends gets a Golden Soup out of it. A rival who lands on it feeds it 5 coins, which go to the owner, and
// gets one pull. Anybody can take it off you: the price goes up by 5 every time, and it is paid to the owner, not to the house.
const spent = (p, n) => { p.stats.spent = (p.stats.spent || 0) + n; };
const SLOT_PRICE = 10, SLOT_STEP = 5, SLOT_FEED = 5;
const slotAt = (id) => G.b.slots[id] || (G.b.slots[id] = { owner: null, price: 0 });
const slotCost = (id) => { const s = slotAt(id); return byId(s.owner) ? s.price + SLOT_STEP : SLOT_PRICE; };
async function grumbo(p, id, landed) {
  const s = slotAt(id), owner = byId(s.owner), cost = slotCost(id);
  if ((owner && ours(p, owner.id)) || (sawGrumbo && !landed)) return;
  if (p.coins < cost) { if (landed) { castLine('slot', 'broke', { name: p.name, need: cost - p.coins }); await sleep(p.bot ? 1200 : 1900); } return; }
  const wants = p.coins >= cost + soupPrice(1, p) || (p.stats.cans && Math.random() < 0.5);
  if (p.bot && !wants) return; // a bot that would say no does not get a scene
  sawGrumbo = true; await meet('slot', 'M');
  const c = G.scene = { kind: 'slot', pid: p.id, t0: gnow(), stage: 'ask', at: 0, cost, owner: owner ? owner.id : null }; sfx('event');
  castLine('slot', owner ? 'taken' : 'open', { name: p.name, cost, owner: owner && owner.name });
  const v = await ask(p, { screen: 'choice', prompt: owner ? `${owner.name}'S SLOT MACHINE` : 'BUY A SLOT MACHINE?', sub: `1 soup at the end. Rivals pay you ${SLOT_FEED}.`,
    options: [{ id: 'buy', label: owner ? `TAKE IT (${cost})` : `BUY IT (${cost})`, sub: owner ? `${owner.name} gets the coins` : `You have ${coins(p.coins)}` }, { id: 'no', label: 'No thanks' }], vibrate: true }, 16000, 'no', () => ({ delay: 900, value: 'buy' }));
  if (v !== 'buy' || p.coins < cost) { G.scene = null; castLine('slot', 'no', { name: p.name }); await sleep(1400); return; }
  if (owner) { pay(p, owner, cost); toast(owner, `${p.name} bought your slot machine. The ${cost} coins are yours.`, true); } else G.b.bank += -addCoins(p, -cost);
  spent(p, cost); Object.assign(s, { owner: p.id, price: cost }); Object.assign(c, { stage: 'sold', at: gnow() });
  G.b.deals.log.push({ k: 'slot', a: p.id, b: owner ? owner.id : null, n: cost });
  sfx('soup'); fx('soup', { x: 520, y: 300 }); castLine('slot', 'sold', { name: p.name }); touch(); await sleep(p.bot ? 1600 : 2600);
  G.scene = null;
}
// Three reels. Three the same pays 15, a pair pays 3.
const REELS = 4;
async function pull(p, line) {
  const syms = [0, 1, 2].map(() => rand(REELS)), same = new Set(syms).size, mult = G.frenzy ? 2 : 1, n = (same === 1 ? 15 : same === 2 ? 3 : 0) * mult;
  const c = G.scene = { kind: 'reels', pid: p.id, t0: gnow(), syms, stops: p.bot ? [500, 800, 1100] : [900, 1500, 2300], n: null }; sfx('drum'); if (line) line();
  await sleep(c.stops[2] + 150, true); c.n = n; c.at = gnow(); fx('reveal'); if (n) { addCoins(p, n); sfx(same === 1 ? 'soup' : 'coin'); } else sfx('sad'); touch();
  if (same === 1) say(`Three in a row. ${p.name} takes ${n} coins off the house.`, 'slot');
  await sleep(p.bot ? 900 : 1700, true); G.scene = null;
}
async function machine(p, id) {
  const s = slotAt(id), owner = byId(s.owner);
  if (owner && ours(p, owner.id)) return pull(p, () => castLine('slot', 'own', { name: p.name }));
  if (owner) {
    const n = pay(p, owner, SLOT_FEED * (G.frenzy ? 2 : 1)); sfx('bad'); owner.stats.fed = (owner.stats.fed || 0) + n;
    if (n) toast(owner, `${p.name} fed your slot machine. +${n}.`, true);
    await pull(p, () => (n ? castLine('slot', 'pay', { name: p.name, owner: owner.name, n }) : say(`${p.name} has nothing to feed it. One pull anyway.`, 'slot')));
  }
  if (p.coins >= slotCost(id)) await grumbo(p, id, true);
  else if (!owner) { castLine('slot', 'broke', { name: p.name, need: slotCost(id) - p.coins }); await sleep(p.bot ? 1200 : 1900); }
}
// The end of the show: every machine with an owner pays out one soup.
async function slotPayout() {
  const list = B.MACHINES.map((id) => ({ id, p: byId((G.b.slots[id] || {}).owner) })).filter((x) => x.p); if (!list.length) return;
  const c = G.scene = { kind: 'payout', pid: list[0].p.id, t0: gnow(), list: list.map((x) => x.p.id), shown: 0 };
  for (const p of G.players) setView(p, bigView('THE MACHINES PAY OUT', list.some((x) => x.p === p) ? 'One of them is yours' : 'Look at the TV'));
  say(list.length === 1 ? `One machine has an owner. One soup, ${list[0].p.name}.` : 'The machines pay out. One soup each. I counted twice.', 'slot'); sfx('round'); await sleep(2200);
  for (const x of list) { c.shown++; c.at = gnow(); x.p.soups++; sendView(x.p); sfx('soup'); touch(); await sleep(1500, true); }
  await sleep(900); G.scene = null;
}

// ---------------------------------------------------------------- Bev's wheel
// The odds are what the TV shows: eight slices, one spin. Bev will change the slices for money.
const BRIBES = [5, 15];
async function wheel(p) {
  let slices = C.WHEEL.slice();
  const w = G.wheel = { labels: slices.map((x) => x.label), idx: null, pid: p.id, t0: gnow(), ask: true }; sfx('event'); castLine('wheel', 'open', { name: p.name });
  const can = BRIBES.filter((n) => p.coins >= n);
  const v = can.length ? await ask(p, { screen: 'choice', prompt: 'THE WHEEL OF WHATEVER', options: [{ id: '0', label: 'SPIN IT', sub: 'free' }, ...can.map((n) => ({ id: String(n), label: `SLIP ${C.CAST.wheel.name} ${n}`, sub: n === 5 ? 'the two bad slices go away' : 'they turn into Golden Soup' }))], vibrate: true }, 15000, '0',
    () => ({ delay: 900, value: p.coins >= 25 && Math.random() < 0.5 ? '15' : p.coins >= 5 && Math.random() < 0.4 ? '5' : '0' })) : '0';
  const n = can.includes(Number(v)) ? Number(v) : 0;
  if (n) { // the bribe is hers. It does not go to the Bank
    addCoins(p, -n); sfx('coin'); p.stats.bribed = (p.stats.bribed || 0) + n; spent(p, n);
    const soup = C.WHEEL.find((x) => x.label === 'SOUP?!'); slices = slices.map((x) => (x.label === 'NADA' || x.label === '-5' ? (n === 5 ? C.WHEEL_NICE : soup) : x));
    w.labels = slices.map((x) => x.label); w.bribe = n; castLine('wheel', 'bribe', { name: p.name, n }); touch(); await sleep(p.bot ? 900 : 1800);
  } else if (can.length && !p.bot) castLine('wheel', 'clean', { name: p.name });
  w.ask = false; w.t0 = gnow(); sfx('drum'); touch();
  await sleep(2600, true);
  const idx = rand(slices.length), got = slices[idx]; w.idx = idx;
  fx('reveal'); await sleep(500, true);
  say(fmt(got.text, p));
  if (got.label === '+10' || got.label === '+5') { addCoins(p, Number(got.label)); sfx('coin'); }
  else if (got.label === '-5') { addCoins(p, -5); sfx('bad'); }
  else if (got.label === 'ITEM') { if (!giveItem(p, pick(C.ITEM_DROPS))) addCoins(p, 4); sfx('coin'); }
  else if (got.label === '+3 ALL') { for (const q of G.players) addCoins(q, 3); sfx('coin'); }
  else if (got.label === '+20') { addCoins(p, 20); sfx('soup'); }
  else if (got.label === 'SOUP?!') { p.soups++; pop(p, '+1 SOUP', '#ffe08a'); sfx('soup'); sendView(p); }
  else sfx('sad');
  await sleep(p.bot ? 1900 : 2600);
  G.wheel = null;
  if (got.label === 'BIG SWAP') await bigSwap(p);
}

// A duel stops the turn order, so it is always a short game.
// ring: a big game that was built to be a duel too (Rally, Prop Sword Duel)
const duelGames = () => MINIGAMES.filter((m) => m.duel && (!m.big || m.ring) && m.id !== 'steer' && !opts.off.includes(m.id));
// Two players put coins in a pot and a minigame decides who takes it.
async function fight(p, rival) {
  const stake = Math.min(10, p.coins, rival.coins);
  addCoins(p, -stake); addCoins(rival, -stake);
  if (!(p.bot && rival.bot)) {
    say(`${p.name} vs ${rival.name}. ${coins(stake)} each!`);
    for (const [a, b] of [[p, rival], [rival, p]]) toast(a, `Duel with ${b.name}: you put in ${coins(stake)}. The winner takes ${stake * 2}.`);
    await sleep(2200);
  }
  // Two bots do not get the stage. Nobody came to watch that: it is settled backstage in one line.
  if (p.bot && rival.bot) {
    const w = Math.random() < 0.5 ? p : rival, l = w === p ? rival : p; sfx('hit');
    say(`${p.name} and ${rival.name} take it backstage. ${w.name} comes back with ${stake * 2} coins.`); await sleep(1200);
    addCoins(w, stake * 2); void l; await sleep(1400); return;
  }
  // not a game that was on lately, as a duel or as the round's minigame
  const all = duelGames(), due = MEM.freshest(all.map((m) => m.id)), rest = all.filter((m) => !duelBag.includes(m.id) && !G.bag.slice(-3).includes(m.id)), unseen = rest.filter((m) => due.includes(m.id)), fresh = unseen.length ? unseen : rest, mg = all.find((m) => m.id === ONLY) || pick(fresh.length ? fresh : all); // ONLY: the debug page's pick
  duelBag = [...duelBag, mg.id].slice(-Math.min(5, all.length - 1));
  G.bag = [...G.bag.filter((id) => id !== mg.id), mg.id].slice(-7); // the round picker stays away from it too
  await runMinigame({ ps: [p, rival], duel: { pot: stake * 2 }, mg });
}
// VS space: pick a rival. If somebody paid you to duel one of them, that is who you fight.
async function duel(p) {
  const others = foes(p).filter((q) => q.coins > 0);
  if (!others.length || p.coins < 1 || !duelGames().length) { addCoins(p, 3); sfx('coin'); say('There\'s no one left to duel. Have 3 coins.'); await sleep(1500); return; }
  const job = takeJob(p, others);
  if (job) { say('DUEL! And this one is business.'); sfx('event'); await sleep(1800); return fight(p, job); }
  say('DUEL! Pick a victim.'); sfx('event');
  const pid = await ask(p, { screen: 'choice', prompt: 'DUEL WHO?', options: others.map((o) => ({ id: o.id, label: o.name, char: o.char, hat: o.hat, sub: `${coins(Math.min(10, p.coins, o.coins))} each` })), grid: others.length > 4, vibrate: true }, 12000, () => pick(others).id,
    () => ({ value: others.slice().sort((a, b) => b.coins - a.coins)[0].id }));
  await fight(p, byId(pid) || pick(others));
}
// Walking past (or stopping next to) a rival: you may pick a fight. Once a turn, and not on the first turn
// when everyone is still bunched up at Start. A paid job is not a choice.
// WALK_FIGHTS: how many of these fights a whole round allows. AI playtest 1 had 18 duels in 10 turns with
// 8 players, more than the round minigames, and six people watched each one. Hit jobs and VS spaces still count extra.
const WALK_FIGHTS = 1;
async function meetRivals(p, id) {
  const here = foes(p).filter((q) => q.pos === id && q.coins > 0);
  if (!here.length || p.coins < 1 || !duelGames().length) return;
  const job = takeJob(p, here);
  if (job) { sfx('event'); say(`${p.name} stops next to ${job.name}. This one is business.`); await sleep(2000); foughtThisTurn = true; return fight(p, job); }
  if (foughtThisTurn || G.turn < 2 || (G.b.walkFights || {})[G.turn] >= WALK_FIGHTS) return;
  foughtThisTurn = true; // one question a turn, fight or not
  await meet('fight', 'V');
  const options = here.map((o) => ({ id: o.id, label: 'DUEL ' + o.name, char: o.char, hat: o.hat, sub: `${coins(Math.min(10, p.coins, o.coins))} each` })); options.push({ id: 'no', label: 'Keep walking' });
  const v = await ask(p, { screen: 'choice', prompt: 'Pick a fight?', options, vibrate: true }, 10000, 'no', () => { const t = here.find((o) => !G.b.deals.pals.includes(p.id + '>' + o.id)); return { delay: 400 + rand(400), value: t && Math.random() < (t.bot ? 0.06 : 0.14) ? t.id : 'no' }; });
  const rival = here.find((o) => o.id === v);
  if (rival) { G.b.walkFights = { ...(G.b.walkFights || {}), [G.turn]: ((G.b.walkFights || {})[G.turn] || 0) + 1 }; sfx('event'); await fight(p, rival); }
}

// ---------------------------------------------------------------- the Tax Ghost
// It drifts a few spaces after every turn. Touch it (walk through it, or have it land on you) and it takes
// a fifth of your coins. Then it sinks into the floor and comes up somewhere else. A Shield does nothing.
// Money Laundry does: the ghost finds nothing, and any dirty money comes out clean.
const GHOST_CUT = 0.2;
function ghostSpot() {
  const taken = new Set([...G.players.map((p) => p.pos), ...G.b.soups, G.b.tax, B.START]);
  const free = B.ORDER.filter((id) => !taken.has(id) && B.NODES[id].type !== '-'), plain = free.filter((id) => ['B', 'R'].includes(B.NODES[id].type));
  return pick(plain.length ? plain : free.length ? free : B.ORDER);
}
async function ghostTouch(ps) {
  for (const p of ps) {
    if (p.coins <= 0) continue;
    await meet('tax');
    const i = p.items.indexOf('laundry');
    if (i >= 0) {
      const washed = Math.min(p.dirty || 0, p.coins); p.items.splice(i, 1); p.dirty = 0; pop(p, 'LAUNDRY!', '#9ad0ff'); sfx('pick'); sendView(p);
      say(washed ? `${p.name} was doing laundry. The ghost finds nothing, and ${washed === 1 ? '1 dirty coin comes' : washed + ' dirty coins come'} out clean.` : `${p.name} was doing laundry. The ghost finds nothing.`); await sleep(2200);
    } else {
      const take = Math.min(p.coins, Math.max(2, Math.ceil(p.coins * GHOST_CUT)));
      fx('ghost', { pid: p.id }); sfx('ghost'); say('');
      await sleep(900, true);
      const d = -addCoins(p, -take); G.b.bank += d; p.stats.ghost = (p.stats.ghost || 0) + 1;
      say(fmt(vary(C.GHOST_LINES), { n: d, name: p.name }), 'tax'); toast(p, `The Tax Ghost took ${coins(d)}.`); await sleep(2000);
    }
  }
  G.b.tax = ghostSpot(); sfx('haunt'); touch();
  await sleep(600, true);
}
async function ghostDrift() {
  if (!G.b.tax || !B.NODES[G.b.tax]) return;
  for (let i = 0, n = 1 + rand(3); i < n; i++) {
    const exits = B.NODES[G.b.tax].next, walk = exits.filter((e) => !e.jump && !e.slide);
    G.b.tax = pick(walk.length ? walk : exits).to; touch();
    await sleep(240, true);
  }
  const here = G.players.filter((q) => q.pos === G.b.tax && q.coins > 0);
  if (here.length) await ghostTouch(here);
}

const EVENTS = [
  { w: 3, label: 'Tax audit: lose 5 coins', run: async (p) => { say('Tax audit! 5 coins for paperwork.'); G.b.bank += -addCoins(p, -5); sfx('bad'); } },
  { w: 3, label: 'Coupon: +10 coins', run: async (p) => { say('A coupon for 10 free coins!'); addCoins(p, 10); sfx('coin'); } },
  { w: 2, label: 'Swap places with someone', run: async (p) => {
    const others = G.players.filter((q) => q !== p);
    if (!others.length) { say('Nobody to swap with.'); return; }
    const o = pick(others); const tmp = p.pos; p.pos = o.pos; o.pos = tmp; sfx('whoosh');
    say(`SWAP! ${p.name} and ${o.name} switch places.`);
  } },
  { w: 2, label: 'Everyone gives you 2 coins', run: async (p) => { say(`Charity! Everyone gives ${p.name} 2 coins.`); for (const q of foes(p)) pay(q, p, 2); sfx('coin'); } },
  { w: 2, label: 'Give 5 coins to last place', run: async (p) => {
    const last = foes(p).sort((a, b) => placeOf(b) - placeOf(a))[0];
    if (!last) { say('Nobody to give them to.'); return; }
    say(`${p.name} gives 5 coins to ${last.name}. Not by choice.`); pay(p, last, 5); sfx('coin');
  } },
  { w: 2, label: 'A Golden Soup moves', run: async () => { if (G.b.soups.length) { const i = rand(G.b.soups.length); const old = G.b.soups[i]; G.b.soups[i] = newSoupSpot(old); } sfx('whoosh'); say('A Golden Soup just moved to another table.'); } },
  { w: 2, label: 'Everyone gets 3 coins', run: async () => { say('Coin shower! Everybody gets 3 coins.'); for (const q of G.players) addCoins(q, 3); sfx('coin'); } },
  { w: 2, label: 'Back to Start', run: async (p) => { p.pos = B.START; sfx('whoosh'); say('SECURITY! Back to Start with you.'); } },
  { w: 2, label: 'Coins in a prop box: +4', run: async (p) => { addCoins(p, 4); say(`${p.name} found 4 coins in a prop box.`); sfx('coin'); } },
  { w: 1, label: 'Robin Hood: swap coins with the richest', run: async (p) => {
    const rich = G.players.slice().sort((a, b) => b.coins - a.coins)[0];
    if (ours(p, rich.id)) { say('Robin Hood has nobody richer to rob.'); return; }
    const a = p.coins, b = rich.coins; addCoins(p, b - a); addCoins(rich, a - b); sfx('whoosh');
    say(`ROBIN HOOD! ${p.name} swaps coins with ${rich.name}.`);
  } },
  { w: 1, label: 'The Spotlight warms up', run: async () => { G.b.light = 1; sfx('frenzy'); say('Uh oh. The Spotlight is one bump away.'); } },
  { w: 2, label: 'The Big Swap', run: async (p) => { await bigSwap(p); } },
  { w: 2, label: 'Security check', run: async (p) => { await security(p); } },
];
// The TV lists a few things that could happen. A highlight runs down the list like a slot machine
// and stops on the real one, holds a moment so everyone can read it, then gets out of the way.
async function slotPick(p, title, labels, idx, who) { // who: somebody from cast.js holding the list
  const dur = p.bot ? 1600 : 3400;
  G.show = { kind: 'slot', title, who, pid: p.id, opts: labels, idx, t0: gnow(), dur, done: false };
  sfx('drum'); touch();
  await sleep(dur, true);
  G.show.done = true; fx('reveal');
  await sleep(p.bot ? 1000 : 1400, true);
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
  say(p.bot ? `A lucky box for ${p.name}.` : fmt(vary(C.LUCKY_LINES), { name: p.name }));
  await sleep(p.bot ? 300 : 900, true);
  const v = await ask(p, { screen: 'timing', mode: 'fill', title: 'LUCKY BOX', sub: 'Tap when the bar is FULL', period, vibrate: true }, 9000, 0.25, () => ({ delay: 250 + rand(300), value: Math.min(1, Math.abs(gauss()) * 0.3 + Math.random() * 0.7) }));
  const pos = Math.max(0, Math.min(1, Number(v) || 0)), n = (pos >= 0.94 ? 20 : 2 + Math.round(pos * 12)) * (G.frenzy ? 2 : 1);
  G.show.val = n; fx('reveal'); addCoins(p, n); sfx(pos >= 0.94 ? 'soup' : 'coin');
  say(pos >= 0.94 ? `JACKPOT! ${n} coins for ${p.name}.` : pos < 0.3 ? `${n} coins. ${p.name} hit it early.` : `${n} coins out of the box.`);
  await sleep(p.bot ? 1300 : 2300);
  G.show = null;
}
// Security puts you on the lie detector: stay calm, stop the needle in the safe zone. Clean players get one easy
// question, worth 3 coins (a miss costs nothing). Anyone holding dirty money
// (illegal bets, bribes, side deals) gets three, each faster with a smaller green zone. Miss one and
// every dirty coin goes to the Bank. If somebody tipped Security off, the snitch gets half.
// The badge. Pass the lie detector clean and Pat lends it to you. Everybody can see who has it. Once a round the holder gets
// one true file about somebody, on their phone only. They can point the badge at anyone (Security checks them, and the holder
// gets half of what it finds), sell their silence, or lie. Point it at somebody clean and the badge goes to them.
const HUSH = 5;
function giveBadge(p, quiet) { G.b.badge = { pid: p.id, on: null, text: '', used: false }; newFile(); if (!quiet) castLine('sec', 'badge', { name: p.name }); }
function newFile() {
  const g = G.b.badge, h = g && byId(g.pid); if (!h) { G.b.badge = null; return; }
  const D = G.b.deals, nm = (id) => (byId(id) || {}).name, list = [];
  for (const q of G.players) if (q !== h && Math.min(q.dirty || 0, q.coins) >= 3) list.push({ on: q.id, text: `${q.name} is carrying ${Math.min(q.dirty, q.coins)} dirty coins.` });
  for (const j of D.jobs) if (j.hit !== h.id && nm(j.hit) && nm(j.target)) list.push({ on: j.hit, text: `${nm(j.hit)} was paid to duel ${nm(j.target)}.` });
  for (const e of D.log.slice(-6)) if (e.k === 'bribe' && e.b !== h.id && nm(e.a) && nm(e.b)) list.push({ on: e.b, text: `${nm(e.b)} took ${e.n} coins from ${nm(e.a)}.` });
  const f = list.length ? pick(list) : { on: null, text: 'Nothing tonight. Everybody is clean, or good at it.' };
  Object.assign(g, { on: f.on, text: f.text, used: false, hush: false }); sendView(h); if (f.on) toast(h, 'Pat slid you a file. Look in DEALS.', true);
}
const LIE = { zone: [0.24, 0.19, 0.15], period: [820, 700, 600] };
async function security(p, o = {}) {
  sfx('event');
  const amount = Math.min(p.dirty || 0, p.coins), dirty = amount > 0, n = dirty && !p.bot ? 3 : 1, qs = shuffle(C.SECURITY_QS).slice(0, n);
  if (p.bot && !o.tip) {
    // Nobody came to watch a robot sweat. One line, and the coins move.
    const ok = Math.random() < (dirty ? 0.42 : 0.74);
    if (dirty && ok) { sfx('coin'); say(fmt(vary(C.MACHINE_LINES), { name: p.name })); }
    else if (dirty) { const d = -addCoins(p, -amount); G.b.bank += d; p.stats.busted = (p.stats.busted || 0) + d; sfx('bad'); say(`Security checks ${p.name}. BUSTED! ${d} dirty coin${d === 1 ? '' : 's'} to the Bank.`); }
    else if (ok) { addCoins(p, 3); sfx('coin'); if (G.players.length > 2 && !G.b.badge) giveBadge(p); else say(`Security checks ${p.name}. Clean. 3 coins.`); }
    else { sfx('sad'); say(`Security checks ${p.name}. Clean, but sweating.`); }
    p.dirty = 0; sendView(p); await sleep(1900); return;
  }
  const sh = G.show = { kind: 'check', pid: p.id, dirty, t0: gnow(), res: null, q: '', k: 0, n, marks: [], stop: null, zone: [0.38, 0.62] };
  if (o.tip) say(`An anonymous tip, ${p.name}. Security would like a word.`, 'sec'); else castLine('sec', 'open', { name: p.name });
  await sleep(p.bot ? 1300 : 2000);
  let pass = true;
  for (let k = 0; k < n && pass; k++) {
    const w = LIE.zone[dirty ? k : 0], zone = [0.5 - w / 2, 0.5 + w / 2], period = LIE.period[dirty ? k : 0] * (opts.slow ? 1.6 : 1);
    Object.assign(sh, { q: qs[k], k, t0: gnow(), zone, period, stop: null }); say(''); touch();
    const v = await ask(p, { screen: 'timing', mode: 'needle', title: 'LIE DETECTOR', sub: n > 1 ? `${k + 1} of ${n}: ${qs[k]}` : qs[k], zone, period, vibrate: k === 0 }, 9000, 0, () => ({ delay: 400 + rand(400), value: Math.random() < (dirty ? 0.42 : 0.74) ? 0.5 : 0.92 }));
    pass = Number(v) >= zone[0] && Number(v) <= zone[1];
    sh.stop = Math.max(0, Math.min(1, Number(v) || 0)); sh.marks.push(pass); sfx(pass ? 'pick' : 'denied'); touch();
    await sleep(p.bot ? 600 : 1000, true);
  }
  sh.res = pass ? (dirty ? 'PASSED' : 'CLEAN') : dirty ? 'BUSTED' : 'NERVOUS'; fx('reveal'); say('');
  await sleep(p.bot ? 1000 : 1700, true);
  G.show = null; // the stamp has been read. The coins move on the board, where everybody can see whose they are
  if (dirty && pass) { sfx('coin'); say(fmt(vary(C.MACHINE_LINES), { name: p.name })); if (o.tip) toast(o.tip, `Your tip was good, but ${p.name} beat the machine. No payout, no fine.`, false); }
  else if (dirty) {
    const d = -addCoins(p, -amount), cut = o.tip ? Math.floor(d / 2) : 0; G.b.bank += d - cut; sfx('bad'); p.stats.busted = (p.stats.busted || 0) + d;
    if (o.tip) G.b.deals.log.push({ k: 'bust', a: o.tip.id, b: p.id, n: d });
    if (cut) { o.tip.coins += cut; sendView(o.tip); toast(o.tip, `Your tip paid off. +${cut} coins.`, true); }
    say(`BUSTED! ${d} dirty ${d === 1 ? 'coin' : 'coins'}${cut ? '. Half to the Bank, half to a snitch.' : d === 1 ? ' goes to the Bank.' : ' go to the Bank.'}`);
  } else if (pass) { addCoins(p, 3); sfx('coin'); if (G.players.length > 2 && (!G.b.badge || G.b.badge.pid !== p.id)) giveBadge(p); else say(`${p.name} is clean. 3 coins for your time.`); }
  else { sfx('sad'); say(`${p.name} is clean, but sweating. No reward for nervous people.`); }
  p.dirty = 0; sendView(p);
  await sleep(p.bot ? 1700 : 2600);
}

// ---------------------------------------------------------------- under-the-table deals
// All of this happens on phones. The TV shows none of it, unless Security busts somebody.
//   bribe: coins change hands with a short note. Nothing holds the other player to it.
//   hit:   pay someone to duel a third player. They are paid up front and must fight the next time they meet.
//   side:  two players bet against each other on who places higher in the next minigame.
//   snitch: tip off Security. A dirty target is checked on the spot and the snitch gets half of a bust.
// Coins that arrive through any of these are dirty until Security clears them (or takes them).
const DEAL_AMOUNTS = { bribe: [2, 5, 10, 20], hit: [5, 10, 15], side: [5, 10, 20] };
const JOB_TURNS = 3, OFFER_MS = 30000, TIP_FINE = 5;
const dealsOpen = () => G.b.sys.deals && G.phase === 'board' && !!G.step && (G.step.kind === 'turn' || G.step.kind === 'roll' || G.step.kind === 'mg') && G.players.length > 1;
function toast(p, text, good) { if (p && p.conn) p.conn.send({ type: 'toast', text: one1(text), good: !!good }); }
// Moves coins with no pop-up on the TV. to = null puts them in escrow (nowhere).
function slip(from, to, n) { n = Math.max(0, Math.min(n, from ? from.coins : n)); if (from) { from.coins -= n; sendView(from); } if (to) { to.coins += n; sendView(to); } touch(); return n; }
const offerText = (o) => { const f = byId(o.from), t = o.target && byId(o.target); if (o.kind === 'hush') return `${f ? f.name : '?'} has a Security file on you. ${o.amount} coins and it goes missing`; return o.kind === 'hit' ? `${f ? f.name : '?'} pays ${o.amount} if you duel ${t ? t.name : '?'}` : `${f ? f.name : '?'} bets ${o.amount} they beat you in the next minigame`; };
function dealsFor(p) {
  const D = G.b.deals, name = (id) => (byId(id) || {}).name || '?';
  return {
    open: dealsOpen(), amounts: DEAL_AMOUNTS, notes: C.BRIBE_NOTES, snitched: D.snitched[p.id] === G.turn, fine: TIP_FINE,
    others: foes(p).map((q) => ({ id: q.id, name: q.name, char: q.char, hat: q.hat, busy: D.jobs.some((j) => j.hit === q.id) })),
    offers: D.offers.filter((o) => o.to === p.id).map((o) => ({ id: o.id, text: offerText(o) })),
    jobs: D.jobs.filter((j) => j.hit === p.id).map((j) => `Duel ${name(j.target)} by turn ${j.due}`),
    hired: D.jobs.filter((j) => j.by === p.id).map((j) => `${name(j.hit)} owes you a duel with ${name(j.target)}`),
    badge: G.b.badge && G.b.badge.pid === p.id ? { text: G.b.badge.text, on: G.b.badge.on, onName: G.b.badge.on ? name(G.b.badge.on) : '', used: G.b.badge.used, hush: HUSH, hushed: G.b.badge.hush } : null,
    side: D.side.filter((s) => s.a === p.id || s.b === p.id).map((s) => `${s.amount} vs ${name(s.a === p.id ? s.b : s.a)}: next minigame`),
  };
}
function endOffer(o, taken) {
  const D = G.b.deals, i = D.offers.indexOf(o); if (i < 0) return;
  D.offers.splice(i, 1);
  const from = byId(o.from), to = byId(o.to);
  if (o.kind === 'hush') { // silence costs the one the file is about. Nothing was paid up front
    const g = G.b.badge; if (to) sendView(to); if (!from || !to) return;
    if (!taken) return toast(from, `${to.name} is not paying. Your move.`);
    const d = slip(to, from, o.amount); from.dirty = (from.dirty || 0) + d; if (g && g.pid === from.id) g.hush = to.id; sendView(from);
    toast(from, `${to.name} paid ${d}. That file never existed.`, true); return toast(to, `${from.name} forgot all about it. It cost you ${d}.`, true);
  }
  if (!taken) { if (from) { slip(null, from, o.amount); toast(from, `${to ? to.name : 'They'} said no. ${o.amount} coins back.`); } if (to) sendView(to); return; }
  if (!from || !to) return;
  if (o.kind === 'hit') {
    slip(null, to, o.amount); to.dirty = (to.dirty || 0) + o.amount;
    D.jobs.push({ by: from.id, hit: to.id, target: o.target, fee: o.amount, due: G.turn + JOB_TURNS }); D.log.push({ k: 'hit', a: from.id, b: to.id, c: o.target, n: o.amount });
    toast(from, `${to.name} took the job.`, true); toast(to, `Paid ${o.amount}. Now go find them.`, true);
  } else {
    if (to.coins < o.amount) { slip(null, from, o.amount); toast(from, `${to.name} can't cover it. ${o.amount} coins back.`); sendView(to); return; }
    slip(to, null, o.amount); D.side.push({ a: from.id, b: to.id, amount: o.amount });
    toast(from, `${to.name} took the bet.`, true); toast(to, 'The bet is on.', true);
  }
  sendView(from); sendView(to);
}
function makeOffer(o) {
  const D = G.b.deals, to = byId(o.to); o.id = newId(); D.offers.push(o);
  sendView(to); toast(to, 'An offer. Look at DEALS.');
  // it is taken back if nobody answers. Bots make up their minds quickly.
  sleep(to.bot ? 900 + rand(1500) : OFFER_MS, true).then(() => { if (D.offers.includes(o)) endOffer(o, to.bot && Math.random() < (o.kind === 'hit' ? 0.6 : 0.5)); }).catch(() => {});
}
function handleDeal(p, m) {
  const D = G.b.deals, now = Date.now();
  if (m.kind === 'answer') { const o = D.offers.find((x) => x.id === m.id && x.to === p.id); if (o) endOffer(o, !!m.yes); return; }
  if (!dealsOpen() || now - (p.lastDeal || 0) < 600) return;
  p.lastDeal = now;
  const to = byId(m.to), amt = Number(m.amount), no = (why) => toast(p, why || 'No deal.');
  if (!to || ours(p, to.id)) return no();
  if (m.kind === 'accuse' || m.kind === 'hush') {
    const g = G.b.badge; if (!g || g.pid !== p.id) return no('You do not have the badge.');
    if (g.used) return no('The badge works once a round.');
    if (m.kind === 'hush') {
      if (g.on !== to.id || g.hush) return no();
      g.hush = true; makeOffer({ kind: 'hush', from: p.id, to: to.id, amount: HUSH }); return toast(p, `${to.name} can pay ${HUSH} to lose that file.`, true);
    }
    if (g.hush === to.id) return no(`You sold that one. ${to.name} paid you to forget.`);
    g.used = true; D.tips.push({ by: p.id, on: to.id, badge: true }); D.log.push({ k: 'tip', a: p.id, b: to.id });
    sendView(p); return toast(p, `Pat will check ${to.name} before the next turn.`, true);
  }
  if (m.kind === 'snitch') {
    if (D.snitched[p.id] === G.turn) return no('One tip a turn.');
    if (p.coins < TIP_FINE) return no(`A wrong tip costs ${TIP_FINE}. You need ${TIP_FINE} coins to snitch.`); // AI playtest 1: broke players tipped for free
    D.snitched[p.id] = G.turn; D.tips.push({ by: p.id, on: to.id }); D.log.push({ k: 'tip', a: p.id, b: to.id });
    sendView(p); return toast(p, `Security will look at ${to.name} soon.`, true);
  }
  if (!DEAL_AMOUNTS[m.kind] || !DEAL_AMOUNTS[m.kind].includes(amt)) return no();
  if (p.coins < amt) return no('You cannot afford that.');
  if (m.kind === 'bribe') {
    const note = C.BRIBE_NOTES[m.note] || C.BRIBE_NOTES[0];
    slip(p, to, amt); to.dirty = (to.dirty || 0) + amt; sendView(to); D.log.push({ k: 'bribe', a: p.id, b: to.id, n: amt });
    if (to.bot && !D.pals.includes(to.id + '>' + p.id)) D.pals.push(to.id + '>' + p.id);
    toast(to, `${p.name} slipped you ${amt} coins. "${note}"`, true); return toast(p, to.bot ? `${to.name} has your ${amt} coins. It will not pick a fight with you.` : `${to.name} has your ${amt} coins.`, true);
  }
  if (D.offers.some((o) => o.from === p.id)) return no('One offer at a time.');
  if (m.kind === 'hit') {
    const target = byId(m.target);
    if (!target || target === p || target === to) return no();
    if (D.jobs.some((j) => j.hit === to.id)) return no(`${to.name} already has a job.`);
    slip(p, null, amt); makeOffer({ kind: 'hit', from: p.id, to: to.id, target: target.id, amount: amt });
    if (isVip(p) && G.odd && !G.odd.hits.includes(target.id)) G.odd.hits.push(target.id); // step three watches who the VIP wants hit
    return toast(p, `Offer sent to ${to.name}.`, true);
  }
  if (m.kind === 'side') {
    if (D.side.some((s) => (s.a === p.id && s.b === to.id) || (s.a === to.id && s.b === p.id))) return no('You two already have a bet.');
    slip(p, null, amt); makeOffer({ kind: 'side', from: p.id, to: to.id, amount: amt });
    return toast(p, `Bet offered to ${to.name}.`, true);
  }
}
// If p has been paid to duel one of these players, the job is used up and the target is returned.
function takeJob(p, among) {
  const D = G.b.deals, i = D.jobs.findIndex((j) => j.hit === p.id && among.some((q) => q.id === j.target));
  if (i < 0) return null;
  const [job] = D.jobs.splice(i, 1), by = byId(job.by);
  toast(by, `${p.name} is doing the job.`, true); sendView(p); if (by) sendView(by);
  return byId(job.target);
}
// A job not done in time: the fee goes back to whoever paid it, plus 5 for the insult.
function expireJobs(turn) {
  const D = G.b.deals;
  for (const j of D.jobs.filter((x) => x.due < turn)) {
    D.jobs.splice(D.jobs.indexOf(j), 1);
    const hit = byId(j.hit), by = byId(j.by); if (!hit || !by) continue;
    const d = slip(hit, by, j.fee + 5);
    toast(by, `${hit.name} never did the job. ${d} coins back.`, true); toast(hit, `Job not done. You paid back ${d} coins.`);
  }
  // offers and side bets from players who left are dropped
  D.side = D.side.filter((s) => byId(s.a) && byId(s.b));
}
// Private side bets pay out after a minigame: whoever is listed higher takes both stakes.
function settleSide(results) {
  const D = G.b.deals, at = (id) => results.findIndex((r) => r.pid === id);
  for (const s of D.side.splice(0)) {
    const a = byId(s.a), b = byId(s.b), ia = at(s.a), ib = at(s.b);
    if (!a || !b) { slip(null, a || b, s.amount); continue; }
    if (ia < 0 || ib < 0 || (results[ia].delta === results[ib].delta && results[ia].label === results[ib].label)) { slip(null, a, s.amount); slip(null, b, s.amount); toast(a, 'Side bet: a tie. Coins back.'); toast(b, 'Side bet: a tie. Coins back.'); continue; }
    const w = ia < ib ? a : b, l = w === a ? b : a;
    slip(null, w, s.amount * 2); w.dirty = (w.dirty || 0) + s.amount; sendView(w); D.log.push({ k: 'side', a: w.id, b: l.id, n: s.amount });
    toast(w, `Side bet won. +${s.amount} off ${l.name}.`, true); toast(l, `Side bet lost. ${w.name} has your ${s.amount}.`);
  }
}
// Tips are handled between turns, so a check never lands in the middle of somebody's move.
async function runTips() {
  const D = G.b.deals;
  while (D.tips.length) {
    const tip = D.tips.shift(), by = byId(tip.by), t = byId(tip.on); if (!by || !t) continue;
    G.cur = G.players.indexOf(t); touch();
    if (tip.badge) { // the badge, out loud
      const dirty = Math.min(t.dirty || 0, t.coins) > 0; sfx('event'); say(`${by.name} points the badge at ${t.name}.`, 'sec'); await sleep(1800);
      if (!dirty) { sfx('sad'); giveBadge(t, true); say(`${t.name} is clean. The badge is ${t.name}'s now.`, 'sec'); await sleep(2600); continue; }
    }
    if (Math.min(t.dirty || 0, t.coins) > 0) await security(t, { tip: by });
    else { sfx('bad'); const d = pay(by, t, TIP_FINE); say(`A tip about ${t.name}. Nothing on them.${d ? ` ${by.name} pays ${t.name} ${d} for the trouble.` : ''}`); toast(by, `Wrong tip. ${t.name} was clean.${d ? ` You paid ${d}.` : ''}`, false); await sleep(2800); }
  }
}
// Bots dabble, so a game with bots still has back-room traffic (and so the tests cover it).
function botDeal(p) {
  if (!dealsOpen() || p.coins < 8) return;
  const D = G.b.deals, others = foes(p), r = Math.random();
  { const g = G.b.badge; if (g && g.pid === p.id && g.on && !g.used && Math.random() < 0.4) return handleDealAs(p, { kind: 'accuse', to: g.on }); }
  const dirty = others.filter((q) => (q.dirty || 0) >= 5).sort((a, b) => b.dirty - a.dirty)[0];
  if (dirty && dirty.dirty >= 8 && r < 0.12 && D.snitched[p.id] !== G.turn) return handleDealAs(p, { kind: 'snitch', to: dirty.id });
  if (r < 0.04 && others.length > 1) { const [h, t] = shuffle(others); return handleDealAs(p, { kind: 'hit', to: h.id, target: t.id, amount: 5 }); }
  if (r < 0.12) return handleDealAs(p, { kind: 'side', to: pick(others).id, amount: 5 });
  if (r < 0.15) return handleDealAs(p, { kind: 'bribe', to: others.slice().sort((a, b) => placeOf(a) - placeOf(b))[0].id, amount: 2, note: 1 });
}
function handleDealAs(p, m) { p.lastDeal = 0; handleDeal(p, { type: 'deal', ...m }); }

// Zimblort will take a Golden Soup off anybody, for 25 coins. He leans over when you walk past his table with the money and
// there is a can to take. Nobody can lose more than one can a round, and a Shield stops him (he keeps the coins).
const STEAL_PRICE = 25;
const stealable = (p) => oneEach(foes(p).filter((q) => q.soups > 0 && G.b.robbed[q.id] !== G.turn));
async function zimPass(p) {
  if (p.coins < STEAL_PRICE || !stealable(p).length) return;
  if (p.bot && Math.random() > 0.45) return;
  await meet('zim');
  const c = G.scene = { kind: 'offer', who: 'zim', pid: p.id, t0: gnow(), title: 'SOMEBODY ELSE HAS SOUP', cards: [{ pic: 'steal', label: 'STEAL A SOUP', sub: '', price: STEAL_PRICE }], pick: null }; sfx('event');
  say(fmt(vary(C.STEAL.open), { name: p.name, n: STEAL_PRICE }), 'zim');
  const v = await ask(p, { screen: 'choice', prompt: `${C.ZIM_NAME} leans over:`, options: [{ id: 'yes', label: `STEAL A SOUP (${STEAL_PRICE})`, sub: '' }, { id: 'no', label: 'Keep walking', sub: `You have ${coins(p.coins)}` }], vibrate: true }, 16000, 'no', () => ({ delay: 900, value: 'yes' }));
  if (v !== 'yes') { G.scene = null; say(vary(C.STEAL.no), 'zim'); await sleep(1300); return; }
  c.pick = 0; touch(); await sleep(500, true);
  await stealSoup(p);
}
async function stealSoup(p) {
  const list = stealable(p).sort((a, b) => b.soups - a.soups); if (!list.length || p.coins < STEAL_PRICE) { G.scene = null; return; }
  const c = G.scene = { kind: 'steal', pid: p.id, t0: gnow(), list: list.map((q) => q.id), aim: list[0].id, stage: 'pick', at: 0 };
  say(fmt(vary(C.STEAL.pick), { name: p.name }), 'zim'); sfx('drum');
  if (p.bot) sleep(700, true).then(() => { if (G.scene === c) { c.aim = pick(list).id; touch(); } }).catch(() => {});
  const v = await ask(p, { screen: 'victim', prompt: 'WHOSE SOUP?', options: list.map((q) => ({ id: q.id, label: q.name, char: q.char, hat: q.hat, sub: `${q.soups} soup${q.soups === 1 ? '' : 's'}` })), vibrate: true }, 20000, () => c.aim, () => ({ delay: 1700, value: (placeOf(p) === 1 ? pick(list) : list[0]).id }));
  const t = list.find((q) => q.id === v) || list[0]; c.aim = t.id; addCoins(p, -STEAL_PRICE);
  if (shielded(t, C.ZIM_NAME)) { c.stage = 'block'; c.at = gnow(); touch(); await sleep(2600); G.scene = null; return; }
  c.stage = 'take'; c.at = gnow(); say(''); sfx('whoosh'); touch(); await sleep(700, true);
  t.soups--; p.soups++; G.b.robbed[t.id] = G.turn; if (mateOf(t)) G.b.robbed[mateOf(t).id] = G.turn; t.stats.robbed = (t.stats.robbed || 0) + 1; p.stats.stole = (p.stats.stole || 0) + 1; sendView(p); sendView(t);
  G.b.deals.log.push({ k: 'steal', a: p.id, b: t.id }); sfx('scream'); fx('soup', { x: 190, y: 250 });
  toast(t, `${p.name} just stole your Golden Soup.`); toast(p, `${t.name}'s soup is yours.`, true);
  say(fmt(vary(C.STEAL.done), { name: p.name, who: t.name, n: t.soups })); await sleep(p.bot && t.bot ? 1900 : 3200);
  G.scene = null;
}
// The Big Swap (the wheel, or a ? space). Three reels: who loses, what they lose, who gets it. Everybody is on them.
async function bigSwap(p) {
  if (G.players.length < 2) { addCoins(p, 5); say('You\'re all alone here. Have 5 coins.'); await sleep(1500); return; }
  const from = pick(G.players), what = pick([{ id: 'c5', label: '5 COINS', ok: from.coins > 0 }, { id: 'c15', label: '15 COINS', ok: from.coins >= 10 }, { id: 'half', label: 'HALF THE COINS', ok: from.coins >= 4 }, { id: 'soup', label: 'A GOLDEN SOUP', ok: from.soups > 0 }, { id: 'slot', label: 'A SLOT MACHINE', ok: B.MACHINES.some((id) => slotAt(id).owner === from.id) }, { id: 'all', label: 'ALL THE COINS', ok: true }].filter((x) => x.ok)), to = pick(foes(from));
  const c = G.scene = { kind: 'swap', pid: p.id, t0: gnow(), stop: 0, at: gnow(), from: from.id, what: what.label, to: to.id, done: false };
  sfx('drum'); say(fmt(vary(C.BIG_SWAP.open), { name: p.name })); await sleep(p.bot ? 700 : 1500);
  for (let i = 0; i < 3; i++) {
    await ask(p, { screen: 'button', label: 'STOP', sub: ['Reel one: who loses', 'Reel two: what', 'Reel three: who gets it'][i], big: true, vibrate: !i }, 6000, true, () => ({ delay: 500, value: true }));
    c.stop = i + 1; c.at = gnow(); fx('reveal'); touch(); await sleep(i === 2 ? 1000 : p.bot ? 700 : 1100, true);
  }
  let none = false; const n = what.id === 'c5' ? 5 : what.id === 'c15' ? 15 : what.id === 'half' ? Math.floor(from.coins / 2) : from.coins;
  if (what.id === 'soup') { from.soups--; to.soups++; sendView(from); sendView(to); pop(to, '+1 SOUP', '#ffe08a'); sfx('scream'); G.b.deals.log.push({ k: 'swap', a: from.id, b: to.id }); }
  else if (what.id === 'slot') { slotAt(pick(B.MACHINES.filter((id) => slotAt(id).owner === from.id))).owner = to.id; sfx('whoosh'); }
  else { const d = pay(from, to, n); none = !d; sfx(d >= 10 ? 'scream' : 'whoosh'); }
  c.done = true; c.at = gnow(); touch();
  say(none ? fmt(vary(C.BIG_SWAP.same), { a: from.name }) : fmt(vary(C.BIG_SWAP.done), { a: from.name, b: to.name, what: what.label.toLowerCase(), What: what.label[0] + what.label.slice(1).toLowerCase() }));
  await sleep(p.bot ? 2000 : 2900); G.scene = null;
}
async function zimblortDeal(p) {
  sfx('event');
  const rich = foes(p).filter((q) => q.coins > 0).sort((a, b) => b.coins - a.coins)[0];
  const deals = [{ id: 'safe', label: 'SAFE', sub: '+4 coins', price: 0, pic: 'coins' }, { id: 'risky', label: 'COIN FLIP', sub: '+15 or -10', price: 0, pic: 'flip' }];
  if (rich && p.coins >= 5) deals.push({ id: 'rob', label: 'A ROBBERY', sub: `${rich.name} pays for it`, price: 5, pic: 'rob' });
  if (p.coins >= STEAL_PRICE && stealable(p).length) deals.push({ id: 'steal', label: 'STEAL A SOUP', sub: '', price: STEAL_PRICE, pic: 'steal' });
  const c = G.scene = { kind: 'offer', who: 'zim', pid: p.id, t0: gnow(), title: 'A SHADY DEAL', cards: deals.map((d) => ({ pic: d.pic, label: d.label, sub: d.sub, price: d.price || 'free' })), pick: null };
  say(vary(C.ZIM.open), 'zim');
  await sleep(p.bot ? 500 : 900);
  const v = await ask(p, { screen: 'choice', prompt: `${C.ZIM_NAME} whispers a deal:`, options: deals.map((d) => ({ id: d.id, label: d.price ? `${d.label} (${d.price})` : d.label, sub: d.id === 'rob' ? `Zimblort takes 8 to 15 off ${rich.name} for you` : d.sub })), vibrate: true }, 18000, 'safe');
  c.pick = Math.max(0, deals.findIndex((d) => d.id === v)); touch(); await sleep(p.bot ? 500 : 900, true); G.scene = null;
  if (v === 'steal') return stealSoup(p);
  if (v === 'risky') {
    say(vary(C.ZIM.flip), 'zim'); sfx('drum'); await sleep(2000);
    if (Math.random() < 0.5) { addCoins(p, 15); sfx('coin'); say(vary(C.ZIM.heads), 'zim'); }
    else { addCoins(p, -10); sfx('bad'); say(vary(C.ZIM.tails), 'zim'); }
  } else if (v === 'rob' && rich && p.coins >= 5) {
    addCoins(p, -5);
    if (shielded(rich, 'Zimblort')) { await sleep(1800); return; }
    const take = Math.min(rich.coins, 8 + rand(8)); pay(rich, p, take); sfx('bad');
    say(fmt(vary(C.ZIM.rob), { take, rich: rich.name }), 'zim');
  } else { addCoins(p, 4); sfx('coin'); say(vary(C.ZIM.safe), 'zim'); }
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
const FAMILY = { sets: 'course', chairs: 'race', getaway: 'race', rat: 'bluff', dolly: 'shoot', monster: 'boss', fingers: 'sneak', quiet: 'sneak', shop: 'fetch', room: 'carry', crew: 'carry', hit: 'hide', tour: 'gallery', crash: 'launch', fish: 'fish', air: 'talk', safe: 'dial', makeup: 'memory', climb: 'climb', cater: 'cook', dogs: 'shoot', band: 'rhythm', quiz: 'brains', mecha: 'boss', moon: 'land', pies: 'brawl', storm: 'brawl', demo: 'crash', papz: 'photo', tram: 'hurdle', turn: 'hurdle', alley: 'bowl', market: 'trade', fix: 'race', swords: 'fence', rally: 'racket', ghost: 'seek', charts: 'brawl', cops: 'chase', extras: 'horde', mash: 'mash', tug: 'mash', waiting: 'tap', quickdraw: 'tap', landing: 'tap', stack: 'tap', stools: 'tap', boxes: 'pick', greed: 'pick', janken: 'pick', trapdoor: 'pick', rigged: 'pick', copy: 'memory', orderup: 'memory', math: 'brains', colors: 'brains', favorite: 'pick', hotsoup: 'pick', bumper: 'brawl', ball: 'brawl', derby: 'race', steer: 'race', ops: 'fps', ctf: 'fps', props: 'seek', intern: 'seek' };
let lastFam = null;
// How big a game is. Big ones last about a minute and need real play. Small ones are one or two taps.
const SMALL_TAGS = ['SIMPLE', 'LUCK', 'PURE NONSENSE', 'FUNNY'];
export const sizeOf = (m) => (m.big || m.id === 'steer' ? 'big' : SMALL_TAGS.includes(m.tag) ? 'small' : 'mid');
const SIZE_W = { big: 5, mid: 1, small: 0.4 };
let bigRun = 0; // big games played since the last one that was not big
let duelBag = []; // the last few duel games
// Doubles leaves out one against everyone (a partner would throw it), and team games when the pairs cannot be split evenly.
const fitsPairs = (m, n) => { if (!G.b.pairs) return true; const f = typeof m.format === 'function' ? m.format(n) : m.format; return f !== 'solo' && (f !== 'teams' || G.b.pairs.length % 2 === 0); };
function nextMinigame(n) {
  const fits = (m) => n >= (m.min || 1) && n <= (m.max || 8) && (!m.sizes || m.sizes.includes(n)) && !opts.off.includes(m.id) && fitsPairs(m, n); // sizes: only these headcounts (Rally: 2 or 4)
  const took = (m) => { lastFam = FAMILY[m.id] || m.id; bigRun = sizeOf(m) === 'big' ? bigRun + 1 : 0; G.bag = [...G.bag.filter((id) => id !== m.id), m.id].slice(-7); return m; };
  const forced = G.forcedMg || ONLY; G.forcedMg = null;
  if (forced) { const m = MINIGAMES.find((x) => x.id === forced); if (m) return took(m); }
  const all = MINIGAMES.filter(fits);
  if (!all.length) return MINIGAMES[0];
  // Nothing comes back, tonight or next week, until every game that fits this many players has been on (memory.js).
  const left = MEM.unplayed(all.map((m) => m.id)); let ok = all.filter((m) => left.includes(m.id));
  // A game with a trick to it waits until everybody in the room has a few minigames behind them (fourth playtest: the newest
  // games confused people who had only just picked up a phone). If that would leave nothing, it does not wait.
  if (MEM.leastPlayed(G.players) < TRICKY_AFTER) { const plain = ok.filter((m) => !TRICKY.includes(m.id)); if (plain.length > 3) ok = plain; }
  // The first minigame of a show is always a big one.
  const bigs = ok.filter((m) => sizeOf(m) === 'big');
  if (bigs.length && !G.b.seen.some((id) => all.some((m) => m.id === id && sizeOf(m) === 'big')) && (G.turn <= 1 || G.turn >= Math.ceil(G.maxTurns / 2))) return took(pick(bigs));
  // Otherwise a weighted draw: big games most often, nothing that was on in the last few rounds,
  // never the same kind of game twice running, and a game that is not big only after two big ones in a row.
  const recent = G.bag.slice(-Math.min(7, Math.max(0, ok.length - 3)));
  let pool = ok.filter((m) => !recent.includes(m.id) && (FAMILY[m.id] || m.id) !== lastFam && (bigRun >= 2 || sizeOf(m) === 'big'));
  if (!pool.length) pool = ok.filter((m) => !recent.includes(m.id) && (bigRun >= 2 || sizeOf(m) === 'big'));
  if (!pool.length) pool = ok.filter((m) => !recent.includes(m.id));
  if (!pool.length) pool = ok;
  // Every third game or so is a small one, at the rate they are left in the cycle, so the last shows of it are not all small.
  const little = pool.filter((m) => sizeOf(m) !== 'big'); if (little.length && Math.random() < 3 * ok.filter((m) => sizeOf(m) !== 'big').length / ok.length) pool = little;
  let r = Math.random() * pool.reduce((s, m) => s + SIZE_W[sizeOf(m)], 0);
  for (const m of pool) { r -= SIZE_W[sizeOf(m)]; if (r <= 0) return took(m); }
  return took(pool[pool.length - 1]);
}
// One against everyone: whoever has had the job least often gets it, people before bots.
const soloSeen = {};
function pickSolo(ps, want) {
  const asked = want && ps.find((p) => p.id === want);
  const least = Math.min(...ps.map((p) => soloSeen[p.id] || 0)), pool = ps.filter((p) => (soloSeen[p.id] || 0) === least), people = pool.filter((p) => !p.bot);
  const p = asked || pick(people.length ? people : pool);
  soloSeen[p.id] = (soloSeen[p.id] || 0) + 1;
  return p.id;
}
// Two teams, as even as possible. Used by team minigames.
function makeTeams(ps) { if (G.b.pairs && ps.length === G.players.length && G.b.pairs.length % 2 === 0) { const two = shuffle(G.b.pairs), h = two.length / 2; return [two.slice(0, h).flatMap((x) => x.ids), two.slice(h).flatMap((x) => x.ids)]; } const s = shuffle(ps), half = Math.ceil(s.length / 2); return [s.slice(0, half).map((p) => p.id), s.slice(half).map((p) => p.id)]; }

// A wait the VIP can cut short from their phone (the title of a minigame, a card everybody has read).
async function skippable(ms) { const m = G.mg, end = gnow() + ms * SPEED; while (gnow() < end && !(m && m.skip)) await sleep(60, true); if (m) m.skip = false; }
// ---------------------------------------------------------------- how to play
// The lesson, the first time a game comes up for somebody in the room. The goal first, alone and big. Then the show's crew
// plays the game on the TV while the steps come up beside it, one at a time. Every phone has its own player's card the
// whole time, with GOT IT under it. It ends when every person has tapped that, or a few seconds after the last step.
const readMs = (s) => 1700 + s.length * 55;
async function teach(mg, ps) {
  const m = G.mg, people = ps.filter((p) => !p.bot); if (!people.length) return;
  const c = TEACH[mg.id], cards = c && c.roles ? [c.roles.solo, c.roles.all] : [cardFor(mg)], list = cards.flatMap((x, k) => x.steps.map((st) => [k, st]));
  const T = m.teach = { at: gnow(), cards, shown: 0, step: -1, stepAt: 0, got: [] }, all = () => m.skip || people.every((p) => T.got.includes(p.id) || !p.connected);
  G.phase = 'mg_intro'; m.practice = true; m.skip = false; say('');
  warmReady = (p) => { if (!T.got.includes(p.id) && ps.includes(p)) { T.got.push(p.id); sfx('pick'); touch(); } };
  for (const p of ps) { const q = m.cards[p.id]; setView(p, { screen: 'teach', name: mg.name, who: q.who, goal: q.goal, steps: q.steps, id: mg.id, team: m.teams ? (m.teams[0].includes(p.id) ? 'RED TEAM' : 'BLUE TEAM') : '', skip: isVip(p) ? 'SKIP THIS' : '' }); }
  const wait = async (ms) => { const end = gnow() + ms * SPEED; while (gnow() < end && !all()) await sleep(60, true, true); return all(); };
  sfx('event'); let demo = null;
  try {
    if (!await wait(cards.length > 1 ? 4600 : 3200)) {
      T.shown = 1; demo = crewDemo(mg);
      for (let i = 0; i < list.length; i++) { T.step = i; T.stepAt = gnow(); sfx('pick'); touch(); if (await wait(readMs(list[i][1][1]))) break; }
      await wait(6000);
    }
  } finally { warmReady = null; if (demo) await demo.stop(); }
  if (G.mg !== m) return;
  m.teach = null; m.demo = null; m.data = {}; m.skip = false; G.mgInput = null; for (const p of ps) p.ready = false; touch();
}
// Four of the show's crew play the game's own warm-up on the TV. If a game cannot be shown (nothing to practice, or it
// breaks), the cast waits on the set and the steps still come up.
function crewDemo(mg) {
  const m = G.mg, n = mg.sizes ? mg.sizes.find((k) => k >= 4) || mg.sizes[0] : Math.max(mg.min || 1, Math.min(4, mg.max || MAX_PLAYERS)), off = { stop: async () => {} };
  if (!mg.big && mg.practice === false) return off;
  const chars = shuffle(C.CHARACTERS).filter((c) => !G.players.some((q) => q.char === c.id)).slice(0, n); if (chars.length < n) return off;
  const names = C.BOT_NAMES.filter((x) => !G.players.some((q) => q.name === x));
  const crew = chars.map((c, i) => ({ ...makePlayer(names[i] || 'CREW ' + (i + 1), { bot: true, char: c.id, hat: c.hat || 'none' }), id: 'crew' + i })), ids = crew.map((p) => p.id);
  const shape = typeof mg.format === 'function' ? mg.format(n) : mg.format, teams = shape === 'teams' ? [ids.filter((_, i) => i % 2 === 0), ids.filter((_, i) => i % 2)] : null, solo = shape === 'solo' ? ids[0] : null;
  const crews = mg.id === 'getaway' ? [ids.slice(0, 2), ids.slice(2, 4)] : null; let over = false, my = 0;
  m.data = {}; m.demo = { crew, pids: ids, teams, solo };
  const run = (async () => {
    if (mg.big) return mg.run(m.data, crew, { practice: true, lobby: true, teams: teams || crews, solo, ready() {}, done: () => over || G.mg !== m, dur: 60000 });
    my = scope = ++scopeSeq; // a small game's practice round, again and again. stop() cuts it off wherever it is
    while (!over) { m.data = {}; G.mgInput = null; await mg.run(m.data, crew, { practice: true, warm: true, teams, solo }); if (!over) await sleep(700, true); }
  })().catch((e) => { if (e !== WARM && e !== ABORT) { console.error('the crew could not show ' + mg.id, e); m.demo = null; m.data = {}; } });
  return { stop: async () => { over = true; if (my) { cutScope = my; } await run; if (my) scope = 0; } };
}
// Runs one minigame: curtain, cutscene, warm-up, countdown, the game, FINISH, winners, payout.
// o.ps limits who plays (duels), o.duel = { pot }.
async function runMinigame(o = {}) {
  let ps = o.ps || G.players.slice();
  const mg = o.mg || nextMinigame(ps.length);
  // A game queued by hand can seat fewer than the room (Standoff seats two). Draw who plays; the rest watch.
  // seats(n): how many of n play (Rally seats 2, or 4 when there are 4 or more).
  const cap = mg.seats ? mg.seats(ps.length) : mg.max || MAX_PLAYERS;
  if (ps.length > cap) { const drawn = shuffle(ps).slice(0, cap); ps = ps.filter((p) => drawn.includes(p)); }
  // Everybody here has played this one before, on this TV: a short card in place of the warm-up, and the short title.
  // Not for duels, and not in free play, which is where people go to practice.
  const known = !o.duel && !o.arcade && opts.warm !== 'all' && MEM.allKnow(ps, mg.id);
  const firstTime = !known && !G.b.seen.includes(mg.id);
  if (!o.arcade) MEM.played(mg.id);
  const shape = typeof mg.format === 'function' ? mg.format(ps.length) : mg.format; // a game can be teams at one size and not at another
  const teams = shape === 'teams' ? makeTeams(ps) : null;
  const solo = shape === 'solo' ? pickSolo(ps, o.solo) : null; // one against everyone: this is the one
  // Getaway's crews of two are picked here, so whoever practices driving is the one who drives.
  const crews = mg.id === 'getaway' ? (G.b.pairs && ps.length === G.players.length ? G.b.pairs.map((x) => x.ids.slice()) : (() => { const q = shuffle(ps).map((p) => p.id); return Array.from({ length: q.length / 2 }, (_, i) => q.slice(i * 2, i * 2 + 2)); })()) : null;
  const lead = solo ? [solo] : crews ? crews.map((t) => t[0]) : null, sides2 = teams || crews;
  // A duel cuts into somebody's turn. Anyone in the middle of the round's bet question gets it back afterwards.
  const stash = o.duel ? G.players.filter((p) => p.pending && p.pending.soft).map((p) => [p, p.pending, p.view]) : [];
  if (!o.duel && !o.arcade) { closeBets(); for (const of of G.b.deals.offers.slice()) endOffer(of, false); }
  for (const p of G.players) p.ready = false;
  say('');
  fx('banner', { text: o.duel ? 'DUEL!' : 'MINIGAME!', full: true, bg: o.duel ? '#d9463b' : '#8a5bd1', sfx: 'mgstart', hold: 1.0 }); // whole screen, like FINISH!: the game is about to take it over
  await sleep(1500, true);
  fx('curtain', { close: true }); await sleep(800, true);
  G.mg = { id: mg.id, name: mg.name, tag: mg.tag, color: mg.color, desc: mg.desc, pids: ps.map((p) => p.id), teams, solo, free: !!o.arcade && !o.pay, data: {}, results: null, countdown: null, practice: false, known, skip: false, house: o.duel ? null : MEM.record(mg.id), duel: o.duel || null, bets: {}, betWinners: null, betLosers: null, betBack: null, cutAt: gnow(), resultsAt: null, finished: false, fun: mgFun(mg, o), firstOut: null, replay: null, lead, cards: Object.fromEntries(ps.map((p) => [p.id, cardFor(mg, p.id, lead)])), active: {}, did: {}, teach: null, demo: null };
  G.phase = 'mg_cut';
  for (const p of G.players) setView(p, { ...(ps.includes(p) ? bigView(mg.tag || mg.name, 'Watch the TV') : waitView(o.duel ? 'Bet on it while they warm up.' : 'You are in the audience.')), skip: isVip(p) && !o.duel ? 'SKIP THE INTRO' : '' });
  fx('curtain', { close: false });
  await skippable(o.duel ? 1500 : firstTime ? CUT_MS : 2300); // the full cutscene plays once a game. After that, just the title and the cast
  const countdown = async () => {
    G.phase = 'mg'; say('');
    for (let c = 3; c >= 1; c--) { G.mg.countdown = c; sfx('n' + c); fx('count'); for (const p of ps) holdUp(p, String(c), 2500, false, G.mg.cards[p.id].goal); await sleep(800, true); }
    G.mg.countdown = 0; sfx('go'); fx('go'); for (const p of ps) holdUp(p, 'GO!', 500); await sleep(600, true);
    G.mg.countdown = null;
  };
  const finish = async (text) => {
    G.mgInput = null; G.mg.finished = true;
    fx('banner', { text, full: true, sfx: 'whistle', bg: '#2a1b52', hold: 0.45 }); // the ribbon clears in about a second, and the blobs take their bow behind it
    for (const p of ps) setView(p, bigView(text));
    await sleep(2200, true);
  };
  if (known) {
    G.phase = 'mg_intro';
    for (const p of ps) { p.ready = true; setView(p, { ...bigView(mg.name, G.mg.cards[p.id].goal), skip: isVip(p) ? 'GO NOW' : '' }); }
    await skippable(3200);
  } else
  // Every game starts with a warm-up: everyone plays it with nothing at stake, the TV lists the controls,
  // and each player taps READY when they have the hang of it. It ends when everyone is ready.
  // One slow player cannot hold the room: once three in four of the people are ready (one of two in a duel) the clock drops to
  // 15 seconds, and a game seen before gets a shorter warm-up. During a duel the audience bets on it.
  {
    if (firstTime && !MEM.allKnow(ps, mg.id)) await teach(mg, ps);
    const lobbyMs = firstTime ? LOBBY_MS : 20000, lob = G.mg.lobby = { t0: gnow(), dur: lobbyMs, skip: false }, gen = G.gen;
    G.phase = 'mg_intro'; G.mg.practice = true;
    if (G.mg.fun.practice) hostoPractices(G.mg);
    const rdy = new Set(), people = ps.filter((p) => !p.bot); let stop = false, rushed = false;
    const ready = (p) => {
      if (stop || rdy.has(p.id) || !G.mg || !G.mg.lobby || !ps.includes(p)) return;
      rdy.add(p.id); p.ready = true; sfx('pick'); touch();
      if (p.conn) p.conn.send({ type: 'warm', warm: 2 });
      if (ps.every((q) => rdy.has(q.id))) stop = true;
      else if (!rushed && people.length > 1 && people.filter((q) => rdy.has(q.id)).length >= Math.max(1, Math.floor(people.length * 0.75)) && lob.dur - (gnow() - lob.t0) / SPEED > RUSH_MS) { rushed = true; lob.t0 = gnow(); lob.dur = RUSH_MS; }
    };
    const done = () => stop || lob.skip || G.mg.skip || (gnow() - lob.t0) / SPEED >= lob.dur;
    warmReady = ready;
    for (const p of ps) if (p.bot) sleep(1100 + rand(1500), true).then(() => ready(p)).catch(() => {}); // bots never keep the room waiting
    if (o.duel) for (const p of G.players) if (!ps.includes(p)) offerBet(p, ps);
    if (mg.big) await mg.run(G.mg.data, ps, { practice: true, lobby: true, teams: sides2, solo, ready, done, dur: lobbyMs });
    else if (mg.practice === false) {
      // nothing to practice in a pure luck or writing game: the phone shows the one-line rule and a READY button
      for (const p of ps) setView(p, { screen: 'ready', name: mg.name, how: G.mg.cards[p.id].goal, team: teams ? (teams[0].includes(p.id) ? 'RED TEAM' : 'BLUE TEAM') : solo ? (solo === p.id ? 'YOU vs EVERYONE' : 'EVERYONE vs ' + byId(solo).name) : '' });
      while (!done()) await sleep(80, true);
    } else {
      // the practice round repeats until everyone is ready, and is cut off the moment they are
      const my = scope = ++scopeSeq, watch = setInterval(() => { if (G.gen !== gen || done()) { cutScope = my; clearInterval(watch); } }, 60);
      try {
        while (!done()) {
          G.mg.data = {}; G.mgInput = null;
          await mg.run(G.mg.data, ps, { practice: true, warm: true, teams: sides2, solo });
          if (!done()) { for (const p of ps) setView(p, bigView('AGAIN', 'Still practice')); await sleep(1300, true); }
        }
      } catch (e) { if (e !== WARM) throw e; } finally { clearInterval(watch); scope = 0; }
    }
    stop = true; warmReady = null; G.mgInput = null;
    for (const p of ps) p.pending = null;
    G.mg.lobby = null; G.mg.data = {}; G.mg.practice = false;
    if (o.duel) closeBets();
    if (G.mg.fun.practice) { say("I came last in practice, which doesn't count."); }
    for (const p of ps) { p.ready = true; holdUp(p, 'NOW IT COUNTS', 0, true); } // the controls stay under the thumbs, greyed (AI playtest 1)
    fx('banner', { text: 'NOW IT COUNTS', full: true, sfx: 'whistle', bg: '#2a1b52', hold: 0.8 });
    if (!G.mg.skip) await sleep(1700, true);
  }
  if (!G.b.seen.includes(mg.id)) G.b.seen.push(mg.id);
  await countdown();
  const watchOut = setInterval(() => { const m = G.mg; if (!m || m.firstOut || m.finished || m.practice) return; const id = outOf(m.data, m.pids); if (id) { m.firstOut = { pid: id, at: gnow() }; touch(); } }, 120);
  let res;
  try { res = await mg.run(G.mg.data, ps, { practice: false, teams: sides2, solo }); } finally { clearInterval(watchOut); }
  // Work out the payout. Games return either coin deltas directly, or scores to rank.
  let deltas = res.deltas || payByRank(res.scores, res.higher !== false);
  if (o.duel) {
    const [a, b] = ps, sa = deltas[a.id] || 0, sb = deltas[b.id] || 0;
    deltas = { [a.id]: sa > sb ? o.duel.pot : sa === sb ? o.duel.pot / 2 : 0, [b.id]: sb > sa ? o.duel.pot : sa === sb ? o.duel.pot / 2 : 0 };
  }
  // While FINISH! is up the blobs take their bow where they stand: the top earners cheer, everyone else droops (see POSE in draw.js).
  { const top = Math.max(0, ...ps.map((p) => deltas[p.id] || 0)); G.mg.poses = Object.fromEntries(ps.map((p) => [p.id, top > 0 && (deltas[p.id] || 0) === top ? 'win' : 'lose'])); }
  MEM.learn(ps, mg.id);
  await finish('FINISH!');
  // listed best first. Players on the same payout stay in the order they finished.
  const rankOf = (pid) => (res.scores ? (res.scores[pid] || 0) * (res.higher !== false ? 1 : -1) : 0);
  G.mg.results = ps.map((p) => ({ pid: p.id, delta: deltas[p.id] || 0, label: (res.labels && res.labels[p.id]) || '' })).sort((a, b) => b.delta - a.delta || rankOf(b.pid) - rankOf(a.pid));
  G.mg.record = o.duel ? null : MEM.tryRecord(mg.id, G.mg.results.map((r) => { const q = byId(r.pid) || ps.find((x) => x.id === r.pid) || {}; return { name: q.name, bot: q.bot, label: r.label }; }));
  const best = Math.max(...G.mg.results.map((r) => r.delta));
  const tops = G.mg.results.filter((r) => r.delta === best && best > 0).map((r) => r.pid);
  G.mg.tops = tops;
  if (G.mg.fun.replay && !o.arcade) await instantReplay(ps, tops);
  G.phase = 'mg_results'; G.mg.resultsAt = gnow(); G.mg.paid = false;
  // The winners get their moment first. The coins come after.
  fx('win', { none: !tops.length }); sfx(tops.length ? 'sting' : 'sad');
  // The host talks about the people in the room, by name: the winner, or whoever came last.
  if (G.mg.firstOut && !G.mg.free) { const fo = byId(G.mg.firstOut.pid); if (fo) bloop(fo, `${fo.name} went out first in ${mg.name}.`, { clip: 'roast' }); }
  const winner = tops.length === 1 ? byId(tops[0]) : null, lastR = G.mg.results[G.mg.results.length - 1], loser = lastR && !tops.includes(lastR.pid) && ps.length > 2 ? byId(lastR.pid) : null;
  const teamTie = !!teams && tops.length > 1 && teams.every((t) => t.some((id) => tops.includes(id))); // AI playtest 1: a 1 to 1 Meatbrawl said BLUE TEAM WINS
  G.mg.tie = teamTie;
  say(o.duel || G.mg.free ? '' : teamTie ? `A tie. Both teams get ${coins(best)} each.` : resultLine(ps, tops, winner, loser));
  if (G.mg.record && !G.mg.free) say(fmt(vary(C.RECORD_LINES), { name: G.mg.record.who, label: G.mg.record.label, old: G.mg.record.old.who }));
  G.mg.rated = {};
  const duelTie = !!o.duel && tops.length === 2; // a split pot is a tie too, not two winners
  for (const p of ps) setView(p, teamTie ? bigView('A TIE!', `Everybody gets ${coins(best)}.`) : duelTie ? bigView('A TIE!', `You split the pot: ${coins(best)} each.`) : { ...bigView(tops.includes(p.id) ? 'YOU WIN!' : tops.length ? 'Not this time.' : 'Oof.'), rate: true });
  await sleep(o.duel ? 1900 : 2900, true); // the table has to be all the way in before the coins drop on it (drawResults)
  G.mg.paid = true;
  if (!G.mg.free) { for (const r of G.mg.results) { const p = byId(r.pid); if (p) addCoins(p, r.delta, 'mg'); } sfx('coin'); }
  if (!o.arcade) {
    // Bets pay out to anyone who picked a top earner. Everyone else's stake goes to the Bank.
    const store = o.duel ? G.mg.bets : G.b.bets;
    if (Object.values(store).some((b) => b.stake)) {
      await sleep(1300, true);
      const tie = teamTie || (tops.length > 1 && tops.length === ps.length); // a split duel pot is everyone level too
      const { won, lost, back } = settleBets(store, tops, tie);
      G.mg.betWinners = won.length ? won : null; G.mg.betLosers = lost.length ? lost : null; G.mg.betBack = back.length ? back : null; sfx(won.length || back.length ? 'coin' : 'bad');
    }
    if (!o.duel) { G.b.bets = {}; settleSide(G.mg.results); }
  }
  await sleep(o.duel ? 2700 : 3500, true);
  fx('curtain', { close: true }); await sleep(800, true);
  if (o.arcade === 'lobby') return; // the arcade puts the lobby back itself
  G.mg = null; G.phase = 'board'; say('');
  for (const [p, entry, view] of stash) if (pendings.has(entry) && !p.pending) { p.pending = entry; p.view = view; } // the round's bet question comes back
  for (const p of G.players) if (!p.pending) setView(p, waitView('Back to the board.')); else sendView(p);
  fx('curtain', { close: false }); await sleep(600, true);
}

// What the host says after a minigame. He goes for the most specific true thing first: a winning streak,
// a first win, a last-place player winning, somebody coming last again, then the top two scores read out.
function resultLine(ps, tops, winner, loser) {
  const F = C.MG_FACTS, R = G.mg.results;
  for (const p of ps) { // keep the runs up to date first
    const won = tops.includes(p.id), last = loser && loser.id === p.id;
    p.stats.winRun = won ? (p.stats.winRun || 0) + 1 : 0; if (won) p.stats.mgWins = (p.stats.mgWins || 0) + 1;
    p.stats.loseRun = last ? (p.stats.loseRun || 0) + 1 : 0; if (last) p.stats.mgLast = (p.stats.mgLast || 0) + 1;
  }
  if (!tops.length) return vary(F.none);
  if (tops.length > 1) return tops.length <= 3 ? fmt(vary(F.tie), { names: tops.map((id) => byId(id).name).join(', ').replace(/, ([^,]*)$/, ' and $1') }) : vary(F.plain);
  const w = winner, o = { win: w.name, lose: loser ? loser.name : '' };
  if (w.stats.winRun >= 2) return fmt(vary(F.streak), { ...o, n: w.stats.winRun });
  if (loser && loser.stats.loseRun >= 2 && Math.random() < 0.7) return fmt(vary(F.loseRun), { ...o, n: loser.stats.loseRun });
  if (G.players.length > 2 && placeOf(w) === Math.max(...G.players.map(placeOf)) && placeOf(w) > 1) return fmt(vary(F.fromLast), o);
  if (w.stats.mgWins === 1 && G.turn > 2) return fmt(vary(F.first), o);
  const mine = own(HOSTO.winner, null); if (mine && loser) return fmt(mine, o);
  const second = R[1] && byId(R[1].pid);
  if (second && R[0].label && R[1].label && R[0].label.length < 16 && R[1].label.length < 16 && Math.random() < 0.6) return fmt(vary(F.scores), { ...o, second: second.name, wl: R[0].label, sl: R[1].label });
  return loser && Math.random() < 0.7 ? fmt(vary(F.named), o) : vary(F.plain);
}

// How many bonus soups the end of the game hands out: 1 in a quick game, 2 in a normal one, 3 in a long one.
// In a short game the board should decide the winner, not the end screen.
const bonusCount = () => (G.maxTurns <= 5 ? 1 : G.maxTurns <= 10 ? 2 : 3);
// The ending keeps the winner back. The scoreboard comes down, the soup is drawn round by round as it stood after the last
// minigame, and then everything that can still change it: the machines, the bonus soups, and the reveal, last place first.
async function runAwards() {
  G.phase = 'board'; G.cur = -1; G.mg = null; G.b.hide = true; touch();
  if (G.b.hist.length > 1 && !(G.odd && G.odd.last)) await soupGraph();
  await slotPayout();
  G.phase = 'awards'; G.awards = []; G.cur = -1; G.mg = null;
  for (const p of G.players) setView(p, bigView('BONUS SOUPS', 'Fingers crossed'));
  sfx('round'); say(bonusCount() === 1 ? 'There\'s one bonus soup, and I won\'t say what for.' : `There are ${bonusCount()} bonus soups, and I won't say what for.`);
  await sleep(2200, true);
  // drawn at random from everything that somebody, but not everybody, did
  const n = G.players.length, top = (a) => { const max = Math.max(...G.players.map((p) => p.stats[a.stat] || 0)); return max > 0 ? G.players.filter((p) => (p.stats[a.stat] || 0) === max) : []; };
  const earned = shuffle(C.BONUS).filter((a) => top(a).length), few = (a) => n <= 2 || top(a).length <= Math.ceil(n / 2), pool = [...earned.filter(few), ...earned.filter((a) => !few(a))];
  for (const a of pool.slice(0, bonusCount())) {
    const winners = top(a);
    G.awards.push({ title: a.title, desc: a.desc, winners: [], value: winners[0].stats[a.stat] });
    sfx('drum'); await sleep(2300, true);
    G.awards[G.awards.length - 1].winners = winners.map((p) => p.id);
    for (const w of oneEach(winners)) { w.soups++; pop(w, '+1 SOUP', '#ffe08a'); sendView(w); } sfx('soup'); say(`${a.title}: ${winners.map((w) => w.name).join(' and ')}! +1 soup.`);
    await sleep(3000);
  }
}
// Everybody's soup, round by round, as lines. It stops at the last minigame, before the machines and the bonus soups.
async function soupGraph() {
  const rounds = [{ t: 0, s: {} }, ...G.b.hist], dur = Math.min(9000, 2500 + rounds.length * 650);
  for (const p of G.players) setView(p, bigView('THE SHOW SO FAR', 'Look at the TV'));
  G.scene = { kind: 'graph', pid: G.players[0].id, t0: gnow(), rounds, dur };
  const d = {}; for (let i = 1; i < rounds.length; i++) { const lead = sides().slice().sort((a, b) => (rounds[i].s[b.id] || 0) - (rounds[i].s[a.id] || 0)); if ((rounds[i].s[lead[0].id] || 0) > (rounds[i].s[(lead[1] || lead[0]).id] || 0)) d[lead[0].id] = (d[lead[0].id] || 0) + 1; }
  const most = Object.entries(d).sort((a, b) => b[1] - a[1])[0], thief = G.players.slice().sort((a, b) => (b.stats.stole || 0) - (a.stats.stole || 0))[0];
  sfx('round'); say('Here is the soup, round by round.'); await sleep(dur * 0.6);
  say(thief && thief.stats.stole ? `That drop is ${thief.name}'s doing.` : most ? `${sideName(byId(most[0]))} ${pairOf(byId(most[0])) ? 'were' : 'was'} out in front for ${most[1]} round${most[1] === 1 ? '' : 's'}.` : 'The lead never stayed anywhere for long.'); await sleep(dur * 0.4 + 2200);
  G.scene = null;
}
// Everybody lines up over a trapdoor. Last place goes first. The two that are left wait for it.
async function finalReveal() {
  const ranked = sides().slice().sort((a, b) => placeOf(b) - placeOf(a)), out = ranked.filter((p) => placeOf(p) > 1), both = (p) => [p, mateOf(p)].filter(Boolean); // a pair goes down together
  if (!out.length || (G.odd && G.odd.last)) { G.b.hide = false; return; }
  G.phase = 'board'; G.cur = -1; G.b.hide = true;
  const c = G.scene = { kind: 'reveal', pid: ranked[0].id, t0: gnow(), line: shuffle(sides()).flatMap((p) => both(p).map((q) => q.id)), out: [], at: 0, last: false, won: false };
  for (const p of G.players) setView(p, bigView('STAND STILL', 'You are on a trapdoor'));
  sfx('drum'); say(`${G.players.length} blobs, ${G.players.length} trapdoors.`); await sleep(2300);
  for (let i = 0; i < out.length; i++) {
    const p = out[i], end = i === out.length - 1;
    if (end) { c.last = true; sfx('drum'); say(ranked.length - out.length === 1 ? `${sideName(p)}, or ${sideName(ranked[ranked.length - 1])}.` : 'One more door.'); touch(); await sleep(3000); }
    for (const q of both(p)) { c.out.push({ pid: q.id, place: placeOf(q), at: gnow() }); setView(q, bigView('#' + placeOf(q), `${q.soups} soup, ${coins(q.coins)}`)); } c.at = gnow(); sfx('bomb'); if (!end) say(''); touch();
    await sleep(end ? 900 : Math.max(850, 1500 - i * 110), true);
  }
  c.won = true; c.at = gnow(); const w = G.players.filter((p) => placeOf(p) === 1); for (const p of w) setView(p, bigView('YOU WIN!', `${p.soups} Golden Soup`));
  sfx('fanfare'); fx('win', { big: true }); say(''); touch(); await sleep(2600, true); G.scene = null; G.b.hide = false;
}
// The end of the show reads the night back: what the Back Room was up to, who the ghost kept visiting,
// who Security caught. Everything in it happened in this game. Shown beside the podium.
const ORD = { 1: 'first', 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'last' };
function showTapes(ranked) {
  const nm = (id) => (byId(id) || {}).name, log = (G.b.deals && G.b.deals.log) || [], w = ranked[0];
  const out = [`${sideName(w)} won with ${w.soups} Golden Soup${w.soups === 1 ? '' : 's'} and ${coins(w.coins)}.`];
  for (const p of G.players) if (p.egg) out.push(`${p.name} carried an egg the whole show.`);
  for (const p of G.players) if (p.autograph) out.push(`${p.name} got ${C.FAMOUS_NAME}'s autograph.`);
  { const fools = G.players.filter((p) => p.soop); if (fools.length) out.push(`${fools.map((p) => p.name).join(' and ')} bought a Golden Soop. It was nothing.`); }
  for (const p of G.players) if (p.fun && p.fun.shiny) out.push(`${p.name} was shiny all night.`);
  const most = (k, min) => { const p = G.players.slice().sort((a, b) => (b.stats[k] || 0) - (a.stats[k] || 0))[0]; return p && (p.stats[k] || 0) >= min ? p : null; };
  // the Back Room first: it was private until now
  const bribes = {}; for (const e of log.filter((x) => x.k === 'bribe')) { const key = e.a + '>' + e.b; bribes[key] = (bribes[key] || 0) + e.n; }
  const topBribe = Object.entries(bribes).sort((a, b) => b[1] - a[1])[0];
  if (topBribe) { const [a, b] = topBribe[0].split('>'); if (nm(a) && nm(b)) out.push(`${nm(a)} slipped ${nm(b)} ${topBribe[1]} coins under the table.`); }
  const thefts = log.filter((x) => x.k === 'steal' && nm(x.a) && nm(x.b)); for (const x of thefts.slice(-2)) out.push(`${nm(x.a)} stole a Golden Soup off ${nm(x.b)}.`);
  const took = log.filter((x) => x.k === 'slot' && x.b && nm(x.a) && nm(x.b)).pop(); if (took) out.push(`${nm(took.a)} bought ${nm(took.b)} out of a slot machine for ${took.n}.`);
  const hit = log.find((x) => x.k === 'hit' && nm(x.a) && nm(x.b) && nm(x.c)); if (hit) out.push(`${nm(hit.a)} paid ${nm(hit.b)} ${hit.n} to duel ${nm(hit.c)}.`);
  const bust = log.filter((x) => x.k === 'bust' && nm(x.a) && nm(x.b)).sort((a, b) => b.n - a.n)[0];
  if (bust) out.push(`${nm(bust.a)} snitched on ${nm(bust.b)}. It cost ${nm(bust.b)} ${bust.n} coins.`);
  else { const tip = log.find((x) => x.k === 'tip' && nm(x.a) && nm(x.b)); if (tip) out.push(`${nm(tip.a)} called Security on ${nm(tip.b)}.`); }
  const side = log.filter((x) => x.k === 'side' && nm(x.a) && nm(x.b)).sort((a, b) => b.n - a.n)[0]; if (side) out.push(`${nm(side.a)} took ${side.n} off ${nm(side.b)} on a side bet.`);
  if (G.b.quote && nm(G.b.quote.a)) out.push(`${nm(G.b.quote.a)}, on the record: "${G.b.quote.text}"`);
  // then the floor
  let p = most('ghost', 2); if (p) out.push(`The Tax Ghost visited ${p.name} ${p.stats.ghost} times.`);
  p = most('busted', 5); if (p && !bust) out.push(`Security took ${p.stats.busted} dirty coins off ${p.name}.`);
  p = most('betLost', 8); if (p) out.push(`${p.name} lost ${p.stats.betLost} coins on bets.`);
  p = most('betWon', 10); if (p) out.push(`${p.name} made ${p.stats.betWon} coins betting.`);
  p = most('mgWins', 2); if (p) out.push(`${p.name} won ${p.stats.mgWins} minigames.`);
  p = most('reds', 3); if (p) out.push(`${p.name} landed on red ${p.stats.reds} times.`);
  const lastP = ranked[ranked.length - 1]; if (ranked.length > 2 && lastP.stats.walked) out.push(`${lastP.name} walked ${lastP.stats.walked} spaces to finish last.`);
  return out.slice(0, 7);
}
const END_HOLD = 5000; // ms the end screen is up before the VIP can leave it
function showEnd() {
  MEM.meet(G.players);
  { const w = G.players.filter((p) => !p.bot || !pairOf(p)).sort((a, b) => placeOf(a) - placeOf(b))[0]; if (w && !w.bot) MEM.keepNight({ win: w.name, soups: w.soups, names: G.players.filter((p) => !p.bot).map((p) => p.name), thefts: G.b.deals.log.filter((x) => x.k === 'steal' && byId(x.a) && byId(x.b) && !byId(x.a).bot && !byId(x.b).bot).slice(-3).map((x) => ({ a: byId(x.a).name, b: byId(x.b).name })) }); }
  G.phase = 'end'; G.cur = -1; G.mg = null; G.b.hide = false;
  const ranked = sides().slice().sort((a, b) => placeOf(a) - placeOf(b));
  G.tapes = showTapes(ranked);
  if (G.fun && G.fun.sandwich) G.tapes = G.tapes.map((l) => funSay(l, 'tape').text);
  oddShowEnd();
  const w = ranked[0], was = (G.b.half || {})[w.id], n = ranked.length;
  const how = was && was > 1 && n > 2 ? ` ${sideName(w)} ${pairOf(w) ? 'were' : 'was'} in ${ORD[was] || was + 'th'} place at half time.` : '';
  say(own(HOSTO.podium, null) ? fmt(vary(HOSTO.podium), { win: sideName(w) }) : `${sideName(w)} ${pairOf(w) ? 'WIN' : 'WINS'} BOARDOM!${how}`);
  if (HOSTO.signoff) setTimeout(() => { if (G.phase === 'end') say(String(HOSTO.signoff)); }, 9000);
  sfx('win'); fx('win', { big: true });
  // PLAY AGAIN wipes the end screen for everyone. It stays greyed out for the first seconds, so a tap
  // carried over from the silly awards cannot throw the podium away before the room has seen it.
  G.againAt = gnow() + END_HOLD * SPEED;
  for (const p of G.players) setView(p, isVip(p) ? { screen: 'again', place: placeOf(p), photo: G.photo, holdMs: END_HOLD * SPEED } : { ...waitView('The VIP can start another round.'), final: placeOf(p), photo: G.photo });
  touch();
}

function backToLobby() {
  G.gen++; pendings.clear();
  G.phase = 'lobby'; G.step = null; G.mg = null; G.mgInput = null; G.awards = []; G.tapes = []; G.turn = 0; G.cur = -1; G.dice = null; G.junction = null; G.wheel = null; G.frenzy = false; G.history = []; for (const p of G.players) PAIR.unshare(p); G.b = freshBoard();
  if (G.paused) setPaused(false);
  G.players = G.players.filter((p) => p.connected || p.bot);
  for (const p of G.players) { p.coins = 10; p.soups = 0; p.pos = B.START; p.items = []; p.dirty = 0; p.stats = freshStats(); p.pending = null; p.ready = false; p.award = ''; p.autograph = false; p.soop = 0; p.golddie = false; }
  G.fun = null; G.bloops = []; G.ad = null; G.cameo = null; G.silly = null; G.vote = null; G.photo = null;
  warmReady = null; scope = 0;
  say('Back in the lobby. Same crew? Pick your blobs and go again.');
  refreshLobbyViews();
  persist(snapshot());
}

// ---------------------------------------------------------------- things that should not be here
// See odd.js for the list. The hidden number is rolled here, and the route's steps are checked here.
// The test bench only: set the last roll, to reach Space Zero without waiting for luck.
if (LOCAL) window.__oddTest = { roll: (n) => { G.lastRoll = n; }, odd: () => G.odd };
export function rollMenu() { G.menuFun = roll('menu'); touch(); }
function rollShow() {
  for (const p of G.players) p.egg = false;
  const fun = roll('show'), o = { fun, could: false, bought: false, hits: [], gone: null, zero: false, last: false };
  if (ODD.route === 3 || ODD.route === 'last') { o.last = true; ODD.route = 'last'; saveOdd(); }
  // the egg from behind the tree goes with someone tonight. It is not an item: it changes nothing for them
  if (ODD.egg === 'held') {
    const people = G.players.filter((p) => !p.bot), p = pick(people.length ? people : G.players);
    if (p) { p.egg = true; ODD.egg = 'carried'; saveOdd(); }
  }
  if (o.last) return o; // the last show is strange enough
  const span = Math.max(1, G.maxTurns - 2), mid = () => 2 + Math.floor(Math.random() * span); // turn 2 to the second last
  const here = new Set(G.players.map((p) => p.name)), crew = C.BOT_NAMES.filter((n) => !here.has(n));
  if (showHas(fun, 'ninth')) {
    const seen = (ODD.names || []).filter((n) => !here.has(n)); // someone who has played on this TV, who is not here tonight
    const spaces = Object.keys(B.NODES).filter((id) => B.NODES[id].type === 'B');
    const a = mid(); let b = mid(); if (b === a) b = a < G.maxTurns - 1 ? a + 1 : a - 1;
    o.ninth = { name: seen.length ? pick(seen) : pick(crew), turns: [Math.min(a, b), Math.max(a, b)], space: pick(spaces), shown: false, did: [] };
  }
  if (showHas(fun, 'wrong')) o.wrong = { turn: mid(), name: pick(crew) };
  if (showHas(fun, 'phone')) o.phone = { turn: mid() };
  return o;
}
function oddPublic() {
  const o = G.odd, menu = { flicker: menuHas(G.menuFun, 'flicker') };
  if (!o) return menu;
  return {
    ...menu, last: !!o.last, gone: o.gone, zero: !!o.zero, zeroAt: ZERO_SPACE,
    ninthSpace: o.ninth && o.ninth.shown ? o.ninth.space : null,
    ninthRow: o.ninth && G.turn === o.ninth.turns[1] && G.phase === 'board' ? o.ninth.name : null,
  };
}
// The last show: Hosto's lines lose words as the turns go, until he says nothing.
function fading(text) {
  const k = Math.max(0, 1 - G.turn / Math.max(1, G.maxTurns * 0.8)), w = text.split(' '), n = Math.ceil(w.length * k);
  return n <= 0 ? '' : n < w.length ? w.slice(0, n).join(' ') + '...' : text;
}
// Before a turn: a turn for someone who is not here, a call for someone nobody knows, or one phone that sees the couch.
async function oddTurn(st, p) {
  const o = G.odd; if (!o || o.last) return;
  const ns = o.ninth;
  if (ns && st.i === 0 && ns.turns.includes(st.turn) && !ns.did.includes(st.turn)) {
    ns.did.push(st.turn); ns.shown = true;
    say(''); fx('turn', { ghost: true, name: ns.name }); touch();
    await sleep(2600);
  }
  const w = o.wrong;
  if (w && st.i === 0 && st.turn === w.turn && !w.did) {
    w.did = true;
    say(`${w.name}, you're up.`); await sleep(2200);
    say(''); await sleep(3400); // nobody comes
  }
  const ph = o.phone;
  if (ph && p && st.turn === ph.turn && st.i > 0 && !ph.did) {
    const who = shuffle(G.players.filter((q) => !q.bot && q !== p && q.connected && (!q.pending || q.pending.soft)))[0]; // a waiting phone, or one with only a bet on it
    if (who) {
      ph.did = true;
      const before = who.view;
      setView(who, { screen: 'couch' });
      setTimeout(() => { if (who.view && who.view.screen === 'couch') setView(who, before && before.screen !== 'couch' ? before : waitView()); }, 4500);
    }
  }
}
// SPACE ZERO: the last turn, a roll of exactly 3, ending on the space straight across from Start.
const ZERO_SPACE = 'r16';
let stayMore = null;
const zeroHere = (p) => !p.bot && !!G.odd && !G.odd.zero && !G.odd.last && G.turn === G.maxTurns && G.lastRoll === 3 && p.pos === ZERO_SPACE;
async function spaceZero(p) {
  const o = G.odd; o.zero = true;
  say(''); fx('zero', { pid: p.id }); touch();
  await sleep(1500);
  o.gone = p.id; touch();
  let left = 30, total = 30;
  stayMore = () => { if (total < 60) { left += 10; total += 10; } }; // STAY keeps them down there a little longer
  setView(p, { screen: 'stay' });
  while (left > 0 && G.odd === o) { await sleep(500); left -= 0.5; }
  stayMore = null; o.gone = null; o.zero = false;
  p.coins = Math.max(0, p.coins - 1); // nobody mentions it
  fx('unzero', { pid: p.id }); touch();
  setView(p, waitView());
  await sleep(900);
}
// The route (CANCELLED). Step one is on the power button (tv_front.js). Steps two and three are read at the end of a
// show. The VIP buying a Golden Soup undoes all of it, before or after the last show.
function vipBoughtSoup() {
  if (!G.odd) return;
  G.odd.bought = true;
  if (!G.odd.last && [1, 2, 3, 'done'].includes(ODD.route)) { ODD.route = 0; saveOdd(); fx('chime', { up: true }); }
}
function oddShowEnd() {
  const o = G.odd; if (!o) return;
  const vip = G.players.find(isVip), others = vip ? G.players.filter((q) => q !== vip) : [];
  if (o.last) ODD.route = 'done';
  else if (vip && !vip.bot) {
    let moved = false;
    if (ODD.route === 1 && o.could && !o.bought) { ODD.route = 2; moved = true; }
    if (ODD.route === 2 && others.length >= 2 && others.every((q) => o.hits.includes(q.id))) { ODD.route = 3; moved = true; }
    if (moved) fx('chime', { down: true });
  }
  if (ODD.egg === 'carried') ODD.egg = 'gone';
  ODD.names = [...new Set([...G.players.filter((q) => !q.bot).map((q) => q.name), ...(ODD.names || [])])].slice(0, 16);
  saveOdd();
}
// Free play's unnamed game. No rules, no end. The VIP's phone or ESC on the TV leaves.
const VOID_GAME = { id: 'void', name: '', color: '#2a2a2a', min: 1, max: 8, desc: [] };
function enterVoid() {
  G.phase = 'void'; G.voidAt = Date.now();
  for (const p of G.players) setView(p, { screen: 'void', vip: isVip(p) });
  touch();
}
function leaveVoid() { if (G.phase !== 'void') return; G.phase = 'free'; G.voidAt = 0; refreshLobbyViews(); touch(); }

// ---------------------------------------------------------------- free play
// Minigame free play, from the TV's main menu. The VIP's phone is a remote for the list on the TV (so is the TV's
// keyboard). Any game plays with whoever is in the room, and stand-in bots make up a game's minimum. Nothing is at
// stake. After the results the room comes back to the list.
const FREE_HELLO = ['Rehearsal. Nothing counts, so nobody cry.', 'Free play. Pick anything. I will pretend to be impressed.'];
const FREE_BACK = ['Again? Pick another.', 'That one goes in the blooper reel. Next.', 'The VIP has the remote. Pick one.'];
const SIZE_ORDER = { big: 0, mid: 1, small: 2 };
// What the list shows: every game that is switched on, the big ones first.
export function freeList() {
  return MINIGAMES.filter((m) => !opts.off.includes(m.id)).map((m, i) => [m, i])
    .sort((a, b) => SIZE_ORDER[sizeOf(a[0])] - SIZE_ORDER[sizeOf(b[0])] || a[1] - b[1]).map(([m]) => m)
    .concat(menuHas(G.menuFun, 'blank') ? [VOID_GAME] : []);
}
function freeRemote() {
  const list = freeList(), m = list[Math.min(G.freeSel, list.length - 1)];
  // the whole list goes to the phone too, so the VIP can search it and tap a game (playtest 3)
  return { screen: 'remote', name: m ? m.name : '', color: m ? m.color : '#8a5bd1', at: G.freeSel + 1, of: list.length, count: G.players.length, bots: G.players.filter((q) => q.bot).length, botList: botList(), max: MAX_PLAYERS,
    list: list.map((g) => [g.name || '...', g.color, sizeOf(g) === 'big' ? 1 : 0]), canRepick: true };
}
function enterFree() {
  if (G.phase === 'lobby' && G.mode === 'free' && G.players.length) pickForSlow();
  if (G.phase !== 'lobby' || G.mode !== 'free' || !G.players.length || !G.players.every((q) => q.char)) return;
  for (const p of G.players) if (!p.hat) p.hat = (charOf(p) || {}).hat || 'none';
  G.phase = 'free'; G.freeSel = Math.min(G.freeSel, freeList().length - 1);
  sfx('pick'); say(vary(FREE_BACK.slice(2)));
  refreshLobbyViews(); touch();
}
function freeCmd(act, i) {
  if (G.phase !== 'free' || arcade) return;
  const list = freeList(), n = list.length;
  if (!n) return;
  if (act === 'up' || act === 'left') { G.freeSel = (G.freeSel - 1 + n) % n; sfx('pick'); }
  else if (act === 'down' || act === 'right') { G.freeSel = (G.freeSel + 1) % n; sfx('pick'); }
  else if (act === 'sel' && Number.isInteger(i) && i >= 0 && i < n) { if (i !== G.freeSel) sfx('pick'); G.freeSel = i; }
  else if (act === 'back') { G.phase = 'lobby'; sfx('back'); refreshLobbyViews(); touch(); return; }
  else if (act === 'play') {
    const m = list[G.freeSel];
    if (m === VOID_GAME) { enterVoid(); return; }
    startArcade({ id: m.id, bots: Math.max(0, (m.min || 1) - G.players.length) });
    return;
  }
  for (const p of G.players) if (isVip(p) && p.view && p.view.screen === 'remote') { p.view = freeRemote(); sendView(p); }
  touch();
}
export function freeKey(act, i) { freeCmd(act, i); } // the TV's mouse picks from the list too

// ---------------------------------------------------------------- the arcade
// The admin page can put any minigame on right now: in the lobby or in the middle of a game, with any of the
// people in the room, and with stand-in bots to make up the numbers. Nothing is at stake unless the host says so.
// A game that was interrupted carries on afterwards from the step it stopped at.
let arcade = null; // { from: 'lobby' | 'game', temps: [stand-in bots] }
function dropStandIns(a) { if (a.temps.length) G.players = G.players.filter((p) => !a.temps.includes(p)); }
function startArcade(m) {
  const mg = MINIGAMES.find((x) => x.id === m.id);
  if (!mg || arcade || G.phase === 'resume') return;
  if (G.phase === 'end') backToLobby();
  const home = lobbyish() ? G.phase : null; // where the arcade puts the room back: the lobby or the free play list
  const from = home ? 'lobby' : 'game';
  if (from === 'game') { if (!G.step) return; interrupt(); }
  const max = mg.max || MAX_PLAYERS;
  let ps = G.players.filter((p) => !Array.isArray(m.pids) || m.pids.includes(p.id)).slice(0, max);
  const temps = [], want = Math.max(0, Math.min(Number(m.bots) || 0, max - ps.length, MAX_PLAYERS - G.players.length));
  for (let i = 0; i < want; i++) {
    const free = shuffle(C.CHARACTERS).find((c) => !G.players.some((q) => q.char === c.id));
    const name = C.BOT_NAMES.find((n) => !G.players.some((q) => q.name === n)) || 'STAND-IN ' + (i + 1);
    const b = makePlayer(name, { bot: true, char: free ? free.id : null, hat: free ? free.hat : 'none', standIn: true });
    G.players.push(b); temps.push(b); ps.push(b);
  }
  // in the lobby somebody may not have picked a blob yet
  for (const p of ps) if (!p.char) { const free = shuffle(C.CHARACTERS).find((c) => !G.players.some((q) => q.char === c.id)); p.char = free ? free.id : C.CHARACTERS[0].id; }
  if (!ps.length) { dropStandIns({ temps }); if (from === 'game') runLoop(); return; }
  if (from === 'lobby') G.gen++;
  const a = arcade = { from, home, temps }, gen = G.gen;
  runMinigame({ ps, mg, arcade: from, pay: !!m.pay && from === 'game', solo: m.solo })
    .catch((e) => { if (e !== ABORT) { console.error('arcade minigame crashed', e); say('That one broke backstage.'); } })
    .finally(() => {
      if (arcade !== a) return; // stopped by hand: already tidied up
      arcade = null; dropStandIns(a);
      if (G.gen !== gen) { if (lobbyish()) refreshLobbyViews(); return; } // something else took over the show
      G.mg = null; G.mgInput = null; say('');
      if (from === 'lobby') { G.phase = home; fx('curtain', { close: false }); if (home === 'free') say(vary(FREE_BACK)); refreshLobbyViews(); } else { fx('curtain', { close: false }); runLoop(); }
      touch();
    });
}
function stopArcade() {
  const a = arcade; if (!a) return;
  arcade = null; interrupt(); dropStandIns(a);
  if (a.from === 'lobby') { G.phase = a.home || 'lobby'; refreshLobbyViews(); } else runLoop();
}

// ---------------------------------------------------------------- admin
function adminState() {
  const cur = G.players[G.cur];
  return {
    type: 'admin_state', code: G.code, phase: G.phase, turn: G.turn, maxTurns: G.maxTurns, step: G.step, paused: G.paused, net: G.net,
    players: G.players.map((p) => ({ id: p.id, name: p.name, char: p.char, coins: p.coins, soups: p.soups, pos: p.pos, items: p.items, dirty: Math.min(p.dirty || 0, p.coins), bot: p.bot, connected: p.connected, via: p.via || '', vip: isVip(p), waiting: !!p.pending && !p.pending.soft })),
    minigames: MINIGAMES.map((m) => ({ id: m.id, name: m.name, tag: m.tag, size: sizeOf(m), min: m.min || 1, max: m.max || MAX_PLAYERS, format: (typeof m.format === 'function' ? m.format(4) : m.format) || 'ffa', duel: !!m.duel, how: C.HOW[m.id] || m.desc[0] })), forcedMg: G.forcedMg, arcade: !!arcade,
    rate: MEM.ratings(), known: Object.keys(MEM.peek().known).length, recs: Object.keys(MEM.peek().recs).length, spaces: B.ORDER.map((id) => ({ id, label: B.label(id) })), items: Object.entries(C.ITEMS).map(([id, it]) => ({ id, name: it.name })),
    moves: G.b.log || [], soups: G.b.soups, cur: cur ? cur.id : null, mg: G.mg ? G.mg.name : null, undo: Math.max(0, G.history.length - 1), say: G.sayText, opts,
  };
}
if (LOCAL) window.__admin = (m) => { adminCmd(m); touch(); }; // test hook, debug mode only
if (LOCAL) window.__do = (name, pid, ...args) => { // plays one stop on the floor, without waiting for somebody to land there
  const p = byId(pid); interrupt(); G.phase = 'board'; G.cur = G.players.indexOf(p); G.stage = 'go';
  ({ shop, grumbo, machine, wheel, cannon, zimblortDeal, slotPayout, landOn, soupStop, security, zimPass, stealSoup, bigSwap, finaleFloor, giveBadge: async (q) => giveBadge(q), soupGraph, finalReveal, frenzyIntro })[name](p, ...args).catch(() => {});
};
if (LOCAL) { window.__G = G; window.__jump = (step) => { interrupt(); Object.assign(G.step, step); if (step.kind) G.step = step; runLoop(); }; } // test hooks: the game itself, and straight to any step of a show
if (LOCAL) window.__bets = (store, tops, tie) => ({ ...settleBets(store, tops, tie), coins: G.players.map((p) => [p.id, p.coins]) }); // test hook: test/video1.py
const inGame = () => !['lobby', 'free', 'resume'].includes(G.phase) && G.step;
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
    case 'redo': if (inGame() && G.history.length) { const s = G.history.pop(); restore(s); say("Let's take that again from the top!"); runLoop(); } break;
    case 'undo': if (inGame() && G.history.length > 1) { G.history.pop(); const s = G.history.pop(); restore(s); say('Rewinding the tape. That never happened.'); runLoop(); } break;
    case 'endgame': if (inGame() && G.step.kind !== 'end') { interrupt(); G.step = { kind: 'awards' }; runLoop(); } break;
    case 'lobby': backToLobby(); break;
    case 'start': startGame(Number(m.turns)); break;
    case 'addbot': {
      const b = addBot();
      if (b && !lobbyish()) { b.view = waitView(); say(`${b.name} takes an empty seat.`); }
      break;
    }
    case 'forget': MEM.forget(); say('Who are you people?'); break; // records, last night, who has played what, the thumbs
    case 'nextmg': G.forcedMg = MINIGAMES.some((x) => x.id === m.id) ? m.id : null; break;
    case 'mgnow': if (inGame() && G.step.kind !== 'end') { if (m.id) G.forcedMg = m.id; interrupt(); G.step = { kind: 'mg', turn: Math.max(1, G.turn) }; runLoop(); } break;
    case 'arcade': startArcade(m); break;
    case 'arcadestop': stopArcade(); break;
    case 'say': if (clean(m.text, 140)) say(clean(m.text, 140)); break;
    // Test hooks. Each one stops whatever the show is doing, plays one thing, then carries on from the step it stopped.
    case 'ghost': if (p && inGame()) { interrupt(); G.phase = 'board'; G.cur = G.players.indexOf(p); G.b.tax = p.pos; setView(p, waitView()); ghostTouch([p]).then(() => runLoop()).catch(() => {}); } break; // the Tax Ghost gets this player now
    case 'tip': if (p && byId(m.by)) G.b.deals.tips.push({ by: m.by, on: p.id }); break; // test hook: as if m.by snitched on this player
    case 'land': // put a player on a space and play what happens there
      if (p && B.NODES[m.pos] && inGame()) { interrupt(); G.phase = 'board'; p.pos = m.pos; if (m.dirty != null) p.dirty = num(m.dirty, 0, 999); G.cur = G.players.indexOf(p); for (const q of G.players) setView(q, waitView()); landOn(p).then(() => runLoop()).catch(() => {}); }
      break;
    case 'set':
      if (!p) break;
      if (m.coins != null) p.coins = num(m.coins, 0, 9999);
      if (m.soups != null) p.soups = num(m.soups, 0, 99);
      if (m.pos != null && B.NODES[m.pos]) p.pos = m.pos;
      if (m.name != null && clean(m.name, 12)) p.name = clean(m.name, 12).toUpperCase();
      if (m.give && C.ITEMS[m.give] && p.items.length < MAX_ITEMS) p.items.push(m.give);
      if (m.clearItems) p.items = [];
      if (m.dirty != null) p.dirty = num(m.dirty, 0, 9999);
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
      if (lobbyish()) { G.players.splice(idx, 1); refreshLobbyViews(); break; }
      if (!inGame()) { G.players.splice(idx, 1); break; }
      if (pairOf(p)) { p.bot = true; patchSave(p.id, { bot: true }); say(`A seat filler takes over for ${p.name}.`); break; } // doubles: the partner would be left alone
      interrupt();
      G.players.splice(idx, 1);
      // Their move slot stays in this turn's order and is skipped when it comes up.
      if (!G.players.length) backToLobby(); else runLoop();
      break;
    }
  }
}

// ---------------------------------------------------------------- the friendly events (fun.js)
// Small surprises, rolled apart from the hidden number in odd.js. None of them change the rules,
// apart from the Golden Soop, which costs 1 coin and does nothing.
function rollPlayerFun() {
  const f = { shiny: FUN.hit('shiny'), fan: FUN.hit('fan'), sidekick: FUN.hit('sidekick'), hat: FUN.hit('hat') ? pick(FUN.RARE_HATS) : null, gold: FUN.hit('gold'), heckle: FUN.hit('heckle') ? pick(FUN.SECRET_HECKLES) : null };
  for (const k of ['shiny', 'fan', 'sidekick', 'hat', 'gold', 'heckle']) if (f[k]) FUN.markSeen(k);
  return f;
}
// What a player wears tonight: Hosto's hat for a round after his sneeze, a party hat on his birthday, else their own.
function funHat(p) {
  if (G.fun && G.fun.sneeze && G.fun.sneeze.on === p.id) return 'hosto';
  if (G.fun && G.fun.birthday && !lobbyish()) return 'party';
  return hatOf(p);
}
function hecklesOf(p) {
  const hk = C.HECKLES.slice();
  if (p.fun && p.fun.heckle) hk.push(p.fun.heckle);
  if (G.fun && G.fun.birthday && !lobbyish()) hk.push(FUN.PARTY_HORN);
  return hk;
}
function funPublic() {
  const f = G.fun || {}, v = G.vote;
  return {
    audience: !!f.audience, birthday: !!f.birthday, sandwich: !!f.sandwich, weather: f.weather || null, laugh: !!f.laugh, guest: !!f.guest,
    famous: f.famous || null, sneezed: !!f.sneeze, ad: G.ad ? { id: G.ad.id, t0: G.ad.t0 } : null, cameo: G.cameo, zam: !!f.zamOn, zamDone: !!f.zamDone,
    silly: G.silly, photo: G.photo, mg: G.mg ? G.mg.fun || null : null, bloops: G.phase === 'end' ? G.bloops : null,
    vote: v ? { title: v.title, by: v.by, open: v.open, t0: v.t0, dur: v.dur, n: Object.keys(v.votes).length, of: v.of, counts: v.open ? null : v.counts, winners: v.winners } : null,
  };
}
const VOWELS = 'AEIOU';
// Hosto's favorite gets their name right. Everybody else gets one letter wrong, the same wrong letter all night.
function mangle(n) {
  const i = [...n].findIndex((ch) => VOWELS.includes(ch));
  if (i < 0) return n + 'O';
  return n.slice(0, i) + VOWELS[(VOWELS.indexOf(n[i]) + 1 + (n.length % 3)) % 5] + n.slice(i + 1);
}
function funSay(text, who) {
  const f = G.fun, w = who || 'hosto';
  if (f.sandwich) text = text.replace(/Golden Soups/g, 'Golden Sandwiches').replace(/Golden Soup/g, 'Golden Sandwich').replace(/\bsoups\b/g, 'sandwiches').replace(/\bsoup\b/g, 'sandwich');
  if (f.fav && w === 'hosto') for (const q of G.players) if (q.id !== f.fav && q.name.length > 1) text = text.split(q.name).join(mangle(q.name));
  if (f.guest && w === 'hosto') who = 'carl'; // Carl has the microphone tonight
  return { text, who };
}
function rollShowFun() {
  if (G.odd && G.odd.last) return { set: [] }; // the last show is not a party
  const s = FUN.rollAt('show'); s.delete('golddie');
  const span = Math.max(1, G.maxTurns - 2), mid = () => 2 + rand(span), people = G.players.filter((p) => !p.bot);
  const f = {
    set: [...s], guest: s.has('guest'), audience: s.has('audience'), birthday: s.has('birthday'), sandwich: s.has('sandwich'), laugh: s.has('laugh'),
    weather: s.has('weather') ? pick(['rain', 'snow', 'wind']) : null,
    famous: s.has('famous') ? pick(['c1', 'c2', 'c3', 'c4']) : null,
    adTurn: s.has('ad') && G.maxTurns >= 3 ? mid() : 0,
    sneezeTurn: s.has('sneeze') && !s.has('guest') ? mid() : 0, sneeze: null,
    zamTurn: s.has('zam') ? mid() : 0, zamDone: false, zamOn: false,
    fav: s.has('fav') && !s.has('guest') && G.players.length > 1 ? pick(people.length ? people : G.players).id : null,
    hostoBack: false,
  };
  for (const id of ['guest', 'audience', 'birthday', 'sandwich', 'laugh', 'weather', 'famous']) if (s.has(id)) FUN.markSeen(id);
  if (f.fav) FUN.markSeen('fav');
  return f;
}
// Before a round's banner: Hosto's hat goes home, a commercial break, Hosto wants his show back, the laugh track gets a thank you.
async function funRound(turn) {
  const f = G.fun; if (!f) return;
  if (f.sneeze && f.sneeze.turn < turn) { const p = byId(f.sneeze.on); f.sneeze = null; touch(); say(p ? `${p.name}. My hat, please.` : 'My hat, please.', 'hosto!'); sfx('swish'); await sleep(1600); }
  if (f.adTurn && turn === f.adTurn) await commercial();
  if (f.guest && !f.hostoBack && turn === Math.max(2, Math.ceil(G.maxTurns / 2))) { f.hostoBack = true; fx('hostoBack'); say('Carl. That is my microphone.', 'hosto!'); await sleep(2000); say('Finders keepers.', 'carl'); await sleep(1800); }
  if (f.laugh && turn > 1 && Math.random() < 0.4) { say(vary(['You\'re too kind.', 'Save some for the finale.', 'I don\'t deserve you. Keep going.'])); await sleep(1500); }
}
// After the banner: somebody runs across the board, or Hosto sneezes.
async function funAfterBanner(turn) {
  const f = G.fun; if (!f || (G.odd && G.odd.last)) return;
  if (FUN.hit('cameo')) { G.cameo = { kind: pick(['intern', 'truck']), t0: gnow(), id: (G.cameo ? G.cameo.id : 0) + 1 }; FUN.markSeen('cameo'); touch(); }
  if (f.sneezeTurn && turn === f.sneezeTurn && !f.sneeze) await sneeze(turn);
}
async function sneeze(turn) {
  const last = G.players.slice().sort((a, b) => placeOf(b) - placeOf(a))[0]; if (!last) return;
  FUN.markSeen('sneeze');
  say('Ah... ah...', 'hosto!'); await sleep(1300, true);
  G.fun.sneeze = { on: last.id, turn }; fx('sneeze', { pid: last.id }); sfx('whoosh'); say('ACHOO!', 'hosto!'); touch();
  await sleep(1500, true);
  say(`It suits you, ${last.name}. Keep it for a round.`, 'hosto!'); await sleep(1800);
}
async function commercial() {
  const ad = pick(C.ADS); FUN.markSeen('ad');
  G.ad = { id: ad.id, t0: gnow(), skip: false }; say(''); fx('ad'); touch();
  const vip = vipOf();
  for (const p of G.players) if (!p.pending) setView(p, p === vip ? { screen: 'skip', text: 'COMMERCIAL BREAK', btn: 'SKIP THE AD' } : bigView('COMMERCIAL BREAK', 'We will be right back'));
  const end = gnow() + 10000 * HOLD;
  while (gnow() < end && !G.ad.skip) await sleep(100, true);
  G.ad = null; touch();
  for (const p of G.players) if (!p.pending) setView(p, waitView('Back to the show.'));
  say('And we are back.'); await sleep(1400);
}
// Zimblort's cousin, once a show, right after somebody's move. A Golden Soop: 1 coin, worth nothing.
async function zamblort(p) {
  const f = G.fun; if (!f || !f.zamTurn || f.zamDone || G.turn !== f.zamTurn) return;
  f.zamDone = true; f.zamOn = true; FUN.markSeen('zam'); touch();
  say(`Psst. ${p.name}. Golden Soop. One coin.`, 'zam'); await sleep(1800);
  let v = 'no';
  if (p.coins >= 1) v = await ask(p, { screen: 'choice', prompt: 'A GOLDEN SOOP? 1 COIN', options: [{ id: 'yes', label: 'BUY IT (1)' }, { id: 'no', label: 'No thanks' }], vibrate: true }, 12000, 'no', () => ({ value: Math.random() < 0.5 ? 'yes' : 'no' }));
  if (v === 'yes' && p.coins >= 1) { addCoins(p, -1); p.soop = (p.soop || 0) + 1; pop(p, 'SOOP?', '#ffe08a'); say('Pleasure doing business. No refunds.', 'zam'); bloop(p, `${p.name} paid a coin for a Golden Soop.`); }
  else say('It was only nothing, my friend.', 'zam');
  await sleep(1900); f.zamOn = false; say(''); touch();
}
async function famousCheck(p) {
  const f = G.fun; if (!f || !f.famous || p.autograph) return;
  if (p.pos !== f.famous && B.stepsBetween(p.pos, f.famous) > 1 && B.stepsBetween(f.famous, p.pos) > 1) return;
  p.autograph = true; pop(p, 'AUTOGRAPH', '#ffe08a'); sfx('sparkle'); fx('famous', { pid: p.id }); touch();
  say(`${p.name} got ${C.FAMOUS_NAME}'s autograph. It won't buy soup.`); await sleep(2200);
}
// The night's dumb moments, for the blooper reel.
function bloop(p, text, o = {}) { if (!G.fun) return; G.bloops.push({ pid: p.id, text, turn: G.turn, clip: o.clip || null }); if (G.bloops.length > 30) G.bloops.shift(); }

const SKINS = ['ops', 'steer', 'derby', 'ball'];
function mgFun(mg, o) {
  if ((G.odd && G.odd.last) || o.arcade) return {};
  const out = {};
  for (const id of FUN.rollAt('mg')) {
    if (id === 'skin' && !SKINS.includes(mg.id)) continue;
    if (id === 'practice' && o.duel) continue;
    out[id] = true;
    if (id !== 'replay') FUN.markSeen(id); // the replay is marked when there is something to replay
  }
  return out;
}
async function hostoPractices(m) {
  try {
    for (const line of C.PRACTICE) { await sleep(2600, true); if (G.mg !== m || !m.lobby) return; say(line); }
  } catch (e) { /* the warm-up ended */ }
}
// Is this player out? The same shapes as below.
function isOut(d, id) {
  if (!d || typeof d !== 'object') return false;
  if (d.out && typeof d.out === 'object' && !Array.isArray(d.out) && d.out[id]) return true;
  if (Array.isArray(d.alive) && d.alive.length && !d.alive.includes(id)) return true;
  return Object.values(d).some((v) => v && typeof v === 'object' && !Array.isArray(v) && v[id] && typeof v[id] === 'object' && !!(v[id].out || v[id].dead || v[id].wet || v[id].fell));
}
// Who went out first? Minigames keep this in different shapes. Read the common ones: an out list, an alive list
// that shrinks, or a table of players where one is marked out, dead, wet or fallen.
function outOf(d, pids) {
  if (!d || typeof d !== 'object') return null;
  if (d.out && typeof d.out === 'object' && !Array.isArray(d.out)) { const k = Object.keys(d.out).find((id) => pids.includes(id) && d.out[id]); if (k) return k; }
  if (Array.isArray(d.alive) && d.alive.length && d.alive.length < pids.length) { const k = pids.find((id) => !d.alive.includes(id)); if (k) return k; }
  for (const v of Object.values(d)) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const k = Object.keys(v).find((id) => pids.includes(id) && v[id] && typeof v[id] === 'object' && (v[id].out || v[id].dead || v[id].wet || v[id].fell));
    if (k) return k;
  }
  return null;
}
const FORCE_ROAST = params.get('roast') === '1'; // testing: always the roast version when there is someone to roast
const HOLD = params.has('hold') ? 1 : SPEED; // testing: the replay and the ads last their real length on a sped-up test bench
const hold = (ms) => sleep(ms * HOLD / SPEED, true); // a wait that keeps its real length with ?hold=1
// The winning moment again, slowed down. Or, when somebody went out first, that moment, while the host takes them apart.
// The TV keeps the last few seconds of every minigame. The VIP can skip it from their phone.
async function instantReplay(ps, tops) {
  const m = G.mg, has = (k) => !!(H.hasClip && H.hasClip(k)), fo = m.firstOut && byId(m.firstOut.pid), w = tops.length ? byId(tops[0]) : null;
  const roast = !!fo && ps.length >= 2 && has('roast'), win = !!w && has('win');
  const kind = roast && (FORCE_ROAST || !win || Math.random() < 0.5) ? 'roast' : win ? 'win' : null;
  if (!kind) return;
  FUN.markSeen('replay');
  const who = kind === 'roast' ? fo : w;
  m.replay = { kind, pid: who.id, t0: gnow(), skip: false }; G.phase = 'mg_replay'; fx('replay', { kind }); touch();
  const vip = vipOf();
  for (const p of G.players) setView(p, p === vip ? { screen: 'skip', text: 'INSTANT REPLAY', btn: 'SKIP REPLAY' } : bigView('INSTANT REPLAY', 'Watch the TV'));
  await sleep(600, true);
  say(kind === 'roast' ? fmt(own(HOSTO.roast, vary(C.ROASTS)), { name: who.name }) : fmt(vary(C.REPLAY_WIN), { name: who.name }));
  const end = gnow() + 7600 * HOLD;
  while (gnow() < end && !m.replay.skip && G.mg === m) await sleep(80, true);
  m.replay = null; G.phase = 'mg'; say(''); touch();
}

// ---------------------------------------------------------------- the end of every show: silly awards, the players' own awards, a photo
const names = (ids) => ids.map((id) => (byId(id) || {}).name).filter(Boolean).join(' and ');
async function runSilly() {
  G.phase = 'silly'; G.mg = null; G.cur = -1; G.awards = [];
  if (G.odd && G.odd.last) return; // nobody is in the mood
  G.silly = { stage: 'silly', list: [] };
  const n = G.players.length;
  const pool = shuffle(C.SILLY).map((a) => {
    const max = Math.max(0, ...G.players.map((p) => p.stats[a.stat] || 0));
    return { title: a.title, desc: a.desc, winners: max > 0 ? G.players.filter((p) => (p.stats[a.stat] || 0) === max).map((p) => p.id) : [], value: max };
  }).filter((a) => a.winners.length && (n === 1 || a.winners.length < n));
  const picks = pool.slice(0, 2);
  if (picks.length) {
    for (const p of G.players) setView(p, bigView('SILLY AWARDS', 'Worth nothing. Congratulations.'));
    say('A few awards first. I paid for the engraving.'); await sleep(1800);
    for (const a of picks) {
      G.silly.list.push(a); sfx('drum'); touch(); await sleep(1900, true);
      sfx('jhit'); fx('silly'); say(`${a.title}: ${names(a.winners)}.`); await hold(2600);
    }
  }
  // the awards the players wrote themselves, one vote each
  if (n >= 2) for (const author of shuffle(G.players.filter((p) => p.award && !p.bot)).slice(0, 4)) await voteAward(author);
  await groupPhoto();
  G.silly = null; touch();
}
async function voteAward(author) {
  G.silly.stage = 'vote';
  const v = G.vote = { title: author.award, by: author.name, opts: G.players.map((p) => p.id), votes: {}, open: true, t0: gnow(), dur: 15000, of: G.players.length, counts: null, winners: null };
  say(`${author.name} wrote this one. Vote on your phone.`); sfx('event'); touch();
  for (const p of G.players) {
    if (p.bot) { sleep(1200 + rand(4000), true).then(() => { if (G.vote === v && v.open && !v.votes[p.id]) { v.votes[p.id] = pick(G.players.filter((q) => q !== p)).id; touch(); } }).catch(() => {}); continue; }
    setView(p, { screen: 'vote', title: author.award, by: author.name, options: G.players.filter((q) => q !== p).map((q) => ({ id: q.id, label: q.name })) });
  }
  while (gnow() - v.t0 < v.dur * HOLD && Object.keys(v.votes).length < G.players.length) await sleep(100, true);
  v.open = false;
  const counts = {}; for (const to of Object.values(v.votes)) counts[to] = (counts[to] || 0) + 1;
  const top = Math.max(0, ...Object.values(counts));
  v.counts = counts; v.winners = top ? Object.keys(counts).filter((id) => counts[id] === top) : [];
  sfx(v.winners.length ? 'fanfare' : 'sad'); if (v.winners.length) fx('silly');
  say(v.winners.length ? `${v.title}: ${names(v.winners)}!` : 'Not one vote. That award goes in the bin.');
  for (const p of G.players) setView(p, bigView(v.winners.includes(p.id) ? 'YOU WON IT!' : 'VOTES ARE IN'));
  touch(); await hold(3200);
  G.vote = null;
}
async function groupPhoto() {
  G.silly.stage = 'photo';
  const ranked = G.players.slice().sort((a, b) => placeOf(a) - placeOf(b));
  G.photo = { people: shuffle(ranked).map((p) => ({ name: p.name, char: p.char, hat: funHat(p), shiny: !!(p.fun && p.fun.shiny), egg: !!p.egg })), seed: rand(100000), t0: gnow(), when: new Date().toLocaleDateString() };
  for (const p of G.players) setView(p, bigView('SAY SOUP!', 'Group photo on the TV'));
  say('Everybody squeeze in. Group photo.'); touch();
  await hold(3300); sfx('draw'); // the click
  await hold(2600);
}

// The TV side of the fun events (fun.js, game.js): the instant replay and the blooper reel, the commercial break,
// the weather, the live audience and the fans, the cameo runs, the commentary booth, Hosto in the warm-up,
// and the end of every show (silly awards, the players' own awards, the group photo).
import { ctx, W, H, t, S, INK, PAPER, CREAM, hash, wobRect, fillStroke, txt, txtFit, wobText, wrap, quiet, panel, setFrame, drawBlob, drawHosto, drawZimblort, playerById, charById } from './draw.js?v=12250541';
import { ease, seg } from './fx.js?v=12250541';
import * as A from './audio.js?v=12250541';
import * as Game from './game.js?v=12250541';
import { drawMg } from './tv_mg.js?v=12250541';
import { drawSet, setOf, OX } from './scenes.js?v=12250541';
import { drawGhost } from './tv_board.js?v=12250541';
import { drawCarl, drawIntern, drawZamblort, drawBooth, fanBlob, drawPhoto, star } from './fun_draw.js?v=12250541';
import { ADS, BOOTH } from './content.js?v=12250541';
import { CREDIT_ROWS } from './credits.js?v=12250541';

const F = () => (S && S.fun) || {};
const gsec = (at) => (Game.gnow() - at) / Game.SPEED / 1000; // seconds of game time since `at`

// ---------------------------------------------------------------- the recorder
// The TV keeps the last few seconds of every minigame, about 20 frames a second, as copies of what it draws from.
// At FINISH it keeps the end as the winning clip. When someone goes out first it keeps that moment as the roast clip.
// Clips go on the night's reel for the bloopers. A game whose state cannot be copied just has no clips.
const REC = { key: null, ring: [], win: null, roast: null, failed: false, lastAt: 0, reel: [] };
const STEP = 50, KEEP = 4000;
function keepClip(c) { if (!c || c.frames.length < 3) return; c.frames = c.frames.filter((_, i) => i % 2 === 0); REC.reel.push(c); if (REC.reel.length > 10) REC.reel.splice(REC.reel.findIndex((x) => x.kind === 'win'), 1); }
export function recordMg() {
  if (!S) return;
  if (S.phase === 'intro' && REC.reel.length) REC.reel = []; // a new show, a new reel
  const m = S.mg;
  if (!m || !['mg', 'mg_replay', 'mg_results'].includes(S.phase)) return;
  const key = m.id + ':' + m.cutAt;
  if (REC.key !== key) { keepClip(REC.win); keepClip(REC.roast); Object.assign(REC, { key, ring: [], win: null, roast: null, failed: false, lastAt: 0 }); }
  if (S.phase !== 'mg' || m.practice || m.countdown != null || REC.failed || m.free) return;
  const now = Game.gnow(), sp = Game.SPEED;
  const meta = { id: m.id, name: m.name, turn: S.turn };
  if (!m.finished) {
    if (now - REC.lastAt >= STEP * sp) {
      REC.lastAt = now;
      // A crash cam or kill cam is a replay already. Every frame here is its own copy, so it would start over on each one and show only static.
      try { REC.ring.push({ at: now, mg: structuredClone(m.data && m.data.cam ? { ...m, data: { ...m.data, cam: null } } : m), players: S.players }); } catch (e) { REC.failed = true; REC.ring = []; return; }
      while (REC.ring.length && now - REC.ring[0].at > KEEP * sp) REC.ring.shift();
    }
    if (m.firstOut && !REC.roast && now >= m.firstOut.at + 900 * sp) REC.roast = { kind: 'roast', pid: m.firstOut.pid, ...meta, frames: REC.ring.filter((f) => f.at >= m.firstOut.at - 2200 * sp) };
  } else if (!REC.win && REC.ring.length) {
    REC.win = { kind: 'win', ...meta, frames: REC.ring.filter((f) => f.at >= now - 3000 * sp) };
    if (m.firstOut && !REC.roast) REC.roast = { kind: 'roast', pid: m.firstOut.pid, ...meta, frames: REC.ring.filter((f) => f.at >= m.firstOut.at - 2200 * sp) };
  }
}
if (new URLSearchParams(location.search).has('local')) window.__rec = () => ({ reelOn: REEL.on, reelDone: REEL.done, ring: REC.ring.length, win: REC.win && REC.win.frames.length, roast: REC.roast && REC.roast.frames.length, failed: REC.failed, cams: [REC.win, REC.roast].reduce((n, c) => n + (c ? c.frames.filter((f) => f.mg.data && f.mg.data.cam).length : 0), 0), reel: REC.reel.length }); // test bench only
export function hasClip(kind) { const c = kind === 'roast' ? REC.roast : REC.win; return !!c && c.frames.length >= 3; }
// One frame of a clip, drawn as the minigame was drawn then: its own state, its own clock.
function playFrame(f) {
  const real = S, now = t;
  setFrame(now, { ...real, phase: 'mg', mg: f.mg, players: f.players });
  Game.setClock(f.at);
  try { quiet(() => { drawSet(setOf(f.mg.id), 0.2); ctx.save(); ctx.translate(OX, 0); drawMg(); ctx.restore(); }); } catch (e) { /* a game that does not like its own past: skip the frame */ }
  finally { Game.setClock(null); setFrame(now, real); }
}
const frameAt = (c, k) => c.frames[Math.min(c.frames.length - 1, Math.max(0, Math.floor(k * (c.frames.length - 1))))];

// Hosto's telestrator: yellow circles, arrows and an X drawn over the replay, a stroke at a time.
function doodles(age, seed) {
  ctx.save(); ctx.strokeStyle = '#ffe600'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 6;
  const cx = 360 + hash(seed, 1) * 560, cy = 220 + hash(seed, 2) * 240, r = 70 + hash(seed, 3) * 40;
  const k1 = seg(age, 0.8, 1.6); if (k1 > 0) { ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.8, -0.2, 0, Math.PI * 2 * k1 * 1.08); ctx.stroke(); }
  const k2 = seg(age, 2.0, 2.6); if (k2 > 0) { const ax = cx + r + 170, ay = cy - 120; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + (cx + r * 0.8 - ax) * k2, ay + (cy - r * 0.5 - ay) * k2); ctx.stroke(); if (k2 >= 1) { ctx.beginPath(); ctx.moveTo(cx + r * 0.8 + 30, cy - r * 0.5 - 2); ctx.lineTo(cx + r * 0.8, cy - r * 0.5); ctx.lineTo(cx + r * 0.8 + 6, cy - r * 0.5 - 30); ctx.stroke(); } }
  const k3 = seg(age, 3.4, 3.9); if (k3 > 0) { const x = 250 + hash(seed, 4) * 300, y = 380 + hash(seed, 5) * 120; ctx.beginPath(); ctx.moveTo(x - 30, y - 30); ctx.lineTo(x - 30 + 60 * Math.min(1, k3 * 2), y - 30 + 60 * Math.min(1, k3 * 2)); if (k3 > 0.5) { const q = (k3 - 0.5) * 2; ctx.moveTo(x + 30, y - 30); ctx.lineTo(x + 30 - 60 * q, y - 30 + 60 * q); } ctx.stroke(); }
  ctx.restore();
}
function filmLook(alpha = 1) {
  ctx.save(); ctx.globalAlpha = 0.12 * alpha; ctx.fillStyle = '#000'; for (let y = (t * 40) % 4; y < H; y += 4) ctx.fillRect(0, y, W, 1.5); ctx.restore();
  const g = ctx.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 820); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.55 * alpha})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
// The instant replay: the clip at a crawl, then held on its last frame.
export function drawReplay() {
  const r = S.mg && S.mg.replay; if (!r) return false;
  const c = r.kind === 'roast' ? REC.roast : REC.win; if (!c) return false;
  const age = gsec(r.t0), k = Math.min(1, age / 6.2);
  playFrame(frameAt(c, k));
  filmLook();
  doodles(age, c.frames.length + (r.kind === 'roast' ? 7 : 3));
  quiet(() => {
    panel(26, 24, 330, 54, '#1c1428', 11);
    ctx.beginPath(); ctx.arc(54, 51, 10, 0, 7); ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ff3a3a' : '#6a1a1a'; ctx.fill();
    txt('INSTANT REPLAY', 74, 52, 24, '#fff4d6');
    txt(k < 1 ? 'SLOW MO' : 'PAUSED', 1250, 52, 20, '#ffe600', 'right', 4);
    const p = playerById(r.pid);
    if (p) {
      const bk = ease.outBack(seg(age, 0.3, 0.7)); ctx.save(); ctx.translate(1140, 560); ctx.scale(bk, bk);
      wobRect(-110, -150, 220, 190, 12, 2); fillStroke(PAPER, 5);
      drawBlob(0, 0, 110, p.char, { hop: r.kind === 'win', mood: r.kind === 'roast' ? 'sad' : undefined });
      txtFit(p.name, 0, 22, 196, 22, INK, 'center');
      ctx.restore();
      if (r.kind === 'roast' && age > 1.2) { ctx.save(); ctx.translate(1140, 470); ctx.rotate(-0.25); const s = ease.outBack(seg(age, 1.2, 1.5)); ctx.scale(s, s); wobRect(-104, -26, 208, 52, 13, 2); fillStroke('rgba(255,255,255,0)', 6, '#d9463b'); txt('OUT FIRST', 0, 2, 30, '#d9463b', 'center'); ctx.restore(); }
      if (r.kind === 'win' && age > 1.2) { const s = ease.outBack(seg(age, 1.2, 1.5)); ctx.save(); ctx.translate(1140, 380); ctx.scale(s, s); star(0, 0, 40, '#f0c22a'); ctx.restore(); }
    }
  });
  return true;
}

// ---------------------------------------------------------------- the blooper reel
// After the final results have been up a while, the credits roll over the night's clips and dumb moments.
const REEL = { at: 0, on: false, done: false, shownFor: null };
export function reelReset() { REEL.at = 0; REEL.on = false; REEL.done = false; }
export function reelSkip() { if (REEL.on) { REEL.on = false; REEL.done = true; return true; } return false; }
export function reelOn() { return REEL.on; }
export function stepReel(endAge) {
  if (REEL.done || REEL.on || endAge < 16) return;
  keepClip(REC.win); keepClip(REC.roast); REC.win = REC.roast = null; REC.key = null;
  if (!REC.reel.length && !(S.fun && S.fun.bloops && S.fun.bloops.length)) { REEL.done = true; return; }
  REEL.on = true; REEL.at = performance.now() / 1000; A.crowd('laugh');
}
function reelItems() {
  const clips = REC.reel.filter((c) => c.kind === 'roast').concat(REC.reel.filter((c) => c.kind === 'win')).slice(0, 4);
  const cards = ((S.fun && S.fun.bloops) || []).filter((b) => !b.clip).slice(-3);
  const items = []; clips.forEach((c, i) => { items.push({ clip: c }); if (cards[i]) items.push({ card: cards[i] }); });
  for (const c of cards.slice(clips.length)) items.push({ card: c });
  return items;
}
export function drawReel() {
  const items = reelItems(), each = 5.2, age = performance.now() / 1000 - REEL.at, total = items.length * each + 2;
  if (!items.length || age > total) { REEL.on = false; REEL.done = true; return; }
  ctx.fillStyle = '#0c0812'; ctx.fillRect(0, 0, W, H);
  // film strip edges
  ctx.fillStyle = '#1e1628'; ctx.fillRect(0, 0, W, 30); ctx.fillRect(0, H - 30, W, 30);
  ctx.fillStyle = '#0c0812'; for (let x = -((age * 120) % 40); x < W; x += 40) { ctx.fillRect(x + 10, 8, 18, 14); ctx.fillRect(x + 10, H - 22, 18, 14); }
  const i = Math.min(items.length - 1, Math.floor(age / each)), it = items[i], a = age - i * each;
  const bx = 40, by = 70, bw = 820, bh = 461, sc = bw / W;
  quiet(() => { wobRect(bx - 8, by - 8, bw + 16, bh + 16, 20, 2); fillStroke('#2a2036', 5); });
  ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
  if (it.clip) { ctx.translate(bx, by); ctx.scale(sc, sc); playFrame(frameAt(it.clip, Math.min(1, a / (each * 0.85)))); filmLook(0.8); }
  else { ctx.fillStyle = '#2a1b52'; ctx.fillRect(bx, by, bw, bh); const p = playerById(it.card.pid); quiet(() => { if (p) drawBlob(bx + bw / 2, by + bh * 0.72, 150, p.char, { mood: 'sad' }); }); }
  ctx.restore();
  const cap = it.clip ? (it.clip.kind === 'roast' ? `${(playerById(it.clip.pid) || {}).name || 'Someone'} went out first in ${it.clip.name}.` : `The end of ${it.clip.name}.`) : it.card.text;
  const turn = it.clip ? it.clip.turn : it.card.turn;
  txt(turn ? `TURN ${turn}` : '', bx, by + bh + 34, 18, '#cdb8ee');
  txtFit(cap, bx, by + bh + 68, bw, 24, '#fff4d6');
  wobText('BLOOPERS', bx + bw / 2, 48, 36, '#ffe08a', 7);
  // the credits roll up the right side
  ctx.save(); ctx.beginPath(); ctx.rect(890, 40, 370, H - 80); ctx.clip();
  let y = H - 40 - (age / total) * 1100;
  quiet(() => {
    txt('BOARDOM', 1075, y, 34, '#ffe08a', 'center', 5); y += 54;
    for (const [h, body] of CREDIT_ROWS) { txt(h, 1075, y, 15, '#b48ae8', 'center'); y += 24; for (const l of wrap(body, 330, 15)) { txt(l, 1075, y, 15, '#fff4d6', 'center'); y += 20; } y += 18; }
    txt('THANKS FOR PLAYING', 1075, y + 20, 22, '#ffe08a', 'center', 4);
  });
  ctx.restore();
  txt('ANY BUTTON: SKIP', 24, H - 15, 12, 'rgba(255,244,214,.6)', 'left');
  return true;
}

// ---------------------------------------------------------------- the commercial break
const adOf = (id) => ADS.find((a) => a.id === id) || ADS[0];
let lastAd = null;
export function drawAd() {
  const ad = F().ad; if (!ad) { lastAd = null; return false; }
  const a = adOf(ad.id), age = gsec(ad.t0);
  if (lastAd !== ad.t0) { lastAd = ad.t0; A.play('fanfare'); }
  const bg = { lawyer: ['#1f2b4a', '#2c3f6a'], catering: ['#7a2a1e', '#b8452a'], laundry: ['#1e5a5a', '#2f8f8a'], tax: ['#2a2238', '#4a3a66'] }[a.id];
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W * 0.7, H * 0.55); ctx.rotate(t * 0.2); ctx.fillStyle = 'rgba(255,255,255,.05)';
  for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 900, i * Math.PI / 6, (i + 0.5) * Math.PI / 6); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  quiet(() => {
    const k = ease.outBack(seg(age, 0.1, 0.5));
    ctx.save(); ctx.translate(430, 200); ctx.scale(k, k); ctx.rotate(-0.04); wobText(a.head, 0, 0, a.head.length > 14 ? 62 : 78, '#ffe08a', 10, 3, 760); ctx.restore();
    if (age > 0.9) txtFit(a.sub, 430, 300, 760, 32, '#fff4d6', 'center', 5);
    if (age > 1.6) { const s = 1 + 0.06 * Math.sin(t * 6); ctx.save(); ctx.translate(430, 420); ctx.scale(s, s); ctx.rotate(0.05); wobRect(-180, -36, 360, 72, 30, 2); fillStroke('#d9463b', 5); txtFit(a.tag, 0, 2, 330, 34, '#fff', 'center'); ctx.restore(); }
    const x = 1000, y = 560, bob = Math.sin(t * 3) * 6;
    if (a.id === 'lawyer') { wobRect(x - 170, y - 60, 340, 70, 31, 2); fillStroke('#5a3a22', 5); drawZimblort(x, y - 60 + bob, 190); wobRect(x - 12, y - 160, 24, 70, 32, 1); fillStroke('#d9463b', 3); }
    else if (a.id === 'catering') { drawCarl(x, y + bob, 220, age % 2 < 1); wobRect(x - 240, y - 100, 120, 90, 33, 2); fillStroke('#c9c9d6', 5); ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - 200 + i * 20, y - 120 - ((t * 40 + i * 15) % 50), 8, 0, 7); ctx.fill(); } }
    else if (a.id === 'laundry') { wobRect(x - 130, y - 260, 260, 270, 34, 2); fillStroke('#e8e8f0', 5); ctx.beginPath(); ctx.arc(x, y - 110, 85, 0, 7); fillStroke('#7fd1ff', 6); for (let i = 0; i < 6; i++) { const an = t * 6 + i; ctx.beginPath(); ctx.arc(x + Math.cos(an) * 45, y - 110 + Math.sin(an) * 45, 14, 0, 7); fillStroke('#f0c22a', 3); } }
    else { drawGhost(x, y + bob, 220, { open: 0.3 + 0.2 * Math.sin(t * 8) }); wobRect(x + 70, y - 160, 70, 100, 35, 1); fillStroke('#c9c9d6', 4); for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { wobRect(x + 82 + c * 26, y - 120 + r * 20, 20, 14, 36 + r * 2 + c, 0.5); fillStroke(PAPER, 2); } }
    panel(24, 22, 96, 40, '#ffe08a', 37); txt('AD', 72, 43, 22, INK, 'center');
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(0, H - 8, W, 8); ctx.fillStyle = '#ffe08a'; ctx.fillRect(0, H - 8, W * Math.min(1, age / 10), 8);
    txt('ANY BUTTON: SKIP', W - 24, H - 26, 14, 'rgba(255,244,214,.7)', 'right');
  });
  return true;
}

// ---------------------------------------------------------------- weather over the board
const drops = [];
export function splash(x, y) { if (F().weather !== 'rain') return; for (let i = 0; i < 8; i++) drops.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -80 - Math.random() * 120, age: 0 }); }
export function drawWeather(dt) {
  const w = F().weather; if (!w) return;
  quiet(() => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 925, 596); ctx.clip();
    if (w === 'rain') {
      ctx.fillStyle = 'rgba(20,30,60,.16)'; ctx.fillRect(0, 0, 925, 596);
      ctx.strokeStyle = 'rgba(190,215,255,.55)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < 90; i++) { const x = (hash(i, 1) * 1100 + t * 260) % 1100 - 100, y = (hash(i, 2) * 700 + t * 900) % 700 - 60; ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22); }
      ctx.stroke();
    } else if (w === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath();
      for (let i = 0; i < 80; i++) { const sp = 30 + hash(i, 3) * 50, x = (hash(i, 1) * 960 + Math.sin(t + i) * 20) % 960, y = (hash(i, 2) * 660 + t * sp) % 660 - 30, r = 2 + hash(i, 4) * 3; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }
      ctx.fill();
    } else if (w === 'wind') {
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = 0; i < 14; i++) { const x = (hash(i, 1) * 1300 + t * 700) % 1300 - 200, y = hash(i, 2) * 560 + Math.sin(t * 2 + i) * 10; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 50, y - 8, x + 110, y); }
      ctx.stroke(); ctx.lineCap = 'butt';
      for (let i = 0; i < 8; i++) { const x = (hash(i, 5) * 1100 + t * 420) % 1100 - 80, y = (hash(i, 6) * 560 + Math.sin(t * 3 + i) * 40), r = t * 6 + i; ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(0, 0, 10, 5, 0, 0, 7); fillStroke(i % 2 ? '#c97a2a' : '#8fd14a', 2); ctx.restore(); }
    }
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.age += dt; if (d.age > 0.5) { drops.splice(i, 1); continue; } d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 600 * dt; ctx.fillStyle = `rgba(190,215,255,${1 - d.age * 2})`; ctx.beginPath(); ctx.arc(d.x, d.y, 3, 0, 7); ctx.fill(); }
    ctx.restore();
  });
}

// ---------------------------------------------------------------- the live audience and the fans
// A row of blob fans along the front of the board. With no audience tonight, only the fans with signs are there.
const CROWD_CHARS = ['gloob', 'toast', 'plinky', 'soupman', 'doux', 'wobbles', 'grub', 'blortjr'];
let cheerAt = -9;
export function audienceReact() { cheerAt = t; }
export function drawAudience() {
  const fans = S.players.filter((p) => p.fan), full = F().audience;
  if (!fans.length && !full) return;
  const hop = t - cheerAt < 1.6;
  quiet(() => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 925, 600); ctx.clip();
    if (full) {
      ctx.fillStyle = 'rgba(20,8,30,.5)'; ctx.fillRect(0, 548, 925, 60);
      for (let i = 0; i < 17; i++) { const x = 30 + i * 54 + (i % 2) * 10, c = CROWD_CHARS[(i * 5) % 8]; fanBlob(x, 606 + (i % 2) * 6, 46, c, { hop: hop && hash(i, Math.floor(cheerAt)) > 0.2, alpha: 0.75 }); }
    }
    // Fans stand in from the two corners, away from the middle: one fan under GO with a name card read as
    // the turn banner all night in AI playtest 1. The card says GO NAME! so it reads as a sign.
    fans.forEach((p, i) => {
      const x = i % 2 ? 870 - ((i - 1) / 2) * 110 : 55 + (i / 2) * 110, cur = S.players[S.cur], mine = cur && cur.id === p.id && S.phase === 'board';
      fanBlob(x, 600, 46, CROWD_CHARS[(CROWD_CHARS.indexOf(p.char) + 3) % 8], { hop: hop || mine, sign: `GO ${p.name}!`, color: charById(p.char).color, tilt: i % 2 ? 0.1 : -0.1, alpha: 0.85, clamp: [0, 925] });
    });
    ctx.restore();
  });
}

// ---------------------------------------------------------------- cameo runs across the board
let lastCameo = 0;
export function drawCameo() {
  const c = F().cameo; if (!c) return;
  const age = gsec(c.t0); if (age > 6) return;
  if (lastCameo !== c.id) { lastCameo = c.id; if (c.kind === 'truck') { A.play('honk'); setTimeout(() => A.play('honk'), 1600); } else { A.play('whoosh'); setTimeout(() => A.play('whistle'), 900); } }
  quiet(() => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 925, 596); ctx.clip();
    if (c.kind === 'intern') {
      const x = -80 + age * 220, y = 470;
      drawIntern(x, y, 90, { walk: true, wave: true });
      const gx = x - 170 + Math.min(1, age) * 20; drawBlob(gx, y, 80, 'nobody', { walk: true, hat: 'none' }); // Security, right behind him
      ctx.save(); ctx.translate(gx, y - 86); wobRect(-30, -12, 60, 16, 41, 1); fillStroke('#2a2a44', 3); wobRect(-36, 2, 72, 8, 42, 1); fillStroke('#2a2a44', 3); ctx.restore();
    } else {
      const x = 1040 - age * 230, y = 480;
      ctx.save(); ctx.translate(x, y + Math.sin(t * 20) * 2);
      wobRect(-120, -110, 220, 100, 43, 2); fillStroke('#fff4d6', 5); wobRect(100, -80, 60, 70, 44, 2); fillStroke('#e8553a', 5);
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-120 + i * 37, -110); ctx.lineTo(-120 + (i + 1) * 37, -110); ctx.lineTo(-102 + i * 37, -88); ctx.closePath(); fillStroke(i % 2 ? '#d9463b' : PAPER, 3); }
      txtFit("CARL'S", -10, -50, 180, 26, '#d9463b', 'center');
      for (const wx of [-80, 110]) { ctx.beginPath(); ctx.arc(wx, -8, 20, 0, 7); fillStroke('#2a2a33', 5); ctx.beginPath(); ctx.arc(wx, -8, 7, 0, 7); fillStroke('#c9c9d6', 3); }
      ctx.restore();
    }
    ctx.restore();
  });
}

// ---------------------------------------------------------------- the commentary booth and Hosto's warm-up
let boothLine = '', boothAt = -99;
// hostTalking: the host's caption is up. Zimblort's line goes in the caption row, so he waits for a gap: up at 618 it sat
// on top of every minigame's score strip.
export function drawBoothCorner(hostTalking) {
  const mf = F().mg; if (!mf || !mf.booth || S.phase !== 'mg') return false;
  quiet(() => drawBooth(1150, 712, 120, 110));
  if (hostTalking) { if (t - boothAt < 3.2) boothAt = t - 3.2; return true; }
  if (t - boothAt > 6.5) { const ps = S.players; boothAt = t; boothLine = BOOTH[Math.floor(Math.random() * BOOTH.length)].replace('{name}', ps.length ? ps[Math.floor(Math.random() * ps.length)].name : 'that one'); A.blip('zim', 'z', false); }
  if (t - boothAt < 3.2) quiet(() => { font15(); const w = Math.min(600, ctx.measureText(boothLine).width + 30); wobRect(1080 - w, 666, w, 40, 50, 2); fillStroke(PAPER, 3); ctx.beginPath(); ctx.moveTo(1078, 678); ctx.lineTo(1100, 684); ctx.lineTo(1078, 692); fillStroke(PAPER, 0); txtFit(boothLine, 1080 - w + 15, 687, w - 30, 16, INK); });
  return true;
}
function font15() { ctx.font = '16px VCR, monospace'; }
export function drawPracticeHosto() {
  const mf = F().mg; if (!mf || !mf.practice || S.phase !== 'mg_intro') return;
  quiet(() => {
    const x = 660, y = 62, sh = Math.sin(t * 9) * 3; // up by the title, playing along on his own phone
    drawHosto(x + sh, y, 30, false);
    ctx.save(); ctx.translate(x - 22 + sh, y + 6); ctx.rotate(-0.3 + Math.sin(t * 7) * 0.2); wobRect(-8, -13, 16, 26, 51, 1); fillStroke('#2a2a33', 2); wobRect(-6, -10, 12, 18, 52, 0.5); fillStroke('#7fd1ff', 1.5); ctx.restore();
    wobRect(x + 34, y - 16, 118, 32, 53, 1.5); fillStroke(PAPER, 3); txt('HOSTO  0', x + 93, y, 17, '#d9463b', 'center');
  });
}

// ---------------------------------------------------------------- the end of every show
// Silly awards, the players' own awards (with a vote), and the group photo. Drawn over the board.
let photoClicked = null;
export function drawSilly() {
  const f = F(), si = f.silly; if (!si) return;
  ctx.fillStyle = 'rgba(20,8,30,.62)'; ctx.fillRect(0, 0, 925, 596);
  if (si.stage === 'silly') {
    const list = si.list || [], n = Math.max(1, list.length), rh = 130, ph = 100 + n * rh, py = 300 - ph / 2;
    panel(60, py, 800, ph, PAPER, 61);
    wobText('SILLY AWARDS', 460, py + 50, 44, '#8a5bd1', 8);
    list.forEach((a, i) => {
      const y = py + 120 + i * rh;
      txt(a.title, 100, y, 28, '#d9463b'); txt(a.desc, 100, y + 32, 18, '#8e4a24');
      const ws = a.winners.map(playerById).filter(Boolean), gap = Math.min(64, 300 / Math.max(1, ws.length));
      quiet(() => ws.forEach((p, k) => drawBlob(560 + k * gap, y + 30, 50, p.char, { hop: true })));
      txtFit(ws.map((p) => p.name).join(' & '), 540, y + 56, 300, 18, INK);
    });
  } else if (si.stage === 'vote' && f.vote) {
    const v = f.vote;
    panel(60, 70, 800, 460, PAPER, 62);
    txt('THE AUDIENCE AWARD', 460, 108, 22, '#8a5bd1', 'center');
    txtFit(`"${v.title}"`, 460, 170, 740, 44, '#d9463b', 'center');
    txt(`written by ${v.by}`, 460, 214, 18, '#8e4a24', 'center');
    if (v.open) {
      const left = Math.max(0, v.dur / 1000 - gsec(v.t0));
      txt('VOTE ON YOUR PHONE', 460, 290, 30, INK, 'center');
      txt(`${v.n} of ${v.of} voted`, 460, 336, 22, '#4a6fd1', 'center');
      wobRect(160, 380, 600, 22, 63, 1); fillStroke('#eadcc4', 3); wobRect(160, 380, 600 * (left / (v.dur / 1000)), 22, 64, 1); fillStroke('#d9463b', 3);
    } else {
      const ws = (v.winners || []).map(playerById).filter(Boolean);
      if (!ws.length) txt('Nobody voted.', 460, 330, 30, INK, 'center');
      const gap = Math.min(150, 600 / Math.max(1, ws.length));
      quiet(() => ws.forEach((p, k) => drawBlob(460 + (k - (ws.length - 1) / 2) * gap, 400, 96, p.char, { hop: true })));
      txtFit(ws.map((p) => `${p.name} (${(v.counts || {})[p.id] || 0})`).join('  '), 460, 460, 740, 26, INK, 'center');
    }
  } else if (si.stage === 'photo' && f.photo) {
    const age = gsec(f.photo.t0), CLICK = 3.3;
    if (age < CLICK) {
      quiet(() => drawPhoto(ctx, 112, 60, 700, 394, f.photo, { live: true }));
      const n = Math.ceil(CLICK - age); if (n <= 3) wobText(String(n), 462, 300, 160, '#fff4d6', 12);
      photoClicked = null;
    } else {
      if (photoClicked !== f.photo.t0) { photoClicked = f.photo.t0; A.play('draw'); }
      const k = ease.outBack(seg(age, CLICK + 0.15, CLICK + 0.7)), fl = 1 - seg(age, CLICK, CLICK + 0.4);
      ctx.save(); ctx.translate(462, 300); ctx.rotate(-0.04 * k); ctx.scale(0.86 + 0.14 * (1 - k) + 0.0001, 0.86 + 0.14 * (1 - k)); ctx.translate(-462, -300);
      quiet(() => { wobRect(92, 40, 740, 500, 65, 2); fillStroke('#fffaf0', 5); drawPhoto(ctx, 112, 60, 700, 394, f.photo, {}); txt(`BOARDOM  ${f.photo.when}`, 462, 500, 26, INK, 'center'); });
      ctx.restore();
      if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${fl})`; ctx.fillRect(0, 0, W, H); }
      if (age > CLICK + 0.8) txt('Saved on every phone', 462, 580, 18, '#fff4d6', 'center', 4);
    }
  }
}

// ---------------------------------------------------------------- who is talking
export function drawSpeaker(who, x, y, s, talking) {
  if (who === 'carl') drawCarl(x, y + s * 0.9, s * 1.5, talking);
  else if (who === 'zam') drawZamblort(x, y + s * 0.92, s * 1.85);
  else drawHosto(x, y, s, talking);
}
void CREAM;

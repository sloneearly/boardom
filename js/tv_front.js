// The front of the show, before any room is used: the power button, the opening and the main menu.
//   gate     a dark living room with the TV off. Any button turns it on (and lets the browser play sound)
//   opening  about 22 seconds. Blobs bored on a couch, Hosto bursts out of the TV and drags them into his show.
//            They land on the Strip, the Golden Soup comes down, the logo slams in. Any button skips it
//   menu     Hosto's lot at night. Four places, each with its own host, like Mario Party 4's rooms and 8's tents:
//            the Main Stage (a show), the Rehearsal Hall (free play), the Booth (options), the Back Alley (extras)
// The room and its code exist the whole time (game.js opens it as the page loads). The menu decides what it is for.
import { ctx, W, H, t, S, INK, PAPER, CREAM, hash, wobRect, wobPath, fillStroke, txt, txtFit, quiet, font, panel, drawBlob, drawHosto, drawSoup, drawZimblort } from './draw.js?v=12091540';
import { ease, seg, burst, shake, flash, drawDie, curtain, drawParticles } from './fx.js?v=12091540';
import * as A from './audio.js?v=12091540';
import * as Game from './game.js?v=12091540';
import { drawGhost } from './tv_board.js?v=12091540';

const FRONT_KEY = 'boardom_front';
export const prefs = { opening: true };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(FRONT_KEY)) || {}); } catch (e) { /* defaults */ }
const savePrefs = () => { try { localStorage.setItem(FRONT_KEY, JSON.stringify(prefs)); } catch (e) { /* private mode */ } };

// kind: 'gate' | 'opening' | 'menu' | null (null = the room is on screen)
const F = { kind: null, age: 0, was: -1, sel: 0, panel: null, row: 0, hover: -1, leaving: 0, then: null, skipped: false, said: 0, menuAge: 0 };
let hooks = { start() {}, credits() {}, keys() {} };
export const frontOn = () => F.kind !== null;
export const frontKind = () => F.kind;
// kind null: the TV starts in the room (a refresh), but the menu is still there behind ESC.
export function initFront(kind, h) { hooks = { ...hooks, ...h }; F.kind = kind; F.age = 0; F.was = -1; F.menuAge = 0; if (kind === 'menu') A.music('title'); }
// Back to the menu from the lobby. The room stays open and everyone in it stays in.
export function toMenu(mode) {
  if (F.kind) return;
  F.sel = mode === 'free' ? 1 : 0; F.selAt = 0; F.said = 0; // the place you came out of is the one picked
  curtain(true); A.play('back');
  setTimeout(() => { F.kind = 'menu'; F.panel = null; F.menuAge = 0; F.skipped = true; curtain(false); }, 650);
}
export const frontMusic = () => (F.kind === 'menu' || (F.kind === 'opening' && F.age >= T.tunnel) ? 'title' : null);

// ---------------------------------------------------------------- the timeline of the opening (seconds)
const T = { room: 0, close: 3.4, grab: 7.2, tunnel: 11.4, strip: 14.0, leap: 18.0, logo: 18.5, end: 22.2 };
const COUCH = ['gloob', 'toast', 'plinky', 'soupman'];
const CAST = [...COUCH, 'grub'];
const TVX = 1040, TVY = 372, TVW = 300, TVH = 236; // the TV in the wide shot: centre of the screen and its size

// ---------------------------------------------------------------- input
const NAV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export function frontInput(btn) {
  if (F.kind === 'gate') { begin(); return true; }
  if (F.kind === 'opening') { if (F.age > 1) skip(); return true; } // not in the first second: a double tap on the power button should not skip it
  if (F.kind !== 'menu' || F.leaving) return F.kind === 'menu';
  if (F.panel) return panelInput(btn);
  if (btn === 'left' || btn === 'up') move(-1);
  else if (btn === 'right' || btn === 'down') move(1);
  else if (btn === 'ok') choose(F.sel);
  return true;
}
function move(d) { F.sel = (F.sel + d + PLACES.length) % PLACES.length; F.selAt = F.menuAge; F.said = 0; A.play('pick'); }
function begin() {
  A.unlock();
  if (!prefs.opening) { F.kind = 'menu'; F.menuAge = 0; F.skipped = true; A.music('title'); A.play('zap'); return; }
  F.kind = 'opening'; F.age = 0; F.was = -1; A.preload('title');
}
function skip() {
  F.kind = 'menu'; F.menuAge = 0; F.skipped = true; F.said = 0;
  flash('#fff', 0.5, 0.25); A.play('swish'); A.music('title');
}
function choose(i) {
  const p = PLACES[i]; A.play('join');
  if (p.id === 'show' || p.id === 'free') {
    F.leaving = 1; curtain(true);
    setTimeout(() => { F.kind = null; F.leaving = 0; hooks.start(p.id); curtain(false); }, 700);
  } else { F.panel = p.id; F.row = 0; }
}
// mouse: point at a place to pick it, click to go in. Panels take clicks on their rows.
export function frontPoint(x, y, click) {
  if (F.kind === 'gate' || F.kind === 'opening') { if (click) frontInput('any'); return; }
  if (F.kind !== 'menu' || F.leaving) return;
  if (F.panel) {
    const rows = panelRows(), i = rows.findIndex((r) => r.y0 <= y && y < r.y1 && x > PX - 30 && x < PX + PW + 30);
    if (i >= 0 && i !== F.row && !click) { F.row = i; A.play('pick'); }
    if (i >= 0 && click) { F.row = i; panelInput(rows[i].opts ? 'right' : 'ok'); }
    return;
  }
  const i = PLACES.findIndex((p, k) => Math.abs(x - placeX(k)) < 140 && y > 160 && y < 620);
  if (i >= 0 && i !== F.sel) { F.sel = i; F.selAt = F.menuAge; F.said = 0; A.play('pick'); }
  if (i >= 0 && click) choose(i);
}

// ---------------------------------------------------------------- shared drawing bits
const lerp = (a, b, k) => a + (b - a) * k;
function hand(x, y, s, rot = 0, grip = 0) { // Hosto's floating glove. grip 0..1 curls the fingers in
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  wobPath(0, 0, s, s * (1 - grip * 0.18), 501, 0.07, 14); fillStroke(PAPER, Math.max(3, s * 0.12));
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, s * 0.08); ctx.lineCap = 'round';
  for (const d of [-0.35, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(s * 0.15 + grip * s * 0.2, d * s); ctx.lineTo(s * (0.62 - grip * 0.3), d * s * 1.1); ctx.stroke(); }
  ctx.lineCap = 'butt'; ctx.restore();
}
function bubble(x, y, text, n, size = 26) { // a speech bubble that types out n letters of text
  font(size); const w = ctx.measureText(text).width + size * 1.7, h = size * 2.1;
  ctx.save(); ctx.translate(x, y);
  wobRect(-w / 2, -h / 2, w, h, 503, 2); fillStroke(PAPER, 4);
  ctx.beginPath();
  ctx.moveTo(w * 0.2 - 12, h / 2 - 2); ctx.lineTo(w * 0.2 + 18, h / 2 + 24); ctx.lineTo(w * 0.2 + 14, h / 2 - 2);
  fillStroke(PAPER, 0); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  txt(text.slice(0, n), -w / 2 + size * 0.85, 2, size, INK);
  ctx.restore();
}
// typing with talking noises. who = a voice from audio.js
function typed(text, at, a, who) {
  const n = Math.max(0, Math.min(text.length, Math.floor((a - at) / 0.045)));
  if (n > F.said) { for (let i = F.said; i < n; i++) if (i % 2 === 0 || i === text.length - 1) A.blip(who, text[i], i === text.length - 1); F.said = n; }
  return n;
}
function blobAt(x, y, s, cid, o = {}) { // a blob drawn around its middle, so it can spin and stretch
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(o.sx || 1, o.sy || 1);
  drawBlob(0, s * 0.55, s, cid, o); ctx.restore();
}
function chip(x, y, r, color, rot = 0) { // a poker chip seen from the front
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  wobPath(0, 0, r, r, 511, 0.03, 18); fillStroke(color, Math.max(3, r * 0.1));
  ctx.strokeStyle = PAPER; ctx.lineWidth = r * 0.22;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(0, 0, r * 0.82, i * Math.PI / 3, i * Math.PI / 3 + 0.4); ctx.stroke(); }
  wobPath(0, 0, r * 0.55, r * 0.55, 512, 0.05, 14); fillStroke(PAPER, Math.max(2, r * 0.07));
  ctx.restore();
}

// ---------------------------------------------------------------- the living room
function livingRoom(a, light, lightA) {
  // wallpaper
  ctx.fillStyle = '#2f5163'; ctx.fillRect(0, 0, W, 520);
  ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < W; x += 72) ctx.fillRect(x, 0, 30, 520);
  // window with the moon
  wobRect(70, 70, 230, 250, 521, 3); fillStroke('#14243a', 6);
  ctx.save(); wobRect(70, 70, 230, 250, 521, 3); ctx.clip();
  wobPath(230, 140, 34, 34, 522, 0.05, 14); fillStroke('#fff3c4', 3);
  for (let i = 0; i < 9; i++) { ctx.fillStyle = '#fff3c4'; ctx.fillRect(90 + hash(i, 1) * 190, 90 + hash(i, 2) * 200, 3, 3); }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(185, 70); ctx.lineTo(185, 320); ctx.moveTo(70, 195); ctx.lineTo(300, 195); ctx.stroke();
  // a framed picture of the Golden Soup over the couch
  wobRect(408, 92, 150, 120, 523, 2); fillStroke('#c98a4a', 6); wobRect(424, 108, 118, 88, 524, 2); fillStroke('#3a5a4a', 3);
  quiet(() => drawSoup(483, 152, 52, false));
  // floor and rug
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(0, 520, W, H - 520);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 3; for (let x = -100; x < W + 100; x += 120) { ctx.beginPath(); ctx.moveTo(x, 522); ctx.lineTo(x - 70, H); ctx.stroke(); }
  ctx.fillStyle = INK; ctx.fillRect(0, 514, W, 8);
  wobPath(560, 640, 330, 54, 525, 0.03, 24); fillStroke('#8a3a3a', 4);
  // floor lamp, off
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(1230, 540); ctx.lineTo(1230, 250); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1190, 250); ctx.lineTo(1270, 250); ctx.lineTo(1250, 190); ctx.lineTo(1210, 190); ctx.closePath(); fillStroke('#c9b087', 5);
  void a; void light; void lightA;
}
function couch(x, y) { // x, y: middle of the seat front
  wobRect(x - 300, y - 210, 600, 140, 531, 3); fillStroke('#b5562f', 5);           // back
  wobRect(x - 300, y - 80, 600, 90, 532, 3); fillStroke('#c96a3a', 5);             // seat
  for (const d of [-1, 1]) { wobRect(x + d * 300 - 46, y - 150, 92, 162, 533 + d, 3); fillStroke('#a94a26', 5); } // arms
  for (const d of [-260, 260]) { ctx.fillStyle = INK; ctx.fillRect(x + d - 10, y + 10, 20, 22); }
}
const SEAT_Y = 446, SEATS = [330, 440, 550, 660];
function lighting(light, a) { // the room goes dark, and the TV throws its colour at the couch
  ctx.fillStyle = 'rgba(6,10,24,.5)'; ctx.fillRect(0, 0, W, H);
  if (!light || a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(TVX, TVY, 40, TVX - 200, TVY + 60, 900);
  g.addColorStop(0, light + Math.round(a * 120).toString(16).padStart(2, '0')); g.addColorStop(1, light + '00');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// The TV set. screen(x, y, w, h) draws the picture. on: 0 = off, 1 = on, between = switching.
function tvSet(cx, cy, sw, sh, on, screen) {
  const bw = sw + 90, bh = sh + 60, x0 = cx - sw / 2 - 30, y0 = cy - sh / 2 - 30;
  // rabbit ears
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx - 70, y0 - 110); ctx.moveTo(cx, y0); ctx.lineTo(cx + 60, y0 - 120); ctx.stroke();
  for (const [ex, ey] of [[cx - 70, y0 - 110], [cx + 60, y0 - 120]]) { ctx.beginPath(); ctx.arc(ex, ey, 7, 0, 7); fillStroke('#c9c9d6', 3); }
  // stand
  ctx.fillStyle = INK; ctx.fillRect(x0 + 30, y0 + bh - 4, 16, 160); ctx.fillRect(x0 + bw - 46, y0 + bh - 4, 16, 160);
  wobRect(x0 - 20, y0 + bh + 60, bw + 40, 26, 541, 2); fillStroke('#6a4426', 4);
  // cabinet
  wobRect(x0, y0, bw, bh, 542, 3); fillStroke('#8a5a32', 6);
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 3; for (let y = y0 + 14; y < y0 + bh - 8; y += 16) { ctx.beginPath(); ctx.moveTo(x0 + 8, y); ctx.lineTo(x0 + bw - 8, y + 2); ctx.stroke(); }
  // knobs
  for (const k of [0, 1]) { ctx.beginPath(); ctx.arc(x0 + bw - 32, y0 + 50 + k * 60, 15, 0, 7); fillStroke('#e0c89a', 4); }
  ctx.beginPath(); ctx.arc(x0 + bw - 32, y0 + bh - 34, 6, 0, 7); ctx.fillStyle = on > 0.5 ? '#7cff6a' : (Math.sin(t * 3) > 0 ? '#ff3a2a' : '#6a1a14'); ctx.fill();
  // the glass
  const sx = cx - sw / 2, sy = cy - sh / 2;
  ctx.save(); wobRect(sx, sy, sw, sh, 543, 2); ctx.fillStyle = '#10161a'; ctx.fill(); ctx.clip();
  if (on > 0) {
    // switching on: a bright line opens into the picture. Switching off is the same, backwards
    const k = Math.min(1, on), open = k < 1 ? ease.outCubic(seg(k, 0.25, 1)) : 1, line = Math.min(1, k * 4);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, Math.max(0.01, open)); ctx.translate(-cx, -cy);
    screen(sx, sy, sw, sh);
    ctx.restore();
    if (k < 1) { ctx.fillStyle = `rgba(255,255,255,${1 - open})`; ctx.fillRect(cx - sw / 2 * line, cy - 3 - sh * open / 2, sw * line, 6 + sh * open); }
    // scan lines and a bit of curve
    ctx.fillStyle = 'rgba(0,0,0,.14)'; for (let y = sy; y < sy + sh; y += 5) ctx.fillRect(sx, y, sw, 2);
    const vg = ctx.createRadialGradient(cx, cy, Math.min(sw, sh) * 0.3, cx, cy, Math.max(sw, sh) * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = vg; ctx.fillRect(sx, sy, sw, sh);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.moveTo(sx + 20, sy + 16); ctx.lineTo(sx + sw * 0.45, sy + 16); ctx.lineTo(sx + 20, sy + sh * 0.6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  wobRect(sx, sy, sw, sh, 543, 2); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
}

// What is on: static, colour bars, the news, or Hosto. Each takes the screen's box.
function staticNoise(x, y, w, h) {
  ctx.fillStyle = '#777'; ctx.fillRect(x, y, w, h);
  const f = Math.floor(t * 30);
  for (let i = 0; i < 260; i++) { const v = hash(i, f) > 0.5 ? '#ddd' : '#333'; ctx.fillStyle = v; ctx.fillRect(x + hash(i, f, 1) * w, y + hash(i, f, 2) * h, 6 + hash(i, f, 3) * 20, 3 + hash(i, f, 4) * 4); }
}
function bars(x, y, w, h) {
  const cols = ['#e6e6e6', '#e6e63a', '#3ae6e6', '#3ae63a', '#e63ae6', '#e63a3a', '#3a3ae6'];
  cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x + i * w / 7, y, w / 7 + 1, h * 0.72); });
  ctx.fillStyle = '#16161e'; ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
  txt('PLEASE STAND BY', x + w / 2, y + h * 0.86, Math.round(h * 0.09), '#e6e6e6', 'center');
}
function news(x, y, w, h) {
  ctx.fillStyle = '#25456e'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 6; i++) ctx.fillRect(x + i * w / 6, y, w / 12, h * 0.7);
  drawBlob(x + w * 0.5, y + h * 0.62, h * 0.42, 'doux', { mood: 'sad' });
  wobRect(x + w * 0.12, y + h * 0.56, w * 0.76, h * 0.2, 551, 2); fillStroke('#c98a4a', 3);
  ctx.fillStyle = '#d9463b'; ctx.fillRect(x, y + h * 0.8, w, h * 0.2);
  txtFit('NOTHING HAPPENED TODAY', x + w / 2, y + h * 0.9, w * 0.9, Math.round(h * 0.08), '#fff4d6', 'center');
}
function hostoShow(x, y, w, h, rise, talking) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#a81f2c'); g.addColorStop(1, '#5c0f18');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(30,0,8,.4)'; ctx.lineWidth = w * 0.03; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x + i * w / 7, y); ctx.quadraticCurveTo(x + i * w / 7 - w * 0.03, y + h / 2, x + i * w / 7, y + h); ctx.stroke(); }
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(x + (i + 0.5) * w / 9, y + h * 0.06, h * 0.025, 0, 7); ctx.fillStyle = (i + Math.floor(t * 4)) % 2 ? '#ffe08a' : '#8a6a3a'; ctx.fill(); }
  drawHosto(x + w * 0.5, y + h * (1.35 - 0.7 * rise), h * 0.5, talking);
}

// ---------------------------------------------------------------- the Strip: Hosto's lot at night
function strip(dim = 0, tower = true) {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#08121f'); g.addColorStop(0.7, '#14283a'); g.addColorStop(1, '#4a2a1e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,244,214,${0.3 + hash(i, 9) * 0.6})`; ctx.fillRect(hash(i, 3) * W, hash(i, 4) * 260, 2, 2); }
  // searchlights
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [bx, sp, ph] of [[230, 0.5, 0], [1050, 0.42, 2]]) {
    const an = -Math.PI / 2 + Math.sin(t * sp + ph) * 0.5;
    ctx.fillStyle = 'rgba(255,240,190,.07)'; ctx.beginPath(); ctx.moveTo(bx, 560);
    ctx.lineTo(bx + Math.cos(an - 0.07) * 900, 560 + Math.sin(an - 0.07) * 900); ctx.lineTo(bx + Math.cos(an + 0.07) * 900, 560 + Math.sin(an + 0.07) * 900); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // the skyline: casinos and sound stages
  const blocks = [[0, 330, 160, '#1f2b4a'], [140, 270, 140, '#2a1f3a'], [270, 350, 200, '#1d3440'], [460, 220, 120, '#2c2340'], [570, 320, 170, '#1f2b4a'], [730, 250, 150, '#2a2a3c'], [870, 340, 190, '#1d3440'], [1050, 260, 120, '#2c2340'], [1160, 310, 140, '#1f2b4a']];
  for (const [x, y, w, c] of blocks) {
    wobRect(x, y, w, 560 - y, x + 7, 2); fillStroke(c, 4);
    for (let wy = y + 22; wy < 530; wy += 34) for (let wx = x + 16; wx < x + w - 22; wx += 30) if (hash(wx, wy) > 0.45) { ctx.fillStyle = hash(wx, wy, Math.floor(t * 0.5)) > 0.95 ? '#8a6a3a' : '#ffd98a'; ctx.fillRect(wx, wy, 12, 16); }
  }
  // a tall sign tower with chasing bulbs
  if (tower) {
    ctx.fillStyle = INK; ctx.fillRect(515, 170, 10, 52);
    wobRect(485, 70, 70, 104, 561, 2); fillStroke('#d9463b', 4);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(520, 90 + i * 22, 7, 0, 7); ctx.fillStyle = (i + Math.floor(t * 5)) % 2 ? '#ffe08a' : '#8a6a3a'; ctx.fill(); }
  }
  // neon on the buildings: a die and a soup can, no words
  ctx.save(); ctx.shadowBlur = 14; ctx.lineWidth = 4;
  ctx.shadowColor = ctx.strokeStyle = (Math.floor(t * 1.5) % 5) ? '#ff5ab4' : '#7a2a56'; wobRect(185, 300, 54, 54, 562, 2); ctx.stroke();
  for (const [dx, dy] of [[-1, -1], [1, 1], [0, 0]]) { ctx.beginPath(); ctx.arc(212 + dx * 14, 327 + dy * 14, 4, 0, 7); ctx.stroke(); }
  ctx.shadowColor = ctx.strokeStyle = '#7fd1ff'; wobRect(1080, 290, 40, 60, 563, 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(1100, 290, 20, 6, 0, 0, 7); ctx.stroke();
  ctx.restore();
  // the road and the board spaces running along it
  ctx.fillStyle = '#1c1a22'; ctx.fillRect(0, 560, W, H - 560); ctx.fillStyle = INK; ctx.fillRect(0, 556, W, 6);
  ctx.strokeStyle = 'rgba(255,224,138,.35)'; ctx.lineWidth = 6; ctx.setLineDash([40, 30]); ctx.beginPath(); ctx.moveTo(0, 690); ctx.lineTo(W, 690); ctx.stroke(); ctx.setLineDash([]);
  const cols = ['#4a6fd1', '#d9463b', '#4a6fd1', '#4a6fd1', '#f0c22a', '#d9463b', '#4a6fd1', '#5bb04a', '#4a6fd1'];
  cols.forEach((c, i) => { wobPath(80 + i * 140, 622, 50, 20, 570 + i, 0.05, 16); fillStroke(c, 4); });
  if (dim) { ctx.fillStyle = `rgba(6,8,18,${dim})`; ctx.fillRect(0, 0, W, H); }
}

// ---------------------------------------------------------------- the logo
// BOARDOM, with a die for the first O and a casino chip for the second.
const LOGO = 'BOARDOM';
function logoWidths(s) { font(Math.round(120 * s)); return [...LOGO].map((ch, i) => (i === 1 ? 112 * s : i === 5 ? 110 * s : ctx.measureText(ch).width + 8 * s)); }
export function logo(cx, cy, s, drop = null) { // drop(i) = 0..1 how far letter i has fallen in (null: all in)
  font(Math.round(120 * s));
  const ws = logoWidths(s), total = ws.reduce((x, y) => x + y, 0);
  let x = cx - total / 2;
  [...LOGO].forEach((ch, i) => {
    const k = drop ? drop(i) : 1, w = ws[i], lx = x + w / 2; x += w;
    if (k <= 0) return;
    const y = cy - (1 - ease.outBounce(k)) * 420, wob = Math.sin(t * 3 + i * 0.7) * 4 * s;
    ctx.save(); ctx.translate(lx, y + wob); ctx.rotate((hash(i, 2) - 0.5) * 0.14 + (1 - k) * (i % 2 ? 0.6 : -0.6));
    if (i === 1) drawDie(0, 0, 96 * s, 5, Math.sin(t * 1.3) * 0.08);
    else if (i === 5) chip(0, 0, 50 * s, '#d9463b', t * 0.6);
    else txt(ch, 0, 4 * s, Math.round(120 * s), ['#ffe08a', '#fff4d6', '#e86fa8', '#7fd1ff', '#fff4d6', '#d9463b', '#8fd14a'][i], 'center', Math.round(12 * s));
    ctx.restore();
  });
  return total;
}

// ---------------------------------------------------------------- the opening, shot by shot
function cue(at, fn) { if (F.was < at && F.age >= at) fn(); }
const SHOTS = [
  // 1. Nothing on. The TV clicks on, the channels go round, the couch does not move
  [T.room, T.close, (a) => {
    const ch = Math.floor(Math.max(0, a - 0.6) / 0.7), colors = ['#7a8aa0', '#4a6fd1', '#d9463b', '#5bb04a', '#e6e63a'];
    if (a >= 0.6 && Math.floor(Math.max(0, F.was - 0.6) / 0.7) !== ch && F.was >= 0.6) A.play('tick');
    cue(0.05, () => A.play('zap'));
    livingRoom(a);
    couch(495, SEAT_Y + 40);
    COUCH.forEach((c, i) => { ctx.save(); ctx.translate(SEATS[i], SEAT_Y); ctx.scale(1.06, 0.9); drawBlob(0, 0, 92, c, { mood: 'sad' }); ctx.restore(); });
    drawBlob(170, 650, 70, 'grub', { mood: 'sad' }); // on the floor, past caring
    lighting(colors[ch % colors.length], 0.55 + Math.sin(t * 20) * 0.05);
    tvSet(TVX, TVY, TVW, TVH, Math.min(1, a / 0.4), (x, y, w, h) => [staticNoise, bars, news, staticNoise, bars][ch % 5](x, y, w, h));
    if (a > 1.2) for (let i = 0; i < 3; i++) { const k = ((a - 1.2) * 0.5 + i / 3) % 1; txt('z', 198 + k * 40, 580 - k * 70, 18 + k * 14, `rgba(255,244,214,${1 - k})`, 'center'); }
  }],
  // 2. Close on the TV. Static, the bars, the news, then Hosto knocks on the glass from the inside
  [T.close, T.grab, (a) => {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a1410'); g.addColorStop(1, '#0c0a08'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const knock = [2.1, 2.35], kn = knock.reduce((s, at) => s + Math.max(0, 1 - Math.abs(a - at) * 12), 0);
    ctx.save(); ctx.translate((hash(Math.floor(t * 40)) - 0.5) * kn * 10, 0);
    const chan = a < 0.45 ? staticNoise : a < 0.9 ? news : a < 1.15 ? staticNoise : null;
    cue(T.close + 0.45, () => A.play('tick')); cue(T.close + 0.9, () => A.play('tick')); cue(T.close + 1.15, () => { A.play('tick'); A.play('swish'); });
    tvSet(640, 352, 940, 560, 1, (x, y, w, h) => (chan ? chan(x, y, w, h) : hostoShow(x, y, w, h, ease.outBack(seg(a, 1.15, 1.6)), a > 2.6 && a < 3.4)));
    ctx.restore();
    if (a > 1.9 && a < 2.6) { const k = Math.min(1, (a - 1.9) / 0.15); hand(470 + kn * 6, 300, 54 * k, -0.4, 1); }
    cue(T.close + knock[0], () => { A.play('wood'); shake(0.25); }); cue(T.close + knock[1], () => { A.play('wood'); shake(0.25); });
    if (a > 2.6) bubble(990, 150, 'BORED?', typed('BORED?', 2.6, a, 'hosto'), 52);
  }],
  // 3. The grab. Two gloves come out of the screen and pull everyone in, one at a time
  [T.grab, T.tunnel, (a) => {
    livingRoom(a);
    couch(495, SEAT_Y + 40);
    // when each blob gets taken: [blob, hand reaches it, gone into the TV]
    const plan = [[3, 0.55, 0.95], [2, 0.95, 1.35], [1, 1.35, 1.75], [0, 2.0, 3.0], [4, 3.25, 3.55]];
    const tvIn = [TVX, TVY];
    const blobs = CAST.map((c, i) => (i < 4 ? [SEATS[i], SEAT_Y - 46] : [170, 612]));
    const hands = [];
    plan.forEach(([bi, reach, gone], n) => {
      const [bx, by] = blobs[bi], c = CAST[bi], s = bi === 4 ? 70 : 92, scared = a > 0.3;
      if (a >= gone) return;
      const out = reach - 0.3;
      if (a < reach) {
        if (a > out) { const k = ease.outCubic(seg(a, out, reach)); hands.push([lerp(tvIn[0], bx + 30, k), lerp(tvIn[1], by - 10, k) - Math.sin(k * Math.PI) * 60, 0]); }
        if (bi === 4) { const up = a > 2.9 ? Math.min(1, (a - 2.9) * 4) : 0; blobAt(bx, by - up * 16, s * (1 + up * 0.04), c, { rot: (1 - up) * -1.3, mood: up ? undefined : 'sad' }); return; } // Grub wakes up last
        blobAt(bx + (scared ? Math.sin(t * 50 + bi) * 2 : 0), by, s, c, { hop: false });
        return;
      }
      // Gloob holds on to the couch: he stretches before he goes
      const hold = bi === 0 ? 0.65 : 0, k = ease.inCubic(seg(a, reach + hold, gone));
      const stretch = bi === 0 ? Math.min(1, (a - reach) / hold) : 0;
      const x = lerp(bx + stretch * 120, tvIn[0], k), y = lerp(by, tvIn[1], k) - Math.sin(k * Math.PI) * 120, sc = 1 - 0.85 * k;
      const ang = Math.atan2(tvIn[1] - by, tvIn[0] - bx);
      blobAt(x, y, s * sc, c, { rot: bi === 0 && k === 0 ? 0 : ang, sx: 1 + Math.sin(k * Math.PI) * 0.9 + stretch * 1.1, sy: 1 - Math.sin(k * Math.PI) * 0.35 - stretch * 0.25 });
      hands.push([x + s * sc * 0.45, y - s * sc * 0.1, 1]);
      cue(T.grab + reach, () => { A.play('pop'); shake(0.12); });
      cue(T.grab + reach + hold + 0.05, () => { A.play('whoosh'); if (bi === 0) { A.play('cloth'); shake(0.3); } });
      cue(T.grab + gone - 0.02, () => A.play('gulp'));
      void n;
    });
    // a cushion goes flying when Gloob lets go
    if (a > 2.65 && a < 3.6) { const k = a - 2.65; ctx.save(); ctx.translate(330 + k * 360, 400 - k * 520 + k * k * 700); ctx.rotate(k * 9); wobRect(-50, -24, 100, 48, 591, 2); fillStroke('#c96a3a', 4); ctx.restore(); }
    const on = a < 3.75 ? 1 : 1 - seg(a, 3.75, 4.05);
    lighting(a < 3.75 ? '#e8324a' : null, 0.5 + Math.sin(t * 9) * 0.1);
    tvSet(TVX, TVY, TVW, TVH, on, (x, y, w, h) => hostoShow(x, y, w, h, 1, true));
    for (const [hx, hy, grip] of hands) hand(hx, hy, 42, -0.3, grip);
    cue(T.grab + 0.3, () => A.crowd('gasp'));
    cue(T.grab + 3.75, () => { A.play('zap'); });
  }],
  // 4. Down the tube: a spinning tunnel of chips, dice and cards, and five blobs tumbling through it
  [T.tunnel, T.strip, (a) => {
    cue(T.tunnel, () => { A.music('title'); A.play('longwoosh'); });
    const cx = W / 2, cy = H / 2;
    ctx.fillStyle = '#0e1626'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 1.6);
    for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 1000, i * Math.PI / 8, (i + 0.5) * Math.PI / 8); ctx.closePath(); ctx.fillStyle = i % 2 ? 'rgba(240,194,42,.22)' : 'rgba(217,70,59,.2)'; ctx.fill(); }
    ctx.restore();
    for (let i = 0; i < 9; i++) { const k = ((a * 0.9 + i / 9) % 1), r = Math.pow(k, 2.2) * 900; ctx.strokeStyle = `rgba(255,224,138,${0.5 * (1 - k)})`; ctx.lineWidth = 2 + k * 12; ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.62, 0, 0, 7); ctx.stroke(); }
    // junk flying past
    for (let i = 0; i < 18; i++) {
      const k = ((a * 0.55 + hash(i, 1)) % 1), an = hash(i, 2) * Math.PI * 2, r = Math.pow(k, 2) * 820, s = 6 + k * 70;
      const x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r * 0.7, kind = i % 3;
      if (kind === 0) drawDie(x, y, s, 1 + (i % 6), t * 3 + i);
      else if (kind === 1) chip(x, y, s * 0.5, ['#d9463b', '#4a6fd1', '#5bb04a'][i % 3], t * 4 + i);
      else { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i); wobRect(-s * 0.35, -s * 0.5, s * 0.7, s, 600 + i, 1); fillStroke(PAPER, 3); ctx.beginPath(); ctx.moveTo(0, -s * 0.22); ctx.lineTo(s * 0.16, 0); ctx.lineTo(0, s * 0.22); ctx.lineTo(-s * 0.16, 0); ctx.closePath(); ctx.fillStyle = i % 2 ? '#d9463b' : INK; ctx.fill(); ctx.restore(); }
    }
    CAST.forEach((c, i) => { const k = seg(a, 0.15 + i * 0.32, 1.25 + i * 0.32); if (k <= 0 || k >= 1) return; const an = i * 2.1 + 0.6, r = Math.pow(k, 2) * 560; blobAt(cx + Math.cos(an) * r, cy + Math.sin(an) * r * 0.6, 18 + Math.pow(k, 2) * 300, c, { rot: a * (5 + i) }); });
    if (a > 0.3 && a < 2.4) { const k = seg(a, 0.3, 2.4); ctx.save(); ctx.translate(cx + Math.sin(k * 6) * 220, cy - 80 + Math.cos(k * 4) * 90); ctx.rotate(Math.sin(t * 6) * 0.3); drawHosto(0, 0, 40 + k * 70, true); ctx.restore(); }
    CAST.forEach((c, i) => cue(T.tunnel + 0.6 + i * 0.32, () => A.play('swish')));
  }],
  // 5. They land on the Strip in a heap. The Golden Soup comes down in a spotlight and Hosto makes it simple
  [T.strip, T.leap + 0.5, (a) => {
    strip();
    const lineX = [370, 505, 640, 775, 910], heap = [[560, 600], [640, 600], [720, 600], [600, 535], [680, 535]];
    // Zimblort, who was not invited, watching from behind the tower
    if (a > 1) { const k = ease.outCubic(seg(a, 1, 1.6)); quiet(() => drawZimblort(80 + 40 * k, 562, 60)); wobRect(10, 470, 90, 100, 611, 2); fillStroke('#3a2a4a', 4); txt('NO', 55, 510, 18, '#ff6a5a', 'center'); txt('LOITERING', 55, 532, 11, '#ff6a5a', 'center'); }
    // the soup's spotlight
    const sk = seg(a, 1.6, 2.6);
    if (sk > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,236,170,${0.22 * Math.min(1, sk * 3)})`; ctx.beginPath(); ctx.moveTo(600, -10); ctx.lineTo(680, -10); ctx.lineTo(800, 640); ctx.lineTo(480, 640); ctx.closePath(); ctx.fill();
      ctx.restore();
      quiet(() => drawSoup(640, lerp(-90, 330, ease.outCubic(sk)), 86));
    }
    CAST.forEach((c, i) => {
      const fall = seg(a, i * 0.09, 0.35 + i * 0.09), pop = seg(a, 0.9, 1.25), leap = seg(a, T.leap - T.strip, T.leap - T.strip + 0.45);
      let x = heap[i][0], y = lerp(-120, heap[i][1], ease.inCubic(fall)), rot = (1 - fall) * (i % 2 ? 4 : -4) + (fall >= 1 ? (i % 2 ? 0.4 : -0.3) : 0);
      if (pop > 0) { x = lerp(heap[i][0], lineX[i], ease.outCubic(pop)); y = lerp(heap[i][1], 648, pop) - Math.sin(pop * Math.PI) * 110; rot *= 1 - pop; }
      if (leap > 0) { x = lerp(lineX[i], 640 + (i - 2) * 30, ease.inCubic(leap)); y = lerp(648, 330, ease.outCubic(leap)) ; rot = (i - 2) * 0.4 * leap; }
      if (fall <= 0) return;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); drawBlob(0, 0, 82, c, { hop: pop >= 1 && a > 2.3 && leap === 0 }); ctx.restore();
      if (pop >= 1 && a < 2.2) for (let j = 0; j < 3; j++) { const an = t * 5 + j * 2.1 + i; ctx.save(); ctx.translate(x + Math.cos(an) * 34, y - 104 + Math.sin(an) * 10); ctx.fillStyle = '#ffe08a'; ctx.beginPath(); for (let q = 0; q < 8; q++) { const r = q % 2 ? 3 : 8, aa = q * Math.PI / 4; ctx.lineTo(Math.cos(aa) * r, Math.sin(aa) * r); } ctx.closePath(); ctx.fill(); ctx.restore(); }
    });
    CAST.forEach((c, i) => cue(T.strip + 0.33 + i * 0.09, () => { A.play(i === 4 ? 'thud' : 'land'); shake(i === 4 ? 0.35 : 0.1); burst('dust', heap[i][0], heap[i][1], 6, { w: 40 }); }));
    cue(T.strip + 0.9, () => A.play('hop'));
    cue(T.strip + 1.6, () => { A.play('sparkle'); A.crowd('gasp'); });
    cue(T.strip + 2.6, () => { burst('star', 640, 330, 14, { speed: 360 }); A.play('bell'); });
    // Hosto floats in and puts the whole game in one line
    const hk = ease.outBack(seg(a, 2.4, 2.9)), line = 'FIRST TO THE SOUP WINS.';
    if (hk > 0) drawHosto(lerp(1420, 1120, hk), 336, 110, a > 2.9 && a < 3.9);
    if (a > 2.9 && a < 4.2) bubble(820, 96, line, typed(line, 2.9, a, 'hosto'), 28);
    cue(T.leap, () => { A.play('whoosh'); A.crowd('cheer'); });
    cue(T.logo - 0.02, () => flash('#fff', 0.9, 0.35));
  }],
  // 6. The logo slams down letter by letter. Everyone lands on it
  [T.logo, T.end, (a) => {
    strip(0.45);
    ctx.save(); ctx.translate(640, 300); ctx.rotate(t * 0.15); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 900, i * Math.PI / 6, (i + 0.5) * Math.PI / 6); ctx.closePath(); ctx.fillStyle = 'rgba(255,224,138,.07)'; ctx.fill(); }
    ctx.restore();
    const at = (i) => 0.1 + i * 0.12;
    logo(640, 300, 1, (i) => seg(a, at(i), at(i) + 0.45));
    [...LOGO].forEach((ch, i) => cue(T.logo + at(i) + 0.3, () => { A.play(i === 1 || i === 5 ? 'roll' : 'thud'); shake(0.14); }));
    cue(T.logo + 1.25, () => { A.play('round'); A.crowd('cheer'); burst('confetti', 640, 220, 60, { speed: 620, life: 1.4 }); burst('star', 640, 300, 16, { speed: 560 }); });
    // the blobs drop onto the letters B, A, R, D, M
    const on = [0, 2, 3, 4, 6];
    const ws = logoWidths(1), total = ws.reduce((x, y) => x + y, 0);
    let x = 640 - total / 2; const mids = ws.map((w) => { const m = x + w / 2; x += w; return m; });
    CAST.forEach((c, i) => {
      const k = seg(a, 1.5 + i * 0.12, 1.85 + i * 0.12); if (k <= 0) return;
      quiet(() => drawBlob(mids[on[i]], lerp(-80, 254, ease.outBounce(k)), 56, c, { hop: k >= 1 && a > 2.6 }));
      cue(T.logo + 1.75 + i * 0.12, () => A.play('hop'));
    });
    if (a > 1.3) { quiet(() => drawSoup(640, 112, 58)); }
    if (a > 1.5) txt('a party game hosted by Hosto Mosto', 640, 410, 22, '#e6d6ff', 'center', 4);
    drawParticles();
  }],
];
function drawOpening(dt) {
  F.was = F.age; F.age += dt;
  const a = F.age;
  if (a >= T.end) { F.kind = 'menu'; F.menuAge = 0; F.skipped = false; F.said = 0; return drawMenu(0); }
  const shot = SHOTS.find(([s, e]) => a >= s && a < e) || SHOTS[0];
  if (shot !== F.shot) { F.shot = shot; F.said = 0; }
  quiet(() => shot[2](a - shot[0]));
  // letterbox bars, so it reads as a film
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, H - 34, W, 34);
  if (a > 1) txt('ANY BUTTON: SKIP', W - 24, H - 16, 14, 'rgba(255,244,214,.55)', 'right');
}

// ---------------------------------------------------------------- the gate: the TV is off
function drawGate() {
  quiet(() => {
    livingRoom(0);
    couch(495, SEAT_Y + 40);
    COUCH.forEach((c, i) => { ctx.save(); ctx.translate(SEATS[i], SEAT_Y); ctx.scale(1.06, 0.9); drawBlob(0, 0, 92, c, { mood: 'sad' }); ctx.restore(); });
    drawBlob(170, 650, 70, 'grub', { mood: 'sad' });
    lighting(null, 0);
    tvSet(TVX, TVY, TVW, TVH, 0, () => {});
  });
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, H - 34, W, 34);
  const pulse = 0.55 + 0.45 * Math.sin(t * 3);
  txt('PRESS ANY BUTTON', W / 2, 600, 34, `rgba(255,244,214,${pulse})`, 'center', 6);
}

// ---------------------------------------------------------------- the main menu
// Four places on the lot. Each has a host who says what it is when it is picked.
const PLACES = [
  { id: 'show', sign: 'MAIN STAGE', label: 'START A SHOW', host: 'hosto', who: 'HOSTO MOSTO', line: 'The full show. Up to 8 players, on their phones.', color: '#d9463b', wall: '#5a1f2a' },
  { id: 'free', sign: 'REHEARSAL HALL', label: 'MINIGAMES', host: 'grub', who: 'GRUB', line: 'Play any minigame you like. Nothing counts.', color: '#4a6fd1', wall: '#1f3050' },
  { id: 'opts', sign: 'THE BOOTH', label: 'OPTIONS', host: 'tax', who: 'THE TAX GHOST', line: 'Sound, shaking, and how long answers take.', color: '#5bb04a', wall: '#1e3a30' },
  { id: 'extras', sign: 'BACK ALLEY', label: 'EXTRAS', host: 'zim', who: 'ZIMBLORT', line: 'Who made this, and the opening again.', color: '#e86fa8', wall: '#3a2040' },
];
const placeX = (i) => 175 + i * 310;
const VOICE = { hosto: 'hosto', grub: 'carl', tax: 'tax', zim: 'zim' };
const bulbRow = (x0, x1, y, n, lit, r = 5) => { for (let b = 0; b < n; b++) { ctx.beginPath(); ctx.arc(x0 + b * (x1 - x0) / (n - 1), y, r, 0, 7); ctx.fillStyle = lit && (b + Math.floor(t * 6)) % 3 ? '#ffe08a' : '#5a4a3a'; ctx.fill(); } };
function bricks(x, y, w, h, seed) {
  ctx.save(); wobRect(x, y, w, h, seed, 2); ctx.clip(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2;
  for (let r = 0, yy = y + 14; yy < y + h; yy += 18, r++) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); for (let xx = x + (r % 2) * 20; xx < x + w; xx += 40) { ctx.moveTo(xx, yy - 18); ctx.lineTo(xx, yy); } ctx.stroke(); }
  ctx.restore();
}
// Each place is its own kind of building, so the menu reads as a street and not a row of cards.
const BUILD = [
  (x, lit) => { // the Main Stage: a theatre with a pediment and a marquee
    ctx.beginPath(); ctx.moveTo(x - 150, 236); ctx.lineTo(x, 176); ctx.lineTo(x + 150, 236); ctx.closePath(); fillStroke('#7a2a36', 5);
    if (lit) for (let b = 0; b < 9; b++) { const k = b / 8; ctx.beginPath(); ctx.arc(lerp(x - 136, x + 136, k), 232 - (1 - Math.abs(k - 0.5) * 2) * 52, 5, 0, 7); ctx.fillStyle = (b + Math.floor(t * 6)) % 2 ? '#ffe08a' : '#8a6a3a'; ctx.fill(); }
    wobRect(x - 140, 236, 280, 364, 701, 3); fillStroke('#5a1f2a', 5);
    for (const d of [-1, 1]) { wobRect(x + d * 112 - 12, 236, 24, 364, 702 + d, 2); fillStroke('#4a1822', 4); }
    wobRect(x - 64, 420, 128, 180, 704, 2); fillStroke(lit ? '#ffd98a' : '#1a1420', 5);
    if (lit) for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + d * 62, 422); ctx.quadraticCurveTo(x + d * 30, 480, x + d * 50, 598); ctx.lineTo(x + d * 62, 598); ctx.closePath(); fillStroke('#a81f2c', 3); }
    for (const d of [-1, 1]) { wobRect(x + d * 92 - 22, 430, 44, 64, 705 + d, 1); fillStroke(lit ? '#f0e0c0' : '#3a3040', 3); }
    return { y: 250, h: 82, w: 300, fill: '#d9463b', bulbs: true };
  },
  (x, lit) => { // the Rehearsal Hall: a warehouse with a rolling door
    ctx.beginPath(); ctx.moveTo(x - 140, 256); ctx.quadraticCurveTo(x, 170, x + 140, 256); ctx.closePath(); fillStroke('#2a3f66', 5);
    wobRect(x - 140, 256, 280, 344, 711, 3); fillStroke('#1f3050', 5);
    ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 3; for (let xx = x - 124; xx < x + 140; xx += 16) { ctx.beginPath(); ctx.moveTo(xx, 262); ctx.lineTo(xx, 596); ctx.stroke(); }
    const up = lit ? 70 + Math.sin(t * 2) * 4 : 0;
    wobRect(x - 92, 392, 184, 208, 712, 2); fillStroke(lit ? '#ffd98a' : '#141a28', 5);
    wobRect(x - 92, 392, 184, 208 - up, 713, 2); fillStroke('#5a6a84', 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; for (let yy = 410; yy < 600 - up; yy += 18) { ctx.beginPath(); ctx.moveTo(x - 88, yy); ctx.lineTo(x + 88, yy); ctx.stroke(); }
    return { y: 268, h: 76, w: 260, fill: '#4a6fd1' };
  },
  (x, lit) => { // the Booth: a small control booth with an awning, a window of screens and a dish on the roof
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 70, 300); ctx.lineTo(x + 70, 270); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + 70, 262, 26, 12, -0.4, 0, 7); fillStroke('#c9c9d6', 4);
    wobRect(x - 120, 300, 240, 300, 721, 3); fillStroke('#1e3a30', 5);
    wobRect(x - 96, 410, 192, 96, 722, 2); fillStroke(lit ? '#103a2a' : '#0c1a14', 5);
    if (lit) for (let i = 0; i < 4; i++) { const sx = x - 84 + i * 44; wobRect(sx, 424, 36, 28, 723 + i, 1); fillStroke(['#7cff6a', '#ffe08a', '#7fd1ff', '#ff8a7a'][i], 2); ctx.fillStyle = INK; ctx.fillRect(sx + 6, 470 + Math.sin(t * 3 + i) * 10, 24, 6); }
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x - 124 + i * 31, 392); ctx.lineTo(x - 124 + (i + 1) * 31, 392); ctx.lineTo(x - 124 + (i + 0.5) * 31, 416); ctx.closePath(); fillStroke(i % 2 ? PAPER : '#5bb04a', 3); }
    wobRect(x - 124, 380, 248, 14, 727, 1); fillStroke('#3f8f3a', 4);
    wobRect(x - 50, 520, 100, 80, 728, 2); fillStroke('#152a22', 4);
    return { y: 312, h: 64, w: 230, fill: '#5bb04a', neon: true };
  },
  (x, lit) => { // the Back Alley: two brick walls, a door at the far end under one bulb, a dumpster
    wobRect(x - 150, 214, 112, 386, 731, 3); fillStroke('#4a2a2e', 5); bricks(x - 150, 214, 112, 386, 731);
    wobRect(x + 40, 250, 110, 350, 732, 3); fillStroke('#3e2430', 5); bricks(x + 40, 250, 110, 350, 732);
    ctx.beginPath(); ctx.moveTo(x - 38, 360); ctx.lineTo(x + 40, 360); ctx.lineTo(x + 40, 600); ctx.lineTo(x - 38, 600); ctx.closePath(); fillStroke('#140c18', 4);
    wobRect(x - 16, 440, 34, 70, 733, 1); fillStroke(lit ? '#6a3a2a' : '#2a1a1a', 3);
    if (lit) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, 430, 2, x, 470, 90); g.addColorStop(0, 'rgba(255,220,140,.55)'); g.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = g; ctx.fillRect(x - 90, 380, 180, 200); ctx.restore(); }
    ctx.beginPath(); ctx.arc(x, 428, 6, 0, 7); ctx.fillStyle = lit ? '#ffe08a' : '#4a3a2a'; ctx.fill();
    wobRect(x + 56, 532, 90, 68, 734, 2); fillStroke('#2f5a3a', 4); wobRect(x + 50, 522, 102, 14, 735, 1); fillStroke('#244a30', 4);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 110, 214); ctx.lineTo(x - 100, 262); ctx.moveTo(x + 110, 250); ctx.lineTo(x + 100, 262); ctx.stroke();
    return { y: 262, h: 72, w: 230, fill: '#e86fa8', tilt: -0.04 };
  },
];
function storefront(i, lit, k) {
  const p = PLACES[i], x = placeX(i);
  ctx.save(); ctx.translate(0, (1 - k) * 440);
  const s = BUILD[i](x, lit);
  // the sign: a marquee, a painted board, a neon box or a crooked plank. The words sit in the same place on each
  ctx.save(); ctx.translate(x, s.y + s.h / 2); ctx.rotate(s.tilt || 0);
  if (s.neon && lit) { ctx.shadowColor = s.fill; ctx.shadowBlur = 18; }
  wobRect(-s.w / 2, -s.h / 2, s.w, s.h, 740 + i, 2); fillStroke(lit ? (s.neon ? '#0e2a1e' : s.fill) : '#2a2430', 5, lit && s.neon ? s.fill : INK);
  ctx.shadowBlur = 0;
  if (s.bulbs) bulbRow(-s.w / 2 + 14, s.w / 2 - 14, s.h / 2 + 12, 12, lit);
  txtFit(p.sign, 0, -s.h / 2 + 22, s.w - 40, 16, lit ? (s.neon ? s.fill : '#fff4d6') : '#8a7a8a', 'center');
  txtFit(p.label, 0, s.h / 2 - 24, s.w - 30, 28, lit ? '#fff4d6' : '#b8a8b8', 'center', lit ? 4 : 0);
  ctx.restore();
  ctx.restore();
}
function hostAt(i, lit) {
  const p = PLACES[i], x = placeX(i), y = 598, hop = lit ? Math.abs(Math.sin(t * 6)) * 8 : 0;
  quiet(() => {
    if (p.host === 'hosto') drawHosto(x + 96, y - 104 - hop, 66, lit && F.talking);
    else if (p.host === 'tax') drawGhost(x + 88, y - 6 - hop, 104, { open: lit && F.talking ? 0.4 + 0.3 * Math.sin(t * 16) : 0 });
    else if (p.host === 'zim') drawZimblort(x, y - hop, 84);
    else drawBlob(x - 6, y - hop, 76, p.host, {});
  });
}
function drawMenu(dt) {
  F.menuAge += dt;
  const m = F.menuAge, k = F.skipped ? ease.outCubic(seg(m, 0, 0.5)) : ease.outCubic(seg(m, 0.1, 0.8));
  quiet(() => strip(0.25, false));
  // logo: comes up out of the middle (after the opening) or drops in (after a skip)
  const lk = ease.outCubic(seg(m, 0, 0.7));
  quiet(() => logo(640, lerp(F.skipped ? -120 : 300, 92, lk), lerp(1, 0.7, lk)));
  // a spotlight on the place that is picked
  if (k > 0.9 && !F.panel) { const x = placeX(F.sel); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,236,170,.09)'; ctx.beginPath(); ctx.moveTo(x - 30, 0); ctx.lineTo(x + 30, 0); ctx.lineTo(x + 170, 610); ctx.lineTo(x - 170, 610); ctx.closePath(); ctx.fill(); ctx.restore(); }
  // behind an open panel the street is scenery: its words are not checked for overlap
  const street = () => { for (let i = 0; i < PLACES.length; i++) storefront(i, i === F.sel && !F.panel, ease.outBack(Math.max(0, Math.min(1, k * 1.25 - i * 0.08)))); };
  if (F.panel) quiet(street); else street();
  if (k > 0.6 && !F.panel) for (let i = 0; i < PLACES.length; i++) hostAt(i, i === F.sel);
  // what the host of the picked place says, under the street
  const p = PLACES[F.sel];
  if (k > 0.8 && !F.panel) {
    const at = Math.max(F.selAt || 0, 0.9), n = typed(p.line, at, m, VOICE[p.host]);
    F.talking = n < p.line.length;
    panel(150, 628, 980, 64, PAPER, 731);
    txt(p.who, 176, 646, 13, p.color);
    txtFit(p.line.slice(0, n), 176, 672, 930, 21, INK);
  }
  // who is in the room already (people who joined, then the host came back here)
  if (S && S.players && S.players.length) {
    const code = S.opts && S.opts.hide ? '' : `ROOM ${S.code}  `;
    txt(`${code}${S.players.length} IN`, 24, 30, 16, '#e6d6ff', 'left', 3);
  }
  if (F.panel) drawPanel();
}

// ---------------------------------------------------------------- the two small menus: options and extras
const PX = 360, PW = 560;
const TALK = [['open', 'OPEN'], ['mod', 'FILTERED'], ['strict', 'STRICT'], ['off', 'OFF']];
function panelRows() {
  const o = Game.opts, rows = F.panel === 'opts' ? [
    { label: 'SOUND', value: A.soundLabel(), opts: true, act: (d) => A.setSound(((['ALL ON', 'NO MUSIC', 'OFF'].indexOf(A.soundLabel()) + d) % 3 + 3) % 3) },
    { label: 'FLASHES AND SHAKE', value: o.calm ? 'OFF' : 'ON', opts: true, act: () => Game.setOpt('calm', !o.calm) },
    { label: 'TIME TO ANSWER', value: o.slow ? 'LONG' : 'NORMAL', opts: true, act: () => Game.setOpt('slow', !o.slow) },
    { label: 'ROOM CODE ON THE TV', value: o.hide ? 'HIDDEN' : 'SHOWN', opts: true, act: () => Game.setOpt('hide', !o.hide) },
    { label: 'SHOUT BOX', value: (TALK.find(([v]) => v === o.talk) || TALK[1])[1], opts: true, act: (d) => { const i = TALK.findIndex(([v]) => v === o.talk); Game.setOpt('talk', TALK[((i < 0 ? 1 : i) + d + TALK.length) % TALK.length][0]); } },
    { label: 'OPENING', value: prefs.opening ? 'PLAY' : 'SKIP', opts: true, act: () => { prefs.opening = !prefs.opening; savePrefs(); } },
    { label: 'DONE', act: () => close() },
  ] : [
    { label: 'WHO MADE THIS', act: () => hooks.credits() },
    { label: 'WATCH THE OPENING', act: () => { F.panel = null; F.kind = 'opening'; F.age = 0; F.was = -1; F.shot = null; A.music(null); } },
    { label: 'KEYS FOR THE HOST', act: () => hooks.keys() },
    { label: 'DONE', act: () => close() },
  ];
  const top = 360 - rows.length * 27;
  rows.forEach((r, i) => { r.y0 = top + 60 + i * 54; r.y1 = r.y0 + 50; });
  return rows;
}
function close() { F.panel = null; A.play('back'); }
function panelInput(btn) {
  const rows = panelRows(), r = rows[F.row];
  if (btn === 'back') { close(); return true; }
  if (btn === 'up' || btn === 'down') { F.row = (F.row + (btn === 'up' ? -1 : 1) + rows.length) % rows.length; A.play('pick'); return true; }
  if (r.opts && (btn === 'left' || btn === 'right' || btn === 'ok')) { r.act(btn === 'left' ? -1 : 1); A.play('pick'); return true; }
  if (btn === 'ok') r.act(1);
  return true;
}
function drawPanel() {
  const rows = panelRows(), p = PLACES.find((q) => q.id === F.panel), top = rows[0].y0 - 70, bottom = rows[rows.length - 1].y1 + 20;
  ctx.fillStyle = 'rgba(6,8,18,.55)'; ctx.fillRect(0, 0, W, H);
  panel(PX - 40, top, PW + 80, bottom - top, PAPER, 741);
  txt(p.label, W / 2, top + 34, 30, p.color, 'center');
  rows.forEach((r, i) => {
    const on = i === F.row, ym = (r.y0 + r.y1) / 2;
    if (on) { wobRect(PX - 16, r.y0, PW + 32, r.y1 - r.y0, 750 + i, 2); fillStroke('#fff3a8', 3); }
    if (r.opts) { txt(r.label, PX, ym, 20, INK); txt(`< ${r.value} >`, PX + PW, ym, 20, on ? '#d9463b' : '#4a6fd1', 'right'); }
    else txt(r.label, W / 2, ym, 22, on ? '#d9463b' : INK, 'center');
  });
  quiet(() => { if (F.panel === 'opts') drawGhost(PX - 110, bottom - 40, 150, {}); else drawZimblort(PX + PW + 110, bottom - 20, 110); });
}

// ---------------------------------------------------------------- frame
export function drawFront(dt) {
  if (F.kind === 'gate') drawGate();
  else if (F.kind === 'opening') drawOpening(dt);
  else if (F.kind === 'menu') drawMenu(dt);
}
void CREAM; void NAV;

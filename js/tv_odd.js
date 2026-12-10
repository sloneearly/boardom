// The TV side of the things that should not be here (see odd.js): the last show's ending, free play's unnamed game,
// the tree room, TAPE 0, and the egg.
import { ctx, W, H, t, S, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, txtFit, quiet, font, drawBlob, drawHosto } from './draw.js?v=12092250';
import { CREDIT_ROWS } from './credits.js?v=12092250';
import * as A from './audio.js?v=12092250';
import { ODD, saveOdd } from './odd.js?v=12092250';
import { staticNoise, hand } from './room.js?v=12092250';

const seg = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));
const lerp = (a, b, k) => a + (b - a) * k;

// A small egg, for the sidebar and the end screen. Drawn around x, y.
export function drawEgg(x, y, s) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.38, s * 0.5, 0, 0, 7); fillStroke('#fbf6ea', Math.max(1.5, s * 0.08));
  ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.beginPath(); ctx.ellipse(s * 0.1, s * 0.18, s * 0.2, s * 0.3, 0, 0, 7); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- the last show ends
// No podium. An empty studio, the seats empty, Hosto in one spotlight reading the credits to nobody. Then the TV
// goes off by itself. Every line in the credits is the real credits list.
const LINES = CREDIT_ROWS.flatMap(([h, body]) => [h, ...wrapWords(body, 46), '']);
function wrapWords(s, n) { const out = []; let line = ''; for (const w of s.split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line.trim()); line = w; } else line += ' ' + w; } if (line.trim()) out.push(line.trim()); return out; }
export function drawLastEnd(age) {
  ctx.fillStyle = '#050407'; ctx.fillRect(0, 0, W, H);
  if (age > 31) { if (age < 31.5) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 4 * (1 - (age - 31) * 2), 0, 7); ctx.fill(); } return; }
  quiet(() => {
    // the stage and the empty seats
    ctx.fillStyle = '#1a1210'; ctx.fillRect(0, 520, W, 200);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) { const x = 40 + i * 80 + (r % 2) * 40, y = 600 + r * 46; wobRect(x - 28, y - 30, 56, 36, i * 7 + r, 2); fillStroke('#120c10', 3, '#000'); }
    // one spotlight
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(W / 2, 470, 10, W / 2, 470, 260); g.addColorStop(0, 'rgba(255,240,200,.18)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,240,200,.05)'; ctx.beginPath(); ctx.moveTo(W / 2 - 30, 0); ctx.lineTo(W / 2 + 30, 0); ctx.lineTo(W / 2 + 190, 540); ctx.lineTo(W / 2 - 190, 540); ctx.closePath(); ctx.fill();
    ctx.restore();
    const reading = age > 2 && age < 24;
    drawHosto(W / 2, 400, 110, reading && Math.floor(age * 5) % 3 !== 0);
    if (reading && Math.floor(age * 8) !== Math.floor((age - 1 / 60) * 8)) A.blip('hosto', 'a', false);
  });
  // the credits, rolling up the left side, small and gray
  const k = seg(age, 2, 24), lh = 26, y0 = H + 20 - k * (LINES.length * lh + H);
  LINES.forEach((l, i) => { const y = y0 + i * lh; if (y > 40 && y < H - 30) quiet(() => txt(l, 70, y, l === l.toUpperCase() && l ? 16 : 15, l === l.toUpperCase() ? '#8a8090' : '#5a5260')); });
  if (age > 25) {
    const line = 'THANK YOU FOR WATCHING.', n = Math.min(line.length, Math.floor((age - 25) / 0.09));
    txt(line.slice(0, n), W / 2, 140, 30, '#d8d0c8', 'center');
  }
  // the TV switching itself off
  if (age > 30) { const k2 = seg(age, 30, 31), h = Math.max(2, H * (1 - k2)); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, (H - h) / 2); ctx.fillRect(0, (H + h) / 2, W, (H - h) / 2 + 1); if (k2 > 0.7) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(0, H / 2 - 1, W, 2); } }
}

// ---------------------------------------------------------------- free play's unnamed game
// An empty set. One spotlight on nothing. A clock counting up. After a while something stands at the edge of the light.
export function drawVoid(age) {
  ctx.fillStyle = '#060508'; ctx.fillRect(0, 0, W, H);
  quiet(() => {
    ctx.fillStyle = '#0d0b0e'; ctx.fillRect(0, 470, W, 250);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,245,220,.05)'; ctx.beginPath(); ctx.moveTo(W / 2 - 24, 0); ctx.lineTo(W / 2 + 24, 0); ctx.lineTo(W / 2 + 150, 560); ctx.lineTo(W / 2 - 150, 560); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,245,220,.08)'; ctx.beginPath(); ctx.ellipse(W / 2, 560, 150, 34, 0, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W / 2 - 14, 552); ctx.lineTo(W / 2 + 14, 568); ctx.moveTo(W / 2 + 14, 552); ctx.lineTo(W / 2 - 14, 568); ctx.stroke(); // a tape mark on the floor
    if (age > 90 && (age % 47) < 9) drawBlob(W / 2 + 165, 566, 56, 'nobody', { alpha: 0.55 }); // gray, facing the light
  });
  const s = Math.floor(age), clock = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  txt(clock, W / 2, 60, 22, 'rgba(200,190,180,.45)', 'center');
}

// ---------------------------------------------------------------- the tree room
// Found by opening the Back Alley over and over. A dark room, one red tree, and someone behind it.
// The words are our own. Nothing here is taken from Deltarune but the idea.
const TR = { x: 150, to: 150, age: 0, step: 0, line: '', choice: 0, ask: false, done: false };
export function startTree() {
  Object.assign(TR, { x: 150, to: 150, age: 0, step: 0, line: '', choice: 0, ask: false, done: false });
  A.music(null);
}
const TREE_X = 640;
function talkTree(line, ask = false) { TR.line = line; TR.lineAt = TR.age; TR.ask = ask; TR.choice = 0; }
// Returns 'exit' when the player leaves the room.
export function treeInput(btn) {
  if (TR.line) {
    if (TR.ask) {
      if (btn === 'left' || btn === 'right' || btn === 'up' || btn === 'down') { TR.choice = 1 - TR.choice; A.play('pick'); return; }
      if (btn === 'ok') {
        if (TR.choice === 0) { ODD.egg = 'held'; ODD.treeSeen = true; saveOdd(); A.play('pick'); talkTree('It is an egg.'); TR.step = 2; }
        else { talkTree('They keep holding it out.'); TR.step = 3; }
        return;
      }
      if (btn === 'back') { TR.line = ''; return; }
      return;
    }
    if (btn === 'ok' || btn === 'back' || btn === 'any') {
      if (TR.step === 1) { talkTree('They are holding something out to you.', true); return; }
      if (TR.step === 2) { talkTree('They seem glad.'); TR.step = 4; return; }
      TR.line = ''; TR.done = TR.step === 4 || TR.step === 5;
      return;
    }
    return;
  }
  if (btn === 'back') return 'exit';
  if (btn === 'left') { TR.to = Math.max(60, TR.to - 110); A.play('step'); if (TR.to <= 60 && TR.x <= 80) return 'exit'; }
  if (btn === 'right') { TR.to = Math.min(1180, TR.to + 110); A.play('step'); }
  if (btn === 'ok' && Math.abs(TR.x - TREE_X) < 70) behind();
}
function behind() {
  if (ODD.egg !== 'none') { talkTree('There is nobody behind the tree.'); TR.step = 5; return; }
  if (TR.step === 0 || TR.step === 3) { talkTree('Someone is standing behind the tree.'); TR.step = 1; }
}
export function drawTree(dt) {
  TR.age += dt;
  const was = TR.x;
  TR.x += (TR.to - TR.x) * Math.min(1, dt * 6);
  // walking behind the trunk starts it, the first time each visit (a slow frame can step right past it)
  if (!TR.line && !TR.met && (Math.abs(TR.x - TREE_X) < 30 || (was - TREE_X) * (TR.x - TREE_X) < 0)) { TR.met = true; behind(); }
  if (Math.abs(TR.x - TREE_X) > 120) TR.met = false;
  ctx.fillStyle = '#060508'; ctx.fillRect(0, 0, W, H);
  quiet(() => {
    ctx.fillStyle = '#0c0a0e'; ctx.fillRect(0, 520, W, 200);
    const inFront = Math.abs(TR.x - TREE_X) > 40; // past the trunk the tree hides the blob
    const walk = Math.abs(TR.to - TR.x) > 2;
    const me = () => drawBlob(TR.x, 600, 70, 'gloob', { walk });
    if (!inFront) me();
    // the tree: a dark trunk and a red crown
    wobRect(TREE_X - 34, 320, 68, 285, 901, 3); fillStroke('#24120e', 5);
    for (const [dx, dy, r] of [[-90, -10, 90], [80, -20, 95], [0, -80, 110], [-40, 40, 80], [50, 30, 85], [0, 0, 100]]) { wobPath(TREE_X + dx, 250 + dy, r, r * 0.86, 910 + dx, 0.08, 16); fillStroke(dx === 0 && dy === 0 ? '#8a1414' : '#9e1c1c', 5); }
    if (inFront) me();
    // a hand from behind the trunk, holding out an egg, while there is still an egg to give
    if (ODD.egg === 'none' && TR.step >= 1 && TR.step <= 3) { const k = seg(TR.age - (TR.lineAt || 0), 0, 0.8); hand(TREE_X + 28 + 34 * k, 452, 24, 0.2, 0.7); drawEgg(TREE_X + 64 + 34 * k, 432, 30); }
  });
  if (TR.line) {
    wobRect(140, 40, 1000, 120, 920, 2); fillStroke('#000', 4, '#e8e0d8'); // at the top, out of the way of the walk
    const n = Math.min(TR.line.length, Math.floor((TR.age - TR.lineAt) / 0.04));
    txt(TR.line.slice(0, n), 180, 80, 26, '#e8e0d8');
    if (TR.ask && n === TR.line.length) ['TAKE IT', 'LEAVE IT'].forEach((c, i) => txt((TR.choice === i ? '> ' : '  ') + c, 220 + i * 300, 128, 24, TR.choice === i ? '#ffe08a' : '#a8a0a0'));
  }
}

// ---------------------------------------------------------------- TAPE 0
// Every option on its rarest setting puts this in EXTRAS. A silent black-and-white recording of a show that never
// happened. One gray blob walks the board alone. Hosto talks with no words. At the end it looks out of the TV.
let tapeAge = 0;
export function startTape() { tapeAge = 0; A.music(null); }
export const tapeDone = () => tapeAge > 26;
export function drawTape(dt, strip) {
  tapeAge += dt;
  const a = tapeAge;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (a > 2.5 && a < 25) {
    ctx.save();
    const z = lerp(1, 3.6, Math.pow(seg(a, 15, 22), 2)), spots = [80, 220, 360, 500, 640];
    const k = seg(a, 3, 14), at = Math.min(4, Math.floor(k * 5)), hopK = (k * 5) % 1;
    const bx = a < 14 ? lerp(spots[at], spots[Math.min(4, at + 1)], Math.min(1, hopK * 1.3)) : 640, by = 616 - (a < 14 ? Math.sin(Math.min(1, hopK * 1.3) * Math.PI) * 40 : 0);
    const kk = seg(a, 15, 22); ctx.translate(640, 400); ctx.scale(z, z); ctx.translate(-lerp(640, bx, kk), -lerp(400, by - 40, kk));
    quiet(() => {
      strip();
      if (a < 15) { drawHosto(1090, 330, 110, true); wobRect(860, 120, 220, 56, 930, 2); fillStroke(PAPER, 4); } // a bubble with nothing in it
      drawBlob(bx, by, 70, 'nobody', { mood: a > 21 ? 'sad' : undefined });
      if (a > 21) { ctx.fillStyle = '#fff'; for (const dx of [-10, 10]) { ctx.beginPath(); ctx.arc(bx + dx, by - 44, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(bx + dx, by - 44, 3.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; } } // both eyes, straight at you
    });
    ctx.restore();
    // black and white: a gray 'saturation' fill takes the colour out. Far cheaper than a canvas filter on a slow TV
    ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    // the tape itself: lines, a band of noise rolling down, the counter
    ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);
    const band = ((a * 90) % (H + 80)) - 40; ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(0, band, W, 22);
    for (let i = 0; i < 30; i++) { ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(hash(i, Math.floor(a * 24)) * W, band + hash(i, 3) * 22, 20, 2); }
  }
  if (a >= 25 && a < 26) staticNoise(0, 0, W, H);
  txt('TAPE 0', 40, 50, 22, 'rgba(230,230,230,.7)');
  if (a > 2.5 && a < 25) { const s = Math.floor(a - 2.5); txt(`PLAY  00:00:${String(s).padStart(2, '0')}`, W - 40, H - 40, 18, 'rgba(230,230,230,.6)', 'right'); }
  void font; void txtFit; void INK; void t; void S;
}

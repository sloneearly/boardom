// What is on the TV in the opening. Every picture is drawn in a 400 x 300 box; open_room.js fits that box to the glass
// whatever the camera is doing, so the same picture works from across the room and with the lens against the screen.
import { ctx, t, INK, hash, wobPath, wobRect, fillStroke, txt, txtFit, quiet, drawHosto } from './draw.js?v=12242131';
import { glove, mic, sprite, clamp, mix } from './cine.js?v=12242131';
import { drawIntern, drawPigeon } from './fun_draw.js?v=12242131';

const SW = 400, SH = 300;
export function showStatic() {
  ctx.fillStyle = '#777'; ctx.fillRect(0, 0, SW, SH);
  const f = Math.floor(t * 30);
  for (let i = 0; i < 150; i++) { ctx.fillStyle = hash(i, f) > 0.5 ? '#ddd' : '#333'; ctx.fillRect(hash(i, f, 1) * SW, hash(i, f, 2) * SH, 8 + hash(i, f, 3) * 26, 4 + hash(i, f, 4) * 5); }
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, (t * 140) % (SH + 60) - 60, SW, 46); // the bar that rolls up an untuned set
}
export function showBars() {
  const cols = ['#e6e6e6', '#e6e63a', '#3ae6e6', '#3ae63a', '#e63ae6', '#e63a3a', '#3a3ae6'];
  cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(i * SW / 7, 0, SW / 7 + 1, SH * 0.72); });
  ctx.fillStyle = '#16161e'; ctx.fillRect(0, SH * 0.72, SW, SH * 0.28);
  txt('PLEASE STAND BY', SW / 2, SH * 0.86, 26, '#e6e6e6', 'center');
}
// The news, read by a pigeon. Nothing happened.
export function showNews() {
  ctx.fillStyle = '#25456e'; ctx.fillRect(0, 0, SW, SH);
  ctx.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 6; i++) ctx.fillRect(i * SW / 6, 0, SW / 12, SH * 0.7);
  wobRect(250, 30, 120, 84, 553, 2); fillStroke('#1a2f4e', 4); txt('LIVE', 310, 56, 24, '#e6e63a', 'center'); txt('NOTHING', 310, 88, 18, '#fff4d6', 'center');
  quiet(() => drawPigeon(170, 150 + Math.sin(t * 2) * 2, 150, 0));
  wobRect(40, 176, 320, 60, 551, 2); fillStroke('#c98a4a', 4);
  ctx.fillStyle = '#d9463b'; ctx.fillRect(0, 240, SW, 60);
  txtFit('NOTHING HAPPENED TODAY', SW / 2, 270, 360, 24, '#fff4d6', 'center');
}
// Hosto's stage: a red curtain, a row of bulbs, boards, one spotlight.
// o.spot: [x, on 0..1] where the spotlight points.
export function stage(o = {}) {
  ctx.fillStyle = '#a3202c'; ctx.fillRect(0, 0, SW, SH);
  // the folds of the curtain: dark bands with a wobble
  for (let i = 0; i < 9; i++) { const x = i * 50 - 6; ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x - 12 + Math.sin(t * 0.8 + i) * 3, SH / 2, x, SH); ctx.lineTo(x + 20, SH); ctx.quadraticCurveTo(x + 6 + Math.sin(t * 0.8 + i) * 3, SH / 2, x + 20, 0); ctx.closePath(); ctx.fillStyle = i % 2 ? 'rgba(60,5,15,.36)' : 'rgba(60,5,15,.24)'; ctx.fill(); }
  const sp = o.spot || [200, 0];
  if (sp[1] > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,214,140,${0.16 * sp[1]})`; ctx.beginPath(); ctx.moveTo(190, -10); ctx.lineTo(210, -10); ctx.lineTo(sp[0] + 96, 262); ctx.lineTo(sp[0] - 96, 262); ctx.closePath(); ctx.fill();
    wobPath(sp[0], 150, 100, 122, 554, 0.03, 18); ctx.fillStyle = `rgba(255,214,140,${0.2 * sp[1]})`; ctx.fill();
    ctx.restore();
  }
  // the boards
  ctx.fillStyle = '#6a4426'; ctx.fillRect(0, 252, SW, 48); ctx.fillStyle = INK; ctx.fillRect(0, 250, SW, 4);
  ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2; for (let x = -40; x < SW + 60; x += 56) { ctx.beginPath(); ctx.moveTo(x, 254); ctx.lineTo(x - 30 + (x - 200) * 0.12, SH); ctx.stroke(); }
  if (sp[1] > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,214,140,${0.22 * sp[1]})`; ctx.beginPath(); ctx.ellipse(sp[0], 272, 100, 16, 0, 0, 7); ctx.fill(); ctx.restore(); }
  // the valance and its bulbs
  ctx.fillStyle = '#7d1622'; ctx.beginPath(); ctx.moveTo(0, 0); for (let i = 0; i <= 8; i++) { ctx.lineTo(i * 50, 18); if (i < 8) ctx.quadraticCurveTo(i * 50 + 25, 40, i * 50 + 50, 18); } ctx.lineTo(SW, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#f0c22a'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(22 + i * 44.5, 9, 6, 0, 7); ctx.fillStyle = (i + Math.floor(t * 4)) % 2 ? '#ffe08a' : '#8a6a3a'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke(); }
}
// Hosto on his stage, with his hands where the shot wants them. He has two. One of them holds the microphone
// unless the microphone is somewhere else.
//   rise 0..1   up from under the boards        lean 0..1   comes right up to the glass
//   look, brow, grin, talk                       his face
//   R, L        each hand: { x, y, s, rot, curl, pose, back, hide }  (x, y in the 400 x 300 picture). Left off = at his side
//   mic         'hand' (in his left) | 'hat' (tucked in the band) | [x, y, rot] (in the air)
//   intern      the Intern is filling in: he has no gloves, he taps the glass with his clipboard
export function hostoOn(o = {}) {
  const rise = o.rise == null ? 1 : o.rise, lean = o.lean || 0;
  const s = mix(92, 158, lean), x = 200 + (o.dx || 0), y = mix(mix(470, 178, rise), 214, lean);
  if (o.intern) { const is = mix(190, 250, lean); quiet(() => drawIntern(x, mix(560, 262, rise) + lean * 30, is, { hat: 'tiny', wave: !!o.talk })); return { x, y, s }; } // no gloves, no microphone: a clipboard
  const L = { dark: 0.12, tint: '#3a0a18', dir: [0.2, -1], shade: 0.3, shadeW: s * 0.1, rim: '#ffd9a0', rimW: s * 0.035, rimA: 0.5 * (o.spotOn == null ? 1 : o.spotOn) };
  quiet(() => sprite('hosto', x, y, s * 2.4, s * 3.2, s * 1.2, s * 2.1, () => {
    drawHosto(0, 0, s, !!o.talk, { hands: false, look: o.look, brow: o.brow, grin: o.grin, noShadow: true, still: lean > 0.5 });
    if (o.mic === 'hat') { ctx.save(); ctx.translate(s * 0.04, -s * 0.67 + (lean > 0.5 ? 0 : Math.sin(t * 2.2) * s * 0.06)); ctx.rotate(0.2); mic(-s * 0.36, -s * 0.34, s * 0.9, -0.55); ctx.restore(); }
  }, L));
  const gs = s * 0.3, bob = lean > 0.5 ? 0 : Math.sin(t * 2.2) * s * 0.06;
  const hand = (h, side) => {
    const d = h || {}; if (d.hide) return;
    const hx = d.x == null ? x + side * s * 0.72 : d.x, hy = d.y == null ? y + s * (side < 0 ? 0.02 : 0.1) + bob + Math.sin(t * 3 + side) * s * 0.04 : d.y, hs = gs * (d.s || 1);
    const holdsMic = side < 0 && (o.mic == null || o.mic === 'hand');
    quiet(() => sprite(side < 0 ? 'handL' : 'handR', hx, hy, hs * 3.4, hs * 3.6, hs * 1.7, hs * 2.1, () => {
      if (holdsMic) mic(0, -hs * 0.3, s * 1.0, d.rot == null ? -0.25 : d.rot);
      glove(0, 0, hs, d.rot == null ? (holdsMic ? -0.25 : 0) : d.rot, { curl: d.curl == null ? (holdsMic ? 0.95 : 0.25) : d.curl, pose: d.pose, back: d.back, flip: side > 0, wiggle: d.wiggle });
    }, { dark: 0.06, tint: '#3a0a18', dir: [0.2, -1], shade: 0.26, shadeW: hs * 0.16 }));
  };
  hand(o.L, -1); hand(o.R, 1);
  if (Array.isArray(o.mic)) quiet(() => mic(o.mic[0], o.mic[1], s, o.mic[2]));
  return { x, y, s };
}
// Rings spreading over the glass from where something hit it or is pushing through. k 0..1
export function ripple(x, y, k, big = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) { const q = clamp(k * 1.3 - i * 0.15); if (q <= 0 || q >= 1) continue; ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - q)})`; ctx.lineWidth = 5 * (1 - q) + 1; wobPath(x, y, (20 + q * 120) * big, (20 + q * 120) * big, 556 + i, 0.03, 18); ctx.stroke(); }
  ctx.restore();
}

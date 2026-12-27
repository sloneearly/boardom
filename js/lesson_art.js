// The small pictures in the how-to-play lessons. The TV (tv_teach.js, tv_mg.js) and the phone (phone.js) draw the same ones,
// so what somebody sees on the TV is what they look for on their phone.
import { ctx, INK, PAPER, wobRect, wobPath, fillStroke, txt, txtFit, drawSoup, quiet } from './draw.js?v=12271139';

// kind: stick, drag, tap, look, win or no (howto.js). About 40 across, around (x, y). now moves it.
export function drawStepPic(kind, x, y, now = 0) {
  quiet(() => {
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (kind === 'stick') { ctx.beginPath(); ctx.arc(0, 0, 19, 0, 7); fillStroke('#e9d9b4', 3.5); ctx.beginPath(); ctx.arc(Math.cos(now * 3) * 7, Math.sin(now * 3) * 7, 9, 0, 7); fillStroke('#ffe08a', 3); }
    else if (kind === 'drag') { const d = Math.sin(now * 3) * 5; for (const [lw, c] of [[10, INK], [5, '#ffe08a']]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.moveTo(-9, -8); ctx.lineTo(-17, 0); ctx.lineTo(-9, 8); ctx.moveTo(9, -8); ctx.lineTo(17, 0); ctx.lineTo(9, 8); ctx.stroke(); } ctx.beginPath(); ctx.arc(d, 0, 6, 0, 7); fillStroke('#fff', 3); }
    else if (kind === 'tap') { const k = (now % 1.2) / 1.2; wobRect(-12, -20, 24, 40, 41, 0.8); fillStroke('#3a2418', 3); ctx.fillStyle = '#ffe08a'; ctx.fillRect(-8, -14, 16, 26); ctx.beginPath(); ctx.arc(0, 0, 4 + k * 12, 0, 7); ctx.strokeStyle = `rgba(217,70,59,${1 - k * 0.8})`; ctx.lineWidth = 3.5; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); fillStroke('#d9463b', 0); }
    else if (kind === 'look') { ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(0, -20, 20, 0); ctx.quadraticCurveTo(0, 20, -20, 0); ctx.closePath(); fillStroke('#fff', 3.5); ctx.beginPath(); ctx.arc(Math.sin(now * 1.7) * 5, 0, 7.5, 0, 7); fillStroke('#4a6fd1', 2.5); ctx.beginPath(); ctx.arc(Math.sin(now * 1.7) * 5, 0, 3, 0, 7); ctx.fillStyle = INK; ctx.fill(); }
    else if (kind === 'win') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + Math.sin(now * 2) * 0.12, r = i % 2 ? 9 : 20; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); fillStroke('#f0c22a', 3.5); }
    else { for (const [lw, c] of [[13, INK], [7, '#e8553a']]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-12, -12); ctx.lineTo(12, 12); ctx.moveTo(12, -12); ctx.lineTo(-12, 12); ctx.stroke(); } }
    ctx.restore();
  });
}
// A phone button with its own word on it, in the color the phone gives it.
export function drawKeycap(label, x, y, w, h, color, down) {
  quiet(() => { wobRect(x - w / 2, y - h / 2 + 5, w, h, 43, 0.8); fillStroke(INK, 0); wobRect(x - w / 2, y - h / 2 + (down ? 3 : 0), w, h, 42, 0.8); fillStroke(color, 3.5); txtFit(label, x, y + 1 + (down ? 3 : 0), w - 12, Math.min(20, h * 0.55), '#fff', 'center', 4); });
}
// The pictures of the board's lessons: soup, coin, die, game, and the ones in EXTRA. r is about half as tall as the picture.
export function lessonPic(kind, x, y, r) {
  quiet(() => {
    if (kind === 'soup') drawSoup(x, y, r * 1.9, false);
    else if (kind === 'coin') for (const [dx, dy] of [[-0.55, 0.4], [0.55, 0.4], [0, -0.35]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * 0.52, 0, 7); fillStroke('#f0c22a', Math.max(2, r * 0.1)); ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * 0.3, 0, 7); ctx.strokeStyle = 'rgba(90,50,10,.55)'; ctx.lineWidth = Math.max(1.5, r * 0.06); ctx.stroke(); }
    else if (kind === 'die') { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.16); wobRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 44, r * 0.03); fillStroke('#fffaf0', Math.max(2.5, r * 0.1)); ctx.fillStyle = INK; for (const [a, b] of [[-1, -1], [1, 1], [0, 0], [1, -1], [-1, 1]]) { ctx.beginPath(); ctx.arc(a * r * 0.45, b * r * 0.45, r * 0.15, 0, 7); ctx.fill(); } ctx.restore(); }
    else if (EXTRA[kind]) { ctx.save(); ctx.translate(x, y); ctx.scale(r / 50, r / 50); EXTRA[kind](); ctx.restore(); }
    else { // two thumbs on a pad
      wobRect(x - r * 1.15, y - r * 0.65, r * 2.3, r * 1.35, 45, r * 0.03); fillStroke('#8a5bd1', Math.max(2.5, r * 0.1));
      ctx.beginPath(); ctx.arc(x - r * 0.55, y, r * 0.36, 0, 7); fillStroke('#e9d9b4', Math.max(2, r * 0.07)); ctx.beginPath(); ctx.arc(x - r * 0.48, y - r * 0.08, r * 0.18, 0, 7); fillStroke('#ffe08a', Math.max(1.5, r * 0.05));
      ctx.beginPath(); ctx.arc(x + r * 0.55, y, r * 0.36, 0, 7); fillStroke('#e8553a', Math.max(2, r * 0.07));
    }
  });
}
// Drawn around 0,0, about 100 across.
const coinAt = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fillStroke('#f0c22a', 5); ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.strokeStyle = 'rgba(90,50,10,.55)'; ctx.lineWidth = 3; ctx.stroke(); };
const chipAt = (x, y, r, c) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fillStroke(c, 5); ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); ctx.lineTo(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94); ctx.stroke(); } };
const guy = (x, y, r, c, n) => { wobPath(x, y, r, r * 1.08, 780 + n, 0.05, 14); fillStroke(c, 5); for (const d of [-0.36, 0.36]) { ctx.beginPath(); ctx.arc(x + d * r, y - r * 0.12, r * 0.24, 0, 7); fillStroke('#fff', 3); ctx.beginPath(); ctx.arc(x + d * r, y - r * 0.12, r * 0.1, 0, 7); ctx.fillStyle = INK; ctx.fill(); } };
const stroke2 = (pts, w, c) => { for (const [lw, col] of [[w + 8, INK], [w, c]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke(); } };
const EXTRA = {
  map() { wobRect(-46, -36, 92, 72, 790, 2); fillStroke('#2f7a5a', 5); ctx.strokeStyle = '#d9c49a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-30, 18); ctx.lineTo(-6, -4); ctx.lineTo(16, 12); ctx.lineTo(32, -18); ctx.stroke(); for (const [a, b, c] of [[-30, 18, '#4a6fd1'], [-6, -4, '#e8553a'], [16, 12, '#f0b02a']]) { ctx.beginPath(); ctx.arc(a, b, 8, 0, 7); fillStroke(c, 3); } drawSoup(32, -20, 26, false); },
  item() { for (const [x, y, a, c] of [[-20, 8, -0.2, '#9af0e0'], [20, -6, 0.18, '#fffaf0']]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); wobRect(-24, -24, 48, 48, 791, 1.5); fillStroke(c, 5); ctx.fillStyle = INK; for (const [p, q] of [[-11, -11], [11, 11], [0, 0]]) { ctx.beginPath(); ctx.arc(p, q, 4.5, 0, 7); ctx.fill(); } ctx.restore(); } },
  pick() { guy(-30, 14, 18, '#5bb04a', 1); guy(30, 14, 18, '#e86fa8', 2); guy(0, 8, 23, '#f0803a', 3); stroke2([[0, -46], [0, -28]], 6, '#ffe08a'); ctx.beginPath(); ctx.moveTo(-13, -32); ctx.lineTo(13, -32); ctx.lineTo(0, -17); ctx.closePath(); fillStroke('#ffe08a', 5); },
  chips() { chipAt(-24, 16, 21, '#d9463b'); chipAt(24, 16, 21, '#4a6fd1'); chipAt(0, -18, 21, '#5bb04a'); },
  double() { coinAt(-30, 0, 17); stroke2([[-6, 0], [6, 0]], 4, '#fff4d6'); coinAt(30, -16, 17); coinAt(30, 18, 17); },
  dirty() { coinAt(-14, 14, 25); ctx.fillStyle = 'rgba(70,90,40,.75)'; for (const [a, b, r] of [[-24, 8, 7], [-6, 22, 6], [-10, 4, 4]]) { wobPath(a, b, r, r, 792 + r, 0.1, 9); ctx.fill(); } ctx.beginPath(); ctx.moveTo(22, -44); ctx.lineTo(44, -34); ctx.quadraticCurveTo(44, -8, 22, 4); ctx.quadraticCurveTo(0, -8, 0, -34); ctx.closePath(); fillStroke('#4a6fd1', 5); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 12; ctx.lineTo(22 + Math.cos(a) * r, -22 + Math.sin(a) * r); } ctx.closePath(); ctx.fillStyle = '#ffe08a'; ctx.fill(); },
  bribe() { coinAt(20, -22, 16); wobRect(-42, -18, 78, 52, 793, 2); fillStroke('#fffaf0', 5); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-40, -15); ctx.lineTo(-3, 12); ctx.lineTo(34, -15); ctx.stroke(); },
  hit() { stroke2([[-32, 32], [32, -34]], 9, '#c9c9d6'); stroke2([[32, 32], [-32, -34]], 9, '#c9c9d6'); stroke2([[-38, 14], [-14, 36]], 8, '#d9463b'); stroke2([[38, 14], [14, 36]], 8, '#d9463b'); },
  side() { guy(-28, 4, 22, '#4a8fd1', 4); guy(28, 4, 22, '#e8553a', 5); coinAt(0, -28, 13); },
};
void PAPER; void txt;

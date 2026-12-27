// The small pictures in the how-to-play lessons. The TV (tv_teach.js, tv_mg.js) and the phone (phone.js) draw the same ones,
// so what somebody sees on the TV is what they look for on their phone.
import { ctx, INK, PAPER, wobRect, wobPath, fillStroke, txt, txtFit, drawSoup, quiet } from './draw.js?v=12270115';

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
// The four pictures of the board lesson: soup, coin, die, game. r is about half as tall as the picture.
export function lessonPic(kind, x, y, r) {
  quiet(() => {
    if (kind === 'soup') drawSoup(x, y, r * 1.9, false);
    else if (kind === 'coin') for (const [dx, dy] of [[-0.55, 0.4], [0.55, 0.4], [0, -0.35]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * 0.52, 0, 7); fillStroke('#f0c22a', Math.max(2, r * 0.1)); ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * 0.3, 0, 7); ctx.strokeStyle = 'rgba(90,50,10,.55)'; ctx.lineWidth = Math.max(1.5, r * 0.06); ctx.stroke(); }
    else if (kind === 'die') { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.16); wobRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 44, r * 0.03); fillStroke('#fffaf0', Math.max(2.5, r * 0.1)); ctx.fillStyle = INK; for (const [a, b] of [[-1, -1], [1, 1], [0, 0], [1, -1], [-1, 1]]) { ctx.beginPath(); ctx.arc(a * r * 0.45, b * r * 0.45, r * 0.15, 0, 7); ctx.fill(); } ctx.restore(); }
    else { // two thumbs on a pad
      wobRect(x - r * 1.15, y - r * 0.65, r * 2.3, r * 1.35, 45, r * 0.03); fillStroke('#8a5bd1', Math.max(2.5, r * 0.1));
      ctx.beginPath(); ctx.arc(x - r * 0.55, y, r * 0.36, 0, 7); fillStroke('#e9d9b4', Math.max(2, r * 0.07)); ctx.beginPath(); ctx.arc(x - r * 0.48, y - r * 0.08, r * 0.18, 0, 7); fillStroke('#ffe08a', Math.max(1.5, r * 0.05));
      ctx.beginPath(); ctx.arc(x + r * 0.55, y, r * 0.36, 0, 7); fillStroke('#e8553a', Math.max(2, r * 0.07));
    }
  });
}
void PAPER; void wobPath; void txt;

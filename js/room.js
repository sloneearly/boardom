// The living room from the opening: the couch, the old TV and what is on it. Shared by the TV (the opening, the
// power button) and the phones (one of the things that should not be there). Needs nothing but draw.js.
import { drawIntern } from './fun_draw.js?v=12101907';
import { ctx, W, H, t, INK, PAPER, hash, wobRect, wobPath, fillStroke, txt, txtFit, quiet, drawBlob, drawHosto, drawSoup } from './draw.js?v=12101907';

const seg = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));
const outCubic = (k) => 1 - Math.pow(1 - k, 3);
export const TVX = 1040, TVY = 372, TVW = 300, TVH = 236; // the TV in the wide shot: centre of the screen and its size

export function hand(x, y, s, rot = 0, grip = 0) { // Hosto's floating glove. grip 0..1 curls the fingers in
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  wobPath(0, 0, s, s * (1 - grip * 0.18), 501, 0.07, 14); fillStroke(PAPER, Math.max(3, s * 0.12));
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, s * 0.08); ctx.lineCap = 'round';
  for (const d of [-0.35, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(s * 0.15 + grip * s * 0.2, d * s); ctx.lineTo(s * (0.62 - grip * 0.3), d * s * 1.1); ctx.stroke(); }
  ctx.lineCap = 'butt'; ctx.restore();
}
// ---------------------------------------------------------------- the living room
// o.picture false: the frame over the couch is empty (one of the route's wrong details)
export function livingRoom(a, o = {}) {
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
  if (o.picture !== false) quiet(() => drawSoup(483, 152, 52, false));
  // floor and rug
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(0, 520, W, H - 520);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 3; for (let x = -100; x < W + 100; x += 120) { ctx.beginPath(); ctx.moveTo(x, 522); ctx.lineTo(x - 70, H); ctx.stroke(); }
  ctx.fillStyle = INK; ctx.fillRect(0, 514, W, 8);
  wobPath(560, 640, 330, 54, 525, 0.03, 24); fillStroke('#8a3a3a', 4);
  // floor lamp, off
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(1230, 540); ctx.lineTo(1230, 250); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1190, 250); ctx.lineTo(1270, 250); ctx.lineTo(1250, 190); ctx.lineTo(1210, 190); ctx.closePath(); fillStroke('#c9b087', 5);
  void a;
}
export function couch(x, y) { // x, y: middle of the seat front
  wobRect(x - 300, y - 210, 600, 140, 531, 3); fillStroke('#b5562f', 5);           // back
  wobRect(x - 300, y - 80, 600, 90, 532, 3); fillStroke('#c96a3a', 5);             // seat
  for (const d of [-1, 1]) { wobRect(x + d * 300 - 46, y - 150, 92, 162, 533 + d, 3); fillStroke('#a94a26', 5); } // arms
  for (const d of [-260, 260]) { ctx.fillStyle = INK; ctx.fillRect(x + d - 10, y + 10, 20, 22); }
}
export const SEAT_Y = 446, SEATS = [330, 440, 550, 660];
export function lighting(light, a) { // the room goes dark, and the TV throws its colour at the couch
  ctx.fillStyle = 'rgba(6,10,24,.5)'; ctx.fillRect(0, 0, W, H);
  if (!light || a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(TVX, TVY, 40, TVX - 200, TVY + 60, 900);
  g.addColorStop(0, light + Math.round(a * 120).toString(16).padStart(2, '0')); g.addColorStop(1, light + '00');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// The TV set. screen(x, y, w, h) draws the picture. on: 0 = off, 1 = on, between = switching.
export function tvSet(cx, cy, sw, sh, on, screen) {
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
    const k = Math.min(1, on), open = k < 1 ? outCubic(seg(k, 0.25, 1)) : 1, line = Math.min(1, k * 4);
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
export function staticNoise(x, y, w, h) {
  ctx.fillStyle = '#777'; ctx.fillRect(x, y, w, h);
  const f = Math.floor(t * 30);
  for (let i = 0; i < 260; i++) { const v = hash(i, f) > 0.5 ? '#ddd' : '#333'; ctx.fillStyle = v; ctx.fillRect(x + hash(i, f, 1) * w, y + hash(i, f, 2) * h, 6 + hash(i, f, 3) * 20, 3 + hash(i, f, 4) * 4); }
}
export function bars(x, y, w, h) {
  const cols = ['#e6e6e6', '#e6e63a', '#3ae6e6', '#3ae63a', '#e63ae6', '#e63a3a', '#3a3ae6'];
  cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x + i * w / 7, y, w / 7 + 1, h * 0.72); });
  ctx.fillStyle = '#16161e'; ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
  txt('PLEASE STAND BY', x + w / 2, y + h * 0.86, Math.round(h * 0.09), '#e6e6e6', 'center');
}
export function news(x, y, w, h) {
  ctx.fillStyle = '#25456e'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 6; i++) ctx.fillRect(x + i * w / 6, y, w / 12, h * 0.7);
  drawBlob(x + w * 0.5, y + h * 0.62, h * 0.42, 'doux', { mood: 'sad' });
  wobRect(x + w * 0.12, y + h * 0.56, w * 0.76, h * 0.2, 551, 2); fillStroke('#c98a4a', 3);
  ctx.fillStyle = '#d9463b'; ctx.fillRect(x, y + h * 0.8, w, h * 0.2);
  txtFit('NOTHING HAPPENED TODAY', x + w / 2, y + h * 0.9, w * 0.9, Math.round(h * 0.08), '#fff4d6', 'center');
}
export function hostoShow(x, y, w, h, rise, talking, intern = false) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#a81f2c'); g.addColorStop(1, '#5c0f18');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(30,0,8,.4)'; ctx.lineWidth = w * 0.03; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x + i * w / 7, y); ctx.quadraticCurveTo(x + i * w / 7 - w * 0.03, y + h / 2, x + i * w / 7, y + h); ctx.stroke(); }
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(x + (i + 0.5) * w / 9, y + h * 0.06, h * 0.025, 0, 7); ctx.fillStyle = (i + Math.floor(t * 4)) % 2 ? '#ffe08a' : '#8a6a3a'; ctx.fill(); }
  if (intern) drawIntern(x + w * 0.5, y + h * (1.95 - 0.7 * rise), h * 0.9, { hat: 'tiny', wave: talking }); // Hosto is late. The Intern is filling in
  else drawHosto(x + w * 0.5, y + h * (1.35 - 0.7 * rise), h * 0.5, talking);
}


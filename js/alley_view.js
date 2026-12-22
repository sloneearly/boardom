// BLOB ALLEY from behind the ball: the bowler's phone, and the monitor that hangs over the lane on the TV.
// bowlView(g, x, y, w, h, st, now): st = { ph, aim, pow, ball: [x, y off centre], pins: [[x, y off centre, down, who, hopping]], chars }
import { drawBlob, useCtx } from './draw.js?v=12221636';
const INK = '#2a160c', CREAM = '#fff4d6', X1 = 868, FOUL = 150, HW = 96;
const text = (g, s, x, y, size, color = CREAM, align = 'center', lw = 4) => { g.font = size + 'px VCR, monospace'; g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = INK; g.fillStyle = color; g.strokeText(s, x, y); g.fillText(s, x, y); };
export function bowlView(g, x, y, w, h, st, now, o = {}) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const bg = g.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, '#1a1030'); bg.addColorStop(0.4, '#3a2166'); bg.addColorStop(1, '#2a1b3a'); g.fillStyle = bg; g.fillRect(x, y, w, h);
  if (!st || !st.pins) { text(g, o.idle || 'BLOB ALLEY', x + w / 2, y + h / 2, Math.max(12, h * 0.08)); g.restore(); return; }
  const ball = st.ball, camX = (ball ? ball[0] : FOUL) - 78, camL = (ball ? ball[1] : st.aim || 0) * 0.7, F = w * 0.95, HOR = y + h * 0.3, CAMH = 40;
  const P = (wx, wy, up = 0) => { const z = Math.max(8, wx - camX); return [x + w / 2 + (wy - camL) * F / z, HOR + (CAMH - up) * F / z, F / z]; };
  // neon over the pin deck
  for (let i = 0; i < 5; i++) { g.fillStyle = ['#ff5aa8', '#7dff8a', '#ffe08a', '#9ad6ff', '#ff5aa8'][i]; g.globalAlpha = 0.55 + 0.3 * Math.sin(now / 300 + i); g.fillRect(x + w * (0.2 + i * 0.13), HOR - h * 0.16, w * 0.08, h * 0.03); } g.globalAlpha = 1;
  const quad = (a, b, c, d2, fill) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d2[0], d2[1]); g.closePath(); g.fillStyle = fill; g.fill(); };
  const zn = camX + 24, zf = X1 + 30;
  quad(P(zn, -HW - 22), P(zf, -HW - 22), P(zf, HW + 22), P(zn, HW + 22), '#2a2233'); // gutters
  quad(P(zn, -HW), P(zf, -HW), P(zf, HW), P(zn, HW), '#e0a860');
  quad(P(600, -HW), P(zf, -HW), P(zf, HW), P(600, HW), '#f0c078');
  g.strokeStyle = 'rgba(120,70,30,.35)'; g.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { const a = P(zn, i * 27), b = P(zf, i * 27); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  for (let i = -2; i <= 2; i++) { const a = P(330 + Math.abs(i) * 14, i * 30), s2 = a[2]; g.fillStyle = '#8a5a3a'; g.beginPath(); g.moveTo(a[0], a[1] - 9 * s2); g.lineTo(a[0] - 5 * s2, a[1] + 5 * s2); g.lineTo(a[0] + 5 * s2, a[1] + 5 * s2); g.closePath(); g.fill(); }
  { const a = P(zf, -HW - 22, 0), b = P(zf, HW + 22, 90); g.fillStyle = '#17121f'; g.fillRect(a[0], b[1], b[0] - a[0], a[1] - b[1]); }
  // the pins, far ones first
  const pins = st.pins.map((q, i) => [q, i]).sort((a, b) => b[0][0] - a[0][0]);
  for (const [q] of pins) {
    if (q[0] - camX < 14) continue; const up = q[4] ? 26 : 0, [sx, sy, k] = P(q[0], q[1], up), [, gy] = P(q[0], q[1], 0), s = 44 * k;
    g.fillStyle = 'rgba(20,8,30,.3)'; g.beginPath(); g.ellipse(sx, gy, s * 0.4, s * 0.1, 0, 0, 7); g.fill();
    if (q[2]) { g.save(); g.translate(sx, gy); g.rotate(1.3); g.globalAlpha = 0.6; }
    else { g.save(); g.translate(sx, sy); }
    if (q[3] >= 0 && st.chars && st.chars[q[3]]) { const old = useCtx(g); try { drawBlob(0, 0, s, st.chars[q[3]], { mood: q[2] ? 'ko' : q[4] ? 'shock' : 'scared' }); } catch (e) {} useCtx(old); }
    else { g.lineWidth = Math.max(1.5, s * 0.07); g.strokeStyle = INK; g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(0, -s * 0.3, s * 0.2, s * 0.3, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(0, -s * 0.72, s * 0.13, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#d9463b'; g.fillRect(-s * 0.13, -s * 0.62, s * 0.26, s * 0.06); }
    g.restore();
  }
  // the ball
  { const bx = ball ? ball[0] : FOUL, byy = ball ? ball[1] : st.aim || 0, [sx, sy, k] = P(bx, byy, 20), r = 22 * k;
    if (!ball) { g.setLineDash([6, 8]); g.strokeStyle = 'rgba(255,244,214,.8)'; g.lineWidth = 3; const a = P(bx + 30, byy), b = P(bx + 330, byy); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); }
    g.fillStyle = 'rgba(20,8,30,.35)'; g.beginPath(); g.ellipse(sx, sy + r * 0.9, r, r * 0.25, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fillStyle = o.ballColor || '#e86fa8'; g.fill(); g.lineWidth = Math.max(2, r * 0.12); g.strokeStyle = INK; g.stroke();
    const a2 = ball ? now / 60 : 0; g.fillStyle = INK; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(sx + Math.cos(a2 + i * 0.8) * r * 0.4, sy + Math.sin(a2 + i * 0.8) * r * 0.4 - r * 0.2, r * 0.11, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(sx - r * 0.4, sy - r * 0.45, r * 0.22, r * 0.12, -0.6, 0, 7); g.fill();
  }
  if (st.ph === 'aim') { // the power bar
    const bw = w * 0.5, bx0 = x + w / 2 - bw / 2, by0 = y + h * 0.06, pw = (st.pow || 0) / 100;
    g.fillStyle = 'rgba(20,8,30,.6)'; g.strokeStyle = INK; g.lineWidth = 3; g.fillRect(bx0, by0, bw, h * 0.05); g.fillStyle = pw > 0.8 ? '#ff5a3a' : '#ffe08a'; g.fillRect(bx0, by0, bw * pw, h * 0.05); g.strokeRect(bx0, by0, bw, h * 0.05);
    text(g, 'POWER', x + w / 2, by0 + h * 0.11, Math.max(8, h * 0.045), CREAM, 'center', 3);
  }
  if (st.of > 1) text(g, `BALL ${st.no} OF ${st.of}`, x + w - 6, y + h - 8, Math.max(8, h * 0.05), '#ffe08a', 'right', 3);
  g.restore();
}

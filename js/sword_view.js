// PROP SWORD DUEL from behind the sword. The phones draw this, and the TV draws it twice, inside the two old TV sets
// beside the arena. swordView(g, x, y, w, h, st, now):
//   st.me / st.op = [line, state, ms left in that state, hearts, line of the swing]   line 0 HIGH, 1 MID, 2 LOW
//   st.oc the other blob, st.on their name, st.max hearts at the start, st.txt a word to flash, st.rx when this arrived
import { drawBlob, useCtx } from './draw.js?v=12171845';

const INK = '#2a160c', CREAM = '#fff4d6', WIND = 520;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const LINE_Y = [0.24, 0.5, 0.78], NAMES = ['HIGH', 'MID', 'LOW'];

function blade(g, hx, hy, ang, len, wid, col, glow) {
  g.save(); g.translate(hx, hy); g.rotate(ang); g.lineJoin = 'round';
  if (glow > 0) { g.globalAlpha = glow * 0.5; g.fillStyle = '#ff5a3a'; g.beginPath(); g.ellipse(len * 0.55, 0, len * 0.6, wid * 1.6, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  g.lineWidth = Math.max(2, wid * 0.22); g.strokeStyle = INK;
  g.fillStyle = '#3b2a1a'; g.fillRect(-len * 0.16, -wid * 0.3, len * 0.18, wid * 0.6); g.strokeRect(-len * 0.16, -wid * 0.3, len * 0.18, wid * 0.6);
  g.fillStyle = '#f0c22a'; g.fillRect(0, -wid * 0.95, wid * 0.5, wid * 1.9); g.strokeRect(0, -wid * 0.95, wid * 0.5, wid * 1.9);
  g.fillStyle = col; g.beginPath(); if (g.roundRect) g.roundRect(wid * 0.5, -wid * 0.5, len, wid, wid * 0.5); else g.rect(wid * 0.5, -wid * 0.5, len, wid); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(wid, -wid * 0.3, len * 0.8, wid * 0.2);
  g.restore();
}
function heart(g, x, y, r, on) {
  g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.7, y - r * 1.2, x, y - r * 0.35); g.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.9); g.closePath();
  g.fillStyle = on ? '#e8324a' : 'rgba(42,22,12,.45)'; g.fill(); g.lineWidth = Math.max(1.5, r * 0.22); g.strokeStyle = INK; g.stroke();
}
const text = (g, s, x, y, size, color = CREAM, align = 'center', lw = 4) => { g.font = size + 'px VCR, monospace'; g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = INK; g.fillStyle = color; g.strokeText(s, x, y); g.fillText(s, x, y); };

export function swordView(g, x, y, w, h, st, now, o = {}) {
  if (!st || !st.me || !st.op) { g.fillStyle = '#2a1b32'; g.fillRect(x, y, w, h); text(g, o.idle || 'WAITING', x + w / 2, y + h / 2, Math.max(12, h * 0.09)); return; }
  const el = Math.max(0, now - (st.rx || now)), me = st.me, op = st.op;
  const left = (f) => Math.max(0, f[2] - el), mySt = left(me) <= 0 && me[1] !== 'guard' ? 'guard' : me[1], opSt = left(op) <= 0 && op[1] !== 'guard' ? 'guard' : op[1];
  const tsec = now / 1000, cx = x + w / 2, by = y + h * 0.9, s = h * 0.5, myCol = o.myColor || '#e8553a', opCol = o.opColor || '#4a6fd1';
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const hurt = mySt === 'hurt', stun = mySt === 'stun';
  if (stun) { g.translate(cx, y + h / 2); g.rotate(Math.sin(tsec * 14) * 0.035); g.translate(-cx, -y - h / 2); }
  // ---- the set: a painted castle wall and a floor of boards
  const bg = g.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, '#3b2a5a'); bg.addColorStop(0.62, '#7a4a6a'); bg.addColorStop(0.63, '#8a5a3a'); bg.addColorStop(1, '#5a3a22'); g.fillStyle = bg; g.fillRect(x, y, w, h);
  g.fillStyle = '#4b3570'; for (let i = 0; i < 7; i++) g.fillRect(x + i * w / 6 - w * 0.05, y + h * 0.2, w * 0.1, h * 0.43); g.fillRect(x, y + h * 0.28, w, h * 0.35);
  g.fillStyle = 'rgba(255,224,138,.16)'; g.beginPath(); g.ellipse(cx, by - s * 0.02, w * 0.36, h * 0.07, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(42,22,12,.25)'; g.lineWidth = 2; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(cx + i * w * 0.08, y + h * 0.63); g.lineTo(cx + i * w * 0.26, y + h); g.stroke(); }
  // ---- the other fighter
  const p = opSt === 'wind' ? clamp(1 - left(op) / WIND) : 0, q = opSt === 'strike' ? clamp(1 - left(op) / 200) : 0, ol = opSt === 'wind' || opSt === 'strike' ? op[4] : op[0];
  const scale = opSt === 'strike' ? 1.12 + q * 0.16 : opSt === 'hurt' ? 0.9 : opSt === 'wind' ? 1 - p * 0.05 : 1, os = s * scale;
  const ox = cx + (opSt === 'hurt' ? Math.sin(tsec * 40) * w * 0.012 : opSt === 'stun' ? Math.sin(tsec * 5) * w * 0.03 : 0), oy = by - (opSt === 'hurt' ? h * 0.03 : 0);
  if (st.oc) { const old = useCtx(g); try { drawBlob(ox, oy, os, st.oc, { mood: opSt === 'wind' ? 'angry' : opSt === 'stun' ? 'dizzy' : opSt === 'hurt' ? 'shock' : opSt === 'strike' ? 'effort' : '', rot: opSt === 'stun' ? Math.sin(tsec * 5) * 0.2 : opSt === 'wind' ? -0.06 * p : 0 }); } catch (e) {} useCtx(old); }
  else { g.fillStyle = '#c9a35a'; g.strokeStyle = INK; g.lineWidth = Math.max(2, os * 0.06); g.beginPath(); g.ellipse(ox, oy - os * 0.5, os * 0.36, os * 0.5, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(ox - os * 0.14, oy - os * 0.62); g.lineTo(ox - os * 0.04, oy - os * 0.54); g.moveTo(ox + os * 0.04, oy - os * 0.62); g.lineTo(ox + os * 0.14, oy - os * 0.54); g.stroke(); g.fillStyle = '#8a5a3a'; g.fillRect(ox - os * 0.05, oy - os * 0.04, os * 0.1, os * 0.1); } // the dummy: a sack on a stick
  // their sword
  if (opSt !== 'strike') {
    let hx = ox + os * 0.46, hy = oy - os * [0.98, 0.52, 0.2][ol], ang = [-2.97, -2.1, 2.8][ol];
    if (opSt === 'wind') { hx += os * [-0.16, 0.2, 0.06][ol] * p; hy -= os * [0.14, 0, -0.04][ol] * p; ang = lerp(ang, [-1.35, -0.3, 1.0][ol], p); }
    if (opSt === 'stun') { hy = oy - os * 0.3; ang = 1.75 + Math.sin(tsec * 6) * 0.15; }
    blade(g, hx, hy, ang, os * 0.86, os * 0.13, opCol, opSt === 'wind' ? 0.4 + p * 0.6 : 0);
  } else { // the swing comes at the camera: a big arc on the line it was aimed at
    const ly = y + h * LINE_Y[ol]; g.globalAlpha = 0.85; g.strokeStyle = opCol; g.lineCap = 'round'; g.lineWidth = h * 0.13 * (0.6 + q * 0.6);
    g.beginPath(); if (ol === 0) { g.moveTo(cx + w * 0.1, y - h * 0.05); g.quadraticCurveTo(cx - w * 0.1, y + h * 0.3, cx - w * 0.04, y + h * lerp(0.2, 0.75, q)); } else { g.moveTo(x + w * 0.95, ly - h * 0.06); g.quadraticCurveTo(cx, ly + h * 0.07, x + w * lerp(0.8, 0.08, q), ly); } g.stroke();
    g.strokeStyle = '#fffbe6'; g.lineWidth *= 0.3; g.stroke(); g.globalAlpha = 1; g.lineCap = 'butt';
  }
  if (opSt === 'stun') for (let i = 0; i < 3; i++) { const a = tsec * 5 + i * 2.09; text(g, '*', ox + Math.cos(a) * os * 0.4, oy - os * 1.06 + Math.sin(a) * os * 0.08, os * 0.2, '#ffe08a', 'center', 3); }
  // where their swing is going: HIGH, MID or LOW, lit while they wind up
  { const px0 = x + w * 0.86, pw = w * 0.1, ph = h * 0.085;
    for (let i = 0; i < 3; i++) { const yy = y + h * (0.2 + i * 0.105), hot = opSt === 'wind' && ol === i, grd = opSt === 'guard' && op[0] === i; g.fillStyle = hot ? (Math.floor(tsec * 12) % 2 ? '#ff5a3a' : '#ffb09a') : grd ? opCol : 'rgba(20,8,30,.55)'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(px0, yy, pw, ph, 4); else g.rect(px0, yy, pw, ph); g.fill(); g.stroke(); text(g, hot ? '!' : NAMES[i][0], px0 + pw / 2, yy + ph * 0.74, ph * 0.66, hot || grd ? '#fff' : '#cdb8ee', 'center', 2); } }
  // their hearts and name
  for (let i = 0; i < (st.max || 3); i++) heart(g, cx + (i - ((st.max || 3) - 1) / 2) * h * 0.075, y + h * 0.09, h * 0.028, i < op[3]);
  if (st.on) text(g, st.on, cx, y + h * 0.185, Math.max(9, h * 0.05), CREAM, 'center', 3);
  // ---- my own sword, in front of everything
  const mp = mySt === 'wind' ? clamp(1 - left(me) / WIND) : 0, mq = mySt === 'strike' ? clamp(1 - left(me) / 320) : 0, ml = mySt === 'wind' || mySt === 'strike' ? me[4] : me[0];
  if (mySt === 'strike') {
    const ly = y + h * LINE_Y[ml]; g.strokeStyle = myCol; g.lineCap = 'round'; g.lineWidth = h * 0.1; g.globalAlpha = 1 - mq * 0.5;
    g.beginPath(); if (ml === 0) { g.moveTo(x + w * 0.8, y + h * 0.95); g.quadraticCurveTo(x + w * 0.7, y + h * 0.05, cx, y + h * lerp(0.1, 0.5, mq)); } else { g.moveTo(x + w * 0.98, y + h * 0.95); g.quadraticCurveTo(x + w * 0.9, ly, x + w * lerp(0.8, 0.3, mq), ly); } g.stroke(); g.globalAlpha = 1; g.lineCap = 'butt';
  } else {
    // held low on the right, so the other fighter's face is never covered: the tip points up for HIGH, flat for LOW
    let hx = x + w * 0.9, hy = y + h * 0.99, ang = [-2.0, -2.5, -2.98][ml];
    if (mySt === 'wind') { hx += w * 0.1 * mp; hy += h * 0.04 * mp; ang += 0.35 * mp; }
    if (stun) { hy = y + h * 1.02; ang = Math.PI + 0.9; }
    blade(g, hx, hy, ang, w * 0.5, h * 0.075, myCol, mySt === 'wind' ? 0.3 + mp * 0.5 : 0);
  }
  // my guard, on the left edge: which line the stick is holding
  { const gw = w * 0.11, gh = h * 0.1;
    for (let i = 0; i < 3; i++) { const yy = y + h * LINE_Y[i] - gh / 2, on = me[0] === i && mySt === 'guard', sw = (mySt === 'wind') && me[4] === i; g.fillStyle = sw ? '#ff8a5a' : on ? myCol : 'rgba(20,8,30,.5)'; g.strokeStyle = on || sw ? CREAM : INK; g.lineWidth = on || sw ? 3 : 2; g.beginPath(); if (g.roundRect) g.roundRect(x + w * 0.02, yy, gw, gh, 5); else g.rect(x + w * 0.02, yy, gw, gh); g.fill(); g.stroke(); text(g, NAMES[i], x + w * 0.02 + gw / 2, yy + gh * 0.68, Math.max(7, gh * 0.42), on || sw ? '#fff' : '#cdb8ee', 'center', 2); } }
  for (let i = 0; i < (st.max || 3); i++) heart(g, x + w * 0.2 + i * h * 0.085, y + h * 0.93, h * 0.032, i < me[3]);
  if (hurt) { g.fillStyle = `rgba(217,70,59,${0.45 * clamp(left(me) / 750)})`; g.fillRect(x, y, w, h); }
  if (st.txt && el < 900) { const k = Math.min(1, el / 90); text(g, st.txt, cx, y + h * 0.42, Math.max(12, h * (st.txt.length > 12 ? 0.075 : 0.13)) * (0.6 + 0.4 * k), st.txt[0] === 'O' || st.txt.startsWith('BLOCKED! You') ? '#ff9a8a' : '#ffe08a', 'center', 5); }
  g.restore();
}

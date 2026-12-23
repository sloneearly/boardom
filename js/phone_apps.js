// The touch games, one small app each. phone_touch.js runs them (see the top of that file for the hooks).
//   dial    SAFECRACKER          face    MAKEUP DEPARTMENT          climb    CLIMB THE BILLBOARD
import { APPS } from './phone_touch.js?v=12221806';
import { outlined } from './phone_big5.js?v=12221806';
import { drawFace, facePart, faceBase } from './face_art.js?v=12221806';
const INK = '#2a160c', CREAM = '#fff4d6';
const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const fitText = (g, s, x, y, maxW, size, color, lw = 0) => { g.font = size + 'px VCR, monospace'; const tw = g.measureText(s).width; if (tw > maxW) size = Math.max(8, size * maxW / tw); if (lw) outlined(g, s, x, y, size, color, 'center', lw); else { g.font = size + 'px VCR, monospace'; g.textAlign = 'center'; g.fillStyle = color; g.fillText(s, x, y); } };

// ---------------------------------------------------------------- SAFECRACKER: the dial
// v: n (numbers on the dial), combo [a, b, c], fake [a, b, c] or null, drift, rivals [[id, name, char]]
const dialGeom = (st) => { const b = st.box, R = Math.min(b.w * 0.4, (b.h - 150) * 0.44), cx = b.x + b.w / 2, cy = b.y + 74 + R; return { cx, cy, R }; };
const off = (st, x) => { const N = st.v.n; let e = (((st.val - x) % N) + N) % N; if (e > N / 2) e -= N; return e; };
function turn(st, dn, now) {
  if (now < st.jamUntil || st.found >= 3) return;
  const N = st.v.n, dt = Math.max(0.004, (now - st.lastTurn) / 1000); st.lastTurn = now; st.spd = st.spd * 0.6 + (Math.abs(dn) / Math.min(dt, 0.1)) * 0.4;
  const tgt = st.combo[st.found], fk = st.fakes && st.fakes[st.found], stiff = st.spd < 26 && (Math.abs(off(st, tgt)) < 3 || (fk != null && Math.abs(off(st, fk)) < 3));
  const before = Math.floor(st.val * 2); st.val = (((st.val + dn * (stiff ? 0.38 : 1)) % N) + N) % N; st.stiff = stiff; st.moved = now;
  if (stiff && Math.floor(st.val * 2) !== before) { st.tickAt = now; st.buzz(6); st.snd('tick'); }
  if (st.v.drift && st.spd > 34) { st.fast += dt; if (st.fast > 0.35) { st.fast = 0; st.combo[st.found] = (tgt + 6 + Math.floor(Math.random() * 12)) % N; st.note = 'Too fast. The number moved.'; st.noteAt = now; st.buzz(40); } } else st.fast = Math.max(0, st.fast - dt * 0.5);
}
APPS.dial = {
  init(st, v) { const now = performance.now(); Object.assign(st, { val: Math.floor(Math.random() * v.n), found: 0, hold: 0, jams: 0, jamUntil: 0, lastTurn: now, lastDraw: now, spd: 0, grab: null, sentAt: 0, sentVal: -9, tickAt: -9999, moved: now, fakes: v.fake ? v.fake.slice() : null, combo: v.combo.slice(), fast: 0, note: '', noteAt: -9999, chips: [], foundAt: -9999, stiff: false }); },
  probe(st) { return { val: st.val, tgt: st.combo[st.found], fake: st.fakes && st.fakes[st.found], found: st.found, jams: st.jams, jammed: performance.now() < st.jamUntil, hold: st.hold, chips: st.chips }; },
  cast(st, m) { if (m.jam) { st.jamUntil = performance.now() + m.jam; st.hold = 0; st.grab = null; } },
  down(st, x, y, id) {
    for (const c of st.chips) if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) { st.send({ act: 'jam', pid: c.id }); st.buzz(20); return; }
    const { cx, cy, R } = dialGeom(st); if (Math.hypot(x - cx, y - cy) < R * 1.35) st.grab = { id, a: Math.atan2(y - cy, x - cx) };
  },
  move(st, x, y, id) { const gq = st.grab; if (!gq || gq.id !== id) return; const { cx, cy } = dialGeom(st), a = Math.atan2(y - cy, x - cx); let da = a - gq.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; gq.a = a; turn(st, (-da / (Math.PI * 2)) * st.v.n, performance.now()); },
  up(st, x, y, id) { if (st.grab && st.grab.id === id) st.grab = null; },
  wheel(st, dy) { turn(st, clamp(dy / 60, -1.5, 1.5), performance.now()); },
  draw(g, st, now, b) {
    const { cx, cy, R } = dialGeom(st), N = st.v.n, dt = Math.min(0.05, (now - st.lastDraw) / 1000); st.lastDraw = now;
    const kx = (st.keys.ArrowRight || st.keys.d ? 1 : 0) - (st.keys.ArrowLeft || st.keys.a ? 1 : 0); if (kx) turn(st, kx * 13 * dt, now);
    if (now - st.moved > 200) { st.spd *= 0.8; }
    const jammed = now < st.jamUntil, open = st.found >= 3, tgt = st.combo[st.found], fk = st.fakes && st.fakes[st.found];
    const onReal = !open && Math.abs(off(st, tgt)) < 0.6, onFake = !open && fk != null && Math.abs(off(st, fk)) < 0.6, still = now - st.moved > 130;
    if ((onReal || onFake) && still && !jammed) st.hold += dt / 0.9; else st.hold = Math.max(0, st.hold - dt * 3);
    if (st.hold >= 1) { st.hold = 0;
      if (onReal) { st.found++; st.foundAt = now; st.send({ act: 'num' }); st.snd('ok'); st.buzz([30, 30, 60]); st.spd = 0; }
      else { st.fakes[st.found] = null; st.jamUntil = now + 1200; st.note = 'A FAKE. Jammed.'; st.noteAt = now; st.send({ act: 'fake' }); st.buzz([80, 40, 80]); st.flash('#d9463b'); } }
    if (now - st.sentAt > 140 && Math.abs(st.val - st.sentVal) > 0.15) { st.sentAt = now; st.sentVal = st.val; st.send({ act: 'dial', a: Math.round(st.val * 10) / 10 }); }
    // the door
    g.fillStyle = '#5a6672'; rr(g, b.x + 6, b.y + 4, b.w - 12, b.h - 8, 18); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(b.x + 16, b.y + 12, b.w - 32, 8);
    for (const [fx, fy] of [[0.07, 0.03], [0.93, 0.03], [0.07, 0.97], [0.93, 0.97]]) { g.beginPath(); g.arc(b.x + b.w * fx, b.y + b.h * fy + (fy < 0.5 ? 14 : -14), 6, 0, 7); g.fillStyle = '#3a444e'; g.fill(); g.lineWidth = 2.5; g.stroke(); }
    // three bolts: green with its number once found
    for (let i = 0; i < 3; i++) { const x = cx + (i - 1) * Math.min(92, b.w * 0.26), y = b.y + 36, got = i < st.found, cur = i === st.found && !open;
      rr(g, x - 36, y - 20, 72, 40, 10); g.fillStyle = got ? '#5bb04a' : cur ? (Math.sin(now / 160) > 0 ? '#f0c22a' : '#c99a1a') : '#2a3038'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      g.fillStyle = got ? '#fff' : cur ? INK : '#6a7480'; g.font = '22px VCR, monospace'; g.textAlign = 'center'; g.fillText(got ? String(st.v.combo ? st.combo[i] : '') : cur ? '?' : '-', x, y + 8); }
    // the dial
    const sh = now - st.tickAt < 70 ? (Math.random() - 0.5) * 3 : 0;
    g.save(); g.translate(cx + sh, cy);
    if (st.stiff && now - st.moved < 400 || onReal || onFake) { g.beginPath(); g.arc(0, 0, R * 1.1, 0, 7); g.fillStyle = `rgba(255,200,60,${onReal || onFake ? 0.5 : 0.28})`; g.fill(); }
    g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = '#1c1a22'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    g.save(); g.rotate((-st.val / N) * Math.PI * 2);
    for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2 - Math.PI / 2, big = k % 5 === 0; g.strokeStyle = big ? CREAM : '#9a94a8'; g.lineWidth = big ? 3.5 : 2; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97); g.lineTo(Math.cos(a) * R * (big ? 0.84 : 0.9), Math.sin(a) * R * (big ? 0.84 : 0.9)); g.stroke();
      if (big) { g.save(); g.translate(Math.cos(a) * R * 0.71, Math.sin(a) * R * 0.71); g.rotate(a + Math.PI / 2); g.fillStyle = CREAM; g.font = Math.round(R * 0.15) + 'px VCR, monospace'; g.textAlign = 'center'; g.fillText(String(k), 0, R * 0.05); g.restore(); } }
    g.beginPath(); g.arc(0, 0, R * 0.5, 0, 7); g.fillStyle = '#c2ccd4'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; g.strokeStyle = 'rgba(42,22,12,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.4, Math.sin(a) * R * 0.4); g.lineTo(Math.cos(a) * R * 0.48, Math.sin(a) * R * 0.48); g.stroke(); }
    g.restore();
    if (st.hold > 0) { g.beginPath(); g.arc(0, 0, R * 0.3, -Math.PI / 2, -Math.PI / 2 + st.hold * Math.PI * 2); g.strokeStyle = '#5bb04a'; g.lineWidth = R * 0.12; g.stroke(); }
    g.fillStyle = INK; g.font = Math.round(R * 0.26) + 'px VCR, monospace'; g.textAlign = 'center'; g.fillText(String(Math.round(st.val) % N), 0, R * 0.09);
    g.restore();
    // the notch at the top: white, amber when it is stiff, green when you are on a number
    g.beginPath(); g.moveTo(cx, cy - R + 10); g.lineTo(cx - 14, cy - R - 16); g.lineTo(cx + 14, cy - R - 16); g.closePath(); g.fillStyle = onReal || onFake ? '#7dff8a' : st.stiff && now - st.moved < 500 ? '#f0c22a' : CREAM; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    if (now - st.tickAt < 120) { g.strokeStyle = '#ffe08a'; g.lineWidth = 3; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * 20, cy - R - 12); g.lineTo(cx + sx * 34, cy - R - 22); g.stroke(); } }
    // what to do, in a line
    const y0 = cy + R + 34, line = open ? 'OPEN!' : jammed ? 'JAMMED' : now - st.noteAt < 1800 ? st.note : onReal || onFake ? 'HOLD STILL' : st.stiff && now - st.moved < 500 ? 'Close. Slowly now.' : `Number ${st.found + 1} of 3. Turn the dial.`;
    fitText(g, line, cx, y0, b.w - 30, open ? 34 : 19, open ? '#7dff8a' : jammed ? '#ff9a8a' : CREAM, 5);
    if (jammed) { g.fillStyle = 'rgba(217,70,59,.3)'; g.beginPath(); g.arc(cx, cy, R * 1.05, 0, 7); g.fill(); g.strokeStyle = '#d9463b'; g.lineWidth = 10; g.beginPath(); g.moveTo(cx - R * 0.7, cy - R * 0.7); g.lineTo(cx + R * 0.7, cy + R * 0.7); g.moveTo(cx + R * 0.7, cy - R * 0.7); g.lineTo(cx - R * 0.7, cy + R * 0.7); g.stroke(); }
    // jams: a chip for each rival
    st.chips = [];
    if (st.jams > 0 && !open && (st.v.rivals || []).length) {
      const rv = st.v.rivals, cols = rv.length > 4 ? 4 : rv.length, cwid = Math.min(120, (b.w - 24) / cols - 6), ch2 = 34, rows = Math.ceil(rv.length / cols), yb = Math.min(b.y + b.h - 14 - rows * (ch2 + 6), y0 + 40);
      fitText(g, `JAM A RIVAL (${st.jams}):`, cx, yb - 6, b.w - 30, 15, '#ffe08a', 4);
      rv.forEach((r, i) => { const col = i % cols, row = Math.floor(i / cols), n2 = Math.min(cols, rv.length - row * cols), x = cx + (col - (n2 - 1) / 2) * (cwid + 6) - cwid / 2, y = yb + 4 + row * (ch2 + 6); st.chips.push({ id: r[0], x, y, w: cwid, h: ch2 }); rr(g, x, y, cwid, ch2, 9); g.fillStyle = '#d9463b'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke(); fitText(g, r[1], x + cwid / 2, y + 23, cwid - 10, 15, CREAM); });
    }
  },
};

// ---------------------------------------------------------------- MAKEUP DEPARTMENT: the face and the tray
// v: face { name, color, parts [...] }, look (true while the photo is on the TV). The TV then sends { ph: 'work', ms } and { ph: 'done' }.
const faceGeom = (st) => { const b = st.box, S = Math.min(b.w * 0.96, (b.h - 26) * 0.62), cx = b.x + b.w / 2, cy = b.y + 22 + S / 2, r = S * 0.36, u = S * 0.3, trayY = b.y + 26 + S, trayH = Math.max(60, b.h - S - 26 - 66), slY = b.y + b.h - 32; return { S, cx, cy, r, u, trayY, trayH, slY, sx0: b.x + 54, sx1: b.x + b.w - 54 }; };
APPS.face = {
  init(st, v) { Object.assign(st, { face: v.face, parts: v.face.parts.map(() => null), sel: -1, work: !v.look, done: false, endAt: 0, total: 1, drag: null, sentAt: 0, dirty: false }); },
  probe(st) { const q = faceGeom(st); return { work: st.work, parts: st.parts, sel: st.sel, geom: q, n: st.face.parts.length }; },
  cast(st, m) { if (m.ph === 'work') { st.work = true; st.endAt = performance.now() + m.ms; st.total = m.ms; } if (m.ph === 'done') { st.work = false; st.done = true; st.drag = null; } },
  slot(st, i) { const q = faceGeom(st), n = st.face.parts.length; return [st.box.x + ((i + 0.5) * st.box.w) / n, q.trayY + q.trayH * 0.5, Math.min(q.u * 0.8, (st.box.w / n) * 0.8, q.trayH * 0.8)]; },
  down(st, x, y, id) {
    if (!st.work) return; const q = faceGeom(st);
    if (y > q.slY - 26 && st.sel >= 0 && st.parts[st.sel]) { st.drag = { id, slider: true }; APPS.face.move(st, x, y, id); return; }
    let best = -1, bd = 1e9; st.parts.forEach((p, i) => { const [px, py, rad] = p ? [q.cx + p[0] * q.r, q.cy + p[1] * q.r, q.u * p[2] * 0.6 + 14] : (() => { const s = APPS.face.slot(st, i); return [s[0], s[1], s[2] * 0.6 + 16]; })(); const dd = Math.hypot(x - px, y - py); if (dd < rad && dd < bd) { bd = dd; best = i; } });
    if (best < 0) return; st.sel = best; st.buzz(8);
    const p = st.parts[best]; st.drag = { id, i: best, dx: p ? q.cx + p[0] * q.r - x : 0, dy: p ? q.cy + p[1] * q.r - y : 0 }; if (!p) { st.parts[best] = [(x - q.cx) / q.r, (y - q.cy) / q.r, 1]; st.dirty = true; }
  },
  move(st, x, y, id) {
    const dg = st.drag; if (!dg || dg.id !== id || !st.work) return; const q = faceGeom(st);
    if (dg.slider) { const p = st.parts[st.sel]; if (p) { p[2] = Math.round((0.5 + clamp((x - q.sx0) / (q.sx1 - q.sx0)) * 1.1) * 100) / 100; st.dirty = true; } return; }
    const p = st.parts[dg.i]; if (p) { p[0] = clamp((x + dg.dx - q.cx) / q.r, -1.5, 1.5); p[1] = clamp((y + dg.dy - q.cy) / q.r, -1.6, 1.9); st.dirty = true; }
  },
  up(st, x, y, id) { const dg = st.drag; if (!dg || dg.id !== id) return; st.drag = null; if (!dg.slider) { const q = faceGeom(st), p = st.parts[dg.i]; if (p && q.cy + p[1] * q.r > q.trayY + 6) { st.parts[dg.i] = null; } st.dirty = true; } },
  draw(g, st, now, b) {
    const q = faceGeom(st), face = st.face, n = face.parts.length;
    if (st.dirty && now - st.sentAt > 180) { st.dirty = false; st.sentAt = now; st.send({ act: 'face', f: st.parts.map((p) => (p ? [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100, p[2]] : null)) }); }
    // a mirror with bulbs round it
    rr(g, b.x + 8, b.y + 18, b.w - 16, q.S + 4, 18); g.fillStyle = '#f7d9e8'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    rr(g, b.x + 22, b.y + 30, b.w - 44, q.S - 20, 12); g.fillStyle = st.work ? '#dff3f7' : '#b8c4cc'; g.fill(); g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 7; i++) for (const yy of [b.y + 24, b.y + 16 + q.S]) { g.beginPath(); g.arc(b.x + 30 + (i * (b.w - 60)) / 6, yy, 5, 0, 7); g.fillStyle = (i + Math.floor(now / 400)) % 2 ? '#ffe08a' : '#fff4d6'; g.fill(); g.lineWidth = 2; g.stroke(); }
    if (!st.work) {
      g.globalAlpha = 0.35; faceBase(g, q.cx, q.cy, q.S, face); g.globalAlpha = 1;
      fitText(g, st.done ? 'BRUSHES DOWN' : 'LOOK AT THE TV', q.cx, q.cy - 6, b.w - 50, 30, '#ffe08a', 6); fitText(g, st.done ? '' : 'Remember where everything is.', q.cx, q.cy + 26, b.w - 50, 15, CREAM, 4);
      if (st.done) drawFace(g, q.cx, q.cy, q.S, face, st.parts); return;
    }
    drawFace(g, q.cx, q.cy, q.S, face, st.parts, st.sel);
    // the tray
    rr(g, b.x + 8, q.trayY + 4, b.w - 16, q.trayH - 4, 12); g.fillStyle = '#8a5a3a'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    let left = 0; st.parts.forEach((p, i) => { if (p) return; left++; const [sx, sy, su] = APPS.face.slot(st, i); facePart(g, face.parts[i], sx, sy, su, face, i === st.sel); });
    if (!left) fitText(g, 'All on. Fix what looks wrong.', q.cx, q.trayY + q.trayH * 0.5 + 6, b.w - 40, 15, CREAM);
    // the size slider, for the part you touched last
    const p = st.sel >= 0 ? st.parts[st.sel] : null, k = p ? clamp((p[2] - 0.5) / 1.1) : 0.45;
    g.globalAlpha = p ? 1 : 0.4; g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.sx0, q.slY); g.lineTo(q.sx1, q.slY); g.stroke(); g.strokeStyle = CREAM; g.lineWidth = 6; g.stroke(); g.lineCap = 'butt';
    g.beginPath(); g.arc(q.sx0 + (q.sx1 - q.sx0) * k, q.slY, 17, 0, 7); g.fillStyle = '#e86fa8'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.fillStyle = CREAM; g.font = '13px VCR, monospace'; g.textAlign = 'center'; g.fillText('small', b.x + 26, q.slY + 5); g.fillText('BIG', b.x + b.w - 26, q.slY + 5); g.globalAlpha = 1;
    if (st.endAt) { const kk = clamp((st.endAt - now) / st.total); g.fillStyle = INK; g.fillRect(b.x + 8, b.y + 4, b.w - 16, 9); g.fillStyle = kk < 0.25 ? '#ff5a3a' : '#7dff8a'; g.fillRect(b.x + 10, b.y + 6, (b.w - 20) * kk, 5); }
  },
};

// ---------------------------------------------------------------- CLIMB THE BILLBOARD: the holds near you
// v: holds [[col, row, kind]] (kind 0 solid, 1 loose, 2 the top), at, reach, rows, who { pid: color }, me.
// The TV then sends { cl: { st: { holdId: 1 wobbling | 2 gone | 3 pasted over }, pos: { pid: holdId }, bucket: col or null } }.
const HOLD_COL = ['#e8553a', '#f0c22a', '#5bb04a', '#4a8fd1', '#e86fa8', '#8a5bd1', '#f07a2a'];
const climbGeom = (st) => { const b = st.box, U = Math.min(b.w / 5.2, b.h / 5.6); return { U, ox: b.x + b.w / 2, oy: b.y + b.h * 0.6 }; };
APPS.climb = {
  init(st, v) { const h = v.holds[v.at] || [4, 0, 0]; Object.assign(st, { H: v.holds, at: v.at, stt: {}, pos: {}, bucket: null, poster: null, cam: [h[0], h[1]], tapAt: -9999, tapXY: null, slipAt: -9999 }); },
  probe(st) { const q = climbGeom(st), me = st.H[st.at]; return { at: st.at, me, near: st.H.map((h, i) => ({ id: i, c: h[0], r: h[1], kind: h[2], st: st.stt[i] || 0, x: q.ox + (h[0] - st.cam[0]) * q.U, y: q.oy - (h[1] - st.cam[1]) * q.U, d: Math.hypot(h[0] - me[0], h[1] - me[1]) })).filter((h) => h.d < 3.4 && h.id !== st.at), bucket: st.bucket }; },
  cast(st, m) { if (m.cl) { st.stt = m.cl.st || {}; st.pos = m.cl.pos || {}; const at = st.pos[st.v.me]; if (at != null && at !== st.at) { if (st.H[at][1] < st.H[st.at][1] - 0.4) st.slipAt = performance.now(); st.at = at; } st.bucket = m.cl.bucket; st.poster = m.cl.poster; } },
  down(st, x, y) {
    const q = climbGeom(st); let best = -1, bd = q.U * 0.62;
    st.H.forEach((h, i) => { if (i === st.at) return; const dd = Math.hypot(x - (q.ox + (h[0] - st.cam[0]) * q.U), y - (q.oy - (h[1] - st.cam[1]) * q.U)); if (dd < bd) { bd = dd; best = i; } });
    if (best >= 0) { st.send({ act: 'grab', id: best }); st.tapAt = performance.now(); st.tapXY = [x, y]; st.buzz(10); st.snd('tap'); }
  },
  draw(g, st, now, b) {
    const q = climbGeom(st), U = q.U, me = st.H[st.at]; st.cam[0] += (me[0] - st.cam[0]) * 0.18; st.cam[1] += (me[1] + 0.9 - st.cam[1]) * 0.18;
    const X = (c) => q.ox + (c - st.cam[0]) * U, Y = (r) => q.oy - (r - st.cam[1]) * U;
    g.save(); rr(g, b.x + 4, b.y + 2, b.w - 8, b.h - 6, 14); g.clip();
    // the billboard: paper sheets, a faded giant letter or two, the scaffold behind
    g.fillStyle = '#f3e6c8'; g.fillRect(b.x, b.y, b.w, b.h);
    for (let c = -2; c <= 11; c += 2) { g.fillStyle = 'rgba(42,22,12,.05)'; g.fillRect(X(c - 0.5), b.y, U, b.h); }
    for (let r = -1; r <= st.v.rows + 2; r++) { g.strokeStyle = 'rgba(42,22,12,.1)'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x, Y(r - 0.5)); g.lineTo(b.x + b.w, Y(r - 0.5)); g.stroke(); }
    g.globalAlpha = 0.12; g.fillStyle = '#d9463b'; g.font = Math.round(U * 4.4) + 'px VCR, monospace'; g.textAlign = 'center'; g.fillText('SOUP', X(4), Y(4)); g.fillStyle = '#4a8fd1'; g.fillText('NOW!', X(4), Y(8.6)); g.globalAlpha = 1;
    g.fillStyle = '#6a7480'; g.fillRect(b.x, Y(-0.55), b.w, U * 0.4); g.fillStyle = INK; g.fillRect(b.x, Y(-0.55), b.w, 4); g.fillStyle = '#3a444e'; g.fillRect(b.x, Y(-0.55) + U * 0.4, b.w, b.h);
    // a bucket on its way down this lane
    if (st.bucket != null) { g.fillStyle = `rgba(217,70,59,${0.16 + 0.12 * Math.sin(now / 80)})`; g.fillRect(X(st.bucket - 0.8), b.y, U * 1.6, b.h); outlined(g, 'BUCKET!', clamp(X(st.bucket), b.x + 50, b.x + b.w - 50), b.y + 30, 18, '#ff9a8a', 'center', 4); }
    // how far you can reach
    g.setLineDash([7, 9]); g.strokeStyle = 'rgba(42,22,12,.45)'; g.lineWidth = 3; g.beginPath(); g.arc(X(me[0]), Y(me[1]), st.v.reach * U, 0, 7); g.stroke(); g.setLineDash([]);
    st.H.forEach((h, i) => {
      const x = X(h[0]), y = Y(h[1]); if (y < b.y - U || y > b.y + b.h + U) return; const s2 = st.stt[i] || 0, wob = s2 === 1 ? Math.sin(now / 28 + i) * 4 : 0, rad = U * (h[2] === 2 ? 0.3 : 0.2 + hash(i) * 0.06);
      if (h[1] < 0.3) return; // the ledge is drawn as a plank
      if (s2 === 3) return;
      if (s2 === 2) { g.setLineDash([4, 5]); g.strokeStyle = 'rgba(42,22,12,.3)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rad, 0, 7); g.stroke(); g.setLineDash([]); return; }
      g.save(); g.translate(x + wob, y); g.rotate(hash(i, 3) * 6);
      if (h[2] === 2) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, rr2 = k % 2 ? rad * 0.55 : rad * 1.15; g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } g.closePath(); g.fillStyle = '#ffd23a'; }
      else { g.beginPath(); g.ellipse(0, 0, rad * 1.15, rad * 0.85, 0, 0, 7); g.fillStyle = HOLD_COL[Math.floor(hash(i, 7) * HOLD_COL.length)]; }
      g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      if (h[2] === 1) { g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-rad * 0.5, -rad * 0.3); g.lineTo(0, 0); g.lineTo(-rad * 0.1, rad * 0.4); g.stroke(); }
      g.restore();
      if (h[2] === 2) outlined(g, 'TOP', x, y - rad - 8, 13, '#ffe08a', 'center', 3);
    });
    // a strip pasted over
    if (st.poster) { const y0 = Y(st.poster[1] + 0.5), y1 = Y(st.poster[0] - 0.5); g.fillStyle = '#fffaf0'; g.fillRect(b.x, y0, b.w, y1 - y0); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(b.x - 4, y0, b.w + 8, y1 - y0); fitText(g, 'NEW! ZIMBLORT INSURANCE', b.x + b.w / 2, (y0 + y1) / 2 + 8, b.w - 30, 22, '#8a5bd1'); }
    // everyone else, then you
    for (const pid in st.pos) { if (pid === st.v.me) continue; const h = st.H[st.pos[pid]]; if (!h) continue; g.beginPath(); g.arc(X(h[0]), Y(h[1]) + U * 0.2, U * 0.24, 0, 7); g.fillStyle = (st.v.who || {})[pid] || '#999'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke(); }
    const mx = X(me[0]), my = Y(me[1]) + U * 0.34 + (now - st.slipAt < 300 ? Math.sin(now / 20) * 4 : 0);
    g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx - U * 0.14, my - U * 0.12); g.lineTo(X(me[0]), Y(me[1])); g.stroke(); g.lineCap = 'butt';
    g.beginPath(); g.ellipse(mx, my, U * 0.34, U * 0.36, 0, 0, 7); g.fillStyle = st.myColor; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    for (const sx of [-1, 1]) { g.beginPath(); g.arc(mx + sx * U * 0.11, my - U * 0.06, U * 0.08, 0, 7); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(mx + sx * U * 0.11, my - U * 0.09, U * 0.035, 0, 7); g.fillStyle = INK; g.fill(); }
    if (now - st.tapAt < 220 && st.tapXY) { g.beginPath(); g.arc(st.tapXY[0], st.tapXY[1], 12 + (now - st.tapAt) / 6, 0, 7); g.strokeStyle = 'rgba(255,224,138,.9)'; g.lineWidth = 3; g.stroke(); }
    // how high everyone is
    const bx = b.x + b.w - 16, by0 = b.y + 40, bh = b.h - 70; g.fillStyle = 'rgba(42,22,12,.5)'; g.fillRect(bx - 4, by0, 8, bh);
    for (const pid in st.pos) { const h = st.H[st.pos[pid]]; if (!h) continue; const isMe = pid === st.v.me; g.beginPath(); g.arc(bx, by0 + bh * (1 - h[1] / st.v.rows), isMe ? 8 : 5, 0, 7); g.fillStyle = isMe ? st.myColor : (st.v.who || {})[pid] || '#999'; g.fill(); g.lineWidth = isMe ? 3 : 2; g.strokeStyle = INK; g.stroke(); }
    g.restore(); g.lineWidth = 5; g.strokeStyle = INK; rr(g, b.x + 4, b.y + 2, b.w - 8, b.h - 6, 14); g.stroke();
  },
};

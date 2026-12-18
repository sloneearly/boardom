// More touch apps (phone_touch.js runs them).   scope   THE HIT, for the hitman          gallery   STUDIO TOUR SHOOTOUT
import { APPS } from './phone_touch.js?v=12171939';
import { outlined } from './phone_big5.js?v=12171939';
import { tourTarget, TOUR_R } from './tour_art.js?v=12171939';
const INK = '#2a160c', CREAM = '#fff4d6';
const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const fitText = (g, s, x, y, maxW, size, color, lw = 0) => { g.font = size + 'px VCR, monospace'; const tw = g.measureText(s).width; if (tw > maxW) size = Math.max(8, size * maxW / tw); if (lw) outlined(g, s, x, y, size, color, 'center', lw); else { g.font = size + 'px VCR, monospace'; g.textAlign = 'center'; g.fillStyle = color; g.fillText(s, x, y); } };

// ---------------------------------------------------------------- THE HIT: the scope
// v: box [x0, y0, x1, y1] (the carpet, in the TV's own numbers), shots, marks. The TV sends { cr: [[x, y, waving, facing]] } and { blind: ms }.
// Drag to move the scope. The big button fires at whoever is under the cross.
const figure = (g, x, y, s, wave, f, now) => { g.fillStyle = '#9a9aa6'; g.strokeStyle = INK; g.lineWidth = Math.max(2, s * 0.09); g.beginPath(); g.ellipse(x, y - s * 0.5, s * 0.42, s * 0.5, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(x + f * s * 0.14, y - s * 0.62, s * 0.14, 0, 7); g.fillStyle = '#fffaf0'; g.fill(); g.stroke(); g.beginPath(); g.arc(x + f * s * 0.18, y - s * 0.62, s * 0.06, 0, 7); g.fillStyle = INK; g.fill(); if (wave) { g.lineCap = 'round'; g.lineWidth = s * 0.14; g.strokeStyle = INK; g.beginPath(); g.moveTo(x - f * s * 0.36, y - s * 0.6); g.lineTo(x - f * s * 0.62, y - s * (1.0 + Math.sin(now / 70) * 0.1)); g.stroke(); g.lineCap = 'butt'; } };
const scopeGeom = (st) => { const b = st.box, bh = Math.min(96, b.h * 0.16), R = Math.min(b.w * 0.46, (b.h - bh - 120) * 0.5); return { cx: b.x + b.w / 2, cy: b.y + 40 + R, R, btn: { x: b.x + 14, y: b.y + b.h - bh - 8, w: b.w - 28, h: bh } }; };
APPS.scope = {
  init(st, v) { const [x0, y0, x1, y1] = v.box; Object.assign(st, { cr: [], ax: (x0 + x1) / 2, ay: (y0 + y1) / 2, shots: v.shots, drag: null, blindUntil: 0, sentAt: 0, fireAt: -9999 }); },
  probe(st) { return { ax: st.ax, ay: st.ay, shots: st.shots, n: st.cr.length, btn: scopeGeom(st).btn, cr: st.cr }; },
  cast(st, m) { if (m.cr) st.cr = m.cr; if (m.blind) st.blindUntil = performance.now() + m.blind; },
  fire(st) { if (st.shots <= 0) return; st.fireAt = performance.now(); st.send({ act: 'aim', x: Math.round(st.ax), y: Math.round(st.ay) }); st.send({ act: 'fire' }); st.buzz([40, 30, 90]); },
  down(st, x, y, id) { const q = scopeGeom(st); if (y > q.btn.y - 8) { APPS.scope.fire(st); return; } st.drag = { id, x, y }; },
  move(st, x, y, id) { const dg = st.drag; if (!dg || dg.id !== id) return; const [x0, y0, x1, y1] = st.v.box, k = 0.6; st.ax = clamp(st.ax - (x - dg.x) * k, x0, x1); st.ay = clamp(st.ay - (y - dg.y) * k, y0, y1); dg.x = x; dg.y = y; },
  up(st, x, y, id) { if (st.drag && st.drag.id === id) st.drag = null; },
  key(st, k, down) { if (k === ' ' && down) APPS.scope.fire(st); },
  draw(g, st, now, b) {
    const q = scopeGeom(st), [x0, y0, x1, y1] = st.v.box, Z = 2.6, kx = (st.keys.d || st.keys.ArrowRight ? 1 : 0) - (st.keys.a || st.keys.ArrowLeft ? 1 : 0), ky = (st.keys.s || st.keys.ArrowDown ? 1 : 0) - (st.keys.w || st.keys.ArrowUp ? 1 : 0);
    if (kx || ky) { st.ax = clamp(st.ax + kx * 3, x0, x1); st.ay = clamp(st.ay + ky * 3, y0, y1); }
    if (now - st.sentAt > 110) { st.sentAt = now; st.send({ act: 'aim', x: Math.round(st.ax), y: Math.round(st.ay) }); }
    g.fillStyle = '#17121f'; rr(g, b.x + 4, b.y + 2, b.w - 8, b.h - 6, 14); g.fill();
    g.save(); g.beginPath(); g.arc(q.cx, q.cy, q.R, 0, 7); g.clip();
    const X = (wx) => q.cx + (wx - st.ax) * Z, Y = (wy) => q.cy + (wy - st.ay) * Z;
    g.fillStyle = '#3a2a4a'; g.fillRect(q.cx - q.R, q.cy - q.R, q.R * 2, q.R * 2); g.fillStyle = '#b02a2a'; g.fillRect(X(x0), Y(y0), (x1 - x0) * Z, (y1 - y0) * Z);
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(X(x0 + i * 60), Y(y0), 30 * Z, (y1 - y0) * Z); }
    for (const m of st.v.marks || []) { g.beginPath(); for (let k2 = 0; k2 < 10; k2++) { const a = (k2 / 10) * 6.283 - 1.57, r = (k2 % 2 ? 7 : 16) * Z * 0.6; g.lineTo(X(m[0]) + Math.cos(a) * r, Y(m[1]) + Math.sin(a) * r * 0.6); } g.closePath(); g.fillStyle = '#ffd23a'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
    for (const c of st.cr.slice().sort((a, c2) => a[1] - c2[1])) figure(g, X(c[0]), Y(c[1]) + 12 * Z * 0.5, 30 * Z * 0.5, c[2], c[3], now);
    if (now < st.blindUntil) { g.fillStyle = `rgba(255,255,255,${0.75 + 0.25 * Math.sin(now / 30)})`; g.fillRect(q.cx - q.R, q.cy - q.R, q.R * 2, q.R * 2); }
    if (now - st.fireAt < 120) { g.fillStyle = 'rgba(255,240,180,.6)'; g.fillRect(q.cx - q.R, q.cy - q.R, q.R * 2, q.R * 2); }
    g.restore();
    g.lineWidth = 10; g.strokeStyle = INK; g.beginPath(); g.arc(q.cx, q.cy, q.R, 0, 7); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,60,60,.9)'; g.beginPath(); g.moveTo(q.cx - q.R, q.cy); g.lineTo(q.cx - 14, q.cy); g.moveTo(q.cx + 14, q.cy); g.lineTo(q.cx + q.R, q.cy); g.moveTo(q.cx, q.cy - q.R); g.lineTo(q.cx, q.cy - 14); g.moveTo(q.cx, q.cy + 14); g.lineTo(q.cx, q.cy + q.R); g.stroke(); g.beginPath(); g.arc(q.cx, q.cy, 14, 0, 7); g.stroke();
    if (now < st.blindUntil) outlined(g, 'FLASH! BLINDED', q.cx, q.cy, 22, INK, 'center', 0);
    fitText(g, 'Drag to move the scope. Who walks like a person?', q.cx, b.y + 24, b.w - 30, 14, CREAM);
    for (let i = 0; i < st.v.shots; i++) { g.beginPath(); rr(g, q.cx - st.v.shots * 13 + i * 26, q.cy + q.R + 14, 14, 30, 5); g.fillStyle = i < st.shots ? '#ffd23a' : '#4a4660'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
    const B = q.btn, down = now - st.fireAt < 150; g.fillStyle = INK; rr(g, B.x, B.y + 6, B.w, B.h, 18); g.fill(); g.fillStyle = st.shots > 0 ? '#d9463b' : '#5a4a4a'; rr(g, B.x, B.y + (down ? 5 : 0), B.w, B.h, 18); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); outlined(g, st.shots > 0 ? 'FIRE' : 'NO SHOTS LEFT', q.cx, B.y + B.h * 0.64 + (down ? 5 : 0), st.shots > 0 ? 34 : 20, CREAM, 'center', 5);
  },
};

// ---------------------------------------------------------------- STUDIO TOUR SHOOTOUT: your seat on the tram
// v: seat, seats, ammo, speed, lead. The TV sends { more: [[id, appears, stays, x, y, kind, seat]], now } and { gone: id }.
// Tap a target to shoot it. Six shots, then tap RELOAD. kinds: 0 ghost, 1 bat, 2 gold, 3 stagehand, 4 Zimblort, 5 and 6 fork signs, 7 the ghost train.
const galGeom = (st) => { const b = st.box, rh = Math.min(74, b.h * 0.12); return { x: b.x + 8, y: b.y + 6, w: b.w - 16, h: b.h - rh - 26, re: { x: b.x + 14, y: b.y + b.h - rh - 8, w: b.w * 0.5, h: rh } }; };
const TR = TOUR_R, target = tourTarget;
APPS.gallery = {
  init(st, v) { const now = performance.now(); Object.assign(st, { T: [], gone: {}, t0: now, ammo: v.ammo, score: 0, shotAt: -9999, shotXY: null, pops: [], reAt: -9999 }); },
  probe(st) { const q = galGeom(st), tau = (performance.now() - st.t0) / (st.v.speed || 1); return { tau, ammo: st.ammo, re: q.re, live: st.T.filter((t) => tau > t[1] && tau < t[1] + t[2] && !st.gone[t[0]] && (t[6] < 0 || t[6] === st.v.seat)).map((t) => ({ id: t[0], kind: t[5], x: APPS.gallery.X(st, t), y: q.y + t[4] * q.h })) }; },
  cast(st, m) { if (m.more) { st.T.push(...m.more); if (m.now != null) st.t0 = performance.now() - m.now * (st.v.speed || 1); } if (m.gone != null) st.gone[m.gone] = 1; },
  X(st, t) { const q = galGeom(st); return q.x + clamp(t[3] + (st.v.seat - (st.v.seats - 1) / 2) * 0.035, 0.06, 0.94) * q.w; },
  down(st, x, y) {
    const q = galGeom(st), now = performance.now(), tau = (now - st.t0) / (st.v.speed || 1);
    if (y > q.re.y - 6 && x < q.re.x + q.re.w + 10) { st.ammo = st.v.ammo; st.reAt = now; st.snd('ok'); st.buzz(25); return; }
    if (y > q.y + q.h) return; if (st.ammo <= 0) { st.pops.push({ at: now, text: 'RELOAD!', x, y, c: '#ff9a8a' }); st.buzz(60); return; }
    st.ammo--; st.shotAt = now; st.shotXY = [x, y]; st.buzz(15);
    let best = null, bd = 1e9; for (const t of st.T) { if (tau < t[1] || tau > t[1] + t[2] || st.gone[t[0]] && t[5] < 5 || (t[6] >= 0 && t[6] !== st.v.seat)) continue; const dd = Math.hypot(x - APPS.gallery.X(st, t), y - (q.y + t[4] * q.h)); if (dd < TR[t[5]] * 1.15 && dd < bd) { bd = dd; best = t; } }
    const fx = (x - q.x) / q.w, fy = (y - q.y) / q.h;
    if (best) { if (best[5] < 5) st.gone[best[0]] = 1; st.send({ act: 'hit', id: best[0], x: Math.round(fx * 100) / 100, y: Math.round(fy * 100) / 100 }); const v = [1, 2, 5, -3, -3, 0, 0, 0][best[5]]; st.pops.push({ at: now, text: v > 0 ? '+' + v : v < 0 ? String(v) : best[5] === 7 ? 'HIT' : 'VOTE', x, y, c: v < 0 ? '#ff9a8a' : '#7dff8a' }); }
    else st.send({ act: 'shot', x: Math.round(fx * 100) / 100, y: Math.round(fy * 100) / 100 });
  },
  draw(g, st, now, b) {
    const q = galGeom(st), tau = (now - st.t0) / (st.v.speed || 1), sc = tau * 0.06;
    g.save(); rr(g, q.x, q.y, q.w, q.h, 14); g.clip();
    // the haunted set going past: a moon, a far row of gravestones, a near row of crates to pop up from
    const gr = g.createLinearGradient(0, q.y, 0, q.y + q.h); gr.addColorStop(0, '#1c1238'); gr.addColorStop(1, '#3a2a5a'); g.fillStyle = gr; g.fillRect(q.x, q.y, q.w, q.h);
    g.beginPath(); g.arc(q.x + q.w * 0.78, q.y + q.h * 0.14, 28, 0, 7); g.fillStyle = '#fff4d6'; g.fill();
    for (let i = 0; i < 9; i++) { const x = q.x + ((((i * 97 - sc * 0.5) % (q.w + 120)) + q.w + 120) % (q.w + 120)) - 60, h2 = 40 + hash(i) * 50; g.fillStyle = '#3a2c66'; g.beginPath(); g.moveTo(x - 20, q.y + q.h * 0.62); g.lineTo(x - 20, q.y + q.h * 0.62 - h2); g.arc(x, q.y + q.h * 0.62 - h2, 20, Math.PI, 0); g.lineTo(x + 20, q.y + q.h * 0.62); g.closePath(); g.fill(); }
    g.fillStyle = '#2a1f4a'; g.fillRect(q.x, q.y + q.h * 0.62, q.w, q.h);
    for (let i = 0; i < 4; i++) { const lx = q.x + ((((i * 190 - sc * 1.1) % (q.w + 200)) + q.w + 200) % (q.w + 200)) - 100; g.fillStyle = 'rgba(255,190,90,.18)'; g.beginPath(); g.arc(lx, q.y + q.h * 0.4, 46, 0, 7); g.fill(); g.fillStyle = '#17102a'; g.fillRect(lx - 3, q.y + q.h * 0.4, 6, q.h * 0.3); g.beginPath(); g.arc(lx, q.y + q.h * 0.4, 9, 0, 7); g.fillStyle = '#ffd98a'; g.fill(); }
    for (const t of st.T) { if (tau < t[1] - 100 || tau > t[1] + t[2] + 200 || (t[6] >= 0 && t[6] !== st.v.seat)) continue; if (st.gone[t[0]] && t[5] < 5) continue;
      const k = clamp((tau - t[1]) / 220), out = clamp((t[1] + t[2] - tau) / 220), up = Math.min(k, out), x = APPS.gallery.X(st, t), y = q.y + t[4] * q.h + (1 - up) * 60, r = TR[t[5]] * Math.min(1, q.w / 380);
      g.globalAlpha = up; target(g, t[5], x, y + Math.sin(now / 300 + t[0]) * 4, r, now, t[0]); g.globalAlpha = 1; if (t[5] === 7) outlined(g, 'SHOOT IT!', x, y - r - 12, 18, '#7dff8a', 'center', 4); if (t[6] >= 0) outlined(g, 'ONLY YOU', x, y - r - 8, 11, '#ffe08a', 'center', 3); }
    for (let i = 0; i < 6; i++) { const x = q.x + ((((i * 170 - sc * 1.6) % (q.w + 200)) + q.w + 200) % (q.w + 200)) - 100; g.fillStyle = '#17102a'; g.fillRect(x - 40, q.y + q.h - 46, 80, 60); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x - 40, q.y + q.h - 46, 80, 60); }
    if (now - st.shotAt < 90 && st.shotXY) { g.strokeStyle = '#ffe08a'; g.lineWidth = 4; g.beginPath(); g.moveTo(q.x + q.w / 2, q.y + q.h); g.lineTo(st.shotXY[0], st.shotXY[1]); g.stroke(); g.beginPath(); g.arc(st.shotXY[0], st.shotXY[1], 14, 0, 7); g.stroke(); }
    st.pops = st.pops.filter((p) => now - p.at < 700); for (const p of st.pops) outlined(g, p.text, p.x, p.y - 20 - (now - p.at) / 14, 22, p.c, 'center', 5);
    g.restore(); g.lineWidth = 5; g.strokeStyle = INK; rr(g, q.x, q.y, q.w, q.h, 14); g.stroke();
    // the reload sign and the shots left
    const R = q.re, emp = st.ammo <= 0, lit = now - st.reAt < 160; g.fillStyle = INK; rr(g, R.x, R.y + 5, R.w, R.h, 14); g.fill(); g.fillStyle = emp ? (Math.sin(now / 90) > 0 ? '#ffd23a' : '#f07a2a') : lit ? '#7dff8a' : '#4a5560'; rr(g, R.x, R.y, R.w, R.h, 14); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); outlined(g, 'RELOAD', R.x + R.w / 2, R.y + R.h * 0.64, Math.min(26, R.h * 0.42), CREAM, 'center', 4);
    for (let i = 0; i < st.v.ammo; i++) { const bx = R.x + R.w + 16 + i * ((b.x + b.w - R.x - R.w - 30) / st.v.ammo); rr(g, bx, R.y + 8, 12, R.h - 16, 5); g.fillStyle = i < st.ammo ? '#ffd23a' : '#3a3050'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
  },
};

// ---------------------------------------------------------------- QUIET ON SET: the director's desk
// Four cameras, laid out like the set: 1 2 on top, 3 4 below. Tap one to cut to it. Its red light is on for a moment first.
// The TV sends { h: { live, warm, noise [4], fired, left } }. This page sends { act: 'cam', z }. Keys 1 to 4 work too.
const dirCell = (st, i) => { const b = st.box, top = b.y + 70, w = (b.w - 30) / 2, h = (b.h - 90) / 2 - 6; return { x: b.x + 10 + (i % 2) * (w + 10), y: top + Math.floor(i / 2) * (h + 10), w, h }; };
APPS.director = {
  init(st) { Object.assign(st, { live: 0, warm: null, noise: [0, 0, 0, 0], fired: 0, left: 0, tapAt: -9999 }); },
  probe(st) { return { live: st.live, warm: st.warm, noise: st.noise, cells: [0, 1, 2, 3].map((i) => dirCell(st, i)) }; },
  cut(st, z) { st.send({ act: 'cam', z }); st.tapAt = performance.now(); st.buzz(15); st.snd('tap'); },
  down(st, x, y) { for (let i = 0; i < 4; i++) { const c = dirCell(st, i); if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) APPS.director.cut(st, i); } },
  key(st, k, down) { if (down && '1234'.includes(k)) APPS.director.cut(st, Number(k) - 1); },
  draw(g, st, now, b) {
    fitText(g, 'Cut to a camera. Anyone moving in the live shot is fired.', b.x + b.w / 2, b.y + 22, b.w - 20, 14, CREAM);
    outlined(g, `FIRED ${st.fired}`, b.x + 60, b.y + 54, 20, '#ffe08a', 'center', 4); outlined(g, String(Math.max(0, Math.ceil((st.left || 0) / 1000))), b.x + b.w - 40, b.y + 54, 20, CREAM, 'center', 4);
    for (let i = 0; i < 4; i++) { const c = dirCell(st, i), live = st.live === i, warm = st.warm === i, nz = clamp((st.noise[i] || 0) / 2.5);
      g.fillStyle = INK; rr(g, c.x, c.y + 6, c.w, c.h, 16); g.fill(); g.fillStyle = live ? '#d9463b' : warm ? (Math.sin(now / 70) > 0 ? '#8a3a2a' : '#5a2a2a') : '#2a2f38'; rr(g, c.x, c.y, c.w, c.h, 16); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
      outlined(g, 'CAM ' + (i + 1), c.x + c.w / 2, c.y + c.h * 0.3, Math.min(34, c.w * 0.22), CREAM, 'center', 5);
      fitText(g, live ? 'LIVE' : warm ? 'RED LIGHT...' : 'tap to cut', c.x + c.w / 2, c.y + c.h * 0.48, c.w - 16, live ? 22 : 15, live ? '#ffe08a' : '#cdb8ee');
      // how much is moving in front of this camera
      const mh = c.h * 0.3, mx = c.x + 16, mw = c.w - 32, my = c.y + c.h - mh - 14; g.fillStyle = '#17121f'; rr(g, mx, my, mw, mh, 8); g.fill(); g.lineWidth = 3; g.stroke();
      for (let k = 0; k < 10; k++) { const on = k / 10 < nz + Math.sin(now / 90 + k + i) * 0.04; g.fillStyle = on ? (k > 6 ? '#ff5a3a' : k > 3 ? '#f0c22a' : '#7dff8a') : '#3a3050'; g.fillRect(mx + 6 + k * ((mw - 12) / 10), my + 6, (mw - 12) / 10 - 3, mh - 12); }
      g.fillStyle = CREAM; g.font = '11px VCR, monospace'; g.textAlign = 'center'; g.fillText('MOVEMENT', c.x + c.w / 2, my - 5);
      g.beginPath(); g.arc(c.x + c.w - 20, c.y + 20, 9, 0, 7); g.fillStyle = live || warm ? '#ff3a3a' : '#4a2020'; g.fill(); g.lineWidth = 3; g.stroke(); }
  },
};

// ---------------------------------------------------------------- GETAWAY: the back window
// v: range, driver. The TV sends { rv: { cars: [[kind 0 cop | 1 rival, id, how far behind, across, slowed or stunned, char]], lap, place, slow, fin, hits } }.
// Tap a car to throw a money bag at it. This page sends { act: 'throw', kind, id }.
const rearXY = (st, c) => { const b = st.box, k = clamp(c[2] / (st.v.range + 6)), hz = b.y + b.h * 0.3, y = hz + (1 - k) * (b.h * 0.56), sc = 0.35 + (1 - k) * 0.9; return [b.x + b.w / 2 - (c[3] / 60) * b.w * 0.3 * sc, y, sc]; };
APPS.rear = {
  init(st) { Object.assign(st, { rv: { cars: [], lap: 1, place: 1, hits: 0 }, bagAt: -9999, bagTo: null }); },
  probe(st) { return { rv: st.rv, spots: (st.rv.cars || []).map((c) => { const [x, y] = rearXY(st, c); return { kind: c[0], id: c[1], gap: c[2], x, y }; }) }; },
  cast(st, m) { if (m.rv) st.rv = m.rv; },
  down(st, x, y) {
    const now = performance.now(); if (now - st.bagAt < 600) return; let best = null, bd = 70;
    for (const c of st.rv.cars || []) { const [cx, cy, sc] = rearXY(st, c), dd = Math.hypot(x - cx, y - cy) / Math.max(0.6, sc); if (dd < bd) { bd = dd; best = c; } }
    st.bagAt = now; st.bagTo = [x, y]; st.buzz(20); st.snd('tap'); if (best) st.send({ act: 'throw', kind: best[0], id: best[1] });
  },
  draw(g, st, now, b) {
    const cx = b.x + b.w / 2, hz = b.y + b.h * 0.3, rv = st.rv;
    g.save(); rr(g, b.x + 4, b.y + 2, b.w - 8, b.h - 6, 14); g.clip();
    const sk = g.createLinearGradient(0, b.y, 0, hz); sk.addColorStop(0, '#2a1a5a'); sk.addColorStop(1, '#f08a5a'); g.fillStyle = sk; g.fillRect(b.x, b.y, b.w, b.h);
    for (let i = 0; i < 9; i++) { const x = b.x + ((i * 61 + (now / 40)) % (b.w + 80)) - 40, h = 30 + ((i * 37) % 50); g.fillStyle = '#3a2166'; g.fillRect(x, hz - h, 44, h); g.fillStyle = 'rgba(255,224,138,.7)'; g.fillRect(x + 8, hz - h + 8, 8, 10); g.fillRect(x + 26, hz - h + 20, 8, 10); }
    g.fillStyle = '#3a3a4a'; g.beginPath(); g.moveTo(cx - 26, hz); g.lineTo(cx + 26, hz); g.lineTo(b.x + b.w + 60, b.y + b.h); g.lineTo(b.x - 60, b.y + b.h); g.closePath(); g.fill();
    for (let i = 0; i < 8; i++) { const k = ((i / 8 + now / 900) % 1), y = hz + k * k * (b.h * 0.7), w = 4 + k * 10; g.fillStyle = '#ffe08a'; g.fillRect(cx - w / 2, y, w, 8 + k * 26); } // the centre line, running away from you
    for (const c of (rv.cars || []).slice().sort((a, q) => q[2] - a[2])) { const [x, y, sc] = rearXY(st, c), w = 64 * sc, h = 44 * sc, cop = c[0] === 0, off = c[4];
      g.globalAlpha = off ? 0.55 : 1; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + h * 0.5, w * 0.6, h * 0.18, 0, 0, 7); g.fill();
      rr(g, x - w / 2, y - h / 2, w, h, 8 * sc); g.fillStyle = cop ? '#fffaf0' : '#d9463b'; g.fill(); g.lineWidth = Math.max(2.5, 5 * sc); g.strokeStyle = INK; g.stroke(); g.fillStyle = '#9ad6ff'; g.fillRect(x - w * 0.36, y - h * 0.36, w * 0.72, h * 0.34); g.strokeRect(x - w * 0.36, y - h * 0.36, w * 0.72, h * 0.34);
      if (cop) { g.fillStyle = Math.floor(now / 160) % 2 ? '#ff3a3a' : '#4a8fd1'; g.fillRect(x - w * 0.2, y - h * 0.62, w * 0.18, h * 0.16); g.fillStyle = Math.floor(now / 160) % 2 ? '#4a8fd1' : '#ff3a3a'; g.fillRect(x + w * 0.02, y - h * 0.62, w * 0.18, h * 0.16); }
      for (const sx of [-1, 1]) { g.beginPath(); g.arc(x + sx * w * 0.32, y + h * 0.22, 5 * sc, 0, 7); g.fillStyle = '#ffe08a'; g.fill(); }
      g.globalAlpha = 1; outlined(g, off ? (cop ? 'STUNNED' : 'SLOWED') : cop ? 'COP' : 'RIVAL', x, y - h * 0.8, Math.max(10, 14 * sc), cop ? '#9ad6ff' : '#ff9a8a', 'center', 3); }
    if (now - st.bagAt < 260 && st.bagTo) { const k = (now - st.bagAt) / 260, x = cx + (st.bagTo[0] - cx) * k, y = b.y + b.h - 30 + (st.bagTo[1] - (b.y + b.h - 30)) * k - Math.sin(k * Math.PI) * 60; g.beginPath(); g.arc(x, y, 16 * (1 - k * 0.5), 0, 7); g.fillStyle = '#c9a07a'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); outlined(g, '$', x, y + 6, 16, '#2f8a2f', 'center', 0); }
    // the window frame, and what your driver is up to
    g.lineWidth = 26; g.strokeStyle = '#17121f'; rr(g, b.x + 4, b.y + 2, b.w - 8, b.h - 6, 30); g.stroke();
    g.restore(); g.lineWidth = 5; g.strokeStyle = INK; rr(g, b.x + 4, b.y + 2, b.w - 8, b.h - 6, 14); g.stroke();
    fitText(g, rv.fin ? 'AT THE DOCKS!' : rv.slow ? 'THEY HAVE SLOWED US!' : (rv.cars || []).length ? 'TAP A CAR TO THROW A BAG' : 'Nothing behind. Keep watching.', cx, b.y + 34, b.w - 60, 17, rv.slow ? '#ff9a8a' : CREAM, 4);
    outlined(g, `${['1ST', '2ND', '3RD', '4TH'][Math.max(0, (rv.place || 1) - 1)]}  LAP ${rv.lap || 1}`, cx, b.y + b.h - 40, 20, '#ffe08a', 'center', 5); outlined(g, `${st.v.driver} is driving. Bags on target: ${rv.hits || 0}`, cx, b.y + b.h - 18, 12, CREAM, 'center', 3);
  },
};

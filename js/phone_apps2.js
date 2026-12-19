// More touch apps (phone_touch.js runs them).   rod   CATCH OF THE DAY          desk   LIVE ON AIR
import { APPS } from './phone_touch.js?v=12190940';
import { outlined } from './phone_big5.js?v=12190940';
import { CRASH, PROPS, launch, stepFlight } from './crash_sim.js?v=12190940';
const INK = '#2a160c', CREAM = '#fff4d6';
const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const fitText = (g, s, x, y, maxW, size, color, lw = 0) => { g.font = size + 'px VCR, monospace'; const tw = g.measureText(s).width; if (tw > maxW) size = Math.max(8, size * maxW / tw); if (lw) outlined(g, s, x, y, size, color, 'center', lw); else { g.font = size + 'px VCR, monospace'; g.textAlign = 'center'; g.fillStyle = color; g.fillText(s, x, y); } return size; };

// ---------------------------------------------------------------- CATCH OF THE DAY: the water under your boat
// v: range, depth, kinds [[name, size, points]]. The TV sends { fi: { st, hook [dx, y], tension, pull, k, blips [[dx, y, kind, dir, state]], lines } }.
const rodGeom = (st) => { const b = st.box, btnH = Math.min(96, b.h * 0.17), y0 = b.y + 98, y1 = b.y + b.h - btnH - 44; return { x0: b.x + 10, x1: b.x + b.w - 10, y0, y1, btn: { x: b.x + 14, y: b.y + b.h - btnH - 6, w: b.w - 28, h: btnH }, X: (dx) => b.x + b.w / 2 + (dx / st.v.range) * (b.w / 2 - 14), Y: (dy) => y0 + (dy / st.v.depth) * (y1 - y0) }; };
function fishShape(g, x, y, r, dir, col, big) {
  g.save(); g.translate(x, y); g.scale(dir < 0 ? -1 : 1, 1);
  if (big) { g.beginPath(); g.moveTo(-r * 1.2, 0); g.quadraticCurveTo(0, -r * 0.7, r * 1.3, 0); g.quadraticCurveTo(0, r * 0.6, -r * 1.2, 0); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.moveTo(-r * 0.1, -r * 0.3); g.lineTo(r * 0.1, -r * 0.85); g.lineTo(r * 0.45, -r * 0.25); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-r * 1.2, 0); g.lineTo(-r * 1.7, -r * 0.5); g.lineTo(-r * 1.7, r * 0.5); g.closePath(); g.fill(); g.stroke(); }
  else { g.beginPath(); g.ellipse(0, 0, r, r * 0.58, 0, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.moveTo(-r * 0.85, 0); g.lineTo(-r * 1.5, -r * 0.55); g.lineTo(-r * 1.5, r * 0.55); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(r * 0.5, -r * 0.12, Math.max(1.5, r * 0.13), 0, 7); g.fillStyle = INK; g.fill(); }
  g.restore();
}
const FCOL = ['#9ad6ff', '#7dff8a', '#ffb05a', '#b08a6a', '#c9c9d6'];
APPS.rod = {
  init(st) { Object.assign(st, { fi: { st: 'idle', hook: null, tension: 0, pull: false, blips: [], lines: [], k: -1 }, aim: null, reel: false, reelId: null }); },
  probe(st) { const q = rodGeom(st); return { fi: st.fi, reel: st.reel, btn: q.btn, mid: [q.X(0), q.Y(0)], sx: (q.x1 - q.x0 - 8) / 2 / st.v.range, sy: (q.y1 - q.y0) / st.v.depth, y0: q.y0 }; },
  cast(st, m) { if (m.fi) st.fi = m.fi; },
  setReel(st, on) { if (st.reel !== on) { st.reel = on; st.send({ act: 'reel', on: on ? 1 : 0 }); if (on) st.buzz(10); } },
  down(st, x, y, id) {
    const q = rodGeom(st), b = q.btn;
    if (y > b.y - 8) { st.reelId = id; APPS.rod.setReel(st, true); return; }
    if (st.fi.st === 'idle' && y > q.y0 - 10) st.aim = { id, x, y };
  },
  move(st, x, y, id) { if (st.aim && st.aim.id === id) { st.aim.x = x; st.aim.y = y; } },
  up(st, x, y, id) {
    if (st.reelId === id) { st.reelId = null; APPS.rod.setReel(st, false); }
    const a = st.aim; if (a && a.id === id) { st.aim = null; const q = rodGeom(st), dx = ((a.x - (st.box.x + st.box.w / 2)) / (st.box.w / 2 - 14)) * st.v.range, dy = ((a.y - q.y0) / (q.y1 - q.y0)) * st.v.depth; if (dy > 20) { st.send({ act: 'cast', dx: Math.round(dx), dy: Math.round(dy) }); st.snd('tap'); st.buzz(12); } }
  },
  key(st, k, down) { if (k === ' ') APPS.rod.setReel(st, down); },
  draw(g, st, now, b) {
    const q = rodGeom(st), f = st.fi, cx = b.x + b.w / 2;
    g.save(); rr(g, b.x + 4, b.y + 2, b.w - 8, b.h - 6, 14); g.clip();
    g.fillStyle = '#bfe6f2'; g.fillRect(b.x, b.y, b.w, q.y0 - b.y); // air
    const gr = g.createLinearGradient(0, q.y0, 0, q.y1 + 40); gr.addColorStop(0, '#2f9fb0'); gr.addColorStop(1, '#0f3f5a'); g.fillStyle = gr; g.fillRect(b.x, q.y0, b.w, b.h);
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(b.x + b.w * (0.1 + i * 0.26), q.y0); g.lineTo(b.x + b.w * (0.2 + i * 0.26), q.y0); g.lineTo(b.x + b.w * (0.05 + i * 0.26) + Math.sin(now / 900 + i) * 20, q.y1 + 40); g.lineTo(b.x + b.w * (-0.1 + i * 0.26), q.y1 + 40); g.closePath(); g.fill(); }
    // the fish finder: a ring that sweeps out from the boat
    const sw = (now / 1400) % 1; g.strokeStyle = `rgba(125,255,138,${0.5 * (1 - sw)})`; g.lineWidth = 3; g.beginPath(); g.arc(cx, q.y0, sw * (q.y1 - q.y0) * 1.1, 0.05, Math.PI - 0.05); g.stroke();
    for (let d2 = 100; d2 <= st.v.depth; d2 += 100) { g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1.5; g.setLineDash([4, 8]); g.beginPath(); g.moveTo(b.x, q.Y(d2)); g.lineTo(b.x + b.w, q.Y(d2)); g.stroke(); g.setLineDash([]); }
    // other people's lines near you
    for (const [bdx, hdx, hy, col, fight] of f.lines || []) { g.strokeStyle = col; g.lineWidth = fight ? 4 : 2.5; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(q.X(bdx), q.y0); g.lineTo(q.X(hdx), q.Y(hy)); g.stroke(); g.globalAlpha = 1; if (fight) outlined(g, 'CUT?', q.X(hdx), q.Y(hy) - 12, 11, '#ffe08a', 'center', 3); }
    // fish
    const sc = (q.y1 - q.y0) / st.v.depth;
    for (const [dx, dy, k, dir, state] of f.blips || []) { const K = st.v.kinds[k] || ['', 12, 0], x = q.X(dx), y = q.Y(dy); g.globalAlpha = state === 1 ? 0.45 : 1; fishShape(g, x, y, K[1] * Math.max(0.9, sc), dir, state === 2 ? '#ffe08a' : FCOL[k], k === 4); g.globalAlpha = 1; if (state === 2) outlined(g, 'LOOSE', x, y - K[1] - 6, 11, '#ffe08a', 'center', 3); }
    // the boat and you
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(b.x, q.y0 - 2, b.w, 4);
    g.beginPath(); g.moveTo(cx - 46, q.y0 - 16); g.lineTo(cx + 46, q.y0 - 16); g.lineTo(cx + 34, q.y0 + 8); g.lineTo(cx - 34, q.y0 + 8); g.closePath(); g.fillStyle = '#c98a4a'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(cx - 8, q.y0 - 28, 15, 0, 7); g.fillStyle = st.myColor; g.fill(); g.stroke(); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + 4, q.y0 - 24); g.lineTo(cx + 30, q.y0 - 46); g.stroke();
    // your line
    if (f.hook) { const hx = q.X(f.hook[0]), hy = q.Y(f.hook[1]); g.strokeStyle = f.pull ? '#ff5a3a' : CREAM; g.lineWidth = f.pull ? 4 + Math.sin(now / 40) : 3; g.beginPath(); g.moveTo(cx + 30, q.y0 - 46); g.lineTo(hx, hy); g.stroke(); if (f.st === 'fight') { const K = st.v.kinds[f.k] || ['', 12, 0]; fishShape(g, hx, hy + 4, K[1] * Math.max(0.9, sc), Math.sin(now / 120) > 0 ? 1 : -1, FCOL[f.k] || FCOL[0], f.k === 4); } else { g.strokeStyle = CREAM; g.lineWidth = 3; g.beginPath(); g.arc(hx, hy + 5, 5, -0.5, Math.PI); g.stroke(); } }
    if (st.aim && f.st === 'idle') { g.setLineDash([6, 7]); g.strokeStyle = 'rgba(255,244,214,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + 30, q.y0 - 46); g.lineTo(st.aim.x, clamp(st.aim.y, q.y0 + 10, q.y1)); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(st.aim.x, clamp(st.aim.y, q.y0 + 10, q.y1), 9, 0, 7); g.stroke(); }
    g.restore(); g.lineWidth = 5; g.strokeStyle = INK; rr(g, b.x + 4, b.y + 2, b.w - 8, b.h - 6, 14); g.stroke();
    // what to do
    const line = f.st === 'idle' ? 'Drag in the water, let go to cast.' : f.st === 'sink' ? 'Sinking...' : f.st === 'wait' ? 'Waiting for a bite. REEL brings it back.' : f.pull ? (st.reel ? 'LET GO! IT IS PULLING!' : 'Wait for it...') : 'REEL! REEL!';
    fitText(g, line, cx, b.y + 30, b.w - 30, f.st === 'fight' ? 20 : 15, f.st === 'fight' && f.pull ? '#ff9a8a' : '#17121f', f.st === 'fight' ? 0 : 0);
    // tension, then the REEL button
    const t0 = q.btn.y - 30; g.fillStyle = INK; rr(g, b.x + 14, t0, b.w - 28, 18, 8); g.fill(); const tk = clamp(f.tension); g.fillStyle = tk > 0.75 ? '#ff5a3a' : tk > 0.45 ? '#f0c22a' : '#7dff8a'; rr(g, b.x + 17, t0 + 3, (b.w - 34) * tk, 12, 6); g.fill(); g.fillStyle = CREAM; g.font = '11px VCR, monospace'; g.textAlign = 'center'; g.fillText('LINE STRAIN', cx, t0 + 13);
    const B = q.btn, hot = f.st === 'fight' && !f.pull, bad = f.st === 'fight' && f.pull; g.fillStyle = INK; rr(g, B.x, B.y + 6, B.w, B.h, 18); g.fill(); g.fillStyle = bad ? '#d9463b' : hot ? '#5bb04a' : '#3f8fa8'; rr(g, B.x, B.y + (st.reel ? 5 : 0), B.w, B.h, 18); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    outlined(g, bad ? 'LET GO' : 'HOLD: REEL', cx, B.y + B.h * 0.62 + (st.reel ? 5 : 0), Math.min(34, B.h * 0.4), CREAM, 'center', 5);
  },
};

// ---------------------------------------------------------------- LIVE ON AIR: your desk and your order
// v: ctrls [[name, type, value, category]] with type tog | lvl (1-5) | dial (1-3) | btn. The TV sends { ord: { text, ms } } or { ord: null }.
const CAT = { lights: '#f0c22a', sound: '#5bb04a', camera: '#4a8fd1', words: '#e86fa8' };
const deskGeom = (st) => { const b = st.box, n = st.C.length, cols = st.land ? 3 : 2, rows = Math.ceil(n / cols), top = b.y + Math.min(132, b.h * 0.26), gh = b.y + b.h - top - 8, cw = (b.w - 16) / cols, chh = gh / rows; return { top, cols, rows, cell: (i) => ({ x: b.x + 8 + (i % cols) * cw + 4, y: top + Math.floor(i / cols) * chh + 4, w: cw - 8, h: chh - 8 }) }; };
const parts = (c, r) => { // the touchable bits of one control, inside its cell r
  const y0 = r.y + r.h * 0.4, room = r.h * 0.52, h = Math.min(room, 84), y = y0 + (room - h) / 2;
  if (c.type === 'tog') { const w = Math.min(r.w * 0.74, 150), th = Math.min(h, w * 0.5); return [{ v: c.v ? 0 : 1, x: r.x + (r.w - w) / 2, y: y0 + (room - th) / 2, w, h: th }]; }
  if (c.type === 'btn') { const w = Math.min(r.w * 0.7, h * 1.5); return [{ v: 1, x: r.x + (r.w - w) / 2, y, w, h }]; }
  const k = c.type === 'dial' ? 3 : 5, w = (r.w - 8) / k; return Array.from({ length: k }, (_, i) => ({ v: i + 1, x: r.x + 4 + i * w, y, w: w - 3, h }));
};
APPS.desk = {
  init(st, v) { Object.assign(st, { C: v.ctrls.map(([name, type, val, cat]) => ({ name, type, v: val, cat, at: -9999 })), ord: null, ordAt: 0, okAt: -9999, badAt: -9999 }); },
  probe(st) { const q = deskGeom(st); return { ord: st.ord, ctrls: st.C.map((c, i) => ({ name: c.name, type: c.type, v: c.v, parts: parts(c, q.cell(i)) })) }; },
  cast(st, m) { if (m.ord !== undefined) { st.ord = m.ord; st.ordAt = performance.now(); } if (m.ok) st.okAt = performance.now(); if (m.bad) st.badAt = performance.now(); },
  down(st, x, y) {
    const q = deskGeom(st);
    st.C.forEach((c, i) => { for (const p of parts(c, q.cell(i))) if (x > p.x && x < p.x + p.w && y > p.y - 6 && y < p.y + p.h + 6) { if (c.type !== 'btn') c.v = p.v; c.at = performance.now(); st.send({ act: 'set', i, v: p.v }); st.buzz(12); st.snd('tap'); } });
  },
  draw(g, st, now, b) {
    const q = deskGeom(st), cx = b.x + b.w / 2;
    // the order card
    const oh = q.top - b.y - 10, ok = now - st.okAt < 500, bad = now - st.badAt < 600;
    rr(g, b.x + 8, b.y + 4, b.w - 16, oh, 14); g.fillStyle = ok ? '#c9f0b0' : bad ? '#ffb8a8' : st.ord ? '#fffaf0' : '#cfc6b4'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    if (st.ord) { const k = clamp(1 - (now - st.ordAt) / st.ord.ms);
      g.fillStyle = '#d9463b'; g.font = '13px VCR, monospace'; g.textAlign = 'center'; g.fillText('SAY IT OUT LOUD:', cx, b.y + 24);
      const words = st.ord.text.split(' '), half = Math.ceil(words.length / 2), l1 = st.ord.text.length > 18 ? words.slice(0, half).join(' ') : st.ord.text, l2 = st.ord.text.length > 18 ? words.slice(half).join(' ') : '';
      const size = Math.min(30, oh * 0.24); fitText(g, l1, cx, b.y + 28 + (oh - 52) * (l2 ? 0.36 : 0.56), b.w - 40, size, INK); if (l2) fitText(g, l2, cx, b.y + 28 + (oh - 52) * 0.36 + size * 1.1, b.w - 40, size, INK);
      g.fillStyle = INK; rr(g, b.x + 20, b.y + oh - 16, b.w - 40, 12, 6); g.fill(); g.fillStyle = k < 0.3 ? '#ff5a3a' : '#5bb04a'; rr(g, b.x + 22, b.y + oh - 14, (b.w - 44) * k, 8, 4); g.fill(); }
    else fitText(g, ok ? 'DONE!' : 'Listen. Somebody needs you.', cx, b.y + oh * 0.56, b.w - 40, 18, INK);
    // the desk
    st.C.forEach((c, i) => { const r = q.cell(i), lit = now - c.at < 180;
      rr(g, r.x, r.y, r.w, r.h, 12); g.fillStyle = '#2a2f38'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.fillStyle = CAT[c.cat] || '#999'; g.fillRect(r.x + 3, r.y + 3, r.w - 6, 7);
      fitText(g, c.name, r.x + r.w / 2, r.y + r.h * 0.3, r.w - 12, Math.min(18, r.h * 0.2), CREAM);
      for (const p of parts(c, r)) { const on = c.type === 'tog' ? !!c.v : c.type === 'btn' ? lit : c.v === p.v;
        if (c.type === 'tog') { rr(g, p.x, p.y, p.w, p.h, p.h / 2); g.fillStyle = c.v ? '#5bb04a' : '#5a6672'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(c.v ? p.x + p.w - p.h / 2 : p.x + p.h / 2, p.y + p.h / 2, p.h / 2 - 5, 0, 7); g.fillStyle = CREAM; g.fill(); g.stroke(); g.fillStyle = CREAM; g.font = Math.min(15, p.h * 0.34) + 'px VCR, monospace'; g.textAlign = 'center'; g.fillText(c.v ? 'ON' : 'OFF', c.v ? p.x + p.w * 0.32 : p.x + p.w * 0.68, p.y + p.h * 0.62); }
        else if (c.type === 'btn') { g.beginPath(); g.ellipse(p.x + p.w / 2, p.y + p.h / 2 + 5, p.w / 2, p.h / 2, 0, 0, 7); g.fillStyle = '#7a1f1f'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.ellipse(p.x + p.w / 2, p.y + p.h / 2 + (lit ? 4 : 0), p.w / 2, p.h / 2, 0, 0, 7); g.fillStyle = lit ? '#ff8a6a' : '#d9463b'; g.fill(); g.stroke(); fitText(g, 'HIT', p.x + p.w / 2, p.y + p.h * 0.62 + (lit ? 4 : 0), p.w - 10, Math.min(18, p.h * 0.36), CREAM); }
        else { rr(g, p.x, p.y, p.w, p.h, 8); g.fillStyle = on ? CAT[c.cat] : '#4a5560'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = on ? INK : '#c9c9d6'; g.font = Math.min(22, p.h * 0.46) + 'px VCR, monospace'; g.textAlign = 'center'; g.fillText(String(p.v), p.x + p.w / 2, p.y + p.h * 0.66); } } });
  },
};

// ---------------------------------------------------------------- CRASH TEST BLOBS: the needle, then the flight
// v: set [[x, z, kind]], speed. The TV sends { ph: 'count' }, { ph: 'go', p }, { gone: id }, { ph: 'done' }.
// This phone flies its own blob and tells the TV about it. Drag left and right to steer, hold TUCK to dive.
const cannonBtn = (st) => { const b = st.box, w = Math.min(150, b.w * 0.4), h = Math.min(92, b.h * 0.16); return { x: b.x + b.w - w - 12, y: b.y + b.h - h - 14, w, h }; };
APPS.cannon = {
  init(st, v) { Object.assign(st, { ph: 'aim', set: v.set.map(([x, z, kind], id) => ({ id, x, z, kind })), gone: {}, power: null, needle: 0, t0: performance.now(), f: null, steer: 0, drag: null, tuck: false, tuckId: null, last: performance.now(), sentAt: 0, got: 0, pops: [], landed: false }); },
  probe(st) { return { ph: st.ph, power: st.power, needle: st.needle, f: st.f && { x: st.f.x, y: st.f.y, z: st.f.z, vx: st.f.vx, done: st.f.done }, got: st.got, btn: cannonBtn(st) }; },
  cast(st, m) { if (m.ph === 'count') st.ph = 'count'; if (m.ph === 'go') { st.ph = 'fly'; st.f = launch(m.p); st.f.z = m.z || 0; st.last = performance.now(); st.buzz([80, 40, 160]); } if (m.ph === 'done') st.ph = 'done'; if (m.gone != null) st.gone[m.gone] = 1; },
  stop(st) { if (st.ph !== 'aim' || st.power != null) return; st.power = st.needle; st.send({ act: 'power', p: Math.round(st.power * 100) / 100 }); st.buzz(30); st.snd('ok'); },
  down(st, x, y, id) { if (st.ph === 'aim') { APPS.cannon.stop(st); return; } const B = cannonBtn(st); if (x > B.x - 8 && y > B.y - 8) { st.tuck = true; st.tuckId = id; return; } st.drag = { id, x0: x }; },
  move(st, x, y, id) { if (st.drag && st.drag.id === id) st.steer = clamp((x - st.drag.x0) / (st.box.w * 0.22), -1, 1); },
  up(st, x, y, id) { if (st.drag && st.drag.id === id) { st.drag = null; st.steer = 0; } if (st.tuckId === id) { st.tuck = false; st.tuckId = null; } },
  key(st, k, down) { if (k === ' ' && down && st.ph === 'aim') APPS.cannon.stop(st); },
  draw(g, st, now, b) {
    const cx = b.x + b.w / 2, dt = Math.min(0.05, (now - st.last) / 1000) / (st.v.speed || 1); st.last = now;
    g.save(); rr(g, b.x + 4, b.y + 2, b.w - 8, b.h - 6, 14); g.clip();
    if (st.ph === 'aim' || st.ph === 'count') {
      // looking down the barrel
      g.fillStyle = '#17121f'; g.fillRect(b.x, b.y, b.w, b.h); const R = Math.min(b.w, b.h) * 0.36, cy = b.y + b.h * 0.36;
      for (let i = 5; i >= 0; i--) { g.beginPath(); g.arc(cx, cy, R * (0.4 + i * 0.16), 0, 7); g.fillStyle = `rgb(${40 + i * 14},${36 + i * 12},${52 + i * 14})`; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
      g.beginPath(); g.arc(cx, cy, R * 0.4, 0, 7); g.fillStyle = '#9ad6ff'; g.fill(); g.stroke(); g.fillStyle = '#c9a07a'; g.fillRect(cx - R * 0.2, cy + R * 0.1, R * 0.16, R * 0.2); g.fillRect(cx + R * 0.06, cy + R * 0.04, R * 0.12, R * 0.26);
      if (st.ph === 'count') { const sh = (Math.random() - 0.5) * 6; outlined(g, 'HOLD ON', cx + sh, cy + 12, 34, '#ffe08a', 'center', 7); }
      // the power needle
      if (st.power == null) { const k = ((now - st.t0) / 900 / (st.v.speed || 1)) % 2; st.needle = k < 1 ? k : 2 - k; }
      const gy = b.y + b.h * 0.74, gw = b.w - 60, gx = b.x + 30, val = st.power == null ? st.needle : st.power;
      const gr = g.createLinearGradient(gx, 0, gx + gw, 0); gr.addColorStop(0, '#4a8fd1'); gr.addColorStop(0.6, '#f0c22a'); gr.addColorStop(1, '#d9463b'); g.fillStyle = INK; rr(g, gx - 5, gy - 5, gw + 10, 46, 12); g.fill(); g.fillStyle = gr; rr(g, gx, gy, gw, 36, 9); g.fill();
      g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(gx + gw * val, gy + 30); g.lineTo(gx + gw * val - 14, gy + 62); g.lineTo(gx + gw * val + 14, gy + 62); g.closePath(); g.fill(); g.stroke(); g.fillRect(gx + gw * val - 3, gy - 6, 6, 44); g.strokeRect(gx + gw * val - 3, gy - 6, 6, 44);
      fitText(g, st.power == null ? 'TAP TO STOP THE NEEDLE' : `POWER ${Math.round(st.power * 100)}. Wait for the others.`, cx, gy - 22, b.w - 40, 20, CREAM, 5);
      g.fillStyle = '#cdb8ee'; g.font = '13px VCR, monospace'; g.textAlign = 'center'; g.fillText('weak', gx + 24, gy + 84); g.fillText('FULL', gx + gw - 24, gy + 84);
    } else {
      const f = st.f || launch(0.5), kx = (st.keys.d || st.keys.ArrowRight ? 1 : 0) - (st.keys.a || st.keys.ArrowLeft ? 1 : 0), steer = kx || st.steer, tuck = st.tuck || !!st.keys[' '];
      if (st.ph === 'fly' && !f.done) { for (const id of stepFlight(f, { steer, tuck }, dt, st.set, st.gone)) { st.gone[id] = 1; const P2 = PROPS[st.set[id].kind]; st.got += P2[3]; st.pops.push({ at: now, text: '+' + P2[3] + ' ' + P2[0] }); st.send({ act: 'hit', id }); st.buzz(P2[3] >= 5 ? [60, 30, 90] : 30); st.flash('#fff4d6'); }
        if (now - st.sentAt > 110) { st.sentAt = now; st.send({ act: 'fly', x: Math.round(f.x), y: Math.round(f.y), z: Math.round(f.z), v: Math.round(f.vx) }); }
        if (f.done && !st.landed) { st.landed = true; st.send({ act: 'fly', x: Math.round(f.x), y: 0, z: Math.round(f.z), v: 0 }); st.send({ act: 'land' }); } }
      // first person: the camera sits just behind and above the blob
      const hz = b.y + b.h * 0.42 + clamp(f.vy || 0, -300, 300) * 0.06, F = b.w * 0.9, camY = f.y + 30, PX = (z, depth) => cx + ((z - f.z) * F) / depth, PY = (y, depth) => hz + ((camY - y) * F) / depth;
      const sk = g.createLinearGradient(0, b.y, 0, hz); sk.addColorStop(0, '#5ab0ff'); sk.addColorStop(1, '#cfeaff'); g.fillStyle = sk; g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = '#c9b08a'; g.fillRect(b.x, hz, b.w, b.h);
      for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(b.x + ((i * 137 - f.z * 0.3 + 2000) % (b.w + 100)) - 50, b.y + 30 + (i * 53) % (b.h * 0.3), 40, 14, 0, 0, 7); g.fill(); }
      // lines across the floor so the speed shows, and the edges of the set
      for (let gx2 = Math.ceil((f.x + 20) / 120) * 120; gx2 < f.x + 1600; gx2 += 120) { const dp = gx2 - f.x + 40, y = PY(0, dp); if (y > b.y + b.h) continue; g.strokeStyle = `rgba(42,22,12,${clamp(0.3 - dp / 6000)})`; g.lineWidth = Math.max(1, 300 / dp); g.beginPath(); g.moveTo(b.x, y); g.lineTo(b.x + b.w, y); g.stroke(); }
      for (const ez of [-CRASH.ZMAX - 30, CRASH.ZMAX + 30]) { g.strokeStyle = '#d9463b'; g.lineWidth = 4; g.beginPath(); g.moveTo(PX(ez, 40), PY(0, 40)); g.lineTo(PX(ez, 1600), PY(0, 1600)); g.stroke(); }
      // the props still standing, far ones first
      for (const p of st.set.filter((q) => !st.gone[q.id] && q.x > f.x + 6 && q.x < f.x + 1700).sort((a, c) => c.x - a.x)) { const P2 = PROPS[p.kind], dp = p.x - f.x + 40, x0 = PX(p.z - P2[1], dp), x1 = PX(p.z + P2[1], dp), y0 = PY(P2[2], dp), y1 = PY(0, dp), a = clamp(1.4 - dp / 1700);
        g.globalAlpha = a; g.fillStyle = P2[4]; g.strokeStyle = INK; g.lineWidth = clamp(900 / dp, 1.5, 6); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.fill(); g.stroke();
        if (p.kind === 1) { g.strokeStyle = '#fffaf0'; g.beginPath(); g.moveTo((x0 + x1) / 2, y0); g.lineTo((x0 + x1) / 2, y1); g.moveTo(x0, (y0 + y1) / 2); g.lineTo(x1, (y0 + y1) / 2); g.stroke(); }
        if (p.kind === 2) { g.fillStyle = '#fffaf0'; g.fillRect(x0, y0, x1 - x0, (y1 - y0) * 0.25); }
        if (p.kind === 4) { g.fillStyle = '#6a7480'; g.fillRect(x0 - (x1 - x0) * 0.2, y0, (x1 - x0) * 1.4, (y1 - y0) * 0.28); g.strokeRect(x0 - (x1 - x0) * 0.2, y0, (x1 - x0) * 1.4, (y1 - y0) * 0.28); }
        const fsz = clamp(5200 / dp, 9, 30); g.font = fsz + 'px VCR, monospace'; g.textAlign = 'center'; g.fillStyle = p.kind === 3 ? CREAM : INK; if (dp < 1100) g.fillText(p.kind === 5 ? 'SOUP +' + P2[3] : '+' + P2[3], (x0 + x1) / 2, (y0 + y1) / 2 + fsz * 0.35); g.globalAlpha = 1; }
      // your blob, from behind, and your shadow on the floor
      const by = b.y + b.h * 0.7, sy = PY(0, 70); if (f.y > 4 && sy < b.y + b.h) { g.fillStyle = 'rgba(42,22,12,.25)'; g.beginPath(); g.ellipse(cx, Math.min(b.y + b.h - 20, sy), 40, 12, 0, 0, 7); g.fill(); }
      g.save(); g.translate(cx, by); g.rotate(steer * 0.3); g.scale(1, tuck ? 0.7 : 1); g.beginPath(); g.ellipse(0, 0, 44, 48, 0, 0, 7); g.fillStyle = st.myColor; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fffaf0'; g.fillRect(-26, -34, 52, 16); g.strokeRect(-26, -34, 52, 16); g.restore();
      if (f.air && f.vx > 300) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + now / 300, r0 = b.w * 0.42; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, by - 80 + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r0 * 1.3, by - 80 + Math.sin(a) * r0 * 1.3); g.stroke(); }
      // score, height, TUCK
      outlined(g, String(st.got), b.x + 44, b.y + 48, 40, '#ffe08a', 'center', 7); g.fillStyle = INK; g.font = '12px VCR, monospace'; g.textAlign = 'center'; g.fillText('SMASHED', b.x + 44, b.y + 66);
      const hb = { x: b.x + b.w - 26, y: b.y + 24, h: b.h * 0.4 }; g.fillStyle = 'rgba(42,22,12,.5)'; g.fillRect(hb.x - 5, hb.y, 10, hb.h); g.beginPath(); g.arc(hb.x, hb.y + hb.h * (1 - clamp(f.y / 420)), 9, 0, 7); g.fillStyle = st.myColor; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      st.pops = st.pops.filter((q) => now - q.at < 900); st.pops.forEach((q, i) => outlined(g, q.text, cx, b.y + b.h * 0.3 - (now - q.at) / 12 - i * 26, 24, '#7dff8a', 'center', 5));
      if (st.ph === 'done' || f.done) outlined(g, 'LANDED', cx, b.y + b.h * 0.36, 34, '#ffe08a', 'center', 7);
      else { const B = cannonBtn(st); g.fillStyle = INK; rr(g, B.x, B.y + 6, B.w, B.h, 18); g.fill(); g.fillStyle = tuck ? '#ffb05a' : '#f07a2a'; rr(g, B.x, B.y + (tuck ? 5 : 0), B.w, B.h, 18); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); outlined(g, 'TUCK', B.x + B.w / 2, B.y + B.h * 0.62 + (tuck ? 5 : 0), 26, CREAM, 'center', 5);
        g.fillStyle = 'rgba(42,22,12,.6)'; g.font = '14px VCR, monospace'; g.textAlign = 'left'; g.fillText('< drag to steer >', b.x + 18, b.y + b.h - 30); }
    }
    g.restore(); g.lineWidth = 5; g.strokeStyle = INK; rr(g, b.x + 4, b.y + 2, b.w - 8, b.h - 6, 14); g.stroke();
  },
};

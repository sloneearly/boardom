// BLOB DERBY from the driver's seat (playtest 3: "make it first person"). The phone is the windshield.
// The road is drawn the old way: a flat map of the track, looked at in perspective one row of pixels at a time.
// This phone drives its own car and tells the TV where it is; the TV runs the bots, counts laps and sends back
// where everyone else is. Rules in biggames.js (derby), the track in track.js.
// Controls: drag anywhere on the left to steer, BOOST on the right. The car goes by itself.
// A laptop: A and D or the arrow keys steer, SPACE boosts.
import { TRACK, trackSpot } from './track.js?v=12251415';
import { drawBlob, useCtx, setFrame, setHats } from './draw.js?v=12251415';
import { CHARACTERS } from './content.js?v=12251415';
import { padKeys } from './phone_fp.js?v=12251415';

const INK = '#2a160c', CREAM = '#fff4d6';
// the map the road is drawn from, made once per phone
const MAP = { x0: 0, y0: 90, w: 960, h: 560 };
const mapPix = {};
// horse: the same loop as a dirt race course with white rails (THE FIX IS IN)
function trackMap(horse) {
  const key = horse ? 'h' : 'k'; if (mapPix[key]) return mapPix[key];
  const { N, pts, HW } = TRACK, c = document.createElement('canvas'); c.width = MAP.w; c.height = MAP.h;
  const g = c.getContext('2d'), at = (i) => pts[((i % N) + N) % N];
  g.translate(-MAP.x0, -MAP.y0);
  for (let y = MAP.y0; y < MAP.y0 + MAP.h; y += 24) { g.fillStyle = (y / 24) % 2 ? '#5bb04a' : '#52a043'; g.fillRect(MAP.x0, y, MAP.w, 24); } // mown grass
  const road = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  g.lineJoin = 'round';
  road(); g.strokeStyle = INK; g.lineWidth = HW * 2 + 16; g.stroke();
  road(); g.strokeStyle = horse ? CREAM : '#d9463b'; g.lineWidth = HW * 2 + 10; g.stroke(); // red and white curbs, or a white rail
  road(); g.strokeStyle = CREAM; g.lineWidth = HW * 2 + 10; g.setLineDash([12, 12]); g.stroke(); g.setLineDash([]);
  road(); g.strokeStyle = horse ? '#b98a55' : '#6a6480'; g.lineWidth = HW * 2 - 2; g.stroke();
  if (horse) for (const [w2, c2] of [[HW * 1.3, '#c2955f'], [HW * 0.5, '#b08050']]) { road(); g.strokeStyle = c2; g.lineWidth = w2; g.setLineDash([30, 22]); g.stroke(); g.setLineDash([]); } // raked dirt
  road(); g.strokeStyle = horse ? 'rgba(90,58,34,.35)' : 'rgba(255,244,214,.7)'; g.lineWidth = 3; g.setLineDash([14, 18]); g.stroke(); g.setLineDash([]);
  { // the checkered line: a lap counts here
    const [x, y] = at(0), [x2, y2] = at(1), h = Math.atan2(y2 - y, x2 - x);
    g.save(); g.translate(x, y); g.rotate(h);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? INK : CREAM; g.fillRect(-12 + j * 8, -HW + i * HW * 2 / 10, 8, HW * 2 / 10); }
    g.restore();
  }
  for (const k of TRACK.slicks) { const [x, y] = at(k); g.fillStyle = horse ? '#5a3a22' : '#211a2b'; g.beginPath(); g.ellipse(x, y, 20, 13, 0.3, 0, 7); g.fill(); g.fillStyle = horse ? 'rgba(140,100,60,.6)' : 'rgba(180,140,255,.35)'; g.beginPath(); g.ellipse(x - 5, y - 3, 7, 3, 0.3, 0, 7); g.fill(); }
  for (const k of TRACK.pads) { const [x, y] = at(k), [x2, y2] = at(k + 1); g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y, x2 - x)); g.fillStyle = '#ff8a3a'; g.fillRect(-16, -18, 34, 36); for (const dx of [-12, 0]) { g.beginPath(); g.moveTo(dx, -14); g.lineTo(dx + 14, 0); g.lineTo(dx, 14); g.strokeStyle = '#ffe08a'; g.lineWidth = 5; g.stroke(); } g.restore(); }
  const img = g.getImageData(0, 0, MAP.w, MAP.h);
  mapPix[key] = new Uint32Array(img.data.buffer);
  return mapPix[key];
}
const GRASS = (() => { const b = new Uint8ClampedArray([0x52, 0xa0, 0x43, 255]); return new Uint32Array(b.buffer)[0]; })();

export function kartScreen(v, env) {
  const { main, el, send, snd, buzz, flash, cleanups, onMg, startTimerBar, isPaused, isHeld, unlock, roomH } = env;
  const { N, pts, HW } = TRACK, at = (i) => pts[((i % N) + N) % N];
  const ME = v.me, laps = v.laps || 0, dur = v.duration || 100000;
  const cw = Math.max(260, main.clientWidth), ch = Math.max(300, roomH() - 76), land = innerWidth > innerHeight;
  const VH = land ? ch : Math.round(ch * 0.64), HOR = Math.round(VH * 0.36);
  if (v.chars && v.hats) setHats(Object.fromEntries(v.chars.map((c, i) => [c, v.hats[i]])));
  const cvs = el('canvas', { width: cw, height: ch, class: 'opscv', 'aria-label': 'The road ahead. Drag on the left to steer, BOOST on the right' });
  const g = cvs.getContext('2d');
  // the ground is drawn small and blown up: chunky pixels, and cheap
  const RW = 168, RH = Math.max(40, Math.round(RW * (VH - HOR) / cw)), low = document.createElement('canvas'); low.width = RW; low.height = RH;
  const lg = low.getContext('2d'), limg = lg.createImageData(RW, RH), lpix = new Uint32Array(limg.data.buffer), tex = trackMap(!!v.horse);
  setFrame(0, { characters: CHARACTERS, players: [] });
  // everyone else as a blob in a kart, seen from behind
  const HORSE = !!v.horse, COATS = ['#8a5a3a', '#5a3a22', '#c9a35a', '#3b2a1a', '#a8703a', '#d9c7a0', '#6a4a3a', '#2a2233'];
  // a blob on a horse, seen from behind
  const horsePic = (cid, i) => { const c = document.createElement('canvas'); c.width = 160; c.height = 170; const k = c.getContext('2d'), coat = COATS[i % COATS.length], col = (CHARACTERS.find((q) => q.id === cid) || {}).color || '#888'; k.lineWidth = 6; k.strokeStyle = INK; k.lineJoin = 'round'; k.fillStyle = INK; k.fillRect(40, 138, 16, 30); k.fillRect(104, 138, 16, 30); k.fillStyle = coat; k.beginPath(); k.ellipse(80, 118, 50, 38, 0, 0, 7); k.fill(); k.stroke(); k.strokeStyle = '#2a160c'; k.lineWidth = 9; k.lineCap = 'round'; k.beginPath(); k.moveTo(80, 104); k.quadraticCurveTo(96, 130, 84, 160); k.stroke(); k.lineWidth = 6; k.lineCap = 'butt'; const old = useCtx(k); try { drawBlob(80, 96, 78, cid, {}); } catch (e) {} useCtx(old); k.fillStyle = col; k.strokeStyle = INK; k.fillRect(46, 92, 68, 16); k.strokeRect(46, 92, 68, 16); k.fillStyle = CREAM; k.font = '14px VCR, monospace'; k.textAlign = 'center'; k.fillText(String(i + 1), 80, 105); return c; };
  const kartPic0 = (cid) => { const c = document.createElement('canvas'); c.width = 160; c.height = 170; const k = c.getContext('2d'), old = useCtx(k); try { drawBlob(80, 120, 96, cid, {}); } catch (e) {} useCtx(old); const col = (CHARACTERS.find((q) => q.id === cid) || {}).color || '#888'; k.lineWidth = 6; k.strokeStyle = INK; k.fillStyle = col; k.beginPath(); k.roundRect ? k.roundRect(16, 102, 128, 50, 14) : k.rect(16, 102, 128, 50); k.fill(); k.stroke(); k.fillStyle = INK; k.fillRect(8, 136, 30, 30); k.fillRect(122, 136, 30, 30); k.fillStyle = '#ffe08a'; k.fillRect(56, 116, 48, 10); return c; };
  // a blob on an office chair, seen from behind (OFFICE CHAIR DOWNHILL)
  const chairPic = (cid) => { const c = document.createElement('canvas'); c.width = 160; c.height = 170; const k = c.getContext('2d'), old = useCtx(k); try { drawBlob(80, 112, 92, cid, {}); } catch (e) {} useCtx(old); k.lineWidth = 6; k.strokeStyle = INK; k.lineJoin = 'round'; k.fillStyle = '#3a3050'; k.beginPath(); k.roundRect ? k.roundRect(34, 58, 92, 70, 16) : k.rect(34, 58, 92, 70); k.fill(); k.stroke(); k.fillStyle = '#5a4a7a'; k.fillRect(44, 68, 72, 10); k.fillStyle = INK; k.fillRect(74, 128, 12, 22); k.lineWidth = 8; for (const dx of [-46, -20, 20, 46]) { k.beginPath(); k.moveTo(80, 148); k.lineTo(80 + dx, 160); k.stroke(); k.beginPath(); k.arc(80 + dx, 162, 6, 0, 7); k.fillStyle = INK; k.fill(); } return c; };
  const spr = (v.chars || []).map((c, i) => (HORSE ? horsePic(c, i) : v.chair ? chairPic(c) : kartPic0(c)));
  const gate = (() => { const c = document.createElement('canvas'); c.width = 320; c.height = 200; const k = c.getContext('2d'); k.lineWidth = 8; k.strokeStyle = INK; k.fillStyle = '#c8803a'; k.fillRect(10, 30, 22, 170); k.strokeRect(10, 30, 22, 170); k.fillRect(288, 30, 22, 170); k.strokeRect(288, 30, 22, 170); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { k.fillStyle = (i + j) % 2 ? INK : CREAM; k.fillRect(10 + i * 25, 8 + j * 14, 25, 14); } k.fillStyle = '#d9463b'; k.fillRect(10, 36, 300, 44); k.strokeRect(10, 8, 300, 72); k.fillStyle = CREAM; k.font = '34px VCR, monospace'; k.textAlign = 'center'; k.fillText('LAP LINE', 160, 70); return c; })();

  const st = { x: v.spawn[0], y: v.spawn[1], h: v.spawn[2] || 0, v: 0, idx: v.spawn[3] || 0, prog: (v.spawn[3] || 0) - N, boosts: 3, boost: 0, spin: 0, off: false, lap: 0, fin: 0 };
  const oth = (v.names || []).map(() => ({ x: 0, y: 0, tx: 0, ty: 0, h: 0, fl: 0, lap: 0, seen: false }));
  if (/[?&](bench|local)\b/.test(location.search)) window.__kart = st; // test hook: where this car is
  let steer = 0, drag = null, rank = 0, left = dur, sent = 0, last = performance.now(), raf = 0, msg = '', msgUntil = 0, wrongT = 0, padCool = 0, lastBoostPress = 0, engine = 0;
  const say = (t, ms = 1600) => { msg = t; msgUntil = performance.now() + ms; };
  const bx = land ? cw * 0.86 : cw * 0.78, by = land ? ch - 78 : VH + (ch - VH) / 2, BR = Math.min(52, cw * 0.14);
  const pos = (e) => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) * cw / r.width, (e.clientY - r.top) * ch / r.height]; };
  const BOOST = v.boostName || 'BOOST'; let whoa = null, note = v.note || null, noteOk = null;
  const WR = Math.min(32, cw * 0.085);
  const whoaAt = () => (land ? [cw * 0.7, ch - 78] : [bx, Math.max(VH + WR + 4, by - BR - WR - 6)]);
  const boostNow = () => { if (st.boosts <= 0 || st.boost > 0 || st.fin) { snd('no'); return; } st.boosts--; st.boost = 1.3; snd('respawn'); buzz(40); flash('#ff8a3a'); };
  cvs.addEventListener('pointerdown', (e) => {
    e.preventDefault(); unlock(); const [x, y] = pos(e); try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
    if (v.brake) { const [wx, wy] = whoaAt(); if (Math.hypot(x - wx, y - wy) < WR + 8) { whoa = e.pointerId; buzz(10); return; } }
    if (Math.hypot(x - bx, y - by) < BR + 16) { lastBoostPress = performance.now(); boostNow(); return; }
    if (!drag) drag = { id: e.pointerId, x0: x, x };
  });
  cvs.addEventListener('pointermove', (e) => { if (drag && drag.id === e.pointerId) drag.x = pos(e)[0]; });
  const up = (e) => { if (drag && drag.id === e.pointerId) drag = null; if (whoa === e.pointerId) whoa = null; };
  cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  const held = padKeys(cleanups, (k) => { if (k === ' ') boostNow(); });
  const report = () => { sent = performance.now(); send({ type: 'kart', x: Math.round(st.x * 10) / 10, y: Math.round(st.y * 10) / 10, h: Math.round(st.h * 100) / 100, v: Math.round(st.v), b: st.boost > 0 ? 1 : 0, sp: st.spin > 0 ? 1 : 0, br: whoa != null ? 1 : 0 }); };
  const lapSay = (lap) => { if (lap < 1) return; if (laps && lap > laps) return; if (laps && lap === laps && laps > 1) { say('FINAL LAP!', 2200); snd('turn'); buzz([60, 40, 60]); } else { say('LAP ' + lap + (laps ? ' OF ' + laps : ''), 1800); snd('ok'); buzz(30); } flash('#ffe08a'); };
  onMg((m) => {
    if (m.c) m.c.forEach((a, i) => { if (i === ME) return; const o = oth[i]; o.tx = a[0] / 10; o.ty = a[1] / 10; o.h = a[2] / 100; o.fl = a[3]; o.lap = a[4]; if (!o.seen || Math.hypot(o.x - o.tx, o.y - o.ty) > 80) { o.x = o.tx; o.y = o.ty; o.seen = true; } });
    if (m.r) rank = m.r;
    if (m.l != null) left = m.l;
    if (m.bx != null) { st.x += m.bx; st.y += m.by; st.v *= 0.9; buzz(20); }
    if (m.whip) { st.boosts += m.whip; say('+1 ' + BOOST, 1500); snd('ok'); buzz(40); }
    if (m.note !== undefined) note = m.note; if (m.ok !== undefined) noteOk = m.ok;
    if (m.fin) { st.fin = m.fin; say('FINISHED! ' + ord(m.fin), 6000); snd('youwin'); buzz([60, 40, 120]); flash('#ffe08a'); }
    if (m.buzz) buzz(m.buzz); if (m.flash) flash(m.flash);
  });
  const ord = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 >= 11 && n % 100 <= 13) ? 0 : Math.min(n % 10, 4) % 4] || 'th');
  const text = (s, x, y, size, color = CREAM, align = 'center', lw = 4) => { g.font = size + 'px VCR, monospace'; g.textAlign = align; g.lineWidth = lw; g.strokeStyle = INK; g.fillStyle = color; g.strokeText(s, x, y); g.fillText(s, x, y); };
  // the camera: CAMH above the road, looking straight ahead. FS is the focal length in screen pixels
  const FS = cw / 2 / Math.tan(0.62), CAMH = 24, GH = VH - HOR, SKY = ['#3a2166', '#8a5bd1'];

  const born = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const gateLeft = v.gate ? v.gate - (now - born) : 0;
    const stop = isPaused() || isHeld() || left <= 0 || gateLeft > 0;
    // ---- this car
    let want = 0;
    if (!stop) {
      if (drag) steer = Math.max(-1, Math.min(1, (drag.x - drag.x0) / (cw * 0.16)));
      else steer = ((held.d || held.ArrowRight ? 1 : 0) - (held.a || held.ArrowLeft ? 1 : 0));
      st.boost -= dt; padCool -= dt;
      if (st.spin > 0) { st.spin -= dt; st.h += 11 * dt; }
      else st.h += steer * 2.7 * dt * Math.max(0.35, Math.min(1, st.v / 140));
      const braking = v.brake && (whoa != null || held.s || held.ArrowDown);
      want = (st.fin ? 60 : 218) * (st.boost > 0 ? 1.55 : 1) * (st.off ? 0.45 : 1) * (st.spin > 0 ? 0.5 : 1) * (braking && st.boost <= 0 ? 0.42 : 1);
      st.v += (want - st.v) * Math.min(1, dt * (want < st.v ? 3.5 : 2.2));
      st.x = Math.max(50, Math.min(900, st.x + Math.cos(st.h) * st.v * dt)); st.y = Math.max(146, Math.min(578, st.y + Math.sin(st.h) * st.v * dt));
      const sp = trackSpot(st.idx, st.x, st.y); st.prog += sp.moved; st.idx = sp.idx; st.off = sp.off > HW + 4;
      const lap = Math.floor(st.prog / N) + 1; if (lap > st.lap) { st.lap = lap; lapSay(lap); }
      if (st.spin <= 0 && !st.fin) for (const k of TRACK.slicks) { const [x, y] = at(k); if (Math.hypot(x - st.x, y - st.y) < 20) { st.spin = 0.7; snd('no'); buzz([40, 40, 40]); say('OIL!', 900); } }
      if (st.boost <= 0.2 && padCool <= 0 && !st.fin) for (const k of TRACK.pads) { const [x, y] = at(k); if (Math.hypot(x - st.x, y - st.y) < 26) { st.boost = 0.9; padCool = 1; snd('respawn', 1.3, 0.6); buzz(20); } }
      // wrong way: facing against the road for a moment
      const [ax, ay] = at(st.idx), [bx2, by2] = at(st.idx + 2), dirr = Math.atan2(by2 - ay, bx2 - ax);
      let dh = st.h - dirr; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
      wrongT = Math.abs(dh) > 2.1 && st.v > 40 ? wrongT + dt : 0;
      if (now - sent > 80) report();
      engine += dt * (2 + st.v / 30);
    } else { st.v *= 0.8; if (now - sent > 400) report(); }
    for (const o of oth) { o.x += (o.tx - o.x) * Math.min(1, dt * 10); o.y += (o.ty - o.y) * Math.min(1, dt * 10); }

    // ---- the sky and the lot
    const sg = g.createLinearGradient(0, 0, 0, HOR); sg.addColorStop(0, SKY[0]); sg.addColorStop(1, SKY[1]); g.fillStyle = sg; g.fillRect(0, 0, cw, HOR + 1);
    const pan = ((st.h / (Math.PI * 2)) * cw * 3) % (cw * 1.5);
    for (let k = -1; k < 4; k++) { // the backlot's buildings, far away, sliding past as you turn
      const bx0 = k * cw * 0.5 - pan; for (let q = 0; q < 6; q++) { const w2 = cw * 0.08 + ((q * 37 + k * 11) % 5) * cw * 0.02, h2 = HOR * (0.25 + ((q * 53 + k * 7) % 7) / 18), x2 = bx0 + q * cw * 0.09; g.fillStyle = q % 2 ? '#2a1b52' : '#3b2a6a'; g.fillRect(x2, HOR - h2, w2, h2); g.fillStyle = 'rgba(255,224,138,.5)'; for (let wy = HOR - h2 + 6; wy < HOR - 6; wy += 10) g.fillRect(x2 + 4, wy, 4, 4); } }
    // ---- the road: every row of the ground, looked at in perspective
    const c = Math.cos(st.h), s = Math.sin(st.h);
    for (let r = 0; r < RH; r++) {
      const below = (r + 0.5) * GH / RH, dist = CAMH * FS / below, row = r * RW, per = dist / FS * cw / RW;
      for (let col = 0; col < RW; col++) {
        const lat = (col + 0.5 - RW / 2) * per, wx = st.x + c * dist - s * lat, wy = st.y + s * dist + c * lat, tx = (wx - MAP.x0) | 0, ty = (wy - MAP.y0) | 0;
        lpix[row + col] = tx >= 0 && ty >= 0 && tx < MAP.w && ty < MAP.h ? tex[ty * MAP.w + tx] : GRASS;
      }
    }
    lg.putImageData(limg, 0, 0);
    g.imageSmoothingEnabled = false; g.drawImage(low, 0, HOR, cw, VH - HOR); g.imageSmoothingEnabled = true;
    g.fillStyle = 'rgba(20,8,30,.25)'; g.fillRect(0, HOR, cw, 3);
    // ---- what stands on the road: the lap gate and every other car, far ones first
    const vis = [];
    const see = (x, y, item) => { const dx = x - st.x, dy = y - st.y, fwd = dx * c + dy * s, lat = -dx * s + dy * c; if (fwd > 6 && fwd < 900) vis.push([fwd, lat, item]); };
    { const [gx, gy] = at(0); see(gx, gy, { gate: true }); }
    oth.forEach((o, i) => { if (i !== ME && o.seen) see(o.x, o.y, { i, o }); });
    vis.sort((a, b) => b[0] - a[0]);
    for (const [fwd, lat, it] of vis) {
      const k = FS / fwd, px = cw / 2 + lat * k, ground = HOR + CAMH * k;
      if (ground > VH + 40) continue;
      if (it.gate) { const w2 = HW * 2.4 * k, h2 = w2 * 200 / 320; g.drawImage(gate, px - w2 / 2, ground - h2, w2, h2); continue; }
      const h2 = 46 * k, w2 = h2 * 160 / 170; if (h2 < 3 || px < -w2 || px > cw + w2) continue;
      if (it.o.fl & 1) { g.fillStyle = '#ff8a3a'; g.beginPath(); g.arc(px, ground - h2 * 0.15, h2 * 0.22, 0, 7); g.fill(); }
      g.drawImage(spr[it.i], px - w2 / 2, ground - h2, w2, h2);
      if (h2 > 18) text(v.names[it.i], px, ground - h2 - 6, Math.max(9, Math.min(15, h2 * 0.18)), CREAM, 'center', 3);
    }
    // ---- my own kart: the hood and a steering wheel in my color
    if (HORSE) { // the back of my horse's head: a neck, two ears and a mane, bobbing at a gallop
      const bob = Math.sin(engine * 1.6) * Math.min(7, 2 + st.v / 40), hy = VH - Math.min(92, VH * 0.24) + bob, coat = COATS[ME % COATS.length], hw = Math.min(64, cw * 0.17);
      g.save(); g.translate(cw / 2, VH + 6); g.rotate(steer * 0.12); g.translate(-cw / 2, -VH - 6);
      g.fillStyle = coat; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(cw / 2 - hw * 1.5, VH + 6); g.quadraticCurveTo(cw / 2 - hw * 0.8, hy + 30, cw / 2 - hw * 0.62, hy); g.quadraticCurveTo(cw / 2, hy - hw * 0.5, cw / 2 + hw * 0.62, hy); g.quadraticCurveTo(cw / 2 + hw * 0.8, hy + 30, cw / 2 + hw * 1.5, VH + 6); g.closePath(); g.fill(); g.stroke();
      for (const d2 of [-1, 1]) { g.beginPath(); g.moveTo(cw / 2 + d2 * hw * 0.56, hy + 4); g.lineTo(cw / 2 + d2 * hw * 0.7, hy - hw * 0.62); g.lineTo(cw / 2 + d2 * hw * 0.2, hy - hw * 0.22); g.closePath(); g.fill(); g.stroke(); }
      g.strokeStyle = '#2a160c'; g.lineWidth = hw * 0.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(cw / 2, hy - hw * 0.1); g.quadraticCurveTo(cw / 2 + Math.sin(engine) * 4, hy + 30, cw / 2, VH + 4); g.stroke(); g.lineCap = 'butt';
      g.strokeStyle = CREAM; g.lineWidth = 3; g.beginPath(); g.moveTo(cw / 2 - hw * 0.5, hy + 18); g.quadraticCurveTo(cw * 0.2, VH - 6, cw * 0.1, VH + 4); g.moveTo(cw / 2 + hw * 0.5, hy + 18); g.quadraticCurveTo(cw * 0.8, VH - 6, cw * 0.9, VH + 4); g.stroke(); // the reins
      g.restore();
      if (st.boost > 0) { g.fillStyle = 'rgba(255,224,138,.2)'; g.fillRect(0, 0, cw, VH); for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2 + now / 90; g.strokeStyle = 'rgba(255,244,214,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cw / 2 + Math.cos(a) * cw * 0.3, HOR + Math.sin(a) * VH * 0.25); g.lineTo(cw / 2 + Math.cos(a) * cw * 0.55, HOR + Math.sin(a) * VH * 0.45); g.stroke(); } }
    } else
    { const hy = VH - Math.min(70, VH * 0.18) + Math.sin(engine) * 1.5, myc = (CHARACTERS.find((q) => q.id === v.chars[ME]) || {}).color || '#e8553a';
      g.fillStyle = myc; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(cw * 0.12, VH + 4); g.quadraticCurveTo(cw / 2, hy - 18, cw * 0.88, VH + 4); g.closePath(); g.fill(); g.stroke();
      g.save(); g.translate(cw / 2, hy + 22); g.rotate(steer * 0.6 + (st.spin > 0 ? Math.sin(now / 50) : 0)); g.lineWidth = 9; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, Math.min(46, cw * 0.12), Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#3b2a5a'; g.stroke(); g.restore();
      if (st.boost > 0) { g.fillStyle = 'rgba(255,138,58,.25)'; g.fillRect(0, 0, cw, VH); for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2 + now / 90; g.strokeStyle = 'rgba(255,244,214,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cw / 2 + Math.cos(a) * cw * 0.3, HOR + Math.sin(a) * VH * 0.25); g.lineTo(cw / 2 + Math.cos(a) * cw * 0.55, HOR + Math.sin(a) * VH * 0.45); g.stroke(); } }
    }
    // ---- the numbers that matter: lap, place, boosts. Plus the track from above, small
    const lapNow = Math.max(1, Math.min(laps || 99, st.lap));
    text(laps ? `LAP ${st.lap < 1 ? 1 : lapNow}/${laps}` : 'WARM UP', 10, 30, 22, st.lap === laps && laps > 1 ? '#ff9a8a' : '#ffe08a', 'left', 5);
    if (rank) text(ord(rank), cw - 10, 30, 26, rank === 1 ? '#ffe08a' : CREAM, 'right', 5);
    text(String(Math.max(0, Math.ceil(left / 1000))), cw - 10, 54, 14, '#cdb8ee', 'right', 3);
    { // a little map: the loop, the lap line, everybody
      const mw = Math.min(110, cw * 0.28), mh = mw * 0.55, mx = 8, my = 40, kx = mw / 880, ky = mh / 450;
      g.fillStyle = 'rgba(20,8,30,.5)'; g.fillRect(mx, my, mw + 8, mh + 8);
      g.strokeStyle = CREAM; g.lineWidth = 3; g.beginPath(); pts.forEach(([x, y], i) => { const qx = mx + 4 + (x - 40) * kx, qy = my + 4 + (y - 140) * ky; i ? g.lineTo(qx, qy) : g.moveTo(qx, qy); }); g.closePath(); g.stroke();
      { const [x, y] = at(0); g.fillStyle = INK; g.fillRect(mx + 4 + (x - 40) * kx - 1, my + 4 + (y - 140) * ky - 5, 3, 10); }
      oth.forEach((o, i) => { if (i === ME || !o.seen) return; g.fillStyle = (CHARACTERS.find((q) => q.id === v.chars[i]) || {}).color || '#888'; g.beginPath(); g.arc(mx + 4 + (o.x - 40) * kx, my + 4 + (o.y - 140) * ky, 3, 0, 7); g.fill(); });
      g.fillStyle = '#ffe08a'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(mx + 4 + (st.x - 40) * kx, my + 4 + (st.y - 140) * ky, 5, 0, 7); g.fill(); g.stroke();
    }
    if (wrongT > 0.6 && !st.fin) text('WRONG WAY', cw / 2, VH * 0.3, 28, '#ff7a5a', 'center', 6);
    if (now < msgUntil) text(msg, cw / 2, VH * 0.45, msg.length > 10 ? 30 : 42, '#ffe08a', 'center', 7);
    if (st.off && !st.fin && st.v > 20) text('OFF THE ROAD', cw / 2, VH * 0.6, 16, CREAM, 'center', 4);
    if (left <= 0) { g.fillStyle = 'rgba(20,8,30,.6)'; g.fillRect(0, 0, cw, VH); text('TIME!', cw / 2, VH / 2, 40); }
    // ---- thumbs
    if (!land) { g.fillStyle = '#2a1b52'; g.fillRect(0, VH, cw, ch - VH); g.fillStyle = INK; g.fillRect(0, VH - 2, cw, 5); }
    { const sy = land ? ch - 70 : by, sx0 = land ? cw * 0.22 : cw * 0.33, sw = land ? cw * 0.18 : cw * 0.26;
      g.globalAlpha = land ? 0.5 : 1; g.strokeStyle = CREAM; g.lineWidth = 4; g.fillStyle = 'rgba(255,244,214,.12)';
      g.beginPath(); g.roundRect ? g.roundRect(sx0 - sw, sy - 22, sw * 2, 44, 22) : g.rect(sx0 - sw, sy - 22, sw * 2, 44); g.fill(); g.stroke();
      g.fillStyle = drag ? '#ffe08a' : CREAM; g.beginPath(); g.arc(sx0 + steer * (sw - 22), sy, 20, 0, 7); g.fill(); g.strokeStyle = INK; g.stroke();
      g.fillStyle = '#cdb8ee'; g.font = '13px VCR, monospace'; g.textAlign = 'center'; g.fillText('< DRAG TO STEER >', sx0, sy + 44 > ch - 4 ? sy - 32 : sy + 44); g.globalAlpha = 1;
      const on = now - lastBoostPress < 150 || st.boost > 0, dull = st.boosts <= 0 || st.fin;
      g.globalAlpha = land ? 0.75 : 1; g.lineWidth = 5; g.strokeStyle = INK;
      g.fillStyle = '#8f4a12'; g.beginPath(); g.arc(bx, by + 6, BR, 0, 7); g.fill(); g.stroke();
      g.fillStyle = dull ? '#a8908a' : on ? '#ffb27a' : '#ff8a3a'; g.beginPath(); g.arc(bx, by + (on ? 4 : 0), BR, 0, 7); g.fill(); g.stroke();
      g.fillStyle = CREAM; g.font = '17px VCR, monospace'; g.fillText(BOOST, bx, by + 2); g.font = '13px VCR, monospace'; g.fillText(st.boosts + ' LEFT', bx, by + 20); g.globalAlpha = 1;
    }
    if (v.brake) { const [wx, wy] = whoaAt(); const on = whoa != null || held.s || held.ArrowDown; g.globalAlpha = land ? 0.75 : 1; g.lineWidth = 4; g.strokeStyle = INK; g.fillStyle = '#2f4f9a'; g.beginPath(); g.arc(wx, wy + 5, WR, 0, 7); g.fill(); g.stroke(); g.fillStyle = on ? '#9ab8ff' : '#4a6fd1'; g.beginPath(); g.arc(wx, wy + (on ? 4 : 0), WR, 0, 7); g.fill(); g.stroke(); g.fillStyle = CREAM; g.font = '13px VCR, monospace'; g.textAlign = 'center'; g.fillText('WHOA', wx, wy + 5 + (on ? 4 : 0)); g.globalAlpha = 1; }
    if (v.gate && born + v.gate - now > 0 && note) { // in the gate: the order, big, and how long until the off
      const lines = String(note).split('|'), gl = Math.ceil((born + v.gate - now) / 1000);
      g.fillStyle = 'rgba(20,8,30,.72)'; g.fillRect(0, 0, cw, VH);
      const pw = Math.min(cw - 30, 340), px0 = cw / 2 - pw / 2, py0 = VH * 0.16, ph = 110 + lines.length * 30;
      g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.roundRect ? g.roundRect(px0, py0, pw, ph, 12) : g.rect(px0, py0, pw, ph); g.fill(); g.stroke();
      g.fillStyle = '#d9463b'; g.font = '18px VCR, monospace'; g.textAlign = 'center'; g.fillText('YOUR SECRET ORDER', cw / 2, py0 + 30);
      g.fillStyle = INK; g.font = (lines.some((l) => l.length > 16) ? 20 : 26) + 'px VCR, monospace'; lines.forEach((l, i) => g.fillText(l, cw / 2, py0 + 66 + i * 30));
      g.fillStyle = '#8e4a24'; g.font = '14px VCR, monospace'; g.fillText('Do it and you score. Tell nobody.', cw / 2, py0 + ph - 16);
      text('GATE OPENS IN ' + gl, cw / 2, py0 + ph + 40, 22, '#ffe08a', 'center', 5);
    } else
    if (note) { // the secret order: only this phone has it
      const lines = String(note).split('|'), nx = Math.min(110, cw * 0.28) + 22, nw = cw - nx - 8, ny = 62, nh = 20 + lines.length * 17;
      g.fillStyle = noteOk === true ? '#c9f0b0' : noteOk === false ? '#ffd0c4' : CREAM; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.roundRect ? g.roundRect(nx, ny, nw, nh, 8) : g.rect(nx, ny, nw, nh); g.fill(); g.stroke();
      g.fillStyle = '#d9463b'; g.font = '11px VCR, monospace'; g.textAlign = 'center'; g.fillText('SECRET ORDER' + (noteOk === true ? ': ON TRACK' : noteOk === false ? ': NOT YET' : ''), nx + nw / 2, ny + 14);
      g.fillStyle = INK; g.font = (lines.some((l) => l.length > 22) ? 12 : 14) + 'px VCR, monospace'; lines.forEach((l, i) => g.fillText(l, nx + nw / 2, ny + 30 + i * 17));
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  cleanups.push(() => cancelAnimationFrame(raf));
  startTimerBar(dur);
  main.append(cvs);
  report();
}

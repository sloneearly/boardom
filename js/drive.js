// Inebriated Steering: the street home, drawn from the driver's seat.
// The phone drives on it (phone.js) and the TV replays crashes on it (tv_mg.js), so both show the same town.
//   const road = makeRoad({ seed, len, cw, ch })   the same seed always builds the same street
//   road.obs                                       what is in the road: { z, x, kind, c, hit }
//   road.draw(g, { z, x, tt, spin, input, ... })   one frame: how far along, how far to the side, and the rest
const INK = '#2a160c';
export const CARW = 0.42;     // how close to the side counts as a hit
export const REACH = 3.1;     // how close ahead counts as a hit
export const TRAFFIC = 9;     // how fast a car in front rolls along
export const TAPE = 1100;     // ms of driving kept for the replay
export const CLIP = { in: 0.2, slow: 0.72, hold: 1.05, gap: 1500 }; // the replay: static, how slow it plays, seconds on the crash, ms before the next
export const CLIP_MS = (CLIP.in * 2 + TAPE / 1000 / CLIP.slow + CLIP.hold) * 1000;

export function makeRoad({ seed, len: LEN, cw, ch, scale = 1 }) {
  let g = null, z = 0, x = 0;
  const rnd = (i, s = 0) => { const q = Math.sin(i * 127.1 + seed * 0.013 + s * 311.7) * 43758.5453; return q - Math.floor(q); };
  const curve = (z) => (Math.sin(z * 0.011 + seed) * 0.9 + Math.sin(z * 0.027 + seed * 2) * 0.5) * 0.5; // town streets bend, they do not wind
  // The town: a building every BL along both sides, and a cross street every 10th lot.
  const BL = 16, BX = 1.55, isX = (slot) => slot >= 4 && (slot - 4) % 10 === 0;
  const PAL = ['#b5533c', '#d9a25f', '#3f8f8a', '#8a5bd1', '#c96f8e', '#6f7fb5', '#e0c9a0', '#a8573f'], AWN = ['#e8553a', '#fff4d6', '#3fa34d', '#f0c22a', '#4a6fd1'];
  const SIGNS = ['SOUP', 'BAR', 'PAWN', 'HATS', 'TAXES', 'EGGS', 'LOANS', 'WIGS', 'BAIT', 'VHS'];
  const CARS = ['#f0c22a', '#4a6fd1', '#e8553a', '#fff4d6', '#3fa34d'];
  const obs = []; for (let i = 0, z = 90; z < LEN - 30; i++, z += 42 + rnd(i) * 36) { const kind = Math.floor(rnd(i, 2) * 4); obs.push({ z, x: [-0.62, 0, 0.62][Math.floor(rnd(i, 1) * 3)], kind, c: CARS[Math.floor(rnd(i, 3) * CARS.length)], hit: false }); }
  // GY sets how high the driver's eye is above the street. It used to be so high the car seemed to fly:
  // traffic slid under the hood without touching it. Now the eye sits low and the hood is as wide as the car really is.
  const HALF = 0.44, hz = ch * 0.38, GY = (ch - hz) * 0.4, cxAt = (dz, k) => cw / 2 + curve(z + dz) * dz * dz * 0.02 - x * cw * HALF * k;
  // where a spot dz ahead and xo road-halves to the side lands on screen: [x, y of the ground, pixels per unit]
  const P = (dz, xo) => { const k = 5 / dz; return [cxAt(dz, k) + xo * cw * HALF * k, hz + k * GY, cw * HALF * k]; };
  const quad = (a, b, h0, h1, fill, lw) => { g.beginPath(); g.moveTo(a[0], a[1] - h0 * a[2]); g.lineTo(b[0], b[1] - h0 * b[2]); g.lineTo(b[0], b[1] - h1 * b[2]); g.lineTo(a[0], a[1] - h1 * a[2]); g.closePath(); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } };
  const building = (slot, s) => {
    const z0 = slot * BL, id = slot * 2 + (s > 0 ? 1 : 0), H = 2.3 + Math.floor(rnd(id, 3) * 4) * 0.9, col = PAL[Math.floor(rnd(id, 4) * PAL.length)];
    const at = (t) => P(Math.max(1.4, z0 + t * BL - z), s * BX), n = at(0), f = at(1), lw = Math.max(1, Math.min(4, n[2] * 0.03));
    if (z0 - z > 1.4) { // the end wall, seen across a cross street, with the shop sign on it
      const w = 7 * n[2], x0 = s > 0 ? n[0] : n[0] - w, h = H * n[2];
      g.fillStyle = col; g.fillRect(x0, n[1] - h, w, h); g.fillStyle = 'rgba(20,8,40,.28)'; g.fillRect(x0, n[1] - h, w, h); g.lineWidth = lw; g.strokeStyle = INK; g.strokeRect(x0, n[1] - h, w, h);
      if (isX(slot - 1) && n[2] > 14) { const sw = 1.5 * n[2], sx = s > 0 ? n[0] + 0.25 * n[2] : n[0] - 0.25 * n[2] - sw, sy = n[1] - 1.75 * n[2]; g.fillStyle = '#fff4d6'; g.fillRect(sx, sy, sw, 0.55 * n[2]); g.strokeRect(sx, sy, sw, 0.55 * n[2]); g.fillStyle = INK; g.font = Math.round(0.36 * n[2]) + 'px VCR, monospace'; g.textAlign = 'center'; g.fillText(SIGNS[Math.floor(rnd(id, 8) * SIGNS.length)], sx + sw / 2, sy + 0.41 * n[2]); }
    }
    quad(n, f, 0, H, col, lw);
    quad(at(0.12), at(0.88), 0.15, 0.85, rnd(id, 5) > 0.25 ? '#ffe9a0' : '#3a2f5a', lw * 0.7);
    quad(at(0.05), at(0.95), 0.95, 1.22, AWN[Math.floor(rnd(id, 6) * AWN.length)], lw * 0.7);
    for (let h = 1.6, fl = 0; h + 0.5 < H - 0.1; h += 0.9, fl++) for (let c = 0; c < 3; c++) quad(at(0.2 + c * 0.3 - 0.09), at(0.2 + c * 0.3 + 0.09), h, h + 0.5, rnd(id, 10 + fl * 3 + c) > 0.45 ? '#ffe08a' : '#3a2f5a', 0);
  };
  const lamp = (dz, s) => {
    const [sx, y, u] = P(dz, s * 1.22), top = y - 2.5 * u, ax = sx - s * 0.42 * u;
    g.strokeStyle = INK; g.lineWidth = Math.max(1.5, u * 0.07); g.beginPath(); g.moveTo(sx, y); g.lineTo(sx, top); g.lineTo(ax, top); g.stroke();
    g.fillStyle = 'rgba(255,224,138,.22)'; g.beginPath(); g.arc(ax, top + 0.1 * u, Math.min(46, 0.5 * u), 0, 7); g.fill();
    g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(ax, top + 0.08 * u, Math.max(1.5, 0.11 * u), 0, 7); g.fill();
  };
  const prop = (dz, s, kind) => {
    const [sx, y, u] = P(dz, s * (kind === 0 ? 1.38 : 1.24)); g.strokeStyle = INK; g.lineWidth = Math.max(1, u * 0.04);
    if (kind === 0) { g.fillStyle = '#6b4a2f'; g.fillRect(sx - 0.05 * u, y - 0.9 * u, 0.1 * u, 0.9 * u); g.fillStyle = '#2f7a55'; g.beginPath(); g.arc(sx, y - 1.25 * u, 0.5 * u, 0, 7); g.fill(); g.stroke(); }
    else if (kind === 1) { g.fillStyle = '#e8324a'; g.fillRect(sx - 0.08 * u, y - 0.32 * u, 0.16 * u, 0.32 * u); g.strokeRect(sx - 0.08 * u, y - 0.32 * u, 0.16 * u, 0.32 * u); g.fillRect(sx - 0.13 * u, y - 0.22 * u, 0.26 * u, 0.08 * u); }
    else if (kind === 2) { g.fillStyle = '#4a6fd1'; g.fillRect(sx - 0.13 * u, y - 0.55 * u, 0.26 * u, 0.4 * u); g.strokeRect(sx - 0.13 * u, y - 0.55 * u, 0.26 * u, 0.4 * u); g.fillStyle = INK; g.fillRect(sx - 0.03 * u, y - 0.15 * u, 0.06 * u, 0.15 * u); }
    else { g.fillStyle = '#c9965a'; g.fillRect(sx - 0.3 * u, y - 0.26 * u, 0.6 * u, 0.09 * u); g.strokeRect(sx - 0.3 * u, y - 0.26 * u, 0.6 * u, 0.09 * u); g.fillStyle = INK; g.fillRect(sx - 0.26 * u, y - 0.17 * u, 0.05 * u, 0.17 * u); g.fillRect(sx + 0.21 * u, y - 0.17 * u, 0.05 * u, 0.17 * u); }
  };
  const signal = (dz, tt) => { // a traffic light hanging over the near side of each cross street
    const [sx, y, u] = P(dz, 1.2), top = y - 2.9 * u, ax = sx - 0.8 * u, on = Math.floor(tt / 2.5) % 3;
    g.strokeStyle = INK; g.lineWidth = Math.max(1.5, u * 0.08); g.beginPath(); g.moveTo(sx, y); g.lineTo(sx, top); g.lineTo(ax, top); g.stroke();
    g.fillStyle = INK; g.fillRect(ax - 0.13 * u, top, 0.26 * u, 0.68 * u);
    ['#e8324a', '#f0c22a', '#3fd16a'].forEach((c, i) => { g.fillStyle = i === on ? c : '#4a3a3a'; g.beginPath(); g.arc(ax, top + (0.13 + i * 0.21) * u, 0.075 * u, 0, 7); g.fill(); });
  };
  const sideCar = (dz, s, c) => { // somebody waiting at the cross street
    const [sx, y, u] = P(dz, s * 2.5), w = 1.0 * u; g.strokeStyle = INK; g.lineWidth = Math.max(1, u * 0.05);
    g.fillStyle = c; g.fillRect(sx - w / 2, y - 0.42 * u, w, 0.3 * u); g.strokeRect(sx - w / 2, y - 0.42 * u, w, 0.3 * u);
    g.fillStyle = '#7fb4e0'; g.fillRect(sx - w * 0.24, y - 0.64 * u, w * 0.5, 0.22 * u); g.strokeRect(sx - w * 0.24, y - 0.64 * u, w * 0.5, 0.22 * u);
    g.fillStyle = INK; for (const wx of [-0.3, 0.3]) { g.beginPath(); g.arc(sx + wx * w, y - 0.1 * u, 0.11 * u, 0, 7); g.fill(); }
    g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(sx - s * w / 2, y - 0.28 * u, 0.06 * u, 0, 7); g.fill();
  };
  // where something in the road lands on screen: [x, y of the ground, size]
  const spot = (o, dz) => { const k = 5 / dz; return [cxAt(dz, k) + o.x * cw * HALF * k, hz + k * GY, Math.min(cw * 0.95, cw * HALF * k * 0.87)]; };
  const thing = (o, sx, y, s, tt) => {
    g.lineWidth = Math.max(1, s * 0.05); g.strokeStyle = INK;
    if (o.kind === 0) { for (const dx of [-0.2, 0.2]) { g.fillStyle = '#f08a2a'; g.beginPath(); g.moveTo(sx + (dx - 0.16) * s, y); g.lineTo(sx + dx * s, y - s * 0.6); g.lineTo(sx + (dx + 0.16) * s, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(sx + (dx - 0.08) * s, y - s * 0.34, s * 0.16, s * 0.09); } }
    else if (o.kind === 1) { g.fillStyle = '#fff4d6'; g.fillRect(sx - s * 0.3, y - s * 0.52, s * 0.6, s * 0.2); g.strokeRect(sx - s * 0.3, y - s * 0.52, s * 0.6, s * 0.2); g.fillStyle = '#f08a2a'; for (let q = 0; q < 3; q++) g.fillRect(sx - s * 0.27 + q * s * 0.2, y - s * 0.5, s * 0.1, s * 0.16); g.fillStyle = INK; g.fillRect(sx - s * 0.26, y - s * 0.32, s * 0.05, s * 0.32); g.fillRect(sx + s * 0.21, y - s * 0.32, s * 0.05, s * 0.32); g.fillStyle = Math.sin(tt * 9) > 0 ? '#ffd23f' : '#8a6a1a'; g.beginPath(); g.arc(sx, y - s * 0.6, s * 0.07, 0, 7); g.fill(); g.stroke(); }
    else if (o.kind === 2) { // a slow car, seen from behind
      g.fillStyle = INK; g.fillRect(sx - s * 0.27, y - s * 0.1, s * 0.12, s * 0.1); g.fillRect(sx + s * 0.15, y - s * 0.1, s * 0.12, s * 0.1);
      g.fillStyle = o.c; g.fillRect(sx - s * 0.3, y - s * 0.4, s * 0.6, s * 0.32); g.strokeRect(sx - s * 0.3, y - s * 0.4, s * 0.6, s * 0.32);
      g.fillRect(sx - s * 0.22, y - s * 0.6, s * 0.44, s * 0.2); g.strokeRect(sx - s * 0.22, y - s * 0.6, s * 0.44, s * 0.2);
      g.fillStyle = '#4a5f8a'; g.fillRect(sx - s * 0.17, y - s * 0.56, s * 0.34, s * 0.13);
      g.fillStyle = '#ff3a2a'; g.fillRect(sx - s * 0.27, y - s * 0.33, s * 0.1, s * 0.07); g.fillRect(sx + s * 0.17, y - s * 0.33, s * 0.1, s * 0.07);
      if (o.c === '#f0c22a') { g.fillStyle = '#fff4d6'; g.fillRect(sx - s * 0.08, y - s * 0.68, s * 0.16, s * 0.08); g.strokeRect(sx - s * 0.08, y - s * 0.68, s * 0.16, s * 0.08); }
    } else { g.fillStyle = '#3f8f5a'; g.fillRect(sx - s * 0.28, y - s * 0.46, s * 0.56, s * 0.46); g.strokeRect(sx - s * 0.28, y - s * 0.46, s * 0.56, s * 0.46); g.fillStyle = '#2f6b45'; g.fillRect(sx - s * 0.31, y - s * 0.54, s * 0.62, s * 0.1); g.strokeRect(sx - s * 0.31, y - s * 0.54, s * 0.62, s * 0.1); }
  };

  const draw = (ctx, car) => {
    g = ctx; z = car.z; x = car.x;
    const { tt, spin = 0, input = 0, calm = false } = car, curb = car.curb != null ? car.curb : Math.abs(x) > 1.05;
    g.save(); g.clearRect(0, 0, cw, ch);
    g.translate(cw / 2, ch / 2 + (curb && !car.over ? Math.sin(tt * 40) * 2.5 : 0)); g.rotate(calm ? 0 : Math.sin(tt * 1.3) * 0.06 + (spin > 0 ? Math.sin(spin * 22) * 0.35 : 0)); g.scale(1.2, 1.2); g.translate(-cw / 2, -ch / 2);
    // dusk sky, a moon, and the far end of town
    const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#2b1a55'); sky.addColorStop(0.6, '#a04a8a'); sky.addColorStop(1, '#ffa070'); g.fillStyle = sky; g.fillRect(-60, -60, cw + 120, hz + 62);
    g.fillStyle = '#fff4d6'; for (let i = 0; i < 14; i++) g.fillRect(rnd(i, 20) * cw, rnd(i, 21) * hz * 0.5, 2, 2);
    const drift = -curve(z + 60) * 46;
    g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(cw * 0.76 + drift * 0.4, hz * 0.34, 20, 0, 7); g.fill();
    for (let i = -2; i < 16; i++) { const bw = cw / 11, h = 18 + rnd(i + 40, 22) * hz * 0.42, bx = i * bw + drift; g.fillStyle = i % 2 ? '#3a2466' : '#46307a'; g.fillRect(bx, hz - h, bw + 1, h + 2); g.fillStyle = '#ffd98a'; for (let w = 0; w < 4; w++) if (rnd(i * 7 + w, 23) > 0.5) g.fillRect(bx + 4 + (w % 2) * bw * 0.45, hz - h + 5 + Math.floor(w / 2) * 9, 3, 4); }
    // the street, one strip at a time from near to far
    for (let y = ch + 60; y > hz; y -= 3) {
      const k = (y - hz) / GY, dz = 5 / k, wz = z + dz, band = Math.floor(wz / 5) % 2, cx = cxAt(dz, k), hw = cw * HALF * k, slot = Math.floor(wz / BL), into = wz - slot * BL;
      if (isX(slot)) { g.fillStyle = '#4a4860'; g.fillRect(-60, y - 3, cw + 120, 3.6); if (Math.abs(into - BL / 2) < 0.22) { g.fillStyle = '#f0c22a'; for (let q = -9; q < 9; q += 2) if (Math.abs(q + 0.5) > 1.3) g.fillRect(cx + q * hw * 0.42, y - 3, hw * 0.42, 3.6); } continue; }
      g.fillStyle = '#2f2748'; g.fillRect(-60, y - 3, cw + 120, 3.6);
      g.fillStyle = Math.floor(wz / 2) % 2 ? '#b3adc2' : '#a8a2b8'; g.fillRect(cx - hw * BX, y - 3, hw * BX * 2, 3.6);
      g.fillStyle = '#ebe6f2'; g.fillRect(cx - hw * 1.12, y - 3, hw * 2.24, 3.6);
      g.fillStyle = band ? '#4f4d63' : '#494760'; g.fillRect(cx - hw, y - 3, hw * 2, 3.6);
      const walk = (isX(slot + 1) && into > BL - 3.2) || (isX(slot - 1) && into < 3.2);
      if (walk) { g.fillStyle = '#fffaf0'; for (let q = -5; q < 5; q++) g.fillRect(cx + (q + 0.2) * hw * 0.2, y - 3, hw * 0.12, 3.6); }
      else if (band) { g.fillStyle = '#fffaf0'; g.fillRect(cx - hw * 0.345, y - 3, hw * 0.05, 3.6); g.fillRect(cx + hw * 0.295, y - 3, hw * 0.05, 3.6); }
    }
    // everything standing on the street, far ones first
    const things = [], s0 = Math.floor((z + 1.5) / BL), s1 = Math.floor((z + 118) / BL);
    for (let sl = s0; sl <= s1; sl++) {
      const zs = sl * BL;
      if (isX(sl)) { if (zs - z > 4.5) things.push([zs - z, () => signal(zs - z, tt)]); for (const s of [-1, 1]) if (rnd(sl, 30 + s) > 0.35 && zs + 8 - z > 2) things.push([zs + 8 - z, () => sideCar(zs + 8 - z, s, CARS[Math.floor(rnd(sl, 33 + s) * CARS.length)])]); continue; }
      for (const s of [-1, 1]) {
        things.push([zs + BL - z, () => building(sl, s)]);
        if ((sl + (s > 0 ? 1 : 0)) % 2 === 0 && zs + 2 - z > 3) things.push([zs + 2 - z, () => lamp(zs + 2 - z, s)]);
        const pk = Math.floor(rnd(sl * 2 + s, 34) * 7); if (pk < 4 && zs + 10 - z > 3) things.push([zs + 10 - z, () => prop(zs + 10 - z, s, pk)]);
      }
    }
    for (const o of obs) { const dz = o.z - z; if (!o.hit && dz > 1.2 && dz < 115) things.push([dz, () => thing(o, ...spot(o, dz), tt)]); }
    if (car.cow) { const dz = LEN * 0.42 - z; if (dz > 1.5 && dz < 115) things.push([dz, () => { const xo = -1.5 + ((tt * 0.16) % 3), [sx, sy, u] = P(dz, xo); car.cow(sx, sy, u * 0.9); }]); } // a rare night: a cow is crossing. It is in no hurry and it is not in the way
    const fz = LEN - z;
    if (fz > 1 && fz < 115) things.push([fz, () => { // home: a checkered line and a banner over the street
      const a = P(fz, -1), b = P(fz, 1), u = a[2], h = Math.max(4, 0.22 * u);
      for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? INK : '#fff'; g.fillRect(a[0] + i * (b[0] - a[0]) / 10, a[1] - h, (b[0] - a[0]) / 10 + 1, h); }
      g.strokeStyle = INK; g.lineWidth = Math.max(1.5, u * 0.07); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0], a[1] - 2.6 * u); g.moveTo(b[0], b[1]); g.lineTo(b[0], b[1] - 2.6 * u); g.stroke();
      g.fillStyle = '#ffe08a'; g.fillRect(a[0], a[1] - 2.6 * u, b[0] - a[0], 0.7 * u); g.strokeRect(a[0], a[1] - 2.6 * u, b[0] - a[0], 0.7 * u);
      if (u > 12) { g.fillStyle = INK; g.font = Math.round(0.5 * u) + 'px VCR, monospace'; g.textAlign = 'center'; g.fillText('HOME', (a[0] + b[0]) / 2, a[1] - 2.08 * u); }
    }]);
    things.sort((a, b) => b[0] - a[0]); for (const th of things) th[1]();
    g.restore();
    if (!calm) { g.globalAlpha = 0.3; g.drawImage(g.canvas, Math.sin(tt * 2.1) * 12, Math.cos(tt * 1.7) * 7, g.canvas.width / scale, g.canvas.height / scale); g.globalAlpha = 1; } // seeing double (not in calm mode)
    // dashboard: your hands answer right away, the car does not
    g.fillStyle = 'rgba(20,8,30,.35)'; g.beginPath(); g.ellipse(cw / 2, ch - 50, cw * 0.36, 16, 0, 0, 7); g.fill(); // the car's shadow on the street
    g.fillStyle = car.color || '#e8553a'; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(cw * 0.04, ch + 10); g.lineTo(cw * 0.2, ch - 44); g.quadraticCurveTo(cw * 0.5, ch - 70, cw * 0.8, ch - 44); g.lineTo(cw * 0.96, ch + 10); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(42,22,12,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cw * 0.5, ch - 56); g.lineTo(cw * 0.5, ch - 14); g.stroke(); g.strokeStyle = INK; g.lineWidth = 5;
    for (const d of [-1, 1]) { g.fillStyle = '#fff4c0'; g.beginPath(); g.ellipse(cw / 2 + d * cw * 0.25, ch - 43, 13, 7, d * 0.25, 0, 7); g.fill(); g.stroke(); } // headlights
    g.save(); g.translate(cw / 2, ch - 40); g.rotate(input * 1.3); for (const [c, w] of [[INK, 17], ['#fff4d6', 9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.moveTo(-46, 4); g.lineTo(-12, 4); g.moveTo(46, 4); g.lineTo(12, 4); g.moveTo(0, 14); g.lineTo(0, 46); g.stroke(); } // three spokes: one bar read as a "no" sign (AI playtest 1)
    g.fillStyle = '#fff4d6'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(0, 4, 13, 0, 7); g.fill(); g.stroke(); g.restore();
  };
  return { obs, curve, draw, spot, thing: (ctx, ...a) => { g = ctx; thing(...a); } };
}

// ---------------------------------------------------------------- the replay
// The phone sends the last moment before a crash: { h: what was hit, o: things already knocked away, m: cars ahead,
// f: [ms before the crash, how far along, how far to the side, the wheel] and the clock tt }. Numbers only, and few of them.
const num = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
export function readTape(m, road, len) { // whatever a phone sends is checked before the TV draws it
  if (!m || !Array.isArray(m.f) || !Number.isInteger(m.h) || !road.obs[m.h]) return null;
  const f = m.f.slice(-30).filter(Array.isArray).map((a) => [num(a[0], 0, TAPE + 200), num(a[1], 0, len), num(a[2], -1.4, 1.4), num(a[3], -1, 1)]).sort((a, b) => b[0] - a[0]);
  return f.length < 2 ? null : { h: m.h, hz: num(m.hz, 0, len + 200), o: (Array.isArray(m.o) ? m.o : []).slice(0, 3).map(Number), m: (Array.isArray(m.m) ? m.m : []).slice(0, 4).filter((a) => Array.isArray(a) && Number.isInteger(a[0]) && road.obs[a[0]] && Number.isFinite(a[1])).map((a) => [a[0], num(a[1], 0, len + 200)]), tt: num(m.tt, 0, 999), f };
}
// A bot has no phone, so its crash is acted out: it drifts into the next thing in the road.
export function botTape(road, z, v, tt) {
  const h = road.obs.findIndex((o) => o.z > z + 2); if (h < 0) return null;
  const o = road.obs[h], side = o.x > 0 ? -1 : o.x < 0 ? 1 : Math.random() < 0.5 ? -1 : 1, off = 0.5 + Math.random() * 0.35, f = [];
  for (let ms = TAPE; ms >= 0; ms -= 65) { const k = ms / TAPE; f.push([ms, o.z - REACH - (v + 6 - (o.kind === 2 ? TRAFFIC : 0)) * ms / 1000, o.x + side * off * k * k + Math.sin(k * 5) * 0.08 * k, -side * (k > 0.45 ? 0.6 : -0.8)]); }
  return { h, hz: o.z, o: [], m: [], tt, f };
}
// Where the car was `ms` before the crash, between two taped moments
export function atTape(c, ms) {
  let i = 0; while (i < c.f.length - 2 && c.f[i + 1][0] > ms) i++;
  const a = c.f[i], b = c.f[i + 1], q = a[0] > b[0] ? num((a[0] - ms) / (a[0] - b[0]), 0, 1) : 1, mix = (k) => a[k] + (b[k] - a[k]) * q;
  return { z: mix(1), x: mix(2), input: mix(3) };
}
// Put everything in the road where it stood `ms` before the crash. Traffic was rolling, so it runs back too.
export function setRoad(road, c, ms, thrown) {
  road.obs.forEach((o, i) => { if (o.z0 == null) o.z0 = o.z; o.z = o.z0; o.hit = c.o.includes(i) || (i === c.h && thrown); });
  for (const [i, z] of [[c.h, c.hz], ...c.m]) { const o = road.obs[i]; o.z = z - (o.kind === 2 ? TRAFFIC * ms / 1000 : 0); }
}

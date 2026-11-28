// BLOB OPS shared rules: the arena, walls, line of sight. Used by the TV (referee, bots, map view)
// and by every phone (its own first-person view), so both sides agree on where the walls are.
// 0 = floor. 1 to 4 = wall styles (studio flats, crates, curtain, set pieces).
export const MAP = [
  '111111111111111',
  '100000030000001',
  '102200030002201',
  '100000000000001',
  '100040000040001',
  '100000222000001',
  '100040000040001',
  '100000000000001',
  '102200030002201',
  '100000030000001',
  '111111111111111',
];
export const MW = MAP[0].length, MH = MAP.length;
export const SPAWNS = [[1.5, 1.5, 0.8], [13.5, 9.5, 3.9], [13.5, 1.5, 2.4], [1.5, 9.5, -0.8], [7.5, 3.5, 1.57], [7.5, 7.5, -1.57], [2.5, 5.5, 0], [12.5, 5.5, 3.14]];
export const FOV = 1.15, HIT_R = 0.4, RANGE = 13, COOLDOWN = 330, DMG = 34, MOVE = 2.9, RESPAWN = 3000, SHIELD = 1600;

export const cell = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? 1 : MAP[y | 0].charCodeAt(x | 0) - 48);
export const solid = (x, y) => cell(x, y) !== 0;
export const blocked = (x, y, r = 0.23) => solid(x - r, y - r) || solid(x + r, y - r) || solid(x - r, y + r) || solid(x + r, y + r);
export function los(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.12);
  for (let i = 1; i < n; i++) if (solid(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  return true;
}
// Cast one ray. Returns distance, which face was hit (0 = x side, 1 = y side), the wall style, and where along the block (0..1).
export function ray(x, y, ang) {
  const dx = Math.cos(ang) || 1e-9, dy = Math.sin(ang) || 1e-9;
  let mx = Math.floor(x), my = Math.floor(y);
  const ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
  let tx = (dx < 0 ? x - mx : mx + 1 - x) * ddx, ty = (dy < 0 ? y - my : my + 1 - y) * ddy, side = 0;
  for (let i = 0; i < 40; i++) {
    if (tx < ty) { tx += ddx; mx += sx; side = 0; } else { ty += ddy; my += sy; side = 1; }
    const c = cell(mx, my);
    if (c) { const d = side ? ty - ddy : tx - ddx, hit = side ? x + d * dx : y + d * dy; return { d, side, type: c, frac: hit - Math.floor(hit) }; }
  }
  return { d: 40, side: 0, type: 1, frac: 0.5 };
}
// Every spawn starts out facing down the longest clear view, never nose to a crate.
for (const s of SPAWNS) {
  let best = -1;
  for (let i = 0; i < 16; i++) { const an = i * Math.PI / 8, v = ray(s[0], s[1], an).d + 0.5 * (Math.cos(an) * (MW / 2 - s[0]) + Math.sin(an) * (MH / 2 - s[1])) / 8; if (v > best) { best = v; s[2] = an > Math.PI ? an - Math.PI * 2 : an; } }
}
export const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
// Is b inside a's crosshair? a = { x, y, a }.
export function aimedAt(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
  if (d > RANGE || d < 0.05) return 0;
  if (Math.abs(wrap(Math.atan2(dy, dx) - a.a)) > Math.atan2(HIT_R, d) + 0.015) return 0;
  return los(a.x, a.y, b.x, b.y) ? d : 0;
}
// Next cell to step to on the shortest walk from one cell to another (for bots).
export function nextStep(fx, fy, tx, ty) {
  fx |= 0; fy |= 0; tx |= 0; ty |= 0;
  if (fx === tx && fy === ty) return [tx, ty];
  const prev = new Map(), key = (x, y) => y * MW + x, q = [[tx, ty]]; prev.set(key(tx, ty), -1);
  while (q.length) {
    const [x, y] = q.shift();
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + ax, ny = y + ay, k = key(nx, ny);
      if (solid(nx, ny) || prev.has(k)) continue;
      prev.set(k, key(x, y));
      if (nx === fx && ny === fy) { const p = prev.get(k); return [p % MW, Math.floor(p / MW)]; }
      q.push([nx, ny]);
    }
  }
  return [fx, fy];
}
export const openCells = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (!solid(x, y)) openCells.push([x, y]);

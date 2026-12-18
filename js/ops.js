// BLOB OPS shared rules: the arena, walls, line of sight. Used by the TV (referee, bots, map view)
// and by every phone (its own first-person view), so both sides agree on where the walls are.
// 0 = floor. 1 to 4 = wall styles (studio flats, crates, curtain, set pieces).
// Every first-person game shares this file. MAPS holds one floor plan per game, and useMap() switches between them.
// 0 = floor. 1 to 4 = wall styles (studio flats, crates, curtain, set pieces). 5 and 6 = red and blue team walls.
// 7 = hedge. 9 = a shutter that opens partway through a game (see setDoors).
export const MAPS = {
  ops: [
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
  ],
  // Capture the Soup: red base on the left, blue on the right, a wall with a shutter down the middle
  soup: [
    '111111111111111111111',
    '100000000000000000001',
    '100220000010000022001',
    '500020040010040020006',
    '500000000090000000006',
    '500040020090020040006',
    '500000000090000000006',
    '500020040010040020006',
    '100220000010000022001',
    '100000000000000000001',
    '111111111111111111111',
  ],
  // Props Department: an open warehouse with a few shelves to hide behind
  props: [
    '11111111111111111',
    '10000000300000001',
    '10220000000002201',
    '10000040004000001',
    '10000000000000001',
    '13000022022000031',
    '10000000000000001',
    '10000040004000001',
    '10220000000002201',
    '10000000300000001',
    '11111111111111111',
  ],
  // Shopping Spree: a supermarket, shelves in rows with a cross aisle
  store: [
    '1111111111111111111',
    '1000000000000000001',
    '1002002002002002001',
    '1002002002002002001',
    '1002002002002002001',
    '1000000000000000001',
    '1002002002002002001',
    '1002002002002002001',
    '1002002002002002001',
    '1000000000000000001',
    '1111111111111111111',
  ],
  // Room Service: a hotel floor. One wide corridor with rooms off both sides
  hotel: [
    '1111111111111111111',
    '1000300030003000301',
    '1000300030003000301',
    '1303330333033303301',
    '1000000000000000001',
    '1000000000000000001',
    '1303330333033303301',
    '1000300030003000301',
    '1000300030003000301',
    '1000300030003000301',
    '1111111111111111111',
  ],
  // Catch the Intern: a hedge maze with no dead ends
  maze: [
    '7777777777777777777',
    '7000700000700000007',
    '7070707770707777707',
    '7000700070700070007',
    '7077777070777070707',
    '7000000070700070707',
    '7777777770707770707',
    '7000000000707000007',
    '7070707777707070777',
    '7070007000700070007',
    '7070777070707770707',
    '7000000070000000007',
    '7777777777777777777',
  ],
};
const SPAWN_SETS = {
  ops: [[1.5, 1.5], [13.5, 9.5], [13.5, 1.5], [1.5, 9.5], [7.5, 3.5], [7.5, 7.5], [2.5, 5.5], [12.5, 5.5]],
  soup: [[2.5, 4.5], [18.5, 4.5], [2.5, 6.5], [18.5, 6.5], [1.5, 3.5], [19.5, 3.5], [1.5, 7.5], [19.5, 7.5]], // even = red side, odd = blue side
  props: [[8.5, 4.5], [1.5, 1.5], [15.5, 9.5], [15.5, 1.5], [1.5, 9.5], [4.5, 4.5], [12.5, 6.5], [8.5, 8.5]],
  maze: [[1.5, 1.5], [17.5, 11.5], [17.5, 1.5], [1.5, 11.5], [9.5, 7.5], [5.5, 5.5], [13.5, 9.5], [9.5, 1.5]],
  store: [[17.5, 1.5], [17.5, 9.5], [17.5, 5.5], [13.5, 1.5], [13.5, 9.5], [10.5, 1.5], [10.5, 9.5], [16.5, 3.5]],
  hotel: [[1.5, 4.5], [1.5, 5.5], [2.5, 4.5], [2.5, 5.5], [3.5, 4.5], [3.5, 5.5], [4.5, 4.5], [4.5, 5.5]],
};
export let MAP = MAPS.ops, MW = MAP[0].length, MH = MAP.length, SPAWNS = [], openCells = [], mapId = '';
let doors = false;
// The shutters (wall style 9) are solid until a game opens them.
export const setDoors = (open) => { doors = !!open; };
export const doorsOpen = () => doors;
export const FOV = 1.15, HIT_R = 0.4, RANGE = 13, COOLDOWN = 330, DMG = 34, MOVE = 2.9, RESPAWN = 3000, SHIELD = 1600;

export const cell = (x, y) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return 1; const c = MAP[y | 0].charCodeAt(x | 0) - 48; return c === 9 && doors ? 0 : c; };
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
// Switches the floor plan. Every spawn starts out facing down the longest clear view, never nose to a crate.
export function useMap(id) {
  mapId = MAPS[id] ? id : 'ops'; MAP = MAPS[mapId]; MW = MAP[0].length; MH = MAP.length; doors = false;
  openCells = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (!solid(x, y)) openCells.push([x, y]);
  SPAWNS = SPAWN_SETS[mapId].map((s) => {
    let best = -1, face = 0;
    for (let i = 0; i < 16; i++) { const an = i * Math.PI / 8, v = ray(s[0], s[1], an).d + 0.5 * (Math.cos(an) * (MW / 2 - s[0]) + Math.sin(an) * (MH / 2 - s[1])) / 8; if (v > best) { best = v; face = an > Math.PI ? an - Math.PI * 2 : an; } }
    return [s[0], s[1], face];
  });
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
useMap('ops');

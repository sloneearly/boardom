// THE BACKLOT: the casino floor of Hosto Mosto's game show. This file is only the map data.
// The rules that use it are in game.js, and the drawing is in tv_board.js.
//
// The map is a graph. Every space has an id, a position (x, y on the floor, z for height),
// a type, and a list of exits. Players always move forward along exits.
//
//   r0..r31  The Strip, the big outer loop. r0 is START (bottom middle).
//   w0..w3, hub, e0..e3   High Roller Row, straight across the floor. The Spotlight sweeps it.
//   n1, hub, s0, s1       The Alley, straight down the floor. A shortcut back to Start.
//   hub      the roulette table in the middle, where the Row and the Alley cross
//   l0, l1   the stairs up to the VIP Balcony
//   c0..c5   the VIP Balcony (up high). Two places to jump off.

export const TYPES = {
  S: { name: 'Start',        color: '#f2f2f2', icon: 'GO' },
  B: { name: 'Blue',         color: '#4a6fd1', icon: '+' },
  R: { name: 'Red',          color: '#d9463b', icon: '-' },
  Q: { name: 'Event',        color: '#f0b429', icon: '?' },
  I: { name: 'Item',         color: '#3fb0a8', icon: 'i' },
  P: { name: 'Shop',         color: '#e86fa8', icon: '$' },
  Z: { name: 'Zimblort',     color: '#8a5bd1', icon: 'Z' },
  V: { name: 'Duel',         color: '#e8553a', icon: 'VS' },
  L: { name: 'Wheel',        color: '#c9b13a', icon: '*' },
  W: { name: 'Cannon',       color: '#55506a', icon: 'C' },
  T: { name: 'Trapdoor',     color: '#5a3a1e', icon: 'T' },
  K: { name: 'Bank',         color: '#5bb04a', icon: 'B' },
  D: { name: 'Director',     color: '#2a2a33', icon: 'D' },
  X: { name: 'Light switch', color: '#ffe08a', icon: '!' },
  G: { name: 'Gold',         color: '#f0c22a', icon: '++' },
  C: { name: 'Security',     color: '#2f4f9a', icon: 'S' },
  U: { name: 'Lucky box',    color: '#ff8a3a', icon: '!' },
  M: { name: 'Slot machine', color: '#7a1f3a', icon: '777' },
  '-': { name: 'Stairs',     color: '#b08a5a', icon: '' },
};

// What each kind of space does, in two or three words. The key under the board and the map on the phone both use these.
export const SHORT = { S: 'start', B: '+3 coins', R: '-3 coins', G: '+8 coins', Q: 'surprise', U: 'lucky box', I: 'free item', P: 'shop', V: 'duel', L: 'wheel', W: 'cannon', K: 'bank pot', C: 'security', M: 'slot machine', Z: 'shady deal', T: 'trapdoor', D: 'road closes', X: 'spotlight', '-': 'stairs' };

const RING = 'S B U W R I M Q B R B C K T M Q B P I D X R V B B Z U R M D Q C'.split(' ');
const WEST = 'B G Z M'.split(' '), EAST = 'Q G C B'.split(' ');
const CAT = 'G I G G Q G'.split(' ');

// The Strip is a rounded rectangle. Spaces are spread evenly along it, starting at the
// bottom middle and going clockwise as seen on the TV (left side first).
export const RING_N = 32;
const RING_XY = (() => {
  const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.62);
  const at = (a) => [500 + 452 * f(Math.cos(a)), 300 + 272 * f(Math.sin(a))];
  const pts = []; let len = 0;
  for (let k = 0; k <= 4000; k++) { const p = at(Math.PI / 2 + (k / 4000) * Math.PI * 2); if (k) len += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]); pts.push([...p, len]); }
  const out = []; let k = 0;
  for (let i = 0; i < RING_N; i++) { const want = (i / RING_N) * len; while (pts[k][2] < want) k++; out.push([Math.round(pts[k][0]), Math.round(pts[k][1])]); }
  out[0] = [500, 572]; out[8] = [48, 300]; out[16] = [500, 28]; out[24] = [952, 300]; // the four doors sit dead centre
  return out;
})();

export const NODES = {};
const add = (id, x, y, z, type, next, extra) => { NODES[id] = { id, x, y, z, type, next, ...extra }; };

for (let i = 0; i < RING_N; i++) { const [x, y] = RING_XY[i]; add('r' + i, x, y, 0, RING[i], [{ to: 'r' + ((i + 1) % RING_N) }]); }
const ROW_X = [138, 229, 319, 410, 500, 590, 681, 771, 862];
for (let i = 0; i < 4; i++) add('w' + i, ROW_X[i], 300, 0, WEST[i], [{ to: i < 3 ? 'w' + (i + 1) : 'hub' }]);
for (let i = 0; i < 4; i++) add('e' + i, ROW_X[5 + i], 300, 0, EAST[i], [{ to: i < 3 ? 'e' + (i + 1) : 'r24' }]);
add('n1', 500, 222, 0, 'I', [{ to: 'hub' }]);
add('s0', 500, 392, 0, 'U', [{ to: 's1' }]);
add('s1', 500, 482, 0, 'V', [{ to: 'r0' }]);
add('hub', 500, 300, 0, 'L', [
  { to: 'e0', label: 'HIGH ROLLER ROW (east: gold, Security)' },
  { to: 's0', label: 'THE ALLEY (south: back to Start)' },
]);
add('l0', 122, 196, 27, '-', [{ to: 'l1' }]);
add('l1', 186, 204, 54, '-', [{ to: 'c0' }]);
const CATX = [252, 364, 474, 586, 698, 810];
for (let i = 0; i < 6; i++) add('c' + i, CATX[i], 212, 80, CAT[i], [{ to: i < 5 ? 'c' + (i + 1) : 'r22' }]);

// Junctions. The first exit is the default if a player does not choose in time.
NODES.r8.next = [
  { to: 'r9', label: 'THE STRIP (long way, safer)', branch: 'o' },
  { to: 'w0', label: 'HIGH ROLLER ROW (gold, but the Spotlight!)', branch: 'm' },
];
NODES.r10.next = [
  { to: 'r11', label: 'STAY ON THE FLOOR' },
  { to: 'l0', label: 'STAIRS TO THE VIP BALCONY (gold up there)' },
];
NODES.r16.next = [
  { to: 'r17', label: 'THE STRIP (shop, long way)' },
  { to: 'n1', label: 'THE ALLEY (shortcut down the middle)' },
];
NODES.c2.next = [
  { to: 'c3', label: 'KEEP WALKING' },
  { to: 'n1', label: 'JUMP OFF! (lands in the Alley)', jump: true },
];
NODES.c4.next = [
  { to: 'c5', label: 'KEEP WALKING' },
  { to: 'e1', label: 'JUMP OFF! (lands on the Row)', jump: true },
];
NODES.c5.next = [{ to: 'r22', slide: true }];

// The last turns can change the floor (game.js, finaleFloor). What a space does tonight:
export const typeAt = (id, twist) => { const ty = NODES[id].type; return twist === 'gold' && ty === 'R' ? 'G' : twist === 'lucky' && ty === 'B' ? 'U' : ty; };
export const START = 'r0';
export const JUNCTION_GATE = 'r8';                          // the Director can close one branch here
export const GATE_AT = { m: 'w0', o: 'r9' };               // where the CLOSED sign goes
export const MIDDLE = ['w0', 'w1', 'w2', 'w3', 'hub', 'e0', 'e1', 'e2', 'e3']; // where the Spotlight hits
export const BALCONY = ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'];
export const MACHINES = ['r6', 'w3', 'r14', 'r28'];         // Grumbo's slot machines. One soup each at the end, for whoever owns them
export const SOUP_SPOTS = ['r4', 'r7', 'r9', 'r11', 'r15', 'r19', 'r23', 'r27', 'e1', 's0', 'c3', 'w1'];
export const CANNON_AT = 'r3', CANNON_TO = 'r19';
export const TRAP_EXITS = ['r2', 'r21', 'w0', 'c1', 'r27', 's0'];
export const LIGHT_START = 5;

export const ORDER = Object.keys(NODES); // stable order, used by the admin page
export const label = (id) => { const n = NODES[id]; return n ? `${id} ${TYPES[n.type].name}` : id; };

// Set pieces on the casino floor. Pure decoration plus labels for the special spaces.
// Each has a floor position; the TV draws them back to front together with the players.
const near = (id, dx, dy) => ({ x: NODES[id].x + dx, y: NODES[id].y + dy });
export const PROPS = [
  { kind: 'vault', ...near('r12', -6, -78) },
  { kind: 'shop', ...near('r17', 18, -74) },
  { kind: 'slots', x: 742, y: -52 },
  { kind: 'cannon', ...near('r3', -84, 84) },
  { kind: 'booth', ...near('e2', -40, 138) },
  { kind: 'table', ...near('w2', -34, 128) },
  { kind: 'spotlight', x: 626, y: 428 },
  { kind: 'chips', x: 196, y: 446 },
  { kind: 'cards', x: 376, y: 462 },
  { kind: 'dice', x: 868, y: 452 },
  { kind: 'neon', x: 392, y: -86, text: 'LOSE BIG', color: '#ff5fa8' },
  { kind: 'lurk', ...near('r25', -46, 10) }, // Zimblort is here too. Nobody has seen him walk between the two
  // the machines people can own stand beside their space, never on top of it or of whoever is standing there
  { kind: 'machine', at: 'r6', ...near('r6', 44, -22) },
  { kind: 'machine', at: 'w3', ...near('w3', 0, -34) },
  { kind: 'machine', at: 'r14', ...near('r14', -4, -32) },
  { kind: 'machine', at: 'r28', ...near('r28', -14, -34) },
];

// The ways out of a space. gate: the branch the Director has closed ('m' or 'o'), if any.
export function exits(id, gate) { const n = NODES[id]; return gate && id === JUNCTION_GATE ? n.next.filter((e) => e.branch !== gate) : n.next; }
// Every space you could be standing on after exactly 1, 2, 3... n steps. One list per number.
export function reach(from, n, gate) {
  const out = []; let at = [from];
  for (let k = 0; k < n; k++) { at = [...new Set(at.flatMap((id) => exits(id, gate).map((e) => e.to)))]; out.push(at); }
  return out;
}
// Shortest number of steps from a to b following exits. The TV prints this for every blob every frame, so each
// start's distances are worked out once and kept.
const tables = new Map();
export function stepsBetween(a, b, gate) {
  if (!NODES[a]) return 99;
  const key = a + '|' + (gate || '');
  let T = tables.get(key);
  if (!T) {
    T = { [a]: 0 }; let frontier = [a], d = 0;
    while (frontier.length) { d++; const next = []; for (const id of frontier) for (const e of exits(id, gate)) if (T[e.to] === undefined) { T[e.to] = d; next.push(e.to); } frontier = next; }
    tables.set(key, T);
  }
  return T[b] === undefined ? 99 : T[b];
}
// The space you would be on k steps before reaching target (walking the default exits backwards).
export function before(target, k) {
  let cur = target;
  for (let i = 0; i < k; i++) {
    const prev = ORDER.find((id) => NODES[id].next[0].to === cur && !NODES[id].next[0].jump) || ORDER.find((id) => NODES[id].next.some((e) => e.to === cur && !e.jump)); // a road that starts at a fork's second exit counts too, or the Soup Magnet lands on the can and walks away from it
    if (!prev) break; cur = prev;
  }
  return cur;
}

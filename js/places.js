// Where each first-person game happens. They share a handful of floor plans (ops.js), and used to share one set of
// purple walls too, so a hotel, a supermarket and a monster's city all looked like the same room. This file is the
// look of each place: what the floor is, and what every kind of block is made of. Looks only. Which blocks are solid,
// and where they are, is still in ops.js.
//
//   PLACES[game id] = { floor, pat, sky, ground, w: { block number: [front, side, skin] } }
//     floor, pat    the floor on the TV map, and the pattern on it (see FLOORS)
//     sky, ground   the ceiling and the floor on the phone
//     front, side   the two wall colors on the phone. front is also the top of the block on the TV map
//     skin          what is drawn on it: SKINS for the phone and the front face, TOPS for the map from above
// Block numbers are the ones in ops.js: 1 outer wall, 2 low blocks, 3 tall blocks, 4 set pieces, 5 and 6 team walls, 7 hedge, 9 shutter.
import * as OPS from './ops.js?v=12221800';

const INK = '#2a160c', TEAM = { 5: ['#ff8f7a', '#e8735e', 'brick'], 6: ['#7fa2f0', '#6587d6', 'brick'], 7: ['#5aa84f', '#478f3f', 'hedge'], 9: ['#f0b429', '#cf9a1e', 'shutter'] };
export const PLACES = {
  // the paintball set: painted flats and crates
  ops: { floor: '#efe2c2', pat: 'none', sky: '#3a2166', ground: '#e9d9b4', w: { 1: ['#8a5bd1', '#7447ba', 'flat'], 2: ['#e0b070', '#c9965a', 'crate'], 3: ['#d9463b', '#bd3a30', 'drape'], 4: ['#3fb0a8', '#34968f', 'case'] } },
  // two soup vaults with a shutter between them
  ctf: { floor: '#cfd3d8', pat: 'plates', sky: '#2b3442', ground: '#b9bec6', w: { 1: ['#7c8794', '#667080', 'rivets'], 2: ['#f0c22a', '#cf9f1e', 'pallet'], 4: ['#4b5a6e', '#3d4a5c', 'case'] } },
  // the prop store: steel sheds and shelving
  props: { floor: '#d6cfc0', pat: 'planks', sky: '#4a4038', ground: '#c4bba8', w: { 1: ['#9aa39a', '#838c84', 'tin'], 2: ['#c98a4a', '#ad7339', 'pallet'], 3: ['#d9463b', '#bd3a30', 'drape'], 4: ['#5f7f9c', '#4e6b86', 'case'] } },
  intern: { floor: '#d8c690', pat: 'gravel', sky: '#8fd0f0', ground: '#d8c690', w: {} },
  // the machine room, after hours
  ghost: { floor: '#3b3548', pat: 'grate', sky: '#120e1c', ground: '#332d40', w: { 1: ['#6a4048', '#54323a', 'brick'], 2: ['#66727e', '#525c68', 'gauges'], 3: ['#b5482e', '#933722', 'furnace'], 4: ['#3f6f74', '#32595e', 'tank'] } },
  shop: { floor: '#f2f0e6', pat: 'tiles', sky: '#dfe9e6', ground: '#e6e2d2', w: { 1: ['#a9cfdd', '#8fb8c8', 'cooler'], 2: ['#f0e2c0', '#d8c8a2', 'shelf'] } },
  room: { floor: '#c98f6a', pat: 'carpet', sky: '#f0dcc0', ground: '#b5604e', w: { 1: ['#8e5a3a', '#754a2f', 'panel'], 3: ['#e6c79a', '#cfae80', 'wallpaper'] } },
  // backstage: black drapes, road cases, bare boards
  crew: { floor: '#c99f6c', pat: 'planks', sky: '#1c1824', ground: '#b98d5c', w: { 1: ['#3a3448', '#2d2838', 'drape'], 2: ['#6f7787', '#5b6272', 'case'], 3: ['#d9463b', '#bd3a30', 'drape'], 4: ['#7fb6cf', '#689db5', 'flat'] } },
  // a western street with a camera track down the middle
  dolly: { floor: '#ecd3a0', pat: 'gravel', sky: '#9ed3ea', ground: '#dfc28c', w: { 1: ['#b5714a', '#9a5d3b', 'boards'], 2: ['#ecc04a', '#d1a436', 'hay'], 4: ['#8a5a3c', '#724a30', 'boards'] } },
  // a model city
  monster: { floor: '#9a9ca8', pat: 'road', sky: '#bfe2ee', ground: '#8b8d99', w: { 1: ['#a8d8ec', '#92c4da', 'cloud'], 2: ['#c9b79a', '#b09e82', 'office'], 3: ['#c0604a', '#a44f3c', 'office'], 4: ['#5f97ad', '#4e8095', 'office'] } },
  // the gala
  fingers: { floor: '#4a3358', pat: 'diamonds', sky: '#2a1626', ground: '#5a3a4e', w: { 1: ['#8a2f45', '#722538', 'wallpaper'], 2: ['#f6efe2', '#dcd2c2', 'cloth'], 3: ['#c9972a', '#ab7f20', 'drape'], 4: ['#dfe3dd', '#c4c9c2', 'pillar'] } },
  // a living room with three walls
  quiet: { floor: '#e6cfa4', pat: 'planks', sky: '#241f2c', ground: '#d2b684', w: { 1: ['#c7dcc0', '#adc4a6', 'wallpaper'], 2: ['#5f83b5', '#4e6e9b', 'sofa'], 3: ['#9a6238', '#80502d', 'shelf'], 4: ['#b5733c', '#985f30', 'boards'] } },
  // the casino with the lights off
  rat: { floor: '#2c2444', pat: 'diamonds', sky: '#120d1e', ground: '#2a2240', w: { 1: ['#3c5a4c', '#304a3e', 'panel'], 2: ['#a83a4c', '#8a2e3e', 'slots'], 3: ['#7a2a44', '#632036', 'drape'], 4: ['#2f8a5c', '#26734c', 'felt'] } },
};
export const place = (id) => PLACES[id] || PLACES.ops;
export const wallOf = (id, n) => place(id).w[n] || TEAM[n] || place(id).w[1] || PLACES.ops.w[1];

// ---------------------------------------------------------------- what is on the side of a block
// Each skin is a list of patches: [left, right, top, bottom, color], all 0 to 1 across one block. The phone draws them
// one thin column at a time, the TV draws them on the front face.
const D = 'rgba(42,22,12,.34)', L = 'rgba(255,250,235,.3)', K = INK;
const GOODS = ['#d9463b', '#f0c22a', '#4a8fd1', '#5bb04a', '#e86fa8', '#f0803a'];
const rows = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).flat();
export const SKINS = {
  flat: [], hedge: rows(3, (i) => [[0.08 + i * 0.33, 0.24 + i * 0.33, 0, 1, 'rgba(20,60,20,.22)']]), shutter: rows(4, (i) => [[0, 1, i * 0.25, i * 0.25 + 0.12, 'rgba(42,22,12,.5)']]),
  crate: [[0.47, 0.53, 0, 1, K]],
  drape: rows(4, (i) => [[i * 0.25, i * 0.25 + 0.11, 0, 1, 'rgba(20,5,20,.24)']]),
  case: [[0, 1, 0.46, 0.52, K], [0.06, 0.2, 0.06, 0.2, L], [0.8, 0.94, 0.06, 0.2, L], [0.4, 0.6, 0.38, 0.6, '#c9c9d6']],
  rivets: [[0, 1, 0.08, 0.12, D], [0, 1, 0.88, 0.92, D], ...rows(4, (i) => [[0.1 + i * 0.24, 0.15 + i * 0.24, 0.16, 0.22, L]])],
  pallet: rows(3, (i) => [[0, 1, 0.28 + i * 0.28, 0.34 + i * 0.28, K]]),
  tin: rows(6, (i) => [[i / 6, i / 6 + 0.07, 0, 1, D]]),
  brick: [...rows(4, (i) => [[0, 1, 0.19 + i * 0.2, 0.215 + i * 0.2, D]]), ...rows(5, (i) => [[i % 2 ? 0.24 : 0.49, i % 2 ? 0.27 : 0.52, i * 0.2, i * 0.2 + 0.2, D], [i % 2 ? 0.74 : 0.98, i % 2 ? 0.77 : 1, i * 0.2, i * 0.2 + 0.2, D]])],
  gauges: [[0.12, 0.42, 0.2, 0.42, '#f4ecd6'], [0.26, 0.29, 0.22, 0.34, '#d9463b'], [0.55, 0.65, 0.22, 0.32, '#7dff8a'], [0.72, 0.82, 0.22, 0.32, '#ff8a4a'], [0, 1, 0.56, 0.6, K], [0.1, 0.9, 0.68, 0.74, D], [0.1, 0.9, 0.8, 0.86, D]],
  furnace: [[0.2, 0.8, 0.42, 0.86, K], [0.26, 0.74, 0.5, 0.8, '#ffb02e'], [0.4, 0.6, 0.58, 0.8, '#fff3a8']],
  tank: [[0, 1, 0.18, 0.22, K], [0, 1, 0.78, 0.82, K], [0.12, 0.22, 0.26, 0.74, L]],
  cooler: [[0, 1, 0, 0.14, '#4a8fd1'], [0.05, 0.47, 0.2, 0.92, 'rgba(255,255,255,.6)'], [0.53, 0.95, 0.2, 0.92, 'rgba(255,255,255,.6)'], ...rows(3, (r) => rows(4, (i) => [[0.09 + i * 0.23 + (i > 1 ? 0.03 : 0), 0.2 + i * 0.23 + (i > 1 ? 0.03 : 0), 0.28 + r * 0.22, 0.4 + r * 0.22, GOODS[(i * 2 + r) % 6]]]))],
  shelf: [...rows(3, (r) => rows(5, (i) => [[0.05 + i * 0.19, 0.19 + i * 0.19, 0.1 + r * 0.31 + (i % 2) * 0.05, 0.28 + r * 0.31, GOODS[(i + r * 2) % 6]]])), ...rows(3, (r) => [[0, 1, 0.28 + r * 0.31, 0.32 + r * 0.31, K]])],
  panel: [[0, 1, 0.5, 0.54, K], [0.1, 0.44, 0.62, 0.92, D], [0.56, 0.9, 0.62, 0.92, D], [0, 1, 0, 0.06, '#c9972a']],
  wallpaper: [...rows(4, (i) => [[0.06 + i * 0.25, 0.14 + i * 0.25, 0, 0.72, L]]), [0, 1, 0.72, 0.76, K], [0, 1, 0.76, 1, D]],
  boards: rows(4, (i) => [[i * 0.25, i * 0.25 + 0.03, 0, 1, K]]),
  hay: [[0, 1, 0.3, 0.35, '#a8492e'], [0, 1, 0.66, 0.71, '#a8492e'], ...rows(5, (i) => [[0.08 + i * 0.19, 0.11 + i * 0.19, 0.4, 0.6, D]])],
  cloud: [[0.1, 0.62, 0.3, 0.44, 'rgba(255,255,255,.85)'], [0.22, 0.48, 0.2, 0.32, 'rgba(255,255,255,.85)']],
  office: rows(4, (r) => rows(3, (i) => [[0.12 + i * 0.29, 0.31 + i * 0.29, 0.08 + r * 0.23, 0.22 + r * 0.23, (i * 2 + r) % 3 ? '#fff0b0' : '#3c4a63']])),
  cloth: [...rows(5, (i) => [[0.04 + i * 0.2, 0.09 + i * 0.2, 0.2, 1, 'rgba(60,40,70,.16)']]), [0, 1, 0.12, 0.17, '#c9972a']],
  pillar: [[0, 1, 0, 0.1, '#c9972a'], [0, 1, 0.9, 1, '#c9972a'], ...rows(4, (i) => [[0.1 + i * 0.23, 0.15 + i * 0.23, 0.12, 0.88, D]])],
  sofa: [[0, 1, 0.42, 0.47, K], [0.49, 0.51, 0.47, 0.82, K], [0, 0.12, 0.3, 1, D], [0.88, 1, 0.3, 1, D]],
  slots: [[0.14, 0.86, 0.18, 0.4, '#fff4d6'], [0.2, 0.36, 0.23, 0.35, '#d9463b'], [0.42, 0.58, 0.23, 0.35, '#f0c22a'], [0.64, 0.8, 0.23, 0.35, '#4a8fd1'], [0.2, 0.8, 0.52, 0.58, K], [0, 1, 0, 0.1, '#f0c22a']],
  felt: [[0, 1, 0.42, 1, '#7a4a2a'], [0, 1, 0.4, 0.45, K]],
};

// ---------------------------------------------------------------- the same blocks from above
const TOPS = {
  crate(g, x, y, s) { g.lineWidth = s * 0.06; g.strokeRect(x + s * 0.14, y + s * 0.14, s * 0.72, s * 0.72); g.beginPath(); g.moveTo(x + s * 0.14, y + s * 0.14); g.lineTo(x + s * 0.86, y + s * 0.86); g.moveTo(x + s * 0.86, y + s * 0.14); g.lineTo(x + s * 0.14, y + s * 0.86); g.stroke(); },
  pallet(g, x, y, s) { g.fillStyle = D; for (let i = 0; i < 3; i++) g.fillRect(x + s * (0.12 + i * 0.3), y + s * 0.06, s * 0.08, s * 0.88); },
  case(g, x, y, s) { g.fillStyle = L; for (const [a, b] of [[0.08, 0.08], [0.74, 0.08], [0.08, 0.74], [0.74, 0.74]]) g.fillRect(x + s * a, y + s * b, s * 0.18, s * 0.18); g.fillStyle = K; g.fillRect(x + s * 0.36, y + s * 0.45, s * 0.28, s * 0.1); },
  drape(g, x, y, s) { g.fillStyle = 'rgba(20,5,20,.26)'; for (let i = 0; i < 4; i++) g.fillRect(x + s * (0.06 + i * 0.25), y, s * 0.1, s); },
  tin(g, x, y, s) { g.fillStyle = D; for (let i = 0; i < 5; i++) g.fillRect(x + s * (0.08 + i * 0.2), y, s * 0.06, s); },
  brick(g, x, y, s) { g.strokeStyle = D; g.lineWidth = s * 0.05; g.beginPath(); for (const v of [0.33, 0.66]) { g.moveTo(x, y + s * v); g.lineTo(x + s, y + s * v); } g.moveTo(x + s * 0.5, y); g.lineTo(x + s * 0.5, y + s * 0.33); g.moveTo(x + s * 0.2, y + s * 0.33); g.lineTo(x + s * 0.2, y + s * 0.66); g.moveTo(x + s * 0.7, y + s * 0.66); g.lineTo(x + s * 0.7, y + s); g.stroke(); },
  rivets(g, x, y, s) { g.fillStyle = L; for (const [a, b] of [[0.16, 0.16], [0.78, 0.16], [0.16, 0.78], [0.78, 0.78]]) { g.beginPath(); g.arc(x + s * a, y + s * b, s * 0.06, 0, 7); g.fill(); } },
  gauges(g, x, y, s) { g.beginPath(); g.arc(x + s * 0.34, y + s * 0.5, s * 0.2, 0, 7); g.fillStyle = '#f4ecd6'; g.fill(); g.lineWidth = s * 0.06; g.stroke(); g.beginPath(); g.moveTo(x + s * 0.34, y + s * 0.5); g.lineTo(x + s * 0.44, y + s * 0.38); g.stroke(); g.fillStyle = '#7dff8a'; g.fillRect(x + s * 0.68, y + s * 0.3, s * 0.14, s * 0.14); g.fillStyle = '#ff8a4a'; g.fillRect(x + s * 0.68, y + s * 0.56, s * 0.14, s * 0.14); },
  furnace(g, x, y, s) { g.fillStyle = K; g.fillRect(x + s * 0.2, y + s * 0.2, s * 0.6, s * 0.6); g.fillStyle = '#ffb02e'; for (let i = 0; i < 3; i++) g.fillRect(x + s * (0.27 + i * 0.17), y + s * 0.26, s * 0.1, s * 0.48); },
  tank(g, x, y, s) { g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.36, 0, 7); g.lineWidth = s * 0.07; g.stroke(); g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.14, 0, 7); g.fillStyle = '#d9463b'; g.fill(); g.stroke(); },
  cooler(g, x, y, s) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + s * 0.14, y + s * 0.14, s * 0.72, s * 0.72); },
  shelf(g, x, y, s, n) { for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { g.fillStyle = GOODS[(i * 2 + r + n) % 6]; g.fillRect(x + s * (0.12 + r * 0.42), y + s * (0.08 + i * 0.3), s * 0.34, s * 0.24); g.lineWidth = s * 0.04; g.strokeRect(x + s * (0.12 + r * 0.42), y + s * (0.08 + i * 0.3), s * 0.34, s * 0.24); } },
  panel(g, x, y, s) { g.strokeStyle = D; g.lineWidth = s * 0.07; g.strokeRect(x + s * 0.18, y + s * 0.18, s * 0.64, s * 0.64); },
  wallpaper(g, x, y, s) { g.fillStyle = L; g.fillRect(x, y + s * 0.4, s, s * 0.2); },
  boards(g, x, y, s) { g.fillStyle = D; for (let i = 1; i < 4; i++) g.fillRect(x, y + s * (i * 0.25), s, s * 0.05); },
  hay(g, x, y, s) { g.fillStyle = '#a8492e'; g.fillRect(x + s * 0.24, y, s * 0.08, s); g.fillRect(x + s * 0.68, y, s * 0.08, s); g.strokeStyle = D; g.lineWidth = s * 0.04; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(x + s * 0.4, y + s * (0.14 + i * 0.24)); g.lineTo(x + s * 0.6, y + s * (0.2 + i * 0.24)); } g.stroke(); },
  cloud(g, x, y, s, n) { if (n % 3) return; g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x + s * 0.35, y + s * 0.55, s * 0.2, 0, 7); g.arc(x + s * 0.6, y + s * 0.48, s * 0.25, 0, 7); g.fill(); },
  office(g, x, y, s, n) { g.strokeStyle = D; g.lineWidth = s * 0.06; g.strokeRect(x + s * 0.13, y + s * 0.13, s * 0.74, s * 0.74); g.strokeStyle = K; if (n % 2) { g.fillStyle = '#d8dbe2'; g.fillRect(x + s * 0.3, y + s * 0.3, s * 0.26, s * 0.26); g.strokeRect(x + s * 0.3, y + s * 0.3, s * 0.26, s * 0.26); } else { g.beginPath(); g.arc(x + s * 0.56, y + s * 0.5, s * 0.17, 0, 7); g.fillStyle = '#e8c27a'; g.fill(); g.stroke(); } },
  cloth(g, x, y, s, n) { g.fillStyle = 'rgba(60,40,70,.14)'; g.fillRect(x, y + s * 0.84, s, s * 0.16); g.lineWidth = s * 0.05; for (const [a, b] of [[0.3, 0.32], [0.7, 0.6]]) { g.beginPath(); g.arc(x + s * a, y + s * b, s * 0.15, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke(); } g.fillStyle = GOODS[n % 6]; g.beginPath(); g.arc(x + s * 0.68, y + s * 0.22, s * 0.09, 0, 7); g.fill(); g.stroke(); },
  pillar(g, x, y, s) { g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.36, 0, 7); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = s * 0.07; g.stroke(); g.strokeStyle = '#c9972a'; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.22, 0, 7); g.stroke(); },
  sofa(g, x, y, s) { g.fillStyle = D; g.fillRect(x, y, s, s * 0.26); g.fillStyle = L; g.fillRect(x + s * 0.1, y + s * 0.34, s * 0.8, s * 0.52); },
  slots(g, x, y, s) { g.fillStyle = '#f0c22a'; g.fillRect(x + s * 0.12, y + s * 0.1, s * 0.76, s * 0.2); g.fillStyle = '#fff4d6'; g.fillRect(x + s * 0.18, y + s * 0.42, s * 0.64, s * 0.34); g.lineWidth = s * 0.05; g.strokeRect(x + s * 0.18, y + s * 0.42, s * 0.64, s * 0.34); ['#d9463b', '#f0c22a', '#4a8fd1'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x + s * (0.3 + i * 0.2), y + s * 0.59, s * 0.07, 0, 7); g.fill(); }); },
  felt(g, x, y, s) { g.strokeStyle = '#f0c22a'; g.lineWidth = s * 0.05; g.strokeRect(x + s * 0.14, y + s * 0.14, s * 0.72, s * 0.72); g.fillStyle = '#fffaf0'; g.fillRect(x + s * 0.3, y + s * 0.34, s * 0.16, s * 0.26); g.fillRect(x + s * 0.54, y + s * 0.38, s * 0.16, s * 0.26); },
  hedge(g, x, y, s, n) { g.fillStyle = 'rgba(20,60,20,.24)'; for (const [a, b] of [[0.3, 0.3], [0.7, 0.62]]) { g.beginPath(); g.arc(x + s * a, y + s * b, s * (0.16 + (n % 3) * 0.02), 0, 7); g.fill(); } g.fillStyle = 'rgba(200,240,150,.25)'; g.beginPath(); g.arc(x + s * 0.62, y + s * 0.26, s * 0.12, 0, 7); g.fill(); },
  shutter(g, x, y, s) { g.fillStyle = 'rgba(42,22,12,.5)'; for (let i = 0; i < 3; i++) g.fillRect(x, y + s * (i * 2 + 1) / 6, s, s / 6); },
};
const FLOORS = {
  planks(g, w, h, s) { g.fillStyle = 'rgba(42,22,12,.1)'; for (let y = 0; y < h; y += s / 2) g.fillRect(0, y, w, 2); for (let y = 0, r = 0; y < h; y += s / 2, r++) for (let x = (r % 3) * s * 1.1; x < w; x += s * 3.3) g.fillRect(x, y, 2, s / 2); },
  tiles(g, w, h, s) { g.fillStyle = 'rgba(74,143,209,.12)'; for (let y = 0; y * s < h; y++) for (let x = y % 2; x * s < w; x += 2) g.fillRect(x * s, y * s, s, s); },
  plates(g, w, h, s) { g.strokeStyle = 'rgba(42,22,12,.13)'; g.lineWidth = 2; for (let x = 0; x < w; x += s * 2) for (let y = 0; y < h; y += s * 2) g.strokeRect(x, y, s * 2, s * 2); },
  gravel(g, w, h, s) { g.fillStyle = 'rgba(120,80,30,.16)'; for (let i = 0; i < 260; i++) { const x = (i * 97.3) % w, y = (i * 61.7 + (i % 7) * 13) % h; g.fillRect(x, y, s * 0.09, s * 0.06); } },
  grate(g, w, h, s) { g.fillStyle = 'rgba(0,0,0,.2)'; for (let x = 0; x < w; x += s / 3) g.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += s) g.fillRect(0, y, w, 3); },
  carpet(g, w, h, s) { g.strokeStyle = 'rgba(120,30,40,.28)'; g.lineWidth = 3; for (let y = 0; y < h + s; y += s) for (let x = ((y / s) % 2) * s / 2; x < w + s; x += s) { g.beginPath(); g.arc(x, y, s * 0.42, 0, 7); g.stroke(); } },
  diamonds(g, w, h, s) { g.strokeStyle = 'rgba(240,194,42,.13)'; g.lineWidth = 2; g.beginPath(); for (let k = -h; k < w + h; k += s) { g.moveTo(k, 0); g.lineTo(k + h, h); g.moveTo(k, 0); g.lineTo(k - h, h); } g.stroke(); },
  road(g, w, h, s) { g.fillStyle = 'rgba(255,244,214,.6)'; for (let y = s * 2.5; y < h; y += s * 3) for (let x = 0; x < w; x += s) g.fillRect(x + s * 0.2, y - 2, s * 0.55, 4); for (let x = s * 3.5; x < w; x += s * 5) for (let y = 0; y < h; y += s) g.fillRect(x - 2, y + s * 0.2, 4, s * 0.55); },
  none() {},
};

// ---------------------------------------------------------------- the floor plan on the TV
// Painted once, then kept: it only changes when the map does or a shutter opens. CS is the size of a square, px how sharp.
const shots = new Map();
export function planPic(id, CS, px = 2) {
  const key = [id, OPS.mapId, Math.round(CS * 10), OPS.doorsOpen()].join(); let c = shots.get(key); if (c) return c;
  if (shots.size > 6) shots.clear();
  c = document.createElement('canvas'); const W = OPS.MW * CS, H = OPS.MH * CS, pl = place(id); c.width = Math.ceil(W * px); c.height = Math.ceil(H * px);
  const g = c.getContext('2d'); g.scale(px, px); g.fillStyle = pl.floor; g.fillRect(0, 0, W, H); g.save(); (FLOORS[pl.pat] || FLOORS.none)(g, W, H, CS); g.restore();
  const at = (x, y) => (x < 0 || y < 0 || x >= OPS.MW || y >= OPS.MH ? 1 : OPS.cell(x, y)), F = CS * 0.36;
  // shadows first, so no block's shadow lands on its neighbor
  g.fillStyle = 'rgba(20,8,30,.2)'; for (let y = 0; y < OPS.MH; y++) for (let x = 0; x < OPS.MW; x++) if (at(x, y) && !at(x, y + 1)) g.fillRect(x * CS + CS * 0.1, (y + 1) * CS, CS, F + CS * 0.16);
  for (let y = 0; y < OPS.MH; y++) for (let x = 0; x < OPS.MW; x++) {
    const raw = OPS.MAP[y].charCodeAt(x) - 48; if (!raw) continue; const X = x * CS, Y = y * CS;
    if (raw === 9 && OPS.doorsOpen()) { g.strokeStyle = 'rgba(42,22,12,.3)'; g.lineWidth = 2; g.setLineDash([5, 5]); g.strokeRect(X + 3, Y + 3, CS - 6, CS - 6); g.setLineDash([]); continue; }
    const [top, side, skin] = wallOf(id, raw);
    if (!at(x, y + 1)) { // the front of the block, hanging down over the floor in front of it
      g.fillStyle = side; g.fillRect(X, Y + CS, CS, F); for (const [u0, u1, v0, v1, col] of SKINS[skin] || []) { g.fillStyle = col; g.fillRect(X + u0 * CS, Y + CS + v0 * F, (u1 - u0) * CS, (v1 - v0) * F); }
    }
    g.fillStyle = top; g.fillRect(X, Y, CS + 0.5, CS + 0.5); g.save(); g.strokeStyle = INK; g.lineJoin = 'round'; if (TOPS[skin]) TOPS[skin](g, X, Y, CS, x * 3 + y * 5); g.restore();
  }
  // one ink line round each solid shape, not round every square of it
  g.strokeStyle = INK; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath();
  for (let y = 0; y < OPS.MH; y++) for (let x = 0; x < OPS.MW; x++) {
    const v = at(x, y); if (!v) continue; const X = x * CS, Y = y * CS;
    if (y > 0 && at(x, y - 1) !== v) { g.moveTo(X, Y); g.lineTo(X + CS, Y); }
    if (x > 0 && at(x - 1, y) !== v) { g.moveTo(X, Y); g.lineTo(X, Y + CS); }
    if (x < OPS.MW - 1 && !at(x + 1, y)) { g.moveTo(X + CS, Y); g.lineTo(X + CS, Y + CS); }
    if (y < OPS.MH - 1 && !at(x, y + 1)) { g.moveTo(X, Y + CS); g.lineTo(X + CS, Y + CS); g.moveTo(X, Y + CS + F); g.lineTo(X + CS, Y + CS + F); if (!at(x - 1, y) || at(x - 1, y + 1)) { g.moveTo(X, Y + CS); g.lineTo(X, Y + CS + F); } if (!at(x + 1, y) || at(x + 1, y + 1)) { g.moveTo(X + CS, Y + CS); g.lineTo(X + CS, Y + CS + F); } }
  }
  g.stroke(); shots.set(key, c); return c;
}

// ---------------------------------------------------------------- one column of a wall on the phone
// (x, w) the column, (y0, h) how tall the wall is there, r the ray that hit it.
export function wallColumn(g, id, r, x, w, y0, h) {
  const [a, b, skin] = wallOf(id, r.type), f = r.frac;
  if (f < 0.035 || f > 0.965) { g.fillStyle = INK; g.fillRect(x, y0, w, h); return; }
  g.fillStyle = r.side ? b : a; g.fillRect(x, y0, w, h);
  if (h < 14) return; // too far away to see what is on it
  const S = SKINS[skin]; if (S) for (let i = 0; i < S.length; i++) { const p = S[i]; if (f >= p[0] && f < p[1]) { g.fillStyle = p[4]; g.fillRect(x, y0 + p[2] * h, w, (p[3] - p[2]) * h); } }
}

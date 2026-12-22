// The people who work the casino floor. One pops up when a blob stops at their space.
// Names, jobs and lines are in content.js (CAST), and Slone can rename or rewrite any of them in slone.js (CAST_NAMES, CAST_LINES).
// Everybody here is drawn the same way as the blobs: ink outline, wobble, floating hands. (x, y) is the floor under them,
// s is about how tall the body is. o.talking moves the mouth. o.mood: '' | 'glad' | 'cross'.
import { ctx, t, INK, PAPER, wobPath, wobRect, fillStroke, hash, box, quiet } from './draw.js?v=12221622';

const lw = (s) => Math.max(2, s * 0.042);
const line = (pts, w, col = INK) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.lineCap = 'butt'; };
const shape = (pts, fill, w) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); fillStroke(fill, w); };
const oval = (x, y, rx, ry, fill, w, seed = 3) => { wobPath(x, y, rx, ry, seed, 0.05, 14); fillStroke(fill, w); };
const feet = (s, gap, col = '#2a160c') => { for (const d of [-1, 1]) oval(d * gap * s, -s * 0.03, s * 0.13, s * 0.065, col, lw(s) * 0.6, 60 + d); };
// A body in clothes: skin all over, cloth from cut down (0 is the middle of the body, 1 is the bottom).
function body(s, rx, ry, skin, cloth, cut, seed, fn) {
  const cy = -ry * s - s * 0.02;
  wobPath(0, cy, rx * s, ry * s, seed, 0.03, 22, fn); fillStroke(skin, lw(s));
  if (cloth) { ctx.save(); wobPath(0, cy, rx * s, ry * s, seed, 0.03, 22, fn); ctx.clip(); ctx.fillStyle = cloth; ctx.fillRect(-s, cy + cut * ry * s, s * 2, s * 2); line([[-s, cy + cut * ry * s], [s, cy + cut * ry * s]], lw(s) * 0.8); ctx.restore(); wobPath(0, cy, rx * s, ry * s, seed, 0.03, 22, fn); ctx.strokeStyle = INK; ctx.lineWidth = lw(s); ctx.stroke(); }
  return cy;
}
const blinkAt = (seed) => hash(seed, Math.floor(t * 1.2)) > 0.92 && (t * 1.2) % 1 < 0.15;
// One eye. lid: 0 open, 0.5 half shut (bored, snobby). look: where the pupil sits, -1 to 1.
function eye(x, y, r, s, { lid = 0, look = [0, 0], skin = '#fff', seed = 1, white = '#fff' } = {}) {
  if (blinkAt(seed)) { line([[x - r, y], [x + r, y]], lw(s) * 0.9); return; }
  oval(x, y, r, r, white, lw(s) * 0.8, seed + 9);
  oval(x + look[0] * r * 0.45, y + look[1] * r * 0.45, r * 0.4, r * 0.4, INK, 0, seed + 19);
  if (lid) { ctx.save(); wobPath(x, y, r, r, seed + 9, 0.05, 14); ctx.clip(); ctx.fillStyle = skin; ctx.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6 * lid); ctx.restore(); line([[x - r, y - r * 1.3 + r * 2.6 * lid], [x + r, y - r * 1.3 + r * 2.6 * lid]], lw(s) * 0.8); wobPath(x, y, r, r, seed + 9, 0.05, 14); ctx.strokeStyle = INK; ctx.lineWidth = lw(s) * 0.8; ctx.stroke(); }
}
function mouth(x, y, w, s, o, rest) {
  const open = o.talking ? 0.5 + 0.5 * Math.sin(t * 16) : 0;
  if (open > 0.2) { oval(x, y + w * 0.25, w * 0.5, w * (0.18 + 0.5 * open), '#4a1020', lw(s) * 0.8, 71); return; }
  ctx.strokeStyle = INK; ctx.lineWidth = lw(s) * 0.9; ctx.lineCap = 'round'; ctx.beginPath();
  const k = o.mood === 'glad' ? 0.55 : o.mood === 'cross' ? -0.5 : rest;
  ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + w * k * 2, x + w, y); ctx.stroke(); ctx.lineCap = 'butt';
}
const hand = (x, y, s, fill = PAPER, seed = 80) => oval(x, y, s * 0.105, s * 0.1, fill, lw(s), seed);

const DRAW = {
  // DOTTIE, the soup. Small, old, hairnet, half-moon glasses, a ladle the size of her arm.
  soup(s, o) {
    const skin = '#f2c9b0'; feet(s, 0.18);
    const cy = body(s, 0.44, 0.4, skin, '#fff4d6', 0.52, 31);
    wobRect(-s * 0.1, cy + s * 0.25, s * 0.2, s * 0.09, 33, 1); fillStroke('#e8a03a', lw(s) * 0.7); // apron pocket
    // gray hair under a net, and the bun
    ctx.save(); ctx.beginPath(); ctx.rect(-s, cy - s, s * 2, s * 0.83); ctx.clip(); oval(0, cy - s * 0.17, s * 0.42, s * 0.3, '#cfcbd6', lw(s), 34); ctx.save(); wobPath(0, cy - s * 0.17, s * 0.42, s * 0.3, 34, 0.05, 14); ctx.clip(); for (let i = -5; i < 6; i++) { line([[i * s * 0.11 - s * 0.2, cy - s * 0.6], [i * s * 0.11 + s * 0.2, cy]], 1.4, 'rgba(42,22,12,.45)'); line([[i * s * 0.11 + s * 0.2, cy - s * 0.6], [i * s * 0.11 - s * 0.2, cy]], 1.4, 'rgba(42,22,12,.45)'); } ctx.restore(); ctx.restore();
    line([[-s * 0.39, cy - s * 0.17], [s * 0.39, cy - s * 0.17]], lw(s));
    oval(0, cy - s * 0.52, s * 0.13, s * 0.11, '#cfcbd6', lw(s), 35);
    for (const d of [-1, 1]) { eye(d * s * 0.15, cy - s * 0.03, s * 0.075, s, { look: [0.3, 0.2], seed: 5 + d }); ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = lw(s) * 0.9; ctx.beginPath(); ctx.arc(d * s * 0.15, cy + s * 0.005, s * 0.11, 0, Math.PI); ctx.closePath(); ctx.stroke(); }
    for (const d of [-1, 1]) oval(d * s * 0.29, cy + s * 0.07, s * 0.05, s * 0.035, '#ee9a8a', 0, 7);
    mouth(0, cy + s * 0.145, s * 0.06, s, o, 0.4);
    const b = Math.sin(t * 2.6) * s * 0.025; hand(-s * 0.56, cy + s * 0.14 - b, s, skin, 81);
    ctx.save(); ctx.translate(s * 0.6, cy + s * 0.08 + b); ctx.rotate(0.22 + Math.sin(t * 2.6) * 0.05); line([[0, s * 0.1], [0, -s * 0.5]], lw(s) * 2.4); line([[0, s * 0.1], [0, -s * 0.5]], lw(s) * 1.1, '#c9c9d6'); ctx.beginPath(); ctx.arc(-s * 0.09, -s * 0.52, s * 0.14, 0, Math.PI); ctx.closePath(); fillStroke('#c9c9d6', lw(s)); ctx.beginPath(); ctx.ellipse(-s * 0.09, -s * 0.52, s * 0.13, s * 0.035, 0, 0, 7); fillStroke('#f0a02a', lw(s) * 0.6); ctx.restore();
    hand(s * 0.6, cy + s * 0.1 + b, s, skin, 82);
  },
  // GRUMBO, slot machines. Slone's: a snob. Nose in the air, monocle, a smoking jacket, one white glove that would rather not.
  slot(s, o) {
    const skin = '#b9a5d6'; feet(s, 0.17, '#1a1a22');
    const pear = (a) => 1 + Math.sin(a) * 0.17, cy = body(s, 0.42, 0.58, skin, '#7a1f3a', 0.3, 41, pear);
    // shirt, gold lapels, bow tie
    ctx.save(); wobPath(0, cy, s * 0.42, s * 0.58, 41, 0.03, 22, pear); ctx.clip(); shape([[-s * 0.13, cy + s * 0.17], [s * 0.13, cy + s * 0.17], [0, cy + s * 0.5]], PAPER, lw(s) * 0.7); for (const d of [-1, 1]) shape([[d * s * 0.13, cy + s * 0.15], [d * s * 0.27, cy + s * 0.2], [d * s * 0.02, cy + s * 0.56]], '#d9a92c', lw(s) * 0.7); ctx.restore();
    for (const d of [-1, 1]) shape([[0, cy + s * 0.2], [d * s * 0.13, cy + s * 0.13], [d * s * 0.13, cy + s * 0.27]], '#1a1a22', lw(s) * 0.6);
    // the head leans back, so everything on it sits high and to one side
    ctx.save(); ctx.translate(0, cy - s * 0.12); ctx.rotate(-0.16 + Math.sin(t * 1.3) * 0.015);
    // slicked hair with a parting, and one curl
    ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.27); ctx.quadraticCurveTo(-s * 0.22, -s * 0.6, s * 0.06, -s * 0.52); ctx.quadraticCurveTo(s * 0.32, -s * 0.5, s * 0.32, -s * 0.24); ctx.quadraticCurveTo(s * 0.1, -s * 0.42, -s * 0.02, -s * 0.4); ctx.quadraticCurveTo(-s * 0.18, -s * 0.38, -s * 0.3, -s * 0.27); ctx.closePath(); fillStroke('#3a2a4a', lw(s));
    ctx.strokeStyle = INK; ctx.lineWidth = lw(s); ctx.beginPath(); ctx.arc(s * 0.27, -s * 0.5, s * 0.06, 2.4, 7.4); ctx.stroke();
    eye(-s * 0.15, -s * 0.16, s * 0.08, s, { lid: 0.52, look: [-0.4, 0.5], skin, seed: 6 });
    eye(s * 0.13, -s * 0.15, s * 0.1, s, { lid: o.mood === 'glad' ? 0.3 : 0.45, look: [-0.4, 0.5], skin, seed: 8 });
    ctx.strokeStyle = '#d9a92c'; ctx.lineWidth = lw(s) * 1.5; ctx.beginPath(); ctx.arc(s * 0.13, -s * 0.15, s * 0.135, 0, 7); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = lw(s) * 0.5; ctx.beginPath(); ctx.arc(s * 0.13, -s * 0.15, s * 0.16, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#d9a92c'; ctx.lineWidth = lw(s) * 0.7; ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.06); ctx.quadraticCurveTo(s * 0.4, s * 0.14, s * 0.2, s * 0.32); ctx.stroke(); // its chain
    line([[-s * 0.26, -s * 0.27], [-s * 0.06, -s * 0.32]], lw(s) * 1.3); line([[s * 0.02, -s * 0.36], [s * 0.24, -s * 0.38]], lw(s) * 1.3); // brows, way up
    ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.14); ctx.quadraticCurveTo(-s * 0.1, -s * 0.07, -s * 0.2, -s * 0.055); ctx.quadraticCurveTo(-s * 0.21, s * 0.01, -s * 0.13, s * 0.02); ctx.quadraticCurveTo(-s * 0.03, s * 0.05, s * 0.03, -s * 0.01); ctx.closePath(); fillStroke('#cbb8e4', lw(s) * 0.8); // the nose
    ctx.strokeStyle = INK; ctx.lineWidth = lw(s) * 0.9; ctx.lineCap = 'round'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-s * 0.04, s * 0.06); ctx.quadraticCurveTo(-s * 0.04 + d * s * 0.1, s * 0.03, -s * 0.04 + d * s * 0.2, s * 0.09 - Math.abs(d) * s * 0.06); ctx.stroke(); } ctx.lineCap = 'butt'; // a mustache two hairs thick
    mouth(-s * 0.03, s * 0.12, s * 0.055, s, o, -0.35);
    ctx.restore();
    const b = Math.sin(t * 2) * s * 0.02; hand(-s * 0.54, cy + s * 0.32 + b, s, '#fff', 83);
    ctx.save(); ctx.translate(s * 0.58, cy + s * 0.02 - b); ctx.rotate(-0.35 + Math.sin(t * 2) * 0.12); hand(0, 0, s, '#fff', 84); for (const a of [-0.7, -0.25, 0.2]) { line([[0, -s * 0.05], [Math.sin(a) * s * 0.17, -s * 0.05 - Math.cos(a) * s * 0.13]], lw(s) * 2.6); line([[0, -s * 0.05], [Math.sin(a) * s * 0.17, -s * 0.05 - Math.cos(a) * s * 0.13]], lw(s) * 1.3, '#fff'); } ctx.restore();
  },
  // BEV, the wheel. A beehive, cat-eye glasses and gum. She has seen every kind of luck and is not impressed.
  wheel(s, o) {
    const skin = '#f0a868'; feet(s, 0.22, '#b8323a');
    const cy = body(s, 0.5, 0.43, skin, '#2f8f86', 0.3, 51);
    ctx.save(); wobPath(0, cy, s * 0.5, s * 0.43, 51, 0.03, 22); ctx.clip(); for (let i = -4; i < 5; i++) for (let j = 0; j < 3; j++) oval(i * s * 0.13 + (j % 2) * s * 0.065, cy + s * 0.2 + j * s * 0.1, s * 0.025, s * 0.025, '#fff4d6', 0, 3); ctx.restore();
    // the beehive: four rolls, each a bit smaller
    for (const [dy, r, w] of [[-0.36, 0.38, 0.17], [-0.56, 0.35, 0.16], [-0.74, 0.28, 0.14], [-0.9, 0.18, 0.12]]) oval(Math.sin(t * 2 + dy * 3) * s * 0.012 * -dy * 2, cy + dy * s, r * s, w * s, '#d9463b', lw(s), 52 + Math.round(dy * 10));
    line([[-s * 0.4, cy - s * 0.27], [s * 0.4, cy - s * 0.27]], lw(s) * 3.4); line([[-s * 0.4, cy - s * 0.27], [s * 0.4, cy - s * 0.27]], lw(s) * 2, '#ffe08a'); // headband
    for (const d of [-1, 1]) { eye(d * s * 0.17, cy - s * 0.06, s * 0.09, s, { lid: 0.42, look: [-0.5, 0.1], skin: '#7fd1c8', seed: 11 + d }); ctx.beginPath(); ctx.moveTo(d * s * 0.05, cy - s * 0.12); ctx.lineTo(d * s * 0.36, cy - s * 0.2); ctx.quadraticCurveTo(d * s * 0.33, cy + s * 0.07, d * s * 0.16, cy + s * 0.07); ctx.quadraticCurveTo(d * s * 0.04, cy + s * 0.05, d * s * 0.05, cy - s * 0.12); ctx.closePath(); ctx.strokeStyle = '#7a1f5a'; ctx.lineWidth = lw(s) * 1.4; ctx.stroke(); }
    line([[-s * 0.05, cy - s * 0.09], [s * 0.05, cy - s * 0.09]], lw(s) * 1.2, '#7a1f5a');
    // gum: a bubble that grows and pops while she is quiet
    mouth(s * 0.02, cy + s * 0.15, s * 0.06, s, o, -0.15);
    if (!o.talking) { const g = (t * 0.28) % 1; if (g < 0.8) oval(s * 0.04, cy + s * 0.16, s * 0.015 + g * s * 0.13, s * 0.015 + g * s * 0.13, '#ff9ad0', lw(s) * 0.7, 57); }
    const b = Math.sin(t * 2.2) * s * 0.03; for (const d of [-1, 1]) { const hx = d * s * 0.62, hy = cy + s * 0.1 + b * d; for (const a of [-0.5, 0, 0.5]) line([[hx, hy], [hx + Math.sin(a) * s * 0.2, hy - Math.cos(a) * s * 0.19]], lw(s) * 1.6, '#d9463b'); hand(hx, hy, s, skin, 85 + d); }
  },
  // PAT, Security. Nearly square. The cap was the biggest one they had.
  sec(s, o) {
    const skin = '#8fa3c9'; feet(s, 0.27, '#14141c');
    const sq = (a) => 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), 0.25) * 0.94, cy = body(s, 0.56, 0.5, skin, '#26365f', 0.16, 61, sq);
    shape([[0, cy + s * 0.09], [s * 0.05, cy + s * 0.18], [0, cy + s * 0.44], [-s * 0.05, cy + s * 0.18]], '#14141c', lw(s) * 0.5); // tie
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = s * (i % 2 ? 0.045 : 0.095); ctx.lineTo(s * 0.28 + Math.cos(a) * r, cy + s * 0.2 + Math.sin(a) * r); } ctx.closePath(); fillStroke('#f0c22a', lw(s) * 0.6); // badge
    // shades, one bar across
    wobRect(-s * 0.33, cy - s * 0.22, s * 0.66, s * 0.15, 63, 1.5); fillStroke('#14141c', lw(s)); line([[-s * 0.24, cy - s * 0.18], [-s * 0.14, cy - s * 0.11]], lw(s) * 0.9, 'rgba(255,255,255,.7)'); line([[s * 0.1, cy - s * 0.18], [s * 0.2, cy - s * 0.11]], lw(s) * 0.9, 'rgba(255,255,255,.7)');
    mouth(0, cy - s * 0.0, s * 0.08, s, o, -0.12);
    // a cap that does not fit
    ctx.save(); ctx.translate(s * 0.02, cy - s * 0.46); ctx.rotate(-0.05); shape([[-s * 0.17, 0], [-s * 0.26, -s * 0.15], [s * 0.26, -s * 0.15], [s * 0.17, 0]], '#26365f', lw(s)); wobRect(-s * 0.18, -s * 0.05, s * 0.36, s * 0.08, 64, 1); fillStroke('#14141c', lw(s) * 0.8); shape([[-s * 0.17, s * 0.02], [s * 0.17, s * 0.02], [s * 0.1, s * 0.08], [-s * 0.1, s * 0.08]], '#14141c', lw(s) * 0.6); oval(0, -s * 0.09, s * 0.04, s * 0.045, '#f0c22a', lw(s) * 0.5, 65); ctx.restore();
    const b = Math.sin(t * 1.8) * s * 0.02; hand(-s * 0.7, cy + s * 0.18 + b, s * 1.25, skin, 86); hand(s * 0.7, cy + s * 0.18 - b, s * 1.25, skin, 87);
  },
  // THE DIRECTOR. Beret, black turtleneck, a megaphone, and round glasses you cannot see through.
  dir(s, o) {
    const skin = '#e8d6c0'; feet(s, 0.13, '#14141c');
    const cy = body(s, 0.33, 0.6, skin, '#1f1c26', 0.12, 71);
    wobRect(-s * 0.24, cy + s * 0.03, s * 0.48, s * 0.12, 72, 1); fillStroke('#1f1c26', lw(s)); // the turtleneck
    for (const d of [-1, 1]) { oval(d * s * 0.13, cy - s * 0.22, s * 0.1, s * 0.1, '#14141c', lw(s), 73 + d); line([[d * s * 0.13 - s * 0.05, cy - s * 0.26], [d * s * 0.13 + s * 0.01, cy - s * 0.2]], lw(s) * 0.8, 'rgba(255,255,255,.75)'); }
    line([[-s * 0.03, cy - s * 0.23], [s * 0.03, cy - s * 0.23]], lw(s) * 1.2);
    shape([[-s * 0.03, cy + s * 0.0], [s * 0.03, cy + s * 0.0], [0, cy + s * 0.07]], '#5a4030', lw(s) * 0.5); mouth(0, cy - s * 0.05, s * 0.06, s, o, -0.2);
    ctx.save(); ctx.translate(-s * 0.03, cy - s * 0.5); ctx.rotate(-0.16); oval(-s * 0.05, 0, s * 0.33, s * 0.12, '#b8323a', lw(s), 75); line([[-s * 0.06, -s * 0.1], [-s * 0.04, -s * 0.2]], lw(s) * 1.4); ctx.restore();
    const b = Math.sin(t * 2.4) * s * 0.03, k = o.talking ? 1 : 0; hand(-s * 0.48, cy + s * 0.22 + b, s, skin, 88);
    ctx.save(); ctx.translate(s * 0.46, cy + s * (0.14 - k * 0.14)); ctx.rotate(-0.15 - k * 0.1); shape([[-s * 0.1, -s * 0.05], [s * 0.26, -s * 0.18], [s * 0.26, s * 0.18], [-s * 0.1, s * 0.05]], '#f0f0ea', lw(s)); shape([[s * 0.2, -s * 0.155], [s * 0.26, -s * 0.18], [s * 0.26, s * 0.18], [s * 0.2, s * 0.155]], '#b8323a', lw(s) * 0.7); hand(0, s * 0.07, s, skin, 89); ctx.restore();
  },
  // LEONARD, the Bank. A green visor and the face of someone who has to give the money back.
  bank(s, o) {
    const skin = '#b7cfae'; feet(s, 0.12, '#3a2a1e');
    const cy = body(s, 0.31, 0.56, skin, PAPER, 0.2, 91);
    ctx.save(); wobPath(0, cy, s * 0.31, s * 0.56, 91, 0.03, 22); ctx.clip(); for (const d of [-1, 1]) { ctx.fillStyle = '#5a6b3a'; ctx.fillRect(d > 0 ? s * 0.09 : -s * 0.4, cy + s * 0.11, s * 0.31, s); line([[d * s * 0.09, cy + s * 0.11], [d * s * 0.09, cy + s]], lw(s) * 0.7); } ctx.restore();
    shape([[0, cy + s * 0.13], [s * 0.035, cy + s * 0.2], [0, cy + s * 0.42], [-s * 0.035, cy + s * 0.2]], '#b8323a', lw(s) * 0.5);
    for (const d of [-1, 1]) { eye(d * s * 0.12, cy - s * 0.14, s * 0.08, s, { look: [0, 0.3], seed: 21 + d }); if (o.mood !== 'glad') line([[d * s * 0.05, cy - s * 0.31], [d * s * 0.2, cy - s * 0.24]], lw(s) * 1.1); }
    mouth(0, cy + s * 0.045, s * 0.06, s, o, -0.4);
    ctx.beginPath(); ctx.moveTo(-s * 0.31, cy - s * 0.3); ctx.quadraticCurveTo(0, cy - s * 0.42, s * 0.31, cy - s * 0.3); ctx.quadraticCurveTo(s * 0.36, cy - s * 0.2, s * 0.42, cy - s * 0.17); ctx.quadraticCurveTo(0, cy - s * 0.32, -s * 0.42, cy - s * 0.17); ctx.quadraticCurveTo(-s * 0.36, cy - s * 0.2, -s * 0.31, cy - s * 0.3); ctx.closePath(); fillStroke('#3f9a5a', lw(s)); // the visor
    for (const [dx, a] of [[-0.05, -0.3], [0.02, 0.05], [0.08, 0.35]]) line([[dx * s, cy - s * 0.54], [dx * s + Math.sin(a) * s * 0.1, cy - s * 0.66]], lw(s)); // three hairs
    const b = Math.sin(t * 3.2) * s * 0.02; hand(-s * 0.4, cy + s * 0.22 + b, s, skin, 92); hand(s * 0.4, cy + s * 0.22 - b, s, skin, 93);
  },
  // THE INTERN. Free items. Has not slept. Wears the lanyard at home.
  intern(s, o) {
    const skin = '#8fd3c4'; feet(s, 0.17, '#fff');
    const cy = body(s, 0.36, 0.42, skin, '#f0b429', 0.5, 101);
    line([[-s * 0.24, cy + s * 0.21], [0, cy + s * 0.3], [s * 0.24, cy + s * 0.21]], lw(s) * 1.1, '#d9463b'); wobRect(-s * 0.065, cy + s * 0.27, s * 0.13, s * 0.13, 102, 1); fillStroke('#fff', lw(s) * 0.7); oval(0, cy + s * 0.32, s * 0.028, s * 0.028, skin, lw(s) * 0.4, 5);
    ctx.beginPath(); ctx.moveTo(-s * 0.33, cy - s * 0.2); for (let i = 0; i <= 7; i++) ctx.lineTo(-s * 0.33 + i * s * 0.094, cy - s * (i % 2 ? 0.36 : 0.52) - Math.sin(i * 2.1) * s * 0.04); ctx.lineTo(s * 0.33, cy - s * 0.2); ctx.quadraticCurveTo(0, cy - s * 0.32, -s * 0.33, cy - s * 0.2); ctx.closePath(); fillStroke('#7a4a2a', lw(s));
    for (const d of [-1, 1]) { eye(d * s * 0.14, cy - s * 0.05, s * 0.1, s, { look: [Math.sin(t * 9) * 0.12, 0.1], seed: 31 + d }); ctx.strokeStyle = '#4a7a78'; ctx.lineWidth = lw(s); ctx.beginPath(); ctx.arc(d * s * 0.14, cy - s * 0.01, s * 0.12, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); }
    mouth(0, cy + s * 0.13, s * 0.06, s, o, 0.4);
    const b = Math.abs(Math.sin(t * 5)) * s * 0.02; wobRect(-s * 0.72, cy + s * 0.06 - b, s * 0.36, s * 0.28, 103, 1.5); fillStroke('#c9955a', lw(s)); line([[-s * 0.72, cy + s * 0.14 - b], [-s * 0.36, cy + s * 0.14 - b]], lw(s) * 0.7); hand(-s * 0.38, cy + s * 0.28 - b, s, skin, 104);
    ctx.save(); ctx.translate(s * 0.5, cy + s * 0.1 + b); shape([[-s * 0.08, -s * 0.12], [s * 0.08, -s * 0.12], [s * 0.06, s * 0.1], [-s * 0.06, s * 0.1]], '#fff', lw(s) * 0.8); wobRect(-s * 0.075, -s * 0.05, s * 0.15, s * 0.08, 105, 0.5); fillStroke('#8e5a34', lw(s) * 0.5); hand(-s * 0.05, s * 0.05, s * 0.8, skin, 106); ctx.restore();
  },
  // GUNNAR, the cannon. One eyebrow left. Cannot hear you.
  cannon(s, o) {
    const skin = '#d98a5a'; feet(s, 0.22, '#14141c');
    const cy = body(s, 0.47, 0.44, skin, '#4a5a3a', 0.28, 111);
    for (const [dx, dy, r] of [[-0.3, 0.02, 0.08], [0.33, -0.12, 0.06], [0.2, 0.32, 0.07], [-0.14, 0.3, 0.05]]) { ctx.globalAlpha *= 0.4; oval(dx * s, cy + dy * s, r * s, r * s * 0.7, '#14141c', 0, 7 + Math.round(dx * 9)); ctx.globalAlpha /= 0.4; } // soot
    for (const d of [-1, 1]) eye(d * s * 0.16, cy - s * 0.06, s * 0.105, s, { look: [d * 0.35, -0.1], seed: 41 + d });
    line([[s * 0.05, cy - s * 0.22], [s * 0.28, cy - s * 0.25]], lw(s) * 2.2); // the other one burned off
    mouth(0, cy + s * 0.12, s * 0.11, s, o, 0.5); if (!o.talking) { wobRect(-s * 0.03, cy + s * 0.15, s * 0.06, s * 0.05, 113, 0.5); fillStroke('#fff', lw(s) * 0.5); }
    // a helmet with goggles pushed up, and a wisp of smoke
    ctx.beginPath(); ctx.moveTo(-s * 0.43, cy - s * 0.22); ctx.quadraticCurveTo(-s * 0.4, cy - s * 0.66, 0, cy - s * 0.66); ctx.quadraticCurveTo(s * 0.4, cy - s * 0.66, s * 0.43, cy - s * 0.22); ctx.quadraticCurveTo(0, cy - s * 0.38, -s * 0.43, cy - s * 0.22); ctx.closePath(); fillStroke('#8a8f9a', lw(s));
    for (const d of [-1, 1]) oval(d * s * 0.12, cy - s * 0.44, s * 0.11, s * 0.09, '#9ad0ff', lw(s), 114 + d);
    for (let i = 0; i < 3; i++) { const k = (t * 0.35 + i / 3) % 1; ctx.globalAlpha *= (1 - k) * 0.6; oval(s * 0.18 + Math.sin(k * 7) * s * 0.05, cy - s * 0.68 - k * s * 0.4, s * (0.04 + k * 0.07), s * (0.04 + k * 0.06), '#cfcbd6', 0, 5 + i); ctx.globalAlpha /= (1 - k) * 0.6 || 1; }
    const b = Math.sin(t * 6) * s * 0.02; hand(-s * 0.6, cy + s * 0.12 + b, s, skin, 115); ctx.save(); ctx.translate(s * 0.6, cy + s * 0.08 - b); line([[0, s * 0.05], [s * 0.05, -s * 0.24]], lw(s) * 1.6, '#c9955a'); oval(s * 0.055, -s * 0.28, s * 0.05, s * 0.07 + Math.abs(Math.sin(t * 13)) * s * 0.03, '#ffb03a', lw(s) * 0.6, 116); hand(0, s * 0.03, s, skin, 117); ctx.restore();
  },
};
export const isStaff = (who) => !!DRAW[who];
// How tall each one is above the floor, as a share of s (hats and hair included).
export const CAST_TALL = { soup: 1.1, slot: 1.32, wheel: 1.45, sec: 1.12, dir: 1.38, bank: 1.3, intern: 1, cannon: 1.18 };
// How far up the middle of each body is, so a counter always leaves the face showing.
export const CAST_MID = { soup: 0.42, slot: 0.6, wheel: 0.45, sec: 0.52, dir: 0.62, bank: 0.58, intern: 0.44, cannon: 0.46 };
export function drawStaff(who, x, y, s, o = {}) {
  if (!DRAW[who]) return;
  const h = (CAST_TALL[who] || 1.2) * s; box('gfx', x - s * 0.62, y - h, x + s * 0.62, y, who);
  quiet(() => {
    ctx.save(); ctx.translate(x, y);
    if (!o.noShadow) { ctx.fillStyle = 'rgba(20,8,30,.3)'; ctx.beginPath(); ctx.ellipse(0, 2, s * 0.46, s * 0.08, 0, 0, 7); ctx.fill(); }
    const breathe = 1 + Math.sin(t * 2.4 + who.length) * 0.012; ctx.scale((o.flip ? -1 : 1) / breathe, breathe);
    DRAW[who](s, o); ctx.restore();
  });
}

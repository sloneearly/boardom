// MAKEUP DEPARTMENT: a face and its loose parts, drawn the same on the TV and on the phones.
// A part is [x, y, s]: x and y from -1 to 1 across the head, s its size (1 = normal). null = still in the tray.
const INK = '#2a160c';
export const FACES = {
  hosto: { name: 'HOSTO', color: '#f3cfa2', parts: ['eye', 'eye', 'mouth', 'hat'], hat: 'top', mouth: 'tash' },
  blob: { name: 'A BLOB', color: '#4a8fd1', parts: ['eye', 'eye', 'mouth', 'hat', 'brow'], hat: 'cap', mouth: 'grin' },
  zim: { name: 'ZIMBLORT', color: '#7ac74f', parts: ['eye', 'eye', 'eye', 'mouth', 'hat', 'bow'], hat: 'dish', mouth: 'fang' },
};
// where each part sits on a face nobody has messed with
export const HOME = { eye: [[-0.3, -0.12], [0.3, -0.12], [0, -0.46]], mouth: [[0, 0.38]], hat: [[0, -0.92]], brow: [[0, -0.44]], bow: [[0, 0.95]] };
export function homeOf(parts) { const seen = {}; return parts.map((k) => { const i = seen[k] || 0; seen[k] = i + 1; const h = HOME[k][Math.min(i, HOME[k].length - 1)]; return [h[0], h[1], 1]; }); }
const fs = (g, c, lw = 4) => { g.fillStyle = c; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); };
export function faceBase(g, cx, cy, S, face) {
  const r = S * 0.36;
  g.save(); g.translate(cx, cy);
  g.beginPath(); g.ellipse(0, r * 0.08, r * 0.98, r * 1.06, 0, 0, 7); fs(g, face.color, Math.max(3, S * 0.022));
  g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(-r * 0.4, -r * 0.5, r * 0.26, r * 0.14, -0.6, 0, 7); g.fill();
  g.restore();
}
export function facePart(g, kind, px, py, u, face, sel) { // u = how many pixels one unit of size is
  g.save(); g.translate(px, py); g.lineCap = 'round';
  const lw = Math.max(2.5, u * 0.07);
  if (sel) { g.beginPath(); g.arc(0, 0, u * 0.62, 0, 7); g.strokeStyle = 'rgba(255,224,138,.9)'; g.lineWidth = 3; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]); }
  if (kind === 'eye') { g.beginPath(); g.arc(0, 0, u * 0.3, 0, 7); fs(g, '#fffaf0', lw); g.beginPath(); g.arc(u * 0.05, u * 0.03, u * 0.13, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(u * 0.0, -u * 0.04, u * 0.05, 0, 7); g.fillStyle = '#fff'; g.fill(); }
  else if (kind === 'brow') { g.beginPath(); g.moveTo(-u * 0.6, u * 0.06); g.quadraticCurveTo(0, -u * 0.22, u * 0.6, u * 0.06); g.lineWidth = u * 0.16; g.strokeStyle = INK; g.stroke(); }
  else if (kind === 'bow') { for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(sx * u * 0.5, -u * 0.26); g.lineTo(sx * u * 0.5, u * 0.26); g.closePath(); fs(g, '#d9463b', lw); } g.beginPath(); g.arc(0, 0, u * 0.12, 0, 7); fs(g, '#a82a22', lw); }
  else if (kind === 'mouth') {
    if (face.mouth === 'tash') { for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(0, -u * 0.12); g.quadraticCurveTo(sx * u * 0.34, -u * 0.3, sx * u * 0.62, -u * 0.02); g.quadraticCurveTo(sx * u * 0.3, u * 0.1, 0, 0); g.closePath(); fs(g, '#3a2418', lw * 0.8); } g.beginPath(); g.arc(0, u * 0.12, u * 0.22, 0.15, Math.PI - 0.15); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
    else { g.beginPath(); g.moveTo(-u * 0.44, -u * 0.08); g.quadraticCurveTo(0, u * 0.5, u * 0.44, -u * 0.08); g.closePath(); fs(g, '#7a1f2a', lw); g.fillStyle = '#fffaf0'; if (face.mouth === 'fang') { for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * u * 0.26, -u * 0.04); g.lineTo(sx * u * 0.18, u * 0.16); g.lineTo(sx * u * 0.1, 0); g.closePath(); g.fill(); g.lineWidth = 2; g.stroke(); } } else { g.fillRect(-u * 0.2, -u * 0.04, u * 0.4, u * 0.1); } }
  } else if (kind === 'hat') {
    if (face.hat === 'top') { g.beginPath(); g.rect(-u * 0.36, -u * 0.62, u * 0.72, u * 0.7); fs(g, '#2a2233', lw); g.fillStyle = '#d9463b'; g.fillRect(-u * 0.36, -u * 0.08, u * 0.72, u * 0.13); g.beginPath(); g.rect(-u * 0.62, u * 0.06, u * 1.24, u * 0.14); fs(g, '#2a2233', lw); }
    else if (face.hat === 'cap') { g.beginPath(); g.arc(0, u * 0.14, u * 0.5, Math.PI, 0); g.closePath(); fs(g, '#e8553a', lw); g.beginPath(); g.rect(0, u * 0.06, u * 0.78, u * 0.12); fs(g, '#b83a26', lw); g.beginPath(); g.arc(0, -u * 0.36, u * 0.08, 0, 7); fs(g, '#fffaf0', lw * 0.7); }
    else { g.beginPath(); g.moveTo(0, u * 0.2); g.lineTo(0, -u * 0.3); g.lineWidth = lw * 1.6; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(0, -u * 0.3, u * 0.34, Math.PI * 0.1, Math.PI * 0.9); g.closePath(); fs(g, '#c9c9d6', lw); g.beginPath(); g.arc(0, -u * 0.42, u * 0.1, 0, 7); fs(g, '#ff5a3a', lw * 0.7); }
  }
  g.restore();
}
// a whole face: base, then every placed part. S = the side of the square it fits in
export function drawFace(g, cx, cy, S, face, parts, sel = -1) {
  faceBase(g, cx, cy, S, face); const r = S * 0.36, u = S * 0.3;
  face.parts.forEach((k, i) => { const p = parts && parts[i]; if (p) facePart(g, k, cx + p[0] * r, cy + p[1] * r, u * p[2], face, i === sel); });
}
// how close an attempt is to the photo, 0 to 1. Same kind of part may be swapped (the two eyes)
export function matchFace(face, want, got) {
  const kinds = [...new Set(face.parts)]; let sum = 0;
  for (const k of kinds) {
    const idx = face.parts.map((q, i) => (q === k ? i : -1)).filter((i) => i >= 0), left = idx.slice();
    for (const i of idx) { let best = -1, bs = 0; for (const j of left) { const a = want[i], b = got && got[j]; if (!b) continue; const e = Math.hypot(a[0] - b[0], a[1] - b[1]), ps = Math.max(0, 1 - e / 0.55), sc = ps > 0 ? ps * 0.75 + Math.max(0, 1 - Math.abs(a[2] - b[2]) / 0.7) * 0.25 : 0; if (sc >= bs) { bs = sc; best = j; } } if (best >= 0) left.splice(left.indexOf(best), 1); sum += bs; }
  }
  return sum / face.parts.length;
}

// CATERING CHAOS: the four foods, drawn the same on the TV and on the phones. chopped = cut up, on a plate.
export const FOOD = ['BUN', 'TOMATO', 'CHEESE', 'FISH'];
export const FOOD_COL = ['#d9a860', '#e8553a', '#f0c22a', '#3fb0a8'];
const INK = '#2a160c';
export function foodIcon(g, k, x, y, s, chopped) {
  g.save(); g.translate(x, y); g.scale(s / 40, s / 40); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = INK;
  const fs = (c) => { g.fillStyle = c; g.fill(); g.stroke(); };
  if (chopped) { g.beginPath(); g.ellipse(0, 6, 19, 9, 0, 0, 7); fs('#fffaf0'); for (const [dx, dy] of [[-8, 0], [0, -4], [8, 1], [-2, 5]]) { g.beginPath(); g.rect(dx - 5, dy - 4, 10, 8); fs(FOOD_COL[k]); } }
  else if (k === 0) { g.beginPath(); g.arc(0, 2, 15, Math.PI, 0); g.closePath(); fs('#d9a860'); g.beginPath(); g.rect(-15, 3, 30, 8); fs('#c08a4a'); }
  else if (k === 1) { g.beginPath(); g.arc(0, 2, 14, 0, 7); fs('#e8553a'); g.beginPath(); g.moveTo(-5, -11); g.lineTo(0, -16); g.lineTo(5, -11); fs('#5bb04a'); }
  else if (k === 2) { g.beginPath(); g.moveTo(-16, 10); g.lineTo(16, 10); g.lineTo(16, -4); g.lineTo(-16, -12); g.closePath(); fs('#f0c22a'); g.fillStyle = '#c99a1a'; for (const [dx, dy] of [[-6, 2], [6, 4], [8, -2]]) { g.beginPath(); g.arc(dx, dy, 3, 0, 7); g.fill(); } }
  else { g.beginPath(); g.ellipse(-2, 0, 14, 8, 0, 0, 7); fs('#3fb0a8'); g.beginPath(); g.moveTo(11, 0); g.lineTo(19, -8); g.lineTo(19, 8); g.closePath(); fs('#3fb0a8'); g.beginPath(); g.arc(-8, -2, 2, 0, 7); fs(INK); }
  g.restore();
}

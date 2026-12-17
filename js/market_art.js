// BLACK MARKET: the goods, drawn the same on the TV and on the phones. goodIcon(g, kind, x, y, s) draws one, centred, s wide.
// Kinds 0 to 7 are goods. 'Z' is the Zimblort card, 'T' is the Tax Ghost card.
export const GOODS = ['SOUP', 'HATS', 'TAPES', 'KEYS', 'DICE', 'FISH', 'BULBS', 'BOOTS'];
export const GOOD_COL = ['#e8553a', '#3b2a5a', '#4a8fd1', '#f0c22a', '#fffaf0', '#3fb0a8', '#ffe08a', '#8a5a3a'];
const INK = '#2a160c';
export function goodIcon(g, kind, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s / 40, s / 40); g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = INK;
  const fs = (c) => { g.fillStyle = c; g.fill(); g.stroke(); };
  if (kind === 0) { g.beginPath(); g.rect(-11, -14, 22, 28); fs('#e8553a'); g.beginPath(); g.rect(-11, -5, 22, 10); fs('#fffaf0'); g.beginPath(); g.ellipse(0, -14, 11, 4, 0, 0, 7); fs('#c9c9d6'); }
  else if (kind === 1) { g.beginPath(); g.rect(-9, -15, 18, 20); fs('#3b2a5a'); g.beginPath(); g.rect(-16, 4, 32, 6); fs('#3b2a5a'); g.beginPath(); g.rect(-9, -2, 18, 4); fs('#d9463b'); }
  else if (kind === 2) { g.beginPath(); g.rect(-16, -11, 32, 22); fs('#4a8fd1'); g.beginPath(); g.rect(-11, -6, 22, 9); fs('#fffaf0'); for (const dx of [-5, 5]) { g.beginPath(); g.arc(dx, -1.5, 2.5, 0, 7); fs(INK); } }
  else if (kind === 3) { g.beginPath(); g.arc(-8, -6, 8, 0, 7); fs('#f0c22a'); g.beginPath(); g.arc(-8, -6, 3, 0, 7); fs('#fffaf0'); g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.moveTo(-2, 0); g.lineTo(14, 14); g.moveTo(8, 8); g.lineTo(13, 3); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#f0c22a'; g.stroke(); }
  else if (kind === 4) { g.beginPath(); g.rect(-13, -13, 26, 26); fs('#fffaf0'); g.fillStyle = INK; for (const [dx, dy] of [[-6, -6], [6, 6], [0, 0], [-6, 6], [6, -6]]) { g.beginPath(); g.arc(dx, dy, 2.6, 0, 7); g.fill(); } }
  else if (kind === 5) { g.beginPath(); g.ellipse(-2, 0, 13, 8, 0, 0, 7); fs('#3fb0a8'); g.beginPath(); g.moveTo(10, 0); g.lineTo(18, -8); g.lineTo(18, 8); g.closePath(); fs('#3fb0a8'); g.beginPath(); g.arc(-8, -2, 2, 0, 7); fs(INK); }
  else if (kind === 6) { g.beginPath(); g.arc(0, -4, 12, 0, 7); fs('#ffe08a'); g.beginPath(); g.rect(-6, 7, 12, 8); fs('#8a8aa0'); }
  else if (kind === 7) { g.beginPath(); g.moveTo(-8, -15); g.lineTo(4, -15); g.lineTo(4, 3); g.lineTo(15, 7); g.lineTo(15, 14); g.lineTo(-8, 14); g.closePath(); fs('#8a5a3a'); g.beginPath(); g.rect(-8, 11, 23, 4); fs(INK); }
  else if (kind === 'Z') { g.beginPath(); g.ellipse(0, 0, 13, 15, 0, 0, 7); fs('#7dff8a'); g.beginPath(); g.ellipse(0, -3, 7, 6, 0, 0, 7); fs('#fffaf0'); g.beginPath(); g.arc(0, -3, 3, 0, 7); fs(INK); g.beginPath(); g.moveTo(-6, 8); g.lineTo(-2, 5); g.lineTo(2, 8); g.lineTo(6, 5); g.stroke(); g.beginPath(); g.moveTo(-5, -14); g.lineTo(-9, -20); g.moveTo(5, -14); g.lineTo(9, -20); g.stroke(); }
  else if (kind === 'T') { g.beginPath(); g.moveTo(-12, 15); g.lineTo(-12, -4); g.quadraticCurveTo(-12, -16, 0, -16); g.quadraticCurveTo(12, -16, 12, -4); g.lineTo(12, 15); g.lineTo(6, 10); g.lineTo(0, 15); g.lineTo(-6, 10); g.closePath(); fs('#fffaf0'); for (const dx of [-5, 5]) { g.beginPath(); g.ellipse(dx, -4, 2.5, 4, 0, 0, 7); fs(INK); } }
  g.restore();
}
export const kindName = (k) => (k === 'Z' ? 'ZIMBLORT' : k === 'T' ? 'TAX GHOST' : GOODS[k]);

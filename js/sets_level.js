// SET BUILDERS: the obstacle course, shared by the TV (rules, drawing) and the phones (the map you build on).
// Everything is in the TV's stage numbers. A platform is [left, top, right]. Nothing here touches the page.
export const LEVEL = { PLATS: [[40, 540, 300], [380, 540, 620], [700, 540, 910], [190, 440, 320], [420, 420, 570], [640, 440, 760]], START: 70, FINISH: 872, FLOOR: 540, DEEP: 640, X0: 40, X1: 910, Y0: 300 };
// what you can build: [name, colour, what it does]
export const TRAPS = [['FAN', '#4a8fd1', 'blows runners back'], ['SPRING', '#5bb04a', 'throws them in the air'], ['FAKE FLOOR', '#c98a4a', 'drops out from under them'], ['CANNON', '#d9463b', 'fires along the floor']];
// the top of the platform under a point, or null: traps sit on platforms
export const surfaceAt = (x, y) => { let best = null; for (const p of LEVEL.PLATS) if (x >= p[0] + 14 && x <= p[2] - 14 && p[1] >= y - 60 && (!best || Math.abs(p[1] - y) < Math.abs(best[1] - y))) best = p; return best; };
// one trap, drawn at its spot. t in seconds, for whatever moves. g is a 2D context, s the scale
export function drawTrap(g, kind, x, y, s, t, state) {
  const INK = '#2a160c'; g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = INK;
  if (kind === 0) { g.fillStyle = '#6a7480'; g.fillRect(-6, -38, 12, 38); g.strokeRect(-6, -38, 12, 38); g.beginPath(); g.arc(0, -50, 22, 0, 7); g.fillStyle = '#c2ccd4'; g.fill(); g.stroke(); g.save(); g.translate(0, -50); g.rotate(t * 18); g.fillStyle = '#4a8fd1'; for (let i = 0; i < 3; i++) { g.rotate(2.094); g.beginPath(); g.ellipse(10, 0, 11, 5, 0, 0, 7); g.fill(); g.stroke(); } g.restore(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const k = (t * 1.6 + i / 3) % 1; g.beginPath(); g.moveTo(-26 - k * 90, -66 + i * 16); g.lineTo(-50 - k * 90, -66 + i * 16); g.stroke(); } }
  else if (kind === 1) { const up = state ? 14 : 0; g.fillStyle = '#3a3050'; g.fillRect(-22, -6, 44, 6); g.strokeRect(-22, -6, 44, 6); g.strokeStyle = '#c9c9d6'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(i % 2 ? 12 : -12, -6 - i * (3 + up / 6)); g.stroke(); g.strokeStyle = INK; g.fillStyle = '#5bb04a'; g.fillRect(-22, -30 - up, 44, 8); g.strokeRect(-22, -30 - up, 44, 8); }
  else if (kind === 2) { if (state) { g.setLineDash([6, 6]); g.strokeStyle = 'rgba(42,22,12,.5)'; g.strokeRect(-30, 0, 60, 14); g.setLineDash([]); } else { g.fillStyle = '#c98a4a'; g.fillRect(-30, 0, 60, 14); g.strokeRect(-30, 0, 60, 14); g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-4, 8); g.lineTo(-12, 14); g.moveTo(12, 0); g.lineTo(8, 14); g.stroke(); } }
  else { g.fillStyle = '#8a5a3a'; g.beginPath(); g.arc(8, -12, 12, 0, 7); g.fill(); g.stroke(); g.save(); g.translate(0, -22); g.rotate(-0.12); g.fillStyle = '#3a3050'; g.fillRect(-34, -11, 44, 22); g.strokeRect(-34, -11, 44, 22); g.fillStyle = '#d9463b'; g.fillRect(-40, -13, 8, 26); g.strokeRect(-40, -13, 8, 26); g.restore(); if (state) { g.fillStyle = 'rgba(255,220,140,.9)'; g.beginPath(); g.arc(-48, -24, 12, 0, 7); g.fill(); } }
  g.restore();
}

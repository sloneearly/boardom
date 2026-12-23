// What the pad games of the production batches share: the floor they play on, a pad for every phone, and the
// handful of sums every one of them does (run, slide, bump apart). The TV runs these games. Rules only: no drawing.
import { tick, setView, onInput, SPEED } from './game.js?v=12221854';
import { clamp, wires } from './kit.js?v=12221854';
export const AR = { X0: 40, Y0: 160, W: 870, H: 420, X1: 910, Y1: 580, CX: 475, CY: 370 };
// Every phone becomes a pad with these buttons. Returns the live inputs (see wires in kit.js).
export function padsFor(ps, o, title, btns, more = {}) {
  const I = wires(ps, onInput, o), view = (p, extra) => setView(p, { screen: 'pad', title, btns, ready: !!o.lobby, lobbyMs: o.lobby ? (o.dur || 0) * SPEED : 0, ...more, ...(extra || {}) });
  ps.forEach((p) => view(p)); I.$view = view; return I;
}
// push: speed up along the stick, slow down by drag, move, and face where the stick points
export function push(s, ix, iy, acc, drag, dt) {
  s.vx += ix * acc * dt; s.vy += iy * acc * dt; const f = Math.exp(-drag * dt); s.vx *= f; s.vy *= f; s.x += s.vx * dt; s.y += s.vy * dt;
  const l = Math.hypot(ix, iy); if (l > 0.2) { s.fx = ix / l; s.fy = iy / l; }
}
export const keepIn = (s, r, x0 = AR.X0, y0 = AR.Y0, x1 = AR.X1, y1 = AR.Y1) => { if (s.x < x0 + r) { s.x = x0 + r; s.vx = Math.abs(s.vx) * 0.3; } if (s.x > x1 - r) { s.x = x1 - r; s.vx = -Math.abs(s.vx) * 0.3; } if (s.y < y0 + r) { s.y = y0 + r; s.vy = Math.abs(s.vy) * 0.3; } if (s.y > y1 - r) { s.y = y1 - r; s.vy = -Math.abs(s.vy) * 0.3; } };
// two round things that overlap are pushed apart. Returns the direction from a to b, or null
export const apart = (a, b, R) => { const dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy); if (dd >= R * 2 || dd < 0.01) return null; const nx = dx / dd, ny = dy / dd, k = (R * 2 - dd) / 2; a.x -= nx * k; a.y -= ny * k; b.x += nx * k; b.y += ny * k; return [nx, ny]; };
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const toward = (s, x, y) => { const dx = x - s.x, dy = y - s.y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l, l]; };
// Runs step(dt) in slices of a fiftieth of a second for up to ms. step may return true to stop. In the warm-up it stops when everyone is ready.
export const play = (o, ms, step, after) => tick(o.lobby ? (o.dur || 40000) : ms, (dt, el) => { let stop = false; for (let left = dt; left > 1e-6; left -= 0.02) if (step(Math.min(0.02, left), el) === true) stop = true; if (after) after(el); return o.lobby ? o.done() : stop; }, 16);
export const jitter = (ai, dt, every = 0.4, amt = 0.6) => { ai.t -= dt; if (ai.t <= 0) { ai.t = every * (0.6 + Math.random() * 0.8); ai.jx = (Math.random() - 0.5) * amt; ai.jy = (Math.random() - 0.5) * amt; } };
export { clamp };

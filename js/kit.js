// Small things the newer minigames share. Nothing here touches the page, so the TV and the phones can both load it.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const wrapPi = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.58;
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
// What happened, for the drawing code (show.js, events): emit('hit', { x, y }). The TV plays each one once.
export const emitter = (d) => { d.ev = []; let n = 0; return (k, o) => { d.ev.push({ n: n++, k, ...(o || {}) }); if (d.ev.length > 40) d.ev.shift(); }; };
// The live buttons of a phone running one of the newer screens. Phones send { type: 'g', ... }.
//   x, y   the stick          b   which buttons are held (bit 0, 1, 2, 3)          n   how many presses so far, k the last button pressed
// hit(p) gives the button of a press nobody has used yet (0 to 3), or -1. A press is never lost between two messages.
export function wires(ps, onInput, o, more) {
  const I = {};
  for (const p of ps) I[p.id] = { x: 0, y: 0, b: 0, n: 0, used: 0, q: [], extra: null };
  onInput((p, m) => {
    const s = I[p.id]; if (!s || m.type !== 'g') return;
    if (m.rdy && o && o.ready) o.ready(p);
    if (m.x != null) { const x = Number(m.x) || 0, y = Number(m.y) || 0, l = Math.hypot(x, y); s.x = l > 1 ? x / l : x; s.y = l > 1 ? y / l : y; }
    if (m.b != null) s.b = m.b | 0;
    if (m.n > s.n) { for (const k of (Array.isArray(m.q) ? m.q : [m.k]).slice(-(m.n - s.n))) s.q.push(k | 0); s.n = m.n; if (s.q.length > 6) s.q.splice(0, s.q.length - 6); }
    if (more) more(p, m, s);
  });
  I.$hit = (p) => { const s = I[p.id]; return s && s.q.length ? s.q.shift() : -1; };
  I.$clear = (p) => { const s = I[p.id]; if (s) s.q.length = 0; };
  return I;
}

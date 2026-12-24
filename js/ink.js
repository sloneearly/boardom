// Fast outlines for TV boxes. Their graphics chips need about half a millisecond for every ctx.stroke(), and draw plain
// rectangles almost for free. So a solid outline made of straight or gently curved lines is drawn as a chain of thin
// rectangles. Anything this cannot do exactly (dashes, glows, gradients, thick round ends, big arcs) still goes to stroke().
// It works on one canvas context, by standing in front of its path calls. tv_opening.js turns it on with the plain look.
// Measured on a Google TV Streamer: 180 wobbly shapes a frame, 7.9 fps with stroke(), 12.7 this way.
const FAST = { on: false }, TAU = Math.PI * 2, MOST = 1200;
// The path so far: x holds its points, s holds [first point, closed] for each separate line. ok: we can draw it.
// turns counts changes of the canvas transform; at is that count when the path began; m the transform the path was made under.
export function fastInk(g, on) {
  FAST.on = on; if (!on || g.fastInk || window.__fast) return; // __fast: an app around the page already does this
  g.fastInk = true;
  const P = Object.getPrototypeOf(g), o = { x: [], s: [], ok: false, turns: 0, at: 0, m: null, dash: false };
  const native = (k) => P[k].bind(g);
  const beginPath = native('beginPath'), moveTo = native('moveTo'), lineTo = native('lineTo'), closePath = native('closePath'), quad = native('quadraticCurveTo'), ellipse = native('ellipse'), arc = native('arc'), setTransform = native('setTransform'), setLineDash = native('setLineDash');
  const shut = () => o.s.length > 0 && o.s[o.s.length - 1] === 1;
  g.beginPath = () => { o.x.length = 0; o.s.length = 0; o.ok = FAST.on; o.at = o.turns; o.m = null; beginPath(); };
  g.moveTo = (x, y) => { if (o.turns !== o.at) o.ok = false; if (o.ok) { o.s.push(o.x.length, 0); o.x.push(x, y); } moveTo(x, y); };
  g.lineTo = (x, y) => { if (o.turns !== o.at || shut()) o.ok = false; if (o.ok) { if (!o.s.length) o.s.push(0, 0); o.x.push(x, y); } lineTo(x, y); };
  g.closePath = () => { if (o.s.length) o.s[o.s.length - 1] = 1; closePath(); };
  g.quadraticCurveTo = (a, b, x, y) => {
    const n = o.x.length; if (o.turns !== o.at || !n || shut()) o.ok = false;
    if (o.ok) { const p = o.x[n - 2], q = o.x[n - 1], c = Math.min(10, Math.max(3, Math.ceil(1.6 * Math.sqrt(Math.abs(p - 2 * a + x) + Math.abs(q - 2 * b + y))))); for (let i = 1; i <= c; i++) { const u = i / c, v = 1 - u; o.x.push(v * v * p + 2 * v * u * a + u * u * x, v * v * q + 2 * v * u * b + u * u * y); } }
    quad(a, b, x, y);
  };
  const curve = (cx, cy, rx, ry, rot, a, b, ccw) => {
    if (o.turns !== o.at || shut()) o.ok = false; if (!o.ok) return;
    let d = b - a; if (!ccw) d = d >= TAU ? TAU : ((d % TAU) + TAU) % TAU; else d = -d >= TAU ? -TAU : -(((-d % TAU) + TAU) % TAU);
    const n = Math.max(3, Math.ceil(Math.abs(d) / TAU * Math.min(36, Math.max(8, 5.5 * Math.sqrt(Math.max(Math.abs(rx), Math.abs(ry))))))), c = Math.cos(rot), s = Math.sin(rot);
    if (!o.s.length) o.s.push(0, 0);
    for (let i = 0; i <= n; i++) { const u = a + d * i / n, x = Math.cos(u) * rx, y = Math.sin(u) * ry; o.x.push(cx + x * c - y * s, cy + x * s + y * c); }
  };
  g.ellipse = (cx, cy, rx, ry, rot, a, b, ccw) => { curve(cx, cy, rx, ry, rot, a, b, ccw); ellipse(cx, cy, rx, ry, rot, a, b, !!ccw); };
  g.arc = (cx, cy, r, a, b, ccw) => { if (r > 60) o.ok = false; curve(cx, cy, r, r, 0, a, b, ccw); arc(cx, cy, r, a, b, !!ccw); };
  for (const k of ['bezierCurveTo', 'arcTo', 'rect', 'roundRect']) { const was = native(k); g[k] = (...a) => { o.ok = false; was(...a); }; }
  for (const k of ['restore', 'translate', 'rotate', 'scale', 'transform', 'setTransform', 'resetTransform']) {
    const was = native(k);
    g[k] = (...a) => { if (o.ok && o.turns === o.at && o.x.length) o.m = g.getTransform(); o.turns++; was(...a); if (k === 'restore' && o.dash) o.dash = g.getLineDash().length > 0; }; // the path stays where it was made
  }
  g.setLineDash = (d) => { o.dash = d.length > 0; setLineDash(d); };
  const stroke = P.stroke;
  g.stroke = (path) => { if (path) stroke.call(g, path); else if (!chain()) stroke.call(g); };

  const q = [], ux = [], uy = [], len = [];
  function chain() {
    if (!FAST.on || !o.ok || (o.turns !== o.at && !o.m) || o.x.length > MOST || o.dash) return false;
    const ink = g.strokeStyle, hw = g.lineWidth / 2, cap = g.lineCap; if (typeof ink !== 'string') return false;
    const see = ink.charCodeAt(0) !== 35 || g.globalAlpha < 1; // see-through: pieces must not overlap. Fine for thin lines
    if ((see && !(o.x.length === 4 || (hw <= 2.2 && cap === 'butt'))) || g.shadowBlur > 0 || g.globalCompositeOperation !== 'source-over' || (cap === 'round' && hw > 6)) return false;
    const m = g.getTransform(), A = m.a, B = m.b, C = m.c, D = m.d, E = m.e, F = m.f, fill = g.fillStyle, end = cap === 'butt' ? 0 : cap === 'square' ? hw : hw * 0.8;
    let X = o.x;
    if (o.turns !== o.at) {
      const w = o.m, z = A * D - B * C; if (Math.abs(z) < 1e-6) return true;
      X = []; for (let i = 0; i < o.x.length; i += 2) { const x = w.a * o.x[i] + w.c * o.x[i + 1] + w.e - E, y = w.b * o.x[i] + w.d * o.x[i + 1] + w.f - F; X.push((D * x - C * y) / z, (A * y - B * x) / z); }
    }
    g.fillStyle = ink;
    for (let k = 0; k < o.s.length; k += 2) line(X, o.s[k], k + 2 < o.s.length ? o.s[k + 2] : X.length, o.s[k + 1], hw, end, see, A, B, C, D, E, F);
    setTransform(A, B, C, D, E, F); g.fillStyle = fill;
    return true;
  }
  function line(X, from, to, closed, hw, end, see, A, B, C, D, E, F) {
    q.length = ux.length = uy.length = len.length = 0;
    const slack = 0.2 + 0.3 * hw; let gone = false; // a point this close to the straight line past it is not missed. Never two in a row
    for (let i = from; i < to; i += 2) {
      const n = q.length, x = X[i], y = X[i + 1]; if (n && Math.abs(x - q[n - 2]) + Math.abs(y - q[n - 1]) <= 0.05) continue;
      if (n && !gone && i + 2 < to) { const dx = X[i + 2] - q[n - 2], dy = X[i + 3] - q[n - 1], l = Math.hypot(dx, dy), ax = x - q[n - 2], ay = y - q[n - 1], along = (ax * dx + ay * dy) / (l || 1); if (along > 0 && along < l && Math.abs(ax * dy - ay * dx) < slack * l) { gone = true; continue; } }
      gone = false; q.push(x, y);
    }
    let n = q.length / 2; if (closed && n > 2 && Math.abs(q[0] - q[2 * n - 2]) + Math.abs(q[1] - q[2 * n - 1]) <= 0.05) n--;
    if (n < 2) return;
    const loop = closed && n > 2, segs = loop ? n : n - 1;
    for (let i = 0; i < segs; i++) { const j = (i + 1) % n, dx = q[2 * j] - q[2 * i], dy = q[2 * j + 1] - q[2 * i + 1], l = Math.hypot(dx, dy) || 1; ux.push(dx / l); uy.push(dy / l); len.push(l); }
    const join = (a, b) => { if (see) return 0; const d = ux[a] * ux[b] + uy[a] * uy[b]; return d > 0.9999 ? 0.02 * hw : hw * Math.min(0.72, Math.sqrt(Math.max(0, (1 - d) / (1.0001 + d)))); };
    for (let i = 0; i < segs; i++) {
      const e0 = i ? join(i - 1, i) : loop ? join(segs - 1, 0) : end, e1 = i < segs - 1 ? join(i, i + 1) : loop ? join(i, 0) : end, c = ux[i], s = uy[i], x = q[2 * i], y = q[2 * i + 1];
      setTransform(A * c + C * s, B * c + D * s, C * c - A * s, D * c - B * s, A * x + C * y + E, B * x + D * y + F); g.fillRect(-e0, -hw, len[i] + e0 + e1, 2 * hw);
    }
  }
}

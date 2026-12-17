// BLOB DERBY's track, shared by the TV (the rules and the map from above) and every phone (the view from the
// driver's seat). Nothing here may import game.js: the phone loads this file too.
// The track is a loop of points. Cars follow it clockwise on the TV. HW = half the road width.
export const TRACK = (() => {
  const N = 140, pts = [], cx = 475, cy = 362, ax = 378, ay = 166, f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.7);
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + (i / N) * Math.PI * 2, x = cx + ax * f(Math.cos(a));
    let y = cy + ay * f(Math.sin(a));
    if (Math.sin(a) > 0) y -= 58 * Math.exp(-Math.pow((x - cx) / 120, 2)); // a kink in the bottom straight
    pts.push([x, y]);
  }
  return { N, pts, HW: 44, LAPS: 5, slicks: [22, 61, 104], pads: [40, 86, 124] };
})();

// Where a car at (x, y) is on the track, looking only near where it was last (idx), so nobody can cut across the
// middle. Returns the new index, how far it moved along the loop (adds to progress) and how far off the road it is.
export function trackSpot(idx, x, y) {
  const { N, pts } = TRACK, at = (i) => pts[((i % N) + N) % N];
  let best = idx, bd = 1e9;
  for (let k = -4; k <= 9; k++) { const [px, py] = at(idx + k), dd = Math.hypot(px - x, py - y); if (dd < bd) { bd = dd; best = idx + k; } }
  return { idx: ((best % N) + N) % N, moved: best - idx, off: bd };
}

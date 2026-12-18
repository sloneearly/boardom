// CRASH TEST BLOBS: the flight, shared by the phones (your own flight, first person) and the TV (the bots).
// x is down the set, y is up, z is across (-120 to 120). Nothing here touches the page.
export const CRASH = { G: 430, ANGLE: 0.66, V0: 430, V1: 560, STEER: 190, ZMAX: 130, LEN: 2500, AIM: 7000, CAP: 13000 };
// what the set is built from: [name, half width across, height, points, colour]
export const PROPS = [['FLAT', 46, 70, 1, '#c9a07a'], ['WINDOW', 30, 110, 2, '#9ad6ff'], ['CAKE', 26, 60, 2, '#f7b8d0'], ['PIANO', 40, 80, 3, '#3a3050'], ['TOWER', 28, 210, 5, '#b8c4cc'], ['SIGN', 60, 150, 8, '#ffd23a']];
export function buildSet(k, seed = Math.random() * 1000) {
  let s = seed; const rr = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }, out = [], rows = 9 + k * 3;
  for (let r = 0; r < rows; r++) { const x = 520 + (r / rows) * (CRASH.LEN - 800) + rr() * 60, lanes = [-86, 0, 86].sort(() => rr() - 0.5).slice(0, 1 + Math.floor(rr() * 2.2));
    for (const z of lanes) { const q = rr(), kind = r === rows - 1 ? 5 : q < 0.34 ? 0 : q < 0.56 ? 1 : q < 0.74 ? 2 : q < 0.9 ? 3 : 4; out.push({ id: out.length, x: Math.round(x + rr() * 50), z: z + Math.round((rr() - 0.5) * 30), kind }); } }
  return out;
}
export const launch = (power) => { const v = CRASH.V0 + CRASH.V1 * power; return { x: 0, y: 46, z: 0, vx: Math.cos(CRASH.ANGLE) * v, vy: Math.sin(CRASH.ANGLE) * v, air: true, bounced: false, done: false, t: 0 }; };
// one step. inp = { steer: -1..1, tuck: bool }. Returns the ids of whatever was smashed this step
export function stepFlight(f, inp, dt, set, gone) {
  if (f.done) return []; f.t += dt;
  f.z = Math.max(-CRASH.ZMAX, Math.min(CRASH.ZMAX, f.z + inp.steer * CRASH.STEER * dt));
  if (f.air) { f.vy -= CRASH.G * (inp.tuck ? 2.4 : 1) * dt; if (inp.tuck) f.vx += 60 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.y <= 0) { f.y = 0; if (!f.bounced && f.vy < -180) { f.bounced = true; f.vy = -f.vy * 0.34; f.vx *= 0.74; } else { f.air = false; f.vy = 0; } } }
  else { f.vx -= 520 * dt; f.x += Math.max(0, f.vx) * dt; }
  const hits = [];
  for (const p of set) { if (gone[p.id]) continue; const P = PROPS[p.kind]; if (Math.abs(f.x - p.x) < 34 && Math.abs(f.z - p.z) < P[1] + 20 && f.y < P[2] + 18) { hits.push(p.id); f.vx *= 0.84; } }
  if ((!f.air && f.vx < 40) || f.x > CRASH.LEN + 200 || f.t > 12) f.done = true;
  return hits;
}

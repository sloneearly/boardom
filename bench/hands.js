// AI playtest bench: a player's thumbs for the games that move too fast to play by screenshot.
// Runs inside a phone page (added by bench/playtest.py, never shipped to players). The AI player sends an
// intent ("chase Larry", "hide and stay still"), and these hands play it with that player's skill:
// reaction time, aim, wrong taps, mash speed and effort. Every input goes through the phone's own
// controls (pointer and key events on the real screen), the same path a thumb takes.
(() => {
  if (window.__hands) return;
  const P = { on: false, pid: null, mode: 'goal', target: 'nearest', btn: 'auto', react: 0.4, reactVar: 0.1, mash: 7, wrong: 0.02, aim: 10, effort: 1, ready: false, leader: null };
  const W = []; // world snapshots from the TV: { at (local ms), w }
  let consts = {};
  const now = () => performance.now();
  const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const reactMs = () => Math.max(120, (P.react + gauss() * P.reactVar) * 1000);
  const ch = new BroadcastChannel('boardom-bench-world');
  ch.onmessage = (e) => { const m = e.data; if (m.consts) consts = { ...consts, ...m.consts }; if (m.w) { W.push({ at: now(), w: m.w }); while (W.length > 60) W.shift(); } };
  // What this player saw a reaction time ago. Hands act on the past, the way eyes and thumbs do.
  const seen = () => { const t = now() - P.react * 1000; for (let i = W.length - 1; i >= 0; i--) if (W[i].at <= t) return W[i].w; return W[0] ? W[0].w : null; };
  const covered = () => !!document.getElementById('__benchcover');
  const pausedNow = () => { const e = document.getElementById('paused'); return e && e.style.display === 'flex'; };

  // ---- touch and keys, through the page's own event listeners
  function ptr(type, el, x, y, id, cw) {
    const r = el.getBoundingClientRect(), k = cw ? r.width / cw : 1;
    el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: id % 10 === 1, clientX: r.left + x * k, clientY: r.top + y * k, buttons: type === 'pointerup' ? 0 : 1 }));
  }
  const down = {};
  function key(k, on) { if (!!down[k] === on) return; down[k] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true })); }
  const keysOff = () => { for (const k of Object.keys(down)) key(k, false); };
  const tapEl = (el) => { if (!el) return; const r = el.getBoundingClientRect(); const o = { bubbles: true, cancelable: true, pointerId: 91, pointerType: 'touch', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; el.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => el.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 })), 60); };

  // ---- where to go: one brain for every game seen from above
  const others = (d) => Object.entries(d.pl || {}).filter(([id, q]) => id !== P.pid && q && !q.out && !q.dead && !q.jail);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function pickTarget(d, me) {
    const os = others(d); if (!os.length) return null;
    if (P.target && P.target !== 'nearest' && P.target !== 'leader' && d.pl[P.target]) return d.pl[P.target];
    if (P.target === 'leader' && P.leader && d.pl[P.leader] && P.leader !== P.pid) return d.pl[P.leader];
    let best = null, bd = 1e9; for (const [, q] of os) { const dd = dist(me, q); if (dd < bd) { bd = dd; best = q; } } return best;
  }
  function centerOf(id, d) {
    const c = consts[id]; if (c && c.cx != null) return { x: c.cx, y: c.cy };
    const all = Object.values(d.pl || {}); if (!all.length) return null;
    return { x: all.reduce((a, q) => a + q.x, 0) / all.length, y: all.reduce((a, q) => a + q.y, 0) / all.length };
  }
  const nearestOf = (me, list, ok = () => true) => { let best = null, bd = 1e9; for (const q of list || []) { if (!q || q.x == null || !ok(q)) continue; const dd = dist(me, q); if (dd < bd) { bd = dd; best = q; } } return best; };
  const teamOf = (d) => (d.teams ? d.teams.findIndex((t) => Array.isArray(t) && t.includes(P.pid)) : -1);
  function goalPoint(id, d, me) {
    if (id === 'heist') return nearestOf(me, d.chips);
    if (id === 'cops') { const t = teamOf(d); if (t === d.cop) { const rob = d.teams && d.teams[1 - t]; return nearestOf(me, Object.entries(d.pl).filter(([pid, q]) => rob && rob.includes(pid) && !q.jail).map(([, q]) => q)); } return nearestOf(me, d.bags); }
    if (id === 'ball' && d.ball) return d.ball;
    if (id === 'paint') return nearestOf(me, d.cans) || null;
    if (id === 'derby' && consts.track && me.idx != null) { const t = consts.track, q = t[(me.idx + 7) % t.length]; return q ? { x: q[0], y: q[1] } : null; }
    if (id === 'putt' && d.h) { const way = (d.h.way || []).find((w) => me.x < w[0] - 20); const c = way || d.h.cup; return c ? { x: c[0], y: c[1] } : null; }
    if (id === 'charts' || id === 'bumper') { const c = centerOf(id, d), t = pickTarget(d, me); if (!c) return t; return t && dist(me, c) < 90 ? t : c; }
    if (id === 'extras') { const z = nearestOf(me, d.z); if (z && dist(me, z) < 120) return { x: me.x * 2 - z.x, y: me.y * 2 - z.y }; return centerOf(id, d); }
    if (id === 'balloons') { const t = pickTarget(d, me); return t ? { x: t.x, y: t.y - 40 } : null; }
    return null;
  }
  let wander = { a: Math.random() * 6.28, t: 0 }, edgeAt = 0, edgePt = null;
  function wanderVec() { if (now() > wander.t) { wander.a += gauss() * 1.2; wander.t = now() + rnd(500, 1500); } return [Math.cos(wander.a), Math.sin(wander.a)]; }
  function moveVec(id, d, me) {
    const toward = (q, s = 1) => { if (!q) return wanderVec(); const dx = q.x - me.x, dy = q.y - me.y, l = Math.hypot(dx, dy) || 1; return l < 6 ? [0, 0] : [dx / l * s, dy / l * s]; };
    switch (P.mode) {
      case 'still': case 'idle': return [0, 0];
      case 'wander': return wanderVec();
      case 'flee': { const t = pickTarget(d, me); if (!t) return wanderVec(); const v = toward(t); return [-v[0], -v[1]]; }
      case 'center': return toward(centerOf(id, d));
      case 'edge': { const c = centerOf(id, d) || me; if (!edgePt || now() > edgeAt) { const a = Math.random() * 6.28; edgePt = { x: c.x + Math.cos(a) * 600, y: c.y + Math.sin(a) * 600 }; edgeAt = now() + 6000; } return toward(edgePt); }
      case 'chase': return toward(pickTarget(d, me));
      default: return toward(goalPoint(id, d, me) || pickTarget(d, me));
    }
  }
  // Aim is never perfect: the stick drifts off by a few degrees, more for shaky hands.
  let drift = 0, flipUntil = 0;
  function humanize(v) {
    drift = drift * 0.92 + gauss() * (P.aim * Math.PI / 180) * 0.3;
    let [x, y] = v; const a = Math.atan2(y, x) + drift, l = Math.hypot(x, y) * P.effort;
    x = Math.cos(a) * l; y = Math.sin(a) * l;
    if (now() < flipUntil) return [-x, -y];
    if (Math.random() < P.wrong * 0.04) flipUntil = now() + rnd(150, 400); // a thumb that slips the wrong way
    return [x, y];
  }
  let lastPress = 0, mashBurst = 0;
  function wantPress(id, d, me) {
    const t = now(), gap = 1000 / Math.max(0.5, P.mash);
    if (P.btn === 'never' || P.effort < 0.15) return false;
    if (P.btn === 'mash') { if (t - lastPress < gap * rnd(0.8, 1.3)) return false; if (P.mash > 10 && ++mashBurst % 14 === 0) { lastPress = t + rnd(400, 900); return false; } return true; }
    if (Math.random() < P.wrong * 0.03) return true; // a stray press
    const often = P.btn === 'often' ? 2.2 : P.btn === 'sometimes' ? 0.6 : 0;
    if (often && Math.random() < often * 0.04) return true;
    if (P.btn !== 'auto') return false;
    const q = pickTarget(d, me), dd = q ? dist(me, q) : 1e9;
    if (id === 'balloons') return q ? me.y > q.y - 30 && Math.random() < 0.35 : Math.random() < 0.15;
    if (id === 'flood' || id === 'lava') return Math.random() < 0.05;
    if (id === 'derby') return Math.random() < 0.006;
    if (id === 'cycles') return Math.random() < 0.01;
    if (id === 'tanks') return dd < 320 && Math.random() < 0.12;
    if (id === 'pyro') return dd < 110 && Math.random() < 0.08;
    if (id === 'extras') return false;
    return dd < 95 && Math.random() < 0.25;
  }

  // ---- screens
  const S = { stick: false, btnUp: 0, btnDown: false, look: null, readyAt: 0, last: '', seenAt: {}, tapAt: 0, tapLabel: '', padN: 0, padRound: -1, timingErr: null, holster: false, drawAt: 0, stuck: { x: 0, y: 0, t: 0 }, puttHold: 0 };
  function pad(p, cv) {
    const w = seen(); const d = w && w.data, me = d && d.pl && d.pl[P.pid];
    if (p.rb && !p.ready && P.ready && now() > S.readyAt) { ptr('pointerdown', cv, p.rb.x + p.rb.w / 2, p.rb.y + p.rb.h / 2, 79, p.cw); ptr('pointerup', cv, p.rb.x + p.rb.w / 2, p.rb.y + p.rb.h / 2, 79, p.cw); S.readyAt = now() + 3000; }
    if (!d || !me || p.off) { if (S.stick) { ptr('pointerup', cv, p.sx, p.py, 71, p.cw); S.stick = false; } return; }
    const id = w.id;
    let v = humanize(moveVec(id, d, me));
    if (id === 'putt') { // aim, hold for power, let go
      const g = goalPoint(id, d, me); if (g && !me.in) { const dd = dist(me, g), sp = Math.hypot(me.vx || 0, me.vy || 0); v = humanize([(g.x - me.x) / (dd || 1), (g.y - me.y) / (dd || 1)]);
        if (sp < 5 && !S.btnDown && now() > S.btnUp + 600) { S.btnDown = true; S.puttHold = now() + clamp(dd / 640 * 1100 * rnd(0.8, 1.25), 150, 1100); ptr('pointerdown', cv, p.bx, p.py, 72, p.cw); }
        if (S.btnDown && now() > S.puttHold) { S.btnDown = false; S.btnUp = now(); ptr('pointerup', cv, p.bx, p.py, 72, p.cw); } }
    }
    const l = Math.hypot(v[0], v[1]);
    if (l < 0.12) { if (S.stick) { ptr('pointerup', cv, p.sx, p.py, 71, p.cw); S.stick = false; } }
    else { if (!S.stick) { ptr('pointerdown', cv, p.sx, p.py, 71, p.cw); S.stick = true; } ptr('pointermove', cv, p.sx + v[0] * p.SR * 0.8, p.py + v[1] * p.SR * 0.8, 71, p.cw); }
    if (id === 'putt') return;
    if (S.btnDown && now() > S.btnUp) { ptr('pointerup', cv, p.bx, p.py, 72, p.cw); S.btnDown = false; }
    if (!S.btnDown && wantPress(id, d, me)) { ptr('pointerdown', cv, p.bx, p.py, 72, p.cw); S.btnDown = true; S.btnUp = now() + rnd(60, 120); lastPress = now(); }
  }
  // Blob Ops: left thumb walks, right thumb drags to look, the red button fires.
  function ops(p, cv) {
    const w = seen(), d = w && w.data, me = p.st;
    if (p.rb && !p.rdy && P.ready && now() > S.readyAt) { ptr('pointerdown', cv, p.rb.x + p.rb.w / 2, p.rb.y + p.rb.h / 2, 39, p.cw); S.readyAt = now() + 3000; }
    const lx = p.cw * 0.9, ly = p.py + 40, mx = p.cw * 0.25;
    if (!d || !me || me.dead) { if (S.stick) { ptr('pointerup', cv, mx, p.py, 31, p.cw); S.stick = false; } if (S.look) { ptr('pointerup', cv, S.look.x, ly, 32, p.cw); S.look = null; } return; }
    const { fwd, str, da } = fpSteer(w.id, d, me);
    if (!S.look) { S.look = { x: lx }; ptr('pointerdown', cv, lx, ly, 32, p.cw); }
    const dx = clamp(da / (p.turnPerPx || 0.0085), -16, 16) * P.effort;
    S.look.x += dx; if (S.look.x < p.cw * 0.56 || S.look.x > p.cw * 0.99) { ptr('pointerup', cv, S.look.x, ly, 32, p.cw); S.look = { x: lx }; ptr('pointerdown', cv, lx, ly, 32, p.cw); } else ptr('pointermove', cv, S.look.x, ly, 32, p.cw);
    if (Math.abs(fwd) + Math.abs(str) < 0.1) { if (S.stick) { ptr('pointerup', cv, mx, p.py, 31, p.cw); S.stick = false; } }
    else { if (!S.stick) { ptr('pointerdown', cv, mx, p.py, 31, p.cw); S.stick = true; } ptr('pointermove', cv, mx + str * 46 * P.effort, p.py - fwd * 46 * P.effort, 31, p.cw); }
    if (p.onTarget) { if (!S.aimSince) S.aimSince = now(); } else S.aimSince = 0;
    const fire = (S.aimSince && now() - S.aimSince > reactMs() * 0.6 && P.btn !== 'never') || Math.random() < P.wrong * 0.05;
    if (fire && now() - lastPress > 260) { lastPress = now(); ptr('pointerdown', cv, p.fireX, p.py, 33, p.cw); setTimeout(() => ptr('pointerup', cv, p.fireX, p.py, 33, p.cw), 70); }
  }
  // First-person steering shared by Blob Ops and the other first-person games: turn toward the goal, walk when facing it.
  function fpSteer(id, d, me) {
    let tgt = null;
    const team = teamOf(d);
    if (P.mode === 'still' || P.mode === 'idle') return { fwd: 0, str: 0, da: 0 };
    if (id === 'ctf' && d.soup) { const mine = d.pl[P.pid] || {}; tgt = mine.carry && consts.soupHome ? { x: consts.soupHome[team][0], y: consts.soupHome[team][1] } : d.soup[1 - team]; }
    else if (id === 'ghost' && d.machines && d.it !== P.pid) tgt = nearestOf(me, d.machines, (m) => !m.on);
    else if ((id === 'intern' || id === 'ghost') && d.it === P.pid) tgt = null; // the one: handled by the map screen
    if (P.mode === 'chase' || !tgt || P.mode === 'flee') tgt = pickTarget(d, me) || tgt;
    if (P.mode === 'wander' || P.mode === 'edge' || !tgt) { const [wx, wy] = wanderVec(); tgt = { x: me.x + wx * 4, y: me.y + wy * 4 }; }
    // hunters only get a distance meter: they cannot know exactly where the hidden one is
    const blind = (id === 'intern' && d.it !== P.pid) || (id === 'props' && d.seeker === P.pid);
    let want = Math.atan2(tgt.y - me.y, tgt.x - me.x) + (blind ? gauss() * 1.0 : 0);
    if (P.mode === 'flee') want += Math.PI;
    const t = now(); if (t - S.stuck.t > 1200) { if (Math.hypot(me.x - S.stuck.x, me.y - S.stuck.y) < 0.25) wander.a += 2; S.stuck = { x: me.x, y: me.y, t }; } // bumped a wall: try another way
    const da = wrapA(want - me.a + drift * 0.5), dd = Math.hypot(tgt.x - me.x, tgt.y - me.y);
    drift = drift * 0.95 + gauss() * (P.aim * Math.PI / 180) * 0.1;
    return { fwd: Math.abs(da) < 0.7 && dd > 0.8 ? 1 : 0.2, str: Math.abs(da) < 0.7 ? 0 : Math.sign(da) * 0.4, da };
  }
  // The other first-person screens take keys: W A S D, Q and E to turn, SPACE and F.
  function fpKeys(scr) {
    const w = seen(), d = w && w.data, me = d && d.pl && d.pl[P.pid];
    if (P.ready && now() > S.readyAt) { key('Enter', true); key('Enter', false); S.readyAt = now() + 4000; }
    if (!d || !me || me.dead) return keysOff();
    if (scr === 'fpmap') { // top-down: the stick is absolute
      let tgt = pickTarget(d, me); const flee = P.mode === 'flee' || ((w.id === 'intern') && d.it === P.pid);
      let vx = 0, vy = 0; if (tgt) { vx = tgt.x - me.x; vy = tgt.y - me.y; if (flee) { vx = -vx; vy = -vy; } } else [vx, vy] = wanderVec();
      [vx, vy] = humanize([vx, vy]);
      key('d', vx > 0.3); key('a', vx < -0.3); key('s', vy > 0.3); key('w', vy < -0.3);
      if (Math.random() < (P.btn === 'never' ? 0 : 0.01)) { key(' ', true); setTimeout(() => key(' ', false), 80); }
      return;
    }
    const { fwd, da } = fpSteer(w.id, d, me);
    key('w', fwd > 0.5); key('e', da > 0.12); key('q', da < -0.12);
    const q = pickTarget(d, me), close = q && Math.hypot(q.x - me.x, q.y - me.y) < 6 && Math.abs(da) < 0.25;
    if (P.btn !== 'never' && (close || Math.random() < P.wrong * 0.05) && now() - lastPress > 400) { lastPress = now(); key(' ', true); setTimeout(() => key(' ', false), 80); }
  }
  function standoff(p, cv) {
    if (p.state === 'hold') {
      if (!S.holster && P.mode !== 'still') { ptr('pointerdown', cv, p.hx, p.hy, 81, p.cw); S.holster = true; S.drawAt = 0; }
      if (p.armed && S.holster && Math.random() < P.wrong * 0.02) { ptr('pointerup', cv, p.hx, p.hy, 81, p.cw); S.holster = false; } // jumped the gun
    } else if (p.state === 'draw' && S.holster) {
      if (!S.drawAt) S.drawAt = now() + reactMs();
      if (now() >= S.drawAt) { const ex = p.tx + gauss() * P.aim * 1.5, ey = p.ty + gauss() * P.aim; ptr('pointermove', cv, ex, ey, 81, p.cw); ptr('pointerup', cv, ex, ey, 81, p.cw); S.holster = false; }
    } else if (S.holster) { ptr('pointerup', cv, p.hx, p.hy, 81, p.cw); S.holster = false; }
  }
  function mash() {
    const b = document.querySelector('#main .btn.big'); if (!b || P.btn === 'never') return;
    const gap = 1000 / Math.max(0.5, P.mash * P.effort);
    if (now() - lastPress < gap * rnd(0.85, 1.2)) return;
    if (P.mash > 10 && ++mashBurst % 18 === 0) { lastPress = now() + rnd(500, 1100); return; } // a burst, then a breather
    lastPress = now(); tapEl(b);
  }
  function tapScreen() { // Quick Draw and friends: the button changes, the thumb answers a reaction time later
    const b = document.querySelector('#main .btn.big'); if (!b) return;
    const label = b.textContent;
    if (label !== S.tapLabel) { S.tapLabel = label; S.tapAt = /WAIT/i.test(label) ? 0 : now() + reactMs(); S.early = /WAIT/i.test(label) && Math.random() < P.wrong * 1.5 ? now() + rnd(400, 2500) : 0; }
    if (S.early && now() > S.early) { S.early = 0; tapEl(b); }
    if (S.tapAt && now() > S.tapAt) { S.tapAt = 0; tapEl(b); }
  }
  function whack() {
    document.querySelectorAll('#main .hole').forEach((h, i) => {
      const k = h.dataset.kind; if (!k) { delete S.seenAt[i]; return; }
      if (S.seenAt[i] == null) S.seenAt[i] = now() + reactMs() * rnd(0.9, 1.4) / Math.max(0.2, P.effort);
      if (now() >= S.seenAt[i] && (k === 'z' || Math.random() < P.wrong * 2)) { S.seenAt[i] = 1e15; tapEl(h); }
    });
  }
  function pads() { // Copy Blob: the pattern was on the TV
    const w = W.length ? W[W.length - 1].w : null, d = w && w.data; if (!d || d.state !== 'input' || !d.seq) { S.padN = 0; return; }
    if (S.padRound !== d.round) { S.padRound = d.round; S.padN = 0; S.padNext = now() + reactMs(); }
    if (S.padN >= d.seq.length || now() < S.padNext) return;
    let i = d.seq[S.padN]; if (Math.random() < P.wrong * 1.2 + (d.seq.length > 6 ? 0.03 : 0)) i = (i + 1 + Math.floor(Math.random() * 3)) % 4;
    const b = document.querySelectorAll('#main .pad')[i]; if (b) tapEl(b);
    S.padN++; S.padNext = now() + reactMs() * 0.7;
  }
  let stackHist = [];
  function stack(p, cv) { // the eye sees the can a reaction time ago and taps where it thinks it will be
    if (p.dead) return;
    stackHist.push({ t: now(), p }); while (stackHist.length > 2 && stackHist[1].t < now() - P.react * 1000) stackHist.shift();
    const q = stackHist[0].p, pred = q.cur.x + (q.cur.dir || 1) * q.speed * P.react * rnd(0.85, 1.15);
    if (Math.abs(pred - q.top.x) < 3 + P.aim * 0.5 && now() - lastPress > 500) { lastPress = now(); ptr('pointerdown', cv, 10, 10, 61, null); }
  }
  let steerHist = [];
  function steer(p, cv) {
    steerHist.push({ t: now(), p }); while (steerHist.length > 2 && steerHist[1].t < now() - P.react * 1000) steerHist.shift();
    const q = steerHist[0].p; if (q.over) return;
    const lanes = [-0.62, 0, 0.62], threat = (x) => q.ahead.reduce((a, o) => a + (Math.abs(o.x - x) < 0.5 && o.dz < 22 ? 30 - o.dz : 0), 0);
    let best = q.x, bs = 1e9; for (const l of lanes) { const s = threat(l) * 3 + Math.abs(l - q.x); if (s < bs) { bs = s; best = l; } }
    const inp = clamp((best - q.x) * 2.4 + gauss() * P.aim * 0.01, -1, 1) * P.effort;
    const r = cv.getBoundingClientRect(), x = r.width * (0.5 + inp / 2.6);
    if (!S.steer) { S.steer = true; ptr('pointerdown', cv, x, r.height * 0.8, 51, null); }
    ptr('pointermove', cv, x, r.height * 0.8, 51, null);
  }
  function timing(p) {
    const b = document.querySelector('#main .btn.big'); if (!b || b.disabled || p.stopped != null) { S.timingErr = null; return; }
    if (S.timingErr == null) S.timingErr = gauss() * (40 + P.react * 120) * (1 + P.wrong * 8);
    const prev = S.lastPos == null ? p.pos : S.lastPos; S.lastPos = p.pos;
    const up = p.pos >= prev, c = (p.zone[0] + p.zone[1]) / 2;
    const dist = up ? (c >= p.pos ? c - p.pos : (1 - p.pos) + (1 - c)) : (c <= p.pos ? p.pos - c : p.pos + c);
    if (dist * p.period <= 50 + S.timingErr && P.btn !== 'never') { S.timingErr = null; S.lastPos = null; tapEl(b); }
  }

  setInterval(() => {
    const scr = document.body.dataset.screen || '';
    if (scr !== S.last) { S.last = scr; S.stick = false; S.look = null; S.btnDown = false; S.holster = false; S.steer = false; S.tapLabel = ''; S.seenAt = {}; keysOff(); steerHist = []; stackHist = []; }
    if (!P.on || covered() || pausedNow()) { keysOff(); return; }
    const p = window.__probe ? window.__probe() : null;
    const cv = document.querySelector('#main canvas');
    try {
      if (scr === 'gp' && p && cv) pad(p, cv);
      else if (scr === 'ops' && p && cv) ops(p, cv);
      else if (scr === 'fp' || scr === 'fpmap') fpKeys(scr);
      else if (scr === 'standoff' && p && cv) standoff(p, cv);
      else if (scr === 'mash') mash();
      else if (scr === 'tap') tapScreen();
      else if (scr === 'whack') whack();
      else if (scr === 'pads') pads();
      else if (scr === 'stack' && p && cv) stack(p, cv);
      else if (scr === 'steer' && p && cv) steer(p, cv);
      else if (scr === 'timing' && p) timing(p);
    } catch (e) { console.warn('[bench hands]', e); }
  }, 40);

  window.__hands = {
    plan(o) { Object.assign(P, o || {}); if (o && o.mode) { wander.t = 0; edgeAt = 0; } return { ...P }; },
    get: () => ({ ...P, world: W.length, last: S.last }),
  };
})();

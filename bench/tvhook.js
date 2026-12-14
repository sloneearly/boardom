// AI playtest bench: runs inside the TV page (added by bench/playtest.py, never shipped to players).
// 1. Shares where everyone is in a real-time minigame with the phones' hands (bench/hands.js), ten times a second.
// 2. Keeps a log of what the TV plays and shows (sounds, music, shouts) so the AI players can be told what they heard.
(() => {
  if (window.__benchTV) return;
  const log = [];
  let seq = 0;
  window.__benchEvent = (m) => {
    if (m.kind === 'sfx' || m.kind === 'music' || m.kind === 'heckle' || (m.kind === 'fx' && m.name) || m.kind === 'pop') {
      log.push({ n: ++seq, t: Date.now(), kind: m.kind, name: m.name || null, pid: m.pid || null, text: m.text || null, own: !!m.own });
      if (log.length > 600) log.splice(0, log.length - 600);
    }
  };
  const ch = new BroadcastChannel('boardom-bench-world');
  const small = (q) => { const o = {}; for (const k of ['x', 'y', 'a', 'h', 'out', 'dead', 'jail', 'carry', 'idx', 'b', 'in', 'vx', 'vy', 'on', 'team']) if (q[k] !== undefined && typeof q[k] !== 'object') o[k] = typeof q[k] === 'number' ? Math.round(q[k] * 100) / 100 : q[k]; return o; };
  function compact(d) {
    const out = {};
    for (const [k, v] of Object.entries(d || {})) {
      if (v == null) continue;
      if (k === 'pl' && typeof v === 'object') { out.pl = {}; for (const [id, q] of Object.entries(v)) if (q) out.pl[id] = small(q); continue; }
      if (Array.isArray(v)) {
        if (v.length && typeof v[0] === 'object' && v[0] && 'x' in v[0]) out[k] = v.slice(0, 60).map(small);
        else if (k === 'teams' || k === 'seq' || k === 'order') out[k] = v;
        continue;
      }
      if (typeof v === 'object') { if ('x' in v && 'y' in v) out[k] = small(v); else if (k === 'h' || k === 'role') out[k] = v; continue; }
      if (typeof v !== 'function') out[k] = v;
    }
    return out;
  }
  // Fixed things the hands need: the middle of the round arenas, the race track, the soup homes.
  const v = ([...document.scripts].map((s) => s.src).join(' ').match(/v=(\d+)/) || [])[1] || '';
  const consts = {};
  Promise.all([
    import('/js/biggames.js?v=' + v).then((m) => { consts.bumper = { cx: m.BUMP.CX, cy: m.BUMP.CY }; consts.track = m.TRACK.pts.map((p) => [Math.round(p[0]), Math.round(p[1])]); }),
    import('/js/biggames4.js?v=' + v).then((m) => { consts.charts = { cx: m.CHARTS.CX, cy: m.CHARTS.CY }; }),
    import('/js/fpgames.js?v=' + v).then((m) => { consts.soupHome = m.SOUPMAP.HOME; }),
  ].map((p) => p.catch(() => {}))).then(() => { consts.ready = true; });
  let sentConsts = 0;
  setInterval(() => {
    const S = window.__state && window.__state();
    if (!S) return;
    if (consts.ready && Date.now() - sentConsts > 3000) { sentConsts = Date.now(); ch.postMessage({ consts }); }
    if (S.phase !== 'mg' || !S.mg) return;
    ch.postMessage({ w: { t: Date.now(), id: S.mg.id, lobby: !!S.mg.lobby, data: compact(S.mg.data) } });
  }, 100);
  window.__benchTV = {
    world() { const S = window.__state && window.__state(); return S && S.mg ? { id: S.mg.id, phase: S.phase, lobby: !!S.mg.lobby, data: compact(S.mg.data) } : null; },
    drain(after) { return log.filter((e) => e.n > (after || 0)); },
    // A small picture of the game for the runner: one call, everything it needs.
    snap() {
      const S = window.__state && window.__state(); if (!S) return null;
      return {
        t: Date.now(), phase: S.phase, turn: S.turn, maxTurns: S.maxTurns, code: S.code, paused: S.paused, mode: S.mode,
        say: S.say, sayId: S.sayId, sayWho: S.sayWho, cur: S.cur,
        mg: S.mg ? { id: S.mg.id, name: S.mg.name || (S.mg.def && S.mg.def.name) || '', lobby: !!S.mg.lobby, pids: S.mg.pids || null } : null,
        players: S.players.map((p) => ({ id: p.id, name: p.name, bot: p.bot, char: p.char, hat: p.hat, color: p.color, coins: p.coins, soups: p.soups, place: p.place, vip: p.vip, items: p.items })),
        front: window.__front ? window.__front() : null,
      };
    },
  };
})();

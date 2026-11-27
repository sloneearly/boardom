// BOARDOM networking.
// The TV browser is the game host. Phones connect to it with a 4-letter room code.
// Two backends share one tiny interface:
//   - PeerJS: WebRTC data channels. Signaling goes through the free PeerJS cloud, and the
//     PeerJS TURN relays are the fallback when a direct phone-to-TV link is blocked.
//   - Local:  BroadcastChannel, for the one-window debug page and automated tests (?local=1).
// A connection object looks like: { send(obj), close(), onmsg(obj), onclose() }

const PREFIX = 'boardom-v1-';
const params = new URLSearchParams(location.search);
export const LOCAL = params.has('local');
export const LOCAL_CODE = 'TEST';

// No vowels, so codes never spell anything. No lookalike letters either.
const CODE_CHARS = 'BCDFGHJKLMNPQRSTVWXZ';
export function makeCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}
export function cleanCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); }

function peerOptions() {
  const o = {
    debug: 0,
    config: {
      iceServers: [
        { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
        { urls: 'stun:stun.cloudflare.com:3478' },
        // Free relay run by the PeerJS project. Used only when a direct link fails.
        { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
      ],
      sdpSemantics: 'unified-plan',
    },
  };
  const ps = params.get('ps'); // dev only: ?ps=localhost:9000 points at a local PeerServer
  if (ps) { const [host, port] = ps.split(':'); Object.assign(o, { host, port: Number(port) || 9000, path: '/', secure: false }); }
  return o;
}

const HEARTBEAT_MS = 2500;
const STALE_MS = 10000;

// ------------------------------------------------------------------ host side
// cb: { onConn(conn), onStatus(status) }  status: 'opening' | 'open' | 'reconnecting' | 'taken'
export function hostRoom(code, cb) {
  const conns = new Set();
  let dead = false;
  const reg = (c) => {
    c.lastSeen = Date.now();
    conns.add(c);
    cb.onConn(c);
  };
  const incoming = (c, d) => {
    c.lastSeen = Date.now();
    if (d && d.type === 'ping') return c.send({ type: 'pong' });
    try { c.onmsg(d); } catch (e) { console.error('message handler failed', e); }
  };
  const drop = (c) => {
    if (!conns.has(c)) return;
    conns.delete(c);
    try { c.onclose(); } catch (e) { console.error(e); }
  };
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const c of [...conns]) if (now - c.lastSeen > STALE_MS) { c.close(); drop(c); }
  }, 3000);

  let impl;
  if (LOCAL) {
    const bc = new BroadcastChannel('boardom-' + code);
    const byId = new Map();
    bc.onmessage = ({ data }) => {
      if (!data || data.to !== 'host') return;
      let c = byId.get(data.from);
      if (data.k === 'open') {
        if (c) drop(c);
        c = { send: (o) => bc.postMessage({ to: data.from, k: 'msg', d: o }), close: () => { byId.delete(data.from); }, onmsg() {}, onclose() {} };
        byId.set(data.from, c);
        bc.postMessage({ to: data.from, k: 'ack' });
        reg(c);
      } else if (!c) bc.postMessage({ to: data.from, k: 'reset' });
      else if (data.k === 'msg') incoming(c, data.d);
      else if (data.k === 'close') { byId.delete(data.from); drop(c); }
    };
    setTimeout(() => cb.onStatus && cb.onStatus('open'), 0);
    impl = { destroy() { bc.close(); } };
  } else {
    let peer = null, takenTries = 0;
    const status = (s) => cb.onStatus && cb.onStatus(s);
    const open = () => {
      if (dead) return;
      status('opening');
      peer = new Peer(PREFIX + code, peerOptions());
      const mine = peer;
      peer.on('open', () => { takenTries = 0; status('open'); });
      peer.on('connection', (dc) => {
        const c = { send(o) { if (dc.open) { try { dc.send(o); } catch (e) {} } }, close() { try { dc.close(); } catch (e) {} }, onmsg() {}, onclose() {} };
        dc.on('open', () => reg(c));
        dc.on('data', (d) => incoming(c, d));
        dc.on('close', () => drop(c));
        dc.on('error', () => drop(c));
      });
      // Losing the signaling server does not break phones already connected. Just get back on.
      peer.on('disconnected', () => {
        if (dead || mine !== peer) return;
        status('reconnecting');
        setTimeout(() => { if (!dead && mine === peer && !peer.destroyed) { try { peer.reconnect(); } catch (e) {} } }, 1500);
      });
      peer.on('error', (e) => {
        if (dead || mine !== peer) return;
        if (e.type === 'unavailable-id') {
          // Usually our own previous page still holding the code for a few seconds after a refresh.
          takenTries++;
          try { peer.destroy(); } catch (x) {}
          if (takenTries <= 8) setTimeout(open, 2000); else status('taken');
        } else if (peer.destroyed) { status('reconnecting'); setTimeout(open, 2500); }
      });
      peer.on('close', () => { if (!dead && mine === peer) { status('reconnecting'); setTimeout(open, 2500); } });
    };
    open();
    impl = { destroy() { try { peer && peer.destroy(); } catch (e) {} } };
  }
  return {
    close() { dead = true; clearInterval(sweep); for (const c of [...conns]) c.close(); impl.destroy(); },
  };
}

// ------------------------------------------------------------------ phone / admin side
// cb: { onOpen(), onMsg(obj), onStatus(status) }  status: 'connecting' | 'open' | 'reconnecting' | 'noroom'
// Reconnects forever until close() is called.
export function joinRoom(code, cb) {
  let closed = false, state = '', lastMsg = 0;
  const status = (s) => { if (state !== s) { state = s; cb.onStatus && cb.onStatus(s); } };
  const got = (d) => { lastMsg = Date.now(); if (d && d.type === 'pong') return; cb.onMsg(d); };
  let impl;

  if (LOCAL) {
    const bc = new BroadcastChannel('boardom-' + code);
    const id = Math.random().toString(36).slice(2);
    let up = false;
    const hello = () => bc.postMessage({ to: 'host', from: id, k: 'open' });
    bc.onmessage = ({ data }) => {
      if (!data || data.to !== id) return;
      if (data.k === 'ack') { up = true; lastMsg = Date.now(); status('open'); cb.onOpen && cb.onOpen(); }
      else if (data.k === 'reset') { up = false; status('reconnecting'); hello(); }
      else if (data.k === 'msg' && up) got(data.d);
    };
    impl = {
      isOpen: () => up,
      rawSend: (o) => bc.postMessage({ to: 'host', from: id, k: 'msg', d: o }),
      redial: () => { up = false; hello(); },
      destroy: () => { bc.postMessage({ to: 'host', from: id, k: 'close' }); bc.close(); },
    };
    status('connecting'); hello();
  } else {
    let peer = null, dc = null, dialAt = 0, peerAt = 0;
    const newPeer = () => {
      try { peer && peer.destroy(); } catch (e) {}
      dc = null; peerAt = Date.now();
      peer = new Peer(peerOptions());
      const mine = peer;
      peer.on('open', () => { if (mine === peer) dial(); });
      peer.on('error', (e) => {
        if (mine !== peer) return;
        if (e.type === 'peer-unavailable') { dc = null; status('noroom'); }
      });
    };
    const dial = () => {
      if (closed || !peer || peer.destroyed || !peer.open) return;
      dialAt = Date.now();
      const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      dc = c;
      c.on('open', () => { if (dc !== c) return; lastMsg = Date.now(); status('open'); cb.onOpen && cb.onOpen(); });
      c.on('data', (d) => { if (dc === c) got(d); });
      c.on('close', () => { if (dc === c) { dc = null; status('reconnecting'); } });
      c.on('error', () => { if (dc === c) { dc = null; status('reconnecting'); } });
    };
    impl = {
      isOpen: () => !!(dc && dc.open),
      rawSend: (o) => { try { dc.send(o); } catch (e) {} },
      redial: () => {
        const now = Date.now();
        if (dc && !dc.open && now - dialAt < 8000) return; // still dialing
        if (dc) { try { dc.close(); } catch (e) {} dc = null; }
        if (!peer || peer.destroyed) return newPeer();
        if (peer.disconnected) { try { peer.reconnect(); } catch (e) { newPeer(); } return; }
        if (peer.open) dial(); else if (now - peerAt > 10000) newPeer();
      },
      destroy: () => { try { peer && peer.destroy(); } catch (e) {} },
    };
    status('connecting'); newPeer();
  }

  const beat = () => {
    if (closed) return;
    if (impl.isOpen()) {
      if (Date.now() - lastMsg > STALE_MS) { status('reconnecting'); impl.redial(); }
      else impl.rawSend({ type: 'ping' });
    } else { if (state === 'open') status('reconnecting'); impl.redial(); }
  };
  const timer = setInterval(beat, HEARTBEAT_MS);
  const onVis = () => { if (!document.hidden) beat(); };
  document.addEventListener('visibilitychange', onVis);

  return {
    send(o) { if (impl.isOpen()) impl.rawSend(o); },
    isOpen: () => impl.isOpen(),
    close() { closed = true; clearInterval(timer); document.removeEventListener('visibilitychange', onVis); impl.destroy(); },
  };
}

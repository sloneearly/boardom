// BOARDOM networking.
// The TV browser is the game host. Phones connect to it with a 4-letter room code.
//
// A phone tries two routes at once and uses whichever works:
//   1. DIRECT: a WebRTC data channel straight to the TV (PeerJS does the introductions).
//      Fastest, but many Wi-Fi networks stop devices from talking to each other.
//   2. RELAY:  small messages passed through a public MQTT broker over a plain secure
//      WebSocket. Works anywhere a web page works. About 0.1 s slower.
// In debug mode (?local=1) both are replaced by a BroadcastChannel inside the browser.
//
// A connection object looks like: { send(obj), close(), onmsg(obj), onclose(), via }

const PREFIX = 'boardom-v1-';
const params = new URLSearchParams(location.search);
export const LOCAL = params.has('local');
export const LOCAL_CODE = 'TEST';
const FORCE_RELAY = params.has('relay');   // test hook: never use the direct route
const FORCE_DIRECT = params.has('direct'); // test hook: never use the relay

// Free public brokers. The TV listens on all of them, so any one being up is enough.
const BROKERS = params.get('mq') ? params.get('mq').split(',') : [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081',
];
const TOPIC = (code) => 'boardom/v1/' + code;

// No vowels, so codes never spell anything.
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
      ],
      sdpSemantics: 'unified-plan',
    },
  };
  const ps = params.get('ps'); // dev only: ?ps=127.0.0.1:9000 points at a local PeerServer
  if (ps) { const [host, port] = ps.split(':'); Object.assign(o, { host, port: Number(port) || 9000, path: '/', secure: false }); }
  return o;
}

const HEARTBEAT_MS = 2500;
const STALE_MS = 10000;

// ------------------------------------------------------------------ message buses
// A bus is tiny publish/subscribe: { up, subscribe(topic), publish(topic, obj), close(), onUp, onMsg(topic, obj) }

// Minimal MQTT 3.1.1 client over WebSocket (QoS 0 only). Reconnects by itself.
function mqttBus(url) {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pkt = (head, body) => {
    let n = body.length; const len = [];
    do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n);
    const out = new Uint8Array(1 + len.length + body.length);
    out[0] = head; out.set(len, 1); out.set(body, 1 + len.length);
    return out;
  };
  const bus = { url, up: false, onUp() {}, onMsg() {}, subs: new Set() };
  let ws = null, dead = false, buf = new Uint8Array(0), pinger = null, lastIn = 0, pid = 1;
  const sendSub = (t) => { try { ws.send(pkt(0x82, [pid >> 8, pid++ & 255, ...str(t), 0])); if (pid > 60000) pid = 1; } catch (e) {} };
  const parse = () => {
    for (;;) {
      if (buf.length < 2) return;
      let mult = 1, len = 0, i = 1, b;
      do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mult; mult *= 128; } while (b & 128 && i < 5);
      if (buf.length < i + len) return;
      const type = buf[0] >> 4, body = buf.subarray(i, i + len);
      buf = buf.slice(i + len);
      if (type === 2) { // CONNACK
        if (body[1] === 0) { bus.up = true; for (const t of bus.subs) sendSub(t); try { bus.onUp(); } catch (e) { console.error(e); } }
        else { try { ws.close(); } catch (e) {} }
      } else if (type === 3) { // PUBLISH
        const tl = (body[0] << 8) | body[1];
        const topic = dec.decode(body.subarray(2, 2 + tl));
        let obj = null; try { obj = JSON.parse(dec.decode(body.subarray(2 + tl))); } catch (e) {}
        if (obj) { try { bus.onMsg(topic, obj); } catch (e) { console.error('bus handler failed', e); } }
      }
    }
  };
  const open = () => {
    if (dead) return;
    try { ws = new WebSocket(url, 'mqtt'); } catch (e) { return setTimeout(open, 4000); }
    const mine = ws;
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => {
      buf = new Uint8Array(0); lastIn = Date.now();
      ws.send(pkt(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('bd' + Math.random().toString(36).slice(2, 12))]));
    };
    ws.onmessage = (e) => {
      lastIn = Date.now();
      const d = new Uint8Array(e.data), nb = new Uint8Array(buf.length + d.length);
      nb.set(buf); nb.set(d, buf.length); buf = nb;
      parse();
    };
    ws.onclose = () => { if (mine !== ws) return; bus.up = false; if (!dead) setTimeout(open, 2000 + Math.random() * 1500); };
    ws.onerror = () => {};
  };
  pinger = setInterval(() => {
    if (!ws || ws.readyState !== 1) return;
    if (Date.now() - lastIn > 40000) { try { ws.close(); } catch (e) {} return; }
    if (bus.up) { try { ws.send(new Uint8Array([0xc0, 0])); } catch (e) {} }
  }, 12000);
  bus.subscribe = (t) => { bus.subs.add(t); if (bus.up) sendSub(t); };
  bus.publish = (t, obj) => { if (!bus.up) return false; try { ws.send(pkt(0x30, [...str(t), ...enc.encode(JSON.stringify(obj))])); return true; } catch (e) { return false; } };
  bus.close = () => { dead = true; bus.up = false; clearInterval(pinger); try { ws.close(); } catch (e) {} };
  open();
  return bus;
}

// Same interface inside one browser, for the debug page and tests.
function localBus(code) {
  const bc = new BroadcastChannel('boardom-bus-' + code);
  const bus = { url: 'local', up: false, onUp() {}, onMsg() {}, subs: new Set() };
  bc.onmessage = ({ data }) => { if (data && bus.subs.has(data.t)) { try { bus.onMsg(data.t, data.o); } catch (e) { console.error('bus handler failed', e); } } };
  bus.subscribe = (t) => bus.subs.add(t);
  bus.publish = (t, o) => { bc.postMessage({ t, o }); return true; };
  bus.close = () => { bus.up = false; bc.close(); };
  setTimeout(() => { bus.up = true; bus.onUp(); }, 0);
  return bus;
}
const makeBuses = (code) => (LOCAL ? [localBus(code)] : BROKERS.map(mqttBus));

// ------------------------------------------------------------------ host side
// cb: { onConn(conn), onStatus(status) }  status: 'opening' | 'open' | 'reconnecting' | 'taken'
export function hostRoom(code, cb) {
  const conns = new Set();
  let dead = false, p2pUp = false, statusNow = '';
  const status = (s) => { if (s !== statusNow) { statusNow = s; cb.onStatus && cb.onStatus(s); } };
  const reg = (c) => { c.lastSeen = Date.now(); conns.add(c); cb.onConn(c); };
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

  // --- relay route
  const buses = FORCE_DIRECT && !LOCAL ? [] : makeBuses(code);
  const byId = new Map();
  const base = TOPIC(code);
  const refresh = () => status(p2pUp || buses.some((b) => b.up) ? 'open' : statusNow === 'open' ? 'reconnecting' : 'opening');
  buses.forEach((bus) => {
    bus.subscribe(base + '/h');
    bus.onUp = refresh;
    bus.onMsg = (topic, m) => {
      if (!m || !m.f) return;
      const to = base + '/c/' + m.f;
      let c = byId.get(m.f);
      if (m.k === 'open') {
        if (c) { byId.delete(m.f); drop(c); }
        c = { via: 'relay', bus, send(o) { c.bus.publish(to, { k: 'msg', d: o }); }, close() { if (byId.get(m.f) === c) byId.delete(m.f); }, onmsg() {}, onclose() {} };
        byId.set(m.f, c);
        bus.publish(to, { k: 'ack' });
        reg(c);
      } else if (!c) bus.publish(to, { k: 'reset' });
      else if (m.k === 'msg') { c.bus = bus; incoming(c, m.d); }
      else if (m.k === 'close') { byId.delete(m.f); drop(c); }
    };
  });
  const busWatch = setInterval(refresh, 3000);

  // --- direct route
  let peer = null, takenTries = 0;
  const open = () => {
    if (dead) return;
    peer = new Peer(PREFIX + code, peerOptions());
    const mine = peer;
    peer.on('open', () => { takenTries = 0; p2pUp = true; refresh(); });
    peer.on('connection', (dc) => {
      const c = { via: 'direct', send(o) { if (dc.open) { try { dc.send(o); } catch (e) {} } }, close() { try { dc.close(); } catch (e) {} }, onmsg() {}, onclose() {} };
      dc.on('open', () => reg(c));
      dc.on('data', (d) => incoming(c, d));
      dc.on('close', () => drop(c));
      dc.on('error', () => drop(c));
    });
    // Losing the signaling server does not break phones already connected. Just get back on.
    peer.on('disconnected', () => {
      if (dead || mine !== peer) return;
      p2pUp = false; refresh();
      setTimeout(() => { if (!dead && mine === peer && !peer.destroyed) { try { peer.reconnect(); } catch (e) {} } }, 1500);
    });
    peer.on('error', (e) => {
      if (dead || mine !== peer) return;
      if (e.type === 'unavailable-id') {
        // Usually our own previous page still holding the code for a few seconds after a refresh.
        takenTries++;
        try { peer.destroy(); } catch (x) {}
        if (takenTries <= 8) setTimeout(open, 2000); else status('taken');
      } else if (peer.destroyed) { p2pUp = false; refresh(); setTimeout(open, 2500); }
    });
    peer.on('close', () => { if (!dead && mine === peer) { p2pUp = false; refresh(); setTimeout(open, 2500); } });
  };
  status('opening');
  if (!LOCAL && !FORCE_RELAY && typeof Peer !== 'undefined') open();

  return {
    // Sends a live picture of the TV to a screen that only watches (playtest 3). Needs the direct route: video
    // cannot go through the relay. Hands back the call, or null when the TV is not on the signaling server.
    call(peerId, stream) { if (!peer || peer.destroyed || !peer.open || !peerId) return null; try { return peer.call(String(peerId), stream); } catch (e) { return null; } },
    close() {
      dead = true; clearInterval(sweep); clearInterval(busWatch);
      for (const c of [...conns]) c.close();
      for (const b of buses) b.close();
      try { peer && peer.destroy(); } catch (e) {}
    },
  };
}

// ------------------------------------------------------------------ phone / admin side
// cb: { onOpen(), onMsg(obj), onStatus(status) }  status: 'connecting' | 'open' | 'reconnecting' | 'noroom'
// Reconnects forever until close() is called. link.info() describes both routes for troubleshooting.
export function joinRoom(code, cb) {
  let closed = false, state = '', lastMsg = 0, active = null, raceStart = Date.now(), chooseTimer = null;
  const status = (s) => { if (state !== s) { state = s; cb.onStatus && cb.onStatus(s); } };
  const useDirect = !LOCAL && !FORCE_RELAY && typeof Peer !== 'undefined';
  const useRelay = LOCAL || !FORCE_DIRECT;
  const routes = [];

  const choose = (r) => {
    if (closed || active) return;
    clearTimeout(chooseTimer);
    active = r; lastMsg = Date.now();
    for (const o of routes) if (o !== r) o.park();
    status('open');
    cb.onOpen && cb.onOpen();
  };
  // A route calls this when it is ready to carry messages.
  const ready = (r) => {
    if (closed || active) return;
    const directPending = useDirect && r.kind === 'relay' && Date.now() - raceStart < 2500;
    if (!directPending) return choose(r);
    // Give the faster direct route a short head start before settling for the relay.
    clearTimeout(chooseTimer);
    chooseTimer = setTimeout(() => { if (!active && r.isOpen()) choose(r); }, 2500 - (Date.now() - raceStart));
  };
  const got = (r, d) => { if (r !== active) return; lastMsg = Date.now(); if (d && d.type === 'pong') return; cb.onMsg(d); };
  const lost = (r) => { if (r === active) { active = null; raceStart = Date.now(); status('reconnecting'); for (const o of routes) o.redial(); } };

  // --- relay route
  if (useRelay) {
    const id = Math.random().toString(36).slice(2, 12);
    const base = TOPIC(code), mine = base + '/c/' + id;
    const buses = makeBuses(code);
    const r = { kind: 'relay', state: 'connecting', bus: null, parked: false };
    let openSentAt = 0, tryIdx = 0, acked = false;
    const hello = () => {
      if (closed || r.parked || acked) return;
      const ups = buses.filter((b) => b.up);
      if (!ups.length) { r.state = 'connecting'; return; }
      const b = ups[tryIdx % ups.length];
      r.bus = b; openSentAt = Date.now(); r.state = 'knocking';
      b.publish(base + '/h', { f: id, k: 'open' });
    };
    buses.forEach((b) => {
      b.subscribe(mine);
      b.onUp = () => { if (!acked && !r.parked && Date.now() - openSentAt > 1500) hello(); };
      b.onMsg = (topic, m) => {
        if (closed || r.parked || !m) return;
        if (m.k === 'ack') { if (!acked) { acked = true; r.bus = b; r.state = 'open'; ready(r); } }
        else if (m.k === 'reset') { if (acked) { acked = false; r.state = 'knocking'; lost(r); } hello(); }
        else if (m.k === 'msg' && acked) got(r, m.d);
      };
    });
    r.isOpen = () => acked && !!r.bus && r.bus.up;
    r.send = (o) => { r.bus.publish(base + '/h', { f: id, k: 'msg', d: o }); };
    r.park = () => { if (acked && r.bus) r.bus.publish(base + '/h', { f: id, k: 'close' }); acked = false; r.parked = true; r.state = 'standby'; };
    r.redial = () => {
      r.parked = false;
      if (acked && !r.isOpen()) acked = false;
      if (acked) return;
      if (Date.now() - openSentAt > 3000) { tryIdx++; hello(); }
    };
    r.destroy = () => { if (acked && r.bus) r.bus.publish(base + '/h', { f: id, k: 'close' }); for (const b of buses) b.close(); };
    routes.push(r);
  }

  // --- direct route
  if (useDirect) {
    let peer = null, dc = null, dialAt = 0, peerAt = 0;
    const r = { kind: 'direct', state: 'starting', parked: false };
    const newPeer = () => {
      try { peer && peer.destroy(); } catch (e) {}
      dc = null; peerAt = Date.now(); r.state = 'finding the matchmaker';
      peer = new Peer(peerOptions());
      const mine = peer;
      peer.on('open', () => { if (mine === peer && !r.parked) dial(); });
      peer.on('error', (e) => { if (mine === peer && e.type === 'peer-unavailable') { dc = null; r.state = 'no TV with that code'; } });
    };
    const dial = () => {
      if (closed || r.parked || !peer || peer.destroyed || !peer.open) return;
      dialAt = Date.now(); r.state = 'dialing the TV';
      const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      dc = c;
      c.on('open', () => { if (dc !== c) return; if (r.parked || (active && active !== r)) { try { c.close(); } catch (e) {} dc = null; return; } r.state = 'open'; ready(r); });
      c.on('data', (d) => { if (dc === c) got(r, d); });
      c.on('close', () => { if (dc === c) { dc = null; r.state = 'closed'; lost(r); } });
      c.on('error', () => { if (dc === c) { dc = null; r.state = 'failed'; lost(r); } });
    };
    r.isOpen = () => !!(dc && dc.open);
    r.send = (o) => { try { dc.send(o); } catch (e) {} };
    r.park = () => { r.parked = true; r.state = 'standby'; if (dc) { try { dc.close(); } catch (e) {} dc = null; } };
    r.redial = () => {
      r.parked = false;
      const now = Date.now();
      if (dc && dc.open) return;
      if (dc && now - dialAt < 8000) return; // still dialing
      if (dc) { try { dc.close(); } catch (e) {} dc = null; r.state = 'blocked by the network'; }
      if (!peer || peer.destroyed) return newPeer();
      if (peer.disconnected) { try { peer.reconnect(); } catch (e) { newPeer(); } return; }
      if (peer.open) { if (now - dialAt > 6000) dial(); } else if (now - peerAt > 10000) newPeer();
    };
    r.destroy = () => { try { peer && peer.destroy(); } catch (e) {} };
    routes.push(r);
    newPeer();
  }

  const beat = () => {
    if (closed) return;
    if (active) {
      if (!active.isOpen() || Date.now() - lastMsg > STALE_MS) { const r = active; if (r.kind === 'relay') r.park(); lost(r); }
      else active.send({ type: 'ping' });
      return;
    }
    for (const r of routes) r.redial();
    if (Date.now() - raceStart > 7000 && !routes.some((r) => r.isOpen())) status('noroom');
  };
  const timer = setInterval(beat, HEARTBEAT_MS);
  const onVis = () => { if (!document.hidden) beat(); };
  document.addEventListener('visibilitychange', onVis);
  status('connecting');
  setTimeout(beat, 300);

  return {
    send(o) { if (active && active.isOpen()) active.send(o); },
    isOpen: () => !!(active && active.isOpen()),
    via: () => (active ? active.kind : ''),
    info: () => routes.map((r) => `${r.kind}: ${r === active ? 'in use' : r.state}`).join('  |  '),
    close() { closed = true; clearInterval(timer); clearTimeout(chooseTimer); document.removeEventListener('visibilitychange', onVis); for (const r of routes) r.destroy(); },
  };
}

// ------------------------------------------------------------------ a screen that only watches
// The watcher asks the TV over the normal link (joinRoom) and gives it this peer's id. The TV then calls it with a
// live stream of its own canvas and sound. cb: { onId(id), onStream(stream), onEnd(), onFail(why) }
export function watchPeer(cb) {
  if (LOCAL || typeof Peer === 'undefined') { setTimeout(() => cb.onFail && cb.onFail('local'), 0); return { close() {} }; }
  let dead = false, peer = null;
  const start = () => {
    if (dead) return;
    peer = new Peer(peerOptions());
    const mine = peer;
    peer.on('open', (id) => { if (mine === peer) cb.onId(id); });
    peer.on('call', (call) => {
      call.answer(); // nothing to send back: this screen only watches
      call.on('stream', (st) => cb.onStream(st));
      call.on('close', () => cb.onEnd && cb.onEnd());
      call.on('error', () => cb.onEnd && cb.onEnd());
    });
    peer.on('disconnected', () => { if (!dead && mine === peer) setTimeout(() => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) {} }, 1500); });
    peer.on('error', (e) => { if (!dead && mine === peer && peer.destroyed) setTimeout(start, 2500); });
  };
  start();
  return { close() { dead = true; try { peer && peer.destroy(); } catch (e) {} } };
}

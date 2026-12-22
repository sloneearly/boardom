// AI playtest bench: runs inside every phone page (added by bench/playtest.py, never shipped to players).
// It reads what the phone shows, lists what can be tapped, and puts a dark or "other app" screen over the
// phone when a player locks it or switches apps. It never changes the game.
(() => {
  if (window.__bench) return;
  const REALTIME = ['gp', 'pad', 'touch', 'ops', 'fp', 'fpmap', 'standoff', 'mash', 'tap', 'whack', 'pads', 'stack', 'steer', 'timing'];
  const WATCH = ['wait', 'big', 'connecting'];
  const vis = (e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05; };
  const slug = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'x';
  const txt = (e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
  let overlay = null, hiddenNow = false;

  // Every control the player could touch right now, each with a stable id made from its label.
  function controls() {
    const out = [], seen = {};
    const add = (e, kind, label, group, extra) => {
      let id = slug(label); if (seen[id] != null) { seen[id]++; id += '-' + seen[id]; } else seen[id] = 1;
      e.dataset && (e.dataset.bid = id);
      const r = e.getBoundingClientRect();
      out.push({ id, kind, label, group, disabled: !!e.disabled, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width), h: Math.round(r.height), ...(extra || {}) });
    };
    const main = document.getElementById('main');
    const scr = document.body.dataset.screen || '';
    const offer = document.getElementById('offer'), deals = document.getElementById('deals'), credits = document.getElementById('credits'), warm = document.getElementById('warm');
    if (overlay) return out; // a locked phone has nothing to tap but the lock screen
    if (credits && vis(credits)) { credits.querySelectorAll('button').forEach((b) => vis(b) && add(b, 'button', txt(b), 'credits')); return out; }
    if (offer && vis(offer)) offer.querySelectorAll('button').forEach((b) => vis(b) && add(b, 'button', 'offer ' + txt(b), 'offer'));
    if (deals && vis(deals)) deals.querySelectorAll('button').forEach((b) => vis(b) && add(b, 'button', txt(b), 'deals'));
    else if (main) {
      main.querySelectorAll('button, input, textarea, canvas, .hole, .pad').forEach((e) => {
        if (!vis(e)) return;
        const group = e.closest('.heckles') ? 'heckle' : e.closest('.shoutrow') ? 'shout' : 'main';
        if (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') return add(e, 'field', e.placeholder || e.getAttribute('aria-label') || 'text', group, { value: e.value, max: e.maxLength > 0 ? e.maxLength : null });
        if (e.tagName === 'CANVAS') {
          const c = e.className || '';
          if (/dicecv/.test(c) && (scr === 'dice' || scr === 'turn')) { const h = main.querySelector('h1'); if (!h || /TAP TO ROLL/i.test(h.textContent)) add(e, 'canvas', 'the die', 'main'); return; } // once it is rolling there is nothing to tap
          const p = window.__probe && window.__probe();
          if (p && (p.kind === 'gp' || p.kind === 'pad' || p.kind === 'touch' || p.kind === 'ops') && p.rb && !(p.ready || p.rdy)) { const r = e.getBoundingClientRect(), k = r.width / p.cw; out.push({ id: 'ready-on-pad', kind: 'canvas', label: 'READY (on the controller)', group: 'main', x: Math.round(r.left + (p.rb.x + p.rb.w / 2) * k), y: Math.round(r.top + (p.rb.y + p.rb.h / 2) * k) }); }
          return;
        }
        if (e.classList.contains('hole')) return; // whack-a-mole holes: the hands play those
        if (e.classList.contains('pad')) return add(e, 'button', e.getAttribute('aria-label') || 'pad', 'main');
        add(e, 'button', txt(e) || e.getAttribute('aria-label') || 'button', group);
      });
    }
    if (warm && vis(warm)) warm.querySelectorAll('button').forEach((b) => vis(b) && add(b, 'button', 'READY (practice bar)', 'warm'));
    const db = document.getElementById('dealsBtn'); if (db && vis(db)) add(db, 'button', db.textContent.trim() === 'CLOSE' ? 'CLOSE DEALS' : 'DEALS', 'deals');
    const pb = document.getElementById('pauseBtn'); if (pb && vis(pb)) add(pb, 'button', 'PAUSE', 'pause');
    const rb = document.getElementById('resumeBtn'); if (rb && vis(rb)) add(rb, 'button', 'RESUME', 'pause');
    return out;
  }
  // What the phone shows, as words. The pictures carry the rest.
  function screenText() {
    const parts = [];
    const hdr = document.getElementById('hdr'); if (hdr && vis(hdr)) parts.push('[top bar] ' + txt(hdr));
    const offer = document.getElementById('offer'); if (offer && vis(offer)) parts.push('[offer] ' + txt(offer));
    const deals = document.getElementById('deals'); if (deals && vis(deals)) parts.push('[back room] ' + txt(deals));
    const main = document.getElementById('main'); if (main) parts.push(txt(main));
    const warm = document.getElementById('warm'); if (warm && vis(warm)) parts.push('[practice bar] ' + txt(warm));
    const toast = document.getElementById('toast'); if (toast && vis(toast)) parts.push('[message] ' + txt(toast));
    const paused = document.getElementById('paused'); if (paused && vis(paused)) parts.push('[PAUSED]');
    const tl = document.getElementById('tleft'); if (tl && tl.textContent) parts.push('[timer] ' + tl.textContent);
    return parts.join('\n').slice(0, 900);
  }
  function sig() {
    const scr = document.body.dataset.screen || '';
    const cs = controls();
    const main = cs.filter((c) => c.group !== 'heckle' && c.group !== 'shout' && c.group !== 'pause' && c.label !== 'DEALS' && !/who made this|change blob|change outfit|different code/i.test(c.label) && !c.disabled);
    const offer = cs.some((c) => c.group === 'offer'), dealsOpen = cs.some((c) => c.group === 'deals' && c.label !== 'DEALS');
    const tl = document.getElementById('tleft');
    const p = window.__probe ? window.__probe() : null;
    const text = screenText();
    return {
      screen: scr, realtime: REALTIME.includes(scr), watch: WATCH.includes(scr) && !offer && !dealsOpen,
      needs: !!overlay ? false : (offer || dealsOpen || (!REALTIME.includes(scr) && !WATCH.includes(scr) && main.length > 0) || cs.some((c) => c.id === 'ready-on-pad') || cs.some((c) => c.group === 'warm')),
      key: scr + '|' + text.replace(/\[timer\][^\n]*/g, '').replace(/\d+s\b/g, '').slice(0, 400) + '|' + main.map((c) => c.id).join(','),
      text, controls: cs, timer: tl ? tl.textContent : '', probe: p, overlay, hidden: hiddenNow,
    };
  }
  // Locking the phone or switching apps: the page goes "hidden" the way a real phone's browser does.
  function setHidden(h) {
    hiddenNow = h;
    try { Object.defineProperty(document, 'hidden', { configurable: true, get: () => hiddenNow }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (hiddenNow ? 'hidden' : 'visible') }); } catch (e) {}
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event(h ? 'blur' : 'focus'));
  }
  function cover(kind) {
    let el = document.getElementById('__benchcover');
    if (!kind) { if (el) el.remove(); overlay = null; setHidden(false); return; }
    if (!el) { el = document.createElement('div'); el.id = '__benchcover'; document.body.append(el); }
    overlay = kind;
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;font:16px system-ui,sans-serif;text-align:center;padding:24px;';
    if (kind === 'dark') { el.style.background = '#000'; el.style.color = '#444'; el.innerHTML = '<div style="font-size:54px;color:#777">' + new Date().toTimeString().slice(0, 5) + '</div><div>Phone locked</div>'; }
    else { el.style.background = '#e9ebee'; el.style.color = '#1c1e21'; el.innerHTML = '<div style="background:#3b5998;color:#fff;width:100%;padding:12px;font-weight:700;position:absolute;top:0;left:0">Social feed</div><div style="margin-top:40px">Aunt Carol shared a photo.<br><br>Neighbor Jim: "Garage sale Saturday!"<br><br>(another app is open)</div>'; }
    setHidden(true);
  }
  window.__bench = { sig, controls, cover, text: screenText };
})();

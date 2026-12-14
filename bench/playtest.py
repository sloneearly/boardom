#!/usr/bin/env python3
"""BOARDOM AI playtest bench.

Eight AI players sit at one table and play a whole show on real phone pages, with the TV running the
real game. They see their phone and the TV, hear what the host and the others say, talk to each other,
and write a report at the end. You watch it all on a dashboard in your browser and can change how they
play while they play.

    python bench/playtest.py                          opens the dashboard, pick settings, press START
    python bench/playtest.py --backend api --start    starts right away with the AI players on the API
    python bench/playtest.py --lineup stress --turns 5 --backend scripted --start

See bench/README.md for setup, and dev/PLAYTESTERS.md for who the players are.
"""
import argparse, asyncio, copy, datetime, json, pathlib, random, re, sys, time, traceback, webbrowser

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import personas as PS                                   # noqa: E402
from brains import make_brain, extract_json, BENCH_RULES  # noqa: E402
from web import serve_game, Dashboard                    # noqa: E402

try:
    from playwright.async_api import async_playwright
except ImportError:
    sys.exit('This needs Playwright:  pip install playwright  and then  python -m playwright install chromium')

SETTINGS_FILE = HERE / 'settings.json'
DEFAULTS = {
    'lineup': 'full',           # a key of personas.LINEUPS, or a list of persona keys
    'backend': 'scripted',      # api | cli | scripted
    'model': 'claude-sonnet-5-5',
    'turns': 5,                 # 5 QUICK, 10 NORMAL, 15 LONG. The VIP's phone only offers this one
    'accuracy': 'accurate',     # accurate: the game freezes while anyone is thinking. hybrid: only for decisions. smooth: never
    'rt_beat': 5.0,             # game seconds between intent check-ins during a real-time minigame
    'watch_gap': 20.0,          # real seconds between "just watching" beats for one player (shorter for chatty ones)
    'bots': 'fill',             # fill the empty seats up to 8 with the game's bots, or a number, or 'none'
    'type_code': True,          # players read the room code off the TV and type it in themselves
    'interruptions': True,      # phones fall asleep, notifications, a dropped phone
    'sleep_after': 45.0,        # game seconds a phone can be ignored before it goes dark
    'notify_every': 240.0,      # about how often a notification pops up for players who get them
    'tv_fps': 6, 'phone_fps': 2,
    'headed': False,            # also show the real browser windows
    'story_len': 24,            # how many lines of their own memory each player gets with a beat
    'chrome': '',               # path to Chrome, if Playwright's own browser is not installed
    'coming_back': False,       # each player gets their own report from the last show: their second night
    'personas': PS.defaults(),
}
START_LABEL = {5: 'QUICK', 10: 'NORMAL', 15: 'LONG'}
RT_SKIP_BEAT = {'timing'}       # over in two seconds: the hands do it, the player hears about it afterwards


def load_settings():
    s = copy.deepcopy(DEFAULTS)
    if SETTINGS_FILE.exists():
        try:
            saved = json.loads(SETTINGS_FILE.read_text())
            for k, v in saved.items():
                if k == 'personas':
                    for pk, pv in v.items():
                        if pk in s['personas']:
                            s['personas'][pk].update(pv)
                elif k in s:
                    s[k] = v
        except Exception:
            pass
    return s


def mmss(sec):
    sec = max(0, int(sec)); return f'{sec // 60}:{sec % 60:02d}'


class Seat:
    def __init__(self, key, idx, knobs):
        p = PS.PERSONAS[key]
        self.key, self.idx, self.knobs = key, idx, knobs
        self.name, self.full, self.color = p['short'], p['name'], p['color']
        self.helper_key = p['helper']
        self.hint = p.get('hint', p['short'])  # the name the character sheet says they type (the scripted backend uses it)
        self.slot = f'b{idx}_'
        self.page = None
        self.pid = None
        self.game_name = ''
        self.busy = False
        self.status = 'waiting'
        self.answered = None          # the phone screen key last answered
        self.answered_at = 0.0
        self.reasks = 0
        self.last_rt = -1e9           # game time of the last real-time beat
        self.rt_screen = None
        self.last_watch = 0.0
        self.heard_cursor = 0         # index into the table timeline
        self.ev_cursor = 0            # TV event number
        self.look = 'phone'
        self.unlooked_since = None
        self.overlay = None
        self.notice = None            # a pending notification on the phone
        self.help_req = None          # someone asked this seat for help
        self.story, self.log, self.flags, self.moods = [], [], [], []
        self.stats = {'beats': 0, 'taps': 0, 'says': 0, 'calls': 0, 'in': 0, 'out': 0, 'secs': 0.0, 'errors': 0}
        self.last_say = self.last_think = self.intent = ''
        self.asked_once = False
        self.sig = {}
        self.round_check_due = False
        self.report = None
        self.joined_at = None
        self.landscape = False

    @property
    def model(self):
        return self.knobs.get('model') or ''

    def wrong_now(self, round_no):
        return min(0.6, self.knobs['wrong'] + self.knobs.get('wrong_ramp', 0) * max(0, round_no - 1))

    def public(self):
        return {'key': self.key, 'name': self.name, 'full': self.full, 'color': self.color, 'game_name': self.game_name, 'pid': self.pid,
                'status': self.status, 'look': self.look, 'say': self.last_say, 'think': self.last_think, 'intent': self.intent,
                'screen': self.sig.get('screen', ''), 'overlay': self.overlay, 'flags': len(self.flags), 'moods': self.moods[-30:],
                'stats': self.stats, 'knobs': self.knobs, 'report': bool(self.report), 'story': self.story[-8:], 'notice': self.notice,
                'flag_list': self.flags[-6:], 'idx': self.idx}


class Bench:
    def __init__(self, settings, port):
        self.S = settings
        self.port = port
        self.dash = Dashboard(HERE / 'dashboard.html', HERE / 'runs')
        self.dash.state_fn = self.public_state
        self.mode = 'setup'
        self.seats = []
        self.timeline = []            # everything said out loud or shown: {n, t, who, color, text, kind}
        self.bench_notes = []         # what the bench itself saw: page errors, stuck screens
        self.snap = {}
        self.run_dir = None
        self.task = None
        self.minigames = []
        self.freeze_n = 0
        self.freeze_reasons = {}
        self.frozen_since = None
        self.frozen_total = 0.0
        self.t0 = None
        self.fz_lock = asyncio.Lock()
        self.manual_freeze = False
        self.last_say_id = None
        self.last_turn = 0
        self.ended_at = None
        self.final = None
        self.beat_n = 0
        self.ctx = self.tv = self.pw = self.browser = None
        self.brain = None
        self.stop_flag = False
        self.started_show = False
        self.join_ok = 0
        self.vip_ready_at = None
        r = self.dash.routes
        r.update({'start': self.api_start, 'stop': self.api_stop, 'settings': self.api_settings, 'freeze': self.api_freeze,
                  'world': self.api_world, 'whisper': self.api_whisper, 'nudge': self.api_nudge, 'admin': self.api_admin, 'reset_settings': self.api_reset})

    # ------------------------------------------------------------------ clock
    def game_now(self):
        if self.t0 is None:
            return 0.0
        n = time.time() - self.t0 - self.frozen_total
        if self.frozen_since is not None:
            n -= time.time() - self.frozen_since
        return n

    async def freeze(self, why):
        async with self.fz_lock:
            self.freeze_reasons[why] = self.freeze_reasons.get(why, 0) + 1
            self.freeze_n += 1
            if self.freeze_n == 1 and self.ctx:
                for pad in (30, 150, 600):  # Playwright takes seconds here. A little ahead, so it never asks for the past
                    try:
                        t = await self.tv.evaluate('Date.now()')
                        await self.ctx.clock.pause_at((int(t) + pad) / 1000)
                        break
                    except Exception as e:
                        if pad == 600:
                            self.note('freeze failed: ' + str(e)[:120])
                self.frozen_since = time.time()
                self.push_snap()

    async def unfreeze(self, why):
        async with self.fz_lock:
            if self.freeze_reasons.get(why):
                self.freeze_reasons[why] -= 1
                if not self.freeze_reasons[why]:
                    del self.freeze_reasons[why]
            self.freeze_n = max(0, self.freeze_n - 1)
            if self.freeze_n == 0 and self.frozen_since is not None:
                try:
                    await self.ctx.clock.resume()
                except Exception as e:
                    self.note('resume failed: ' + str(e)[:120])
                self.frozen_total += time.time() - self.frozen_since
                self.frozen_since = None
                self.push_snap()

    async def sleep_game(self, secs):
        """Waits for this many seconds of game time. Time frozen for other players does not count."""
        end = self.game_now() + secs
        while self.game_now() < end and not self.stop_flag:
            await asyncio.sleep(0.05)

    # ------------------------------------------------------------------ dashboard state
    def public_state(self):
        return {'mode': self.mode, 'settings': self.S, 'lineups': PS.LINEUPS, 'lineup_notes': PS.LINEUP_NOTES,
                'personas': {k: {'name': v['name'], 'short': v['short'], 'color': v['color']} for k, v in PS.PERSONAS.items()},
                'knobs': PS.KNOBS, 'seats': [s.public() for s in self.seats], 'timeline': self.timeline[-120:],
                'flags': self.all_flags(), 'snap': self.snap_public(), 'notes': self.bench_notes[-60:], 'minigames': self.minigames,
                'run': self.run_dir.name if self.run_dir else None}

    def snap_public(self):
        s = self.snap or {}
        return {'phase': s.get('phase'), 'turn': s.get('turn'), 'maxTurns': s.get('maxTurns'), 'mg': s.get('mg'), 'players': s.get('players', []),
                'frozen': self.freeze_n > 0, 'why': sorted(self.freeze_reasons), 'manual': self.manual_freeze, 'clock': mmss(self.game_now()), 'say': s.get('say'), 'code': s.get('code')}

    def push_snap(self):
        self.dash.push('snap', {'snap': self.snap_public(), 'seats': [x.public() for x in self.seats], 'mode': self.mode})

    def all_flags(self):
        out = []
        for s in self.seats:
            for f in s.flags:
                out.append({**f, 'seat': s.name, 'color': s.color})
        return sorted(out, key=lambda f: f.get('t', 0))

    def note(self, text):
        n = {'t': round(self.game_now(), 1), 'clock': mmss(self.game_now()), 'text': text}
        self.bench_notes.append(n)
        self.dash.push('note', n)
        print('[bench]', text, flush=True)

    def say_out_loud(self, who, text, color='#fff', kind='talk', to=None):
        item = {'n': len(self.timeline), 't': round(self.game_now(), 1), 'clock': mmss(self.game_now()), 'who': who, 'color': color, 'text': text, 'kind': kind, 'to': to}
        self.timeline.append(item)
        self.dash.push('talk', item)
        if self.run_dir:
            with open(self.run_dir / 'talk.jsonl', 'a', encoding='utf-8') as f:
                f.write(json.dumps(item) + '\n')

    # ------------------------------------------------------------------ API from the dashboard
    async def api_start(self, body):
        if self.mode == 'running':
            return {'error': 'A show is already running.'}
        if body.get('settings'):
            await self.api_settings(body['settings'])
        self.task = asyncio.create_task(self.run_show())
        return {'ok': True}

    async def api_stop(self, body):
        if self.mode != 'running':
            return {'error': 'No show is running.'}
        self.note('Stopped from the dashboard. Collecting reports.')
        self.stop_flag = True
        return {'ok': True}

    async def api_settings(self, body):
        for k, v in (body or {}).items():
            if k == 'personas':
                for pk, pv in v.items():
                    if pk in self.S['personas']:
                        for kk, vv in pv.items():
                            if kk in PS.KNOBS or kk in ('think_min', 'think_max'):
                                vv = float(vv)
                            self.S['personas'][pk][kk] = vv
            elif k in DEFAULTS:
                if isinstance(DEFAULTS[k], bool):
                    v = bool(v)
                elif isinstance(DEFAULTS[k], (int, float)) and not isinstance(v, (list, dict)) and k != 'bots':
                    v = type(DEFAULTS[k])(float(v))
                self.S[k] = v
        try:
            SETTINGS_FILE.write_text(json.dumps(self.S, indent=1))
        except Exception:
            pass
        for s in self.seats:
            s.knobs = self.S['personas'][s.key]
            asyncio.create_task(self.push_plan(s))
        self.dash.push('settings', self.S)
        return {'ok': True, 'settings': self.S}

    async def api_reset(self, body):
        self.S = copy.deepcopy(DEFAULTS)
        try:
            SETTINGS_FILE.unlink()
        except Exception:
            pass
        self.dash.push('settings', self.S)
        return {'ok': True, 'settings': self.S}

    async def api_freeze(self, body):
        on = bool(body.get('on'))
        if on and not self.manual_freeze:
            self.manual_freeze = True; await self.freeze('you')
        elif not on and self.manual_freeze:
            self.manual_freeze = False; await self.unfreeze('you')
        return {'ok': True}

    def seat_by(self, name):
        name = (name or '').strip().lower()
        for s in self.seats:
            if name in (s.key, s.name.lower(), s.full.lower(), (s.game_name or '').lower()):
                return s
        for s in self.seats:
            if name and (name in s.full.lower() or (s.game_name and name in s.game_name.lower())):
                return s
        return None

    async def api_whisper(self, body):
        s = self.seat_by(body.get('seat'))
        text = (body.get('text') or '').strip()[:300]
        if not text:
            return {'error': 'Nothing to say.'}
        if s:
            self.say_out_loud('Slone', text, '#ffe08a', 'whisper', to=s.name)
            s.last_watch = 0
        else:
            self.say_out_loud('Slone', text, '#ffe08a', 'host')
            for x in self.seats:
                x.last_watch = 0
        return {'ok': True}

    async def api_nudge(self, body):
        s = self.seat_by(body.get('seat'))
        act = body.get('action')
        if not s or not s.page:
            return {'error': 'No such player.'}
        if act in ('lock', 'unlock', 'rotate', 'refresh'):
            await self.phone_action(s, act, by='Slone')
        elif act == 'notify':
            self.give_notice(s)
        elif act == 'drop':
            await self.phone_action(s, 'lock', by='Slone'); self.say_out_loud('(table)', f"{s.name}'s phone hits the floor.", '#9a8ab8', 'event')
        elif act == 'bot':
            if s.pid:
                await self.tv.evaluate(f"window.__admin({{cmd:'bot', pid:'{s.pid}', on:{'true' if body.get('on') else 'false'}}})")
        elif act == 'look_away':
            s.look = 'away'
        return {'ok': True}

    async def api_world(self, body):
        """Where everyone is in the minigame on right now, as the TV sees it, plus each player's hands."""
        if not self.tv:
            return {}
        w = await self.tv.evaluate('window.__benchTV.world()')
        hands = {}
        for s in self.seats:
            try: hands[s.key] = await s.page.evaluate('window.__hands && window.__hands.get()')
            except Exception: pass
        return {'world': w, 'hands': hands, 'pids': {s.key: s.pid for s in self.seats}}

    async def api_admin(self, body):
        cmd = body.get('cmd')
        allowed = {'skipwait', 'say', 'mgnow', 'endgame', 'skipstep', 'undo', 'redo'}
        if cmd not in allowed or not self.tv:
            return {'error': 'Not allowed.'}
        m = {k: v for k, v in body.items() if k in ('cmd', 'text', 'id')}
        await self.tv.evaluate('(m) => window.__admin(m)', m)
        self.note(f'Admin: {cmd} {m.get("id") or m.get("text") or ""}'.strip())
        return {'ok': True}

    # ------------------------------------------------------------------ the show
    async def run_show(self):
        self.mode = 'running'; self.stop_flag = False
        self.timeline, self.bench_notes, self.snap = [], [], {}
        self.freeze_n, self.freeze_reasons, self.frozen_since, self.frozen_total = 0, {}, None, 0.0
        self.manual_freeze = False; self.started_show = False; self.ended_at = None; self.final = None; self.last_turn = 0; self.beat_n = 0; self.vip_ready_at = None
        stamp = datetime.datetime.now().strftime('%Y-%m-%d_%H%M%S')
        self.run_dir = HERE / 'runs' / stamp
        (self.run_dir / 'beats').mkdir(parents=True, exist_ok=True)
        (self.run_dir / 'settings.json').write_text(json.dumps(self.S, indent=1))
        lineup = self.S['lineup']
        keys = PS.LINEUPS.get(lineup, lineup) if isinstance(lineup, str) else lineup
        keys = [k for k in keys if k in PS.PERSONAS and self.S['personas'][k].get('enabled', True)]
        self.seats = [Seat(k, i, self.S['personas'][k]) for i, k in enumerate(keys)]
        if self.S.get('coming_back'):
            for s in self.seats:
                old = sorted((HERE / 'runs').glob(f'*/report-{s.key}.md'), key=lambda f: f.parent.name)
                old = [f for f in old if f.parent != self.run_dir]
                if old:
                    s.story.append('COMING BACK. This is your second night with this game. Your own report from last time:\n' + old[-1].read_text(encoding='utf-8')[:5000])
                    self.note(f'{s.name} is coming back with their report from {old[-1].parent.name}.')
        try:
            self.brain = make_brain(self.S['backend'], self.S['model'], self.run_dir)
        except Exception as e:
            self.note(str(e)); self.mode = 'setup'; self.push_snap(); return
        self.note(f'Show starting: {len(self.seats)} players, backend {self.brain.name}' + (f', model {self.S["model"]}' if self.brain.name != 'scripted' else '') + f', accuracy {self.S["accuracy"]}.')
        game_port = serve_game(ROOT)
        base = f'http://127.0.0.1:{game_port}'
        try:
            async with async_playwright() as pw:
                self.pw = pw
                args = ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']
                kw = {'headless': not self.S['headed'], 'args': args}
                if self.S.get('chrome'):
                    kw['executable_path'] = self.S['chrome']
                try:
                    self.browser = await pw.chromium.launch(**kw)
                except Exception:
                    self.browser = await pw.chromium.launch(channel='chrome', **kw)
                self.ctx = await self.browser.new_context(viewport={'width': 1280, 'height': 720})
                await self.ctx.clock.install()
                self.tv = await self.ctx.new_page()
                self.tv.on('pageerror', lambda e: self.note('TV page error: ' + str(e)[:200]))
                await self.tv.add_init_script(path=str(HERE / 'tvhook.js'))
                await self.tv.goto(f'{base}/tv/?local=1&fresh=1&nomenu=1')
                await self.tv.wait_for_function('window.__state && window.__state() && window.__benchTV', timeout=60000)
                self.t0 = time.time()
                try:
                    self.minigames = await self.tv.evaluate("import('/js/minigames.js?v=' + ([...document.scripts].map(s => s.src).join(' ').match(/v=(\\d+)/) || [])[1]).then(m => m.MINIGAMES.map(g => ({id: g.id, name: g.name})))")
                except Exception:
                    self.minigames = []
                for s in self.seats:
                    await self.open_phone(s, base)
                self.push_snap()
                tasks = [asyncio.create_task(self.poll_loop()), asyncio.create_task(self.frame_loop())]
                while not self.stop_flag:
                    await asyncio.sleep(0.5)
                    if self.ended_at and time.time() - self.ended_at > 8:
                        break
                for t in tasks:
                    t.cancel()
                while self.freeze_n:
                    await self.unfreeze(next(iter(self.freeze_reasons), 'x'))
                await self.collect_reports()
                await self.browser.close()
        except Exception as e:
            self.note('The show crashed: ' + str(e)[:300])
            traceback.print_exc()
        self.mode = 'reports'
        self.push_snap()
        self.dash.push('reports', {'run': self.run_dir.name, 'seats': [s.key for s in self.seats]})

    async def open_phone(self, s, base):
        pg = await self.ctx.new_page()
        await pg.set_viewport_size({'width': 340, 'height': 740} if s.key == 'is-it-my-turn-doris' else {'width': 390, 'height': 844})  # Doris has big text: fewer CSS pixels on the same glass
        await pg.add_init_script(path=str(HERE / 'probe.js'))
        await pg.add_init_script(path=str(HERE / 'hands.js'))
        pg.on('pageerror', lambda e, n=s.name: self.note(f'{n} phone page error: ' + str(e)[:200]))
        await pg.goto(f'{base}/?local=1&bench=1&slot={s.slot}')
        try:
            await pg.wait_for_selector('input.code', timeout=30000)
            if self.S['type_code']:
                await pg.fill('input.code', '')
        except Exception:
            pass
        s.page = pg
        await self.push_plan(s, on=True)

    # ------------------------------------------------------------------ the loop that watches everything
    async def poll_loop(self):
        last_push = 0
        while not self.stop_flag:
            try:
                await self.poll_once()
            except Exception as e:
                if 'closed' not in str(e).lower():
                    self.note('poll: ' + str(e)[:200]); traceback.print_exc()
            if time.time() - last_push > 0.6:
                last_push = time.time(); self.push_snap()
            await asyncio.sleep(0.25)

    async def poll_once(self):
        snap = await self.tv.evaluate('window.__benchTV.snap()')
        if not snap:
            return
        prev = self.snap
        self.snap = snap
        # what the host says goes on the timeline the moment it changes
        if snap.get('sayId') != self.last_say_id:
            self.last_say_id = snap.get('sayId')
            if snap.get('say'):
                who = {'hosto': 'Hosto Mosto', 'carl': 'Catering Carl', 'zim': 'Zimblort', 'tax': 'The Tax Ghost'}.get(snap.get('sayWho'), snap.get('sayWho') or 'Host')
                self.say_out_loud(who, snap['say'], '#c9a0ff', 'host')
        if prev.get('phase') != snap.get('phase'):
            self.say_out_loud('(TV)', f"{(snap.get('phase') or '').upper()}" + (f": {snap['mg'].get('name') or snap['mg'].get('id')}" if snap.get('mg') and snap.get('phase', '').startswith('mg') else ''), '#6a5a8a', 'phase')
        # shouts and heckles that showed up on the TV
        evs = await self.tv.evaluate('(n) => window.__benchTV.drain(n)', getattr(self, 'ev_seen', 0))
        names = {p['id']: p['name'] for p in snap.get('players', [])}
        for e in evs:
            self.ev_seen = max(getattr(self, 'ev_seen', 0), e['n'])
            if e['kind'] == 'heckle':
                self.say_out_loud(f"(TV) {names.get(e['pid'], '?')}", e.get('text') or '', '#7fd1c8', 'shout')
        self.events = (getattr(self, 'events', []) + evs)[-800:]
        # a new round: everybody gets asked how they feel
        turn = snap.get('turn') or 0
        if turn > self.last_turn and self.last_turn >= 1:
            for s in self.seats:
                s.round_check_due = True
        self.last_turn = max(self.last_turn, turn)
        if snap.get('phase') == 'end' and not self.ended_at:
            self.ended_at = time.time()
            self.final = copy.deepcopy(snap)  # the standings as the show ended (the VIP may start another one after)
            for s in self.seats:
                s.round_check_due = True
            self.note('The show reached the end screen.')
        # each phone
        sigs = await asyncio.gather(*[self.read_phone(s) for s in self.seats])
        for s, sig in zip(self.seats, sigs):
            if sig is not None:
                s.sig = sig
        await self.ensure_pids()
        await self.lobby_duties()
        await self.update_leader()
        if self.freeze_n and not self.freeze_reasons.keys() - {'you'} and self.manual_freeze:
            return  # frozen by Slone: nobody acts
        for s in self.seats:
            if not s.busy:
                self.schedule(s)
        self.interruptions()

    async def read_phone(self, s):
        try:
            return await s.page.evaluate('window.__bench && window.__bench.sig()')
        except Exception:
            return None

    async def ensure_pids(self):
        for s in self.seats:
            if s.pid:
                continue
            try:
                pid = await s.page.evaluate(f"(() => {{ for (const k of Object.keys(localStorage)) if (k.startsWith('boardom_{s.slot}pid_')) return localStorage.getItem(k); return null; }})()")
            except Exception:
                pid = None
            if pid and any(p['id'] == pid for p in self.snap.get('players', [])):
                s.pid = pid
                s.game_name = next(p['name'] for p in self.snap['players'] if p['id'] == pid)
                s.joined_at = self.game_now()
                self.say_out_loud('(table)', f'{s.name} joined as {s.game_name}.', '#9a8ab8', 'event')
                await self.push_plan(s)

    async def lobby_duties(self):
        """Bots into the empty seats once everyone is dressed, and the VIP gets the start button."""
        snap = self.snap
        if snap.get('phase') != 'lobby' or self.started_show:
            if snap.get('phase') not in (None, 'lobby'):
                self.started_show = True
            return
        dressed = all(s.pid and s.sig.get('screen') in ('wait', 'vip') for s in self.seats)
        if not dressed:
            return
        n = len(snap.get('players', []))
        want = 8 if self.S['bots'] == 'fill' else (0 if self.S['bots'] in ('none', 0, '0') else min(8, len(self.seats) + int(self.S['bots'])))
        if n < want:
            for _ in range(want - n):
                await self.tv.evaluate("window.__admin({cmd:'addbot'})")
            self.note(f'Added {want - n} bots to fill the room.')
            return
        if self.vip_ready_at is None:
            self.vip_ready_at = time.time()
            self.say_out_loud('Slone', f"Everybody's in. VIP, start a {START_LABEL.get(int(self.S['turns']), 'QUICK')} game!", '#ffe08a', 'host')
        elif time.time() - self.vip_ready_at > 120:
            self.note('The VIP never started. Starting from the admin side.')
            await self.tv.evaluate(f"window.__admin({{cmd:'start', turns:{int(self.S['turns'])}}})")
            self.started_show = True

    async def update_leader(self):
        ps = [p for p in self.snap.get('players', [])]
        if not ps:
            return
        lead = sorted(ps, key=lambda p: (p.get('place') or 9))[0]['id']
        if lead != getattr(self, 'leader', None):
            self.leader = lead
            for s in self.seats:
                if s.page:
                    try: await s.page.evaluate('(l) => window.__hands && window.__hands.plan({leader: l})', lead)
                    except Exception: pass

    def visible_controls(self, s):
        cs = list(s.sig.get('controls') or [])
        # the VIP only gets the game length Slone picked, and only once the room is full
        if s.sig.get('screen') == 'vip':
            want = START_LABEL.get(int(self.S['turns']), 'QUICK')
            ok = self.vip_ready_at is not None
            cs = [c for c in cs if not re.match(r'(QUICK|NORMAL|LONG)\b', c['label'], re.I) or (ok and c['label'].upper().startswith(want))]
            cs = [c for c in cs if not re.match(r'[+-] BOT', c['label'])]
        if s.overlay:
            cs = [{'id': 'unlock' if s.overlay == 'dark' else 'back-to-game', 'kind': 'phone', 'label': 'Unlock the phone' if s.overlay == 'dark' else 'Go back to the game', 'group': 'phone'}]
        if s.notice and not s.overlay:
            cs.append({'id': 'notification', 'kind': 'phone', 'label': 'Notification: ' + s.notice, 'group': 'phone'})
        return cs

    def schedule(self, s):
        """Decides whether this player needs a beat right now, and what kind."""
        sig, acc, now_g = s.sig, self.S['accuracy'], self.game_now()
        if not sig:
            return
        if self.ended_at:  # the show is over: only the last round check, then the reports
            if s.round_check_due:
                s.round_check_due = False
                return self.spawn(s, 'ROUND CHECK', freeze=False)
            return
        scr = sig.get('screen', '')
        # 1. someone asked them for help
        if s.help_req:
            return self.spawn(s, 'HELP', freeze=acc != 'smooth')
        # 2. one seat joins at a time, in lineup order, so the first one in is the VIP
        if scr == 'join':
            ahead = [x for x in self.seats if x.idx < s.idx and not x.pid]
            if ahead or (s.answered == sig['key'] and time.time() - s.answered_at < 12):
                return
            return self.spawn(s, 'DECISION', freeze=False)
        # 3. a fast minigame on their phone: the hands play, the player checks in now and then
        if sig.get('realtime') and not s.overlay:
            if scr in RT_SKIP_BEAT:
                return
            first = s.rt_screen != scr
            if first or now_g - s.last_rt >= float(self.S['rt_beat']):
                s.rt_screen = scr; s.last_rt = now_g
                return self.spawn(s, 'REALTIME', freeze=(acc == 'accurate') or (first and acc == 'hybrid'))
            return
        s.rt_screen = None
        # 4. the phone is waiting on them
        cs = self.visible_controls(s)
        needs = sig.get('needs') and any(c['group'] in ('main', 'offer', 'deals', 'warm') and not c.get('disabled') for c in cs)
        if scr == 'vip' and self.vip_ready_at is None:
            needs = False
        if needs:
            if s.answered != sig['key']:
                s.reasks = 0
                return self.spawn(s, 'DECISION', freeze=acc != 'smooth')
            if s.reasks < 2 and self.game_now() - s.answered_at > 10:
                s.reasks += 1
                return self.spawn(s, 'DECISION', freeze=acc != 'smooth')
        # 5. round check
        if s.round_check_due and not self.freeze_n:
            s.round_check_due = False
            return self.spawn(s, 'ROUND CHECK', freeze=False)
        # 6. just watching: talk, heckle, look around
        if self.freeze_n or self.ended_at:
            return
        gap = float(self.S['watch_gap']) / (0.25 + float(s.knobs.get('chatty', 0.5)))
        new_talk = any(t['kind'] in ('talk', 'whisper', 'host') and t['who'] != s.name and t['n'] >= s.heard_cursor for t in self.timeline[-12:])
        mention = any(t['n'] >= s.heard_cursor and t['who'] != s.name and (s.name.lower() in t['text'].lower() or (s.game_name and s.game_name.lower() in t['text'].lower()) or t.get('to') == s.name) for t in self.timeline[-12:])
        since = time.time() - s.last_watch
        if s.overlay and since > 8:
            return self.spawn(s, 'WATCH', freeze=False)
        if (mention and since > 3) or (new_talk and since > gap) or since > gap * 3:
            if s.pid:
                return self.spawn(s, 'WATCH', freeze=False)

    def spawn(self, s, kind, freeze):
        s.busy = True
        s.status = 'thinking'
        if kind == 'WATCH':
            s.last_watch = time.time()
        asyncio.create_task(self.beat(s, kind, freeze))

    # ------------------------------------------------------------------ one beat
    async def beat(self, s, kind, freeze):
        frozen = False
        try:
            self.beat_n += 1
            n = self.beat_n
            sig = s.sig
            if freeze:
                await self.freeze(s.name); frozen = True
            if kind == 'HELP':
                req = s.help_req; s.help_req = None
                asker = req['seat']
                asig = await self.read_phone(asker) or {}
                images = [('YOUR PHONE:', await self.shot(s.page)), ('THE TV:', await self.shot(self.tv, tv=True)), (f"{asker.name.upper()}'S PHONE (they asked you for help):", await self.shot(asker.page))]
                hc = self.visible_controls(asker) if asig else []
                extra = (f'{asker.name} leans over and asks you: "{req["q"]}"\n{asker.name.upper()}\'S PHONE TEXT:\n{asig.get("text", "")}\n'
                         f'{asker.name.upper()}\'S CONTROLS:\n' + self.fmt_controls(hc) + f'\nHelp with {{"help": "{asker.name}", "tap": "id"}} or {{"help": "{asker.name}", "say": "..."}} in "do". You can also do things on your own phone.\n')
                beat = {'kind': 'HELP', 'help_controls': hc, 'asker': asker.name, 'screen': sig.get('screen'), 'controls': self.visible_controls(s)}
            else:
                images, extra, beat = [], '', {'kind': kind, 'controls': self.visible_controls(s), 'screen': sig.get('screen'), 'code': self.snap.get('code', 'TEST')}
                if kind not in ('ROUND CHECK',):
                    no_phone = kind == 'DECISION' and s.look in ('tv', 'away') and float(s.knobs.get('look_away', 0)) >= 0.4 and sig.get('screen') not in ('join',)
                    s.blind = no_phone
                    if not no_phone:
                        images.append(('YOUR PHONE:', await self.shot(s.page)))
                    else:
                        extra += 'You were looking at the TV, not your phone. Your phone just lit up. Look down with "look": "phone" if you want to see it.\n'
                        s.look = 'phone'
                    images.append(('THE TV:', await self.shot(self.tv, tv=True)))
            text = self.beat_text(s, kind, n, beat, extra)
            if self.S.get('save_images', True) and images:
                for i, (_, jpg) in enumerate(images):
                    (self.run_dir / 'beats' / f'{n:05d}-{s.key}-{i}.jpg').write_bytes(jpg)
            system = PS.agent_prompt(s.key) + BENCH_RULES
            t0 = time.time()
            self.dash.push('beat', {'seat': s.key, 'kind': kind, 'n': n, 'state': 'start'})
            try:
                raw, usage = await self.brain.act(s, system, text, images, beat)
            except Exception as e:
                s.stats['errors'] += 1
                self.note(f'{s.name}: the AI call failed: {str(e)[:200]}')
                raw, usage = '{}', {'in': 0, 'out': 0}
            dt = time.time() - t0
            s.stats['calls'] += 1; s.stats['in'] += usage.get('in', 0); s.stats['out'] += usage.get('out', 0); s.stats['secs'] += dt
            data = extract_json(raw) or {}
            if not data and raw and raw.strip() != '{}':
                data = {'think': raw.strip()[:300]}
            if frozen:
                await self.unfreeze(s.name); frozen = False
            s.stats['beats'] += 1
            with open(self.run_dir / 'beats.jsonl', 'a', encoding='utf-8') as f:
                f.write(json.dumps({'n': n, 'seat': s.key, 'kind': kind, 'clock': mmss(self.game_now()), 'screen': sig.get('screen'), 'text': text, 'reply': raw, 'secs': round(dt, 2)}) + '\n')
            if kind == 'ROUND CHECK':
                if 'fun' in data:
                    try:
                        m = {'fun': max(1, min(10, int(float(data.get('fun'))))), 'word': str(data.get('word', ''))[:20], 'why': str(data.get('why', ''))[:160], 'round': self.last_turn, 'clock': mmss(self.game_now())}
                        s.moods.append(m)
                        self.dash.push('mood', {'seat': s.key, **m})
                        s.log.append({'kind': kind, 'clock': m['clock'], 'mood': m})
                    except Exception:
                        pass
                return
            await self.apply(s, kind, n, data, sig)
        except Exception as e:
            if 'closed' not in str(e).lower():
                self.note(f'{s.name} beat failed: {str(e)[:200]}'); traceback.print_exc()
        finally:
            if frozen:
                await self.unfreeze(s.name)
            s.busy = False
            if s.status != 'away':
                s.status = 'waiting'
            self.dash.push('beat', {'seat': s.key, 'state': 'end'})

    def fmt_controls(self, cs):
        out = []
        for c in cs:
            tag = '' if c['group'] in ('main',) else f' [{c["group"]}]'
            extra = ''
            if c['kind'] == 'field':
                extra = f' (text field{", holds: " + repr(c["value"]) if c.get("value") else ""}{", max " + str(c["max"]) + " letters" if c.get("max") else ""})'
            out.append(f'- {c["id"]}: {c["label"]}{tag}{extra}{" (greyed out)" if c.get("disabled") else ""}')
        return '\n'.join(out) or '- (nothing you can tap)'

    def beat_text(self, s, kind, n, beat, extra):
        snap = self.snap
        heard = [t for t in self.timeline if t['n'] >= s.heard_cursor and t['who'] != s.name and (t.get('to') in (None, s.name))]
        s.heard_cursor = len(self.timeline)
        heard_lines = []
        for t in heard[-16:]:
            if t['kind'] == 'host':
                heard_lines.append(f'Slone (the party host, out loud): {t["text"]}' if t['who'] == 'Slone' else f'{t["who"]} (on the TV): {t["text"]}')
            elif t['kind'] == 'whisper':
                heard_lines.append(f'Slone (quietly, just to you): {t["text"]}')
            elif t['kind'] == 'shout':
                heard_lines.append(f'On the TV, {t["who"][5:]} shouted: {t["text"]}')
            elif t['kind'] in ('phase', 'event'):
                heard_lines.append(f'{t["text"]}' if t['kind'] == 'event' else f'(the TV switched to {t["text"]})')
            else:
                heard_lines.append(f'{t["who"]}{" (to " + t["to"] + ")" if t.get("to") else ""}: {t["text"]}')
        evs = [e for e in getattr(self, 'events', []) if e['n'] > s.ev_cursor]
        if evs:
            s.ev_cursor = max(e['n'] for e in evs)
        snd = {}
        music = None
        for e in evs:
            if e['kind'] == 'sfx' and e.get('name'):
                snd[e['name']] = snd.get(e['name'], 0) + 1
            if e['kind'] == 'music':
                music = e.get('name') or 'silence'
        sound = ', '.join(f'{k}' + (f' x{v}' if v > 1 else '') for k, v in list(snd.items())[:14])
        if music:
            sound = (sound + '; ' if sound else '') + f'the music changed ({music})'
        me = next((p for p in snap.get('players', []) if p['id'] == s.pid), None)
        who = f'You are seat {s.idx + 1}' + (f', in the game as "{s.game_name}"' if s.game_name else ', not in the game yet') + ('. You are the VIP.' if me and me.get('vip') else '.')
        if s.helper_key:
            h = next((x for x in self.seats if x.key == s.helper_key), None)
            if h:
                who += f' {h.name} is sitting next to you.'
        hdr = {'DECISION': 'Your phone is waiting on you.', 'WATCH': 'Nothing on your phone needs you right now.', 'REALTIME': 'A fast minigame is on. A script plays your thumbs the way you tell it. Send an intent.', 'HELP': 'Someone needs your help.', 'ROUND CHECK': 'ROUND CHECK. Answer with {"fun": 1-10, "word": "...", "why": "..."} only.'}[kind]
        if kind == 'REALTIME' and snap.get('mg'):
            hdr += f' The minigame: {snap["mg"].get("name") or snap["mg"].get("id")}' + (' (warm-up: nothing counts yet).' if snap['mg'].get('lobby') else '.')
        sig = s.sig
        lines = [f'{kind}   BEAT {n}   show time {mmss(self.game_now())}   round {snap.get("turn") or 0} of {snap.get("maxTurns") or "?"}', who, hdr]
        if s.overlay:
            lines.append('Your phone is ' + ('locked (the screen is dark).' if s.overlay == 'dark' else 'showing another app, not the game.'))
        if extra:
            lines.append(extra.rstrip())
        if kind != 'ROUND CHECK':
            lines += ['PHONE TEXT (what the screen says):', (sig.get('text') or '(nothing)') if not s.overlay else '(not the game)']
        lines += ['HEARD:', '\n'.join(heard_lines) or '(nothing new)', 'SOUND: ' + (sound or '(nothing new)')]
        if kind != 'ROUND CHECK':
            lines += ['CONTROLS:', self.fmt_controls(beat['controls'])]
            if sig.get('timer'):
                lines.append('TIMER: ' + sig['timer'])
        story = s.story[-int(self.S.get('story_len', 24)):]
        return 'STORY SO FAR (your own memory of tonight):\n' + ('\n'.join(story) or '(you just arrived at the party)') + '\n\n' + '\n'.join(lines)

    async def shot(self, page, tv=False):
        try:
            return await page.screenshot(type='jpeg', quality=62 if tv else 70)
        except Exception:
            return b''

    # ------------------------------------------------------------------ doing what they said
    async def apply(self, s, kind, n, data, sig):
        look = str(data.get('look') or 'phone').lower()
        if look in ('phone', 'tv', 'both', 'away'):
            if look != 'phone' and s.look == 'phone':
                s.unlooked_since = self.game_now()
            if look in ('phone', 'both'):
                s.unlooked_since = None
            s.look = look
        say = str(data.get('say') or '').strip()
        think = str(data.get('think') or '').strip()
        if say:
            s.last_say = say[:240]; s.stats['says'] += 1
            self.say_out_loud(s.name, say[:240], s.color, 'talk')
        if think:
            s.last_think = think[:240]
        flags = data.get('flag') or []
        if isinstance(flags, dict):
            flags = [flags]
        for f in flags if isinstance(flags, list) else []:
            if isinstance(f, dict) and (f.get('what') or f.get('kind')):
                ff = {'beat': n, 'clock': mmss(self.game_now()), 't': self.game_now(), 'kind': str(f.get('kind', ''))[:20], 'what': str(f.get('what', ''))[:400], 'where': str(f.get('where', ''))[:80], 'screen': sig.get('screen'), 'image': f'beats/{n:05d}-{s.key}-0.jpg'}
                s.flags.append(ff)
                self.dash.push('flag', {**ff, 'seat': s.name, 'color': s.color})
        acts = data.get('do') or []
        if isinstance(acts, dict):
            acts = [acts]
        done = []
        acted = any(isinstance(a, dict) and ('tap' in a or 'type' in a or 'hold' in a) for a in (acts if isinstance(acts, list) else []))
        if kind == 'DECISION' and not (getattr(s, 'blind', False) and not acted):  # a glance at the TV is not an answer: they get the phone next
            s.answered = sig.get('key'); s.answered_at = self.game_now()
        s.blind = False
        if kind == 'DECISION' and acted:
            s.status = 'deciding'
            lo, hi = float(s.knobs.get('think_min', 1)), float(s.knobs.get('think_max', 3))
            await self.sleep_game(random.uniform(lo, max(lo, hi)))
        s.status = 'acting'
        for a in acts[:8] if isinstance(acts, list) else []:
            if not isinstance(a, dict) or self.stop_flag:
                continue
            try:
                done.append(await self.do_one(s, a))
            except Exception as e:
                done.append(f'(could not: {str(e)[:80]})')
        entry = f'[{mmss(self.game_now())}] {kind}' + (f' on {sig.get("screen")}' if sig.get('screen') else '') + (': ' + '; '.join(x for x in done if x) if any(done) else ': did nothing')
        if say:
            entry += f' | said "{say[:120]}"'
        if think:
            entry += f' | thought "{think[:120]}"'
        if flags:
            entry += f' | flagged {len(flags)}'
        s.story.append(entry)
        s.log.append({'n': n, 'kind': kind, 'clock': mmss(self.game_now()), 'screen': sig.get('screen'), 'text': sig.get('text', '')[:300], 'did': done, 'say': say, 'think': think, 'flags': flags, 'look': s.look})
        self.dash.push('seat', s.public())

    async def push_plan(self, s, on=None, extra=None):
        if not s.page:
            return
        k = s.knobs
        mood = s.moods[-1]['fun'] if s.moods else 6
        effort = float(k['effort']) * (0.5 if s.key == 'chip-shoulderson' and mood <= 3 else 1)
        plan = {'pid': s.pid, 'react': float(k['react']), 'reactVar': float(k['react_var']), 'mash': float(k['mash']), 'wrong': s.wrong_now(self.last_turn),
                'aim': float(k['aim']), 'effort': effort, 'leader': getattr(self, 'leader', None)}
        if on is not None:
            plan['on'] = on
        if extra:
            plan.update(extra)
        try:
            await s.page.evaluate('(p) => window.__hands && window.__hands.plan(p)', plan)
        except Exception:
            pass

    async def do_one(self, s, a):
        if 'help' in a:
            other = self.seat_by(a['help'])
            if not other:
                return f'(nobody called {a["help"]})'
            if a.get('say'):
                self.say_out_loud(s.name, str(a['say'])[:240], s.color, 'talk', to=other.name)
                return f'told {other.name} "{str(a["say"])[:60]}"'
            if a.get('tap'):
                r = await self.tap(other, str(a['tap']), helper=s)
                self.say_out_loud('(table)', f'{s.name} reaches over and taps {other.name}\'s phone.', '#9a8ab8', 'event')
                return f'tapped {r} on {other.name}\'s phone'
            return ''
        if 'ask_help' in a:
            h = next((x for x in self.seats if x.key == s.helper_key), None) if s.helper_key else None
            q = str(a['ask_help'])[:200]
            if not h:
                self.say_out_loud(s.name, q, s.color, 'talk')
                return f'asked out loud "{q[:60]}"'
            h.help_req = {'seat': s, 'q': q}
            self.say_out_loud(s.name, q, s.color, 'talk', to=h.name)
            return f'asked {h.name} for help'
        if 'intent' in a or 'mode' in a:
            mode = str(a.get('mode') or 'goal').lower()
            if mode not in ('goal', 'chase', 'flee', 'center', 'wander', 'still', 'edge', 'mash', 'idle'):
                mode = 'goal'
            tgt = str(a.get('target') or 'nearest')
            tgt_id = tgt.lower() if tgt.lower() in ('nearest', 'leader') else None
            if not tgt_id:
                p = next((p for p in self.snap.get('players', []) if p['name'].lower() == tgt.lower()), None)
                if not p:
                    o = self.seat_by(tgt)
                    p = next((q for q in self.snap.get('players', []) if o and q['id'] == o.pid), None)
                tgt_id = p['id'] if p else 'nearest'
            btn = str(a.get('button') or ('mash' if mode == 'mash' else 'auto')).lower()
            s.intent = str(a.get('intent') or mode)[:120]
            await self.push_plan(s, on=True, extra={'mode': mode, 'target': tgt_id, 'btn': btn, 'ready': bool(a.get('ready'))})
            return f'played it: {s.intent} ({mode}{", after " + tgt if tgt not in ("nearest",) else ""}, button {btn}{", READY" if a.get("ready") else ""})'
        if 'tap' in a:
            times = max(1, min(40, int(a.get('times') or 1)))
            res = ''
            for i in range(times):
                res = await self.tap(s, str(a['tap']))
                if times > 1:
                    await self.sleep_game(1 / max(0.5, float(s.knobs['mash'])) * random.uniform(0.85, 1.2))
            return f'tapped {res}' + (f' x{times}' if times > 1 else '')
        if 'hold' in a:
            c = await self.find_control(s, str(a['hold']))
            if not c:
                return f'(no {a["hold"]} to hold)'
            await s.page.mouse.move(c['x'], c['y']); await s.page.mouse.down()
            await self.sleep_game(min(5, max(0.05, float(a.get('ms', 600)) / 1000))); await s.page.mouse.up()
            s.stats['taps'] += 1
            return f'held {c["label"]}'
        if 'type' in a:
            return await self.type_into(s, str(a['type']), str(a.get('text', '')))
        if 'phone' in a:
            return await self.phone_action(s, str(a['phone']).lower())
        if a.get('wait'):
            return 'waited'
        return ''

    async def find_control(self, s, cid):
        try:
            cs = await s.page.evaluate('window.__bench.controls()')
        except Exception:
            return None
        cs = cs + [c for c in self.visible_controls(s) if c.get('group') == 'phone']
        for c in cs:
            if c['id'] == cid:
                return c
        low = cid.lower()
        for c in cs:
            if c['label'].lower() == low or c['id'].startswith(low) or low in c['label'].lower():
                return c
        return None

    async def tap(self, s, cid, helper=None):
        if cid in ('unlock', 'back-to-game'):
            return await self.phone_action(s, 'unlock' if cid == 'unlock' else 'return')
        if cid == 'notification':
            s.notice = None
            await self.phone_action(s, 'switch_app')
            return 'the notification (it opened another app)'
        c = await self.find_control(s, cid)
        if not c:
            return f'(nothing called {cid} on the screen any more)'
        if c.get('disabled'):
            return f'{c["label"]} (greyed out, nothing happened)'
        hands = helper or s
        wrong = hands.wrong_now(self.last_turn)
        x, y, label = c['x'], c['y'], c['label']
        if random.random() < wrong:
            try:
                cs = [o for o in await s.page.evaluate('window.__bench.controls()') if o['id'] != c['id'] and o.get('x') is not None]
            except Exception:
                cs = []
            near = sorted(cs, key=lambda o: (o['x'] - x) ** 2 + (o['y'] - y) ** 2)
            if near and random.random() < 0.7:
                x, y, label = near[0]['x'], near[0]['y'], near[0]['label'] + f' (meant {c["label"]}: fat thumb)'
            else:
                x, y, label = x + random.choice([-1, 1]) * random.uniform(28, 60), y + random.choice([-1, 1]) * random.uniform(20, 45), f'next to {c["label"]} (missed)'
        else:
            x += random.uniform(-0.2, 0.2) * min(30, c.get('w') or 20); y += random.uniform(-0.2, 0.2) * min(20, c.get('h') or 20)
        await s.page.mouse.click(x, y)
        hands.stats['taps'] += 1
        return label

    async def type_into(self, s, cid, text):
        c = await self.find_control(s, cid)
        if not c:
            return f'(no field called {cid})'
        await s.page.mouse.click(c['x'], c['y'])
        await s.page.keyboard.press('Control+A'); await s.page.keyboard.press('Backspace')
        wrong = s.wrong_now(self.last_turn) * 0.6
        typed = ''
        for ch in text[:140]:
            if ch.isalpha() and random.random() < wrong:
                bad = random.choice('qwertyuiopasdfghjklzxcvbnm')
                await s.page.keyboard.type(bad.upper() if ch.isupper() else bad); typed += bad
                if s.key != 'last-call-larry' and random.random() < 0.7:
                    await self.sleep_game(0.3); await s.page.keyboard.press('Backspace'); typed = typed[:-1]
                else:
                    continue
            await s.page.keyboard.type(ch); typed += ch
            await self.sleep_game(1 / max(0.5, float(s.knobs['type_cps'])) * random.uniform(0.6, 1.4))
        if 'name' in c['label'].lower():
            s.typed_name = typed[:12]
        s.stats['taps'] += 1
        return f'typed "{typed}" into {c["label"]}'

    async def phone_action(self, s, act, by=None):
        pg = s.page
        if act in ('lock', 'sleep'):
            await pg.evaluate("window.__bench.cover('dark')"); s.overlay = 'dark'
        elif act in ('unlock', 'wake'):
            await pg.evaluate('window.__bench.cover(null)'); s.overlay = None; s.unlooked_since = None
        elif act == 'switch_app':
            await pg.evaluate("window.__bench.cover('app')"); s.overlay = 'app'
        elif act in ('return', 'back_to_game'):
            await pg.evaluate('window.__bench.cover(null)'); s.overlay = None
        elif act == 'refresh':
            await pg.reload(); s.overlay = None
        elif act == 'back':
            await pg.go_back()
            if pg.url == 'about:blank' or not pg.url.startswith('http'):
                await pg.go_forward()
        elif act == 'rotate':
            s.landscape = not s.landscape
            await pg.set_viewport_size({'width': 844, 'height': 390} if s.landscape else {'width': 390, 'height': 844})
        elif act == 'new_tab':
            url = pg.url
            np = await self.ctx.new_page()
            await np.set_viewport_size({'width': 390, 'height': 844})
            await np.add_init_script(path=str(HERE / 'probe.js')); await np.add_init_script(path=str(HERE / 'hands.js'))
            await np.goto(url)
            s.page = np
            await self.push_plan(s, on=True)
        else:
            return f'(cannot {act})'
        self.push_snap()
        return f'{act} the phone' + (f' ({by})' if by else '')

    def give_notice(self, s):
        s.notice = random.choice(['Aunt Carol commented on your photo', 'Your grandson sent a picture', 'Low battery: 20%', 'Neighbor Jim tagged you in a post', 'Weather alert: rain tonight'])
        s.last_watch = 0

    def interruptions(self):
        if not self.S['interruptions'] or not self.started_show:
            return
        g = self.game_now()
        for s in self.seats:
            if s.overlay or s.busy or s.sig.get('realtime'):
                continue
            if s.knobs.get('look_away', 0) >= 0.4 and s.unlooked_since is not None and g - s.unlooked_since > float(self.S['sleep_after']):
                asyncio.create_task(self.phone_action(s, 'lock'))
                self.say_out_loud('(table)', f"{s.name}'s phone went to sleep.", '#9a8ab8', 'event')
            if s.helper_key and not s.notice and random.random() < 0.25 / max(30, float(self.S['notify_every'])):
                self.give_notice(s)
            if s.key == 'last-call-larry' and random.random() < 0.15 / 240:
                asyncio.create_task(self.phone_action(s, 'lock'))
                self.say_out_loud('(table)', f"{s.name} dropped his phone.", '#9a8ab8', 'event')

    # ------------------------------------------------------------------ pictures for the dashboard
    async def frame_loop(self):
        i = 0
        last_tv = 0
        while not self.stop_flag:
            try:
                now = time.time()
                if now - last_tv >= 1 / max(1, float(self.S['tv_fps'])):
                    last_tv = now
                    self.dash.frames['tv'] = await self.tv.screenshot(type='jpeg', quality=55)
                if self.seats:
                    s = self.seats[i % len(self.seats)]; i += 1
                    if s.page:
                        self.dash.frames[s.key] = await s.page.screenshot(type='jpeg', quality=55)
                await asyncio.sleep(max(0.02, 1 / max(1, float(self.S['phone_fps']) * max(1, len(self.seats))) - 0.02))
            except Exception:
                await asyncio.sleep(0.2)

    # ------------------------------------------------------------------ the end
    async def collect_reports(self):
        self.note('Writing reports.')
        self.mode = 'writing'
        self.push_snap()
        async def one(s):
            log = '\n'.join(self.log_line(x) for x in s.log)[-60000:]
            fin = self.final or self.snap
            text = (f'SHOW OVER.\n\nYou played tonight as "{s.game_name or "?"}". Here is your whole night in order: what was on your phone, what you did, said, thought and flagged, and your round checks.\n\n{log}\n\n'
                    f'Final standings on the TV: ' + ', '.join(f"#{p.get('place')} {p['name']} ({p.get('soups')} soups, {p.get('coins')} coins)" for p in sorted(fin.get('players', []), key=lambda p: p.get('place') or 9)) +
                    '\n\nWrite your report now, in markdown, in your own voice, following "Your report" in your instructions: parts 1 to 9, with your own section as part 8. Do not answer in JSON.')
            try:
                md, usage = await self.brain.write(s, PS.agent_prompt(s.key), text)
                s.stats['in'] += usage.get('in', 0); s.stats['out'] += usage.get('out', 0)
            except Exception as e:
                md = f'# {s.full}\n\n(The report could not be written: {e})\n'
            s.report = md
            (self.run_dir / f'report-{s.key}.md').write_text(md, encoding='utf-8')
            self.dash.push('report', {'seat': s.key})
        await asyncio.gather(*[one(s) for s in self.seats])
        self.write_summary()

    def log_line(self, x):
        if x.get('mood'):
            return f'[{x["clock"]}] ROUND CHECK: fun {x["mood"]["fun"]} "{x["mood"]["word"]}" {x["mood"].get("why", "")}'
        bits = [f'[{x["clock"]}] {x["kind"]} on {x.get("screen")}']
        if x.get('text') and x['kind'] == 'DECISION':
            bits.append('phone said: ' + x['text'].replace('\n', ' / ')[:160])
        if x.get('did'):
            bits.append('did: ' + '; '.join(d for d in x['did'] if d))
        if x.get('say'):
            bits.append(f'said: "{x["say"]}"')
        if x.get('think'):
            bits.append(f'thought: "{x["think"]}"')
        for f in x.get('flags') or []:
            if isinstance(f, dict):
                bits.append(f'FLAGGED {f.get("kind")}: {f.get("what")}')
        return ' | '.join(bits)

    def write_summary(self):
        snap = self.final or self.snap
        out = [f'# Playtest {self.run_dir.name}', '',
               f'- Players: {", ".join(s.full for s in self.seats)}',
               f'- Backend: {self.brain.name}' + (f' ({self.S["model"]})' if self.brain.name != 'scripted' else ' (no AI: a dry run of the bench)'),
               f'- Accuracy: {self.S["accuracy"]}. Game length picked: {self.S["turns"]} turns. Reached: turn {snap.get("turn")} of {snap.get("maxTurns")}, phase {snap.get("phase")}.',
               f'- Game time: {mmss(self.game_now())}. Time frozen while players thought: {mmss(self.frozen_total)}.', '',
               '## Final standings', '']
        for p in sorted(snap.get('players', []), key=lambda p: p.get('place') or 9):
            seat = next((s for s in self.seats if s.pid == p['id']), None)
            out.append(f'{p.get("place")}. {p["name"]}' + (f' ({seat.full})' if seat else ' (bot)') + f': {p.get("soups")} soups, {p.get("coins")} coins')
        out += ['', '## Every flag, in order', '', '| Time | Who | Kind | Screen | What | Picture |', '| --- | --- | --- | --- | --- | --- |']
        for f in self.all_flags():
            out.append(f'| {f["clock"]} | {f["seat"]} | {f["kind"]} | {f.get("screen") or ""} | {f["what"].replace("|", "/")} | [beat {f["beat"]}]({f["image"]}) |')
        out += ['', '## Mood lines (fun 1 to 10 at each round check)', '']
        for s in self.seats:
            out.append(f'- **{s.full}:** ' + (' '.join(str(m['fun']) for m in s.moods) or 'none'))
        out += ['', '## What the bench itself saw', '']
        out += [f'- {n["clock"]} {n["text"]}' for n in self.bench_notes] or ['- nothing']
        out += ['', '## Calls', '', '| Player | Beats | Taps | Lines said | AI calls | Tokens in | Tokens out | Average seconds per call |', '| --- | --- | --- | --- | --- | --- | --- | --- |']
        for s in self.seats:
            st = s.stats
            out.append(f'| {s.full} | {st["beats"]} | {st["taps"]} | {st["says"]} | {st["calls"]} | {st["in"]} | {st["out"]} | {st["secs"] / max(1, st["calls"]):.1f} |')
        out += ['', '## Reports', ''] + [f'- [{s.full}](report-{s.key}.md)' for s in self.seats]
        (self.run_dir / 'summary.md').write_text('\n'.join(out) + '\n', encoding='utf-8')


async def main():
    ap = argparse.ArgumentParser(description='BOARDOM AI playtest bench')
    ap.add_argument('--port', type=int, default=8765, help='dashboard port')
    ap.add_argument('--backend', choices=['api', 'cli', 'scripted'])
    ap.add_argument('--model')
    ap.add_argument('--lineup', help='full, game-night, first-timers, stress, balance, or keys joined by commas')
    ap.add_argument('--turns', type=int, choices=[5, 10, 15])
    ap.add_argument('--accuracy', choices=['accurate', 'hybrid', 'smooth'])
    ap.add_argument('--chrome', help='path to Chrome, if Playwright has no browser of its own')
    ap.add_argument('--headed', action='store_true', help='also show the real browser windows')
    ap.add_argument('--start', action='store_true', help='start the show right away')
    ap.add_argument('--no-open', action='store_true', help='do not open the dashboard in your browser')
    ap.add_argument('--exit-after', action='store_true', help='quit when the reports are written (for scripts)')
    a = ap.parse_args()
    S = load_settings()
    for k in ('backend', 'model', 'turns', 'accuracy', 'chrome'):
        if getattr(a, k):
            S[k] = getattr(a, k)
    if a.lineup:
        S['lineup'] = a.lineup if a.lineup in PS.LINEUPS else [x.strip() for x in a.lineup.split(',')]
    if a.headed:
        S['headed'] = True
    b = Bench(S, a.port)
    await b.dash.start(a.port)
    url = f'http://127.0.0.1:{a.port}/'
    print(f'Dashboard: {url}', flush=True)
    if not a.no_open:
        try: webbrowser.open(url)
        except Exception: pass
    if a.start:
        b.task = asyncio.create_task(b.run_show())
    while True:
        await asyncio.sleep(1)
        if a.exit_after and b.task and b.task.done():
            print('Reports:', b.run_dir, flush=True)
            return


if __name__ == '__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass

"""Where the AI players think. Three backends, same interface:

  api      Anthropic Messages API (needs ANTHROPIC_API_KEY). Fastest, sees pictures directly.
  cli      Claude Code in print mode (`claude -p`), signed in on this computer. Slower: each beat is a new process.
  scripted No AI at all. Simple rules per character, for a free dry run of the bench itself.
"""
import asyncio, base64, json, os, pathlib, random, re, shutil, tempfile, time, urllib.request, urllib.error

BENCH_RULES = """

## The bench: how your answers are read

A program called the table runner sends you beats and reads your answers. It follows these rules exactly.

- Answer every beat with ONE JSON object and nothing else.
- Beat kinds:
  - DECISION: your phone is waiting on you. Tap something, type something, or deliberately do nothing.
  - WATCH: nothing needs you. React, talk, heckle, open DEALS, look away, or wait.
  - REALTIME: a fast minigame is running and a script plays your thumbs. Put one intent in "do":
    `{"intent": "plain words", "mode": "goal|chase|flee|center|wander|still|edge|mash", "target": "a player's name, nearest or leader", "button": "auto|often|sometimes|never|mash", "ready": true}`
    "goal" means "play the game the way you understand it". "ready": true taps READY in a warm-up; leave it out to keep practising.
    You may also tap listed controls in the same "do" list.
  - HELP: somebody at the table asked you for help. Their phone is the extra picture.
  - ROUND CHECK and SHOW OVER: answer as the protocol above says.
- Use only control ids listed under CONTROLS. A control that is not listed cannot be tapped right now.
- `{"ask_help": "what you ask"}` in "do" sends your question and your phone to the person next to you, if you have one.
- `{"help": "Name", "tap": "id"}` or `{"help": "Name", "say": "words"}` in "do" helps someone who asked you.
- STORY SO FAR is your own memory of the night: what you did, said and noticed. Stay consistent with it.
"""


def extract_json(text):
    """The first JSON object in a reply. Forgiving about code fences and trailing commas."""
    if not text:
        return None
    t = text.strip()
    t = re.sub(r'^```(?:json)?\s*|\s*```$', '', t)
    start = t.find('{')
    if start < 0:
        return None
    depth, ins, esc = 0, False, False
    for i in range(start, len(t)):
        c = t[i]
        if ins:
            if esc: esc = False
            elif c == '\\': esc = True
            elif c == '"': ins = False
            continue
        if c == '"': ins = True
        elif c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                blob = t[start:i + 1]
                for cand in (blob, re.sub(r',\s*([}\]])', r'\1', blob)):
                    try:
                        return json.loads(cand)
                    except Exception:
                        pass
                return None
    return None


class Brain:
    name = 'base'
    async def act(self, seat, system, text, images, beat, max_tokens=700):
        raise NotImplementedError
    async def write(self, seat, system, text, max_tokens=3500):
        raise NotImplementedError


# ----------------------------------------------------------------------------- Anthropic API
class ApiBrain(Brain):
    name = 'api'
    def __init__(self, model, key=None, url=None):
        self.model = model
        self.key = key or os.environ.get('ANTHROPIC_API_KEY', '')
        self.url = url or os.environ.get('BENCH_API_URL', 'https://api.anthropic.com/v1/messages')
        if not self.key and 'BENCH_API_URL' not in os.environ:
            raise RuntimeError('The api backend needs ANTHROPIC_API_KEY set in the environment.')

    def _post(self, body):
        req = urllib.request.Request(self.url, data=json.dumps(body).encode(), method='POST', headers={
            'content-type': 'application/json', 'x-api-key': self.key, 'anthropic-version': '2023-06-01'})
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read().decode())

    async def _call(self, model, system, content, max_tokens):
        body = {'model': model, 'max_tokens': max_tokens,
                'system': [{'type': 'text', 'text': system, 'cache_control': {'type': 'ephemeral'}}],
                'messages': [{'role': 'user', 'content': content}]}
        for attempt in range(4):
            try:
                res = await asyncio.to_thread(self._post, body)
                out = ''.join(b.get('text', '') for b in res.get('content', []) if b.get('type') == 'text')
                u = res.get('usage', {}) or {}
                return out, {'in': u.get('input_tokens', 0) + u.get('cache_read_input_tokens', 0) + u.get('cache_creation_input_tokens', 0), 'out': u.get('output_tokens', 0)}
            except urllib.error.HTTPError as e:
                msg = e.read().decode(errors='replace')[:300]
                if e.code in (429, 500, 502, 503, 529) and attempt < 3:
                    await asyncio.sleep(2 * (attempt + 1) + random.random())
                    continue
                raise RuntimeError(f'API {e.code}: {msg}')
            except (urllib.error.URLError, TimeoutError) as e:
                if attempt < 3:
                    await asyncio.sleep(2 * (attempt + 1))
                    continue
                raise RuntimeError(f'API unreachable: {e}')

    async def act(self, seat, system, text, images, beat, max_tokens=700):
        content = []
        for label, jpg in images:
            content.append({'type': 'text', 'text': label})
            content.append({'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': base64.b64encode(jpg).decode()}})
        content.append({'type': 'text', 'text': text})
        return await self._call(seat.model or self.model, system, content, max_tokens)

    async def write(self, seat, system, text, max_tokens=3500):
        return await self._call(seat.model or self.model, system, [{'type': 'text', 'text': text}], max_tokens)


# ----------------------------------------------------------------------------- Claude Code CLI
class CliBrain(Brain):
    name = 'cli'
    def __init__(self, model, workdir):
        self.model = model
        self.exe = shutil.which('claude') or shutil.which('claude.cmd')
        if not self.exe:
            raise RuntimeError('The cli backend needs Claude Code installed and signed in (the `claude` command).')
        self.dir = pathlib.Path(workdir) / 'cli'
        self.dir.mkdir(parents=True, exist_ok=True)
        # Claude Code reads CLAUDE.md from the folder it starts in and every folder above it. The players are guests who
        # have never seen this repo, so they start in an empty folder outside it.
        self.cwd = tempfile.mkdtemp(prefix='boardom-player-')
        self.n = 0

    async def _run(self, seat, system, prompt, allow_read):
        sp = self.dir / f'{seat.key}.system.md'
        if not sp.exists() or sp.read_text(encoding='utf-8') != system:
            sp.write_text(system, encoding='utf-8')
        args = [self.exe, '-p', '--output-format', 'json', '--model', seat.model or self.model,
                '--system-prompt-file', str(sp), '--no-session-persistence', '--add-dir', str(self.dir)]
        args += ['--allowedTools', 'Read'] if allow_read else ['--disallowedTools', 'Bash,Edit,Write,WebFetch,WebSearch']
        proc = await asyncio.create_subprocess_exec(*args, cwd=self.cwd, stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
        out, err = await asyncio.wait_for(proc.communicate(prompt.encode()), timeout=240)
        try:
            res = json.loads(out.decode())
        except Exception:
            raise RuntimeError('claude -p gave no JSON: ' + (err.decode(errors='replace') or out.decode(errors='replace'))[:300])
        if res.get('is_error'):
            raise RuntimeError('claude -p: ' + str(res.get('result'))[:300])
        u = res.get('usage', {}) or {}
        return res.get('result', ''), {'in': u.get('input_tokens', 0) + u.get('cache_read_input_tokens', 0), 'out': u.get('output_tokens', 0)}

    async def act(self, seat, system, text, images, beat, max_tokens=700):
        self.n += 1
        lines = []
        for i, (label, jpg) in enumerate(images):
            f = self.dir / f'{seat.key}-{self.n}-{i}.jpg'
            f.write_bytes(jpg)
            lines.append(f'{label} {f}')
        prompt = ('Open these pictures with the Read tool before you answer:\n' + '\n'.join(lines) + '\n\n' if lines else '') + text
        return await self._run(seat, system, prompt, bool(images))

    async def write(self, seat, system, text, max_tokens=3500):
        return await self._run(seat, system, text, False)


# ----------------------------------------------------------------------------- no AI: a dry run
LINES = {
    'snack-table-sam': {'idle': ['Pass the chips?', 'Wait, what just happened?', 'Ha! Get him!', 'Oh is it me?', 'This host is something else.'], 'rt': ['Okay okay okay', 'Which one am I?!', 'I am so bad at this'], 'win': 'LET\'S GO!', 'lose': 'Next time.'},
    'rgb-randy': {'idle': ['Input delay feels fine so far.', 'This is just Mario Party with extra steps.', 'Bots are free real estate.'], 'rt': ['Gap close!', 'Hitreg is kinda iffy', 'EZ'], 'win': 'GG EZ', 'lose': 'Lag. That was lag.'},
    'is-it-my-turn-doris': {'idle': ['Is it my turn?', 'Who is Hosto Mosto?', 'Why is everybody after the soup?', 'What do I press, honey?', 'Oh, that little one is cute!'], 'rt': ['Which one is me?', 'Oh dear!', 'Am I doing it?'], 'win': 'I won something?!', 'lose': 'Oh well!'},
    'last-call-larry': {'idle': ['LET\'S GOOOO', 'HOSTO MOSTO IS MY DAD', 'Who wants a drink?', 'CANNON CANNON CANNON'], 'rt': ['WHEEEE', 'GET OVER HERE', 'oops'], 'win': 'LARRY!!!', 'lose': 'Rigged!!'},
    'chip-shoulderson': {'idle': ['This menu looks like a web app.', 'Cool, more waiting.', 'Is the host ever going to stop talking?', 'Who wrote these jokes, a chatbot?'], 'rt': ['...okay this one is kind of fun.', 'Whatever.'], 'win': 'Fine.', 'lose': 'Called it.'},
    'otis-out-of-bounds': {'idle': ['Hang on, I want to see something.', 'What happens if I tap twice?', 'Interesting.'], 'rt': ['Is that wall solid?', 'Corner check.'], 'win': 'Huh.', 'lose': 'Worth it for the data.'},
    'grieferella': {'idle': ['Oh, I am SO sorry.', 'Who is winning? Okay. Bad news for you.', 'I have a plan and you will hate it.'], 'rt': ['Come here, leader.', 'Nobody wins this one.'], 'win': 'Oops.', 'lose': 'Did not care.'},
    'sweaty-betty': {'idle': ['What does the soup cost right now?', 'The bank is up to what?', 'Ties split, right?'], 'rt': ['Mine.', 'Focus.'], 'win': 'Four game nights in a row.', 'lose': 'That was luck.'},
}
RT_STYLE = {
    'snack-table-sam': ('goal', 'nearest', 'auto'), 'rgb-randy': ('goal', 'nearest', 'auto'), 'is-it-my-turn-doris': ('wander', 'nearest', 'sometimes'),
    'last-call-larry': ('chase', 'nearest', 'mash'), 'chip-shoulderson': ('goal', 'nearest', 'auto'), 'otis-out-of-bounds': ('edge', 'nearest', 'sometimes'),
    'grieferella': ('chase', 'leader', 'auto'), 'sweaty-betty': ('goal', 'nearest', 'auto'),
}
FUN = {'snack-table-sam': 7, 'rgb-randy': 6, 'is-it-my-turn-doris': 5, 'last-call-larry': 9, 'chip-shoulderson': 3, 'otis-out-of-bounds': 6, 'grieferella': 6, 'sweaty-betty': 6}


class ScriptedBrain(Brain):
    """Plays by simple rules so the bench can be tried without any AI. Nothing it says is a real opinion."""
    name = 'scripted'
    def __init__(self):
        self.r = random.Random()

    def _pick(self, key, beat):
        cs = [c for c in beat['controls'] if c['group'] in ('main', 'offer', 'deals', 'warm') and not c.get('disabled')]
        cs = [c for c in cs if not re.search(r'who made this|change blob|change outfit|different code|^close$', c['label'], re.I)]
        return cs

    async def act(self, seat, system, text, images, beat, max_tokens=700):
        await asyncio.sleep(self.r.uniform(0.2, 0.9))  # stands in for thinking time
        key, kind, r = seat.key, beat['kind'], self.r
        L = LINES.get(key, LINES['snack-table-sam'])
        out = {'look': 'phone', 'do': [], 'say': '', 'think': ''}
        if kind == 'ROUND CHECK':
            f = max(1, min(10, FUN.get(key, 6) + r.randint(-2, 2)))
            return json.dumps({'fun': f, 'word': r.choice(['fine', 'chaotic', 'slow', 'fun', 'confusing', 'loud']), 'why': 'Scripted dry run.'}), {'in': 0, 'out': 0}
        if kind == 'HELP':
            cs = [c for c in beat.get('help_controls', []) if c['group'] in ('main', 'warm') and not c.get('disabled')]
            if cs:
                out['do'] = [{'help': beat.get('asker', ''), 'tap': cs[0]['id']}]
                out['say'] = 'Here, tap this one.'
            return json.dumps(out), {'in': 0, 'out': 0}
        cs = self._pick(key, beat)
        scr = beat.get('screen', '')
        if kind == 'REALTIME':
            mode, tgt, btn = RT_STYLE.get(key, ('goal', 'nearest', 'auto'))
            out['do'] = [{'intent': 'scripted', 'mode': mode, 'target': tgt, 'button': btn, 'ready': key != 'grieferella'}]
            out['say'] = r.choice(L['rt']) if r.random() < 0.3 else ''
            return json.dumps(out), {'in': 0, 'out': 0}
        if kind == 'WATCH':
            out['look'] = 'tv' if r.random() < 0.7 else 'away'
            if r.random() < 0.25:
                out['say'] = r.choice(L['idle'])
            hk = [c for c in beat['controls'] if c['group'] == 'heckle']
            if hk and r.random() < (0.4 if key in ('last-call-larry', 'grieferella') else 0.1):
                out['do'] = [{'tap': r.choice(hk)['id']}]
            return json.dumps(out), {'in': 0, 'out': 0}
        # a decision
        fields = [c for c in beat['controls'] if c['kind'] == 'field' and c['group'] == 'main']
        if scr == 'join' and fields:
            for f in fields:
                if 'code' in f['label'].lower() and (f.get('value') or '') != beat.get('code', 'TEST'):
                    if key == 'is-it-my-turn-doris' and not seat.asked_once:
                        seat.asked_once = True
                        out['do'] = [{'ask_help': 'What do I type in here?'}]
                        out['say'] = 'Sam, what goes in this box?'
                        return json.dumps(out), {'in': 0, 'out': 0}
                    out['do'].append({'type': f['id'], 'text': beat.get('code', 'TEST')})
                elif 'name' in f['label'].lower() and (f.get('value') or '') != seat.hint:
                    out['do'].append({'type': f['id'], 'text': seat.hint})
            join = [c for c in cs if c['label'].upper() == 'JOIN']
            if join:
                out['do'].append({'tap': join[0]['id']})
            return json.dumps(out), {'in': 0, 'out': 0}
        if fields and scr == 'text':
            out['do'] = [{'type': fields[0]['id'], 'text': r.choice(['soup', 'my taxes', 'Larry', 'the host']).upper()}]
            sub = [c for c in cs if c['label'].upper() == 'SUBMIT']
            if sub:
                out['do'].append({'tap': sub[0]['id']})
            return json.dumps(out), {'in': 0, 'out': 0}
        if not cs:
            out['do'] = [{'wait': True}]
            return json.dumps(out), {'in': 0, 'out': 0}
        labels = [c['label'].upper() for c in cs]
        choice = None
        prefs = {
            'is-it-my-turn-doris': ['NO THANKS', 'JUST ROLL', 'NO', 'KEEP WALKING', 'READY'],
            'last-call-larry': ['FIRE', 'RISKY', 'DUEL', '10', 'TAKE IT', 'READY'],
            'grieferella': ['DUEL', 'HIT JOB', 'SNITCH', 'NO'],
            'sweaty-betty': ['2', '1', 'SAFE', 'READY', 'TAKE IT'],
            'chip-shoulderson': ['READY', 'JUST ROLL'],
        }.get(key, ['READY'])
        for p in prefs:
            for c, l in zip(cs, labels):
                if l == p or l.startswith(p + ' ') or l.startswith(p + ':'):
                    choice = c; break
            if choice: break
        if not choice:
            choice = r.choice(cs)
        out['do'] = [{'tap': choice['id']}]
        if r.random() < 0.2:
            out['say'] = r.choice(L['idle'])
        out['think'] = f'Scripted: picked {choice["label"]}.'
        return json.dumps(out), {'in': 0, 'out': 0}

    async def write(self, seat, system, text, max_tokens=3500):
        moods = ', '.join(str(m.get('fun')) for m in seat.moods) or 'none'
        flags = seat.flags
        rows = '\n'.join(f"| {f.get('beat','')} | {f.get('kind','')} | {str(f.get('what','')).replace('|','/')} |" for f in flags) or '| | | none |'
        return (f'# {seat.full}: scripted dry run\n\nThis report was written by the scripted backend, not by an AI. It only proves the bench works.\n\n'
                f'- Beats answered: {seat.stats["beats"]}\n- Taps: {seat.stats["taps"]}\n- Lines said: {seat.stats["says"]}\n\n'
                f'| Beat | Kind | What |\n| --- | --- | --- |\n{rows}\n\n**Mood line:** {moods}\n'), {'in': 0, 'out': 0}


def make_brain(kind, model, workdir):
    if kind == 'api':
        return ApiBrain(model)
    if kind == 'cli':
        return CliBrain(model, workdir)
    return ScriptedBrain()

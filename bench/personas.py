"""The eight AI playtesters: who they are to the bench, their default hands, and the lineups.

Each player's character lives in .claude/agents/playtester-<key>.md (the same file works as a Claude Code
agent). This file only holds what the bench needs on top: the knobs for their thumbs and eyes, which the
dashboard can change while they play.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
AGENTS = ROOT / '.claude' / 'agents'

# key: file name stem after "playtester-"
#   react      seconds from seeing something to the thumb moving (mean)
#   react_var  how much that wobbles
#   mash       taps a second at full effort
#   wrong      chance that one tap lands on the wrong thing (0.033 = 1 in 30)
#   wrong_ramp added to `wrong` every round (drinks)
#   aim        degrees of wobble on a stick or crosshair
#   think      seconds of game time spent deciding before tapping (min, max), on top of reading
#   look_away  share of quiet moments spent not looking at the phone
#   chatty     0..1, how often they get a beat while just watching
#   type_cps   letters typed a second
#   effort     0..1, how hard they push in minigames
#   helper     who they ask for help, if anyone
PERSONAS = {
    'snack-table-sam': dict(hint='Sam', name='Snack Table Sam', short='Sam', color='#f0b429', emoji='chips',
        react=0.45, react_var=0.1, mash=6, wrong=0.033, wrong_ramp=0, aim=12, think=(1.5, 4), look_away=0.2, chatty=0.6, type_cps=4, effort=0.9, helper=None),
    'rgb-randy': dict(hint='RandyTTV', name='RGB Randy', short='Randy', color='#3fd1c8', emoji='controller',
        react=0.22, react_var=0.04, mash=10, wrong=0.005, wrong_ramp=0, aim=4, think=(0.6, 2), look_away=0.1, chatty=0.5, type_cps=8, effort=1.0, helper=None),
    'is-it-my-turn-doris': dict(hint='Doris Ann', name='Is-It-My-Turn Doris', short='Doris', color='#e86fa8', emoji='glasses',
        react=0.9, react_var=0.25, mash=3, wrong=0.125, wrong_ramp=0, aim=25, think=(4, 9), look_away=0.5, chatty=0.7, type_cps=1.2, effort=0.7, helper='snack-table-sam'),
    'last-call-larry': dict(hint='LARRY!!!', name='Last Call Larry', short='Larry', color='#e8553a', emoji='cup',
        react=0.6, react_var=0.3, mash=12, wrong=0.16, wrong_ramp=0.02, aim=30, think=(0.4, 4), look_away=0.35, chatty=0.9, type_cps=3, effort=0.85, helper=None),
    'chip-shoulderson': dict(hint='no', name='Chip Shoulderson', short='Chip', color='#8a8a9a', emoji='frown',
        react=0.3, react_var=0.06, mash=8, wrong=0.01, wrong_ramp=0, aim=6, think=(1.5, 4), look_away=0.3, chatty=0.5, type_cps=6, effort=0.8, helper=None),
    'otis-out-of-bounds': dict(hint='<b>OTIS</b>', name='Otis Out-of-Bounds', short='Otis', color='#5bb04a', emoji='bug',
        react=0.3, react_var=0.06, mash=9, wrong=0.0, wrong_ramp=0, aim=6, think=(0.8, 2.5), look_away=0.05, chatty=0.4, type_cps=7, effort=0.9, helper=None),
    'grieferella': dict(hint='Hosto', name='Grieferella', short='Ella', color='#8a5bd1', emoji='devil',
        react=0.32, react_var=0.07, mash=9, wrong=0.01, wrong_ramp=0, aim=6, think=(2, 6), look_away=0.1, chatty=0.7, type_cps=6, effort=0.9, helper=None),
    'sweaty-betty': dict(hint='BETTY', name='Sweaty Betty', short='Betty', color='#4a6fd1', emoji='trophy',
        react=0.24, react_var=0.04, mash=10, wrong=0.005, wrong_ramp=0, aim=4, think=(0.8, 2.5), look_away=0.05, chatty=0.5, type_cps=6, effort=1.0, helper=None),
}
ORDER = list(PERSONAS)

LINEUPS = {
    'full': ORDER,
    'game-night': ['snack-table-sam', 'is-it-my-turn-doris', 'last-call-larry', 'rgb-randy', 'sweaty-betty'],
    'first-timers': ['snack-table-sam', 'is-it-my-turn-doris'],
    'stress': ['otis-out-of-bounds', 'grieferella', 'last-call-larry', 'chip-shoulderson'],
    'balance': ['rgb-randy', 'sweaty-betty'],
}
LINEUP_NOTES = {
    'full': 'All 8. The dress rehearsal.',
    'game-night': 'A typical party: Sam, Doris, Larry, Randy, Betty.',
    'first-timers': 'Onboarding only: Sam and Doris, plus bots.',
    'stress': 'Bugs and griefing: Otis, Grieferella, Larry, Chip, plus bots.',
    'balance': 'Skill and economy: Randy and Betty, plus bots.',
}

KNOBS = ['react', 'react_var', 'mash', 'wrong', 'wrong_ramp', 'aim', 'look_away', 'chatty', 'type_cps', 'effort']


def agent_prompt(key):
    """The character sheet: the agent file without its front matter."""
    f = AGENTS / f'playtester-{key}.md'
    t = f.read_text(encoding='utf-8')
    return re.sub(r'^---\n.*?\n---\n', '', t, count=1, flags=re.S).strip()


def defaults():
    out = {}
    for k, p in PERSONAS.items():
        d = {kk: p[kk] for kk in KNOBS}
        d['think_min'], d['think_max'] = p['think']
        d['model'] = ''
        d['enabled'] = True
        out[k] = d
    return out

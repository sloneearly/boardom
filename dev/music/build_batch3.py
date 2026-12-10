"""Writes the Bosca Ceoil (.ceol v3) song files for BOARDOM's minigame music (batch 3).

Every part is written here at the pitch it should SOUND. Some Bosca Ceoil presets play away from the written note
(measured from a test export, see SHIFT), and the builder moves those parts so they sound where they are written here.
Notes are (pitch name, step, length), 16th-note steps. Run it, then open each file in Bosca Ceoil Blue and export.
usage: python3 build_batch3.py   (writes into out/ next to this file)"""
import os, json

NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def m(n):
    if isinstance(n, int): return n
    p = NAMES[n[0]]; i = 1
    while n[i] in '#b': p += 1 if n[i] == '#' else -1; i += 1
    return p + 12 * (int(n[i:]) + 1)

# preset: (number, type, palette) exactly as Bosca Ceoil Blue 3.1.2 writes them, so a save gives back the same file
PRESET = {
    'pulse': (138, 0, 4), 'square': (133, 0, 0), 'trumpet': (56, 0, 2), 'trombone': (57, 0, 3), 'tuba': (58, 0, 4),
    'honky': (3, 0, 3), 'celesta': (8, 0, 2), 'xylo': (13, 0, 1), 'clean': (27, 0, 3), 'pizz': (45, 0, 3),
    'upright': (32, 0, 2), 'clarinet': (71, 0, 5), 'harpsi': (6, 0, 0), 'vibes': (11, 0, 5), 'drive_gtr': (29, 0, 5),
    'sawlead': (81, 0, 3), 'synbass': (38, 0, 2), 'brass': (61, 0, 1), 'orchhit': (55, 0, 1), 'organ': (18, 0, 0),
    'steel': (25, 0, 1), 'pickbass': (34, 0, 4), 'harmonica': (22, 0, 4), 'church': (19, 0, 1), 'oohs': (53, 0, 5),
    'tubular': (14, 0, 2), 'fretless': (35, 0, 5), 'kit': (363, 1, 20), 'midikit': (365, 1, 20),
}
# how far above the written note each preset sounds, in semitones (from the test export; everything else plays as written)
SHIFT = {'pulse': 24, 'orchhit': 24}
# MIDI drum kit rows
BD, SIDE, SN, CLAP, HH, OHH, CRASH, RIDE, TAMB, COW, VIBRA, WOODH, WOODL, CLAVES, CAST, FLOOR, LTOM, MTOM, HTOM, BTAP, BSWIRL, SPLASH = \
    11, 13, 14, 15, 18, 22, 25, 27, 30, 32, 34, 52, 53, 51, 6, 17, 21, 23, 26, 1, 2, 31
# Simple drum kit rows
K, K2, S, S2, OH, H, CR = 0, 1, 3, 4, 5, 6, 7

class Song:
    def __init__(s, name, bpm, patlen, barlen, effect, amount, swing=0):
        s.name, s.bpm, s.patlen, s.barlen, s.effect, s.amount, s.swing = name, bpm, patlen, barlen, effect, amount, swing
        s.inst, s.kind, s.pats, s.pname, s.bars = [], [], [], {}, []
    def instrument(s, kind, vol=200, cutoff=128):
        s.inst.append(list(PRESET[kind]) + [cutoff, 0, vol]); s.kind.append(kind); assert len(s.inst) <= 16; return len(s.inst) - 1
    def pat(s, name, inst, notes):
        assert name not in s.pname, name
        sh = SHIFT.get(s.kind[inst], 0); drums = s.kind[inst] in ('kit', 'midikit'); ns = []
        for (p, st, ln) in notes:
            assert 0 <= st and st + ln <= s.patlen and ln >= 1, (s.name, name, p, st, ln)
            w = (p if drums else m(p) - sh)
            assert 0 <= w <= 104, (s.name, name, p, w)
            ns.append([w, ln, st, 0])
        if drums: ns = list({(n[0], n[2]): n for n in ns}.values())   # a drum hit written twice is one hit
        ns.sort(key=lambda n: (n[0], n[2]))
        assert len({(n[0], n[2]) for n in ns}) == len(ns), 'duplicate note in ' + name
        s.pats.append(dict(name=name, inst=inst, notes=ns)); s.pname[name] = len(s.pats) - 1; return name
    def bar(s, *names):
        names = [n for n in names if n]; assert len(names) <= 8, names
        s.bars.append([s.pname[n] for n in names] + [-1] * (8 - len(names)))
    def text(s):
        v = [3, s.swing, s.effect, s.amount, s.bpm, s.patlen, s.barlen, len(s.inst)]
        for i in s.inst: v += i
        v.append(len(s.pats))
        for p in s.pats:
            v += [0, 0, p['inst'], 0, len(p['notes'])]
            for n in p['notes']: v += n
            v.append(0)
        v += [len(s.bars), 0, len(s.bars)]
        for b in s.bars: v += b
        return ','.join(map(str, v)) + ','
    def seconds(s): return len(s.bars) * s.patlen * 15 / s.bpm
    def sounding(s, bar):
        """(sounding pitch, step, length, pattern) for every pitched note in one arrangement column"""
        out = []
        for ch in s.bars[bar]:
            if ch < 0: continue
            p = s.pats[ch]; k = s.kind[p['inst']]
            if k in ('kit', 'midikit'): continue
            out += [(w + SHIFT.get(k, 0), st, ln, p['name']) for (w, ln, st, _) in p['notes']]
        return out
    def clashes(s):
        """half-step rubs between different parts that ring together for 3+ steps: worth a look, not always wrong"""
        out = []
        for bi in range(len(s.bars)):
            grid = {}
            for (p, st, ln, nm) in s.sounding(bi):
                for t in range(st, st + ln): grid.setdefault(t, []).append((p, nm))
            run = {}
            for t, ps in grid.items():
                for i in range(len(ps)):
                    for j in range(i + 1, len(ps)):
                        if ps[i][1] != ps[j][1] and abs(ps[i][0] - ps[j][0]) % 12 in (1, 11):
                            key = tuple(sorted((ps[i], ps[j]))); run[key] = run.get(key, 0) + 1
            out += [(bi + 1, k, n) for k, n in run.items() if n >= 3]
        return out

def up(notes, n): return [(m(p) + n, st, ln) for (p, st, ln) in notes]
def chord(v, hits, ln): return [(p, h, ln) for h in hits for p in v]
def seq(*parts):
    """chords over time: seq((voicing, start, end, hits_rel, len), ...) -> notes"""
    out = []
    for v, a, b, hits, ln in parts:
        for h in hits:
            if a + h < b: out += [(p, a + h, min(ln, b - a - h)) for p in v]
    return out
def drum(**rows): return [(r, st, 1) for r, sts in rows.items() for st in sts] if False else None
def hits(row, steps, ln=1): return [(row, st, ln) for st in steps]
def ev(a, b, n): return list(range(a, b, n))

SONGS = []
# ===================================================================== SHOWTIME: the party games, a galop in D major
T = Song('boardom_showtime', 152, 32, 4, 2, 18)
lead = T.instrument('pulse', 150, 110); tpt = T.instrument('trumpet', 175); tbn = T.instrument('trombone', 160); tuba = T.instrument('tuba', 175)
pno = T.instrument('honky', 215); cel = T.instrument('celesta', 190); xyl = T.instrument('xylo', 256); dr = T.instrument('midikit', 200)
A1 = [('D5',0,2),('D5',2,1),('F#5',3,3),('A5',6,2),('A5',8,2),('A5',10,1),('C#6',11,3),('A5',14,2),('D6',16,4),('C#6',20,2),('A5',22,4),('F5',27,1),('F#5',28,3)]
AN = [('E5',0,2),('E5',2,1),('G5',3,3),('B5',6,2),('A5',8,2),('A5',10,1),('F#5',11,3),('E5',14,2),('D5',16,2),('F#5',18,2),('A5',20,2),('D6',22,4),('B5',26,2),('A5',28,4)]
CD = [('E5',0,2),('E5',2,1),('G5',3,3),('B5',6,2),('A5',8,2),('A5',10,1),('C#6',11,3),('E6',14,2),('D6',16,6),('A5',22,2),('F5',26,1),('F#5',27,1),('D5',28,4)]
B1 = [('Bb4',0,2),('Bb4',2,1),('D5',3,3),('F5',6,2),('F5',8,2),('F5',10,1),('A5',11,3),('F5',14,2),('Bb5',16,4),('A5',20,2),('F5',22,4),('Db5',27,1),('D5',28,3)]
B2 = [('C5',0,2),('C5',2,1),('Eb5',3,3),('G5',6,2),('F5',8,2),('F5',10,1),('D5',11,3),('C5',14,2),('Bb4',16,2),('D5',18,2),('F5',20,2),('Bb5',22,6)]
BR = [('G5',0,4),('A5',4,2),('Bb5',6,2),('C6',8,4),('Bb5',12,2),('G5',14,2)]
PU = [('A4',24,2),('B4',26,2),('C#5',28,2),('D5',30,2)]
V = dict(D=['A3','D4','F#4'], A7=['G3','C#4','E4'], G=['G3','B3','D4'], Em=['G3','B3','E4'], Bb=['Bb3','D4','F4'], F7=['A3','Eb4','F4'],
         Eb=['G3','Bb3','Eb4'], Cm=['G3','C4','Eb4'], Gm=['G3','Bb3','D4'], C7=['G3','Bb3','E4'], A7s=['G3','C#4','F4'])
R = dict(D=('D2','A2'), A7=('A1','E2'), G=('G2','D2'), Em=('E2','B1'), Bb=('Bb1','F2'), F7=('F2','C2'), Eb=('Eb2','Bb1'), Cm=('C2','G2'), Gm=('G2','D2'), C7=('C2','G2'), A7s=('A1','F2'))
def galop(names):        # four chords, eight steps each: tuba on the beat (root, fifth), piano on the offbeats
    pn, tb = [], []
    for i, c in enumerate(names):
        a = i * 8; pn += chord(V[c], [a + 2, a + 6], 1); tb += [(R[c][0], a, 3), (R[c][1], a + 4, 3)]
    return pn, tb
for nm, cs in [('gA', ['D','A7','G','A7']), ('gN', ['Em','A7','D','A7']), ('gC', ['Em','A7','D','D']), ('gB1', ['Bb','F7','Eb','F7']),
               ('gB2', ['Cm','F7','Bb','Bb']), ('gBR', ['Gm','C7','A7s','A7s'])]:
    pn, tb = galop(cs); T.pat('P' + nm, pno, pn); T.pat('T' + nm, tuba, tb)
T.pat('Pbrk', pno, chord(V['A7'], [0, 6, 12], 2)); T.pat('Tbrk', tuba, [('A1',0,2),('A1',6,2),('A1',12,2),('A1',16,3),('B1',20,3),('C#2',24,3),('E2',28,3)])
T.pat('L_A', lead, A1); T.pat('L_N', lead, AN); T.pat('L_C', lead, CD); T.pat('L_pu', lead, PU)
T.pat('T_A', tpt, A1); T.pat('T_N', tpt, AN); T.pat('T_C', tpt, CD); T.pat('T_B1', tpt, B1); T.pat('T_B2', tpt, B2); T.pat('T_BR', tpt, BR)
T.pat('B_B1', tbn, up(B1, -12)); T.pat('B_B2', tbn, up(B2, -12)); T.pat('B_A', tbn, up(A1, -12)); T.pat('B_C', tbn, up(CD, -12))
blip = lambda notes: [(p, st, 1) for (p, st, ln) in notes]   # the chip lead plays only the attack of each note: a toy echo of the trumpet
T.pat('L_Ab', lead, up(blip(A1), 12)); T.pat('L_Nb', lead, up(blip(AN), 12))
wt = ['A4','B4','C#5','D#5','F5','G5','A5','B5']
T.pat('X_run', xyl, [(p, 16 + 2 * i, 2) for i, p in enumerate(wt)]); T.pat('C_run', cel, [(p, 16 + 2 * i, 2) for i, p in enumerate(wt)])
T.pat('X_pu', xyl, PU); T.pat('X_A', xyl, up(blip(A1), 12))
beat = hits(BD, [0, 8, 16, 24]) + hits(SN, [4, 12, 20, 28]) + hits(HH, ev(0, 32, 2))
T.pat('D_A', dr, beat); T.pat('D_Ac', dr, beat + hits(CRASH, [0])); T.pat('D_T', dr, beat + hits(TAMB, [4, 12, 20, 28]) + hits(CRASH, [0]))
T.pat('D_Tn', dr, beat + hits(TAMB, [4, 12, 20, 28])); T.pat('D_B', dr, beat + hits(WOODH, [2, 6, 10, 14, 18, 22, 26, 30]) + hits(CRASH, [0]))
T.pat('D_Bn', dr, beat + hits(WOODH, [2, 6, 10, 14, 18, 22, 26, 30]))
T.pat('D_brk', dr, hits(BD, [0, 6, 12]) + hits(CRASH, [0]) + hits(SN, [16, 18, 20, 22, 24, 25, 26, 27, 28, 29, 30, 31]) + hits(VIBRA, [12]))
T.bar('L_A', 'PgA', 'TgA', 'D_Ac'); T.bar('L_N', 'PgN', 'TgN', 'D_A'); T.bar('L_A', 'PgA', 'TgA', 'D_A'); T.bar('L_C', 'PgC', 'TgC', 'D_A')
T.bar('T_A', 'L_Ab', 'PgA', 'TgA', 'D_T'); T.bar('T_N', 'L_Nb', 'PgN', 'TgN', 'D_Tn'); T.bar('T_A', 'B_A', 'X_A', 'PgA', 'TgA', 'D_Tn'); T.bar('T_C', 'B_C', 'PgC', 'TgC', 'D_Tn')
T.bar('T_B1', 'B_B1', 'PgB1', 'TgB1', 'D_B'); T.bar('T_B2', 'B_B2', 'PgB2', 'TgB2', 'D_Bn'); T.bar('T_BR', 'X_run', 'C_run', 'PgBR', 'TgBR', 'D_Bn'); T.bar('L_pu', 'X_pu', 'Pbrk', 'Tbrk', 'D_brk')
SONGS.append(T)

# ===================================================================== UNDER THE TABLE: bluffing, greed, heists, duels. Spy lounge in D minor
U = Song('boardom_undertable', 100, 32, 4, 2, 32, swing=-4)
cl = U.instrument('clarinet', 165); gt = U.instrument('clean', 215); bs = U.instrument('upright', 215); vb = U.instrument('vibes', 175)
pz = U.instrument('pizz', 256); dk = U.instrument('midikit', 185)
RIFF = [('D3',0,3),('F3',4,1),('A3',6,2),('G#3',8,2),('A3',10,2),('F3',12,2),('E3',14,2),('D3',16,3),('F3',20,1),('A3',22,2),('Bb3',24,2),('A3',26,2),('G#3',28,2),('E3',30,2)]
U.pat('riff', gt, RIFF)
U.pat('riff_cut', gt, [n for n in RIFF if n[1] < 16])
UA1 = [('D5',0,2),('D5',2,1),('F5',3,3),('A5',6,2),('A5',8,2),('A5',10,1),('C#6',11,3),('A5',14,2),('D6',16,4),('C#6',20,2),('A5',22,4),('E5',27,1),('F5',28,3)]
UA2 = [('G5',0,2),('G5',2,1),('Bb5',3,3),('D6',6,2),('C#6',8,2),('C#6',10,1),('E6',11,3),('C#6',14,2),('D6',16,6),('A5',22,2),('F5',24,2),('E5',26,2),('D5',28,4)]
UA4 = UA2[:8] + [('D6',16,4),('C#6',20,2),('Bb5',22,2),('A5',24,8)]
UB1 = [('D5',0,6),('F5',6,2),('A5',8,4),('G5',12,4),('E5',16,6),('G5',22,2),('Bb5',24,4),('A5',28,4)]
UB2 = [('D5',0,6),('F5',6,2),('A5',8,4),('D6',12,4),('C#6',16,4),('A5',20,2),('E5',22,2),('G5',24,4),('F5',28,2),('E5',30,2)]
for nm, mel in [('A1', UA1), ('A2', UA2), ('A4', UA4)]: U.pat('C' + nm, cl, mel)
U.pat('VB1', vb, UB1); U.pat('VB2', vb, UB2); U.pat('Z1', pz, UA1); U.pat('Z2', pz, UA2)
W = dict(Dm=['F3','A3','D4'], DmM=['F3','A3','C#4'], Gm6=['G3','Bb3','E4'], A7=['G3','C#4','E4'], A7b9=['G3','Bb3','C#4'], Bbm7=['F3','A3','D4'], Gm=['G3','Bb3','D4'])
chs = lambda *parts: seq(*[(W[c], a, b, [0, 6], 3 if b - a > 8 else 2) for c, a, b in parts])
U.pat('VcA1', vb, chs(('Dm',0,8),('DmM',8,16),('Gm6',16,24),('A7',24,32))); U.pat('VcA2', vb, chs(('Gm',0,8),('A7',8,16),('Dm',16,32)))
U.pat('VcA4', vb, chs(('Gm',0,8),('A7',8,16),('Bbm7',16,24),('A7',24,32))); U.pat('VcB1', vb, chs(('Bbm7',0,16),('A7b9',16,32)))
U.pat('VcB2', vb, chs(('Gm6',0,16),('A7',16,32)))
U.pat('VcA1s', vb, chs(('Dm',0,8),('DmM',8,16),('Gm6',16,24))); U.pat('VcA2s', vb, chs(('Gm',0,8),('A7',8,16),('Dm',16,24)))
def walk(*notes): return [(p, 4 * i, 3) for i, p in enumerate(notes)]
U.pat('wA1', bs, walk('D2','F2','A2','C#2','G2','Bb2','A1','C#2'))
U.pat('wA2', bs, walk('G2','Bb2','A1','C#2','D2','F2','A2','A1'))
U.pat('wA4', bs, walk('G2','F2','A1','C#2','Bb1','D2','A1','C#2'))
U.pat('wB1', bs, walk('Bb1','D2','F2','A2','A1','C#2','E2','G2'))
U.pat('wB2', bs, walk('G2','Bb2','D2','E2','A1','C#2','E2','C#2'))
U.pat('wA1s', bs, walk('D2','F2','A2','C#2','G2','Bb2')); U.pat('wA2s', bs, walk('G2','Bb2','A1','C#2','D2','F2'))
U.pat('wRiff', bs, [('D2',0,4),('A1',6,2),('D2',8,4),('C#2',12,2),('D2',16,4),('A1',22,2),('Bb1',24,4),('A1',28,4)])
U.pat('wFreeze', bs, [('D2',0,4),('A1',6,2),('D2',8,4),('C#2',12,2),('A1',28,4)])
brush = hits(BSWIRL, [0, 8, 16, 24], 4) + hits(BTAP, [2, 6, 10, 14, 18, 22, 26, 30]) + hits(SIDE, [4, 12, 20, 28]) + hits(BD, [0, 16])
ride = hits(RIDE, [0, 4, 6, 8, 12, 14, 16, 20, 22, 24, 28, 30]) + hits(SIDE, [4, 12, 20, 28]) + hits(BD, [0, 8, 16, 24])
U.pat('Dbr', dk, brush); U.pat('Dbr_s', dk, [h for h in brush if h[1] < 24]); U.pat('Dride', dk, ride)
U.pat('Dfreeze', dk, [h for h in brush if h[1] < 16] + hits(WOODL, [16, 20, 24]) + hits(BTAP, [28, 30]))
U.pat('Dride_x', dk, ride + hits(SPLASH, [0]))
U.bar('riff', 'wRiff', 'Dbr'); U.bar('riff', 'wRiff', 'Dbr')
U.bar('CA1', 'VcA1', 'wA1', 'Dbr'); U.bar('CA2', 'VcA2', 'wA2', 'Dbr'); U.bar('CA1', 'VcA1', 'wA1', 'Dbr'); U.bar('CA4', 'VcA4', 'wA4', 'Dbr')
U.bar('VB1', 'VcB1', 'wB1', 'Dride_x'); U.bar('VB2', 'VcB2', 'wB2', 'Dride')
U.bar('CA1', 'Z1', 'VcA1s', 'wA1s', 'Dbr_s'); U.bar('CA2', 'Z2', 'VcA2s', 'wA2s', 'Dbr_s')     # stop-time: the band freezes for the last two beats
U.bar('riff', 'wRiff', 'Dbr'); U.bar('riff_cut', 'wFreeze', 'Dfreeze')
SONGS.append(U)

# ===================================================================== LIGHTS, CAMERA, MAYHEM: the brawls and shooters. Gallop rock in D minor
M = Song('boardom_mayhem', 160, 32, 4, 5, 55)
gt = M.instrument('drive_gtr', 185); sb = M.instrument('synbass', 190); ld = M.instrument('sawlead', 160); br = M.instrument('brass', 180)
oh = M.instrument('orchhit', 150); sq = M.instrument('square', 120, 100); dk = M.instrument('kit', 215)
def pw(root, st, ln): return [(m(root), st, ln), (m(root) + 7, st, ln), (m(root) + 12, st, ln)]
def gallop(root, a): return pw(root, a, 2) + pw(root, a + 2, 1) + pw(root, a + 3, 1) + pw(root, a + 4, 2) + pw(root, a + 6, 1) + pw(root, a + 7, 1)
def eighths(root, a, b): return [(root, st, 1) for st in range(a, b, 2)]
RIFF_G = gallop('D3', 0) + pw('F3', 8, 2) + pw('G3', 10, 2) + gallop('D3', 12)[:9] + gallop('D3', 16) + pw('Bb2', 24, 4) + pw('C3', 28, 4)
M.pat('gRiff', gt, RIFF_G); M.pat('bRiff', sb, eighths('D2', 0, 8) + [('F2',8,2),('G2',10,2)] + eighths('D2', 12, 24) + [('Bb1',24,2),('Bb1',26,2),('C2',28,2),('C2',30,2)])
MA1 = [('D5',0,2),('D5',2,1),('F5',3,3),('A5',6,2),('A5',8,2),('A5',10,1),('C6',11,3),('A5',14,2),('D6',16,4),('C6',20,2),('A5',22,4),('E5',27,1),('F5',28,3)]
MA2 = [('F5',0,2),('F5',2,1),('Bb5',3,3),('D6',6,2),('C6',8,2),('C6',10,1),('G5',11,3),('E5',14,2),('E5',16,4),('G5',20,2),('C#6',22,4),('A5',26,6)]
MA4 = MA2[:8] + [('D6',16,8),('A5',24,4),('D6',28,4)]
M.pat('L1', ld, MA1); M.pat('L2', ld, MA2); M.pat('L4', ld, MA4)
M.pat('Lo1', sq, up(MA1, 12)); M.pat('Lo2', sq, up(MA2, 12)); M.pat('Lo4', sq, up(MA4, 12))
M.pat('Br1', br, up(MA1, -12)); M.pat('Br2', br, up(MA2, -12)); M.pat('Br4', br, up(MA4, -12))
M.pat('g2', gt, pw('Bb2', 0, 2) + pw('Bb2', 2, 1) + pw('Bb2', 3, 1) + pw('Bb2', 4, 2) + pw('C3', 8, 2) + pw('C3', 10, 1) + pw('C3', 11, 1) + pw('C3', 12, 2) + gallop('A2', 16) + pw('A2', 24, 4) + pw('A2', 28, 4))
M.pat('b2', sb, eighths('Bb1', 0, 8) + eighths('C2', 8, 16) + eighths('A1', 16, 32))
M.pat('g4', gt, pw('Bb2', 0, 2) + pw('Bb2', 2, 1) + pw('Bb2', 3, 1) + pw('Bb2', 4, 2) + pw('C3', 8, 2) + pw('C3', 10, 1) + pw('C3', 11, 1) + pw('C3', 12, 2) + gallop('D3', 16) + gallop('D3', 24))
M.pat('b4', sb, eighths('Bb1', 0, 8) + eighths('C2', 8, 16) + eighths('D2', 16, 32))
MB1 = [('A5',0,2),('A5',2,1),('B5',3,3),('C#6',6,2),('D6',8,4),('C#6',12,2),('B5',14,2),('G#5',16,6),('B5',22,2),('E6',24,8)]
MB2 = [('A5',0,2),('A5',2,1),('B5',3,3),('C#6',6,2),('E6',8,4),('D6',12,2),('C#6',14,2),('B5',16,4),('G#5',20,4),('E5',24,4),('F#5',28,4)]
MB4 = [('A5',0,2),('A5',2,1),('B5',3,3),('C#6',6,2),('E6',8,4),('D6',12,2),('C#6',14,2),('D6',16,4),('F6',20,4),('E6',24,4),('C6',28,4)]
M.pat('BB1', br, MB1); M.pat('BB2', br, MB2); M.pat('BB4', br, MB4); M.pat('LB1', ld, up(MB1, -12)); M.pat('LB2', ld, up(MB2, -12)); M.pat('LB4', ld, up(MB4, -12))
lyd = lambda r1, r2: pw(r1, 0, 2) + pw(r1, 3, 1) + pw(r1, 6, 2) + pw(r1, 8, 2) + pw(r1, 11, 1) + pw(r1, 14, 2) + pw(r2, 16, 2) + pw(r2, 19, 1) + pw(r2, 22, 2) + pw(r2, 24, 2) + pw(r2, 27, 1) + pw(r2, 30, 2)
M.pat('gB', gt, lyd('D3', 'E3')); M.pat('bB', sb, eighths('D2', 0, 16) + eighths('E2', 16, 32))
M.pat('gB4', gt, lyd('D3', 'E3')[:18] + pw('Bb2', 16, 4) + pw('Bb2', 20, 2) + pw('C3', 24, 4) + pw('C3', 28, 4)); M.pat('bB4', sb, eighths('D2', 0, 16) + eighths('Bb1', 16, 24) + eighths('C2', 24, 32))
M.pat('hitD', oh, [('D4', 0, 4)]); M.pat('hitBC', oh, [('Bb3', 16, 4), ('C4', 24, 4)])
arp = ['D5','F5','A5','D6','A5','F5','D5','A4']
M.pat('arp', sq, [(arp[i % 8], i, 1) for i in range(32)])
arp2 = ['Bb4','D5','F5','Bb5','F5','D5','Bb4','F4'] * 2 + ['C5','E5','G5','C6','G5','E5','C5','G4'] * 2
M.pat('arp2', sq, [(arp2[i], i, 1) for i in range(32)]); M.pat('gHold', gt, pw('D3', 0, 16) + pw('C3', 16, 8) + pw('Bb2', 24, 8)); M.pat('bHold', sb, [('D2',0,16),('C2',16,8),('Bb1',24,8)])
M.pat('gHold2', gt, pw('Bb2', 0, 16) + pw('C3', 16, 16)); M.pat('bHold2', sb, [('Bb1',0,16),('C2',16,16)])
rock = hits(K, [0, 3, 6, 8, 11, 14, 16, 19, 22, 24, 27, 30]) + hits(S, [4, 12, 20, 28]) + hits(H, ev(0, 32, 2))
M.pat('Dr', dk, rock); M.pat('Drc', dk, rock + hits(CR, [0])); M.pat('Dr_oh', dk, rock + hits(OH, [14, 30]))
M.pat('Dhalf', dk, hits(K, [0, 16]) + hits(S, [8, 24]) + hits(H, ev(0, 32, 4)) + hits(CR, [0]))
M.pat('Droll', dk, hits(K, [0, 16]) + hits(S, [8]) + hits(S, ev(16, 32, 1)) + hits(S2, [28, 29, 30, 31]))
M.pat('Dfill', dk, rock[:8] + hits(S, [4, 12]) + hits(H, ev(0, 16, 2)) + hits(S2, ev(16, 32, 2)) + hits(S, [24, 26, 28, 29, 30, 31]) + hits(K, [16, 20, 24]))
M.bar('gRiff', 'bRiff', 'hitD', 'Drc'); M.bar('gRiff', 'bRiff', 'Dr_oh')
M.bar('L1', 'gRiff', 'bRiff', 'Drc'); M.bar('L2', 'g2', 'b2', 'Dr'); M.bar('L1', 'gRiff', 'bRiff', 'Dr'); M.bar('L4', 'g4', 'b4', 'Dr_oh')
M.bar('BB1', 'LB1', 'gB', 'bB', 'hitD', 'Drc'); M.bar('BB2', 'LB2', 'gB', 'bB', 'Dr'); M.bar('BB1', 'LB1', 'gB', 'bB', 'Dr'); M.bar('BB4', 'LB4', 'gB4', 'bB4', 'hitBC', 'Dr_oh')
M.bar('arp', 'gHold', 'bHold', 'hitD', 'Dhalf'); M.bar('arp2', 'gHold2', 'bHold2', 'Droll')
M.bar('L1', 'Lo1', 'Br1', 'gRiff', 'bRiff', 'hitD', 'Drc'); M.bar('L2', 'Lo2', 'Br2', 'g2', 'b2', 'Dr'); M.bar('L1', 'Lo1', 'Br1', 'gRiff', 'bRiff', 'Dr'); M.bar('L4', 'Lo4', 'Br4', 'g4', 'b4', 'Dfill')
SONGS.append(M)

# ===================================================================== JOYRIDE: the driving games. Road rock in D Mixolydian that swerves up to E flat
J = Song('boardom_joyride', 138, 32, 4, 1, 28)
hm = J.instrument('harmonica', 256); og = J.instrument('organ', 115, 72); st = J.instrument('steel', 150, 96); pb = J.instrument('pickbass', 215)   # organ and guitar kept dark so the harmonica sits on top
sq = J.instrument('square', 110, 100); squ = J.instrument('square', 95, 84); dk = J.instrument('midikit', 200)   # squ: a soft chip double under the harmonica, which is a quiet preset
O = dict(D=['F#4','A4','D5'], C=['E4','G4','C5'], G=['D4','G4','B4'], Em7=['D4','G4','B4'], A7=['E4','G4','C#5'], Bm=['D4','F#4','B4'], A=['E4','A4','C#5'], Asus=['E4','A4','D5'])
GT = dict(D=['D3','A3','D4','F#4'], C=['C3','G3','C4','E4'], G=['G2','D3','G3','B3'], Em7=['E3','B3','D4','G4'], A7=['A2','E3','G3','C#4'], Bm=['B2','F#3','B3','D4'], A=['A2','E3','A3','C#4'], Asus=['A2','E3','A3','D4'])
BASS = dict(D='D2', C='C2', G='G2', Em7='E2', A7='A1', Bm='B1', A='A1', Asus='A1')
def road(spans, shift=0):
    o, g, b = [], [], []
    for c, a, z in spans:
        o += [(m(p) + shift, a, z - a) for p in O[c]]
        g += [(m(p) + shift, s, 1) for s in range(a, z, 2) for p in GT[c]]
        r = m(BASS[c]) + shift; b += [(r if (s // 2) % 4 != 3 else r + 12, s, 1) for s in range(a, z, 2)]
    return o, g, b
def road_pats(nm, spans, shift=0):
    o, g, b = road(spans, shift); J.pat('O' + nm, og, o); J.pat('G' + nm, st, g); J.pat('B' + nm, pb, b); return 'O' + nm, 'G' + nm, 'B' + nm
JA1 = [('D5',0,2),('D5',2,1),('F#5',3,3),('A5',6,2),('A5',8,2),('A5',10,1),('C6',11,3),('A5',14,2),('D6',16,4),('C6',20,2),('A5',22,4),('F5',27,1),('F#5',28,3)]
JA2 = [('E5',0,2),('E5',2,1),('G5',3,3),('B5',6,2),('A5',8,2),('A5',10,1),('F#5',11,3),('E5',14,2),('D5',16,2),('E5',18,2),('F#5',20,2),('A5',22,4),('G5',26,2),('F#5',28,4)]
JB1 = [('F#5',0,8),('E5',8,4),('D5',12,4),('B4',16,8),('C#5',24,4),('E5',28,4)]
JB2 = [('D5',0,8),('F#5',8,4),('A5',12,4),('G5',16,8),('A5',24,8)]
FILL = [('D5',16,1),('F5',17,1),('G5',18,2),('A5',20,2),('C6',22,2),('A5',24,2),('F5',26,1),('F#5',27,1),('D5',28,4)]
vamp = [('D', 0, 16), ('C', 16, 24), ('G', 24, 28), ('D', 28, 32)]; ans = [('Em7', 0, 8), ('A', 8, 16), ('D', 16, 32)]
I1 = road_pats('v', vamp); I2 = road_pats('a', ans); E1 = road_pats('ve', vamp, 1); E2 = road_pats('ae', ans, 1)
K1 = road_pats('b1', [('Bm', 0, 16), ('G', 16, 24), ('A', 24, 32)]); K2 = road_pats('b2', [('Bm', 0, 16), ('G', 16, 24), ('Asus', 24, 28), ('A', 28, 32)])
J.pat('H1', hm, JA1); J.pat('H2', hm, JA2); J.pat('H1e', hm, up(JA1, 1)); J.pat('H2e', hm, up(JA2, 1)); J.pat('HB1', hm, JB1); J.pat('HB2', hm, JB2); J.pat('Hfill', hm, FILL)
J.pat('S1', sq, up(JA1, 12)); J.pat('S2', sq, up(JA2, 12))
J.pat('U1', squ, JA1); J.pat('U2', squ, JA2); J.pat('U1e', squ, up(JA1, 1)); J.pat('U2e', squ, up(JA2, 1)); J.pat('UB1', squ, JB1); J.pat('UB2', squ, JB2)
J.pat('Bswerve', pb, [(p, s, 1) for p, s in [('D2',0),('D2',2),('E2',4),('E2',6),('A1',8),('A1',10),('C#2',12),('C#2',14),('D2',16),('D2',18),('D2',20),('D2',22),('D2',24),('D#2',26),('E2',28),('F2',30)]])
train = hits(BD, [0, 8, 11]) + hits(BD, [16, 24, 27]) + hits(SN, [4, 12, 20, 28]) + hits(HH, ev(0, 32, 2)) + hits(TAMB, ev(2, 32, 4))
J.pat('Dt', dk, train); J.pat('Dtc', dk, train + hits(CRASH, [0])); J.pat('Dcow', dk, train + hits(COW, [0, 6, 12, 16, 22, 28]) + hits(CRASH, [0]))
J.pat('Dsw', dk, train[:6] + hits(SN, [4, 12]) + hits(HH, ev(0, 24, 2)) + hits(SN, [24, 25, 26, 27, 28, 29, 30, 31]) + hits(HTOM, [24, 26]) + hits(MTOM, [28, 30]))
J.pat('Dintro', dk, hits(BD, [0, 8, 16, 24]) + hits(HH, ev(0, 32, 2)) + hits(SIDE, [4, 12, 20, 28]))
J.bar(I1[0], I1[2], 'Dintro'); J.bar(*I1, 'Hfill', 'Dt')
J.bar('H1', 'U1', *I1, 'Dtc'); J.bar('H2', 'U2', *I2, 'Dt'); J.bar('H1', 'U1', *I1, 'Dt'); J.bar('H2', 'U2', I2[0], I2[1], 'Bswerve', 'Dsw')
J.bar('H1e', 'U1e', *E1, 'Dcow'); J.bar('H2e', 'U2e', *E2, 'Dt')                                    # the swerve: up a half step for four bars
J.bar('HB1', 'UB1', *K1, 'Dtc'); J.bar('HB2', 'UB2', *K2, 'Dt')
J.bar('H1', 'S1', *I1, 'Dtc'); J.bar('H2', 'S2', *I2, 'Dt'); J.bar('H1', 'S1', *I1, 'Dcow'); J.bar('H2', 'S2', *I2, 'Dt')
SONGS.append(J)

# ===================================================================== THE BASEMENT: the dungeon games. A skeleton jig in 6/8, the theme played backwards
B = Song('boardom_basement', 138, 24, 3, 2, 50)
xy = B.instrument('xylo', 256); pz = B.instrument('pizz', 256); ch = B.instrument('church', 140); oo = B.instrument('oohs', 120)
tb = B.instrument('tubular', 150); fl = B.instrument('fretless', 205); hp = B.instrument('harpsi', 170); dk = B.instrument('midikit', 190)
R1 = [('E5',0,1),('F5',1,1),('A5',2,2),('C#6',4,2),('D6',6,4),('A5',12,2),('C#6',14,2),('A5',16,2),('F5',18,2),('E5',20,1),('E5',21,3)]
R2 = [('D5',0,2),('F5',2,2),('A5',4,2),('G#5',6,2),('A5',8,4),('Bb5',12,2),('G5',14,2),('Eb5',16,2),('D5',18,6)]
R3 = [('E5',0,1),('F5',1,1),('A5',2,2),('C#6',4,2),('D6',6,4),('B5',12,2),('G#5',14,2),('F5',16,2),('D5',18,2),('B4',20,4)]
R4 = [('C#5',0,2),('E5',2,2),('G5',4,2),('Bb5',6,2),('A5',8,4),('G5',12,2),('F5',14,2),('E5',16,2),('C#5',18,2),('A4',20,4)]
for i, r in enumerate([R1, R2, R3, R4]):
    B.pat(f'X{i}', xy, r); B.pat(f'Z{i}', pz, r); B.pat(f'H{i}', hp, r)
OV = dict(Dm=['D4','F4','A4'], A7=['C#4','G4','A4'], Eb=['Eb4','G4','Bb4'], Gdim=['D4','F4','G#4','B4'], DmA=['D4','F4','A4'])
prog = [[('Dm', 0, 12), ('A7', 12, 24)], [('Dm', 0, 12), ('Eb', 12, 24)], [('Dm', 0, 12), ('Gdim', 12, 24)], [('A7', 0, 24)]]
ROOT = dict(Dm=('D2', 'A1'), A7=('A1', 'E2'), Eb=('Eb2', 'Bb1'), Gdim=('G#1', 'D2'))
for i, pr in enumerate(prog):
    B.pat(f'O{i}', ch, [(p, a, b - a - 1) for c, a, b in pr for p in OV[c]])
    B.pat(f'F{i}', fl, [(ROOT[c][0], s, 5) for c, a, b in pr for s in range(a, b, 12)] + [(ROOT[c][1], s + 6, 5) for c, a, b in pr for s in range(a, b, 12)])
    B.pat(f'V{i}', oo, [(p, a, b - a) for c, a, b in pr for p in OV[c][1:]])
B.pat('bell', tb, [('D4', 0, 12)]); B.pat('bell2', tb, [('A3', 0, 12), ('D4', 12, 12)])
AUG = [[('D5',0,6),('D5',6,3),('F5',9,3),('A5',12,12)], [('A5',0,6),('A5',6,3),('C#6',9,3),('A5',12,12)], [('D6',0,8),('C#6',8,4),('A5',12,12)], [('E5',0,4),('F5',4,8),('E5',12,12)]]
for i, a in enumerate(AUG): B.pat(f'G{i}', ch, a)
B.pat('Opedal', ch, [('D3', 0, 24)]); B.pat('OpedalA', ch, [('A2', 0, 24)])
jig = hits(FLOOR, [0, 12]) + hits(LTOM, [6, 18]) + hits(CAST, [3, 9, 15, 21])
B.pat('Dj', dk, jig); B.pat('Djc', dk, jig + hits(CLAVES, [2, 4, 8, 10, 14, 16, 20, 22])); B.pat('Dsoft', dk, hits(FLOOR, [0, 12]))
B.pat('Dend', dk, jig[:4] + hits(CLAVES, [12, 14, 16, 18, 20, 21, 22, 23]) + hits(VIBRA, [12]))
for i in range(4): B.bar(f'O{i}', f'F{i}', 'Dsoft', 'bell' if i in (0, 2) else None)
for i in range(4): B.bar(f'X{i}', f'Z{i}', f'O{i}', f'F{i}', 'Dj')
B.bar('G0', 'F0', 'V0', 'bell', 'Dsoft'); B.bar('G1', 'F3', 'V3', 'Dsoft'); B.bar('G2', 'F0', 'V0', 'bell2', 'Dsoft'); B.bar('G3', 'F3', 'V3', 'Dsoft')
for i in range(4): B.bar(f'X{i}', f'H{i}', f'V{i}', f'O{i}', f'F{i}', 'Djc' if i < 3 else 'Dend', 'bell' if i == 0 else None)
SONGS.append(B)

if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'out'), exist_ok=True)
    info = {}
    for s in SONGS:
        open(os.path.join(here, 'out', s.name + '.ceol'), 'w').write(s.text())
        info[s.name] = dict(bpm=s.bpm, patlen=s.patlen, cols=len(s.bars), seconds=round(s.seconds(), 4), instruments=s.kind)
        print(f'{s.name}: {len(s.bars)} columns, {len(s.pats)} patterns, {len(s.inst)} instruments, {s.seconds():.2f} s')
        for c in s.clashes(): print('   rub col', c[0], c[1][0][1], c[1][1][1], 'notes', c[1][0][0], c[1][1][0], 'steps', c[2])
    json.dump(info, open(os.path.join(here, 'out', 'batch3.json'), 'w'), indent=1)

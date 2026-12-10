"""Writes the Bosca Ceoil (.ceol v3) song files for BOARDOM's second batch: the jingles, the results music and the end music.
Notes are (pitch name, step, length). Run it, then open each file in Bosca Ceoil Blue and export.
Bosca Ceoil saves these files back byte for byte, so this writes exactly what the program itself would.
usage: python3 dev/music/build_batch2.py   (writes into dev/music/out/)"""
import os, json
NAMES = {'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(n):
    if isinstance(n, int): return n
    p = NAMES[n[0]]; i = 1
    while n[i] in '#b': p += 1 if n[i] == '#' else -1; i += 1
    return p + 12 * (int(n[i:]) + 1)
INST = {  # name: [preset, type, palette]
 'square': [133,0,0], 'brass': [205,0,2], 'bass': [194,0,2], 'drums': [363,1,20], 'glock': [221,0,5], 'marimba': [225,0,3],
 'trumpet': [198,0,1], 'epiano': [300,0,1], 'whistle': [354,0,1], 'vibes': [11,0,5], 'clav': [296,0,3] }
K, S, S2, OH, H, CR = 0, 3, 4, 5, 6, 7   # drum rows
class Song:
    def __init__(s, name, bpm, patlen, barlen, effect, amount, swing=0):
        s.name, s.bpm, s.patlen, s.barlen, s.effect, s.amount, s.swing = name, bpm, patlen, barlen, effect, amount, swing
        s.inst, s.iname, s.pats, s.pname, s.bars = [], [], [], {}, []
    def instrument(s, kind, vol=256, cutoff=128):
        s.inst.append(INST[kind][:3] + [cutoff, 0, vol]); s.iname.append(kind); return len(s.inst) - 1
    def pat(s, name, inst, notes):
        ns = []
        for (p, st, ln) in notes:
            assert 0 <= st and st + ln <= s.patlen and ln >= 1, (name, p, st, ln)
            ns.append([m(p), ln, st, 0])
        ns.sort(key=lambda n: (n[0], n[2]))
        assert len({(n[0], n[2]) for n in ns}) == len(ns), 'duplicate note in ' + name
        s.pats.append(dict(name=name, inst=inst, notes=ns)); s.pname[name] = len(s.pats) - 1; return name
    def bar(s, *names):
        assert len(names) <= 8; s.bars.append([s.pname[n] for n in names] + [-1] * (8 - len(names)))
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
    def clashes(s):
        out = []
        for bi, b in enumerate(s.bars):
            grid = {}
            for ch in b:
                if ch < 0: continue
                p = s.pats[ch]
                if s.iname[p['inst']] == 'drums': continue
                for (pitch, ln, st, _) in p['notes']:
                    for t in range(st, st + ln): grid.setdefault(t, []).append((pitch, p['name']))
            run = {}
            for t in range(s.patlen):
                ps = grid.get(t, [])
                for i in range(len(ps)):
                    for j in range(i + 1, len(ps)):
                        d = abs(ps[i][0] - ps[j][0]) % 12
                        if d in (1, 11) and ps[i][1] != ps[j][1]:
                            key = (min(ps[i], ps[j]), max(ps[i], ps[j])); run[key] = run.get(key, 0) + 1
            for k, n in run.items():
                if n >= 2: out.append((bi, k, n))
        return out
def chord(v, hits, ln): return [(p, h, ln) for h in hits for p in v]
def drums(**rows):
    R = dict(k=K, s=S, s2=S2, oh=OH, h=H, cr=CR); return [(R[r], st, 1) for r, sts in rows.items() for st in sts]
def up(notes, n): return [(m(p) + n, st, ln) for (p, st, ln) in notes]

# ---------------------------------------------------------------- jingles: 176 BPM, one jingle every second bar
J = Song('boardom_jingles', 176, 32, 4, 2, 30)
sq = J.instrument('square', 190, 110); br = J.instrument('brass', 200); ba = J.instrument('bass', 256); dr = J.instrument('drums', 230)
gl = J.instrument('glock', 190); ma = J.instrument('marimba', 256); tp = J.instrument('trumpet', 212); ep = J.instrument('epiano', 170)
J.pat('gap', sq, [])
JINGLES = []
def jingle(name, *parts):
    names = [J.pat(f'{name}_{i}', inst, notes) for i, (inst, notes) in enumerate(parts)]
    J.bar(*names); J.bar('gap'); JINGLES.append(name)
cell = [('D5',0,2),('D5',2,1),('A5',3,4)]   # root, root, fifth: no third, so it sits over the major theme and the minor board music alike.   # the glocken sounds an octave above what is written, the marimba an octave below
jingle('turn', (gl, cell), (ma, cell), (ba, [('D3',3,4)]))
jingle('turn_phone', (sq, [('D5',0,2),('D5',2,1),('A5',3,3)]), (gl, [('D5',0,2),('D5',2,1),('A5',3,3)]))
rnd = [('A4',0,2),('A4',2,1),('C5',3,3),('A4',6,2),('D5',8,6)]
jingle('round', (sq, rnd), (br, rnd[:4] + [('D4',8,6),('A4',8,6),('D5',8,6)]), (ba, [('D2',0,2),('D2',3,3),('A1',6,2),('D2',8,6)]), (dr, drums(k=[0,8], s=[6,7], cr=[8])))
jingle('bad', (sq, [('F#4',0,1),('F4',1,4),('C4',0,1),('B3',1,4)]), (ba, [('D2',0,1),('Db2',1,4)]), (dr, drums(k=[1])))
jingle('sad', (tp, [('D5',0,3),('C5',3,3),('A4',6,3),('F4',9,7)]), (ep, chord(['F2','A2','D3'],[0],8) + chord(['F2','Bb2','D3'],[9],7)), (ba, [('D2',0,8),('Bb1',9,7)]))
soup = [('A5',0,1),('D6',1,1),('F6',2,1),('F#6',3,5)]
jingle('soup', (gl, up(soup, -12)), (sq, up(soup, -12)), (ma, [('D5',0,1),('F#5',1,1),('A5',2,1),('D6',3,5)]), (ba, [('D2',3,5)]), (dr, drums(k=[3], cr=[3])))
ev = [('D5',0,2),('A5',2,1),('C6',3,4)]
jingle('event', (ma, up(ev, 12)), (sq, up(ev, -12)), (ba, [('D2',0,2),('D2',3,4)]))
fr = [('D5',0,2),('D5',2,1),('F5',3,3),('Eb5',6,2),('Eb5',8,1),('Gb5',9,3),('E5',12,2),('E5',14,1),('G5',15,3),('A5',18,5)]
jingle('frenzy', (sq, fr), (br, fr[:9] + chord(['A4','C#5','E5'],[18],5)), (ba, [('D2',0,2),('D2',3,3),('Eb2',6,2),('Eb2',9,3),('E2',12,2),('E2',15,3),('A2',18,5)]),
       (dr, drums(h=[0,2,4,6,8,10,12,14], k=[0,6,12,18], s=[16,17], cr=[18])))
mg = [('D5',0,2),('D5',2,1),('F#5',3,3),('A5',6,2),('D6',8,6)]
jingle('mgstart', (sq, mg), (br, up(mg[:4], -12) + chord(['D5','F#5','A5'],[8],6)), (ba, [('D2',0,2),('D2',3,3),('A2',6,2),('D2',8,6)]), (dr, drums(s=[0,2,3,6,7], k=[0,3,8], cr=[8])))
win = [('D6',0,4),('C6',4,2),('A5',6,4),('F5',11,1),('F#5',12,7)]
jingle('win', (sq, win), (gl, up(win, -12)), (br, chord(['D4','F#4','A4'],[0],4) + chord(['C4','E4','G4'],[4],2) + chord(['B3','D4','G4'],[6],5) + chord(['D4','F#4','A4','D5'],[12],7)),
       (ba, [('D2',0,4),('C2',4,2),('G2',6,5),('D2',12,7)]), (dr, drums(k=[0,6,12], s=[4,10,11], cr=[12])))
fa = [('F5',0,1),('F#5',1,2),('A5',3,1),('D6',4,6)]
jingle('fanfare', (sq, fa), (br, up(fa[:3], -12) + chord(['F#4','A4','D5'],[4],6)), (ba, [('A2',0,3),('D2',4,6)]), (dr, drums(s=[0,1,3], k=[4], cr=[4])))

# ---------------------------------------------------------------- results: "The Tally", cha-cha, D major with a Lydian G sharp
R = Song('boardom_results', 116, 32, 4, 2, 25)
vb = R.instrument('vibes', 200); ep = R.instrument('epiano', 150); ba = R.instrument('bass', 256); dr = R.instrument('drums', 190)
ma = R.instrument('marimba', 230); wh = R.instrument('whistle', 150)
LA = [('D5',0,2),('D5',2,1),('F#5',3,3),('A5',6,2),('A5',8,2),('A5',10,1),('C#6',11,3),('A5',14,2),('D6',16,4),('C#6',20,2),('A5',22,4),('F5',27,1),('F#5',28,3)]
LB = [('E5',0,2),('E5',2,1),('G#5',3,3),('B5',6,2),('B5',8,2),('B5',10,1),('D6',11,3),('B5',14,2),('C#6',16,4),('B5',20,2),('A5',22,4),('G5',26,2),('E5',28,3)]
LD = [('E5',0,2),('E5',2,1),('G5',3,3),('B5',6,2),('A5',8,2),('A5',10,1),('C#6',11,3),('E6',14,2),('D6',16,4),('A5',20,2),('F#5',22,2),('D5',24,6)]
LC = [('B5',0,2),('B5',2,1),('D6',3,3),('F#6',6,2),('E6',8,5),('D6',13,3),('Bb5',16,2),('Bb5',18,1),('D6',19,3),('G6',22,2),('E6',24,4),('C#6',28,2),('A5',30,2)]
LE = [('A5',0,2),('A5',2,1),('C#6',3,3),('E6',6,2),('D#6',8,4),('B5',12,2),('A5',14,2),('G5',16,2),('G5',18,1),('B5',19,3),('D6',22,2),('C#6',24,4),('E6',28,3)]
R.pat('LA', vb, LA); R.pat('LB', vb, LB); R.pat('LD', vb, LD); R.pat('LC', ma, LC); R.pat('LE', ma, LE); R.pat('LAm', ma, LA)
# written an octave down: this electric piano sounds an octave above what is written
V = dict(Dmaj7=['F#2','A2','C#3'], Bm7=['F#2','A2','D3'], E7=['G#2','B2','D3'], A7=['G2','C#3','E3'], Em7=['G2','B2','D3'], D6=['F#2','A2','B2'],
         Gmaj7=['F#2','B2','D3'], Gm6=['Bb2','D3','E3'], Fsm7=['A2','C#3','E3'], B7=['F#2','A2','D#3'])
R.pat('KA', ep, chord(V['D6'],[0,3],2) + chord(V['Dmaj7'],[6,10,13],2) + chord(V['Bm7'],[16,19,22,29],2))
R.pat('KB', ep, chord(V['E7'],[0,3,6,10,13],2) + chord(V['A7'],[16,19,22,26,29],2))
R.pat('KD', ep, chord(V['Em7'],[0,3,6],2) + chord(V['A7'],[10,13],2) + chord(V['D6'],[16,19,22,26],2))
R.pat('KC', ep, chord(V['Gmaj7'],[0,3,6,10,13],2) + chord(V['Gm6'],[16,19,22],2) + chord(V['A7'],[26,29],2))
R.pat('KE', ep, chord(V['Fsm7'],[0,3,6],2) + chord(V['B7'],[10,13],2) + chord(V['Em7'],[16,19,22],2) + chord(V['A7'],[26,29],2))
def bossa(r, f, at, full=True): return [(r,at,5),(f,at+6,2)] + ([(f,at+8,5),(r,at+14,2)] if full else [])
R.pat('BA', ba, bossa('D2','A2',0) + bossa('B1','F#2',16))
R.pat('BB', ba, bossa('E2','B2',0) + bossa('A2','E2',16))
R.pat('BD', ba, bossa('E2','B2',0,False) + bossa('A2','E2',8,False) + bossa('D2','A2',16))
R.pat('BC', ba, bossa('G2','D2',0) + bossa('G2','D2',16,False) + bossa('A2','E2',24,False))
R.pat('BE', ba, bossa('F#2','C#2',0,False) + bossa('B1','F#2',8,False) + bossa('E2','B2',16,False) + bossa('A2','E2',24,False))
ev2 = list(range(0, 32, 2))
R.pat('DR', dr, drums(h=ev2, k=[0,6,8,16,22,24], s2=[12,14,28,30]))
R.pat('DRf', dr, drums(h=ev2[:14], k=[0,6,8,16,22,24], s2=[12,14,26,28,29,30], oh=[30]))
R.pat('wink', wh, [('F4',27,1),('F#4',28,3)])   # this whistle sounds two octaves above what is written
R.bar('LA','KA','BA','DR'); R.bar('LB','KB','BB','DR'); R.bar('LA','KA','BA','DR','wink'); R.bar('LD','KD','BD','DRf')
R.bar('LC','KC','BC','DR'); R.bar('LE','KE','BE','DRf'); R.bar('LA','KA','BA','DR','LAm','wink'); R.bar('LB','KB','BB','DRf')

# ---------------------------------------------------------------- end of show: "Goodnight", a music-box waltz
E = Song('boardom_end', 100, 24, 3, 2, 45)
gl = E.instrument('glock', 170); ep = E.instrument('epiano', 150); ba = E.instrument('bass', 230); dr = E.instrument('drums', 130)
wh = E.instrument('whistle', 140); vb = E.instrument('vibes', 180)
W1 = [('D5',0,2),('D5',2,2),('F#5',4,6),('A5',10,2),('A5',12,2),('A5',14,2),('C6',16,6),('A5',22,2)]
W2 = [('D6',0,8),('C6',8,4),('A5',12,6),('F5',18,2),('F#5',20,4)]
W3 = [('B4',0,2),('B4',2,2),('D5',4,6),('F#5',10,2),('E5',12,8),('C#5',20,4)]
W4 = [('D5',0,2),('D5',2,2),('B4',4,6),('G4',10,2),('A4',12,6),('C#5',18,2),('E5',20,4)]
E.pat('W1', gl, up(W1, -12)); E.pat('W2', gl, up(W2, -12)); E.pat('W3', vb, W3); E.pat('W4', vb, W4); E.pat('W1v', vb, up(W1, -12)); E.pat('W2v', vb, up(W2, -12))
D, D7, Bb, C, Bm, A, G, A7 = ['A2','D3','F#3'], ['A2','C3','F#3'], ['Bb2','D3','F3'], ['G2','C3','E3'], ['B2','D3','F#3'], ['A2','C#3','E3'], ['G2','B2','D3'], ['G2','C#3','E3']
E.pat('C1', ep, chord(D,[4,8],3) + chord(D7,[16,20],3))
E.pat('C2', ep, chord(Bb,[4],3) + chord(C,[8],3) + chord(['A2','D3'],[16],3) + chord(D,[20],3))
E.pat('C3', ep, chord(Bm,[4,8],3) + chord(A,[16,20],3))
E.pat('C4', ep, chord(G,[4,8],3) + chord(A7,[16,20],3))
E.pat('B1', ba, [('D2',0,4),('D2',12,4)]); E.pat('B2', ba, [('Bb1',0,4),('C2',8,3),('D2',12,4)])
E.pat('B3', ba, [('B1',0,4),('A1',12,4)]); E.pat('B4', ba, [('G2',0,4),('A1',12,4)])
E.pat('DW', dr, drums(k=[0,12], h=[4,8,16,20]))
E.pat('H1', wh, [('F#3',0,10),('F#3',12,10)]); E.pat('H2', wh, [('F3',0,8),('G3',8,4),('A3',12,10)])   # sounds F#5, then F5 G5 A5
E.bar('W1','C1','B1'); E.bar('W2','C2','B2'); E.bar('W1','C1','B1','W1v'); E.bar('W2','C2','B2','W2v')
E.bar('W3','C3','B3','DW'); E.bar('W4','C4','B4','DW'); E.bar('W3','C3','B3','DW'); E.bar('W4','C4','B4','DW')
E.bar('W1','C1','B1','DW','H1'); E.bar('W2','C2','B2','DW','H2'); E.bar('W1','C1','B1','DW','H1'); E.bar('W2','C2','B2','DW','H2')

if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__))); os.makedirs('out', exist_ok=True)
    for s in (J, R, E):
        open(f'out/{s.name}.ceol', 'w').write(s.text())
        print(s.name, 'bars', len(s.bars), 'patterns', len(s.pats), 'seconds', round(len(s.bars) * s.patlen * 15 / s.bpm, 2), 'bytes', len(s.text()))
        for c in s.clashes(): print('   clash bar', c[0], c[1], 'steps', c[2])
    json.dump(dict(jingles=JINGLES, bar_seconds=32 * 15 / 176), open('out/jingles.json', 'w'))

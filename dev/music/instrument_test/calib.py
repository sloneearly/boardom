import json
import os; os.chdir(os.path.dirname(os.path.abspath(__file__))); P=json.load(open('presets.json'))
CAND=['CHIPTUNE:Pulse Wave','MIDI:Xylophone','MIDI:Tuba','MIDI:Honky Tonk','MIDI:Trumpet','MIDI:Trombone','MIDI:Clean Electric','MIDI:Pizzicato Strings',
 'MIDI:Acoustic Bass','MIDI:Clarinet','MIDI:Harpsichord','MIDI:Tenor Sax','MIDI:Overdriven Guitar','MIDI:Distortion Guitar',
 'MIDI:Saw Lead','MIDI:Synth Bass 1','MIDI:Brass Section','MIDI:Orchestra Hit','MIDI:Rock Organ','MIDI:Steel Guitar','MIDI:Pick Bass',
 'MIDI:Harmonica','MIDI:Church Organ','MIDI:Voice Oohs','MIDI:Tubular Bells','MIDI:Fretless Bass','MIDI:Celesta','MIDI:Music Box']
for k in CAND: assert k in P, k
def song(names):
    v=[3,0,0,0,120,16,4,len(names)]
    for n in names: v+=P[n]+[128,0,256]
    v.append(len(names))
    for i,_ in enumerate(names): v+=[0,0,i,0,1, 69,12,0,0, 0]
    v+=[len(names),0,len(names)]
    for i,_ in enumerate(names): v+=[i]+[-1]*7
    return ','.join(map(str,v))+','
for j,part in enumerate([CAND[:14],CAND[14:]]):
    open(f'calib_{j+1}.ceol','w').write(song(part))
json.dump(CAND,open('calib.json','w'))
print(len(CAND))

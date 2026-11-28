#!/usr/bin/env python3
"""Rebuilds assets/audio from Kenney's CC0 audio packs (kenney.nl).

Usage: python3 tools/audio.py <folder with the unpacked packs>

The folder should hold the packs under these names (any of them can be downloaded free from kenney.nl/assets):
  kenney-interface-sounds  kenney-casino-audio  kenney-digital-audio  kenney-foley-sounds  kenney-impact-sounds
  kenney-music-jingles  kenney-music-loops  kenney-rpg-audio  kenney-sci-fi-sounds  kenney-ui-audio
  kenney-voiceover-pack  kenney-voiceover-pack-fighter
Every file is converted to MP3 so it plays on every phone and browser. To swap a sound, change js/sounds.js.
"""
import glob, os, subprocess, sys
SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'audio')
MUSIC = ['Wacky Waiting', 'Mishief Stroll', 'Mission Plausible', 'Polka Train', 'Italian Mom', 'Farm Frolics', 'Swinging Pants', 'Drumming Sticks',
         'Retro Reggae', 'Time Driving', 'Alpha Dance', 'Cheerful Annoyance', 'Night at the Beach']
JINGLES = ['steel_00', 'steel_08', 'steel_10', 'steel_13', 'saxophone_01', 'saxophone_06', 'hit_01', 'hit_02', 'pizzicato_06', 'pizzicato_14', 'retro_02', 'retro_11', 'retro_16']
VOICE = ['1', '2', '3', 'go', 'hurry_up', 'congratulations', 'ready', 'final_round', 'its_a_tie', 'you_win', 'you_lose']
FIGHTER = ['time', 'winner', 'deathmatch', 'multi_kill', 'fight', 'sudden_death', 'flawless_victory', 'loser', 'tie', 'prepare_yourself']
INTERFACE = ['confirmation_001', 'confirmation_002', 'confirmation_003', 'select_001', 'select_002', 'select_003', 'select_005', 'back_001', 'error_003', 'error_004', 'error_006',
             'drop_001', 'drop_002', 'drop_003', 'drop_004', 'question_001', 'question_002', 'question_003', 'question_004', 'pluck_001', 'pluck_002',
             'glass_001', 'glass_002', 'glass_003', 'glass_004', 'glass_005', 'glass_006', 'bong_001', 'tick_001', 'tick_002']
def find(name):
    hits = [f for f in glob.glob(os.path.join(SRC, '**', name + '.*'), recursive=True) if f.lower().endswith(('.ogg', '.wav'))]
    return hits[0] if hits else None
def conv(src, dst, music=False):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    args = ['-ac', '2', '-b:a', '128k'] if music else ['-ac', '1', '-b:a', '80k']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ar', '44100', *args, dst], check=True)
n = 0; missing = []
def take(pattern, sub, prefix='', music=False):
    global n
    fs = sorted(glob.glob(os.path.join(SRC, pattern), recursive=True))
    if not fs: missing.append(pattern)
    for f in fs:
        base = os.path.splitext(os.path.basename(f))[0].lower().replace(' ', '_')
        conv(f, os.path.join(OUT, sub, prefix + base + '.mp3'), music); n += 1
for m in MUSIC: take(f'kenney-music-loops/**/{m}.ogg', 'music', music=True)
for j in JINGLES: take(f'kenney-music-jingles/**/jingles-{j}.ogg', 'sfx')
for v in VOICE: take(f'kenney-voiceover-pack/**/Audio (Male)/{v}.ogg', 'sfx', 'vo_')
for v in FIGHTER: take(f'kenney-voiceover-pack-fighter/**/{v}.ogg', 'sfx', 'vof_')
for i in INTERFACE: take(f'kenney-interface-sounds/**/{i}.*[gv]', 'sfx')
for pack in ['casino-audio', 'digital-audio', 'foley-sounds', 'impact-sounds', 'rpg-audio', 'sci-fi-sounds', 'ui-audio']:
    take(f'kenney-{pack}/**/*.ogg', 'sfx')
# This converts whole packs. Files that js/sounds.js never names can be deleted afterwards.
print(n, 'files converted', 'MISSING: ' + ', '.join(missing) if missing else '')

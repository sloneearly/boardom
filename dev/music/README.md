# BOARDOM's own music

Five tunes that are only BOARDOM's, made in December 2026. Slone asked for a main theme that is weird but addictive, in the spirit of Balatro, EarthBound, Undertale and Deltarune, and Nelward, with a party and casino feel, and said to make it in the music programs on his own computer. An AI (Claude) researched those soundtracks, wrote a guide from the research, then composed the tunes and entered every note by hand in Bosca Ceoil Blue 3.1.2 on his desktop. One step (the Back Room slowdown) was done in Audacity. Nothing here came from a music generator and nothing was sampled.

The song files in this folder open in Bosca Ceoil Blue (free, https://yurisizov.itch.io/boscaceoil-blue). Change any note and export again.

## The idea: one tune in five costumes

The research said the same thing about all four references. A plain, hummable tune sits in a familiar groove, and only one thing at a time is strange. The tune is reused everywhere in different clothes. So there is one two-bar motif, and every cue is built from it.

**The motif** (two bars of 4/4, sixteenth-note steps). The rhythm is one cell, short short long, then a pickup, played twice and answered by a held high note that falls back down:

| Step | 0 | 2 | 3 | 6 | 8 | 10 | 11 | 14 | 16 | 20 | 22 | 27 | 28 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Note (theme) | D | D | F# | A | A | A | C | A | D (high) | C | A | F | F# |
| Length | 2 | 1 | 3 | 2 | 2 | 1 | 3 | 2 | 4 | 2 | 4 | 1 | 3 |

It uses five pitch classes inside one octave, rises then falls, and has one odd feature: the last two notes slide from the wrong third (F) up to the right one (F sharp). In the minor versions the same slide goes E to F.

## The five cues

| Cue | File | Key and tempo | What happens |
| --- | --- | --- | --- |
| Main theme | `boardom_main_theme.ceol` | D Mixolydian, 132 BPM, 32 bars, 58.18 s | Four eight-bar sections: chip lead alone, chip and brass together with a whistle echoing the slide, the tune lifted a minor third to F on brass alone, then everything. Chords D7, C, G, D7, then Em7 A7 D7. Walking upright bass, clavichord stabs, bell sparkle at the end of each section. Light reverb |
| Board | `boardom_board_theme.ceol` | D Dorian, 108 BPM, triplet swing (swing -4), 32 bars, 70.81 s | Dm7 to G7 vamp. The motif on a soft chip lead, answered by a marimba phrase, then the two swap. One section has no lead and the bass plays the motif. The one strange thing: each eighth bar turns through B flat 7 and A7, with the tune bending B flat, A flat, A |
| Back Room | `boardom_back_room.ceol` | D minor, 12/8, written at 92 BPM, 24 bars | Muted trumpet plays the motif at half speed over a bass that steps down by half steps (D, C sharp, C, B, then B flat and A). Vibraphone on beats 2 and 4, a slow shuffle, chorus. The last phrase stops on the leading note. Then the whole mix was slowed to 87% in Audacity, which drops it about 2.4 semitones to between keys: 71.96 s, about 80 BPM |
| Final turns | `boardom_final_turns.ceol` | D minor with E flat, 140 BPM, straight, 32 bars, 54.86 s | Only the first cell of the motif, stepping upward over D minor and E flat, with a ticking hat on every eighth, kick on every beat, and a bass that accents in threes against the beat. Brass stabs come in after eight bars. The whole motif appears once, two bars before the loop, and a diminished run leads back to the top. Compressor |
| Winner sting | `boardom_results_sting.ceol` | D major, 132 BPM, about 4 s | The motif's rhythm climbing through G and A to a held D with an added sixth, a bell run, and a button hit |

## How the files in the game were made

1. Each song was exported from Bosca Ceoil Blue as WAV (`FILE`, `EXPORT`).
2. The loop length was measured from the audio itself (the same bars come round twice, so the distance between them is the loop). Bosca Ceoil does not keep exact time at every tempo: at 108 BPM it really plays 108.45.
3. The export was cut at exactly that length and the last third of a second of reverb was folded back onto the start, so the seam carries its own tail.
4. Loudness was set to -17 LUFS, the same as the stock music (`tools/audio.py`), and encoded to 128k MP3.
5. The length of each loop is in `MUSIC_LEN` in `js/sounds.js`. `loop_info.json` here has the exact sample counts.

The full-quality WAV, MP3 and OGG files are on Slone's computer in `Music/BOARDOM/final`.

## Checked against the references

The research guide set these rules, and each cue was checked against them before it went in:

- No audio from any game or record. Every sound is Bosca Ceoil's own synth.
- No quotes of any existing tune.
- No stack of one reference's fingerprints. The research found these pairings for the reference tracks, and none of the cues uses them: a slowed seven-beat minor loop of seventh and ninth chords; G Mixolydian against G Dorian near 148 BPM; B flat Dorian near 145 BPM; B minor near 97 BPM. All five cues are rooted on D for that reason.
- The Back Room borrows one production idea (slowing the finished mix so the pitch drops) and no notes. Its bass line, a minor chord with the bass walking down by half steps, is a stock device used in hundreds of tunes.
- What was borrowed is the unprotected part: modes, swing, walking bass, show-band stabs, call and response, a key lift for the middle section.

What has not been done, because it needs ears: nobody has run the tunes past people who know these soundtracks well and asked "does this remind you of anything?", and nobody has put them through a hum-to-search app. The AI cannot hear. It checked the notes in the saved files and the timing, loudness and loop seams in the exports, and nothing else. If a tune reminds anyone of something, change the intervals or the rhythm of the motif in the `.ceol` file. A new key or instrument is not enough.

## First guesses to listen for

- The chip lead (Dual Square) may be too buzzy on a TV. Its filter is already turned down. Lower it more on the INSTRUMENT tab, or swap the preset.
- The board theme is the one people hear most. If the turnaround bar grates after an hour, change pattern 36.
- The Back Room only plays during the lie detector, which lasts a few seconds, so most people will only hear the first bars with no trumpet.
- The winner sting is higher and brighter than everything else.

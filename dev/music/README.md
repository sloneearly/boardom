# BOARDOM's own music

Music that is only BOARDOM's, made in December 2026. The first batch was five tunes; the second batch is further down. Slone asked for a main theme that is weird but addictive, in the spirit of Balatro, EarthBound, Undertale and Deltarune, and Nelward, with a party and casino feel, and said to make it in the music programs on his own computer. An AI (Claude) researched those soundtracks, wrote a guide from the research, then composed the tunes and entered every note by hand in Bosca Ceoil Blue 3.1.2 on his desktop. One step (the Back Room slowdown) was done in Audacity. Nothing here came from a music generator and nothing was sampled.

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

## The second batch: results music, end music and the jingles

Slone heard the first five and said it was the direction he wanted, so the rest of the placeholder music is being replaced a batch at a time. He picked the order and asked for the musical sound effects only: dice, footsteps, impacts, whooshes and voices stay Kenney's.

Asked how the notes should go in, he said to use whatever gives the best result. The sound is the same either way, so this batch was written out as Bosca Ceoil song files by `build_batch2.py` (the notes are in that file as plain lists), then opened, saved and exported in Bosca Ceoil Blue on his desktop. Bosca Ceoil saved all three files back byte for byte.

| Cue | File | Key and tempo | What happens |
| --- | --- | --- | --- |
| Results ("The Tally") | `boardom_results.ceol` | D major, 116 BPM, 16 bars, 33.10 s | The motif on a vibraphone over a cha-cha: bass on one and the and of two, electric piano off the beat. The motif's C is a C sharp here. The answer goes through E7, which brings a G sharp, and the middle eight goes G major to G minor. A whistle echoes the slide. Light reverb |
| End of show ("Goodnight") | `boardom_end.ceol` | D major, 3/4, 100 BPM, 24 bars, 43.2 s | The motif stretched into a waltz on a music box (glockenspiel). The second phrase comes home through B flat and C. A middle section in B minor on vibraphone, then the tune again with a whistle holding long notes above it. More reverb |
| Jingles | `boardom_jingles.ceol` | 176 BPM, one jingle every second bar | Eleven pieces of the motif, listed below |

| Jingle | Plays when | Notes |
| --- | --- | --- |
| `turn` | a player's turn starts | D D A on bells. The motif's rhythm with the third left out, so it fits over the major theme and the minor board music |
| `turn_phone` | the same, on the phone | D D A on the chip lead and bells |
| `round` | TURN 3, ROUND 2, last lap | A A C A up to D on brass, ending on a bare fifth |
| `mgstart` | the MINIGAME! banner | D D F sharp A and a jump to the high D, with a snare run and a crash |
| `soup` | a Golden Soup | A D F sliding to F sharp on bells |
| `win` | small minigame wins | the motif's second bar an octave up, over D, C, G, D |
| `fanfare` | a score in a minigame | F sliding to F sharp, A, high D |
| `event` | events, duels, items | D A C: stops on the seventh, like a question |
| `frenzy` | the last turns begin, the Spotlight warms up | the first cell climbing by half steps, D, E flat, E, to an A chord |
| `bad` | bad news | F sharp falling to F in parallel tritones: the slide backwards |
| `sad` | nobody won | D C A F on a muted trumpet, and the bass drops to B flat under the last note |

Things learned from measuring the exports, since the AI cannot hear them:

- Bosca Ceoil's instruments do not all sound at the written pitch. Glocken 1 sounds an octave higher, Marimba an octave lower, Electric Piano 2 an octave higher and Whistle 1 two octaves higher. The first export had bells at 2,300 to 3,000 Hz and a whistle near 5,900 Hz. Every part was moved to the octave it was meant for and exported again.
- The first version of `turn`, `round` and `event` had an F sharp in it. The board music is in D Dorian, with F natural, and a turn starts dozens of times a game. The third was taken out of those three.
- The longer jingles dip the music to about a third of its level while they play (`duck` and `duckTo` in `js/sounds.js`), because the minigame music is still Kenney's and is in other keys.
- The jingles were cut from one export by where each one starts, trimmed, faded and set to a peak of -1 dB. `v` in `js/sounds.js` was then set so the loudest moment of each matches the stock jingle it replaced.

Not checked, same as before: how any of it sounds. The numbers say the notes, timing, levels and loop seams are right. Whether the cha-cha is charming or cheesy, and whether the waltz is sweet or thin, needs ears.

## The third batch: five minigame songs

Slone asked for the rest of the Kenney music to go, with a few songs shared by the feel of the game rather than one per
minigame. Fifteen Kenney loops became five songs. Each minigame's `tune` in `js/scenes.js` picks one.

Written out by `build_batch3.py` as Bosca Ceoil song files, then opened, saved and exported in Bosca Ceoil Blue on Slone's
desktop. Bosca Ceoil saved all five back byte for byte. This time every part is written in the builder at the pitch it
should sound, and the builder moves the parts for presets that play off pitch (see `instrument_test/`).

| Song | File | Games | Key, tempo, length | The one odd thing |
| --- | --- | --- | --- | --- |
| Showtime | `boardom_showtime.ceol` | 13 quick party games | D major, 152 BPM, 37.9 s | A galop: tuba on the beat, honky-tonk piano off it. The middle drops into B flat and climbs home on a whole-tone run, then a drum break and a vibraslap |
| Under the Table | `boardom_undertable.ceol` | 12 bluffing, greed, heist and duel games | D minor, 100 BPM, triplet swing, 57.4 s | Spy lounge: clean guitar riff, clarinet, walking bass, brushes. Twice the whole band freezes for two beats and only the tune carries on, like someone looked up |
| Lights, Camera, Mayhem | `boardom_mayhem.ceol` | 11 brawls and shooters | D minor, 160 BPM, 48.0 s | Gallop rock: overdriven guitar, saw lead, brass, orchestra hits. The middle bursts into D Lydian (D to E major), then a half-time breakdown |
| Joyride | `boardom_joyride.ceol` | Inebriated Steering, Blob Derby | D Mixolydian, 138 BPM, 48.7 s | Road rock on a harmonica over organ and steel guitar. Four bars swerve up a half step to E flat, then a bridge brings it back |
| The Basement | `boardom_basement.ceol` | 4 dungeon games | D minor, 6/8, 41.7 s | A skeleton jig: the theme played backwards on a xylophone, church organ, tubular bells, castanets. In the middle the organ plays the tune forwards, very slowly |

Things learned from measuring, since the AI cannot hear:

- The new presets were tested first (`instrument_test/`). Pulse Wave and Orchestra Hit sound two octaves up. Xylophone and Pizzicato Strings are about 20 dB quieter than the rest, so they play at full volume and are doubled.
- After the first export, Joyride's harmonica added almost nothing at its own notes: the organ and steel guitar filled the same range. The organ and guitar were darkened with the filter and turned down, and a soft chip square now doubles the tune. After that the tune stood 6 to 15 dB above the chords at most notes.
- A checker in the builder lists half-step rubs between parts. The ones left are on purpose: the spy chords (major seventh, flat nine), Mayhem's Lydian major seventh, and The Basement's D over E flat.
- Swing makes Bosca Ceoil play a little fast: Under the Table runs at about 100.42 BPM instead of 100. The loop was cut to the measured length.
- Bosca Ceoil writes each instrument's colour into the song file. The first files had some of those numbers wrong, which changes nothing in the sound; they now come from Bosca Ceoil's own preset list, so its saves match byte for byte.

Not checked, same as before: how any of it sounds. Whether Showtime is fun or grating after the fifth party game,
whether the spy freeze lands, and whether The Basement is creepy or silly needs ears.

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

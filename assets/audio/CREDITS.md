# Audio credits

## BOARDOM's own music

| File | Plays | Made how |
| --- | --- | --- |
| `music/boardom_theme.mp3` | the opening, the main menu, the lobby | D Mixolydian, 132 BPM, 32 bars. The middle eight lifts to F and comes home |
| `music/boardom_board.mp3` | the board | D Dorian, 108 BPM, swung, 32 bars. The same tune traded between a chip lead and a marimba |
| `music/boardom_backroom.mp3` | Security's lie detector | D minor in 12/8 on a muted trumpet, then slowed to 87% in Audacity so it sits between keys |
| `music/boardom_final.mp3` | the last turns | D minor at 140 BPM. The first cell of the tune climbing over a ticking pulse |
| `sfx/boardom_sting.mp3` | minigame winners | the first phrase of the tune in D major, about four seconds |
| `music/boardom_results.mp3` | the tally after a minigame, the awards | D major cha-cha at 116 BPM on a vibraphone, with one borrowed G sharp and one borrowed G minor |
| `music/boardom_end.mp3` | the final scores | a music-box waltz in D at 100 BPM that goes home through B flat and C |
| `sfx/boardom_turn.mp3`, `boardom_round.mp3`, `boardom_mgstart.mp3`, `boardom_soup.mp3`, `boardom_win.mp3`, `boardom_fanfare.mp3`, `boardom_event.mp3`, `boardom_frenzy.mp3`, `boardom_bad.mp3`, `boardom_sad.mp3`, `boardom_turn_phone.mp3` | the short jingles: a turn starting, a new turn banner, MINIGAME!, a Golden Soup, small wins, events, the last-turns alarm, bad news | each is one piece of the tune, one to three seconds |

Written by an AI (Claude) at Slone's direction in December 2026 and made in Bosca Ceoil Blue 3.1.2 on his desktop. The first
five (theme, board, Back Room, last turns, sting) were clicked in one note at a time. The results and end music and the
jingles were written out as Bosca Ceoil song files, then opened, saved and exported in Bosca Ceoil. Every sound is that program's built-in synth. No samples, no recordings of anybody else's music, nothing from
a music generator. The song files (`.ceol`), how each tune was built and what it was checked against are in `dev/music/`.

## Everything else

Every other sound effect, voice line and music loop in BOARDOM comes from **Kenney** (https://kenney.nl), released under
**Creative Commons Zero (CC0 1.0)**: public domain, free for any use, no credit required. Credit given anyway. Thanks, Kenney.

| Pack | Used for |
| --- | --- |
| Interface Sounds | menus, choices, pops, talking noises |
| UI Audio | phone taps |
| Casino Audio | dice, coins |
| Impact Sounds | footsteps, thuds, slams, bells, the crowd |
| Digital Audio | sparkles, zaps, Zimblort's voice |
| Foley Sounds | whooshes, drips |
| RPG Audio | coins, the curtain |
| Sci-fi Sounds | explosions, the Blob Ops blaster |
| Music Jingles | short stings (your turn, minigame, winner) |
| Music Loops | the minigame music, the results and the end screen |
| Voiceover Pack, Voiceover Pack: Fighter | "3, 2, 1, go", "time", "winner" and friends |

The license text that ships with each pack is in `licenses/`. Which file plays for which game event is listed in `js/sounds.js`.
Files were converted to MP3 with `tools/audio.py` so they play on every phone. The music added in December 2026 (Retro Mystic, Infinite Descent, Space Cadet, German Virtue, Flowing Rocks, Retro Comedy, Retro Beat) and Retro Reggae were evened out in loudness, because the Retro tracks ship about 8 dB quieter than the rest, and Mission Plausible got a 4 ms fade at each end because the original jumps at the loop point. Nothing else was changed.

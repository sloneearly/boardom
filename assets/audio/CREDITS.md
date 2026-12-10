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
| `music/boardom_showtime.mp3` | the quick party games (Mashterpiece, Musical Stools, Hot Pot, Color Panic and nine more) | a galop in D at 152 BPM: chip lead and trumpet over tuba and honky-tonk piano, a middle in B flat, a whole-tone run home |
| `music/boardom_undertable.mp3` | bluffing, greed, heists and duels (Pick a Box, Greed Machine, Vault Heist, Quick Draw, Standoff and seven more) | spy lounge in D minor at 100 BPM, swung: clarinet, clean guitar riff, walking bass, brushes, and a band that freezes for two beats |
| `music/boardom_mayhem.mp3` | the brawls and shooters (Blob Ops, Capture the Soup, Prop Tanks, Meatbrawl and seven more) | gallop rock in D minor at 160 BPM: overdriven guitar, saw lead, brass, orchestra hits, a middle in D Lydian |
| `music/boardom_joyride.mp3` | the driving games (Inebriated Steering, Blob Derby) | road rock in D at 138 BPM: harmonica over organ and steel guitar, and four bars that swerve up to E flat |
| `music/boardom_basement.mp3` | the dungeon games (Ghost in the Machine Room, Trapdoor Tango, Night of the Living Extras, Lava Lamp Floor) | a skeleton jig in 6/8: the theme played backwards on a xylophone over church organ, tubular bells and castanets |
| `sfx/boardom_turn.mp3`, `boardom_round.mp3`, `boardom_mgstart.mp3`, `boardom_soup.mp3`, `boardom_win.mp3`, `boardom_fanfare.mp3`, `boardom_event.mp3`, `boardom_frenzy.mp3`, `boardom_bad.mp3`, `boardom_sad.mp3`, `boardom_turn_phone.mp3` | the short jingles: a turn starting, a new turn banner, MINIGAME!, a Golden Soup, small wins, events, the last-turns alarm, bad news | each is one piece of the tune, one to three seconds |

Written by an AI (Claude) at Slone's direction in December 2026 and made in Bosca Ceoil Blue 3.1.2 on his desktop. The first
five (theme, board, Back Room, last turns, sting) were clicked in one note at a time. The results and end music and the
jingles were written out as Bosca Ceoil song files, then opened, saved and exported in Bosca Ceoil. Every sound is that program's built-in synth. No samples, no recordings of anybody else's music, nothing from
a music generator. The song files (`.ceol`), how each tune was built and what it was checked against are in `dev/music/`.

## Everything else

Every other sound effect and voice line in BOARDOM comes from **Kenney** (https://kenney.nl), released under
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
| Music Loops | nothing any more: the last of it was replaced by BOARDOM's own minigame songs in December 2026. The files are still in `music/` |
| Voiceover Pack, Voiceover Pack: Fighter | "3, 2, 1, go", "time", "winner" and friends |

The license text that ships with each pack is in `licenses/`. Which file plays for which game event is listed in `js/sounds.js`.
Files were converted to MP3 with `tools/audio.py` so they play on every phone. The music added in December 2026 (Retro Mystic, Infinite Descent, Space Cadet, German Virtue, Flowing Rocks, Retro Comedy, Retro Beat) and Retro Reggae were evened out in loudness, because the Retro tracks ship about 8 dB quieter than the rest, and Mission Plausible got a 4 ms fade at each end because the original jumps at the loop point. Nothing else was changed.

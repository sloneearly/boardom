# Audio credits

Every sound effect, voice line and music loop in BOARDOM comes from **Kenney** (https://kenney.nl), released under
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
| Music Loops | all background music |
| Voiceover Pack, Voiceover Pack: Fighter | "3, 2, 1, go", "time", "winner" and friends |

The license text that ships with each pack is in `licenses/`. Which file plays for which game event is listed in `js/sounds.js`.
Files were converted to MP3 with `tools/audio.py` so they play on every phone. The music added in December 2026 (Retro Mystic, Infinite Descent, Space Cadet, German Virtue, Flowing Rocks, Retro Comedy, Retro Beat) and Retro Reggae were evened out in loudness, because the Retro tracks ship about 8 dB quieter than the rest, and Mission Plausible got a 4 ms fade at each end because the original jumps at the loop point. Nothing else was changed.

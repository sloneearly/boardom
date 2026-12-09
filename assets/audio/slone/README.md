# Your recordings go here

Record these on your phone (the Voice Memos app is fine), drop the files in this folder, then list the file names
in `js/slone.js` under `RECORDINGS`. MP3, WAV and M4A all work. A slot you leave empty keeps the stock sound.

Keep them short and loud. Record in a room with soft things in it (a bedroom beats a kitchen). Trim the silence off both ends.

| Slot in slone.js | What to record | Length | When it plays |
| --- | --- | --- | --- |
| `crowd_cheer` | You and friends cheering, all at once | 2 to 3 s | Every minigame win, every Golden Soup bought |
| `crowd_clap` | Polite clapping | about 2 s | Smaller moments |
| `crowd_aww` | A let-down "awww" | about 1 s | Somebody cannot afford the soup, nobody wins |
| `crowd_gasp` | A sharp gasp | under 1 s | A ? space |
| `crowd_laugh` | A real laugh | 1 to 2 s | Open Mic cutscene |
| `hosto_3`, `hosto_2`, `hosto_1`, `hosto_go` | "Three!" "Two!" "One!" "Go!" in Hosto's voice | under 1 s each | The countdown before every minigame |
| `hosto_time` | "Time!" or "Finish!" | under 1 s | A minigame ends |
| `hosto_winner` | "Winner!" | about 1 s | The winner is shown |
| `hosto_congrats` | Whatever Hosto says to the champion | 1 to 2 s | Final results |
| `hosto_minigame` | "Minigame!" | about 1 s | The curtain closes for a minigame |
| `theme_title` | The same tune, or a bigger version of it, for the opening and the main menu. It loops | 15 to 60 s | The opening and the main menu |
| `theme_lobby` | A tune that is only BOARDOM's. It loops, so end where you started | 15 to 60 s | The lobby |
| `theme_end` | The same tune, bigger | 15 to 60 s | Final results |

Two or three takes of each crowd sound is better than one. List them all and the game picks one at random each time.

Example, after recording two cheers and a countdown:

```js
crowd_cheer: ['cheer_1.m4a', 'cheer_2.m4a'],
hosto_3: ['three.m4a'],
hosto_2: ['two.m4a'],
hosto_1: ['one.m4a'],
hosto_go: ['go.m4a'],
```

Then add the matching line to `CREDITS` in `js/slone.js` (for example `voices: 'Hosto Mosto is voiced by Slone Early.'`)
and run `python3 tools/slone_check.py` to make sure every file name matches a file.

Do not put generated voices or generated music here. The credits say none of the sound is generated, and that has to stay true.

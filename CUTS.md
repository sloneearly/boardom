# What was cut, and why

A list of things taken out of BOARDOM or switched off. Cutting is part of the design. If a game does not earn its spot, it sits here.

## Switched off by default (the code is still in the game)

The host can tick any of these back on: admin page, minigame list. To change which games start switched off, edit `BENCHED` in `js/content.js`.

| Game | Why it is off | The game that stayed |
| --- | --- | --- |
| Mashterpiece | Mash a button. Tug of War is the same thumb work with teams and a pot to pull | Tug of War |
| The Waiting Game | One tap at the right moment, like four other games | Safe Landing, Quick Draw |
| Pick a Box | Pure luck. Nothing you pick matters | Hot Pot |
| Trapdoor Tango | Pure luck. Its own card used to say there was no strategy | Hot Pot |
| Clash of Calculations | A quiz shell shared with Color Panic, and the plainer of the two | Color Panic |
| Rigged Wheel | Pick what nobody else picks, same as Greed Machine. The TV never showed a wheel | Greed Machine |
| Order Up | Memorize a sequence, same as Copy Blob | Copy Blob |

That leaves 35 games on: 21 big ones and 14 smaller ones.

## Renamed

Golden Soup is the prize. It was also the punchline of four minigame names, which wore it out.

| Was | Now |
| --- | --- |
| Quip Soup | Open Mic |
| Tug o' Soup | Tug of War |
| Hot Soup | Hot Pot |
| Soup's Up | Kitchen Flood |

If you liked an old name better, change the `name:` line for that game in `js/minigames.js` or `js/biggames.js`.

## Removed

- The fighting-game announcer in Blob Ops ("DEATHMATCH", "MULTI KILL"). Wrong show.
- The joke line on every minigame card. Cards are one or two plain rule lines now.
- The host's one-word closers ("Classic." "Bold." "Tragic.") and the twelve winner and loser lines that all had one shape.
- Nineteen stock party prompts ("A terrible name for a boat"). Prompts are about the show and the people in the room now.
- The robot-pun bot names. Empty seats are filled by the show's crew, or by names you put in `js/slone.js`.
- Two rows of keyboard shortcuts on the lobby screen. They are behind the K key now.
- Zimblort as a pixel image. He is drawn in code from the same design. The original art is in `assets/originals/`.

## SLONE-TODO: your cuts

Add a line here whenever you cut something, with one sentence on why. Players and critics both read a cut list as proof that a person was making the calls.

- [[SLONE: first cut you make after a real playtest, and why]]

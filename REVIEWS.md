# BOARDOM: review log

Three rounds. Six reviewers each round (see `REVIEWERS.md`). Every finding is marked **Fixed**, **Already fine**, **By design** or **Not now**, with the reason.

These reviews are role-played by the AI that builds the game. They were written from real captures of the running build (TV at 1280x720 and 1920x1080, two phone sizes, timed bot games) and from the game's text and code. They are not a human playtest.

---

## Round 1

Build reviewed: the one with the fire button and the town drive (commit `c75752e`).

Timing from a real-speed game with 5 bots: intro 8 s, each bot turn 12 s, the minigame block (banner to back on the board) 30 s, one full round 100 s.

### Marrow, the veteran dev

> "It runs, it's readable when the camera is close, and the join flow is two steps. Fine. Now the problems.
> 1. Your spaces are labeled with letters. T, D, B, C, a thing that reads 'US' because VS is rotated. That is a debug overlay you shipped. You even deleted the legend, so nobody can decode it.
> 2. The captions under the props (SPOTLIGHT, CANNON, BANK, 'item shop') are about 8 pixels tall at 720p in the wide shot. If it can't be read from a couch it isn't there.
> 3. A bot's turn gets the same 12-second ceremony as a person's. Nobody is that interested in BEEPATHA.
> 4. The results board is drawn for 8 rows even with 3 players. Half of it is blank paper.
> 5. Six of your 22 games are 'press the one button at the right moment'. Draw two of those back to back and the group thinks that's the whole game."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| M1 | Letters on spaces | **Fixed** | Every special space has a small drawn icon now: gift box, shopping bag, crossed swords, wheel, cannon, open hatch, coin stack, clapperboard, light bulb, star, Zimblort's face. |
| M2 | Prop captions too small | **Fixed** | Bigger captions. The shop sign says what it sells in two words. |
| M3 | Bot turns as long as human turns | **Fixed** | Bots get a short banner, quick dice and shorter beats. About 6 s for a plain turn, down from 12. |
| M4 | Results board mostly blank | **Fixed** | The board is as tall as the list and centered. |
| M5 | Same kind of game twice in a row | **Fixed** | Games are grouped by what they ask of your thumbs. The picker will not serve two from the same group back to back. |

### Dana, the player who wanted Mario Party

> "Not recommended (yet). Five bots, one me. I timed it: a full minute of watching robots take turns, then 30 seconds of ceremony around an 8 second button mash. The minigames are quick and clear, I'll give it that, and a 10-turn game is about 20 minutes, which Jamboree should be ashamed of. But the host reads out 'Blue space. +3 coins.' every single time like I can't see the coins. And 'Hosto's Favorite' picks a winner at random and takes my coins. Who asked for that."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| D1 | A minute of bot turns per round | **Fixed** | Same fix as M3. Five bot turns took 60 s, now about 35 s. |
| D2 | Host reads out every plain space | **Fixed** | On blue and red spaces the host now stays quiet most of the time. The coins and the number popping off your blob already say it. He keeps his lines for things that are news. |
| D3 | 30 s of ceremony around a short game | **Fixed in part** | The full cutscene plays the first time a game shows up. After that it is a 2 second title card. The how-to card and the results stay. |
| D4 | Hosto's Favorite is a coin flip that costs me money | **By design** | Slone asked for some games that are complete nonsense on purpose. It is tagged PURE NONSENSE on its title card, and it can now be switched off (see R4). |
| D5 | Game length | **Already fine** | About 20 minutes for 10 turns with 5 players. |

### The Verdict, the YouTube critic

> "BOARDOM. They named it after the feeling. It's Mario Party with soup, hosted by a man in a top hat who will not let a single coin change hands without comment. The bots answer the comedy prompts with 'three raccoons in a trench coat' and 'ERROR 404: funny not found', which is what you get when you ask a computer to do a bit. And yet. There is a first-person shooter in here. There is a drunk driving game where the steering wheel lies to you. Those are the two things I'd put in the thumbnail, and in a 10-turn game you might never see either."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| V1 | Host comments on everything | **Fixed** | See D2. |
| V2 | Bot jokes are stock internet jokes | **Fixed** | Rewrote the bot answers so they sound like tired staff on Hosto's show. Swapped three generic prompts for ones about the show's own people. |
| V3 | The two best games may never show up | **Fixed** | Every game now gets at least one OVER THE TOP minigame before it is half over. |
| V4 | The name invites the joke | **Not mine to change** | The name is Slone's call. It is still an open question in `DESIGN.md`. |

### KayTee, the streamer

> "Cute. Can't stream it. The room code is on screen the whole game, bottom right, so chat joins before my friends do. There's a text box that puts whatever a player types straight onto my stream. Names too. I'd be banned by turn two. Kicking and starting from my side exist on the admin page, good. Music is CC0, good, I checked the credits file."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| K1 | Room code always visible | **Fixed** | Press H on the TV (or use the admin page) to hide the code everywhere on the TV. P still shows it on purpose. The setting is remembered. |
| K2 | Typed text goes straight to the TV | **Fixed** | Names, shouts and Quip Soup answers go through a word filter. Four levels on the admin page: anything goes, block hateful words (the default), block hateful words and swearing, no shouts at all. A blocked shout shows as BLEEP!. |
| K3 | Kick, start from host | **Already fine** | Both are on the admin page. Enter on the TV starts the game. |
| K4 | More viewers than seats | **Not now** | The 9th person gets "Room is full". An audience mode is a big feature and belongs with online play. |
| K5 | Music rights | **Already fine** | All Kenney, CC0, license files in the repo. |

### NoSlop, the anti-AI critic

> "Every commit is co-authored by Claude and the README doesn't say a word about it. That's the first problem and it's the one that makes me assume the worst about the rest. Second: the spaces are letters. A person who playtested this once would have drawn a picture. Third: 22 minigames and a third of them are the same button. That's what it looks like when adding a thing costs nothing and nobody says no. Fourth: the bot jokes are the exact jokes a language model makes. Fifth: there's a five second cutscene in front of a game that is literally one button. Polish on top, nothing underneath. What I'll give you: no em-dashes, no 'it's not X, it's Y', the host has one consistent voice, and the audio is credited properly with license files. Somebody is steering. Say so out loud."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| N1 | No word about AI in the README | **Fixed** | New "How this was made" section: Slone designed and directed it, an AI wrote the code, drawings and most jokes, the sounds are Kenney recordings. Slone should reword this however he likes, it speaks for him. |
| N2 | Letters on spaces | **Fixed** | See M1. |
| N3 | A third of the games are one button | **Fixed in part** | See M5. Nothing was cut: Slone asked for many games with a large simple share. Any game can now be switched off per room. |
| N4 | Bot jokes read as machine jokes | **Fixed in part** | See V2. They are still written by an AI. `js/content.js` is one file of plain text so Slone can replace any line with his own. |
| N5 | Cutscene in front of a one-button game | **Fixed in part** | See D3. The cutscenes were Slone's ask. They now play once per game per session. |
| N6 | Phone screens look like a web form | **Not yet** | True. Moved to round 2. |

### Ren, the accessibility and UX reviewer

> "Copy Blob: four colored pads, red next to green, no shapes. That locks out a colorblind player. Shake and flash can only be turned off through an operating system setting on the TV computer, and the phones flash full-screen red with no off switch at all. Mashterpiece and Tug o' Soup need fast repeated tapping, with no way to sit them out except losing. Board captions are too small. Timers are fine: they are bars, not just colors."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| R1 | Copy Blob is color only | **Fixed** | Each pad has a shape as well: circle, square, triangle, star. On the TV and on the phone. |
| R2 | No in-game switch for shake and flash | **Fixed** | Calm mode: C on the TV or a button on the admin page. Turns off shake and flashes on the TV and on every phone. |
| R3 | Small captions | **Fixed** | See M2. |
| R4 | No way to sit out a game you cannot play | **Fixed** | The admin page has a tick list of all minigames. Untick one and it is never picked. |
| R5 | Color Panic is a color test | **By design** | It is the point of the game. It can be unticked. |

### Round 1 result

Timing after the fixes, same setup: each bot turn about 6 s, five bot turns 35 s, one full round about 80 s.

---

## Round 2

Build reviewed: round 1 fixes in. Each reviewer first checked their own round 1 fixes, then looked again. This round the captures covered every minigame's TV screen with 8 players and long names, the phone screens, the awards and the end screen.

### Marrow, the veteran dev

> "Icons on the spaces: good, I can tell a shop from a duel now. So why does the sidebar still say PEL, SHD and 2X in the item slots? Same disease, different organ. Next: I went through all 22 games at 8 players. Thirteen of them are a row of small blobs along the bottom third of the stage with 15 pixel labels over their heads and nothing in the other two thirds. And every player card says #1 before anyone has scored. And with 8 players I can't tell when my turn is coming."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| M6 | Round 1 icon fix | **Checked, works** | |
| M7 | Item slots still use letter codes | **Fixed** | Seven small drawn item icons: two dice, a slow die, a banana peel, swap arrows, a glove, a magnet, a shield. |
| M8 | Small cast on an empty stage, tiny labels | **Fixed** | In the 13 row games the cast now uses the whole width of the stage with a big group, and the blobs are up to 40% bigger with a small group. Name labels are bigger. |
| M9 | "#1" on every card at the start | **Fixed** | Ranks show once somebody is ahead. |
| M10 | No way to see whose turn is next | **Fixed** | A small arrow points at the card of the player who moves next. |

### Dana, the player who wanted Mario Party

> "Better. Bots are quick now and the host has learned to shut up on blue spaces. A round with 5 players is about 80 seconds. I'd play this. Remaining gripe: the bet prompt lands on my phone every single round while I'm trying to watch my friend fall in a trapdoor."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| D6 | Round 1 pacing fixes | **Checked, works** | 6 s plain bot turns. |
| D7 | Bet prompt every round | **By design** | It is optional, it does not block anything, and it goes away on its own. It exists so a waiting phone has something to do, which was one of Slone's asks. |
| D8 | Nothing to do as a spectator in a duel | **Already fine** | The audience screen has the heckle buttons and the shout box. |

### The Verdict, the YouTube critic

> "The bots have new material. 'A second, worse hat' got me, I'm annoyed to report. The over-the-top games now actually show up. My note this time is visual: half the minigames are eight potatoes standing in a line. The sets change behind them, the picture doesn't."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| V5 | Round 1 fixes | **Checked, works** | |
| V6 | Many games share one picture | **Fixed in part** | See M8: the cast is bigger and fills the stage. The games that already had their own staging (Hot Soup's circle, Trapdoor Tango, Safe Landing, Tug o' Soup, the two big ones) are unchanged. Giving each row game its own staging is real art work and is **not now**. |

### KayTee, the streamer

> "H hides the code, the filter ate my test words, there's a minigame tick list so I can pull Quip Soup on a family stream. Two things. One: pressing P to get the admin PIN puts the code and the PIN on my stream. Two: I run a 6 second delay, so remote friends get 6 seconds less on every timer."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| K6 | Round 1 fixes | **Checked, works** | Code shows as ????. In strict mode "d4mn" came out as BLEEP!. |
| K7 | P shows the PIN on stream | **Fixed** | While the code is hidden, the P screen hides the code and the PIN too and says to press H first. |
| K8 | Stream delay eats the timers | **Fixed** | "Long timers" on the admin page gives every question 60% more time. |

### NoSlop, the anti-AI critic

> "You said it out loud in the README. Credit where due. The space icons look like somebody cared. Now look at the phone: cream buttons on a purple gradient, every screen, like a survey. Also your item slots are three-letter codes. Also your crowd applause is, by your own credits file, built out of thumps."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| N7 | Round 1 fixes | **Checked, works** | |
| N8 | Phone looks like a form | **Fixed in part** | Your own blob now stands on your phone on every waiting screen, breathes, and jumps when you heckle. The buttons stay simple on purpose: they have to be readable and hittable without looking. |
| N9 | Item codes | **Fixed** | See M7. |
| N10 | Fake applause | **Not now** | True, and it is stated in the credits. None of the CC0 packs had a real crowd recording. It needs one good free recording. |
| N11 | Shop signs in town are random nouns (SOUP, HATS, TAXES, WIGS) | **By design** | Soup is the game's prize, taxes are the Tax Man, hats are Hosto. They are this show's nouns. |

### Ren, the accessibility and UX reviewer

> "Shapes on the pads: works. Calm mode: works on the TV and the phone. The small buttons ('practice first', the heckles) were about 40 pixels tall, under the 44 that thumbs need."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| R6 | Round 1 fixes | **Checked, works** | |
| R7 | Small buttons under 44 px | **Fixed** | All small buttons are at least 44 px tall. |
| R8 | Calm mode leaves vibration on | **Already fine** | Calm mode is for flashing and shaking. Vibration is quiet feedback and each phone can turn it off for itself. |

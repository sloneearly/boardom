# BOARDOM: review log

Five rounds. Six reviewers each round (see `REVIEWERS.md`). Rounds 1 to 3 reviewed the build from early December. Rounds 4 and 5 reviewed the build made from Slone's own playtest notes. Every finding is marked **Fixed**, **Already fine**, **By design** or **Not now**, with the reason.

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
| M8 | Small cast on an empty stage, tiny labels | **Fixed** | In the row games the cast now uses the whole width of the stage with a big group, and the name labels are bigger. (This round also made the blobs bigger. Round 3 found that put hats on top of the score labels, so that part was taken back out.) |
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
| V6 | Many games share one picture | **Fixed in part** | See M8: the cast fills the stage with a big group. The games that already had their own staging (Hot Soup's circle, Trapdoor Tango, Safe Landing, Tug o' Soup, the two big ones) are unchanged. Giving each row game its own staging is real art work and is **not now**. |

### KayTee, the streamer

> "H hides the code, the filter blocks my test words, there's a minigame tick list so I can pull Quip Soup on a family stream. Two things. One: pressing P to get the admin PIN puts the code and the PIN on my stream. Two: I run a 6 second delay, so remote friends get 6 seconds less on every timer."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| K6 | Round 1 fixes | **Checked, works** | Code shows as ???? in a capture. The filter blocked "d4mn" in strict mode in a direct test of the filter. The BLEEP! on the TV was not captured. |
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

---

## Round 3

Build reviewed: round 2 fixes in. This round used two new captures: a real phone playing its own turns at real speed next to 4 bots, and a stopwatch on every minigame with 6 players.

How long each minigame ran, from GO to FINISH, before this round's fixes:

| Game | Seconds | Game | Seconds |
| --- | --- | --- | --- |
| Greed Machine | 5 | Stack Attack | 23 |
| Rigged Wheel | 7 | Trapdoor Tango | 24 |
| Mashterpiece | 8 | Color Panic | 28 |
| Pick a Box | 9 | Janken Gauntlet | 28 |
| Hosto's Favorite | 9 | Musical Stools | 30 |
| Tug o' Soup | 13 | **Clash of Calculations** | **36** |
| The Waiting Game | 14 | **Hot Soup** | **41** |
| Quick Draw | 15 | Inebriated Steering | 56 |
| Order Up | 16 | **Copy Blob** | **59** |
| Swat the Zimblorts | 16 | Blob Ops | 80 |
| Quip Soup | 17 | | |
| Safe Landing | 17 | | |

### Marrow, the veteran dev

> "Item icons, next-turn arrow, ranks: all in, all work. Now the stopwatch. Copy Blob runs a full minute, and it is an elimination game. In the phone capture the human went out at second 11 and then held a dead phone for 53 seconds while robots traded patterns. That is the single worst minute in the build. Hot Soup has the same shape at 41 seconds. Also: in the 5-player capture your new bigger blobs put their hats straight through the '3 / 3' labels. You tested at 8 and shipped at 5."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| M11 | Round 2 fixes | **Checked, works** | With one exception, next row. |
| M12 | Bigger blobs cover their labels at 5 players | **Fixed** | Took the size increase out. A hopping blob with a tall hat reached its label even at a small increase, and the overlap check does not look at hops. The wide row and bigger name labels stay. Copy Blob's progress labels moved up out of reach. |
| M13 | Copy Blob: 59 s, eliminated players wait | **Fixed** | Four rounds, not six (3 to 6 pads), shorter input time, bots slip up more. Now about 24 s. |
| M14 | Hot Soup: 41 s, same problem | **Fixed** | Shorter fuse. Now about 25 s. |

### Dana, the player who wanted Mario Party

> "Recommended, with friends. Turn flow on the phone is clean: YOUR TURN, tap the die, steps count down, done. Math went on for five questions and I was bored by the fourth. And I'd like the host to notice who actually won. He says 'What a performance' whether I won or my cat did."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| D9 | Clash of Calculations: 36 s | **Fixed** | Four questions, a little less time each. Now about 27 s. |
| D10 | Host does not notice who won | **Fixed** | After most minigames the host now names the winner and whoever came last. Six new lines. |
| D11 | Blob Ops runs 80 s, Steering 56 s | **By design** | They are the two big games and they are meant to be the long ones. Everything else is now under 31 s. |

### The Verdict, the YouTube critic

> "Three rounds ago this was a top hat reading a spreadsheet aloud. Now the host picks on people by name, the bots have a personality, and the first-person shooter has a fire button. I have run out of cheap shots. Expensive ones: there is still nothing here that Mario Party did not think of first except the phones and the host, and the host is carrying it. Lean on him more."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| V7 | Lean on the host | **Fixed in part** | See D10. More of this is writing work best done by Slone and his friends, with their own in-jokes, in `js/content.js`. |
| V8 | Nothing new besides phones and a host | **Not now** | Fair. The plan's answer is the big games: Hosto Kaiju and the 1-vs-all games in milestone 3. |

### KayTee, the streamer

> "Long timers and the PIN fix work. Last hole: if I kick someone they can type the code and walk back in, and anyone who saw the code before I hid it can join any time."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| K9 | Round 2 fixes | **Checked, works** | |
| K10 | No way to close the door | **Fixed** | "Room: locked" on the admin page. Nobody new can join. People already in the game can still reconnect. |
| K11 | Audience play for chat | **Not now** | Same as K4. |

### NoSlop, the anti-AI critic

> "I asked for things only a person who played it would add. The next-turn arrow and a blob that hops on your phone when you heckle are that. The stopwatch table is that. Shrinking Copy Blob because a stopwatch said so is that. Fine. Here is what I still don't accept. One: this review log is an AI marking its own homework in six funny voices. Two: every number in the game, from soup price to how often a bot fails, was picked by a model and has never met a human player. Three: the jokes are still a model's jokes. You have been honest about all three. Honest is not the same as fixed."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| N12 | The reviews are the AI reviewing itself | **True, cannot be fixed from here** | Said at the top of this file and in `REVIEWERS.md`. The real test is the playtest checklist at the end of `DESIGN.md`. |
| N13 | Nothing is tuned by play | **True, not now** | The only numbers changed in these rounds were ones a stopwatch or a screenshot could justify. Balance needs people. |
| N14 | The jokes are a model's jokes | **True, partly by design** | They are short, in one voice, and all in one editable file. Slone's own lines would be better than mine. |

### Ren, the accessibility and UX reviewer

> "Buttons are a proper size. Calm mode, shapes and the tick list cover the worst barriers. What is left needs real users: whether the 10 second answer timers are enough for someone using a switch or a screen reader, and whether the VCR font is readable for a dyslexic player. I would not guess at either."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| R9 | Round 2 fixes | **Checked, works** | |
| R10 | Timers for slow input | **Fixed earlier** | Long timers (round 2) also covers this. |
| R11 | Font readability | **Not now** | The VCR font was Slone's call. A plain-font switch on the phone would be the fix if a player asks. |

---

## Round 4

Build reviewed: the one made from Slone's playtest notes (commit `b0c7fa1`). New in it: the casino board with a new route, four big minigames played on the TV with the phone as a gamepad, a warm-up screen before big games, bets on yourself and Security, the lucky box, the slot-style event list, the roaming dice, and the Blob Ops gun and scope.

Timing from a real-speed game with one phone and 3 bots:

| What | Round 3 build | This build |
| --- | --- | --- |
| A bot's turn | about 6 s | 11 to 14 s |
| A person's turn (tapping at once) | not timed | about 12 s |
| All four turns of a round | not timed | about 50 s |
| A big minigame, banner to back on the board | not timed (Blob Ops itself ran 80 s) | 85 s (Blob Derby) |
| A small minigame, banner to back on the board | about 30 s | 28 to 56 s |
| One full round | about 80 s with 5 bots | 1 min 25 s to 2 min 20 s with one phone and 3 bots |

For scale: reviews and guides put a 20-turn Mario Party game at about an hour with four players, so about 3 minutes a round. Super Mario Party runs about 6 minutes a round. This build sits at roughly two thirds of Mario Party's round time, which is what the notes asked for: faster than Mario Party, slow enough to follow.

### Marrow, the veteran dev

> "The floor finally looks like a place. Three things. One: the warm-up screen says the game's name twice and says 'practice' three different ways. Pick one. Two: I got a lucky box on three of the first four turns. A treat every turn is a tax on my time. Three: betting on myself pays double and there are two Security spaces on a board of 52. That is not a risk, it is free money, and nobody at the table can even see who is holding dirty coins."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| M15 | Warm-up repeats the title, a practice tag and a clock | **Fixed** | The preview inside the frame now shows only the game. One title, one WARM UP tag, one countdown. |
| M16 | Lucky boxes far too often | **Fixed** | The chance of one popping up on a blue space went from 12% to 6%. The three lucky box spaces stay. |
| M17 | Betting on yourself has no real risk | **Fixed in part** | A third Security space, right before Start. A random event can also send Security after you. The numbers still need real play. |
| M18 | Nobody can see who holds dirty money | **Fixed** | The top of the board lists it: "DIRTY MONEY: NAME 6". |
| M19 | A player who is out still holds a live gamepad | **Fixed** | The pad fades when you are out. In round 5 this became the heckle screen. |
| M20 | The phone does not show how long the warm-up lasts | **Fixed** | The timer bar on the phone runs during the warm-up. |

### Dana, the player who wanted Mario Party

> "This is the first build where I'd say a round feels like a round. I can see what a space did before the next thing happens. But I am not waiting 13 seconds for a robot. And the warm-up is great the first time and a speed bump the fifth time."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| D12 | Bot turns are 11 to 14 s | **Fixed** | Bots now answer board questions (item, fork, shop) in about a second. Their turns are 6 to 11 s. The animations they trigger still play in full, because the notes asked for time to follow them. |
| D13 | The warm-up is as long every time | **Fixed** | 45 s at most the first time a game shows up, 20 s after that. It always ends early when everyone is ready. |
| D14 | Out early in Bumper Blobs or Soup's Up, then nothing to do | **Fixed in round 5** | See D16. |
| D15 | Three-way tie paid everyone the top prize in Bumper Blobs | **Fixed** | Ties on points are broken by time spent on the plate. |

### The Verdict, the YouTube critic

> "So the game about soup is a casino now. The host still talks about interns and prop boxes while standing on a roulette table. Is this a TV studio or a casino? Nobody tells me, so I assume nobody decided. Also the die takes a lap of honor around my phone every single turn."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| V9 | Studio or casino? | **Fixed** | It is a game show whose studio has been turned into a casino, and the host now says so in the intro: "The studio is a casino now. Do not ask." The crew (Intern, Carl, Director) stay. |
| V10 | The roaming die | **By design** | Slone asked for exactly this in his notes: a slower, messier roll that feels like a real die. |
| V11 | The four new games are covers of games I know | **True, not now** | They are staples on purpose. The notes asked for Mario Party style skill games. Giving each one a twist that only BOARDOM would have is on the open list. |

### KayTee, the streamer

> "One viewer who never taps READY now costs my stream 45 seconds, every big game. And the four new games are played on the TV picture. Anyone watching through stream delay is driving blind."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| K12 | One player can stall every warm-up | **Fixed** | Once more than half the people are ready the clock drops to 10 s. "Skip wait" on the admin page also ends a warm-up. |
| K13 | TV-played games do not work over stream delay | **Already fine, with a limit** | The board itself already needs the TV. For a remote session the host can switch those four games off in the tick list and keep Blob Ops, which is drawn on each phone. |

### NoSlop, the anti-AI critic

> "Four 'big' games written in one sitting, tuned by watching bots fall off a plate. The race track is a formula with a dent in it. And the slot machine list is a lie: four of the five lines are props and the winner was picked before the list was drawn. A person who cared would make the list the actual draw."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| N15 | The event list shows decoys | **Fixed** | Five events are drawn onto the list, then one of those five is drawn as the result. What the TV shows is now the real draw. |
| N16 | New games tuned only against bots | **True, said plainly** | The README now says the four new games have only been tuned against bots and a stopwatch. |
| N17 | Mechanics borrowed without saying so | **Fixed** | The README names what was borrowed: sumo on a shrinking platform, turf painting, a top-down race, a rising-water climb, and Mario Party's lucky box and event list. |

### Ren, the accessibility and UX reviewer

> "The lie detector and the lucky box are reaction tests with a sweep under a second. A slow thumb now loses coins. Paint the Set tells you who owns the floor by color only. And the control list on the warm-up screen is 15 pixel text."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| R12 | Timing events punish slow reactions | **Fixed** | The "long timers" room setting now also slows both sweeps by 60%. |
| R13 | Paint the Set uses color alone | **Fixed** | Every player's tiles carry their own small mark (bar, ring, cross, plus and so on), and each slice of the score bar has the player's blob on it. |
| R14 | Small text on the warm-up screen | **Fixed** | Control names 24 px, the line under them 17 px. |
| R15 | The big games need two thumbs | **Fixed in part in round 5** | See R16. |

## Round 5

Build reviewed: round 4's fixes. Timing from a new real-speed game: bot turns 6 to 11 s, a person's turn about 12 s, a round with a big minigame about 2 min 5 s, a round with a small one about 1 min 25 s.

### Marrow, the veteran dev

> "Round 4 fixes hold. New: you tripled the forks. The phone says 'HIGH ROLLER ROW' and the TV shows two unlabeled arrows. I should be able to look up and see which road is which."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| M21 | Round 4 fixes | **Checked, works** | |
| M22 | Road names are only on the phone | **Fixed** | The names are painted on the floor: HIGH ROLLER ROW, THE ALLEY, THE STRIP, and VIP on the balcony carpet. |

### Dana, the player who wanted Mario Party

> "Bots are fine now. But I got Hosto's Favorite and then Greed Machine back to back, two pick-a-button rounds, right after being told small games were rare. A duel also dropped a 70 second race into the middle of the turn order. And when I fell in the soup at second 6 I sat there holding a grey controller for 40 seconds."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| D16 | Out early, nothing to do | **Fixed** | A player who is out in Bumper Blobs or Soup's Up gets the heckle buttons and the shout box. In Bumper Blobs the gamepad comes back for round 2. |
| D17 | Two small rounds in a row | **Fixed** | After any game that is not a big one, the next one is always big. Hosto's Favorite and Hot Soup now count as "pick" games, so they never follow another pick game. |
| D18 | A duel started a long game | **Fixed** | Duels only use short games now. |

### The Verdict, the YouTube critic

> "'Do not ask.' Fine. New complaint: the host is the best thing here and during the big games he goes silent for a minute. A blob falls into soup and the man with the microphone has nothing to say?"

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| V12 | The host is silent during big games | **Fixed** | He now calls the moments: who fell in, the last lap and the leader, who took the flag, ten seconds left, two blobs left. Never more than once every few seconds. |

### KayTee, the streamer

> "Skip works. The dirty money line is the kind of thing chat loves, and it was in tiny text."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| K14 | Round 4 fixes | **Checked, works** | |
| K15 | Dirty money line too small | **Fixed** | 18 px. |

### NoSlop, the anti-AI critic

> "The list is honest now and the README admits what was borrowed and what was never played. I will take that. What I will not take: three new roads and nobody knows if any of them is worth walking. The gold on High Roller Row, the Spotlight, three Security spaces, +6 for a self bet. Those are numbers a model typed. And once again the reviewers are the author in six hats."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| N18 | The new routes and payouts are untuned | **True, not now** | They are first guesses. The playtest checklist in `DESIGN.md` now lists them by name. |
| N19 | The reviews are the AI reviewing itself | **True** | Same as N12. Slone's own notes found more than three rounds of these reviews did. |

### Ren, the accessibility and UX reviewer

> "Marks on the paint tiles work. Soup's Up still needs a second thumb to jump."

| # | Finding | Call | What happened |
| --- | --- | --- | --- |
| R16 | Soup's Up needs two thumbs | **Fixed** | Flicking the stick up also jumps, so it can be played with one thumb. |
| R17 | The other big games need two thumbs | **Not now** | Dash, splat and boost are extras in those games, so they can be played with the stick alone, at a disadvantage. A one-thumb mode needs testing with someone who needs it. They can also be switched off in the tick list. |

---

## What three rounds changed

- **Pacing:** bot turns went from 12 s to about 6 s. The host stopped narrating plain spaces. Repeat cutscenes are short. The three longest ordinary minigames were cut from 36 to 59 s down to 24 to 27 s.
- **Readability:** drawn icons for every special space and every item. Bigger captions and name labels. Wider casts with big groups. A next-turn arrow. A results board that fits its list.
- **Room settings (admin page, or H and C on the TV):** hide the room code, lock the room, calm mode, long timers, a word filter for names, shouts and written answers, and a tick list of minigames.
- **Voice:** new bot answers, host lines that name the winner and the loser, three prompts about the show's own cast.
- **Honesty:** the README says how the game was made.
- **Phones:** your blob on your waiting screen, shapes on the Copy Blob pads, 44 px minimum buttons.

## What rounds 4 and 5 changed

- **Warm-up:** one title and one clock, shorter on repeats, cannot be stalled by one player, timer on the phone.
- **Board:** rarer lucky boxes, a third Security space, a dirty money list on the TV, road names painted on the floor, an honest event list.
- **Pacing:** quicker bots, duels kept short, never two small minigames in a row.
- **Big games:** the host calls the moments, players who are out can heckle, ties in Bumper Blobs are broken, Paint the Set no longer relies on color, Soup's Up can be played with one thumb.
- **Honesty:** the README says which games are new and untested by people, and what was borrowed.

## Still open after five rounds

1. A real playtest. Nothing in this file replaces one. Slone's own notes after one solo session produced twelve changes that five rounds of these reviews had not.
2. Fake applause: needs one free crowd recording.
3. Audience mode for people beyond the 8 seats.
4. Each row minigame getting staging of its own.
5. The name.
6. The four new big games, the new routes, the self-bet payout and the Security odds have never been played by people.
7. A twist for each new big game that only BOARDOM would have.
8. A one-thumb mode for the gamepad games.

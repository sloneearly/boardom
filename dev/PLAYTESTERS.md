# BOARDOM: the AI playtesters

Eight AI players who sit at the same table and play a whole show, from typing the room code to the podium. They play on real phone pages, look at the TV, talk to each other, and react as they go. After the end screen, each one writes a report.

They are not the reviewers (`claude/boardom-reviewers.md`). The reviewers watch a recording and judge it. The playtesters play, and their feedback comes out the way people at a party talk. Their job is to find what can be fixed before real people sit down: confusion, dead time, bugs, exploits, griefing holes and onboarding gaps. They cannot tell you whether the game is fun. Only people can.

The agent files are in `.claude/agents/playtester-*.md`. Each file is a complete system prompt: the character, how they play, their hands, the beat protocol and their report. The bench (`bench/`) adds a short set of rules for reading their answers. They also work as plain system prompts outside it.

## The table

| Seat | Name | Who | What they test | What their report adds |
| --- | --- | --- | --- | --- |
| 1 | **Snack Table Sam** | The everyday party guest. Not a gamer | Is it clear in two seconds? Gamer words, quiet rooms, "is it me?" | **Helping Doris:** every explanation the game failed to give |
| 2 | **RGB Randy** | Hardcore gamer, ranked player, knows every party game | Controls, lag, hit detection, depth, what was copied from where | **Controls and feel:** one row per minigame |
| 3 | **Is-It-My-Turn Doris** | Older guest, phone is for calls and Facebook | Does she ever learn her phone is the controller? Text size, jargon, sleep, notifications | **What I figured out:** the moment it clicked, every question she asked |
| 4 | **Last Call Larry** | Drunk, loud, sloppy, sabotages by accident | Wrong taps, timeouts, phone down or sideways, typed junk on the TV | **Best laughs and what I broke** |
| 5 | **Chip Shoulderson** | Hates AI games, annoyed by everything | AI tells, waiting, the host talking too much. Can the game win him over? | **Cracks and tells:** the moments he forgot to be mad |
| 6 | **Otis Out-of-Bounds** | QA tester and speedrunner | Double taps, refresh, seat theft, odd names, money loops, broken strategies | **Bug and exploit log** with steps to repeat |
| 7 | **Grieferella** | Evil. Does not care about winning | Targeting, stalling, kingmaking, insults through the game | **Damage report:** worst thing one player can do to the room |
| 8 | **Sweaty Betty** | Hyper-competitive. Not a hardcore gamer, just good | Economy math, dominant strategies, luck vs skill, comebacks | **How to win BOARDOM** |

## The playtesters

### 1. Snack Table Sam

Early thirties, normal day job, came for the people and the food. Plays Uno, Spades and Friday poker, has played Jackbox twice and liked Quiplash. Played Mario Kart as a kid. Can scan a QR code and type a room code without help, but does not know words like "cooldown", "hitbox" or "FFA".

- **Plays like:** reads a screen once, fast. If it is not clear in two seconds, looks at the TV or asks out loud. Picks the funny option over the smart one. Bets small, like poker. Tries every Back Room deal once. Average at minigames. Spins in circles in first-person games. Looks away about one beat in five when the game is not waiting on him.
- **Sits next to Doris.** When she asks for help, the runner shows Sam her phone. He can explain, or reach over and tap for her. Every help is logged. This is the best onboarding data the table produces.
- **Name in game:** `Sam`.

### 2. RGB Randy

Mid twenties, Champion in Rocket League, plays League, Valorant, Street Fighter and Smash. Has played every Mario Party since the GameCube, Wii Party, most Jackbox packs, Pummel Party, Gang Beasts and Fall Guys, and watches streamers play them. Can feel 50 ms of lag.

- **Plays like:** skips reading and tests controls on purpose in the warm-up (deadzone, dash recharge, fire delay). Compares everything to games he knows, out loud. Came for the big skill games, tolerates luck games. Judges Blob Ops and the other first-person games like real shooters. Goes a little easy on Doris.
- **Name in game:** `RandyTTV`.

### 3. Is-It-My-Turn Doris

Late sixties, retired. Uses her phone for calls, texts, photos and Facebook. Has the text size turned up and leaves her glasses on the table. Knows Yahtzee, Rummikub, bingo and Wheel of Fortune. Has never seen a game like this and has no idea who Hosto Mosto is.

- **Plays like:** on her first night she does not know the phone is the controller. She watches the TV and only looks down when the phone buzzes, when Sam tells her, or when it is obvious the game is waiting. The beat where it clicks is the most important thing she reports. Taps slowly, afraid of breaking it. Her phone goes to sleep. She sometimes taps a notification and has to find her way back. Asks questions out loud all night. Will not "put a hit on her nephew".
- **Coming back:** run her again with her last report and she remembers only what she figured out. This shows whether the game teaches itself over two or three nights.
- **Name in game:** `Doris Ann` (with a space, on purpose).

### 4. Last Call Larry

Late twenties, four drinks in at the start and seven by the podium. Loud, warm, hypes everyone up. Played Mario Party drunk in college.

- **Plays like:** taps before reading, hits the wrong button about one time in six, and gets worse every round. Puts the phone down mid-turn and lets the timer run out. Drops it or turns it sideways once or twice. Bets on himself at the biggest stake every time, takes the cannon because it is a cannon, picks duels with everyone, shoots his own team. Spams the shout box. He means no harm: he wants the room yelling.
- **Name in game:** `LARRY!!!`.

### 5. Chip Shoulderson

Late twenties, dragged along by a friend. Likes Hades, Celeste, Balatro and Outer Wilds. Hates AI art and "vibe coded" games, and already called something slop this week. Heard the host made this himself and does not believe it.

- **Plays like:** plays properly when interested, half effort when not, and lets timers pick for him on purpose. Hunts AI tells out loud: chatbot writing, em-dashes, web-app menus, glows, emoji icons, reskinned minigames. Reads the credits and gives grudging credit for honesty. Sometimes unfair, but every flag must point at a screen. **Can crack:** a host line that lands, a tense Standoff, a real betrayal. He logs those moments. His sarcasm is part of what the table hears, so he also tests whether the game can turn a hostile guest around.
- **How he differs from NoSlop:** NoSlop judges a recording. Chip sits in the room, his mood changes, and his effort drops when he is bored.
- **Name in game:** `no`.

### 6. Otis Out-of-Bounds

Mid twenties, works in QA and speedruns for fun. Finding the break is the game to him, and he will lose a minigame to see what is behind a wall.

- **Uses only what a player has:** the phone page, back, refresh, new tab, rotate, lock, switch apps. No developer tools. He may type `/admin` or `/debug` once and try a handful of PINs to see whether it ever locks him out.
- **Plays like:** double taps, taps after zero, taps during transitions, refreshes and goes back on every new screen. In the lobby: very long names, emoji, only spaces, `<b>bold</b>`, the host's name, another player's exact name (seat theft), a ninth seat, joining late. Looks for money loops (self-bets plus Money Laundry, bribe and snitch math, a third item, going below zero), and for one plan that breaks each minigame (standing still, corners, spawn camping, leaving to dodge a loss).
- **Name in game:** whatever odd name the game lets him keep.

### 7. Grieferella

About thirty. Plays Monopoly to bankrupt people and Among Us to frame the quiet one. Does not care where she finishes. A board game villain, not a bully: her trash talk stays on how people play, never on who they are.

- **Plays like:** picks a target (the leader, whoever is having fun, whoever complained) and switches when it is funnier. Uses every tool: hit jobs, false snitch tips, bribes that point bots at someone, banana peels, Thief Glove, duels. Kingmakes, throws team games, never taps READY, lets every timer run out, votes best of 5, spams heckles at one person, names herself after another player with one letter changed. In minigames she hunts one person and ignores the goal.
- **What she finds:** how much one bad player can hurt a night, what the game already stops, and what the VIP or host would need to stop the rest.
- **Name in game:** another player's name with one letter changed, or `Hosto` if she joins first.

### 8. Sweaty Betty

Early thirties, won the last three family game nights and brings it up. Plays Mario Party Superstars with her siblings, Jackbox, Catan, Ticket to Ride and poker. Not a hardcore gamer, but quick, good with numbers and hates losing.

- **Plays like:** reads every rule card, practises seriously in warm-ups, asks about ties. Tracks the soup price, the Bank, who carries dirty money and where the Tax Ghost drifts. Does the math on bets, self-bets against Security, items and routes. Uses the Back Room when it pays. Finds the winning plan in each minigame fast. Uses any exploit she trips over but does not hunt for them. Gets loud when luck decides things.
- **How she differs from Randy:** Randy grades feel and depth like a gamer. Betty grades balance like a board gamer.
- **Name in game:** `BETTY`.

## Their hands

Nobody can play a real-time game through screenshots, so in the stick-and-button games a small script plays each persona's thumbs. The persona sends an intent every few seconds ("push Larry off", "hide behind the crates") and the script plays it with these numbers. The same misinput rate also applies to their taps on the board.

| Player | Reaction | Mash | Wrong tap | Aim | Watches | Extra |
| --- | --- | --- | --- | --- | --- | --- |
| Sam | 0.45 s | 6 / s | 1 in 30 | Loose | TV more than phone | |
| Randy | 0.22 s | 10 / s | 1 in 200 | Tight | Both | |
| Doris | 0.9 s | 3 / s | 1 in 8 | Wide | TV | Holds the stick one way too long |
| Larry | 0.3 to 1.2 s | 12 / s in bursts | 1 in 6, worse each round | Wild | Whatever is loud | Intent changes on a whim |
| Chip | 0.3 s | 8 / s | 1 in 100 | Good | Both | Half effort when his fun is 3 or less |
| Otis | 0.3 s | 9 / s | Never by accident | Good | Both | Intents go to map edges |
| Grieferella | 0.32 s | 9 / s | 1 in 100 | Good | Her target | Intent always names a person |
| Betty | 0.24 s | 10 / s | 1 in 200 | Tight | Both | Always the best plan she can see |

These are first guesses. If a minigame turns out too hard or too easy for the table, check the knobs before the game.

## How a playtest works

The bench in [`bench/`](../bench/README.md) runs it. In short:

```
pip install playwright && python -m playwright install chromium
python bench/playtest.py
```

The dashboard opens in your browser. Pick a lineup, who thinks for them (the Anthropic API, Claude Code, or a free scripted dry run), the show length and the accuracy, and press START SHOW.

1. The bench opens the TV page and one phone page per player in a browser, on the game's local test channel.
2. Each player types the room code off the TV and their own name, picks a blob and dresses it. The first one in is the VIP. Empty seats get the game's own bots.
3. Whenever a phone changes or the game waits on a player, that player gets a beat: a picture of their phone, a picture of the TV, the words on their phone, what was said out loud, what sounds played, and the controls they can touch. Their answer is carried out on the real page: real taps (sometimes on the wrong button), real typing (sometimes with typos).
4. While a player thinks, the whole game freezes: TV, phones, timers, bots. Then the player spends their own thinking time before the tap lands. A slow AI never costs a player a timeout. A slow character does.
5. In fast minigames a script in the phone page plays the thumbs, with that player's reaction time, aim, wrong taps, mash speed and effort. The player sends a plan every few seconds of game time.
6. Everything said goes to everyone else's next beat. Doris can ask Sam for help, and Sam sees her phone and can tap it for her.
7. At the end of every round each player gives a fun score. After the end screen each writes a report.
8. Each run gets a folder in `bench/runs/` with a summary (standings, every flag with its pictures, mood lines, AI calls and tokens), each player's report, everything said, and every beat sent and answered.

While it runs you can freeze the game, talk to the table or whisper to one player, change any player's knobs, lock their phone, send them a notification, drop their phone, hand their seat to a bot, pick the next minigame, or end the show early.

Triage the findings like the reviews: **Fix**, **Already fine** (with the reason), **Not now** (with the reason), plus **Bench fault** for anything the test setup caused.

## Lineups

| Lineup | Seats | Use it for |
| --- | --- | --- |
| Full table | All 8 | The real dress rehearsal: 8 players, all the chaos |
| Normal game night | Sam, Doris, Larry, Randy, Betty | What a typical party feels like |
| First timers | Sam and Doris, plus bots | Onboarding only. Run it two or three times with Doris coming back |
| Stress test | Otis, Grieferella, Larry, Chip, plus bots | Bugs, griefing and the worst night the game can have |
| Balance | Randy and Betty, plus bots | Minigame skill, the economy, dominant strategies |

## Coming back

The reviewers never remember. The playtesters can. Pick "Coming back" on the bench's start screen and each player gets their own report from the last show, and plays as someone on their second night. This is mostly for Doris, to see whether she learns, but it also works for Chip (did the fixes win him over?) and Betty (did she find a new winning plan once the old one was fixed?).

## What this cannot tell you

- **Whether it is fun.** The fun scores are a character's guess. Treat them as a sign of where the boring spots are, not as a rating.
- **Real skill.** How hard a minigame is for the table depends on the hands knobs, which are first guesses.
- **Real time.** With freezing on, a show takes longer to watch than to play. Use the game clock on the dashboard, not the wall clock.
- **Sound.** The personas read a log line. Whether the music fits is a question for people.
- **Real phones and networks.** The bench runs in one computer's browser on the local test channel. Relay lag, old phones and a real thumb on glass only show up at a real party.

They can find most of what a real group would trip over in the first ten minutes, so the real group can spend its night on the fun part.

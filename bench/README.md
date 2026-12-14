# The AI playtest bench

Eight AI players sit at one table and play a whole show of BOARDOM on real phone pages, with the real TV page running the game. They see their phone and the TV, hear the host and each other, talk, heckle, help each other, and write a report when the show ends. You watch it all on a dashboard and can change how they play while they play.

Who the players are: [`dev/PLAYTESTERS.md`](../dev/PLAYTESTERS.md). Their character sheets: [`.claude/agents/playtester-*.md`](../.claude/agents/).

This is a test bench, not a playtest with people. It finds confusion, dead time, bugs, exploits and griefing holes. It cannot tell you whether the game is fun.

## Setup (once)

```
pip install playwright
python -m playwright install chromium
```

If Chrome is installed and you would rather use it, skip the second line and pass `--chrome "C:\Program Files\Google\Chrome\Application\chrome.exe"` (or set it in `bench/settings.json`).

Then pick who thinks for the players:

| Backend | What you need | Notes |
| --- | --- | --- |
| `scripted` | Nothing | No AI. Simple rules per character. A free dry run that shows the bench works. Its reports are not opinions |
| `api` | `ANTHROPIC_API_KEY` set in your environment | Fastest. Every beat sends both pictures straight to the model |
| `cli` | Claude Code installed and signed in (`claude` works in a terminal) | Uses your Claude plan. Slower: every beat starts a new `claude -p` process |

## Run it

```
python bench/playtest.py
```

That opens the dashboard at http://127.0.0.1:8765/. Pick the lineup, the backend, the length and the accuracy, then press **START SHOW**.

Or start straight from the command line:

```
python bench/playtest.py --backend api --lineup full --turns 5 --start
python bench/playtest.py --backend cli --model sonnet --lineup first-timers --start
python bench/playtest.py --backend scripted --lineup stress --start
```

Lineups: `full`, `game-night`, `first-timers`, `stress`, `balance`, or your own list: `--lineup rgb-randy,sweaty-betty,grieferella`.

## What you see

- **The TV**, live, in the middle. When the game is frozen it says so, and who it is waiting for.
- **Eight phone cards**, one per player: their phone live, what they just said, what they are thinking, where they are looking, their plan in a fast game, their flags, and a small line of their fun score at each round.
- **Table talk**: everything said out loud, what the host says on the TV, shouts that show up on the TV, and things that happen at the table ("Larry dropped his phone").
- **Flags**: every problem the players called out, newest first. "See the screens" opens the phone and TV pictures from that exact moment.
- **Mood**: everyone's fun score, round by round.
- **Bench**: what the bench itself noticed, like page errors.
- **Game**: the standings, plus buttons to play a chosen minigame next, skip a stuck wait, make the host say something, or end the game.

## What you can change

**While the show runs**, from the dashboard:

- **FREEZE** stops the game clock on the TV and every phone. Nothing moves and nobody acts until you press it again.
- **Say something** to the whole table, or **whisper** to one player. They hear it on their next beat ("Larry, go easy on Doris").
- Click a player's card for their **knobs**: reaction time, how much it wobbles, thinking time, mash speed, wrong taps, getting worse each round, aim, effort, how often they look away, how chatty they are, typing speed, and which model thinks for them. Changes apply at once.
- On the same panel, **mess with their phone**: lock it, send a notification, drop it, turn it sideways, refresh the page, distract them, hand their seat to a bot and take it back.
- **First night or coming back** (on the start screen): coming back gives each player their own report from the last show, so they play their second night. Mostly for Doris: does she learn?
- **SETTINGS**: accuracy, how often players check in during fast games, how chatty the table is, the room code, interruptions, bots, picture rates.
- **END + REPORTS** stops the show early and asks everyone for their report.

Settings are saved in `bench/settings.json` (not committed). **RESET ALL SETTINGS** puts the defaults back.

## How it stays fair to the players

AI players take seconds to answer. People take a moment too, but not ten seconds. So the bench works like this:

- **The game freezes while a player thinks** (accuracy "accurate", the default). The bench uses Playwright's clock control to stop time on the TV and every phone at once: timers, animations, the host, bots, everything. When the answer comes back, time starts again, and the player then spends their own thinking time (Doris takes 4 to 9 seconds, Randy about 1) before their thumb lands. A slow AI never costs a player a timeout. A slow character does.
- **Fast minigames are played by hands.** Nobody can play Blob Ops through screenshots. A small script inside each phone page (`hands.js`) plays the thumbs: it pushes the real on-screen stick, taps the real buttons and presses the real keys, using what that player saw a reaction time ago, with their aim wobble, wrong taps, mash speed and effort. The player sends a plan every few seconds of game time ("chase Larry", "hide behind the crates", "go for the soup") and the hands follow it. "Accurate" also freezes for those check-ins, so the plan always fits the moment.
- **Taps go through the real page.** Decisions are clicked with a real mouse event at the button's place on screen. A wrong tap lands on the neighbouring button or just misses, as often as that player's knob says. Typing goes key by key at their speed, typos included.
- **Players only know what a guest would know.** Each beat carries a picture of their phone, a picture of the TV, the words on their phone, what was said out loud since their last beat, what sounds and music played, and the controls they can touch. They never see the code.

Accuracy "hybrid" only freezes for decisions and the start of each minigame. "Smooth" never freezes: timers run out on slow AI, which is useful for watching pace and nothing else.

## What each beat looks like

The player gets one of these kinds, built from their phone and the TV right now:

- **DECISION**: their phone is waiting on them (a fork, the shop, a bet, the dice, a rule card's READY).
- **WATCH**: nothing needs them. They can talk, heckle, open DEALS, look away, or wait. These come more often for chatty players and right after someone mentions them.
- **REALTIME**: a fast minigame is on. They send a plan for their hands.
- **HELP**: someone asked them for help (Doris asks Sam). They see the other phone too and can tap it for them.
- **ROUND CHECK**: how much fun they are having, 1 to 10.
- **SHOW OVER**: write the report.

Every beat and answer is saved, so any flag can be checked against what was really on screen.

## What a run leaves behind

Each show gets its own folder in `bench/runs/` (not committed):

| File | What it is |
| --- | --- |
| `summary.md` | Final standings, every flag in order with a link to its pictures, mood lines, what the bench saw, and how many AI calls and tokens each player used |
| `report-<player>.md` | Each player's own report, in their voice |
| `talk.jsonl` | Everything said at the table and on the TV |
| `beats.jsonl` | Every beat: exactly what the player was sent and exactly what they answered |
| `beats/` | The phone and TV pictures of every beat |
| `settings.json` | The settings this show ran with |

The dashboard's **REPORTS** button shows the summary and every report.

## What it cannot tell you

- **Whether it is fun.** The fun scores are a character's guess.
- **Real skill.** How hard a fast minigame is for the table depends on the hands and their knobs. The hands know where things are from the TV; for the games where a player should not know that (the hunters in Catch the Intern, the seeker in Props Department) they are fed a blurred direction on purpose.
- **Real time.** With freezing on, the show takes longer to watch than to play. The game's own clock (top of the dashboard) is the one that counts.
- **Sound.** The players read a list of what played. Whether the music fits is a question for people.
- **Real phones and real Wi-Fi.** Everything runs in one browser on one computer, over the game's local test channel.

## Files

| File | What it does |
| --- | --- |
| `playtest.py` | The runner: opens the TV and the phones, freezes time, sends beats, carries out answers, keeps the logs, writes the summary |
| `brains.py` | The three backends and the bench rules added to every character sheet |
| `personas.py` | Each player's default knobs and the lineups |
| `hands.js` | The thumbs for fast minigames, injected into each phone page |
| `probe.js` | Reads a phone: its screen, its words, its controls. Draws the lock screen and the "other app" |
| `tvhook.js` | Shares positions in fast minigames with the hands, and logs sounds and shouts on the TV |
| `web.py`, `dashboard.html` | The dashboard |

The game itself only has small hooks for the bench, and they do nothing without `?bench=1` on a phone page: phone canvas screens report what they are doing (`window.__probe`), and the TV and the music player report events (`window.__benchEvent`).

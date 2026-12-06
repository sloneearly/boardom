# BOARDOM

A party board game hosted by Hosto Mosto. The TV shows the board, everyone plays from their phone. 1 to 8 players, bots fill empty seats.

**Play:** https://sloneearly.github.io/boardom/

## How to run a game

1. On the TV computer, open **https://sloneearly.github.io/boardom/tv** in Chrome. Press **F** for fullscreen and click once so sound works.
2. The TV shows a 4-letter room code.
3. On each phone, open **sloneearly.github.io/boardom**, type the code and a name.
4. The first player in is the VIP. They pick the game length and start.

Nothing to install. Phones do not need to be on the same Wi-Fi as the TV.

## How a game goes

The board is **The Backlot**, Hosto Mosto's studio lot. Most Golden Soup after the last turn wins. Coins break ties.

Each turn:

1. Players take turns. On your turn you can use an item, then **tap the die on your phone**. It lands on the TV and you move. At a fork you pick the way on your phone.
2. Everyone plays a **minigame**. The curtain opens on its set, a short cutscene shows the idea, and nothing starts until everyone taps READY. The first time a game shows up you can ask for a practice round.

While you wait you can heckle, shout up to 10 letters at the TV, and bet on who wins the next minigame.

Things on the board:

| Space | What it does |
| --- | --- |
| Blue / red / gold | Gain 3 coins / lose 3 coins / gain 8 coins (gold is only up on the Catwalk) |
| Golden Soup | Walk past it and you can buy one for 20 coins. Then it moves, and the Tax Man takes its old spot |
| Tax Man | Walk past him and he takes 5 coins for the Bank |
| ? | Random event |
| Item | The Intern hands you a free random item. You can hold 2 |
| Shop (Craft Services) | Walk past and you can buy an item |
| Duel | Pick a rival. You both put coins in. Winner of a quick minigame takes the pot |
| Wheel | Spin the Wheel of Whatever. Pure luck |
| Bank | Walk past: pay 2 coins in. Land on it: take everything |
| Cannon | Pay 5 coins to fly across the lot |
| Trapdoor | Drops you somewhere random |
| Director | Closes Main Street or Middle Street at the first fork, or opens both |
| Light switch | Each pass counts the Spotlight down. At zero, everyone on Middle Street loses half their coins |
| Zimblort | Shady deals |

Routes: **Main Street** is the outer loop. **Middle Street** cuts through the lot. A ladder leads up to **the Catwalk**, which has gold spaces and two places to jump off.

Items: Double Dice, Slow Dice (choose 1 to 3), Banana Peel (trap a space), Swapper (trade places), Thief Glove (steal 7 coins), Soup Magnet (warp next to the soup), Shield (blocks one bad thing).

There are 22 minigames so far. The newest is **Blob Ops**, a first-person shooter: your phone is your own view of the warehouse, left thumb moves, right thumb looks, and the red FIRE button shoots (hold it to keep shooting, drag from it to turn). The TV shows the map and the score. The last 3 turns double every coin space.

## TV keys

| Key | What it does |
| --- | --- |
| F | Fullscreen |
| Enter | Start a 10-turn game from the lobby |
| B / X | Add / remove a bot in the lobby |
| P | Show the admin address, room code and PIN |
| Space | Pause / resume |
| M | Mute |
| R | Back to the lobby after the game |
| N | On the "resume?" screen: forget the old game |

## If something goes wrong

- **Phone says "Reconnecting"**: it went to sleep or lost signal. It rejoins on its own. The game also tries to keep phone screens awake.
- **TV tab got refreshed or closed**: open the TV page again. It offers to resume the same game with the same room code, and phones reconnect by themselves.
- **Someone got locked out mid-game** (new phone, cleared browser): join with the room code and the exact same name. That gives the seat back.
- **Someone left**: their turns time out quickly. Or open the admin page and tap "Replace with bot".
- **A glitch ate someone's coins, or a player is stuck**: use the admin page.

## Admin page

Open **sloneearly.github.io/boardom/admin** on any phone or laptop. Press **P** on the TV to see the room code and PIN.

You can: pause, skip a stuck wait, skip or redo the current step, undo the last step, force the next minigame or play one right now, end the game, edit any player's coins, soups, board space, items and name, hand a seat to a bot (or back), kick, add a bot mid-game, and make the host say something.

The PIN is random for every room. To use your own, open the TV page as `/tv/?pin=1234`.

### Room settings

On the admin page, under "Room settings". They are remembered on the TV computer.

| Setting | What it does | TV key |
| --- | --- | --- |
| Room code hidden | Shows `????` on the TV in place of the code. For streams: give the code out in private. While it is on, the P screen hides the code and PIN too | **H** |
| Room locked | Nobody new can join. People already in can reconnect | |
| Calm mode | No screen shake and no flashes, on the TV and on every phone | **C** |
| Long timers | Every question waits 60% longer for an answer. For streams with a delay, or slow thumbs | |
| Names, shouts and written answers | Anything goes / block hateful words (default) / block hateful words and swearing / no shouts at all. A blocked shout shows as BLEEP! | |
| Minigame tick list | Untick a game and it is never picked | |

## Testing alone

Open **/debug/** (works from the live site or a local server). It puts the TV, the admin panel and up to 8 fake phones in one browser window, with no internet needed. Use the menus for speed and to pick one minigame. Add bots with the B key on the TV, the VIP phone, or the admin panel.

Local server for development: `python -m http.server 8080` in this folder, then open `http://localhost:8080/debug/`.

## How it works

- Static site on GitHub Pages. No server of ours.
- The TV tab is the game host (`js/game.js`). Phones and the admin page reach it by two routes at once and use whichever works:
  - **Direct:** a WebRTC link straight to the TV, set up through [PeerJS](https://peerjs.com). Fastest, but many Wi-Fi networks block devices from talking to each other.
  - **Relay:** messages passed through free public MQTT brokers over a normal secure web connection. Works wherever a web page works. The admin page shows which route each player is on.
- The relay brokers are public test servers. Do not type anything private into the game.
- The game autosaves to the TV browser at the start of every turn and minigame.
- `?local=1` swaps WebRTC for an in-browser channel. The debug page and the tests use that.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `js/phone.js`, `css/phone.css` | Phone controller |
| `tv/index.html`, `js/tv.js` | TV screen: lobby, HUD, end screens, and what each event feels like |
| `js/tv_board.js`, `js/tv_mg.js`, `js/draw.js` | TV drawing: the board, the minigames, shared drawing tools |
| `js/scenes.js` | Minigame sets, cutscenes and how-to pictures |
| `js/audio.js`, `js/sounds.js`, `js/fx.js` | The sound player, the list of which sound file plays for which event, and all screen effects |
| `assets/audio/` | Sound effects, voice lines and music (see `CREDITS.md` in there). Rebuild with `tools/audio.py` |
| `js/ops.js` | Blob Ops map and rules shared by the TV and the phones |
| `js/words.js` | The word filter |
| `js/game.js` | Rules, turns, items, bots, saving, admin commands |
| `js/board.js` | The Backlot map: spaces, paths, forks. Edit to change the board |
| `js/minigames.js` | Every minigame. Add a new one here |
| `js/net.js` | Room codes and connections |
| `js/content.js` | Characters, jokes, host lines, prompts. Edit freely |
| `admin/`, `js/admin.js` | Admin page |
| `debug/` | One-window test page |
| `test/` | Automated tests (Playwright): full bot game, layout and overlap check, real connection run, route fallback |
| `DESIGN.md` | Design notes and the plan for the next milestones |
| `REVIEWERS.md`, `REVIEWS.md` | Six harsh reviewer personas, and the three review rounds the game was put through |

## How this was made

Slone Early designed and directed the game: the idea, the host, the look, which games exist and how they should feel. The code, the drawings (all of it is drawn by code, there are no image files) and most of the jokes were written by an AI, Claude, working from his direction and playtest notes over many rounds. Every commit says so. The sounds and music are recordings by Kenney, not generated. `REVIEWERS.md` and `REVIEWS.md` hold the harsh reviews the game was put through and what changed because of them.

## Credits

- [PeerJS](https://github.com/peers/peerjs) (MIT license), in `vendor/`
- VCR OSD Mono font by Riciery Leal
- All sound effects, voice lines and music by [Kenney](https://kenney.nl), Creative Commons Zero (public domain). Pack list and license files in `assets/audio/`. To swap a sound, drop an MP3 in `assets/audio/sfx/` and change its name in `js/sounds.js`. **M** on the TV cycles sound: all, no music, mute

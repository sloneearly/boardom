# BOARDOM

A party board game hosted by Hosto Mosto. The TV shows the board, everyone plays from their phone. 1 to 8 players, bots fill empty seats.

**Play:** https://sloneearly.github.io/boardom/

## How to run a game

1. On the TV computer, open **https://sloneearly.github.io/boardom/tv** in Chrome. Press **F** for fullscreen and click once so sound works.
2. The TV shows a 4-letter room code.
3. On each phone, open **sloneearly.github.io/boardom**, type the code and a name.
4. The first player in is the VIP. They pick the game length and start.

Nothing to install. Phones do not need to be on the same Wi-Fi as the TV.

## TV keys

| Key | What it does |
| --- | --- |
| F | Fullscreen |
| Enter | Start a 10-turn game from the lobby |
| B / X | Add / remove a bot in the lobby |
| P | Show the admin address, room code and PIN |
| Space | Pause / resume |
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

You can: pause, skip a stuck wait, skip or redo the current step, undo the last step, force the next minigame or play one right now, end the game, edit any player's coins, soups, board space and name, hand a seat to a bot (or back), kick, add a bot mid-game, and make the host say something.

The PIN is random for every room. To use your own, open the TV page as `/tv/?pin=1234`.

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
| `tv/index.html`, `js/tv.js` | TV screen: drawing, sound |
| `js/game.js` | All rules, minigames, bots, saving, admin commands |
| `js/net.js` | Room codes and connections |
| `js/content.js` | Characters, jokes, host lines, prompts. Edit freely |
| `admin/`, `js/admin.js` | Admin page |
| `debug/` | One-window test page |
| `test/` | Automated tests (Playwright): full bot game, layout and overlap check, real connection run, route fallback |
| `DESIGN.md` | Design notes and the plan for the next milestones |

## Credits

- [PeerJS](https://github.com/peers/peerjs) (MIT license), in `vendor/`
- VCR OSD Mono font by Riciery Leal

# BOARDOM

Party board game. The TV browser tab runs the whole show, up to 8 people play from phone browsers. Plain JavaScript modules, no build step, no server. GitHub Pages serves `main`, so **a merge to `main` is live**.

Slone Early designs and directs. The AI writes the code. He works through chat and does not run the code himself.

## Where the truth is

1. The code.
2. `DESIGN.md`: the milestone table, then the newest milestone sections near the end. It is long, so read the sections that touch your task. "Milestone 2 plan" and the first roster rows are history.
3. Everything else, including older notes. If a note disagrees with the code, the code is right: fix the note.

Notes describe the day they were written. "Could not be tested", "could not be watched" or "not done" is worth a fresh try, not a limit to inherit. Numbers in the game are first guesses unless `PLAYTESTS.md` says people tested them.

## What Slone wants from the game

- Mostly big, over-the-top, skill-based minigames that take real play. Blob Ops and Inebriated Steering are the models. Luck and joke games are fine, but rare.
- A shady casino game show for adults: bets, bribes, betrayal that is funny. Faster than Mario Party, never too fast to follow.
- High production value: sets, faces, staging, effects that answer something a player did. Same hand-drawn thick ink look, same blobs, same VCR font. A visual pass does not change gameplay.
- Show, don't tell. In-game text is short and plain: no em-dashes, no "it's not X, it's Y", one sentence unless a second is needed. Read `dev/BANNED_PATTERNS.md` before writing player-facing text.
- No text or graphics overlapping, on the TV (1280x720 and 1920x1080) or on small phones (360x640 and 375x667).
- No generated images, voices or music. No tilt, shake, pinch or microphone controls.
- Every new minigame is checked against "Rules for minigames, from playtests" in `DESIGN.md`.

His calls, not yours: cutting or renaming games, characters and the game itself, changing the duel games, a second board, prices for real money. Placeholder names and lines go in `js/slone.js` so he can swap them.

`PLAYTESTS.md` is his. Do not write in it. `js/credits.js` and "How this was made" in the README must be exactly true today.

## Working here

- Ask when the answer changes what you build. Otherwise pick, carry on, and tell him what you picked.
- Branch and pull request, never straight to `main`. Merge when he says so for that work. The repo has no CI, so your test run is the only check.
- After any change in `js/` or `css/`: `python3 tools/stamp.py`. Without it, phones keep the old files. Stamps cause most merge conflicts: take `main`'s lines and stamp again.
- After any change to how the opening looks or its timing: `python3 tools/film.py`, or TV boxes keep showing the old one.
- Update `DESIGN.md` and the README in the same pull request as the change.
- End commits with the co-author line your session gives you.
- Say what was not tested. Bots and scripted phones are not people, and you cannot hear the audio.

## Tests

Serve the repo with `python3 -m http.server 8080`, then run what your change touches. `BASE=` points a test at another address. Most tests print PASS and FAIL lines and still exit 0, so read the output.

| Command | Checks |
| --- | --- |
| `python3 test/botgame.py 4 0.04` | A whole bot show, start to end |
| `python3 test/sweep.py 0.3 1,2,3,8 ops,tanks` | Named minigames at each player count |
| `GAMES=ops,tanks python3 test/shots.py /tmp/shots 1280 720 0.3` | Overlap and cut-off text. All games takes about an hour |
| `python3 test/robust.py` | TV refresh, dropped phones, kicks, undo |
| `python3 test/footage1.py` to `footage5.py`, `doubles.py` | Turns, soup, slots, ending, doubles |
| `python3 test/life.py` | The background of the board: crowd, table, Bank, sign, Intern, heist |
| `python3 test/teach.py` | The lessons: a card for every minigame, the board lesson, landing cards. `GAMES=all` plays every lesson (about 40 minutes) |
| `python3 test/options.py 4` | What you can do besides roll: the lessons for a turn, bets and deals, the free first bet, the last call, the turn menu, RULES |
| `python3 test/turns.py` | Everybody moves once a round, in order, also when phones reload or drop |
| `python3 test/crashcam.py` | The crash replays in Inebriated Steering |
| `python3 test/remote.py` | The VIP phone as the TV remote, and the plain start on a TV box |
| `python3 test/front.py`, `fun.py`, `eggs.py`, `music.py` | Opening and menu, surprises, hidden things, audio files |

`peer.py` and `routes.py` also need a local PeerServer (9000) and MQTT brokers (8888, 8889).

Handy: `/debug/` shows the TV, admin and phones in one window. `/tv/?local=1&fresh=1&nomenu=1&speed=0.3` skips the front and runs fast. `window.__admin({cmd: 'arcade', id: 'ops', bots: 7})` on the TV page starts a minigame.

## Traps

- The TV is the referee. Phones send input. Only games that judge timing or movement on the phone (first person, House Band, Safecracker) send results back.
- A minigame is a rules object in `MINIGAMES` (contract at the top of `js/minigames.js`) plus a TV drawing. A missing import in the drawing freezes the TV, and `botgame.py` can miss it, so look at the game on the TV page too.
- Every minigame needs a card in `js/howto.js` (goal, up to three steps, a card for each side if it is one against everybody). Before one starts, the show's crew plays its `lobby` mode on the TV with nobody's phone attached, so `run` must work with bots only.
- In doubles, partners share one wallet object. Use `sides()` for places and `foes(p)` for picking a victim.
- Test on the `?local=1` channel, but the real routes are WebRTC and the relay. The relay is slower and cannot carry video.
- `js/odd.js` holds secrets. Do not mention them in the README, pull requests or player-facing text.
- **AI reviewers and playtesters must come in blind.** Start them outside this repo, with only their own persona and the recording. This file and `DESIGN.md` would spoil them.
- **The playtest bench** (`bench/`) costs Slone real money on the API backend. Ask before running it. Changing its model takes more than the name: `act()` in `bench/brains.py` caps a reply at 700 tokens, and newer models spend that cap on thinking first, so replies come back cut off or empty.

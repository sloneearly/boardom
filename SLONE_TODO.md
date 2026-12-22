# SLONE_TODO: the parts only you can do

The anti-slop research came down to one thing: players forgive AI code, and they do not forgive a game where no person
seems to have made the choices. So this list is the part of BOARDOM that has to come from you. An AI cannot do any of it,
and should not try.

Everything here has a slot that is ready and empty. The game runs fine with every slot empty (it uses built-in lines and
stock sounds), so you can do these one at a time, in any order.

**How to see what is left:** run `python3 tools/slone_check.py`. It lists every empty slot and catches file names that do not match.

**How to find a slot:** search the repo for `SLONE-TODO` (slots in code) or for double square brackets with your name in them (blanks in the docs).

Almost everything goes in one file: **`js/slone.js`**. Each slot there has a comment with examples.

## 1. Do these first (an hour, and they change the most)

- [ ] **Record the crowd.** Get a few friends in one room and record cheering, clapping, an "awww", a gasp and a laugh on your phone. The crowd in the game is built from footstep and thump sounds right now, and the credits say so.
  - Files go in `assets/audio/slone/`. What to record and how long: `assets/audio/slone/README.md`.
  - List the file names in `js/slone.js` under `RECORDINGS` (`crowd_cheer`, `crowd_clap`, `crowd_aww`, `crowd_gasp`, `crowd_laugh`).
  - Then fill in `CREDITS.crowd` in the same file, for example `'The crowd is Slone and whoever was over that night.'`
- [ ] **Record Hosto's voice.** "Three! Two! One! Go!", "Time!", "Winner!", "Minigame!" and a line for the champion. You, or the friend with the best announcer voice. A real voice behind the host is the strongest sign a person made this.
  - Same folder. Slots: `hosto_3`, `hosto_2`, `hosto_1`, `hosto_go`, `hosto_time`, `hosto_winner`, `hosto_congrats`, `hosto_minigame`.
  - Then fill in `CREDITS.voices`.
- [ ] **Write 10 house prompts for Open Mic** (the write-an-answer game). About your friends, your town, your inside jokes. `{p}` turns into the name of somebody in the room.
  - Slot: `HOUSE_PROMPTS` in `js/slone.js`. House prompts come up before the built-in ones.
  - Better: hand the phone around and have each friend write two. Then fill in `CREDITS.prompts`.
- [ ] **Name the bots.** Up to 8 names, 12 letters or fewer: friends who could not make it, pets, professors.
  - Slot: `FRIEND_BOT_NAMES`. With none, bots are the show's crew (SEAT FILLER, STAGEHAND, CAMERA 2...).

## 2. Hosto in your words

The built-in host lines were written by an AI. They now react to what happens in the game (streaks, last place, dirty money),
but the voice is still not yours. Any line you write is used about half the time in its spot.

- [ ] `HOSTO.intro`: one line he says at the start of every show.
- [ ] `HOSTO.turn`: lines for when a person's turn starts. Use `{name}`.
- [ ] `HOSTO.winner`: lines after a minigame. `{win}` won, `{lose}` came last.
- [ ] `HOSTO.lastPlace`: lines for somebody stuck in last place. `{name}`.
- [ ] `HOSTO.podium`: lines for the final results. `{win}` won the whole game.
- [ ] `HOSTO.roast`: lines for the roast replay, when the first player out of a minigame gets slowed down and taken apart. `{name}`.
- [ ] `HOSTO.signoff`: a catchphrase he says at the very end of every show.
- [ ] **A speech habit for Hosto.** Carl calls everybody "hon". Zimblort whispers and talks about himself by name. Hosto does not have a habit yet. Pick one and use it in the lines above.
- [ ] **Read `js/content.js` top to bottom once and rewrite any line that does not sound like your show.** It is one file of plain text. Good material: the things people yelled at the TV in your last playtest.
- [ ] **The minigame host lines were rewritten in December** (milestone 3.15) so they sound spoken. They are still the AI's words. Search for `say(` in the `js/batch*.js` and `js/fpgames*.js` files and change any that do not sound like Hosto.
- [ ] `HOUSE_CRASHES`: things from your town to crash into in Inebriated Steering ("SLONE hit ...").
- [ ] `HOUSE_FAKE_DRAWS`: words Hosto says in Standoff before DRAW to make people flinch. Yours are mixed in with the built-in ones (DRAPES, DRAWER, DRAGON...). Names from your group that start like DRAW are the best ones.
- [ ] **The same for batch two** (Ghost in the Machine Room, King of the Charts, Cops and Robbers, Prop Tanks, Night of the Living Extras, Balloon Brawl): the host's remarks are in `js/fpgames.js` and `js/biggames4.js`.
- [ ] **Words inside the five production games** (Rally, Prop Sword Duel, The Fix Is In, Black Market, Blob Alley). The boards along the tennis court (GOLDEN SOUP, ZIMBLORT INSURANCE, TAX GHOST & SONS) and the banner (THE HOSTO OPEN) are in `js/tv_rally.js`. Hosto's umpire lines are in `js/rally.js`. The race commentary on the ticker ("IS PULLING UP. ODD.") and the name HOSTO DOWNS are in `js/fix.js` and `js/tv_fix.js`. The eight goods in Black Market (SOUP, HATS, TAPES, KEYS, DICE, FISH, BULBS, BOOTS) are in `js/market_art.js`. Change any of them to things from your own world.
- [ ] **Play Rally and Prop Sword Duel with a real person before a party.** They were tuned against bots and a scripted player, not against people on real phones. The numbers to change if they feel wrong: `SHOTS` and `COURT` in `js/rally.js` (ball speed, reach, run speed), `SWORD` in `js/swords.js` (wind-up time, stun time).
- [ ] **House Band has no song.** The TV only ticks and claps at 120 beats a minute. A real backing track at that tempo would make the game. Drop it in `assets/audio/music/` and point `band` at it in `js/scenes.js` (`tune:`), or tell the AI the tempo of the track you want and it will retime the notes (`BAND.BEAT` in `js/batch7b.js`, in milliseconds a beat).
- [ ] **The posters in Climb the Billboard** (GOLDEN SOUP, TAX GHOST & SONS, BOARDOM LIVE!, ZIMBLORT INSURANCE) are placeholders in `js/tv_batch8a.js` and `js/phone_apps.js`. Your own ads would be funnier.
- [ ] **The faces in Makeup Department** are simple stand-ins drawn in `js/face_art.js` (a top hat and moustache for Hosto, a cap for a player, a dish and fangs for Zimblort). If you draw real parts, that file is the only place to change.
- [ ] **Monster Movie, Light Fingers and Quiet on Set were balanced against bots only.** One side winning every time is likely on the first real play. The numbers to change are at the top of each game in `js/fpgames3.js` (`MONSTER`, `FINGERS`, `QUIET`) and are listed in DESIGN.md rows 81 to 83.
- [ ] **Set Builders, Getaway and Office Chair Downhill were balanced against bots only.** The thing to watch in Set Builders is whether a late course can still be finished by a person: if round 3 is never finished, lower `SETS.WIND` or the round count at the top of `js/batch11.js`. In Getaway watch whether the passenger has enough to do (`GETAWAY.COP`, `RANGE` in `js/batch10.js`). DESIGN.md rows 85 to 87 list the numbers.
- [ ] **Live on Air needs a room.** It is a talking game and was only tested with bots and a script. The control names are `CONTROLS` in `js/batch8b.js` and Hosto's on-air lines are `HOSTO_LINES` in `js/tv_batch8b.js`: both are placeholders and funnier in your words.
- [ ] **Words inside production batches 2 and 3.** The quiz questions are built in `makeQuestion` in `js/batch7a.js`. Carl's fridge note, SPECIALS board and "ORDER UP!" are in `js/tv_batch7b.js`. The instrument names are `BAND.INSTR` in `js/batch7b.js`. Hosto's lines in these games are plain placeholders: search for `quip(` and `say(` in `js/batch6a.js`, `js/batch6b.js`, `js/batch7a.js` and `js/batch7b.js`.
- [ ] **Names and jokes inside the six newest games.** The prop names in Props Department ("Just a cone"), the host's remarks in Capture the Soup and Pyrotechnics, and the rule cards were written by an AI. They are in `js/fpgames.js`, `js/biggames3.js` and `js/content.js` (`HOW` and `CONTROLS`). Rewrite any that do not sound like your show.

- [ ] **The casino staff.** Grumbo is yours. The other names are placeholders the AI picked: DOTTIE (soup), BEV (wheel), PAT (Security), LEONARD (Bank), GUNNAR (cannon), THE DIRECTOR and THE INTERN. Rename any of them in `CAST_NAMES` in `js/slone.js`, section 3b, and it changes everywhere. Their lines go in `CAST_LINES` right under it. To see all eight side by side, open `/dev/cast_gallery.html`.

## 3. Make it yours to look at

- [ ] **Your sketches.** Photograph the Hosto Mosto sketch and any early drawings. Put them in `assets/slone/` and list up to three in `SKETCHES` in `js/slone.js`. They show on the WHO MADE THIS screen.
- [ ] **A theme tune.** Hum it, play it, anything, as long as it is only BOARDOM's. Slots: `theme_title` (the opening and the main menu), `theme_lobby` and `theme_end`. Then fill in `CREDITS.theme`. Since December 2026 the title and the lobby play a theme the AI wrote in Bosca Ceoil Blue on your computer (`dev/music/`). Listen to it first. If the tune is not the one you would hum, open `dev/music/boardom_main_theme.ceol` in Bosca Ceoil and change the notes, or record your own: a file in these slots still plays in its place.
- [ ] **Check the new faces.** Each blob now has its own eyes and mouth (`eye:` and `mouth:` on each line of `CHARACTERS` in `js/content.js`). The choices are listed in the comment above them. Swap any you do not like. Better still, redraw them from your own sketches and tell the AI what to copy.
- [ ] **Check Zimblort.** He is drawn in code now, from your pixel art in `assets/originals/`. If he is off-model, say what is wrong and it gets fixed (`drawZimblort` in `js/draw.js`).
- [ ] **Character names.** Gloob, Mr. Toast, Plinky, Soup Man, Doux, Sir Wobbles, Grub, Blort Jr. Keep the ones you chose. Rename the ones you did not (the `name:` on each line of `CHARACTERS`).

## 4. Calls only you can make

These were changed in the anti-slop pass. Each one is easy to put back.

- [ ] **Seven minigames are switched off** (the code is still there). See `CUTS.md` for which and why. Agree, or change the `BENCHED` list in `js/content.js`. After a real playtest, delete the ones nobody misses.
- [ ] **Four minigames were renamed** so Golden Soup is the prize and not the punchline: Open Mic (was Quip Soup), Tug of War, Hot Pot, Kitchen Flood. Keep them, change them, or pick better ones.
- [ ] **Is BOARDOM the real name?** Still open.
- [ ] **One sentence that only BOARDOM can say.** Right now the honest pitch is "Mario Party on phones". The research says a game needs a hook of its own. A strong candidate already in the game: the Back Room (bribes, hit jobs, snitching) and the end screen that reads it all back. Write the sentence here: [[SLONE: the one-sentence hook]]

- [ ] **Doubles.** It is a prototype. The questions to answer with real people are in `DESIGN.md` under milestone 3.14: does one person decide everything, is a round shorter with eight people, does soup get too cheap.
- [ ] **The duel games.** They were left alone on purpose. After a real session, look at **What people think of the games** on the admin page: duels are counted apart from the same game played by everybody.

## 5. Playtest, and write it down

- [ ] **Run a real session and fill in `PLAYTESTS.md`.** There is a blank block ready. Include at least one group that is not your close friends.
- [ ] **Tune the numbers from play and log them** in the table in `PLAYTESTS.md`. Every price and payout is a first guess.
- [ ] Fill in `CREDITS.playtesters` in `js/slone.js` with the people who played.
- [ ] Add your own cuts to `CUTS.md` as you make them.

- [ ] **Watch the older games with the new effects on a real TV.** The presentation pass (milestone 3.11 in `DESIGN.md`) was checked with bots, screenshots and the layout check at 1280 x 720 and 1920 x 1080. Nobody has watched it with people in the room. Things to judge by eye: is any shake too much, does a burst ever hide a blob you needed to see, is the bow after FINISH! (2.2 seconds, was 1.8) the right length. Shake amounts are the `shake(...)` calls in the `js/tv_big*.js` files. The bow's length is `sleep(2200, true)` in `finish` in `js/game.js`.

## 6. Bigger jobs that need your direction first

The AI can build these, but each one is a design decision, so they were left alone in this pass.

- [ ] **A different control for each big game.** Eight big games use the same stick and one button. Pick a signature input for each (swipe, hold and release, draw) or cut the ones that feel the same.
- [ ] **Draw the minigame on the phone.** Greed Machine, Janken, Color Panic and the bet screen are grids of buttons. They could be the actual boxes, hands and chips.
- [ ] **Stage each small game its own way.** Most of them still put eight blobs in a row along the bottom.
- [ ] **A real TV view for Blob Ops and Inebriated Steering.** The TV shows a flat map and a progress chart while the fun is on the phones.
- [ ] **Trim the board.** About twenty systems on a five-turn game. The Wheel, Cannon, Trapdoor, Director, Spotlight and Zimblort's deals do not connect to anything else. The dirty money web (bets, Security, snitching, Laundry, Tax Ghost, Bank) does, and it is the most original thing in the game.
- [ ] **Hosto's Favorite** is still guessable from keywords in the hint. Deepen it or bench it.

## 7. When you show it to people

- [ ] Every screenshot and clip you post is a real capture of the game. No generated cover art, ever.
- [ ] Write the page text and any replies to players yourself, short and plain.
- [ ] If anybody asks "did you use AI?", the answer is yes, with the list from the README. Do not soften it and do not apologize for it.
- [ ] Post process: your sketches, the cut list, playtest clips. That is the proof a person made the calls.
- [ ] Keep `js/credits.js` and the README's "How this was made" exactly true. When you add a recording or a drawing, update them the same day.

The full research and checklist: `dev/ANTI_SLOP_CHECKLIST.md`. The writing and design patterns to stay away from: `dev/BANNED_PATTERNS.md`.

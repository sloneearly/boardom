# BOARDOM: design notes

A Mario Party and Wii Party style board game that up to 8 people play from their phones, with Jackbox style humor and a host who never shuts up. Hosted by Hosto Mosto.

Why it exists: Mario Party caps you at 4 players and needs a controller each. Jackbox has no limit, but the group is burned out on it. BOARDOM takes the board, the minigames and the star-stealing drama and runs it all through phone browsers.

Live: https://sloneearly.github.io/boardom/ (TV page: `/tv`, admin: `/admin`, test page: `/debug`)

## Direction (set after the first demo)

- Keep the blob characters and the thick hand-drawn look for everything. Keep the VCR font.
- Host is **Hosto Mosto**: floating showman, comically large top hat, curly mustache, bow tie, floating hands, microphone.
- Zimblort is a side character and easter egg (shady dealer on the board, star of one minigame). No more desert theme.
- Golden Soup stays as the "star".
- 2.5D look. Full 3D only for the over-the-top minigames. (Built without Three.js: the board, the first-person games and the opening are all plain canvas.)
- Up to 8 players. Balance the board and every minigame for that.
- In-game text: short, plain, no em-dashes.

**Changed since then, by Slone:**

- Mostly big, skill-based, over-the-top minigames, with Blob Ops and Inebriated Steering as the models. This replaces the early mix of 40% simple, 20% luck, 30% skill, 10% over the top.
- A shady casino game show for adults. This replaces the plain studio lot.
- One player's turn at a time, each a choice with a clock. This replaces everyone rolling at once.
- No tilt, shake, pinch or microphone controls.
- Show, don't tell: one sentence of text unless a second is needed.

## Milestones

**In** means merged and live. It does not mean people have played it. Real people so far: Slone alone with bots, Andrea alone with bots (3.9), three people in free play (3.10), and four people with the board and the newest minigames (3.18, reported on 26 December).

| # | What | Status |
| --- | --- | --- |
| 1 | Hosting on GitHub Pages, 4-letter room codes over WebRTC, autosave and resume, admin page, bots, one-window debug page, Hosto Mosto, new look | **Done** |
| 2 | New board (branching paths, items, shops, hazards), simultaneous rolls, minigame framework (how-to card + practice round, teams, duels), 11 more games (20 total), relay connection for strict Wi-Fi | **Done** (see below for what moved to later) |
| 2.5 | The feel pass: sound and talking noises, shake, particles, banners, a stage curtain, dice you roll on your phone, minigame sets with cutscenes, slower pacing, less text, shout box | **Done** |
| 3 | The big games. Inebriated Steering and Blob Ops (first-person shooter) are **in**. Real recorded sound and music are **in**. Real-time TV games started in 3.2 (Bumper Blobs, Paint the Set, Blob Derby, Soup's Up). Hosto Kaiju became Monster Movie. Dodge Pool, Sharpshooter, Hurdle Hustle, Block Party and Three.js were never built, and nothing is waiting on them | **Done** |
| 3.1 | Three rounds of harsh reviews by six personas (`dev/REVIEWERS.md`, `dev/REVIEWS.md`): quicker bots, quieter host, icons for spaces and items, room settings for streams and accessibility, shorter long minigames, host lines that name players | **Done** |
| 3.2 | Slone's own playtest notes, all twelve: casino board with a new route (`js/board.js`), four big minigames on the TV with the phone as a gamepad (`js/biggames.js`), a warm-up screen before big games, bets on yourself and Security, lucky boxes, the slot-style event list, roaming dice, the Blob Ops gun and scope, cannon flight, tongues. Then two more review rounds | **Done** |
| 3.3 | Slone's second set of playtest notes, all eighteen, then three **blind** review rounds by seven reviewers (rounds 6 to 8 in `dev/REVIEWS.md`): Tax Ghost and Money Laundry, bets that cost a stake, lie detector Security, the Back Room (bribes, hit jobs, side bets, snitching), duels when you walk past someone, outfits, pause from the VIP phone, a warm-up for every minigame, a Blob Ops kill cam, four more big games (`js/biggames2.js`), credits, a legend under the board, VIP hand-over | **Done** |
| 3.5 | The minigame research and the list of 50 ideas (`claude/boardom-minigame-research.md` and `claude/boardom-minigame-ideas.md` in the project docs). Slone ticked the first 26: 24 in, 2 out. Batch one of the approved games is **in**: Capture the Soup, Props Department, Catch the Intern, Lava Lamp Floor, Pyrotechnics, Standoff. Plus a minigame menu on the admin page that plays any game at any time with any players. Batch two is **in**: Ghost in the Machine Room, King of the Charts, Cops and Robbers, Prop Tanks, Night of the Living Extras, Balloon Brawl. The other 36 approved games went in on 17 December as production batches 1 to 7 (PRs #17 to #22, roster rows 52 to 87) | **Done**, every approved idea is in |
| 3.6 | Maintenance pass while waiting on a playtest: every minigame swept at 1 to 8 players, game-night failure tests, loop and loudness fixes for the music, seven new tracks, cutscene gags for the 14 big games that had none, a 1080p cap and fewer draw calls on the TV | **Done** |
| 3.7 | BOARDOM's own music: a theme, a board theme, a Back Room theme, a last-turns remix, a winner sting, then results music, end music, eleven jingles and five minigame songs, all from one motif, made in Bosca Ceoil Blue on Slone's computer (`dev/music/`) | **In** (PRs #6, #7, #9). Slone has heard the first two batches. The five minigame songs still need his ear |
| 3.8 | Fixes from the first AI playtest (eight AI players, one full show, `claude/boardom-playtest-1.md` in the project docs): a status line on every waiting phone, one walk-past duel a round, controls that stay up through the countdown, a team tie that says so, and smaller fixes to the Back Room, bets, steering and the lobby | **Done** |
| 3.9 | Fixes from the video of that playtest (ties give bets back, shouts at the sides, small phones) and from the first human playtest (JUMP in Kitchen Flood, full-width banners). See below | **Done** (PRs #13, #14) |
| 3.10 | Slone's third playtest (three people, every minigame): a live TV picture for watchers, a VIP menu, a searchable free play list, seven more blobs, volume controls, and changes to fourteen minigames, including first-person Blob Derby and a scary ghost game. See below | **In** (PR #15) |
| 3.11 | The presentation pass on the 35 older minigames: live backdrops, faces, hit effects, the bow after FINISH!. No rule changed. See below | **In** (PR #23), not watched on a real TV with people |
| 3.12 | The opening, shot again as a film: about a minute, all fifteen blobs in it, a real camera moving round sets built in 3D, cel shading, and Hosto with two hands in every shot (`js/tv_opening.js`, `js/cine.js`). See below | **In** (PR #24), not watched on a real TV yet |
| 3.13 | The end screen bug that `test/robust.py` kept failing: PLAY AGAIN worked the instant the end screen came up, so one stray tap from the VIP threw the podium away. It is greyed out for the first 5 seconds now | **Done** |
| 3.14 | What the Mario Party and Jackbox footage changed (`claude/boardom-footage-research.md` in the project docs), in six chunks: soup from round one and minigames that do not come back, a turn that is a choice, slot machines with a cast behind every counter, soup you can steal and an ending that hides the winner, who-am-I fixes and what the TV remembers, and a **Doubles** prototype. See below | **In** (PRs #27 to #32). Bots and scripted phones only, nobody has played it |
| 3.15 | A de-slop and polish round over every live minigame, the board and the ending: Moon Landing's crash fixed, a look of its own for each first-person place (`js/places.js`), a bigger cast in the row games, one set of score cards, host lines rewritten. See below | **In** (PR #34). Bots and scripted phones only |
| 3.16 | Life on the board: a crowd that plays the slots and wanders, three people losing to Zimblort, a Bank you can recognize, a WIN BIG sign that slips to LOSE BIG, the Intern on errands, and PAT chasing thieves. Pictures only, no rule changed. See below | **In** (PR #35). Bots only, nobody has watched it on a real TV |
| 3.17 | The crash cam in Inebriated Steering: the TV replays a crash from the driver's seat. See below | **In** (PR #36). Bots and one scripted phone only |
| 3.18 | Teaching the game, from Slone's fourth playtest (four people, a whole show): a lesson before every new minigame, a lesson for the board, for a turn, for bets and for the Back Room, a card on every space, the same turn order every round, a slower board, and Light Fingers fixed. See below | Waiting on Slone. Bots and scripted phones only |

## What milestone 1 built

- **Static site.** The TV browser tab runs the whole game. Phones connect with a room code. See README for how it works.
- **Resilience.** Phones reconnect on their own. A refreshed TV tab resumes the game with the same code. A seat can be taken back by joining with the same name.
- **Admin page** with a per-room PIN: pause, skip, redo, undo, force a minigame, end game, edit coins, soups and position, swap a player for a bot, kick.
- **Bots** fill empty seats and play every minigame.
- **Debug page**: TV, admin and up to 8 fake phones in one window.
- **Layout checker**: the TV renderer can report the box of every piece of text and every character, and a test fails if any of them overlap. Run on every screen with 8 players and 12-letter names.
- The board and the 9 minigames from the demo still run, as a stand-in until milestone 2.

## Research notes

### Mario Party boards (what makes them more than a circle)

Each classic board has one big gimmick layered on a branching map:

- **Two halves joined by toll bridges, and the star swaps places with the villain** whenever someone lands on an event space. Where you are standing suddenly matters.
- **Player-planted traps** that steal coins or stars from whoever lands there next.
- **A countdown hazard**: a beam that fires down one lane and takes every coin from anyone standing in it. Plus patrols that chase players back.
- **Paths that change**: arrows at junctions flip as the game goes on.
- **Day and night**: the same board plays differently in each, and an NPC will steal coins or a star from a rival for a fee.
- Shared spaces across boards: item spaces, event spaces, shops, and an NPC who sells the star.

Takeaway: a good board is a branching graph plus one or two systems that change the map while you play, plus ways to hurt your friends on purpose.

### Wii Party and Mario Party minigames

- Formats: free-for-all, 1 vs 3 (1 vs rivals), 2 vs 2, duels, and (in Mario Party 7) 8-player games. Battle and coin games change the stakes, not the rules.
- Wii Party games are tiny and readable in two seconds: pop rivals' balloons, sit down first when the music stops, hold the pointer still, pass the bomb, pick a hat nobody else picked, guess how many dominoes fall, memorize a recipe, last one standing dodging balls.
- The 1 vs rivals games give the solo player a different job on a private screen: hide for 20 seconds, drop blocks on runners, set trap tiles, steer a tank. Phones make that easy for us.
- Every game is taught with a rules card and a practice round before it counts.

### Jackbox

- Phone browser as controller, room code, no app, old phones welcome.
- The host talks constantly so it feels like a show (the "Jack Principles").
- Players are the stars: writing and drawing games get laughs from friends.
- Known problems we guard against: slow players get left behind, phones go dark. Every input has a timer with a default, and phones rejoin by themselves.

## What milestone 2 built

- **The Backlot.** 43 spaces: Main Street (outer loop of 30), Middle Street (7, a cut-through), and the Catwalk (6 raised spaces reached by a ladder, with two jump-off points and a slide down). Forks ask the player on their phone and show arrows on the TV.
- **Board features in:** Golden Soup that moves when bought, Tax Man, item spaces, shop, 7 items (hold 2), duel spaces, Wheel of Whatever, bank, prop cannon, trapdoor, Director gate, Spotlight hazard, Zimblort deals, banana peel traps, random events.
- **Pacing.** Everyone rolls at once, then tokens move in order. Side bets and heckles keep waiting phones busy.
- **Minigame framework.** Each game has min and max players, a format (free-for-all, teams, duel-ready), a how-to card, and an optional practice round the first time it appears. The picker only offers games that fit the room.
- **20 minigames.** The 9 from the demo plus Musical Stools, Tug o' Soup (teams), Copy Blob, Color Panic, Stack Attack, Hot Soup, Hosto's Favorite, Trapdoor Tango, Rigged Wheel, Safe Landing, Order Up.
- **Relay connection.** Phones reach the TV directly or through a relay, whichever works. Fixes Wi-Fi that blocks devices from talking to each other.
- **Tests.** Every screen checked for overlap with 8 players and long names at 1280x720 and 1920x1080 and on two phone sizes. Full bot games. Connection and route-fallback runs.

**Not done yet, moved to milestone 3 or later:**

- **Three.js.** The board is drawn on the 2D canvas with a tilted 2.5D camera that follows the moving player. It looks the part and kept this milestone fast. Three.js comes in with the 3D minigames.
- Player-count scaling of the map (closing a loop for small groups, second soup for big ones).
- Security (the NPC that chases you back to the last fork). Catering Carl, the Tax Man, The Intern and Zimblort are in.
- 2v2v2v2 and 1-vs-all formats (the framework supports teams. No game uses four teams or 1-vs-all yet).
- The tiny solo coin game for waiting players.
- Games still on the list: Freeze!, Shake Weight, Bumper Blobs, Dodge Pool, Sharpshooter, Hurdle Hustle, Rhythm Rumble, Block Party, Bad Art Auction.
- Everyone rolling at once was replaced in the feel pass: you now roll on your own turn, so each roll gets watched.

## The feel pass (after the first solo playtest)

Slone's notes: things "slip by", players have little control, it feels too fast, nothing pauses. Wanted: talking noises, input feedback, shake, a dice roll that plays on the phone and then on the TV, minigames that feel like another world with a cutscene first, less text, and a free-text heckle.

### What the research says

- **Juice.** Add tweening, squash and stretch, sound, particles, shake and flashes to things the player causes. The classic demos take a plain game and change nothing but the feedback. Sources: "Juice it or lose it" (Jonasson and Purho, 2012), "The Art of Screenshake" (Nijman, 2013), Steve Swink's *Game Feel*.
- **Juice has to match the game.** Shake and bounce only belong on moments that matter. Too much reads as noise.
- **Shake as "trauma".** Hits add to a 0 to 1 trauma value that drains over time. The shake is trauma squared on smooth noise, not random jitter, so small hits barely move and big hits rattle. Always offer a way to turn it off. Source: Squirrel Eiserloh, "Juicing Your Cameras With Math" (GDC 2016).
- **Feedback in three beats.** Get attention first, then the event, then a short pause before moving on. (Hearthstone feedback write-up by J. Boger.)
- **Chance needs staging.** A random result is only exciting if it is delayed and revealed with sound and motion. A roll button that just prints a number feels like clicking "next".
- **Talking noises.** Undertale plays one short sound per letter with a different voice per character. Celeste gives each character a base tone, random syllables that never repeat twice in a row, and a special ending syllable when the text finishes.
- **UI sound grammar.** Rising pitch means yes or forward, falling means no or back, flat and dull means denied. Build the set from one family of sounds and keep it quieter than you think.
- **The Jack Principles (Jackbox).** One task at a time, few choices, the player always knows what to do next and knows the game is waiting on them. Timing is borrowed from TV.
- **Mario Party.** A rules screen with practice built in, the game waits until everyone is ready, a transition into the minigame, and a victory animation for winners.
- **Animation principles for UI.** Anticipation before, overshoot and settle after. Instant feedback in 50 to 100 ms, big moments 500 to 800 ms.

### What changed because of it

- **Pacing.** The game now waits for every host line to be typed and read before moving on. Each turn is its own moment: a banner with the player's blob, then their dice, then the move. Landing on a space has a beat before the space does anything. (Bots were later sped up, see the review rounds.)
- **Dice.** You roll on your own turn. Tap the die on your phone, it tumbles there, then a big die drops onto the TV, lands with a thud, and flies up to the step counter.
- **Control.** Every waiting screen has heckle buttons and a 10-letter shout box. Heckles make your blob hop and talk on the TV. The phone flashes, plays a sound, and buttons squash on every tap. Coins tick up in the phone header.
- **Sound.** Every sound is a real recording from Kenney's free CC0 packs, converted to MP3 in `assets/audio/`. `js/sounds.js` lists which file plays for which event, `js/audio.js` plays them. One family of UI sounds, a voice per character made from one short sample played at changing pitch (Hosto, Zimblort, Carl, the Tax Man, and each player), an announcer for countdowns and winners, a crowd, and 13 music loops (lobby, board, final turns, results, end, and a rotation for minigames). The crowd clap is built from many small impact samples because no free pack had real applause. M on the TV cycles all / no music / mute.
- **Juice.** `js/fx.js`: trauma shake (off when the device asks for reduced motion), coin, dust, star and confetti particles, flashes, slam-in banners, count-up numbers.
- **Minigame worlds.** A red curtain closes on the board and opens on a full-screen set (12 sets in `js/scenes.js`). Each game opens with a few seconds of cutscene: the title slams in, the players run on, and a prop or Hosto shows the idea. Then a one-line how-to card with an animated phone. Then 3, 2, 1, GO. After: FINISH, the winners big on screen with confetti, then the scoreboard.
- **Less text.** No legend on the board (the name of a space pops up when you land). No instructions on screen during play. How-to cards are one line. Host lines are one short sentence, and the bubble goes away when he is done.

### Known trade-off

A round is slower on purpose for people, and the game waits for them. After the review rounds, bots no longer get the full ceremony: a plain bot turn is about 6 s. Measured at real speed with 5 bots, a round is about 80 s including the minigame. Human turns take longer because the game waits for the tap. The knobs are in `game.js` (`playerTurn`, `rollFor`, `landOn`).

## The review rounds (milestone 3.1)

Slone asked for the game to be torn apart by harsh reviewers before going further. Six personas were built from research into how real critics talk (`dev/REVIEWERS.md`): a veteran dev, a Mario Party player, a YouTube critic, a streamer, an anti-AI critic and an accessibility reviewer. Each reviewed the build three times, and every finding was fixed or answered (`dev/REVIEWS.md`).

What it taught, for next time:

- **Time everything with a stopwatch.** The worst problems were about seconds: 12 s bot turns, a 59 s elimination game where a player who went out early held a dead phone for 53 s. None of that showed in screenshots.
- **Letters are not icons.** Space types and items were labeled with letters and three-letter codes. They read as debug text.
- **The overlap check has blind spots.** Bigger blobs passed it and still put hats through score labels, because it does not look at a blob mid-hop. A real-speed capture caught it.
- **The host is the hook.** He should talk less about what the screen already shows and more about the people in the room.
- **Say how it was made.** The README now does.
- **A persona review is not a playtest.** It found real things. It cannot find what is fun.

## The playtest notes pass (milestone 3.2)

Slone played a solo session with bots and wrote twelve notes. All twelve were built. The big calls:

- **Pacing.** The note: too fast to follow, but faster than Mario Party is still the goal. Mario Party footage could not be watched from here, so the target comes from written sources: a 20-turn Mario Party game runs about an hour with four players (about 3 minutes a round), Super Mario Party about 6 minutes a round, and most Mario Party minigames last about 30 seconds. BOARDOM now runs about 2 minutes a round with four players (measured with one phone and 3 bots): bot turns of 6 to 11 s, about 12 s for a person who taps at once and more with thinking time, and a minigame block of 30 to 90 s. What was slowed: the dice (the phone rolls for about 2 s, then the TV), each step, the pause after landing, and the gap between turns. What was not slowed: waiting on bots to make choices.
- **Minigames.** The note: small games made it feel like a browser toy, and Blob Ops is the model. Four big games were added, all played on the TV with the phone as a gamepad (stick plus one button): Bumper Blobs, Paint the Set, Blob Derby, Soup's Up. The picker now weights big games 3, mid-size 1, small 0.5, opens every show with a big one, and never plays two games that are not big in a row. Duels only use short games.
- **Warm-up.** Big games skip the how-to card. The game runs with nothing at stake, the TV shows it in a frame beside the controls and a ready list, and it starts when everyone taps READY. 45 s at most the first time, 20 s after, 10 s once more than half the people are ready.
- **Board.** Same theme, new route and new look. The Strip is the outer loop of 32 spaces. High Roller Row crosses it left to right and the Alley top to bottom, meeting at a roulette table that is also the Wheel space. The VIP Balcony is a raised walkway over the back half. Six forks, up from four. Everything that stands up (props, players, the balcony) is drawn back to front in one sorted list, which is also what fixed the cannon being drawn under the tiles.
- **Betting on yourself.** Pays 6 where a normal bet pays 3. The winnings are tracked as dirty money and listed on the TV. Landing on Security (three spaces, plus one random event) starts a lie detector on your phone: stop the needle in the green or the dirty money goes to the Bank.
- **Slot list and lucky box.** Random events and free items are shown as a list with a highlight that runs down it and stops. The list is the real draw. The lucky box is a bar that fills and empties on the phone; the tap position sets the payout.

Things to watch in the next real playtest, because they are first guesses: whether High Roller Row and the Alley are worth taking, the self-bet payout against the Security odds, the plate size and dash strength in Bumper Blobs, the soup speed in Soup's Up, lap count and speed in Blob Derby, and whether thumb stick lag over the relay route is acceptable.

## Playtest notes 2 and the blind rounds (milestone 3.3)

Slone played again and wrote eighteen notes. All eighteen were built. Then the game went through three more review rounds, run blind this time. The calls made without asking:

- **Tax Ghost.** It replaces the Tax Man. It takes a fifth of your coins (2 at least), goes to the Bank, and then moves somewhere else. It also drifts one to three spaces after every turn, so no spot is safe for long. A Shield does not stop it. The Money Laundry item (7 coins, or a free drop) gets you past it once, and also washes your dirty money, because a laundry that only did one of those would be a dull item.
- **Bets.** A stake of 2, 5 or 10 coins. Right pays double, a bet on yourself pays triple and the profit is dirty. Wrong loses the stake to the Bank, which makes the Bank space worth more as the game goes on. Stakes leave quietly: a bet is between you and your phone until the results.
- **Security.** A lie detector played on the phone and mirrored on the TV. Clean players: one easy stop, 3 coins or nothing. Dirty players: three stops with a shrinking zone, and one miss loses all of it. A bot takes one stop with the same odds as three, so nobody watches a bot sweat for ten seconds.
- **The Back Room.** Four deals, all private: bribes, hit jobs, side bets, snitching. The amounts are fixed steps so a deal is two taps. A snitch that lands pays half the bust. A wrong tip costs 5.
- **Duels on the move.** Walk past a rival and you may pick a fight, once a turn and not on turn one. Bots rarely start one, never against someone who bribed them, and two bots settle it backstage in one line.
- **Four more big games.** Meatbrawl (teams, a ball and two goals), Red Carpet (light cycles with a jump), Putt Luck (everyone putts at once), Vault Heist (stealth grab). Big games are now picked five times as often as mid-size ones.
- **Warm-up for everything.** Small games and duels show their rule card and a ready list. Big games still run for practice.
- **Phone-first games get the TV.** Blob Ops replays a streak of two or more as a first-person kill cam. Swat the Zimblorts and Inebriated Steering got TV scenes, and the host calls the Steering crashes.

What the blind rounds taught:

- **Blind reviewers find different things.** With no memory of earlier rounds they stopped checking old fixes and started tripping over first impressions: an empty band under the board, a podium line across the blocks, a key hint cut off at the screen edge. Seven strangers agreed on those without seeing each other.
- **A recording has its own bugs.** Round 6 reported blank phone screens that were the recording browser freezing an animation. Round 7 reported names under the wrong blobs that came from splicing two sessions. Each recording fault cost reviewer attention, so the recording is now one session with the test bench explained up front.
- **A real bug got caught by the stills run.** A missing import froze the TV during Color Panic. The bot game test did not catch it because it does not draw the TV for every game.
- **Time fell with each round.** The same 5-turn game took 1018 s, then 836 s, then 727 s.
- **A pass does not carry over.** Marrow and The Verdict passed round 7 and failed round 8. Nothing had got worse: they were new strangers who walked into the next layer (a snitch that never reports back, a minigame where the pick did nothing). Every round 8 finding marked Fixed was fixed after the round and has not been in front of a blind reviewer.
- **Some verdicts will not move.** Ren fails any game where most rounds need two thumbs. KayTee fails a couch game for stream chat. NoSlop fails a game made this way. Those are positions, and the write-up says so.

## How Blob Ops works (milestone 3)

- **Each phone runs its own body.** Moving and looking happen on the phone with no round trip, so it feels instant. The phone tells the TV where it is about 7 times a second.
- **The TV is the referee.** It keeps health, splats, respawns, the bots and the clock, and tells every phone where everyone is about 8 times a second. Phones smooth the gaps.
- **The shooter decides the hit.** When you press FIRE with your crosshair on a blob you can see, your phone tells the TV who it hit. That is what makes it fair on a slow link: what you saw is what counts.
- **Shared rules.** `js/ops.js` holds the map, walls, line of sight and aim test. The TV and every phone load the same file, so they always agree on where the walls are.
- **Known limits.** No teams yet. A phone could cheat (it reports its own position and hits), which is fine among friends. On the relay route other blobs may trail by a fraction of a second.

## Milestone 2 plan (as written before building)

> History. The board, the pacing, the minigame mix and the rendering plan below were all replaced later. Use it for where ideas came from, not for what to build. In the roster table, the rows from 52 on describe the games as built. Older rows can be out of date: later sections and the code win.

### The board: proposed theme "The Backlot"

Hosto Mosto is a game show host, so the first board is his studio backlot: a messy lot of TV sets joined by cables and catwalks. (Theme is open. Other ideas: a food court, a haunted suburb, a soup factory.)

Map shape: about 50 spaces. Two loops that share a middle street, plus an upper level.

- **Junctions.** At a fork you pick a direction on your phone. Arrows show on the TV.
- **The Catwalk (a hill to climb, things to jump off).** A ladder up to the lighting rig. Climbing costs 2 extra steps. The rig has the richest spaces. Two spots let you jump off and land far across the map (shortcut), or on a rival (they lose 5 coins).
- **Shortcuts.** A prop cannon (pay 5 coins, fly to the far loop) and a trapdoor (free, random exit).
- **Hazard: the Spotlight.** A counter ticks down every time someone passes it. At zero the spotlight sweeps one street and everyone standing there loses half their coins. (From the coin beam.)
- **Changing paths.** Landing on a Director space flips the junction arrows for everyone. (From the changing woods.)
- **Soup moves.** The Golden Soup sits at Catering. When bought, or when someone lands on a "CUT!" space, it swaps to another set, and the Tax Man moves to where it was. (From the swapping star.)
- **Traps.** Buy a banana peel or a toll booth and plant it on a space. (From the planted traps.)
- **NPCs.** Catering Carl (item shop), Zimblort (shady deals, will rob a rival for a fee), The Intern (hands out a random item), Security (chases you back to the last junction).
- **Spaces.** Blue (+coins), red (-coins), ? (event), item, shop, VS (duel: pick a rival, loser pays), 1 vs ALL, wheel (pure luck), warp, bank (deposit on pass, jackpot on land).
- **Items** (hold 2): Double Dice, Slow Dice (choose 1 to 3), Soup Magnet, Banana Peel, Swapper, Thief Glove, Shield.
- **Collectibles.** Loose coins and item crates lying on spaces, picked up when you pass.

Scaling for player count: with 2 to 4 players the outer loop is closed for "construction". With 5 to 8 it opens and a second soup appears.

### 8-player pacing

- **Everyone rolls at once.** All phones show ROLL together. Then tokens move in turn order, fast.
- Junction choices and shop choices pop up on your phone with a short timer while others are still moving.
- **No idle phones.** While you wait: heckle buttons (in already), side bets on the next minigame, and a tiny solo coin game.
- Target: one full round (all 8 turns plus a minigame) in about 3 minutes.

### Minigame framework

Every minigame declares:

- `format`: free-for-all, 2 teams (4v4), 4 teams (2v2v2v2), 1 vs all, or duel
- `min` / `max` players (the picker only offers games that fit the room)
- `tv`: shared view, or intro only
- `phone`: controls only, or own view
- a **how-to card** (one or two plain rule lines and a control picture. The old rule was three lines, which turned every card into two rules and a joke. Dropped in the anti-slop pass)
- a **practice round** (about 15 seconds, no stakes, everyone can vote to skip)
- bot behavior

Teams come from the color of the space each player landed on, like Mario Party.

### Minigame roster for v1 (target 30)

Mix target: 40% simple, 20% pure luck, 30% skill, 10% over the top.

| # | Name | Kind | Format | Players | How it plays |
| --- | --- | --- | --- | --- | --- |
| 1 | Mashterpiece | Simple | FFA | 1-8 | Mash a button. **In** |
| 2 | Quick Draw | Simple | FFA | 2-8 | First tap after DRAW. **In** |
| 3 | The Waiting Game | Simple | FFA | 1-8 | Stop a hidden timer at 10.00. **In** |
| 4 | Swat the Zimblorts | Simple | FFA | 1-8 | Whack-a-mole on your phone. **In** |
| 5 | Clash of Calculations | Simple | FFA | 1-8 | Speed math. **In** |
| 6 | Freeze! | Simple | FFA | 1-8 | Hold your phone perfectly still. Twitch and you are out |
| 7 | Musical Stools | Simple | FFA | 3-8 | Music stops, tap to sit. Slowest is out each round. **In** |
| 8 | Tug o' Soup | Simple | 4v4 | 4-8 | Team mash tug of war. **In** |
| 9 | Copy Blob | Simple | FFA | 1-8 | Repeat a growing pattern. Miss and you are out. **In** |
| 10 | Color Panic | Simple | FFA | 1-8 | Tap the color the word is printed in, not the word. **In** |
| 11 | Shake Weight | Simple | FFA | 1-8 | Shake your phone to pump a balloon. First to pop wins |
| 12 | Stack Attack | Simple | FFA | 1-8 | Tap to drop soup cans. Tallest tower wins. **In** |
| 13 | Pick a Box | Luck | FFA | 1-8 | Coins or a bomb. **In** |
| 14 | Janken Gauntlet | Luck | FFA | 2-8 | Rock paper scissors against the host. **In** |
| 15 | Greed Machine | Luck / mind games | FFA | 2-8 | Pick a number nobody else picks. **In** |
| 16 | Hot Soup | Luck | FFA | 3-8 | Pass the boiling pot. It blows on a hidden timer. **In** |
| 17 | Hosto's Favorite | Read the room | FFA | 2-8 | The host drops a hint about his mood. Pick what he wants: wave, bow, dance or do nothing. Three hints, first right answer scores most. **In** (rebuilt after blind round 8: it used to pick a winner for a reason revealed after, and the pick did nothing) |
| 18 | Trapdoor Tango | Luck | FFA | 2-8 | Stand on a tile. Half of them drop. Repeat. **In** |
| 19 | Rigged Wheel | Luck / mind games | FFA | 3-8 | Bet on a wheel slice. The slice with the fewest bets wins. **In** |
| 20 | Bumper Blobs | Skill, big | FFA | 2-8 | A plate floating in soup, on the TV. Shove rivals off. Phone is a gamepad: stick and DASH. The plate shrinks. Two rounds. **In** |
| 21 | Dodge Pool | Skill | FFA | 2-8 | Dodge bouncing balls. Last blob standing |
| 22 | Sharpshooter | Skill | FFA | 1-8 | Drag your crosshair on the TV and pop targets. Do not shoot Zimblort |
| 23 | Hurdle Hustle | Skill | FFA | 1-8 | Side-view race. Tap to jump, hold to duck |
| 24 | Safe Landing | Skill | FFA | 1-8 | Open your parachute as late as you dare. **In** |
| 25 | Rhythm Rumble | Skill | 2v2v2v2 | 4-8 | Tap on the beat. Teams share a combo |
| 26 | Order Up | Skill | FFA | 1-8 | Memorize the order, then build it. Wrong item and you are out. **In** |
| 27 | Block Party | Skill | 1 vs all | 3-8 | One player drops blocks from their phone. Everyone else dodges on the TV |
| 28 | Quip Soup | Funny | FFA | 3-8 | Write an answer, vote. **In** |
| 29 | Bad Art Auction | Funny | FFA | 3-8 | Draw the prompt on your phone, then vote |
| 30 | Blob Ops | Over the top | FFA | 2-8 | First-person shooter in a prop warehouse. Phone is your own first-person view: left thumb moves, right thumb looks, the FIRE button shoots. Three hits to splat, back in 3 seconds with a short shield. TV shows the map, scores and who splatted who. Most splats wins. **In** (teams not yet) |
| 31 | Inebriated Steering | Over the top | FFA | 1-8 | Everyone chugs a drink and drives home through town at dusk. Phone is your windshield: shops, cross streets, traffic, double vision, sway, steering that answers late. Get home. Three crashes and you are wrecked. **In** |
| 32 | Hosto Kaiju | Over the top | 1 vs all | 3-8 | One player is a giant Hosto Mosto stomping a tiny city. Everyone else runs |
| 33 | Paint the Set | Skill, big | FFA | 2-8 | Roll around a tiled floor on the TV and it turns your color. SPLAT paints a circle and shoves rivals. Paint cans. Most floor after 50 s wins. **In** |
| 34 | Blob Derby | Skill, big | FFA | 2-8 | A five-lap race seen from above. The stick points where you want to go. Three boosts, oil slicks, boost pads. **In** |
| 35 | Soup's Up | Skill, big | FFA | 2-8 | Side view. The kitchen fills with soup. Jump up staggered shelves. Land on a rival to bonk them. Last dry blob wins. **In** |
| 36 | Meatbrawl | Skill, big | Teams | 2-8 | Red against blue and one giant meatball on a table with cut corners. Shove it into the other team's bowl. DASH hits it hard. 60 s. **In** |
| 37 | Red Carpet | Skill, big | FFA | 2-8 | You never stop rolling and you unroll a carpet behind you. Touch a carpet or the wall and you are out. HOP jumps one. Three rounds. **In** |
| 38 | Putt Luck | Skill, big | FFA | 2-8 | Mini golf, everybody at once on the same hole. Aim with the stick, hold for power, let go. Three holes, 20 s each, first in scores most. **In** |
| 39 | Vault Heist | Skill, big | FFA | 2-8 | Grab chips off the vault floor. A guard's flashlight freezes you and you drop half. DASH knocks chips out of a rival. 50 s. **In** |
| 40 | Capture the Soup | Over the top | Teams | 2-8 | Blob Ops in two teams on a mirrored map. Carry the other team's Golden Soup home. The carrier is slower and cannot fire. A shutter down the middle opens at half time. 75 s, then next soup wins if level. **In** |
| 41 | Props Department | Over the top | 1 vs all | 2-8 | First person. One seeker, the rest are props among 22 real props. A wrong shot costs the seeker 3 s. Hiders must make a noise every few seconds. Found players join the hunt. 9 s to hide, 60 s to hunt. **In** |
| 42 | Catch the Intern | Over the top | 1 vs all | 2-8 | The Intern sees the whole hedge maze on his phone. Hunters are in first person with a distance meter. The TV shows him for 2 s every so often. Three touches and the hunters win. 60 s. **In** |
| 43 | Lava Lamp Floor | Skill, big | FFA | 2-8 | Three floors of tiles. A tile drops about a second after it is stepped on. HOP clears a gap. Fallen players pop tiles as bubbles. Two rounds. **In** |
| 44 | Pyrotechnics | Skill, big | FFA | 2-8 | A crate maze seen from above. LIGHT drops a firework: 2.2 s fuse, cross-shaped blast, chain reactions, three pick-ups. Walls close in from 36 s. Out players ride a cart round the edge and lob fireworks. Two rounds. **In** |
| 45 | Standoff | Simple | Duel | 2 | Hold the holster, wait for DRAW among fake words, drag to the rival and let go. One round, best of 3 or best of 5 by vote, coin flip on the TV if the two votes differ. **In** |
| 46 | Ghost in the Machine Room | Over the top | 1 vs all | 2-8 | The Tax Ghost is invisible and sees the room from above. The crew, in first person, restarts 3 to 5 machines by standing at them. A touch from the ghost sends you back to a door and drains the machine you were at. FLASH (5 s recharge) stuns the ghost and shows it on the TV. The ghost can cut the lights twice. 75 s. **In** |
| 47 | King of the Charts | Skill, big | FFA | 2-8 | Three steps seen from above. The stage tips toward the crowded side. The blob nearest the middle of the top step has the crown and scores a point a second, triple in the last 20 s. Tap to shove, hold to dig in. 55 s. **In** |
| 48 | Cops and Robbers | Skill, big | Teams | 2-8 | Robbers grab cash bags, cops tag them into a jail in the middle. A free robber at the jail door frees the crew. A full jail pays the cops 2 and empties. Teams swap at half time. Cash plus tags wins. 76 s. **In** |
| 49 | Prop Tanks | Skill, big | FFA | 2-8 | Toy tanks in a crate maze. The gun points where you drive. A shot bounces off two walls and can hit its owner. Three shots at a time. Back in 2 s. A new maze at half time. 64 s. **In** |
| 50 | Night of the Living Extras | Skill, big | FFA, mostly co-op | 1-8 | Zombie extras in six waves and a big one in wave 5. Prop guns fire by themselves at the nearest extra. A touch puts you down. A friend standing on you for a second picks you up (+3). Down for 8 s and you are an extra who scores by biting. 72 s. **In** |
| 51 | Balloon Brawl | Skill, big | FFA | 2-8 | Side view. Three balloons, FLAP to rise, land on a rival to pop one. Rising water, a fish that jumps at low flyers. With no balloons you walk the shore and throw darts. Two rounds. **In** |
| 52 | Rally | Skill, big | Duel, or 2v2 at exactly 4 | 2 or 4 | Tennis. Stick runs and aims. Four shots: topspin, flat, slice, drop. Serve: tap to toss, tap again at the top. Singles tiebreak to 5 (4-4 is sudden death). Doubles to 7, win by 2, serves rotate like a tiebreak. The one game with more than two inputs, on purpose. **In** |
| 53 | Prop Sword Duel | Skill, big | Duel, or bracket | 2-8 | Three lines. Guard with the stick, STRIKE where your guard is, a feint by moving mid wind-up. Block = attacker stunned. 2 players: first to 3. 3 to 8: random bracket, bouts to 2 (final to 3), the rest bet 1, 2 or 3 coins a bout. Sudden death at 45 s. **In** |
| 54 | The Fix Is In | Mind games, big | FFA with secret orders | 3-8 | Horse race on the first-person racer, 3 laps. Secret orders dealt so some clash. Order done = 10. A whip on the last lap for anyone off their order. 15 s for stragglers after the first horse. Then a guess (4) and the reveal. **In** |
| 55 | Black Market | Talking, big | FFA | 3-8 | Pit. Nine of each kind, one kind a player. Offers show a number only. Same number = blind swap. Bell at nine of a kind scores 8 to 15. Others score cards past five. Zimblort card -3, Tax Ghost card -4 from round 2. Three rounds of up to 60 s. **In** |
| 56 | Blob Alley | Skill, big | Rotating 1 vs all | 2-8 | Bowling. Bowler: aim, hold for power, bend with the stick. Pins: waddle, one HOP a ball. Wooden pins fill the rack and knocked pins knock neighbours. Bowler 2 a pin and 4 for a strike, a standing blob 1 a ball. Two balls a frame, one at 6 or more. **In** |
| 57 | Paparazzi | Mind games, big | Rotating 1 vs all | 2-8 | New premise (the old one was Slaparazzi's). The photographer moves a frame and has 6 photos a turn, each with a 0.75 s charge everyone sees. Zimblort alone 3, Zimblort with photobombers 1. Photobombers 1 a photo, 2 with Zimblort in it. Up to 4 photographers. A contact sheet at the end. **In** |
| 58 | Runaway Tram | Skill, big | FFA | 2-8 | Side view. Signs (JUMP) and beams (stick down) at a rising pace, SHOVE, the back car goes every 10 s, then a rising wind on the last car. Out = a pigeon. 2 rounds, 3 with four or fewer. **In** |
| 59 | Hosto's Turntable | Skill, big | FFA | 1-8 | Two bars at different speeds. Red is low (JUMP), blue is high (hold DUCK). 3 lives, 75 s. Direction flips, floor slices drop from 34 s. Out = a lever. **In** |
| 60 | Pie Fight | Skill, big | FFA | 2-8 | Top down. 3 pies, THROW and CATCH (0.34 s window), racks refill, conveyor belts in rounds 2 and 3. Hit 2, catch 1, last one clean 3. Out = lob spare pies. 3 rounds. **In** |
| 61 | Soup Storm | Skill, big | FFA | 2-8 | One life, 100 health. Slap 7, chicken 17 with a long reach, plunger 11 and a slow, banana peel 10 and a slide. Soup closes over 70 s and does 18 a second. Out = a bubble that shoves. **In** |
| 62 | Demolition Derby | Skill, big | FFA | 2-8 | Top down. Car always drives, turns toward the stick, REVERSE. Damage by closing speed, a quarter of it on the nose. Fire ring from 30 s. Out = oil from a blimp. **In** |
| 63 | Deadly Quiz Show | Brains + skill, big | FFA | 2-8 | 5 s clip, question from `makeQuestion`, four tiles. Private hint per phone, one Zimblort lie a game. Wrong tiles drop. SHOVE. 5 questions, last x3. **In** |
| 64 | Mecha Zimblort | Co-op boss, big | All vs boss | 2-8 | Health `60 + n*42`. THROW a chip to stop the nearest reel: own symbol 12, jackpot 40. Stomps, cards from phase 2. 110 s. Scores halved on a loss. **In** |
| 65 | Moon Landing, Take 3 | Skill, big | FFA | 1-8 | Gravity 48, lean + THRUST, fuel. Pads x5/x3/x2/x1, one lander a pad. Dials on the phone only. 3 takes. **In** |
| 66 | Catering Chaos | Skill + hidden info, big | FFA | 1-8 | One context button. Ticket of 2 then 3 on the phone only. Chop = stand still 1.5 s. Crates restock every `5.5/n` s. Rat after 7 s. Plate 2 or 4, double in the last 20 s. 100 s. **In** |
| 67 | Dogfight over the Lot | Skill, big | FFA | 2-8 | Plane always flies at 205, turns 3.1 rad/s toward the stick. 3 hits = down for 3 s, +2 to the shooter. Blimp: +1 a hit, +4 for the pop. Storm clouds spin planes. 85 s. No tilt, as his note asked. **In** |
| 68 | House Band | Rhythm, big | FFA | 1-8 | Chart per phone, judged on the phone's own clock: 65 ms perfect (2), 150 ms good (1), wrong note -1. 120 beats a minute. 2 lanes, then 3. Solo x2 for 8 beats each. Lanes swap at 46 s. 58 s. **In** |
| 69 | Safecracker | Steady hand, touch | FFA, duel | 2-8 | Dial of 40 on the phone, which knows its own numbers. Stiff within 3, hold 0.9 s within 0.6. Number +1, first three to open +4, +2, +1. One jam a number (1.3 s). Fake tick from safe 2, drift from safe 3. Vote 1, 3 or 5. 14 s for the rest after the first opens. **In** |
| 70 | Makeup Department | Memory, touch | FFA, duel | 1-8 | Photo 5 s, 5 s, 2 s. Work 20, 22, 24 s. 4, 5, 6 parts. Match = place (75%) and size (25%), eyes may swap. Points = match x 10, best +2. **In** |
| 71 | Climb the Billboard | Route reading, touch | FFA, duel | 1-8 | 9 lanes, 14 rows, reach 2.0. A left hold is gone for 5 s. Loose holds go after 1.6 s. Bucket every 5 to 8 s with 1.5 s warning. Poster strip at 16 s for 8 s. Top holds = players - 1. 6, 4, 3, 2, 1 for the top, two fewer by height for the rest. 3 billboards. **In** |
| 72 | Catch of the Day | Timing, touch | FFA, duel | 1-8 | Tank 870 by 300, cast within 190 of your boat. Minnow 1, bass 2, tuna 3, boot 0, shark 5. Strain fills while you reel on a pull, snaps at full. Line cut on cast: fish loose 5 s, +1. Shark for the last 30 s. 115 s. **In** |
| 73 | Live on Air | Talking, touch | One crew, scored each | 2-8 | 32 controls in four groups. 4 a desk, 6 at 2 or 3 players. Order time 13, 10.5, 8.5 s. Caller +2, doer +1. Ratings start 60, +3 done, -10 missed, cancelled at 0 (scores halved). A bot's order is shown in a speech bubble on the TV. 3 segments of 36 s. **In** |
| 74 | Crash Test Blobs | Skill, touch | FFA, duel | 1-8 | Flight runs on each phone (`js/crash_sim.js`), first person. Power needle 0 to 1. Props 1, 2, 2, 3, 5, 8. A smash costs 16% of speed. Bonk: faster takes 2. Vote 3 or 5 launches, last double. **In** |
| 75 | The Hit | Hidden in a crowd | 1 vs all | 3-8 | 40 extras, walk speed 58. Mark +3, alive at the end +2, hitman +5 a hit. Shots = 3 + one for every two hiders past the first. Two extras leave every 8 s. Flash blinds for 1.3 s, every 6 s. 80 s. **In** |
| 76 | Studio Tour Shootout | Gallery, touch | FFA, duel | 1-8 | Three sections (24, 24, 20 s), two forks (5.5 s), ghost train (14 s, health `14 + 9n`, +1 for every 3 hits, +5 for the last). Ghost 1, bat 2, gold 5, staff and Zimblort -3. 22% of targets belong to one seat. **In** |
| 77 | Shopping Spree | First person | FFA, duel | 1-8 | New `store` map. Three of seven kinds a call, `ceil(n/2)` of each in stock plus decoys. Cart holds 3. Till pays 5, 3, 2, 2, 1. A faster cart spills a slower one (2.6 s between spills). Gold can last, worth 8. Vote 3 or 5 calls, 36 s each at most. Near-copy labels from the idea are not built: the things are the seven props. **In** |
| 78 | Room Service | First person | FFA, duel | 1-8 | New `hotel` map. 5 glasses. Slide = change of speed x 0.15 + turn x 0.34 a report, x 1.8 on a wet patch, drains 0.6 a second, a glass goes at 1. Shoulder +0.6. Penthouse x2 for the last 28 s. 105 s. Lift doors and luggage carts from the idea are not built. **In** |
| 79 | Stage Crew | First person | FFA, duel | 1-8 | `ops` map. The back end is a trailer of length 1.6 to 3.0 cells worked out on the TV. Wall snag = 0.6 s stuck. Rival hit = flat for 2 s and a dropped prop. 5, 3, 2, 1 by order. Last job: a piano that moves while two are within 1.5 of it, 8 points split. Vote 3 or 5. **In** |
| 80 | Roll Camera | First person, blasters | Teams | 2-8 | `soup` map with the shutters open. Push speed `0.32 + 0.2 x pushers` (3 at most), scaled for the smaller team. Any defender within 1.5 stops it. Checkpoints at a third and two thirds, +10 s each. Half 60 s, overtime 20 s at most. Winners 10, losers 2. **In** |
| 81 | Monster Movie | First person vs top down | 1 vs all | 2-8 | Weak spots take `2 + army` hits each, only from within 60 degrees of dead behind. Stomp radius 2.05, 0.7 s wind-up, 3.8 s between (2.1 s with one spot left, but 2.4 s out of breath every 7 s). Flat for `3.5 + 0.25 x army` s. 95 s. Tail sweep, thrown buildings and the news helicopter from the idea are not built. **In** |
| 82 | Light Fingers | First person, bluff | FFA, duel | 2-8 | 11 guests, one wallet each, refilled now and then. Lift 1.1 s within 1.15. From a rival: up to 3. Security call counts for 2.6 s after a lift starts: thief drops half to the caller, cuffs 3 s. Wrong call -2. Guards at 35 s and 55 s, lights down at 20 s left. 100 s. Bot pickpockets at 2 or 3 players are not built. **In** |
| 83 | Quiet on Set | Red light, green light | 1 vs all | 2-8 | `ops` map in four quarters, one camera each. Red light `2.3 - 0.26 x extras` s (0.65 at least). Firing +1 to the director, script +8, director +5 if nobody gets it. 60 s a round, up to 3 rounds. Props that move and blind spots from the idea are not built. **In** |
| 84 | Rat in the Casino | First person, hidden roles | Hidden teams | 5-8 | 1 Rat at 5 or 6 players, 2 at 7 or 8. Chip target 10 a house player. Tag: within 1.2, 11 s between, refused if any other player has a line of sight within 9. +15 s a tag. Report within 1.7 of a body. Vote 18 s, a strict lead throws somebody out, role shown. Rats win when they are not outnumbered. 150 s. The lights dimming on phones is not built (the TV dims). **In** |
| 85 | Office Chair Downhill | First person race | FFA, duel | 2-8 | Blob Derby's racer with a chair. 3 laps, a tuck a lap. The ball sits 56 track points behind the leader at most and hits each straggler once as it passes: spin, slow for 0.9 s, 2 free tucks. 10, 7, 5, 4, 3, 2, 1. The idea's downhill course through sets is not built: it is the derby loop. No tilt and no SPIN button. **In** |
| 86 | Getaway | Two seats | Crews of 2 | 4, 6 or 8 | Driver on Blob Derby's racer, passenger on a back-window touch screen. Bag range 16 track points, one every 0.7 s. A hit cop is stunned 4.5 s, a hit rival slowed 1.4 s. A cop that catches a car slows it 1.6 s. Cops: 2 to start, one more every 28 s. 10, 6, 3, 1 a crew. The drawbridge and the hot respawn from the idea are not built. **In** |
| 87 | Set Builders | Build, then platformer | FFA | 2-8 | 3 rounds (2 with 6 or more, the course only has room for about 20 traps). Build 20 s, in secret: new traps sit under dust sheets until the run. Run 34 s at most. Flag: 5, 4, 3, 2, 2, 1, 1, 1 unless everybody gets there. A fall within 2.4 s of a rival's trap touching you: +2 to its builder. Sandbags stun 0.6 s, one every 2.4 s, and a runner cannot be hit twice within 1.6 s. Two builders on the same spot: the second trap slides to the nearest gap. If nobody reaches the flag, the trap (or traps) that dropped the most runners is cut before the next round, so a course cannot stay impossible. Traps do not rotate (fans and cannons always face the runners), which the idea had. **In** |

### Rendering

Board moves to Three.js with a tilted camera. Characters and props stay as hand-drawn sprites on billboards, so the look does not change. Minigames with a shared TV view keep the 2D canvas. Blob Ops and Inebriated Steering draw their own first-person view on each phone with plain canvas (Blob Ops is a raycaster, the Wolfenstein way, with the blobs as flat sprites), so no 3D library was needed for them.

## The anti-slop pass (milestone 3.4)

After a research pass on what players call "AI slop" (`dev/ANTI_SLOP_CHECKLIST.md`), the build was changed to cut sameness and to make room for Slone's own hand. The short version:

- **Honesty.** One credits list (`js/credits.js`) on the TV, on every phone, on the lobby and on the end screen. The false "no image files" line is gone: Zimblort is now drawn in code from Slone's pixel art, and the credits say whose character he is.
- **Slone's slots.** `js/slone.js` holds everything only he can supply: house prompts, bot names, host lines, crash objects, recordings, credits rows, sketches. Empty slots fall back to built-in content. `SLONE_TODO.md` is the guide, `tools/slone_check.py` reports what is still empty.
- **Writing.** Rule cards are one or two plain lines. One-word tag closers and the twelve copies of "{win} X. {lose} Y." are gone. The host now says the most specific true thing: a streak, a first win, a run of last places, the top two scores, a player stuck at the bottom, a player carrying dirty money. Carl and Zimblort speak for themselves, each with a habit. Open Mic prompts are about the show and the people in the room, and bots answer the prompt they were given.
- **Minigames.** Seven small games that shared an idea with another game are switched off by default (`CUTS.md`). Four soup-named games were renamed so Golden Soup is the prize and not the punchline.
- **Look.** Each blob has its own eyes and mouth, and the eyes wobble like the body. The phone sits on casino materials (felt, curtain, wood) with the player's color as trim, in place of one purple gradient.
- **Sound.** The fighting-game announcer lines are gone. Slots exist for a real crowd, Hosto's voice and a theme. Stock impact sounds vary in pitch.
- **End of show.** The final screen reads the night back: what the Back Room was up to, who the ghost kept visiting, who Security caught.
- **Glitches.** Board banners and dice can no longer be drawn over a minigame set, FINISH no longer sits on the results table, PAUSED no longer fights the scoreboard, blobs spread out on a crowded space, the ghost only comes up on plain spaces.

Not done in this pass, because each needs Slone's call or real art time: a different control and twist for each big game, a drawing of the minigame on the phone in place of button grids, new sets and staging for the small games, a spectator view for Blob Ops and Inebriated Steering, varied minigame intros, trimming board systems, and tuning numbers from play.

## The approved list, batch one (milestone 3.5)

Slone asked for many more big, over the top games in the mould of Blob Ops and Inebriated Steering. A research pass on what makes party minigames work came first, then a list of 50 ideas with a tick-box checklist. He went through the first 26: 24 approved, 2 rejected (Blind Driver, Hog the Mic), four with notes. The approved games are being built in batches of five or six, one pull request each.

**Batch one**

- **Capture the Soup, Props Department, Catch the Intern** reuse the Blob Ops engine. `js/ops.js` now holds four maps and a `useMap()` switch, and `js/phone_fp.js` is one first-person screen with three modes (gun, prop, hunt) plus a top-down maze screen for the Intern. The TV shows the map, as it does for Blob Ops.
- **One against everyone** is a new format (`format: 'solo'`). The game picks whoever has had the job least often, people before bots. The ready card and the cutscene say who it is.
- **Lava Lamp Floor and Pyrotechnics** are gamepad games on the TV. In both, a player who goes out keeps playing: bubbles that pop tiles, a cart that lobs fireworks. That is the research talking: elimination with nothing to do was the most common complaint about survival games.
- **Standoff** is his note on the duel idea, built as written: both players vote for one round, best of 3 or best of 5, and a coin flip on the TV settles a split vote. Reaction time is measured on the phone, so a slow link does not decide a draw.
- **Laptops and tablets.** He said some people will join on a laptop. The gamepad and the first-person screens take WASD, arrows, SPACE, F and ENTER, and a mouse works as a thumb.
- **Minigame menu on the admin page.** Every game in a searchable list. Pick who plays, add stand-in bots that leave afterwards, choose the one for a 1 vs all game, and play it from the lobby, mid-game or the end screen. A menu game pays no coins unless that is switched on. A game queued for the show that seats fewer than the room draws its players.

**Not built yet from the approved list:** nothing. As of production batch 7 all 36 approved games are in.

**First-guess numbers to watch in a real playtest.** All of these were set against bots and a stopwatch, never against people:

| Game | Number | Now |
| --- | --- | --- |
| Capture the Soup | Round length, carrier speed, soup auto-return | 75 s, 0.8 of normal, 9 s |
| Props Department | Hide time, hunt time, wrong-shot cost, decoys, noise every | 9 s, 60 s, 3 s, 22, 13 then 9 then 6 s |
| Catch the Intern | Touches to win, Intern speed, reveal every, decoys | 3, 0.98 plus 0.035 per hunter (cap 1.24), 12 then 9 then 6 s, 2 |
| Lava Lamp Floor | Tile delay, HOP cooldown, bubble cooldown | about 1 s falling to 0.45 s, 1 s, 2.4 s |
| Pyrotechnics | Fuse, blast range, walls start, cart cooldown | 2.2 s, 2 cells, 36 s, 3.5 s |
| Standoff | Fake words before DRAW, slowest counted draw | 0 to 3, 5 s |

**What was tested, and what was not.** Tested: every new game to the results screen with bots, a full bot show with the new games in rotation, each game driven from a real phone page by keyboard or mouse (moving, firing, LOCK and SWAP, DECOY, a clean draw and an early one), a Standoff duel from a real duel space, the admin menu from the lobby and mid-game, and the overlap check at 1280x720 and 1920x1080 with 8 players and long names. Not tested: real phones, real thumbs, real networks. The first-person games send more data than the gamepad games, so the relay route is the one to watch.

## The approved list, batch two (milestone 3.5)

Six more from the ticked list, merged after batch one.

- **Ghost in the Machine Room, with the twist he asked for.** His note: it must not be the same as Luigi's Ghost Mansion, where the team wins by holding a light on the ghost. Here nobody hunts the ghost. The crew has machines to restart and the ghost has taxes to collect, so the crew wins on work done and the ghost wins by keeping machines off. The camera FLASH does no damage: it stuns the ghost and puts it on the TV for everyone. A taxed player goes back to a door and the machine they were at loses a fifth of its charge. The ghost can cut the lights twice. It runs on the Catch the Intern code with the roles turned round: the one player has the map, everyone else has a meter.
- **King of the Charts** changed in testing. With points for anyone on the top step, five bots stood in a huddle and all scored the same. Now there is one crown: the blob nearest the middle of the top step. It reads at a glance and it changes hands.
- **Cops and Robbers** swaps the teams once, at half time, in place of every 45 s, so each side gets one long go at each job.
- **Prop Tanks** has no mine. The pad has one button and FIRE has it. The maze changes at half time in place of between first-to-3 rounds.
- **Night of the Living Extras** is one stick. The gun aims and fires by itself, so the game is where you stand.
- **Balloon Brawl** rounds are short with bots, about 20 s. Two rounds.
- **Not done for these six:** the short cutscene gag each batch one game got. They open with the title and the cast only.

**First-guess numbers to watch in a real playtest (batch two):**

| Game | Number | Now |
| --- | --- | --- |
| Ghost in the Machine Room | Machines, work per machine, flash recharge and reach, ghost speed | 3 to 5, 7 s plus 3 s per crew member, 5 s and 3.4 cells, 1.02 plus 0.04 per crew member (cap 1.3) |
| King of the Charts | Top step size, shove, round length | 60 shrinking to 40, tap every 1.1 s, 55 s |
| Cops and Robbers | Cop and robber speed, dash recharge, bags on the floor | robbers about a tenth quicker, 2.6 s and 2 s, up to 5 |
| Prop Tanks | Shot speed, bounces, shots at once, time out of play | 300, 2, 3, 2 s |
| Night of the Living Extras | Gun reach and rate, extra health, time to be picked up | 205, every 0.5 s, 3 then 4 hits, 8 s |
| Balloon Brawl | Balloons, safe time after a pop, dart recharge | 3, 2 s, 3 s |

**What was tested, and what was not (batch two).** Tested: each game to results with bots from the lobby and mid-game, a full six-bot show with the new games in rotation, the ghost game from a real phone page as the ghost and as crew (moving, LIGHTS, FLASH), four of the gamepad games from a real phone page by keyboard, and the overlap check at 1280x720 and 1920x1080 with 8 players and long names. Not tested: real phones, real thumbs, real networks. Against bots the ghost taxes a lot (20 or more in a round) and the crew still finishes near the buzzer. How that goes with people is unknown.

## Maintenance pass (no playtest needed)

Done while waiting on a real playtest: work that does not need people at the table. Nothing here changes a rule, a price or a timer.

**Checked, and found sound.**

- Every minigame was played to the end by bots at 1, 2, 3 and 8 players, wherever the game allows that many: all 42 games in the code, 130 runs, no crash and no game that got stuck (`test/sweep.py`).
- Game-night failures were played out with two real phone pages and bots, 19 checks, all passed (`test/robust.py`): the TV tab reopened in the middle of Prop Tanks picks the show back up with the same code, turn and seats, and both phones find their way back; a phone that drops out of Blob Ops rejoins the same seat and lands back in the shooter; the admin can hand a seat to a bot and back, or kick someone, in the middle of a minigame; pause stops the clock and the racers in Blob Derby; undo then redo leaves a running show.
- The network load is small. In the first-person games the TV sends each phone about 2 KB a second in 6 or 7 messages. The gamepad games send almost nothing. The relay route has room to spare.
- No unknown names, missing imports or dead code paths in the JavaScript (eslint). Every sound and music file the code names exists.

**Fixed.**

- **The music stumbled at every loop.** The player trimmed quiet samples off both ends of each track to hide MP3 padding. Chrome does not leave any padding, so it was cutting real music: 58 ms off Swinging Pants and 25 ms off the board music every time round, which reads as a skipped beat every 32 seconds for the whole game. Each track now loops over its exact length from the original file (`MUSIC_LEN` in `js/sounds.js`).
- **One music track was far quieter than the rest.** Retro Reggae, used by six minigames, played about 9 dB under everything else. All new and changed tracks are evened out to the same loudness. Mission Plausible (the last turns) jumped at its loop point in Kenney's own file and clicked every 10 seconds. It has a 4 ms fade at each end now.
- **The TV drew 4K when it did not need to.** On a 4K screen or a laptop at 200% scaling the TV canvas had four times the pixels of 1080p. Measured on the board in a software-drawn browser: 14 frames a second at 4K against 30 with the cap. The TV now draws at most 1080p worth of pixels and lets the browser scale up. `/tv/?hires=1` turns that off.
- **The board made about 2,000 separate draw calls a frame.** Lines, bulbs and rim marks that share a color now go out together: 30% fewer calls with the same picture.
- **Music used a lot of memory.** All tracks were unpacked at start, around 80 MB, and would have been 110 MB with the new ones. Tracks now stay as small MP3 bytes until they play, and only the last three played stay unpacked.
- Two unused announcer files (DEATHMATCH, MULTI KILL) were deleted.

**Added.**

- **Seven more music tracks** from the same Kenney Music Loops pack, so the big games stop sharing six songs: Retro Mystic for Ghost in the Machine Room, Infinite Descent for Night of the Living Extras and Trapdoor Tango, Space Cadet for the sneaking games (Props Department, Catch the Intern, Vault Heist), German Virtue for Prop Tanks and Pyrotechnics, Flowing Rocks for Lava Lamp Floor, Retro Comedy for Balloon Brawl, Kitchen Flood and Swat the Zimblorts, Retro Beat for King of the Charts and Red Carpet. They were picked by name, tempo and measured brightness. Nobody has listened to them in the game yet, so swap any that feel wrong in `js/scenes.js` (`tune:`).
- **Cutscene gags for the 14 big games that had none.** Bumper Blobs, Paint the Set, Blob Derby, Kitchen Flood, Meatbrawl, Red Carpet, Putt Luck, Vault Heist and all six batch two games used to open with only the title and the cast. Each now has a few seconds that show the idea, and most star the players who are about to play: one shoves the other into the soup, one paints a stripe and the other splats it, a tank's shot bounces twice and comes home, the crown changes heads. Each has its own sounds.
- **New tests:** `test/sweep.py`, `test/robust.py`, `test/prof.py` (TV frame cost per game), `test/phoneprof.py` (phone frame rate on a CPU slowed four times).

**Found, not changed.**

- Inebriated Steering is the heaviest phone screen: about 27 frames a second on a CPU slowed four times, against 59 for every other phone game. Most of that is the seeing-double effect, which copies the whole screen once a frame. Two ways around it were tried and did not help in the test browser, which draws without a graphics chip, so it was left alone. Worth watching on an older phone. Calm mode turns the effect off.
- The board is still the heaviest TV screen, about three times the work of any minigame. On a computer with a normal graphics chip that should not show.
- The phone games draw at one pixel per CSS pixel, so they look a little soft on a sharp phone screen. That keeps them fast. Changing it is a look question, not a bug.

## BOARDOM's own music (milestone 3.7)

Slone asked for music people would associate with the game: weird but addictive, in the spirit of Balatro, EarthBound, Undertale and Deltarune, and Nelward, with a party and casino feel. He asked for it to be made in the music programs on his own computer, not generated.

- **Research first.** What those soundtracks share: a plain, hummable tune in a familiar groove, one strange thing at a time, and the same few bars of melody reused in different clothes. The report and the guide written from it are in the project docs.
- **One motif, five cues.** A two-bar tune built on a short-short-long rhythm, a held high note, and a slide from the wrong third up to the right one. The theme states it in D Mixolydian and lifts it to F for the middle. The board swings it in D Dorian and trades it between a chip lead and a marimba. The Back Room plays it at half speed on a muted trumpet and was then slowed down so it sits between keys. The last turns chop it to its first cell over a ticking pulse. The winner sting is its rhythm in plain major.
- **Made by hand in Bosca Ceoil Blue.** Every note was clicked into the piano roll on Slone's desktop. The saved song files were read back after each pattern to check the notes against the plan. The slowdown was done in Audacity. Song files and notes: `dev/music/`.
- **Where it plays.** Title, menu and lobby: the theme (one file, so it carries on from the menu into the lobby). Board: the board theme, which now picks up where it left off after a minigame. Security's lie detector: the Back Room. Last turns: the final-turns cue. Minigame winners: the sting, with the music stepping aside for four seconds.
- **Second batch (December 2026).** Slone heard the first five and said it was the direction he wanted, so the rest is being filled in the same way, a batch at a time. Batch two: the results music (the tune as a cha-cha on a vibraphone), the end-of-show music (the tune as a music-box waltz) and eleven jingles, each one piece of the tune: a turn starting, the new-turn banner, MINIGAME!, a Golden Soup, small wins, events, the last-turns alarm and bad news. The turn, new-turn and event jingles have no third in them, so they sit over the major theme and the minor board music alike. The longer jingles dip the music to about a third while they play. For this batch the notes were written out as Bosca Ceoil song files and then opened, saved and exported in Bosca Ceoil on his desktop. Bosca Ceoil saved them back byte for byte, so the files are exactly what the program itself writes.
- **Third batch: the minigames (December 2026).** Slone asked for the rest of the Kenney music to go, with a few songs shared by feel rather than one per game. Fifteen Kenney loops became five songs, each set by the `tune` in `js/scenes.js`: **Showtime** (13 quick party games), **Under the Table** (12 bluffing, greed, heist and duel games), **Lights, Camera, Mayhem** (11 brawls and shooters, Blob Ops among them), **Joyride** (Inebriated Steering and Blob Derby) and **The Basement** (4 dungeon games). Each is the motif with one odd thing: Showtime runs home on a whole-tone scale, Under the Table freezes for two beats, Mayhem bursts into D Lydian, Joyride swerves up a half step for four bars, and The Basement plays the tune backwards. New instruments were tested first by exporting one held note each and measuring it: Pulse Wave sounds two octaves up, the organs add an octave below, Distortion Guitar comes out as its third harmonic, and Xylophone and Pizzicato Strings are about 20 dB quieter than the rest. Joyride's harmonica was still buried under the organ after the first export, so the organ was darkened and a soft chip square doubles the tune.
- **What was kept.** The menu blips and every dice, footstep, impact, whoosh and voice are still Kenney's. All of the music is BOARDOM's own. The stock tracks and jingles that were replaced are still in the folder.

Not checked, because the AI cannot hear: whether the tunes are any good, whether the chip lead is too sharp on a TV, and whether any phrase reminds people of an existing tune.

## Fixes from AI playtest 1 (milestone 3.8)

Eight AI playtesters (`dev/PLAYTESTERS.md`) played one full 8-player show on the bench in `bench/`. The review is in the project docs as `claude/boardom-playtest-1.md`: 4,059 flags grouped by problem, each checked against the beat log, the pictures and the code. About a third of the loudest complaints came from the bench, not the game, and are not fixed here. What was fixed:

- **Every waiting phone says what is going on.** A big line at the top: YOUR TURN, NOT YOUR TURN with who is up and "You are next.", YOU ARE PLAYING or YOU ARE WATCHING with the minigame or the duel. Two thirds of the show was spent on waiting screens that said "Back to the board." and nothing else.
- **One walk-past duel a round.** The show had 18 duels in 10 turns, more than the round minigames, and six people watched each one. "Pick a fight?" now comes up once a round for the whole table (`WALK_FIGHTS` in `game.js`, Slone's number to change). Hit jobs and VS spaces still make duels. The question shows the stake ("10 coins each") and gives 10 s, up from 7. Both players get a message saying what went into the pot.
- **The controls stay up through NOW IT COUNTS and 3, 2, 1.** They used to disappear for 4 to 5 s right before the game counted. Now the words sit over the controls, greyed, and the real round draws a fresh screen at GO.
- **A team tie says A TIE!** A 1 to 1 Meatbrawl used to say BLUE TEAM WINS while every phone said YOU WIN!. The pay was already right (5 each).
- **The Back Room gets out of the way.** It closes when the phone gets a question (the die, a fork, the soup), so a timer cannot run out under it. An offer now sits above it instead of under it. The first menu shows each deal's price range. A player who already has a hit job is greyed out. SNITCH is greyed out without the 5 coins a wrong tip costs: a broke player used to snitch for free and still collect on a right tip.
- **Blob faces on name buttons** in the bet slip, the duel pickers and the Back Room. Two players called LARRY!!! and LARRY!!1, and a player called NO next to "No bet", stop looking alike.
- **Money says why it moved.** The Tax Ghost tells the phone what it took. "MYSELF" says "illegal. pays x3. Security can take it". The bet slip says a right bet gives the stake back plus 2x. "1 coins" is gone from every host line and message.
- **Inebriated Steering:** a wrecked driver gets the heckle buttons (they used to stare at WRECKED for up to 47 s), the wheel has three spokes (one bar read as a "no" sign), and a flipped car on the TV says WRECKED.
- **The fan's sign** stood under GO all night and read as the turn banner. Fans now stand in the corners and their cards say GO NAME!.
- **Lobby:** the VIP phone names whoever is still picking a blob, and the VIP can start anyway. The show picks a blob for them. In a duel warm-up, one READY of two cuts the clock to 10 s.
- **Small:** the credits have CLOSE at the top too, the outfit screen says "Tap one to finish.", and the Meatbrawl pad keeps a band along the bottom with your team and which way you score.

Checked and found already fine: a wrong room code does say so after a few seconds ("Can't find room ZZQX"). The bench never showed it because it runs on the local channel.

Tested: `test/playtest1.py` (new, 17 checks on real TV and phone pages, all pass), `test/fun.py` (40 of 40), `test/robust.py` (18 of 19, the same "end screen" check fails on `main` too), a full 8-bot show with no errors. Not tested: real people. The duel number in particular is a guess from one AI show.

## Fixes from the playtest video (milestone 3.9)

The screen recording of AI playtest 1 was reviewed frame by frame (project docs `claude/boardom-playtest-1-video.md` and `claude/boardom-playtest-1-game.md`). What it showed about the game, and what was fixed:

- **Ties no longer pay every bet.** On a team tie, a split duel pot or an all-way tie, every bet stake goes back. In the playtest, the 1 to 1 Meatbrawl paid every bettor (self-bets at x3) and added 190 coins to a table that held about 120. The results screen says A TIE. BETS GO BACK, and a tied duel now says A TIE! on both phones as well as the TV.
- **Shouts in minigames sit in the side strips.** Minigames draw in the middle 950 pixels, so each player gets a fixed spot at the side, low on the screen, under the big banners and above the host's caption. They used to stack along the bottom over score strips and the warm-up line, and over each other.
- **During a warm-up, a shout shows in the shouter's own row of the ready list.**
- **The WARM UP tag hangs under the practice frame.** It used to hide the bottom row of the game's score strip.
- **Small phones (375 x 667):** an 8-player bet slip needed 115 px of scrolling to reach BET, and waiting screens needed up to 70 px. The tight grid is more compact and short screens use a smaller blob, so both fit.
- **Hosto's practice gag** "Which one is the jump button?" played in games with no jump button. It is now "Wait. Which one am I?".

Tested: `test/video1.py` (new, 8 of 8), the layout check across all 42 games (812 screens, no problems), `test/playtest1.py` (17 of 17), `test/fun.py` (40 of 40), `test/robust.py` (18 of 19: "game reaches the end screen" still fails, as it does on `main`). End game itself works during a cutscene, a warm-up and after undo and redo. The failure needs that test's whole sequence (a TV reload, a kick, a pause, undo and redo) and is not found yet. (Found in 3.13: it was PLAY AGAIN, not END GAME.)

**What the video said, for Slone to decide** (details in `claude/boardom-playtest-1-game.md`):

- Board turns are 59% of an 8-player show on the game clock, and minigame play is 20%.
- Warm-ups run about 22 s against about 31 s of play.
- Duels drew from 7 short games, so each came up two or three times.
- Low-scoring team games tie: Meatbrawl went 1 to 1.
- Several players spent long stretches at 3 coins or less, which means 1-coin duels and no bets. The last 20 minutes then flooded with coins.
- With one soup on the board, reaching it decided the game far more than having the money: three players ended with 86 to 100 coins and 0 or 1 soups.

## Slone's third playtest (milestone 3.10)

Three people played every minigame in free play, no board. Slone's notes, and what each one became:

| Note | What changed |
| --- | --- |
| Join as a spectator, see the TV on another screen | **JUST WATCH** on the join page, and `/tv/?watch=CODE` (or `/?watch=CODE`) on any laptop or TV. The TV sends a live picture of itself and its sound over WebRTC. Nobody takes a seat. The TV lobby counts the watchers. Needs the direct route: the relay cannot carry video |
| VIP cannot change blob in free play | BLOB on the remote, and blob and outfit in the VIP menu |
| More blobs | Seven more, 15 in all: Mochi, Pip, Cumulo, Spud, Zappa (three eyes), Nana (glasses), Trix. New body shapes, a new mouth, and six new hats that any blob can wear |
| Make minigames searchable in free play | The remote lists every game with a search box. Tap to pick, tap again to play. The list updates in place, so the search box keeps its text |
| Prop hunt: more places to hide, more rounds | Up to three rounds with a new seeker each time, 34 props on the floor instead of 22, 12 s to hide instead of 9 |
| Room code hard to find in free play | A join bar across the top of the free play screen: the address and the code |
| VIP transferable at any time | VIP MENU on the VIP's phone (lobby, free play, and the pause screen during a show): GIVE VIP TO any person |
| Color Panic: drop the shapes, throw in an honest word | No shapes beside the word or on the buttons. One or two questions a game print the word in its own color |
| Kitchen game: fewer shelves, jump spam | Three shelves and two in alternate rows (was four and three), always one jump to the side, never straight up. Only a fresh press jumps, with a short landing |
| Musical Stools: "DANCE..." confusing | One SIT button the whole round, same color before and after. Sit while the music plays and you are out. Listen to the TV |
| Hot Pot: keep the pass buttons on screen | Everyone still in sees the names the whole time. A tap counts only while you hold the pot |
| VIP should cancel a minigame in free play | Pause (II), then QUIT THIS MINIGAME |
| Red Carpet: wrap round the walls, easier, longer jump | The edges wrap. Turns faster, starts slower, tops out lower. HOP lasts 0.85 s (was 0.5) |
| Putt Luck: different random maps | Seven holes, three picked at random each game |
| Catch the Intern: everyone watched the TV | The TV never shows the Intern. Hunters get footprints, cue-card scraps (step on one and the phone points the way) and pings on their phones |
| Ghost: too hard for two, make it scary | Fewer and quicker machines, a slower ghost and a faster camera for a small crew. The crew's view is dark with a torch, the lights flicker, a heartbeat starts when the ghost is close, and now and then it lets you see it. Getting caught is a jump scare on your phone and on the TV, with a scream |
| Easy to remove bots | Every bot is a button on the VIP phone, in the lobby and on the remote: tap it to take it out. The TV lobby tags bots BOT |
| More volume controls | Four volumes, 0 to 10: all, music, effects, voices. In the Booth and in the VIP menu. Each phone has its own sound switch too |
| Janken: best of 3, best of 5 | Everyone votes first: one round, best of 3 or best of 5, like Standoff. Then each player plays their own match against Hosto |
| Best-of-2 games to best of 3 | Bumper Blobs, Lava Lamp Floor, Pyrotechnics, Balloon Brawl and Safe Landing play three rounds. Lava and Pyrotechnics rounds are shorter to make room |
| Blob Derby: first person, clear laps | Each phone is the windshield: the road in perspective, the lap line as a gate with a sign, LAP 2 OF 5 and FINAL LAP on the phone and over the car on the TV. Each phone drives its own car, so steering never waits on the network |
| Clearer exits | The VIP's pause screen has the way out (quit the minigame, end the show, back to the lobby). MAIN MENU on the VIP phone. The TV says ESC in the lobby and in free play |

Three people is a small table. Some of these numbers are now set by crew size (the ghost game) so that 8 still works.

Tested: `test/playtest3.py` (new, 29 of 29, with a live picture over WebRTC against a local signaling server), `front.py` 34 of 34, `andrea.py` 8 of 8, `playtest1.py` 17 of 17, `video1.py` 8 of 8, `music.py` 43 of 43, `eggs.py` 39 of 39, `fun.py` 40 of 40, `routes.py` 5 of 5, the layout check across all 42 games at 1280 x 720 (one overlap in the lobby, three in the reworked games, all fixed and rechecked) and the changed games at 1920 x 1080 (no problems), and a bot sweep of every changed game at 1 to 8 players (no crashes). `robust.py` is 18 of 19 and `peer.py` 20 of 24 here, the same as `main` in this sandbox.

### Rules for minigames, from playtests

Every new minigame gets checked against these before it ships:

1. **Give people a reason to look at their phone.** If the TV shows everything, nobody looks down (Catch the Intern). Put information only the phone has on the phone.
2. **No spam wins.** Holding or mashing a button must never beat timing it (Kitchen Flood). Only fresh presses count for jumps and shots.
3. **Do not give the answer away on the phone.** A button that changes color when it is time to act is the cue, not the TV (Musical Stools). Keep the controls the same and let the room watch and listen.
4. **Controls stay on screen.** Buttons do not appear and disappear with your turn (Hot Pot). Grey them out instead.
5. **Odd numbers of rounds.** Best of 3, not best of 2. Let players vote on length where it fits (Standoff, Janken).
6. **Randomize the layout.** A fixed map gets solved after one play (Putt Luck). Keep a pool and pick from it.
7. **Balance by headcount.** A 1-vs-all game must work at 1 vs 2 as well as 1 vs 7. Scale timers, speeds and goals by the size of each side.
8. **First person where it adds something.** A racer or a shooter on your own phone; the TV keeps the overview.
9. **Say what counts.** Laps, rounds and points are shown where the action is (a gate on the road, LAP 2 OF 5 on the phone and over the car).
10. **Horror means sound and timing, not just a dark color.** Heartbeat, flicker, a glimpse, then the scare. Respect calm mode.
11. **Every game can be quit by the VIP** from the pause screen.
12. **Say how you win first, then how you play.** One goal, at most three steps, and only the player's own side (`js/howto.js`).
13. **If a button only works at certain moments, the phone has to show the moment** (Light Fingers).

## The presentation pass on the older games (milestone 3.11)

Slone asked for the 35 games from before the production batches to get the same four things those batches got: animated sets, expressive blobs, big moments and hit effects. Gameplay was not to change. The reference was how Mario Party stages a minigame (research: `claude/boardom-minigame-presentation.md` in the Project).

No rule changed. Almost all of it is in the TV's drawing code, which reads the game's state and works out what just happened.

**For every game, old and new:**

- **The bow.** While FINISH! is up, every blob takes its bow where it stands. The top earners hop and cheer in a ring of light. Everyone else droops under a small rain cloud. It is one hook in `drawBlob` (`POSE` in `js/draw.js`), so no game has to know about it. The host works out who won before the ribbon comes down (`G.mg.poses` in `js/game.js`).
- **FINISH! is 0.4 seconds longer** (2.2 s, was 1.8 s). The ribbon now clears after about a second so the bow can be seen behind it. This is the only timing that changed.
- **The count.** The cast crouches lower on 3, 2, 1 and jumps on GO. Rays turn behind the number.
- **Every backdrop has something alive in it** (`LIFE` in `js/scenes.js`): light shafts and dust, a tumbleweed and a vulture, a security camera that pans, mirror-ball light, butterflies, a welder, ladles on hooks and one fly, a bat and a spider, birds, moths and a shooting star. All of it stays above the floor line or at the edges. None of it means anything to the game in front.
- **The last five seconds** of a timed game or round are counted at the end of the time bar. Not in a warm-up.

**For the 35 older games:**

- Blobs are `actor`s from the show kit: they lean into a run, waddle, stretch in the air and hold a face. Faces follow the game: scared at the edge of the plate, angry in a dash, dizzy behind the wheel in Inebriated Steering, worried when the pot is hot.
- Knocks, splashes, pickups and outs get a burst, dust, drops or stars, a floating word where it helps (SPLASH!, BUSTED!, +3) and a small shake. Scores on the strip and the scoreboard jump when they go up.
- Bigger beats get a word that hits the screen: RED SCORES!, SHUTTER OPEN, WAVE 3, THE BIG EXTRA, CROWN x3, READY OR NOT.
- Each playfield throws a shadow on the set behind it (`lift` in `js/show.js`). A few got set dressing that is only decoration: vegetables going round in the Bumper Blobs soup, steam off anything hot, a sun in Balloon Brawl, fog and a dark edge in Living Extras and Vault Heist, a shine on the top step in King of the Charts.
- Row games (Quick Draw, Janken, Musical Stools, Copy Blob, Color Panic, Hosto's Favorite, Greed Machine) put a pool of light under each blob.

**How the TV knows what happened.** The older games never report events. `js/show.js` has four small helpers that compare this frame's state with the last one: `diff(key, n)` (how much a number moved), `rose(key, on)` (true on the frame something becomes true), `chg(key, v)` and `born(key)` (first sighting of a shell or a flame), plus `bonk()` for two things that have just come together. A value nobody has looked at for over a second starts again from nothing, so a new round or a replay never fires old news. Instant replays fire the effects again, on purpose.

**Rules for effects from here on:**

1. An effect answers something a player did or something they need to know. If it does neither, it belongs in the backdrop, small and at the edge.
2. A face is information. Scared means danger is close. Do not use a face only because it is funny.
3. Floating words stay short and never sit on the title, the score or a name for more than a moment.
4. Shake is small (0.1 to 0.3) for knocks and larger (0.4 to 0.5) only for a goal, a splash that ends a round or a boss.
5. Nothing a player has to read is drawn only as an effect. Effects repeat what the scoreboard and the phones already say.

**Not done, and why:**

- The older games still sit in a framed playfield on a backdrop. The production games paint the whole screen. Rebuilding 35 stages would have changed where everything is, which is a bigger job than a visual pass.
- The smaller games still put the blobs in a row along the bottom (see `SLONE_TODO.md`, section 6).
- The seven games that are switched off (see `CUTS.md`) only got the parts every game gets.
- Blob Ops and Inebriated Steering still show a map and a progress chart on the TV. (Steering got a crash cam in 3.17.)

## The opening, filmed (milestone 3.12)

Slone's note: the opening was fine but did not stand out. It should hook people, look a good deal better than the rest of the game, use different angles and shading, have every blob in it, and make sense to look at. His example: when Hosto knocked on the glass, both his hands were at his sides and a third one did the knocking.

Same story and the same order of events as before. About 64 seconds now (it was 22). Any button still skips it.

| # | Part | What happens |
| --- | --- | --- |
| 1 | The dead party | Over the back of the couch as the TV clicks on. Then the whole room from the far side: fifteen blobs, bunting half off the wall, a board game nobody finished |
| 2 | Small hours | Five close-ups: the clock, Plinky asleep on Mr. Toast, Pip's ball knocking over Trix's house of cards, Mochi's party horn in sleeping Spud's face, a fly landing on Zappa's eye |
| 3 | The set | The camera goes over their heads to the TV: static, the test card, a pigeon reading the news (NOTHING HAPPENED TODAY), then the set goes dark |
| 4 | Hosto | A curtain, a drum roll, a spotlight. He comes up into it, shades his eyes to look the room over, and raps on the inside of the glass with his free hand. BORED? |
| 5 | The grab | He parks the microphone in his hat band, cracks his knuckles and puts both hands through the screen. They empty the room: four off the couch, Gloob stretched off it, Blort Jr. caught in the air, six swept up and rolled in like dice, Doux tapped on the shoulder, Cumulo lifted off the beanbag, and Grub carried out still asleep. A hand turns the set off on its way back in |
| 6 | The tube | Down a tunnel of neon rings, cards, chips and dice. Half way the camera turns to look back up it |
| 7 | The Strip | They land in a heap in the road. The Golden Soup comes down on the Main Stage and the board spaces light up towards it. Hosto: FIRST TO THE SOUP WINS. They look at each other and go |
| 8 | The sign | BOARDOM lands a letter at a time. Seven blobs on the letters, eight along the front |

**How it is made**

- **A camera.** `js/cine.js` is a small film kit: a camera with a position, a point it looks at and a lens; flat shapes placed in a set and drawn in the usual wobbly ink; a painter's list that draws far things first. The living room (`js/open_room.js`) and the Strip (`js/open_strip.js`) are each built once and filmed from wherever the shot wants. No 3D library.
- **Light.** The TV is the lamp in the living room, in whatever colour is on it. Walls and floor get a pool of that colour. Each face of a box is lit by how much it faces the light, in five steps.
- **Cel shading.** A character is drawn into its own small canvas, then given a hard shadow on the side away from the light and a bright edge on the side that faces it. A character with the light behind it goes dark with a bright rim all round. A blob facing away from the camera is drawn from behind, with no face.
- **On twos.** Those small canvases are redrawn twelve times a second while the camera moves at full speed, the way drawn animation is shot. It also keeps the work down.
- **Two hands.** Hosto's hands are placed by each shot, never by the Hosto drawing itself (`hostoOn` in `js/open_tv.js`). His left holds the microphone until it goes in his hat band. A hand that is out in the room is not on the screen with him, and comes back onto the screen when it goes back in.
- **One piece of choreography.** The grab is worked out in the room itself (where each glove and blob is at each moment), so the five cameras that film it cannot disagree with each other.
- **Sound.** Quiet until Hosto: the clock, the set's hiss, the channel clicks. His entrance brings in the spy-lounge track (`sly`). The theme starts in the tube, as before.

**Calls made without asking**

- A slow computer gets the same opening without the cel shading and the grain. The TV switches to that by itself if most frames in a second and a half take longer than a 24th of a second. `/tv/?lite=1` forces it.
- The power button screen is the first shot of the opening, held: the back of the couch, the set off, one red light.
- The pigeon reads the news now. It was Doux, who is on top of the TV being the aerial.
- The rare versions still work: the Wrong Grab (the cat, the lamp or the pizza goes first), the Intern filling in for Hosto, and the empty room after the last show.
- The phones still draw the old flat living room (`js/room.js`) for the thing that should not be there. It is the same room, seen less well.

## The end screen bug (milestone 3.13)

`test/robust.py` had failed "game reaches the end screen" since milestone 3.8, and the notes guessed it needed the test's whole sequence (a TV reload, a kick, a pause, undo and redo). It did not.

- **What happened.** END GAME worked every time: bonus soups, the silly awards, then the end screen. The end screen was up for about a tenth of a second. The test's stand-in phones tap the first button they see every 0.15 s, and on the VIP's phone that button is PLAY AGAIN. One tap sent the room back to the lobby, the next tap hit QUICK, and a new show started before the test looked.
- **Why it matters at a party.** PLAY AGAIN was live the moment the end screen came up. A VIP still tapping from the silly awards could throw away the podium, the tapes and the group photo before anybody saw them, and there is no undo from the lobby.
- **The fix.** PLAY AGAIN is greyed out for the first 5 seconds of the end screen (`END_HOLD` in `js/game.js`), then lights up. The TV checks it too, so a tap already on its way is ignored. Every other way out (the VIP's pause screen, the admin page) works as before.
- **Tested.** `test/robust.py` 21 of 21, with two new checks: the button is grey when the end screen appears, and the end screen stays up for its hold while the phone keeps tapping. `fun.py` 40 of 40, `playtest1.py` 17 of 17, `video1.py` 8 of 8, `andrea.py` 8 of 8, `eggs.py` 39 of 39.
- **To judge at a game night.** Whether 5 seconds is right. Long enough that nobody skips the podium by accident, short enough that nobody waits on a grey button.

## What the footage changed (milestone 3.14)

The research watched people play Mario Party and Jackbox. The findings are in the project docs. Slone's notes on them: keep the duel games as they are until real players have judged them, prototype doubles next to singles, no repeated minigames until all have been on, new characters for the spaces you deal with, and turns that feel like a choice. His four answers: 45 seconds a turn with a warning and a setting, a slot machine pays a soup at the end and coins from rivals until then, a pair rolls together and splits the steps, and all four board ideas (a wheel you can bribe, the three-reel swap, the Security badge, a floor that changes for the last turns).

| Chunk | What went in | Where |
| --- | --- | --- |
| 1 Soup and memory | The first can is 10 coins for everybody and close to Start. Steps to the nearest soup on phones, blobs and forks. A minigame does not come back until every game that fits the room has been on, across shows. A short card for games the whole room knows. Rally stops at 75 seconds | `js/memory.js`, `soupStop`, `nextMinigame` |
| 2 Turns | The camera closes in, the phone opens the turn menu, the clock runs. After a sale the camera goes to where the next soup is | `menuFor`, `js/tv_scene.js`, `stepCamera` |
| 3 Slot machines and the cast | Grumbo, Dottie, Bev, Pat, Leonard, Gunnar, the Director and the Intern, each with their own scene. The wheel shows its real odds and takes bribes | `js/cast.js`, `grumbo`, `wheel` |
| 4 Stakes and the ending | Zimblort steals soup for 25 coins, THE BIG SWAP, Pat's badge, last place picks the final floor, the graph, bonus soups drawn from what happened, trapdoors | `zimPass`, `bigSwap`, `finaleFloor`, `soupGraph`, `finalReveal` |
| 5 The room | Name tags over blobs when a round starts, THIS IS YOU on the phone, house records, thumbs, last night, bets and the Back Room open one round at a time for new people, MY MAP while you wait, a third of a second where a new question ignores taps, Open Mic reads answers one by one | `whoIsWho`, `openSystems`, `peekOf` |
| 6 Doubles | See below | `js/pairs.js`, `js/tv_pairs.js`, `pairTurn` |

### Numbers to argue with

| Number | Now | Why |
| --- | --- | --- |
| Soup | 10 for the first can, 20 after | In bot shows half the table ended with no soup at all when every can was 20. Now it is about one in four at 4 players and 5 turns |
| Cans on the floor | 3 up to 10 turns, 2 at 15, one more with 5 players | Same reason |
| Slot machine | 10, then 5 more each time it changes hands. Rivals pay 5 | It has to be worth less than a can during the game and exactly one at the end |
| Theft | 25 coins, one can per victim per round, a Shield stops it | Stolen stars drive the talk in seven of the Mario Party groups on video, so it is in. The cap is a guess that keeps one player from being cleaned out in a single round |
| Turn clock | 45 s, warning at 10 | Slone's call |
| Splitting the pot | 25 s | Long enough to argue |

### Doubles

One wallet is one object: both blobs of a pair read and write the same coins and soups (`share` in `js/pairs.js`), so every rule that pays or charges a player pays or charges the pair without knowing about it. `sides()` is one player per wallet, for places, the turn order, the scoreboard, the graph and the podium. `foes(p)` is everybody except you and your partner, and every rule that picks a victim asks it. In singles both give the plain answer, so singles runs the same code as before.

Things to watch when people play it:

- Does one person decide everything? If so, try hiding the split from the TV until both say yes, or let each blob veto its own steps.
- Eight people make four turns a round, not eight. That was the point. Time a real round.
- A pair earns from two payouts, so soup sells faster than in singles. In bot shows a pair ends a 10-turn game with 3 to 10 cans. If it feels cheap, raise the price in doubles first.
- Team games only come up with two or four pairs. With three pairs somebody would have to play against their partner.

**Not done:** a second board (it waits until this one has been played), and any change to the duel games.

**Checks:** `test/footage1.py` to `test/footage5.py` and `test/doubles.py`. `test/shows.py` plays whole bot shows and prints when soup sold, who had none and whether a minigame came back (`python3 test/shows.py 8 5 2 0.02 doubles`).

## The de-slop and polish round (milestone 3.15)

Every live minigame was played by eight bots and looked at, one sheet of pictures at a time, then every line of text was read in one sitting. The board and the row games were measured against `claude/boardom-footage-research.md`. A few rules moved with it, listed under "What changes how it plays".

**What Slone reported**

- Moon Landing, Take 3: a crash moved the lander to a fixed spot in mid-air (about 240 px up and 48 px sideways in one frame). It now lies where it hit, then its own wire hauls it straight up. A swinging wreck also pushed a flyer on every step, 50 times a second, which threw people across the set. It is one knock now.
- The High Roller Row signs were drawn before the balcony's posts. They stand nearer, so they go on after.

**Where the sameness came from**

| Found | Cause | Now |
| --- | --- | --- |
| Twelve first-person games looked like one purple room | One color table shared by the TV and the phones | `js/places.js`: floor, walls and what is painted on them, by game. The floor plans and the rules are the same. Blob Ops and Catch the Intern keep their colors |
| Eight tiny blobs in a line under an empty set | The row used 930 of 1280 px | The row uses the whole stage and the blobs are about 1.7 times the size (`rowW`, `big` in `js/tv_mg.js`) |
| Hits hid the players | `pow` drew 2.4 times the size it was given | About as wide as the blob it hits, as the footage said |
| Titles and small colored words turned to mud | Every outline was dark, on dark letters too | `txt` gives small dark letters a pale outline, and every game has the lit sign |
| Ten copies of the score strip, with 11 px names | Pasted from file to file | `strip` in `js/show.js`, 15 px names |
| Every host line had the same beat ("Office chairs. Three laps. Mind the wrecking ball.") | Written as captions | Rewritten as things a person would say. The pattern is in `dev/BANNED_PATTERNS.md` |

**Also:** the final screen is about the winner (half again as big, and the name is the headline), machines and signs on the board no longer cover a space or a word, Kitchen Flood's camera keeps up with the leader, the moving pad in Moon Landing bounces off the other pads, the same shout twice in one spot is shown once.

### What changes how it plays

- Moon Landing: one knock from a wreck instead of dozens. Wrecks hang at 250, not 300. A light tips you away from it, not always to the right. The moving pad stays between its neighbors.
- Kitchen Flood: the camera only. The soup rises as before.

**Not done:** Blob Derby and Rat in the Casino still show the couch their least interesting view (the footage research suggests a short first-person clip at each crash). Inebriated Steering got one in 3.17. Stack Attack keeps the old narrow row because of its scenery.

## Life on the board (milestone 3.16)

Slone asked for more going on in the background of the board, without it being distracting. Everything is in `js/tv_life.js`, drawn by the TV alone. It reads the game and never writes to it, so no rule, coin or save knows it is there.

| What | How it behaves |
| --- | --- |
| The crowd | Eight blobs in dusty colors play the wall slots, queue at the snack bar and the Bank, chat, and walk to another spot now and then. They jump when somebody runs past |
| Zimblort's table | Three players, a hand every nine seconds. He wins about six hands in seven and his chips pile up. A seat with no chips drops through a trapdoor and a new blob comes up |
| The Bank | A building with LEONARD in the window, a heap that grows with the pot, the pot on the front, and a green runner to its space. Coins fly in whenever the pot grows. At $0 a moth lives in the vault. The key under the board says "bank jackpot" |
| The sign | WIN BIG, 14 to 26 seconds at a time, then a flicker and LOSE BIG for about three. Sometimes the Intern runs in with a ladder and hits it until it says WIN again |
| The Intern | Crosses the floor with boxes, papers or coffee, stops, forgets which way, carries on |
| The heist | A masked blob leaves the slots or the snack bar with a bag of money and PAT runs after. PAT wins about three in five. PAT's booth is empty and its light goes round while it lasts |
| Carl | Stands behind his own counter now |

**What keeps it in the background:**

- The crowd is smaller and duller than any player, and nobody in it ever stands on a space. The table is the only place they are inside the Strip.
- One errand or chase at a time, 9 to 17 seconds apart.
- Nothing makes a sound.
- Nothing new starts at a fork, while the camera is showing something, or in a minigame. Everything holds still behind the wheel, the slot list and the counter scenes.
- Calm mode: the sign changes without flickering and the crowd does not hop.
- The bag of money is not the pot. The number on the Bank only moves when the game moves it.

Security's booth, the cards and the big chips moved a little so nothing covers the word SECURITY or the table.

**To judge at a game night:** does anybody look at the crowd when they should be looking at the player whose turn it is? If so, lower the numbers in `LOOKS` and `wait` first. Does anybody take a blob in the crowd for a player?

**The Intern (Slone's call, 22 December 2026):** the thin green one with the headset is the real one. `drawIntern` in `js/fun_draw.js` is the only drawing of him, and the board, the item spaces, the cutscenes and the opening all use it. The yellow shirt version and the white egg in Catch the Intern's cutscene are gone. In the game itself the Intern is still the player's own blob.

**Checks:** `test/life.py` puts each scene on by hand and takes pictures.

## The crash cam (milestone 3.17)

Slone said yes to a short driver's-eye clip on the TV at each crash in Inebriated Steering. The footage research asked for it: the fun was on the phones and the couch watched a chart.

- **What it shows:** the last second before the crash from the driver's seat, a little slow, then the hit. The thing goes over the roof, the windshield cracks, and the mirror shows the driver's face. About three seconds.
- **It is the real drive.** The phone sends its last second with the crash (about 600 characters: where the car was, the wheel, the cars ahead). The street comes from a seed, so the TV can build the same one. A bot has no phone, so its crash is acted out against the next thing in its road.
- **One street, two screens:** the town moved out of `js/phone.js` into `js/drive.js`. The phone's picture is the same as before, pixel for pixel.
- **Where it sits:** under the lanes with three cars or fewer. With more, on the side away from the car that crashed.
- **When:** one at a time, with 1.5 s of race in between. A crash during a replay waits up to 5 s, and a wreck goes first. With a full room some crashes get no replay. The game waits for the last wreck's replay, so it can end up to 3 s later. No replays in the warm-up.
- **The host** names what the picture shows when a replay starts (`CRASHES_SEEN` in `js/content.js`, plus `HOUSE_CRASHES`). Other crashes keep the old list.
- **Calm mode:** no spin, no white flash, no seeing double.
- **Instant replays** after a game leave the crash cam out, and Blob Ops' kill cam too. The kill cam used to show as a box of static there.

No crash, life, score or control changed. The timings are first guesses. `test/crashcam.py` checks it with a scripted phone and bots.

## Teaching the game (milestone 3.18)

Slone's fourth playtest, reported on 26 December 2026: four people, himself included. Everybody enjoyed it, liked the look and laughed, most of all at blobs getting splatted. But it went too fast, and most of the time people did not know what the goal was, what was happening on the board or how to play the minigame. One player did not know they were after the soup until about halfway. Somebody thought their turn was skipped. The newest minigames confused people most.

| Note | What was wrong | What changed |
| --- | --- | --- |
| Warm-ups did not teach | The goal, the controls, a live game and a ready list all came up in the same second, and the goal was the smallest thing on the screen. In a game of one against everybody, both sides' rules were mixed in one list | **A lesson first** (`teach` in `js/game.js`, words in `js/howto.js`). How to win, alone and big. Then the show's crew plays the game on the TV while up to three steps come up one at a time. Each phone has its own player's card and GOT IT. Only for a game somebody in the room has not played. The VIP can skip it |
| " | A row that only said "warming up..." | The ready list says LOOK AT YOUR PHONE, trying it out, or what they managed ("STOLE A WALLET"). `did()` in `js/game.js` |
| " | READY from just over half the room cut the clock to 10 s | It takes three in four, and leaves 15 s. The longest first warm-up is 60 s (was 45) |
| " | The TV drew every main button red and every second one blue. The phones do not | The TV uses the phone's colors |
| The goal | One line in the speech bubble at the start of the show | A lesson for the board when somebody is new (four pictures, on the TV and on phones), MOST SOUP WINS under the round for the whole show, and how far the soup is on every waiting phone. In minigames the goal stays up through the warm-up and under the 3, 2, 1, on both screens |
| What is going on on the board | A small tag with a space's name, then a joke | A card for every landing: the chip, its name, what it does. Longer the first time in a show. The shop, the Tax Ghost, slot machines, Zimblort's thefts and walk-past fights get one the first time somebody meets them |
| What options they had | Greyed-out buttons on the turn menu gave no reason, or the wrong one ("needs 3 players" with four people) | They say when they open |
| Too fast | | **Easy pace** on the board: waits and host lines last 35% longer. QUICK on the admin page is the old speed |
| A skipped turn | No way to skip one was found for a connected phone, except the same turn crashing twice. But the order moved up one place every round, so whoever opened a round closed the next one: with four people, six other turns in between instead of three | **The same order every round.** The line at the top shows everybody and ticks off who has been. When the clock or a sleeping phone plays a turn, the TV and the phone say so. A waiting phone counts down to your turn. The admin page lists every turn. A turn that crashes twice pays 10 coins and says what happened |
| "Turn" meant two things | TURN 2 / 5 and YOUR TURN | The big ones are called rounds |
| The newest games | | Fourteen games with a trick to them (`TRICKY`) wait until everybody in the room has played five minigames |

**Light Fingers was broken.** SECURITY only works on somebody who has just stolen, and the phone was meant to show that. It never did: the mark was skipped for anybody in disguise, and there everybody is in disguise. Thieves have a red "!" over them now, the buttons are STEAL and CATCH, an arrow points at the nearest wallet, and in the warm-up the guests steal too so there is always somebody to catch. **The Hit** says what to do on both kinds of phone. **Getaway** picks its crews before the warm-up, so whoever practices driving drives.

A TV that remembers people from before this counts them as new once, so they get the lessons. Records and the list of played games stay.

**Watch for this at the next playtest:** Does anybody still ask "what do I do?" after the lesson? Do people tap GOT IT without reading? Is the lesson too long by the third new game? Is easy pace slow for people who know the board? Does going first every round win more often?

### Bets, deals and what you can do on a turn

Slone, a day later: most players never touched bets, deals or items, because they did not know they were there.

| What was wrong | What changed |
| --- | --- |
| The menu was a big die with four small words under it. MAP, DEALS and BET said nothing about themselves | BEFORE YOU ROLL comes first, with the four buttons and a line each, and the die under them. A button nobody has used on that phone says NEW. The TV's card lists the same four, so the table learns from everybody's turn |
| Bets and the Back Room opened with one banner and one joke | Each has a lesson of four pictures (`LESSON_BETS` and `LESSON_DEALS` in `js/howto.js`), and there is one for a turn before the first one (`LESSON_TURN`). The VIP can skip them |
| Knowing about it is not the same as having done it | Everybody gets a Double Dice before the first turn. The first bet is a free 5 coins, and all phones make it at once while the TV shows who is in (`betCall` in `js/game.js`). Both only when somebody at the table is new |
| **Whoever moved last could not bet**, except from their own turn menu: the slip came up and the minigame closed it in the same moment. A slip that ran out never came back | LAST CALL FOR BETS before the minigame, up to ten seconds, only if somebody has not answered. A waiting phone has a button for the slip, or says what your bet is |
| In a first show, people watching a duel in round one were asked to bet before anybody had said what a bet is | Not until bets are open |
| "Right: your stake back, plus 2x" | "Right: you win 10. Wrong: you lose 5", for the stake you picked |
| No place to look anything up | RULES on every waiting phone and on the turn menu (`RULES_PAGE`) |

Numbers in `LESSON_BETS` and `RULES_PAGE` are written out, so change them with `BET_STAKES`, `BET_X` and `SELF_X`. The lessons take 18 to 30 seconds each at easy pace. Two players get no bets, and no hit job.

**Watch for this too:** Does anybody bet in round four without being asked? Does the last call get people to bet, or just hold things up? Is almost a minute of lessons before the first roll too much?

`test/teach.py`, `test/turns.py` and `test/options.py` check it. Nobody has played it yet.

## Running on a TV box (Christmas Eve 2026)

Slone put the game on a Google TV Streamer and it lagged. What changed, all behind `LITE.on` in `js/draw.js` (a TV box, or a computer that falls behind in the opening):

- **Kept pictures.** The menu street, the floor, the ground spaces, the VIP deck, the props that stand still and the legend are drawn three times, once per boil frame, and stamped from then on. While the camera moves, one picture drawn from a fixed camera is slid and stretched to fit. Canvas calls a frame went from about 530 to 170 on the menu and about 1,700 to 800 on the board. A fast computer still draws everything live, and so does the overlap checker (`window.__collect`).
- **Characters are kept too.** `puppet()` in `js/draw.js` keeps a picture of each blob, Hosto, Zimblort, Carl, soup can, chip stack and the roulette wheel, per look, mood and boil frame. Hops, squashes, leans and floating hands are done by placing it. Sweat and sparkles go on top, live. Windy nights are drawn live. At most one new picture is made at a time; until it is ready the character's last one stands in.
- **Minigame sets are kept.** `drawSet` paints a set's backdrop, stage edge and lamps once per boil frame with `still()`, inside `posed()`, which holds the clock so only the boil moves. The living parts of a set are drawn on top each frame. Pieces that fill a floor (pies, gala guests, makeup mirrors, the premiere crowd) are puppets.
- **Minigames that paint their own backdrop** use `scene()` in `js/show.js`: the backdrop and whatever stands still on it is one kept picture in three poses. Keep anything that glides (scrolling layers, players, balls) outside it. If a part blinks between two looks, put the blink in the id, not the key, so both looks are kept. `still()` drops the pictures used longest ago once it holds 30 million pixels (about 120 MB).
- **`{ still: true }` on a blob** means it does not breathe. It is kept like any other. (`raw: true` is the one that draws it by hand, for `keptBlob` itself.)
- **Board props are kept by size, not by place** (`stood()` in `js/tv_board.js`). Pictures tied to the camera had to be painted again for seconds after every move: about 20 props, three times each. Now each prop, sign, tag, the ghost and the Intern is a puppet, so the camera can leave and come back for free. What a prop depends on goes in its look; no new sizes are made while the camera moves; props off the screen are skipped. The card table, a loaded cannon and a bank taking coins are drawn live. Scoreboard rows are kept until something in them changes.
- **Less confetti.** Bursts are half the size, with at most 140 pieces.
- **Outlines as rectangles.** `js/ink.js` draws the other solid outlines as chains of thin rectangles, because `ctx.stroke()` is what these graphics chips are slowest at. Dashes, glows and big round ends still use `stroke()`.
- **The opening** is a film on a TV box: `assets/film/opening.mp4`, made by `tools/film.py` from the game's own drawing at full quality. The code still runs underneath and draws nothing, so the sounds and lines land where they always did. If the film is missing, slow to load or stuck, the plain opening is drawn live. The two rare openings are not on TV boxes, because the film is of the usual one. **Film it again after any change to how the opening looks or how long it lasts.**
- **Loading.** The TV page lists its modules up front (`tools/stamp.py` writes the list), sound files download while the title screen waits, and four at a time get unpacked in place of all of them on the first press.
- **The VIP's phone is the remote** on the title screen and the menu, before it has a blob. The address and code are on both.

`test/remote.py` checks the remote and the plain start.

## Open questions for Slone

1. Is "BOARDOM" the real name?
2. Blob Ops: does it keep up on the relay route (each phone sends its position about 7 times a second)?
3. Soup price and game length feel: wait for the first real playtest.
4. The relay uses free public servers. Fine for game night. A private relay would be sturdier. Worth setting up?

## Playtest checklist

- New in 3.12: did the room watch the opening the first time, or skip it? Where did they laugh? Did it stutter on the TV computer (if it did, the plain version should have taken over by itself)?
- New in 3.10: does anyone use JUST WATCH, and is the picture smooth on your Wi-Fi? Can the VIP find the pause menu's QUIT? Is first-person Blob Derby fun or just hard? Did the ghost scare make anyone jump? Does the honest word in Color Panic catch people?
- New in 3.9: do shouts at the sides of the TV get noticed during minigames? Does an 8-player bet slip fit on the smallest phone at the table? Did anyone tie a team game, and did getting the bet back feel fair?
- New in 3.8: does the line at the top of a waiting phone get read, or ignored? Is one walk-past duel a round too few or right? Do people use the Back Room more now that it shows prices?
- New in 3.7: could anyone hum the theme afterwards? Does the board music grate after an hour? Is the chip lead too sharp on the TV? Does any tune remind someone of a song they know? Did the winner sting feel like a win?
- New in 3.6: does the music fit each big game? Any track that grates after an hour? Did the cutscene gags get a laugh, or get skipped past?
- On a 4K TV: does the picture look soft? If it does, open the TV page with `?hires=1` and see whether it still runs smoothly.
- Did every phone connect on the first try? Which phones and networks had trouble?
- How long did 10 turns take with your group?
- Which minigames got cheers, which got groans?
- Did anyone feel left out or lost?
- Did soups feel too rare or too easy?
- Were any phone screens confusing?
- What did people yell at the TV?
- New in 3.2: did the stick and button feel responsive in Bumper Blobs, Paint the Set, Blob Derby and Soup's Up? On which phones and networks did they lag?
- Did anyone take High Roller Row, the Alley or the VIP Balcony on purpose? Was it worth it?
- Did people bet on themselves? Did Security ever catch anyone?
- Was the warm-up before big games welcome or in the way?
- Did the dice, the event list and the lucky box feel like a moment, or like a wait?
- New in 3.3: did anyone use the Back Room? Which deal? Did a bribe or a hit job start an argument (the good kind)?
- Did losing a bet stake sting the right amount? Are 2, 5 and 10 the right steps?
- Is the Tax Ghost scary or just annoying? Did anyone buy Money Laundry to get past it?
- Could people stop the lie detector needle on a real phone? Was three stops too many?
- Did walking past someone and picking a fight happen too often?
- Meatbrawl, Red Carpet, Putt Luck, Vault Heist: which one got asked for again? Which one dragged?
- Did rapid taps in Blob Ops still zoom the page on an iPhone?
- Did a tap on the stick side fire the button by accident?
- Was a warm-up before every small game too much waiting?
- New in 3.5: Props Department: could the seeker ever find anyone? Did hiders use LOCK and SWAP, or just stand still?
- Catch the Intern: is being the Intern fun, or lonely? Could hunters read the distance meter?
- Capture the Soup: did anyone score? Did the shutter opening change the game?
- Lava Lamp Floor and Pyrotechnics: did out players use the bubbles and the cart, or put the phone down?
- Standoff: did the fake words catch anyone? Did the vote and coin flip feel like part of the duel or a delay before it?
- Did anyone play on a laptop? Did the keys make sense without being told?
- First-person games on the relay route: did other blobs jump around?
- Batch two: Ghost in the Machine Room: could the crew land a FLASH on a ghost they cannot see? Was the meter enough? Is being the ghost fun?
- King of the Charts: did the crown change hands, or did one person sit on it? Did anyone use hold to dig in?
- Cops and Robbers: did jailbreaks happen? Is being a cop as much fun as being a robber?
- Prop Tanks: did people get hit by their own shots, and laugh about it?
- Night of the Living Extras: did people pick each other up? Was turning into an extra a good second life?
- Balloon Brawl: were the rounds too short? Did shore players use the darts?

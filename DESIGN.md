# BOARDOM: design notes

A Mario Party and Wii Party style board game that up to 8 people play from their phones, with Jackbox style humor and a host who never shuts up. Hosted by Hosto Mosto.

Why it exists: Mario Party caps you at 4 players and needs a controller each. Jackbox has no limit, but the group is burned out on it. BOARDOM takes the board, the minigames and the star-stealing drama and runs it all through phone browsers.

Live: https://sloneearly.github.io/boardom/ (TV page: `/tv`, admin: `/admin`, test page: `/debug`)

## Direction (set after the first demo)

- Keep the blob characters and the thick hand-drawn look for everything. Keep the VCR font.
- Host is **Hosto Mosto**: floating showman, comically large top hat, curly mustache, bow tie, floating hands, microphone.
- Zimblort is a side character and easter egg (shady dealer on the board, star of one minigame). No more desert theme.
- Golden Soup stays as the "star".
- 2.5D look. Full 3D only for the over-the-top minigames.
- Up to 8 players. Balance the board and every minigame for that.
- In-game text: short, plain, no em-dashes.

## Milestones

| # | What | Status |
| --- | --- | --- |
| 1 | Hosting on GitHub Pages, 4-letter room codes over WebRTC, autosave and resume, admin page, bots, one-window debug page, Hosto Mosto, new look | **Done** |
| 2 | New board (branching paths, items, shops, hazards), simultaneous rolls, minigame framework (how-to card + practice round, teams, duels), 11 more games (20 total), relay connection for strict Wi-Fi | **Done** (see below for what moved to later) |
| 3 | The big games: Blob Ops (first-person shooter), Inebriated Steering, Hosto Kaiju. Real-time TV games (Bumper Blobs, Dodge Pool, Sharpshooter, Hurdle Hustle, Block Party). Three.js | Next |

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

## Milestone 2 plan (as written before building)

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
- a **how-to card** (three lines and a control picture)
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
| 17 | Hosto's Favorite | Pure BS | FFA | 2-8 | Do anything. The host picks a winner for a reason revealed after. **In** |
| 18 | Trapdoor Tango | Luck | FFA | 2-8 | Stand on a tile. Half of them drop. Repeat. **In** |
| 19 | Rigged Wheel | Luck / mind games | FFA | 3-8 | Bet on a wheel slice. The slice with the fewest bets wins. **In** |
| 20 | Bumper Blobs | Skill | FFA | 2-8 | Top-down arena on the TV. Knock rivals off. Phone is a joystick |
| 21 | Dodge Pool | Skill | FFA | 2-8 | Dodge bouncing balls. Last blob standing |
| 22 | Sharpshooter | Skill | FFA | 1-8 | Drag your crosshair on the TV and pop targets. Do not shoot Zimblort |
| 23 | Hurdle Hustle | Skill | FFA | 1-8 | Side-view race. Tap to jump, hold to duck |
| 24 | Safe Landing | Skill | FFA | 1-8 | Open your parachute as late as you dare. **In** |
| 25 | Rhythm Rumble | Skill | 2v2v2v2 | 4-8 | Tap on the beat. Teams share a combo |
| 26 | Order Up | Skill | FFA | 1-8 | Memorize the order, then build it. Wrong item and you are out. **In** |
| 27 | Block Party | Skill | 1 vs all | 3-8 | One player drops blocks from their phone. Everyone else dodges on the TV |
| 28 | Quip Soup | Funny | FFA | 3-8 | Write an answer, vote. **In** |
| 29 | Bad Art Auction | Funny | FFA | 3-8 | Draw the prompt on your phone, then vote |
| 30 | Blob Ops | Over the top | FFA or 4v4 | 2-8 | First-person shooter. Phone is your own 3D view with twin sticks. TV shows the map and kill feed |
| 31 | Inebriated Steering | Over the top | FFA | 2-8 | Everyone chugs a drink and gets in a car. Phone is your windshield: blur, spin, wobbly delayed steering. Reach the finish or be the last one not crashed |
| 32 | Hosto Kaiju | Over the top | 1 vs all | 3-8 | One player is a giant Hosto Mosto stomping a tiny city. Everyone else runs |

### Rendering

Board moves to Three.js with a tilted camera. Characters and props stay as hand-drawn sprites on billboards, so the look does not change. Minigames with a shared TV view keep the 2D canvas. Blob Ops and Inebriated Steering use full 3D on the phones.

## Open questions for Slone

1. Is "BOARDOM" the real name?
2. Blob Ops controls: twin sticks with auto-fire when aimed (easy on phones), or a fire button?
3. Soup price and game length feel: wait for the first real playtest.
4. The relay uses free public servers. Fine for game night. A private relay would be sturdier. Worth setting up?

## Playtest checklist

- Did every phone connect on the first try? Which phones and networks had trouble?
- How long did 10 turns take with your group?
- Which minigames got cheers, which got groans?
- Did anyone feel left out or lost?
- Did soups feel too rare or too easy?
- Were any phone screens confusing?
- What did people yell at the TV?

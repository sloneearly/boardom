# BOARDOM

A party board game hosted by Hosto Mosto. The TV shows the board, everyone plays from their phone. 1 to 8 players, bots fill empty seats.

**Play:** https://sloneearly.github.io/boardom/

**Who made it:** Slone Early designed and directed it. An AI wrote the code, the drawings and most of the words. The full list is under [How this was made](#how-this-was-made), and in the game on every phone and on the TV (press I).

**Start here if you are Slone:** [`SLONE_TODO.md`](SLONE_TODO.md) lists the parts only you can do, and where each one goes.

## How to run a game

1. On the TV computer, open **https://sloneearly.github.io/boardom/tv** in Chrome. Press **F** for fullscreen.
2. Press any key (or click, or any button on a gamepad). That turns the sound on and plays the opening (about a minute). Any button skips it.
3. On the main menu, pick **START A SHOW** (the Main Stage). The TV shows a 4-letter room code.
4. On each phone, open **sloneearly.github.io/boardom**, type the code and a name.
5. The first player in is the VIP. They pick the game length and start.

The address and the room code are also on the title screen and the main menu. The first phone in works as the TV's remote there: arrows, OK and BACK.

On a TV box (Google TV, Fire TV, a TV's own browser) the game plays the opening as a film (`assets/film/opening.mp4`) and keeps finished pictures of the menu street and the board in place of redrawing them, because those boxes are slow at drawing. A computer that cannot keep up switches to the same by itself. `/tv/?lite=1` turns it on anywhere and `/tv/?lite=0` starts without it.

### The main menu

Hosto's lot at night, with four places on it, each with its own host:

| Place | Host | What it does |
| --- | --- | --- |
| Main Stage: START A SHOW | Hosto Mosto | The board game |
| Rehearsal Hall: MINIGAMES | Grub | Free play. Everyone joins as usual, then the VIP's phone becomes a remote for a list of every minigame on the TV. Any game plays with whoever is in the room, and stand-in bots fill a game's minimum. Nothing counts. After the results it comes back to the list |
| The Booth: OPTIONS | The Tax Ghost | Volume (all, music, effects, voices), flashes and shake, answer time, room code on the TV, shout box filter, and whether the opening plays |
| Back Alley: EXTRAS | Zimblort | Who made this, the opening again, the TV keys |

Arrow keys or WASD move, Enter picks, Esc goes back. A mouse or a gamepad works too. **Esc in the lobby goes back to the menu.** The room, its code and everyone in it stay put, so you can switch between a show and free play.

The opening and the menu only come up on a fresh TV. A TV tab refreshed in the middle of a show, or while people are sitting in the lobby, goes straight back to the room. `/tv/?nomenu=1` skips the front every time.

Nothing to install. Phones do not need to be on the same Wi-Fi as the TV.

## How a game goes

The board is **The Backlot**, the casino floor of Hosto Mosto's game show. Most Golden Soup after the last round wins. Coins break ties.

Before the game everyone picks a blob and then **dresses it**: any hat or accessory in the game goes on any blob.

Each round:

1. Players take turns, in the same order every round (top to bottom on the scoreboard). The line at the top of the TV ticks off who has been. The TV closes in on your blob and your phone opens the **turn menu**. Before you roll you can use an item, look at a map that says what each roll lands on, bet on the next minigame, and make a deal in the Back Room. A button you have never used says NEW, and the TV shows the same list. You have 45 seconds, with a warning at 10. When they run out the dice roll by themselves, and the TV and your phone say so. The VIP sets the time in the lobby (20, 30, 45, 60 or 90 seconds, or no limit). **Tap the die** and it bounces around your screen, lands, and you walk. At a fork the TV puts the name of each road and the steps to the nearest soup on its arrow.
2. Everyone plays a **minigame**. The first time somebody in the room meets a game there is a **lesson**: how to win, on its own, then the show's crew plays the game on the TV while up to three steps come up beside it. Your phone has your own card (in a game of one against everybody, only your side) and a GOT IT button. Then every minigame and every duel has a **warm-up**: the game runs for practice with nothing at stake, the TV lists who has tried it and who has done the thing it is about, and it starts for real when everyone has tapped READY (or after 60 seconds the first time, 20 after that). A game that everybody in the room has played on this TV before gets a short card instead, and the VIP can skip any of it. After each minigame every phone can say MORE LIKE THIS or LESS LIKE THIS. The count is on the admin page, with duels listed apart.

Landing on a space puts up a card with its name and what it does. While the host is quiet, a **legend** under the board says what every kind of space does.

The **VIP** (the first person in) can pause the game from their phone at any time. So can Space on the TV and the admin page. The VIP's pause screen is also the way out: quit a free play minigame, end the show, or go back to the lobby. **VIP MENU** on the VIP's phone hands VIP to anyone, sets the TV's four volumes (all, music, effects, voices), adds and removes bots (tap a bot's name to take it out) and sends the TV back to the main menu.

**Just watching:** on the join page, type the code and tap **JUST WATCH**, or open `sloneearly.github.io/boardom/tv/?watch=CODE` on another laptop or TV. It shows a live picture of the TV, with sound. It needs the TV and the watcher to reach each other directly (most home Wi-Fi does).

While you wait, **MY MAP** and **MY ITEMS** on your phone let you plan your next turn, and **RULES** says how everything works.

If somebody at the table has never played on this TV, the show opens with a short lesson (most soup wins, soup costs coins, roll to get there, minigames pay), and the first round is only dice, soup and one minigame. Fourteen minigames with a trick to them wait until everybody in the room has played five. Before the first turn there is a lesson about what you can do on it, and everybody gets a Double Dice to try. Bets open in round two and the Back Room in round three, each with its own lesson. The first bet is free, and everybody makes it at the same time.

### Doubles (prototype)

The VIP picks **SINGLES** or **DOUBLES** in the lobby. In doubles two blobs are a pair:

- Tap **PICK A PARTNER** and then a name. When you have both tapped each other, you are together. Anyone left over is paired up at the start, and an odd one out gets a bot.
- A pair has one wallet and one shelf of Golden Soup. Items stay in your own pocket.
- A pair takes its turn together, on one clock. Both roll, and both dice go into one pot. Then you have 25 seconds to split the steps: drag the bar on either phone. One blob can walk all of it. You both have to say yes. The TV marks where the split would put each of you.
- Both payouts from a minigame go into the wallet. Partners are always on the same side in a team game. Games of one against everyone are left out.
- You cannot rob, duel or make deals with your own partner.

### Bets

Between turns your phone offers a bet on the next minigame: pick a player and put down 2, 5 or 10 coins. If you closed it, there is a button for it while you wait. Right before the minigame there is a last call of up to ten seconds for anybody who has not answered. Right wins twice the stake. **Wrong loses the stake** to the Bank. Your phone tells you how it came out. You can bet on **yourself** to win three times the stake, but that is against the rules: the winnings are **dirty money**. Only your own phone shows how much dirty money you hold, and you can never hold more dirty money than coins. People watching a duel can bet on it the same way.

### The Back Room (DEALS button on your phone)

The TV never shows any of this.

| Deal | What it does |
| --- | --- |
| Bribe | Slip someone 2 to 20 coins. A bribed bot will not pick a fight with you. A bribed person owes you nothing |
| Hit job | Pay someone 5 to 15 coins to duel a rival of your choice within three turns. They can say no |
| Side bet | You against one rival on the next minigame, 5 to 20 coins each, winner takes both |
| Snitch | Tip off Security about someone, once a turn. If they hold dirty money and fail the lie detector, half is yours. If they were clean you pay them 5. Your phone tells you which |

### Things on the board

| Space | What it does |
| --- | --- |
| Blue / red / gold | Gain 3 coins / lose 3 coins / gain 8 coins (gold is on the VIP Balcony and High Roller Row) |
| Golden Soup | Dottie sells them when you walk past. **Your first can is 10 coins, every one after that is 20.** With enough coins you can buy two at once. Then it moves, and the Tax Ghost takes its old spot. The first soup of the night is always close to Start. A 5 or 10-turn game has three soups on the floor, a 15-turn game two, and one more with five players or more |
| Slot machine (four of them) | Grumbo sells it for 10 coins. If you own it when the show ends, it pays **one Golden Soup**. A rival who lands on it pays you 5 and gets one pull. Anyone can take it off you: the price goes up by 5 each time and you get the coins |
| Tax Ghost | It drifts one to three spaces after every turn. Touch it and it takes a fifth of your coins for the Bank, then moves somewhere else. A Shield does not stop it. A **Money Laundry** item does |
| ? | Random event. The TV lists five things that could happen and a highlight runs down the list like a slot machine |
| Item | The Intern hands you a free item, picked the same way. You can hold 2 |
| Lucky box | A bar fills and empties fast on your phone. Tap when it is full: 2 to 14 coins, or 20 for a perfect hit. One also pops up on a blue space now and then |
| Security | The lie detector. A needle swings on your phone and on the TV: stop it in the SAFE zone. Clean players get one easy question: pass for 3 coins, miss for nothing. Players with dirty money get three, each with a smaller zone. Miss one and all the dirty money goes to the Bank. Pass all three and it is clean. A bot nobody snitched on is checked in one line. Pass clean and you hold **Pat's badge** until somebody else does: once, you can accuse the player in the file on your phone, or sell them your silence |
| Shop (Craft Services) | Walk past and you can buy an item |
| Duel | Pick a rival. You both put coins in. Winner of a quick minigame takes the pot. You can also pick a fight with anyone you walk past, once a turn. Two bots settle theirs backstage |
| Wheel | The roulette table in the middle. Spin the Wheel of Whatever. The slices are the real odds. Slip Bev 5 coins and two bad slices turn into money, or 15 and they turn into SOUP?!. One slice is THE BIG SWAP: three reels pick who loses, what, and who gets it |
| Bank | Walk past: pay 2 coins in. Land on it: take everything, including what the Tax Ghost and lost bets put there |
| Cannon | Pay 5 coins. Your blob climbs in and is fired right across the floor |
| Trapdoor | Drops you somewhere random |
| Director | Closes the Strip or High Roller Row at the first fork for two rounds. He never closes the only road to a soup |
| Light switch | Each pass counts the Spotlight down. At zero, everyone on High Roller Row loses half their coins |
| Zimblort | Shady deals when you land on him. Walk past him in the dark corner and he offers to **steal a Golden Soup** for 25 coins. Nobody can lose more than one a round, and a Shield stops him |

Routes: **The Strip** is the outer loop. **High Roller Row** runs straight across the floor (gold, Security, and the Spotlight). **The Alley** runs straight down it, a shortcut back to Start. They cross at the roulette table, where you pick which way to leave. Stairs lead up to **the VIP Balcony**, which has gold spaces.

Items: Double Dice, Slow Dice (choose 1 to 3), Banana Peel (trap a space), Swapper (trade places), Thief Glove (steal 7 coins), Shield (blocks one bad thing), Money Laundry (gets you past the Tax Ghost once and washes your dirty money), Soup Magnet (warp next to the soup, sold at the shop only).

The last three turns double every coin space. In a 5-turn game only the last turn does. When they start, whoever is last picks a **new floor** for the ending from three choices (red spaces turn gold, blue spaces turn into lucky boxes, soup goes on sale, or three more cans come out).

Then the scoreboard goes dark. A graph plays back the soup round by round, the slot machines pay their owners, and the host hands out bonus soup: one in a 5-turn game, two in a 10-turn game, three in a 15-turn game, for things drawn at random from what happened tonight. Everybody stands on a trapdoor, and the last one standing won.

### What the TV remembers

In that browser only, nothing is sent anywhere: which minigames have been on (none comes back until every game that fits the room has had its turn), who has played what, a **house record** for every minigame with a number to beat, who won the last show and who robbed whom, and the thumbs. **Forget everything** on the admin page clears it.

### Minigames

There are 78 in the code and 71 switched on. The seven that are off each shared their idea with a game that stayed ([`CUTS.md`](CUTS.md) says which and why). The host can tick any of them back on from the admin page. Fifty-seven are big ones that last around a minute and take real play. The game picks a big one about five times as often as anything else, and a game that is not big only comes up after two big ones.

| Big game | What you do |
| --- | --- |
| Blob Ops | A first-person shooter. Your phone is your own view: left thumb moves, right thumb looks, FIRE shoots, SCOPE zooms in. A streak of two or more gets a kill cam replay on the TV |
| Bumper Blobs | Shove everyone off a shrinking plate. Stick moves, DASH hits hard. Three rounds |
| Paint the Set | Roll around to paint the floor your color. SPLAT paints a big circle. Most floor wins |
| Blob Derby | A five-lap race from the driver's seat: your phone is the windshield. Drag to steer, the car goes by itself, three boosts. A lap counts at the checkered gate. The TV shows the race from above |
| Kitchen Flood | The kitchen floods. Jump from shelf to shelf, never straight up. Last dry blob wins |
| Inebriated Steering | Drive home through town without hitting anything. Your phone is the windshield. The TV replays the crashes from the driver's seat |
| Meatbrawl | Red against blue and one giant meatball. Shove it into the other team's bowl |
| Red Carpet | You never stop rolling and you unroll a carpet behind you. Touch a carpet and you are out. Roll off one side and you come back on the other. HOP jumps one. Three rounds |
| Putt Luck | Mini golf, everybody at once on the same hole. Aim, hold for power, let go. Three holes, picked at random from seven |
| Vault Heist | Grab chips off the vault floor. A guard's flashlight freezes you and you drop half. DASH knocks chips out of a rival |
| Capture the Soup | Blob Ops in two teams. Carry the other team's Golden Soup back to your own. A shutter down the middle opens at half time |
| Props Department | One seeker, everyone else is a prop in a prop room full of real props. Shoot a real prop and you lose time. Found players join the hunt. Up to three rounds, a new seeker each time |
| Catch the Intern | One player is the Intern and sees the whole maze on their phone. Everyone else hunts in first person. The TV never shows the Intern: the clues are on the hunters' phones (footprints, dropped cue-card scraps that point the way, and pings). Touch him three times |
| Lava Lamp Floor | Three floors of tiles. A tile drops a moment after you step on it. Last one above the lava. Fallen players pop tiles from below. Three rounds |
| Pyrotechnics | A crate maze. LIGHT drops a firework that blasts in a cross. Blast crates for pick-ups, do not stand in your own blast. Out players lob fireworks from a cart. Three rounds |
| Ghost in the Machine Room | One player is the invisible Tax Ghost and sees the whole room. Everyone else restarts machines in first person, in the dark. FLASH catches the ghost on film and stuns it. A meter and a heartbeat say how close it is. Getting caught is a jump scare |
| King of the Charts | A stepped stage that tips toward the crowded side. Whoever is nearest the middle of the top step wears the crown and scores. Shove them off. Hold the button to dig in |
| Cops and Robbers | Two teams. Robbers grab cash, cops tag robbers into jail, a free robber at the jail door lets the crew out. The teams swap sides at half time |
| Prop Tanks | Toy tanks in a crate maze. A shot bounces off two walls, and it can come back for you. A new maze at half time |
| Night of the Living Extras | Zombie extras walk on in waves. You shoot by yourself, so staying out of reach is the game. Pick up fallen friends. Stay down and you join the extras |
| Balloon Brawl | Three balloons each. FLAP to rise and land on a rival to pop one of theirs. The water rises and a fish jumps. With no balloons you throw darts from the shore. Three rounds |

| Rally | Tennis on a court taped out in the Backlot. Run with the stick, aim with it, and pick one of four shots: TOPSPIN (safe), FLAT (fast, risky), SLICE (slow, skids), DROP (short). Two players play a tiebreak to 5. Four players play doubles to 7, win by 2. Hosto umpires and the crowd watches the ball |
| Prop Sword Duel | Foam swords. Hold your guard HIGH, MID or LOW with the stick, STRIKE swings where your guard is, and a blocked swing leaves the attacker stunned. Two players: first to 3 hits. Three or more: a knock-out bracket drawn on the TV, one bout at a time, and everyone else bets on each bout. The TV shows both fighters' phone screens on two old TV sets |
| The Fix Is In | A horse race on the first-person racer. Every phone gets a secret order before the gate opens: win, finish last, finish in an exact place, or finish ahead of or behind somebody. Do it to score. Afterwards everyone guesses one rival's order, and the stewards open every envelope |
| Black Market | Trade cards blind to collect nine of a kind. Offer 1 to 4 cards of one kind: everyone sees the number, nobody sees the kind. Tap a player offering the same number to swap. Nine of a kind rings the bell. The Zimblort card costs whoever holds it. Three rounds. The warm-up screen lists the rules by number |
| Blob Alley | One player bowls and everyone else is a pin. The bowler aims, holds THROW for power, then bends the ball with the stick. Pins waddle and can HOP once a ball. Wooden pins fill the triangle. Everyone bowls once |
| Paparazzi | One player holds the camera and has six photos to get Zimblort in the frame, alone (3 points). The shutter takes a moment to fire and everyone can see it charging. Everyone else scores for being in the picture when the flash goes. The camera changes hands. Every photo is kept, and the best ones are shown at the end |
| Runaway Tram | On the roof of the tour tram, from the side. JUMP the yellow signs, hold the stick down to duck the blue beams, SHOVE rivals toward the back. The back car breaks off every ten seconds. Fall off and you are a pigeon who can drop things on people |
| Hosto's Turntable | A round stage with two bars sweeping it. JUMP the red bar, hold DUCK under the blue one. A hit knocks you toward the rim. Three lives. The bars speed up and change direction, and later slices of the floor drop out. Out players get a lever that reverses the bars |
| Pie Fight | Three cream pies each, in the canteen. THROW goes the way you face and a hit puts you out of the round. CATCH at the right moment and the pie is yours. Racks in the corners have more. Rounds two and three switch on conveyor belts. Out players lob spare pies in from the side |
| Soup Storm | A battle royale on the lot with one life. Crates hold a rubber chicken, plungers or bananas. The soup closes in from every side and burns. Out players become soup bubbles that can bump people |
| Demolition Derby | Your car never stops: point the stick where you want to go, hold REVERSE to back up. The nose is armoured, so ram a side or a tail. Smoke, fire, wreck. A ring of fire closes after 30 seconds. Wrecked drivers drop oil from a blimp |
| Deadly Quiz Show | Things go past on the screen for five seconds. Then a question about them, with four answer tiles on the floor. Stand on the right one before the clock runs out: wrong tiles drop. Each phone gets a private hint, and once a game Zimblort makes one hint a lie. SHOVE works. Five questions, the last is worth triple |
| Mecha Zimblort | Everyone against a giant slot machine with legs. Pick up chips and THROW one under a reel to stop it. Your phone says which symbol is yours: stop a reel on it to hurt the boss. Three the same is a jackpot. It stomps and deals cards. Beat it in time or every score is halved |
| Moon Landing, Take 3 | Land the prop lander on a pad. Lean with the stick, hold THRUST, mind the fuel. Hard pads pay more, one lander a pad, and you can tip a rival over by landing on them. The speed, fuel and lean dials are on your phone only. Three takes |
| Catering Chaos | One kitchen, one ticket each, and the ticket is on your phone only. Take food from the crates, stand still at a board to chop it, bring the lot to Carl. Crates run low, anything chopped can be taken by anyone, and a rat takes what sits too long. Plates count double in the last 20 seconds |
| Dogfight over the Lot | Paper biplanes that never stop flying. Point the stick where you want to go and FIRE. Three hits brings a plane down, then it is back. Hosto's blimp pays for every hit and more for the pop. Storm clouds zap whoever flies in. No tilting |
| House Band | A rhythm game. Notes come down three lanes on your phone and the phone judges each tap itself, so a slow link cannot make you late. Wrong notes cost a point. A solo goes round the band for double, and near the end the lanes swap sides. The TV shows the band, the crowd and who is on a run |
| Safecracker | Drag round a dial on your phone. Near a right number it goes stiff and ticks: stop there and hold still until the ring fills. Three numbers open the safe. Every number found gives you a jam to lock a rival's dial for a moment. Safe 2 has a fake tick, in safe 3 the number moves if you spin too fast. The room votes for 1, 3 or 5 safes |
| Makeup Department | The TV shows a face for five seconds, then covers it. Drag the eyes, mouth and hat onto the face on your phone and size them with the slider, from memory. Face 1 is Hosto, face 2 is one of the players, face 3 is Zimblort with two seconds to look. The TV shows every mirror and then the scores |
| Climb the Billboard | A race up a billboard, three times. Your phone shows the holds near you and a dotted ring for your reach: tap a hold inside it. Too far is a slip. The hold you leave crumbles for a while, loose holds give way under you, paint buckets come down the lanes and Hosto pastes a poster over a strip. The top has one hold fewer than there are climbers |
| Catch of the Day | Fishing in the studio tank. Drag in the water on your phone to cast, hold REEL when a fish bites, and let go while the line is red or it snaps. Your phone shows what is under your own boat. Cast across a rival who has a fish on and their line is cut: the fish is loose and worth one more. A wind-up prop shark arrives for the last 30 seconds, worth five, and it eats slow catches |
| Live on Air | Hosto's show is going out live and every phone is a control desk. An order appears on your phone for a control that is on somebody else's desk, so you have to say it out loud. A finished order pays the caller 2 and the doer 1. Missed orders break the show on the TV (lights out, squeaky sound, the camera at the floor, garbled words) and drop the ratings. At zero the show is cancelled and every score is halved. Three segments, new desks each time |
| Crash Test Blobs | Everyone is fired out of the prop cannon at once. Tap to stop the power needle, then fly your blob from behind on your phone: drag to steer, hold TUCK to dive onto something. Bigger props are worth more and the sign at the far end is worth 8. Hit a rival in the air and the faster blob takes two points. The room votes for 3 or 5 launches, and the last counts double |
| The Hit | One against everyone. A red carpet of forty identical extras, and a few of them are players. Only your own phone shows which one is you. Hiders score by standing on the three gold marks and waving (extras nearby wave too). The hitman has a scope on their phone and a few shots: an extra costs a shot. A hider who is hit becomes a camera flash that blinds the scope. The crowd thins out as it goes |
| Studio Tour Shootout | Everyone rides one tram through a haunted set and taps what pops up on their own phone. Ghosts 1, bats 2, gold stars 5 for the first hit. Stagehands and Zimblort cost 3. Six shots, then RELOAD. Some targets only one seat can see. At two forks the tram goes the way more people shot. It ends with a ghost train everybody shoots at once |
| Shopping Spree | First person in Hosto's supermarket. He calls three things: find them on the shelves, GRAB them (your trolley shows what you have) and get all three to the till. There is only enough stock for half the shoppers. Run into a slower trolley and it spills, and anything on the floor is anyone's. The last call is the one golden can. The room votes for 3 or 5 calls |
| Room Service | First person on a hotel floor with a tray of five glasses in front of you. Take it to the room your arrow points at: every glass that arrives is a point. Start, stop or turn hard and the glasses slide off. Wet floors make it worse, and rivals can shoulder you in the corridor. In the last half minute the penthouse pays double |
| Stage Crew | First person. Carry a prop from the truck to the set Hosto calls. You hold the front and the back end trails behind you where you cannot see it: the TV shows it. Catch it on a wall and you lose a moment. Swing it into a rival and they go flat and drop theirs. Props get longer. The last job is a piano that only moves with two of you on it, who split the points |
| Roll Camera | Two teams with blasters, first person. One team pushes the camera dolly along its track by standing next to it: more pushers, more speed. A defender next to it stops it dead. Two checkpoints add ten seconds each, and overtime runs while a pusher is still touching it. At half time the teams swap. The longer push wins, or the faster one if both make it |
| Monster Movie | One against everyone. One player is in the rubber monster suit, sees the model city from above and STOMPS, which flattens everyone close. Everyone else is the army at street level, where the monster towers over them. A shot only counts from behind it. Break the zipper, the tail and the air hose before the clock runs out. Cornered, the monster stomps faster but has to stop for breath |
| Light Fingers | A casino gala, first person, and everyone wears the same mask. Stand next to a guest or a rival and LIFT a wallet: it takes a second and you have to stay close. See somebody at it? Look at them and press SECURITY. Right, and they drop half to you. Wrong, and it costs you two. Guards start walking the floor and the lights go down for the last 20 seconds. The TV shows the room from the ceiling with no names on it |
| Quiet on Set | One against everyone, up to three rounds with a new director each time. The director's phone is four camera buttons and a movement meter for each. Everyone else sneaks from the door to the script, first person. A camera shows a red light for a moment before it goes live: move in the live shot and you are fired back to the door. The TV only shows the live camera |
| Rat in the Casino | Five players or more, first person. Everyone picks up chips for the house. One or two of you are Rats, and only your own phone says so. A Rat can tag somebody out, but only when no other player can see it. Find a body and press REPORT: the room votes somebody out and finds out whether they were a Rat. Every tag adds 15 seconds. The house wins by filling the chip meter, throwing out every Rat, or running out the clock. The TV never shows where anybody is. Tagged players rattle slot machines |
| Office Chair Downhill | A race on office chairs, three laps round the lot, from your own seat. Drag to steer, TUCK for a burst of speed. A wrecking ball rolls up behind the pack: if it catches you, you spin, and then you get two free tucks to catch up |
| Getaway | Four, six or eight players in crews of two. The driver drives from the driver's seat. The passenger's phone is the back window: tap a cop or a rival car to throw a money bag at it. A cop that catches you slows you down, and more cops join as it goes. Three laps to the docks |
| Set Builders | First everyone puts one trap on the obstacle course, from a map on their phone: a fan, a spring, a fake floor or a cannon. Then everyone runs the course on the TV. Reach the flag to score. A trap that drops a rival pays its builder. If everybody reaches the flag, nobody scores for it. If nobody does, the nastiest trap is cut. Whoever is out or home goes up to the rafters and drops sandbags. The traps stay for the next round |

The games from Rally down are the "production" batches: they paint the whole screen and use the show kit in `js/show.js` (expressive faces, crowds that watch, dust, bursts, old TV sets). The older games use the same kit for faces, knocks and big moments, drawn inside their own playfields (see "The presentation pass on the older games" in `DESIGN.md`). Rally breaks the one-stick-one-button rule on purpose. In every one of them a player who is out keeps a job.

The first-person games (Blob Ops, Capture the Soup, Props Department, the hunters in Catch the Intern and the crew in Ghost in the Machine Room), Blob Derby and Inebriated Steering are played on your own phone screen. In every other big game the game is on the TV and your phone is a gamepad: a thumb stick on the left and one button on the right. A quick tap on the stick side also presses the button, so one thumb is enough for most of them.

One more new game is not big: **Standoff**, a duel for two. Keep a thumb on the holster, wait for the host to say DRAW (he says other words first), then drag up to your rival and let go. Both players pick one round, best of 3 or best of 5 first. If they pick differently, a coin flip on the TV decides. It turns up as a duel game, and as the round's minigame in a two-player show.

**On a laptop:** the gamepad and the first-person screens also take a keyboard. WASD moves, the arrow keys (or Q and E) turn in first person, SPACE is the red button, F or SHIFT is the blue button, ENTER is READY. A mouse works wherever a thumb does.

The 42 oldest games have had one free play session with three people. The 36 newer ones have only been tuned against bots and a stopwatch. Expect their numbers to change after real play. They borrow openly from party game staples: sumo on a shrinking platform, turf painting, a top-down race, a rising-water climb, ball in the goal, light cycles, mini golf, a stealth grab, capture the flag, prop hunt, one hidden runner against a pack, a floor that falls away, bombs in a crate maze, a quick-draw, a hidden ghost, king of the hill, a jailbreak, bouncing tank shells, a zombie horde and balloon popping.

## TV keys

| Key | What it does |
| --- | --- |
| F | Fullscreen |
| Arrows, Enter, Esc | Move, pick and go back on the main menu and the free play list. A gamepad's d-pad, A and B do the same |
| Enter | Start a 10-turn game from the lobby (in free play: open the list) |
| Esc | From the lobby: back to the main menu |
| B / X | Add / remove a bot in the lobby |
| V | Pass VIP to the next person in the lobby (the VIP menu on the phone can pick anyone, any time). The admin PIN changes when you do |
| P | Show the admin address. The PIN is on the VIP's phone, never on the TV |
| I | Who made this |
| K | Shows this list of keys on the TV |
| H | Hide the room code |
| C | Calm mode |
| Space | Pause / resume |
| M | Mute |
| R | Back to the lobby after the game |
| N | On the "resume?" screen: forget the old game |

The TV draws at most 1080p worth of pixels, even on a 4K screen, so a modest TV computer keeps up. Open `/tv/?hires=1` to draw at the screen's full resolution.

## If something goes wrong

- **Phone says "Reconnecting"**: it went to sleep or lost signal. It rejoins on its own. The game also tries to keep phone screens awake.
- **TV tab got refreshed or closed**: open the TV page again. It offers to resume the same game with the same room code, and phones reconnect by themselves.
- **Someone got locked out mid-game** (new phone, cleared browser): join with the room code and the exact same name. That gives the seat back.
- **Someone left**: their turns time out quickly. Or open the admin page and tap "Replace with bot".
- **A glitch ate someone's coins, or a player is stuck**: use the admin page.

## Admin page

Open **sloneearly.github.io/boardom/admin** on any phone or laptop. It asks for the room code and a PIN. The PIN is shown on the VIP's phone in the lobby and nowhere else. If the wrong person became VIP, press **V** on the TV: the next person becomes VIP, the PIN changes, and any open admin page is shut.

You can: pause, skip a stuck wait, skip or redo the current step, undo the last step, end the game, edit any player's coins, soups, board space, items and name, hand a seat to a bot (or back), kick, add a bot mid-game, and make the host say something.

### Minigame menu

The admin page lists every minigame, including the ones switched off in the show. Type in the search box to filter by name, kind (teams, duel, 1 vs all) or size. Tap a game to set it up:

- **Who plays:** tap a player to switch them IN or OUT.
- **Stand-in bots:** add as many as fit in the room (8 seats in total). They leave again when the game ends. With nobody in the room, bots can play a game alone so you can watch it.
- **The one:** for a 1 vs all game, pick who is the one, or leave it to the game.
- **PLAY NOW** works from the lobby, in the middle of a game, and on the end screen. A game that was interrupted carries on from the step it stopped at. **Stop it** ends the menu game early.
- **Coins:** a menu game pays nothing unless you switch coins on, and that switch is only there in the middle of a game.
- **Queue as the next minigame** makes the show play it when the round's minigame comes up.

A game that seats fewer than you marked IN (Standoff seats two) takes the first ones on the list. If you queue one for the show instead, the game draws who plays and the rest watch.

The PIN is random for every room. To use your own, open the TV page as `/tv/?pin=1234`.

### Room settings

On the admin page, under "Room settings". They are remembered on the TV computer.

| Setting | What it does | TV key |
| --- | --- | --- |
| Room code hidden | Shows `????` on the TV in place of the code. For streams: give the code out in private | **H** |
| Room locked | Nobody new can join. People already in can reconnect | |
| Calm mode | No screen shake, no flashes and no sway in Inebriated Steering, on the TV and on every phone. Also a switch on the VIP phone in the lobby | **C** |
| Long timers | Every question waits 60% longer for an answer, and the Lucky Box bar and the lie detector needle move slower. Also a switch on the VIP phone in the lobby | |
| Names, shouts and written answers | Anything goes / block hateful words (default) / block hateful words and swearing / no shouts at all. A blocked shout shows as BLEEP! | |
| Minigame tick list | Untick a game and it is never picked | |

## Testing alone

Open **/debug/** (works from the live site or a local server). It puts the TV, the admin panel and up to 8 fake phones in one browser window, with no internet needed. Use the menus for speed and to pick one minigame. The debug TV starts in the lobby. Tick **Opening and menu** to start it on the power button instead. Add bots with the B key on the TV, the VIP phone, or the admin panel.

Local server for development: `python -m http.server 8080` in this folder, then open `http://localhost:8080/debug/`.

To watch eight AI players play a whole show and report back: `python bench/playtest.py` (setup in [`bench/README.md`](bench/README.md)). They are an AI checking an AI's work, not a playtest.

## How it works

- Static site on GitHub Pages. No server of ours.
- The TV tab is the game host (`js/game.js`). Phones and the admin page reach it by two routes at once and use whichever works:
  - **Direct:** a WebRTC link straight to the TV, set up through [PeerJS](https://peerjs.com). Fastest, but many Wi-Fi networks block devices from talking to each other.
  - **Relay:** messages passed through free public MQTT brokers over a normal secure web connection. Works wherever a web page works. The admin page shows which route each player is on.
- The relay brokers are public test servers. Do not type anything private into the game.
- The game autosaves to the TV browser at the start of every turn and minigame.
- `?local=1` swaps WebRTC for an in-browser channel. The debug page and the tests use that. It also starts the TV in the lobby, unless `?intro=1` (power button and opening) or `?intro=menu` (straight to the main menu) is added. `?lite=1` runs the TV the way a slow computer gets it (no cel shading or grain in the opening, kept pictures of the menu and the board).
- The room opens as soon as the TV page loads, before the opening. The main menu only decides what the room is for (`setMode` in `game.js`).

## Files

| File | What it is |
| --- | --- |
| `index.html`, `js/phone.js`, `css/phone.css` | Phone controller |
| `tv/index.html`, `js/tv.js` | TV screen: lobby, HUD, end screens, and what each event feels like |
| `js/tv_front.js` | The power button, the opening and the main menu (with its options and extras) |
| `js/tv_opening.js` | The opening, shot by shot: the timeline, every camera set-up, the choreography of the grab |
| `js/cine.js` | The film kit the opening is shot with: a camera, shapes placed in a 3D set, light, cel-shaded sprites, Hosto's gloves |
| `js/open_room.js`, `js/open_strip.js`, `js/open_tv.js` | The opening's two sets (the living room, the Strip at night) and what is on the TV |
| `js/tv_free.js` | Minigame free play on the TV: the list and the picked game |
| `js/odd.js`, `js/tv_odd.js`, `js/room.js` | Things that should not be here. Spoilers in the comments. `room.js` is the living room as the phones draw it (the TV's own is `open_room.js`) |
| `js/fun.js`, `js/tv_fun.js`, `js/fun_draw.js` | The friendly surprises: a hidden roll for each one (about 1 in 8, 1 in 25 or 1 in 100), the scrapbook in Extras, and the end of every show (silly awards, the players' own awards, the group photo, the blooper reel). `/tv/?funon=guest,audience` forces events, `?funoff=1` turns them off |
| `js/tv_board.js`, `js/tv_mg.js`, `js/draw.js` | TV drawing: the board, the minigames, shared drawing tools |
| `js/scenes.js` | Minigame sets, cutscenes and how-to pictures |
| `js/audio.js`, `js/sounds.js`, `js/fx.js` | The sound player, the list of which sound file plays for which event, and all screen effects |
| `assets/audio/` | Sound effects, voice lines and music (see `CREDITS.md` in there). Rebuild with `tools/audio.py` |
| `assets/film/` | The opening as a film, for TV boxes. Rebuild with `tools/film.py` |
| `js/ops.js` | The first-person maps and rules shared by the TV and the phones |
| `js/places.js` | What each first-person place is made of: floor, walls, and what is painted on them, on the TV and the phones |
| `js/drive.js`, `js/tv_crash.js` | Inebriated Steering's street, shared by the phone and the TV, and the TV's crash replays |
| `js/words.js` | The word filter |
| `js/game.js` | Rules, turns, items, bots, saving, admin commands |
| `js/board.js` | The Backlot map: spaces, paths, forks. Edit to change the board |
| `js/minigames.js` | The small and mid-size minigames. Add a new one here |
| `js/biggames5.js`, `js/tv_big5.js` | The list of the newest big games. Each has its own rules file and TV file: `rally.js` + `tv_rally.js`, `swords.js` + `tv_swords.js` + `sword_view.js`, `fix.js` + `tv_fix.js`, `market.js` + `tv_market.js` + `market_art.js`, `alley.js` + `tv_alley.js` + `alley_view.js` |
| `js/batch6a.js`, `js/batch6b.js`, `js/tv_batch6a.js`, `js/tv_batch6b.js`, `js/arena.js` | Production batch 2 (three games a file) and the floor-and-pad helpers they share |
| `js/show.js`, `js/kit.js` | The show kit: blobs that react, crowds, particles, bursts, old TV sets, title boards. And small helpers the new games share |
| `js/phone_big5.js` | Phone screens for the newest games: a pad with a stick and up to four named buttons and a private strip above it, and Black Market's hand |
| `js/biggames.js`, `js/tv_big.js` | The first four gamepad games: the rules, and how they look on the TV |
| `js/biggames2.js`, `js/tv_big2.js` | Meatbrawl, Red Carpet, Putt Luck and Vault Heist |
| `js/fpgames.js`, `js/tv_fp.js`, `js/phone_fp.js` | Capture the Soup, Props Department, Catch the Intern and Ghost in the Machine Room: the rules, the TV map view, and the phone screens (first person, maze map, Standoff) |
| `js/biggames3.js`, `js/tv_big3.js` | Lava Lamp Floor, Pyrotechnics and Standoff |
| `js/biggames4.js`, `js/tv_big4.js` | King of the Charts, Cops and Robbers, Prop Tanks, Night of the Living Extras and Balloon Brawl |
| `js/batch7a.js` to `js/batch11.js`, `js/fpgames2.js`, `js/fpgames3.js`, and the matching `js/tv_batch*.js` and `js/tv_fp*.js` | The rest of the production batches: the rules, and how they look on the TV |
| `js/phone_touch.js`, `js/phone_apps*.js`, `js/phone_kart.js` | Phone screens for the games played by touch, and the first-person racer |
| `js/cast.js`, `js/tv_scene.js` | The people behind the counters on the board, and their scenes |
| `js/tv_life.js` | Everybody on the board who is not playing: the crowd, Zimblort's table, the Bank, the sign, the Intern and the heist |
| `js/pairs.js`, `js/tv_pairs.js` | Doubles |
| `js/memory.js` | What the TV remembers between shows |
| `js/net.js` | Room codes and connections |
| `js/content.js` | Characters, jokes, host lines, prompts. Edit freely |
| `admin/`, `js/admin.js` | Admin page |
| `debug/` | One-window test page |
| `bench/` | The AI playtest bench: eight AI players play a whole show on real phone pages while you watch on a dashboard. See [`bench/README.md`](bench/README.md). The players are in `.claude/agents/` and [`dev/PLAYTESTERS.md`](dev/PLAYTESTERS.md) |
| `test/` | Automated tests (Playwright): full bot game, layout and overlap check, real connection run, route fallback, every minigame at 1 to 8 players (`sweep.py`), game-night failures like a TV refresh or a phone dropping out (`robust.py`), the opening, the main menu and free play (`front.py`), the hidden things (`eggs.py`, spoilers), the friendly surprises (`fun.py`), and how hard the TV and phones work (`prof.py`, `phoneprof.py`) |
| `DESIGN.md` | Design notes: every milestone, what changed and why |
| `CLAUDE.md` | Working notes for the AI |
| `SLONE_TODO.md` | The parts only Slone can do (his lines, prompts, recordings, sketches, playtests) and where each goes |
| `js/slone.js` | The slots for those parts. Empty slots fall back to the built-in lines and stock sounds |
| `js/credits.js` | Who made what. One list for the TV and the phones |
| `PLAYTESTS.md` | Notes from real play sessions, and the numbers that changed because of them |
| `CUTS.md` | What was cut or switched off, and why |
| `dev/` | Development notes: the AI reviewer personas and their eight review rounds, the anti-slop checklist, the list of banned writing patterns. The reviews are an AI checking an AI's work. They are not playtests |
| `assets/originals/` | Slone's own pixel art of Zimblort, which the code-drawn Zimblort is based on |

## How this was made

Plainly, so nobody has to dig for it:

**Slone Early (a person)**

- The idea, the name, the rules he wanted, and every call on what stays and what goes.
- The host: Hosto Mosto comes from his own sketch.
- Zimblort: his own character, from his own pixel art (`assets/originals/`).
- The look he asked for: thick hand-drawn lines, the blobs, the VCR font, the casino board.
- Playtest notes after each session. They are what most of the changes came from (`PLAYTESTS.md`).
- Anything listed under his name in the game's credits screen (voices, the crowd, house prompts) once he has recorded or written it. Those rows only appear when they are true.

**An AI (Claude, by Anthropic)**

- All of the code.
- All of the drawings. Every picture is drawn by code while the game runs. There are no generated images anywhere in the game or on this page.
- Most of the words: the built-in host lines, prompts and rule cards. They live in `js/content.js`. Slone's own lines live in `js/slone.js` and are used first.
- The reviewer write-ups in `dev/`.

Every commit made by the AI is authored by Claude or says so in its message.

**Kenney (kenney.nl)**

- Every stock sound: real recordings, public domain, not generated. Kenney's music loops were used until December 2026. All the music that plays now is BOARDOM's own.

**Original music (the AI, on Slone's computer)**

- The theme (title and lobby), the board music, the Back Room, the last turns and the winner sting. Slone asked for music that is only BOARDOM's and named the kind he wanted. The AI researched it, wrote one tune and four variations, and entered every note by hand in Bosca Ceoil Blue on his desktop.
- The results music, the end-of-show music and eleven short jingles (turn, new turn, MINIGAME!, Golden Soup, wins, events, bad news), all built from the same tune. For these the AI wrote the notes out as Bosca Ceoil song files, then opened and exported them in Bosca Ceoil on his desktop.
- Five minigame songs, one for each kind of game: Showtime (party games), Under the Table (bluffing and heists), Lights, Camera, Mayhem (brawls and shooters), Joyride (driving) and The Basement (dungeons). Made the same way as the results music. With these, every piece of music in the game is BOARDOM's own.
- For all of it: the sounds are that program's built-in synth. There are no samples and nothing from a music generator. The song files and the notes are in `dev/music/`.

**What has not happened yet:** see `PLAYTESTS.md`. Most prices, payouts and odds are first guesses that have not been tuned with a real group.

## Credits

- [PeerJS](https://github.com/peers/peerjs) (MIT license), in `vendor/`
- VCR OSD Mono font by Riciery Leal
- All sound effects and voice lines by [Kenney](https://kenney.nl), Creative Commons Zero (public domain). Kenney's music loops were used until December 2026 and are still in the folder. Pack list and license files in `assets/audio/`. BOARDOM's own tunes and jingles (`assets/audio/music/boardom_*.mp3`, `assets/audio/sfx/boardom_*.mp3`) were made in [Bosca Ceoil Blue](https://yurisizov.itch.io/boscaceoil-blue) by Terry Cavanagh and Yuri Sizov. To swap a sound, drop an MP3 in `assets/audio/sfx/` and change its name in `js/sounds.js`. Your own recordings (crowd, host voice, theme) go in `assets/audio/slone/` and are listed in `js/slone.js`. **M** on the TV cycles sound: all, no music, mute

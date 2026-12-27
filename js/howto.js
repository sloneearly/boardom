// How each minigame gets taught (fourth playtest: "it was very unclear what the objective was").
//
//   goal    how you win, in one line, starting with something to do. It is the first thing the TV says, it stays on screen
//           through the warm-up, and it comes back under the 3, 2, 1.
//   steps   up to three, shown one at a time while the show's crew plays the game on the TV. [picture, one short line]
//           Pictures: stick, drag, tap (your phone), look (watch the TV), win (this scores), no (this hurts).
//           Anything else is the name on a phone button, drawn as that button. The color is in COLORS, or red.
//   roles   a game with two jobs has a card for each: solo is the one against everybody, all is the rest. Each phone
//           only gets its own. who is what that job is called.
//
// Keep a goal under about 40 letters and a step under about 46, or the TV shrinks it. test/teach.py checks that every
// minigame has a card, and that every button named here is a button the phone really shows.
export const TEACH = {
  // ---- small games
  mash: { goal: 'TAP THE MOST', steps: [['tap', 'Tap the button as fast as you can.']] },
  waiting: { goal: 'STOP THE CLOCK AT 10 SECONDS', steps: [['look', 'A timer starts, then it disappears.'], ['STOP', 'Tap when you think it hits 10 seconds.']] },
  quickdraw: { goal: 'BE THE FIRST TO TAP ON "DRAW"', steps: [['look', 'Watch the TV and wait for DRAW.'], ['tap', 'Then tap your phone, fast.'], ['no', 'Tap early and you sit out the round.']] },
  boxes: { goal: 'PICK THE BOX WITH THE MOST COINS', steps: [['tap', 'Pick a box on your phone.'], ['no', 'One of them is a bomb.']] },
  greed: { goal: 'PICK THE BIGGEST NUMBER NOBODY ELSE PICKS', steps: [['tap', 'Secretly pick a number from 1 to 10.'], ['win', 'You get that many coins.'], ['no', 'Same number as somebody? You both get zero.']] },
  quip: { goal: 'WRITE THE ANSWER PEOPLE VOTE FOR', steps: [['tap', 'Type an answer on your phone.'], ['look', 'The TV reads all of them out.'], ['tap', 'Vote for your favorite.']] },
  janken: { goal: 'BEAT HOSTO AT ROCK PAPER SCISSORS', steps: [['tap', 'Vote on how many rounds to play.'], ['tap', 'Pick rock, paper or scissors.'], ['win', 'Win your match against him to score.']] },
  math: { goal: 'ANSWER FIRST, AND ANSWER RIGHT', steps: [['look', 'A math question shows on the TV.'], ['tap', 'Tap the answer on your phone.'], ['no', 'A wrong answer loses a point.']] },
  swat: { goal: 'SWAT THE MOST ZIMBLORTS', steps: [['tap', 'They pop up on your phone. Tap them.'], ['no', 'Leave the red bombs alone.']] },
  stools: { goal: 'DO NOT BE LEFT WITHOUT A STOOL', steps: [['look', 'Listen to the music on the TV.'], ['SIT', 'Press it the moment the music stops.'], ['no', 'Press it early and you are out.']] },
  tug: { goal: 'PULL THE POT TO YOUR SIDE', steps: [['tap', 'Tap as fast as you can.'], ['win', 'Your whole team pulls together.']] },
  copy: { goal: 'COPY THE PATTERN THE LONGEST', steps: [['look', 'The TV flashes pads in an order.'], ['tap', 'Tap the same order on your phone.'], ['no', 'One mistake and you are out.']] },
  colors: { goal: 'TAP THE COLOR OF THE INK, FAST', steps: [['look', 'A color word shows on the TV.'], ['tap', 'Tap the color it is PRINTED in.'], ['no', 'A wrong answer loses a point.']] },
  stack: { goal: 'BUILD THE TALLEST TOWER', steps: [['look', 'A can slides back and forth on your phone.'], ['tap', 'Tap to drop it on the stack.'], ['no', 'Miss the stack and your tower is done.']] },
  hotsoup: { goal: 'DO NOT BE HOLDING THE POT WHEN IT BLOWS', steps: [['look', 'The TV shows who has the pot.'], ['tap', 'Got it? Tap a name to pass it on.'], ['no', 'Whoever holds it when it boils over is out.']] },
  favorite: { goal: 'GIVE HOSTO WHAT HE WANTS', steps: [['look', 'Hosto drops a hint on the TV.'], ['tap', 'Tap the thing you think he means.'], ['win', 'The first right answer scores more.']] },
  trapdoor: { goal: 'BE THE LAST BLOB STANDING', steps: [['tap', 'Pick a tile to stand on.'], ['no', 'Some of them drop, more every round.']] },
  rigged: { goal: 'BET ON THE SLICE NOBODY ELSE WANTS', steps: [['tap', 'Bet on a slice of the wheel.'], ['win', 'The slice with the fewest bets wins.']] },
  landing: { goal: 'OPEN YOUR CHUTE AS LATE AS YOU DARE', steps: [['look', 'Everybody is falling.'], ['tap', 'Tap to open your parachute. Lower is better.'], ['no', 'Too late and you hit the ground.']] },
  orderup: { goal: 'REPEAT THE ORDER PERFECTLY', steps: [['look', 'The TV shows a food order. Remember it.'], ['tap', 'Tap the items in the same order.']] },
  // ---- on the TV, with a stick and a button
  steer: { goal: 'GET HOME FIRST, IN ONE PIECE', steps: [['drag', 'Drag on your phone to steer.'], ['look', 'The car answers late, so steer early.'], ['no', 'Three crashes and you are wrecked.']] },
  ops: { goal: 'SPLAT THE MOST BLOBS', steps: [['stick', 'Left thumb walks.'], ['drag', 'Right thumb looks around.'], ['FIRE', 'Shoot when somebody is in the crosshair.']] },
  bumper: { goal: 'BE THE LAST BLOB ON THE PLATE', steps: [['stick', 'Move around the plate. It shrinks.'], ['DASH', 'Ram somebody to knock them off.']] },
  paint: { goal: 'COVER THE MOST FLOOR IN YOUR COLOR', steps: [['stick', 'Roll around. You paint wherever you go.'], ['SPLAT', 'Makes a big circle and shoves rivals.']] },
  derby: { goal: 'FINISH FIVE LAPS FIRST', steps: [['drag', 'Drag to steer. The car drives itself.'], ['BOOST', 'Three boosts for the whole race.']] },
  flood: { goal: 'BE THE LAST BLOB TO GET WET', steps: [['stick', 'Move left and right.'], ['JUMP', 'Jump up to the next shelf.'], ['no', 'The water keeps rising.']] },
  ball: { goal: 'PUSH THE MEATBALL INTO THEIR BOWL', steps: [['stick', 'Run into the meatball to push it.'], ['DASH', 'Hits it much harder.']] },
  cycles: { goal: 'DO NOT TOUCH A CARPET', steps: [['stick', 'Steer. You never stop rolling.'], ['HOP', 'Jumps over one carpet.'], ['no', 'Touch any carpet, even your own, and you are out.']] },
  putt: { goal: 'GET IN THE HOLE FIRST', steps: [['stick', 'Aim the dotted line.'], ['HIT', 'Hold it for power, then let go.']] },
  heist: { goal: 'GRAB THE MOST CHIPS', steps: [['stick', 'Walk over chips to pick them up.'], ['DASH', 'Ram a rival to knock chips out of them.'], ['no', 'A flashlight on you makes you drop half.']] },
  lava: { goal: 'BE THE LAST BLOB ON THE FLOOR', steps: [['stick', 'Keep moving. Tiles drop once you step on them.'], ['HOP', 'Jumps over a gap.'], ['no', 'Fall through all three floors and you are out.']] },
  pyro: { goal: 'BLOW UP EVERYBODY ELSE', steps: [['stick', 'Move around the crates.'], ['LIGHT', 'Drops a firework where you stand.'], ['no', 'It blows in a cross. Get out of line.']] },
  standoff: { goal: 'DRAW FASTER THAN YOUR RIVAL', steps: [['tap', 'Hold your thumb on the holster.'], ['look', 'Wait for the TV to say DRAW.'], ['drag', 'Drag up to your rival and let go.']] },
  charts: { goal: 'HOLD THE CROWN THE LONGEST', steps: [['stick', 'Stand in the middle to wear the crown.'], ['SHOVE', 'Tap to shove. Hold it to dig in.']] },
  cops: { goal: 'STEAL MORE CASH THAN THE OTHER TEAM', steps: [['stick', 'ROBBERS: run over the bags of cash.'], ['DASH', 'COPS: ram a robber to jail them.'], ['win', 'Touch the jail door to free your crew.']] },
  tanks: { goal: 'HIT THE MOST TANKS', steps: [['stick', 'Drive. The gun points where you go.'], ['FIRE', 'Shots bounce off two walls.'], ['no', 'Your own shots can hit you.']] },
  extras: { goal: 'SURVIVE THE ZOMBIES', steps: [['stick', 'Keep away from them. You shoot by yourself.'], ['DASH', 'Gets you out of a tight spot.'], ['win', 'Stand on a fallen friend to pick them up.']] },
  balloons: { goal: 'POP EVERYBODY ELSE\'S BALLOONS', steps: [['FLAP', 'Tap, tap, tap to rise.'], ['stick', 'Drift left and right.'], ['win', 'Land on a rival from above to pop one.']] },
  pies: { goal: 'BE THE LAST ONE WITHOUT PIE ON YOU', steps: [['THROW', 'Throws the way you are facing.'], ['CATCH', 'Tap just before a pie hits you.'], ['stick', 'Out of pies? Racks in the corners have more.']] },
  storm: { goal: 'BE THE LAST BLOB STANDING', steps: [['stick', 'Walk into crates to get a weapon.'], ['USE', 'Hits whoever you are facing.'], ['no', 'The soup closes in from the edges. It burns.']] },
  demo: { goal: 'BE THE LAST CAR RUNNING', steps: [['stick', 'Point where you want to drive.'], ['REVERSE', 'Hold it to back up.'], ['win', 'Ram their sides and tails, never head on.']] },
  tram: { goal: 'BE THE LAST ONE ON THE ROOF', steps: [['JUMP', 'Jump over the yellow signs.'], ['stick', 'Hold the stick DOWN to duck the beams.'], ['SHOVE', 'Push rivals toward the back.']] },
  turn: { goal: 'DO NOT GET SWEPT OFF THE STAGE', steps: [['JUMP', 'Jump over the RED bar.'], ['DUCK', 'Hold it to go under the BLUE bar.'], ['no', 'You have three lives.']] },
  quiz: { goal: 'STAND ON THE RIGHT ANSWER', steps: [['look', 'Watch what goes past on the big screen.'], ['stick', 'Run to tile A, B, C or D.'], ['SHOVE', 'Push rivals off the right tile.']] },
  mecha: { goal: 'DO THE MOST DAMAGE TO THE ROBOT', steps: [['stick', 'Walk over a chip to pick it up.'], ['THROW', 'Stand under a reel and throw to stop it.'], ['win', 'Stop it on YOUR symbol. It is on your phone.']] },
  moon: { goal: 'LAND SOFTLY ON A PAD', steps: [['stick', 'Lean left and right.'], ['THRUST', 'Hold it to slow your fall. Fuel is short.'], ['win', 'Small pads are worth more.']] },
  cater: { goal: 'COOK THE MOST ORDERS', steps: [['look', 'Your phone shows what to get.'], ['DO IT', 'Take it from a crate, then drop it on a board.'], ['win', 'Stand still to chop. Then take it to Carl.']] },
  dogs: { goal: 'SHOOT DOWN THE MOST PLANES', steps: [['stick', 'Point where you want to fly.'], ['FIRE', 'Shoots straight ahead.'], ['win', 'Three hits bring a plane down.']] },
  rally: { goal: 'HIT IT WHERE THEY CANNOT REACH', steps: [['stick', 'Run to the ball, and aim with it too.'], ['tap', 'Tap a shot as the ball gets to you.'], ['look', 'Serving? Tap once to toss, again at the top.']] },
  swords: { goal: 'HIT THEM WHERE THEY ARE NOT GUARDING', steps: [['stick', 'Up is HIGH, middle is MID, down is LOW.'], ['STRIKE', 'Swings where your guard is.'], ['win', 'Match their height to block.']] },
  // ---- mostly on the phone
  chairs: { goal: 'FINISH THREE LAPS FIRST', steps: [['drag', 'Drag to steer. The chair rolls by itself.'], ['TUCK', 'A burst of speed.'], ['no', 'A wrecking ball chases whoever is last.']] },
  sets: { goal: 'REACH THE FLAG, AND TRAP EVERYBODY ELSE', steps: [['drag', 'First, put one trap on the course.'], ['stick', 'Then run the course on the TV.'], ['win', 'Your trap drops a rival? You score.']] },
  band: { goal: 'HIT THE MOST NOTES', steps: [['look', 'Notes fall down three lanes on your phone.'], ['tap', 'Tap a lane when its note hits the line.'], ['no', 'A tap with no note there is a wrong note.']] },
  safe: { goal: 'OPEN THE MOST SAFES', steps: [['drag', 'Turn the dial. It goes stiff near a number.'], ['look', 'Stop there and hold still. Find three.'], ['win', 'Each number lets you jam a rival.']] },
  makeup: { goal: 'REBUILD THE FACE FROM MEMORY', steps: [['look', 'A face is on the TV for five seconds.'], ['drag', 'Drag the parts onto your phone\'s face.'], ['win', 'Closest to the photo wins.']] },
  climb: { goal: 'CLIMB TO THE TOP FIRST', steps: [['tap', 'Tap a hold inside the dotted ring.'], ['no', 'Reach too far and you slip.']] },
  fish: { goal: 'CATCH THE BEST FISH', steps: [['drag', 'Drag in the water and let go to cast.'], ['REEL', 'A bite? Hold it to reel in.'], ['no', 'Let go when the line turns red, or it snaps.']] },
  air: { goal: 'KEEP THE SHOW ON THE AIR, TOGETHER', steps: [['look', 'An order shows on your phone.'], ['win', 'Say it OUT LOUD. It is for somebody else.'], ['tap', 'Hear one for your desk? Do it.']] },
  crash: { goal: 'SMASH THE MOST STUFF', steps: [['tap', 'Tap to stop the power needle.'], ['drag', 'Steer through the air.'], ['TUCK', 'Hold it to dive. Big things pay more.']] },
  tour: { goal: 'SHOOT THE MOST MONSTERS', steps: [['tap', 'Tap what pops up on your phone.'], ['RELOAD', 'You get six shots, then tap this.'], ['no', 'Stagehands and Zimblort cost you points.']] },
  fix: { goal: 'DO WHAT YOUR SECRET ORDER SAYS', steps: [['look', 'Your phone has an order: win, lose, or finish third.'], ['WHIP', 'Makes your horse go faster.'], ['WHOA', 'Hold it to slow down and let them pass.']] },
  market: { goal: 'COLLECT 9 CARDS OF ONE KIND', steps: [['tap', 'Offer up to 4 cards you do not want.'], ['look', 'Everybody sees how many, nobody sees what.'], ['win', 'Tap somebody offering the same number to swap.']] },
  shop: { goal: 'TAKE ALL THREE THINGS TO THE TILL', steps: [['look', 'Hosto calls three things.'], ['GRAB', 'Look at one on a shelf and grab it.'], ['win', 'Ram a rival and their cart spills.']] },
  room: { goal: 'DELIVER THE MOST GLASSES', steps: [['stick', 'Follow the arrow with your tray.'], ['no', 'Stop or turn hard and the glasses slide off.']] },
  crew: { goal: 'CARRY PROPS FROM THE TRUCK TO THE SET', steps: [['GRAB', 'Pick one up at the truck.'], ['stick', 'Follow the arrow to the set.'], ['no', 'Hit a wall with it and you drop it.']] },
  ctf: { goal: 'STEAL THEIR SOUP AND CARRY IT HOME', steps: [['stick', 'Walk onto their soup to grab it.'], ['FIRE', 'Stop anybody carrying yours.'], ['no', 'You cannot shoot while you carry it.']] },
  dolly: { goal: 'PUSH THE CAMERA THE FARTHEST', steps: [['stick', 'PUSHING: stand next to the camera cart.'], ['FIRE', 'STOPPING THEM: splat the pushers.'], ['win', 'Halfway through, the teams swap.']] },
  fingers: { goal: 'STEAL THE MOST WALLETS', steps: [['STEAL', 'Walk up to anybody and press it.'], ['CATCH', 'See a red "!"? Look at it and press this.'], ['no', 'Get caught and you lose half your wallets.']] },
  // ---- everybody takes the other job once, so everybody gets the same card
  papz: { goal: 'BE IN THE PICTURE WHEN IT FLASHES', steps: [['stick', 'Get inside the camera frame.'], ['DASH', 'Jump in at the last second.'], ['SNAP', 'You hold the camera? Get Zimblort, alone.']] },
  alley: { goal: 'DODGE THE BALL, THEN BOWL THEM OVER', steps: [['stick', 'You are a pin. Waddle out of the way.'], ['HOP', 'Jumps the ball. Once for every throw.'], ['THROW', 'Your turn to bowl? Hold it, then let go.']] },
  // ---- one against everybody: a card for each side
  props: { roles: {
    solo: { who: 'THE SEEKER', goal: 'SHOOT THE PROPS THAT ARE PEOPLE', steps: [['FIRE', 'Shoot a prop you do not trust.'], ['no', 'Shoot a real one and your blaster jams.']] },
    all: { who: 'HIDING', goal: 'LOOK LIKE A PROP AND DO NOT GET SHOT', steps: [['SWAP', 'Changes which prop you are.'], ['LOCK', 'Freezes you in place.']] } } },
  intern: { roles: {
    solo: { who: 'THE INTERN', goal: 'DO NOT LET THEM CATCH YOU', steps: [['stick', 'Your phone shows the whole maze. Run.'], ['DECOY', 'Sends them the wrong way.']] },
    all: { who: 'HUNTING', goal: 'FIND THE INTERN AND TOUCH THEM', steps: [['look', 'Follow the footprints on your phone.'], ['win', 'Step on a paper scrap and your phone points the way.']] } } },
  ghost: { roles: {
    solo: { who: 'THE TAX GHOST', goal: 'STOP THEM STARTING THE MACHINES', steps: [['stick', 'You are invisible. Touch somebody to tax them.'], ['LIGHTS', 'Turns their lights out.']] },
    all: { who: 'THE CREW', goal: 'START EVERY MACHINE', steps: [['stick', 'Stand next to a machine to start it.'], ['FLASH', 'The ghost is close? Flash it to stun it.']] } } },
  monster: { roles: {
    solo: { who: 'THE MONSTER', goal: 'STOMP THE ARMY FLAT', steps: [['stick', 'Get close to somebody.'], ['STOMP', 'Flattens everybody near you.'], ['no', 'Do not let them get behind you.']] },
    all: { who: 'THE ARMY', goal: 'BREAK THREE WEAK SPOTS ON ITS BACK', steps: [['stick', 'Get behind the monster.'], ['FIRE', 'Shots only count from behind.']] } } },
  quiet: { roles: {
    solo: { who: 'THE DIRECTOR', goal: 'CATCH THEM MOVING ON CAMERA', steps: [['tap', 'Four buttons, four cameras. Pick which is live.'], ['win', 'Anybody moving in the live one goes back.']] },
    all: { who: 'SNEAKING', goal: 'GET TO THE SCRIPT WITHOUT BEING SEEN', steps: [['stick', 'Follow the arrow to the script.'], ['no', 'Red light in your corner? FREEZE.']] } } },
  hit: { roles: {
    solo: { who: 'THE HITMAN', goal: 'FIND THE PLAYERS HIDING IN THE CROWD', steps: [['drag', 'Move the scope on your phone.'], ['look', 'Watch the gold stars. Players go there and wave.'], ['FIRE', 'You only get a few shots.']] },
    all: { who: 'HIDING IN THE CROWD', goal: 'WAVE ON ALL THREE GOLD STARS', steps: [['look', 'Only your phone shows which one is you.'], ['stick', 'Walk slowly to a gold star.'], ['WAVE', 'Wave on it to score. Do not get shot.']] } } },
  getaway: { roles: {
    solo: { who: 'THE DRIVER', goal: 'GET YOUR CREW TO THE DOCKS FIRST', steps: [['drag', 'Drag to steer. Three laps.'], ['NITRO', 'A burst of speed.']] },
    all: { who: 'IN THE BACK SEAT', goal: 'KEEP THE COPS OFF YOUR CAR', steps: [['look', 'Your phone is the back window.'], ['tap', 'Tap a cop to throw a money bag at it.']] } } },
  // Everybody gets the same card: who the Rat is stays on the Rat's own phone, once it counts.
  rat: { goal: 'COLLECT CHIPS, AND FIND THE RAT', steps: [['stick', 'Walk over chips to bank them.'], ['REPORT', 'Found a body? Report it and vote.'], ['TAG', 'Only the Rat gets this button. Do not be seen.']] },
};

// The color a phone gives a button, so the TV draws the same one. Anything not listed: the first button is red, the second blue.
const BLUE = '#4a6fd1', SKY = '#4a8fd1', RED = '#e8553a', ORANGE = '#ff8a3a';
export const COLORS = {
  tram: { JUMP: '#f0803a', SHOVE: SKY }, turn: { JUMP: '#d9463b', DUCK: BLUE }, pies: { THROW: '#f0c22a', CATCH: SKY }, storm: { USE: '#f0902a' }, demo: { REVERSE: '#d9463b' },
  quiz: { SHOVE: SKY }, mecha: { THROW: '#7dff8a' }, moon: { THRUST: '#f0803a' }, cater: { 'DO IT': '#5bb04a' }, hit: { WAVE: '#f0c22a', FIRE: '#d9463b' }, papz: { SNAP: '#e86fa8', DASH: SKY }, sets: { JUMP: '#5bb04a' },
  derby: { BOOST: ORANGE }, chairs: { TUCK: ORANGE }, getaway: { NITRO: ORANGE }, fix: { WHIP: ORANGE, WHOA: BLUE }, crash: { TUCK: '#f07a2a' }, tour: { RELOAD: '#f07a2a' }, alley: { THROW: '#e86fa8', HOP: SKY }, stools: { SIT: '#c8803a' },
  props: { SCOPE: BLUE, SWAP: BLUE }, fingers: { CATCH: BLUE }, rat: { REPORT: BLUE }, ops: { SCOPE: BLUE }, ctf: { SCOPE: BLUE }, dolly: { SCOPE: BLUE },
};
export const PICS = ['stick', 'drag', 'tap', 'look', 'win', 'no'];
export const colorOf = (id, label) => (COLORS[id] && COLORS[id][label]) || RED;

// The card for one player: { who, goal, steps }. lead lists whoever has the solo job (every driver, in Getaway).
export function cardFor(m, pid, lead) {
  const c = TEACH[m.id]; if (!c) return { who: '', goal: m.name, steps: (m.desc || []).slice(0, 2).map((s) => ['look', s]) };
  if (!c.roles) return { who: '', goal: c.goal, steps: c.steps };
  return lead && lead.includes(pid) ? c.roles.solo : c.roles.all;
}
// Every card the TV has to show: one, or two for a game with sides.
export const cardsOf = (m) => { const c = TEACH[m.id]; return c && c.roles ? [c.roles.solo, c.roles.all] : [cardFor(m)]; };

// Games with a trick to them. A room only gets these once everybody has a few minigames behind them (nextMinigame).
export const TRICKY = ['market', 'fix', 'hit', 'fingers', 'quiet', 'rat', 'sets', 'getaway', 'monster', 'mecha', 'air', 'safe', 'cater', 'crew'];
export const TRICKY_AFTER = 5;

// What each kind of space does, said the moment somebody lands there. The key under the board has the two-word version.
export const SPACES = {
  S: 'Everybody starts here. +3 coins.', B: 'You get coins.', R: 'You lose coins.', G: 'You get a lot of coins.',
  Q: 'Something happens. It could be anything.', U: 'Stop the bar when it is full to win coins.', I: 'You win a free item to use on a later turn.',
  P: 'Buy items here with your coins.', V: 'Pick somebody and fight them for coins.', L: 'Spin it. Most slices are good.', W: 'It shoots you across the board.',
  K: 'Take every coin that is in the bank.', C: 'Won coins by cheating? Security takes them.', M: 'Buy it. Rivals who stop here pay you, and it is worth a soup.', Z: 'Zimblort offers you a deal. Some are bad.',
  T: 'You fall through to somewhere else.', D: 'The Director closes one of the roads.', X: 'Brings the spotlight closer. It takes half your coins.', '-': 'Nothing happens on the stairs.',
};
// Things you run into on the way, the first time in a show.
export const MEETS = {
  shop: ['SHOP', 'Buy items here with your coins.'], tax: ['THE TAX GHOST', 'Bump into it and it takes some of your coins.'], slot: ['SLOT MACHINE', 'Buy it. Rivals who stop here pay you, and it is worth a soup.'],
  zim: ['ZIMBLORT', 'He steals a soup from somebody, for a price.'], fight: ['A FIGHT', 'Pass a rival and you can duel them for coins.'],
};
// The first minute of a show with somebody new in it: one picture at a time, and they stay up until the loop is complete.
export const LESSON = [
  { pic: 'soup', big: 'MOST SOUP WINS', small: '', say: 'This is Golden Soup. Whoever has the most at the end wins.' },
  { pic: 'coin', big: 'SOUP COSTS COINS', small: '{first} for your first', say: 'Walk up to a can to buy it. Your first is {first} coins, and {cost} after that.' },
  { pic: 'die', big: 'ROLL TO GET THERE', small: 'on your phone', say: 'Roll on your phone. The number over your head is how far the soup is.' },
  { pic: 'game', big: 'MINIGAMES PAY', small: 'after everybody moves', say: 'When everybody has moved, you all play a minigame for coins.' },
];
// Right before the first turn: what a turn is made of. gift: the card that hands everybody a free item to try.
export const LESSON_TURN = [
  { pic: 'map', big: 'CHECK THE MAP', small: 'see what each roll hits', say: 'On your turn, the map shows what every roll lands on.' },
  { pic: 'item', big: 'USE AN ITEM', small: 'one a turn, before you roll', gift: true, say: 'You can use one item before you roll. Here, have a free Double Dice.' },
  { pic: 'die', big: 'THEN ROLL', small: 'tap the dice', say: 'Tap the dice when you are ready.' },
];
// Round two. The numbers here are BET_STAKES, BET_X and SELF_X in game.js: change them together.
export const LESSON_BETS = [
  { pic: 'pick', big: 'PICK A WINNER', small: 'for the next minigame', say: 'Guess who wins the next minigame.' },
  { pic: 'chips', big: 'BET COINS', small: '2, 5 or 10', say: 'Put 2, 5 or 10 coins on them, on your phone.' },
  { pic: 'double', big: 'WIN DOUBLE', small: 'or lose your bet', say: 'If you are right you win double. If you are wrong the bank keeps your coins.' },
  { pic: 'dirty', big: 'BET ON YOURSELF', small: 'triple, but Security can take it', say: 'Betting on yourself pays triple. It is also illegal, so Security can take it off you.' },
];
// Round three (round two with two players, who have nobody to send after anybody).
export const LESSON_DEALS = [
  { pic: 'bribe', big: 'BRIBE', small: 'send coins and a note', say: 'Send a rival some coins, and a note about what you want.' },
  { pic: 'hit', big: 'HIT JOB', small: 'pay for a duel', say: 'Pay one player to go and duel another.' },
  { pic: 'side', big: 'SIDE BET', small: 'you against one rival', say: 'Bet a rival that you beat them in the next minigame.' },
  { pic: 'dirty', big: 'SNITCH', small: 'half of what Security finds', say: 'Coins from deals are dirty. Snitch on somebody, and if Security catches them you get half.' },
];
// The RULES page on every waiting phone and on the turn menu, for whoever missed something.
export const RULES_PAGE = [
  ['TO WIN', 'Have the most soup when the show ends. Walk to a can and buy it.'],
  ['ON YOUR TURN', 'Before you roll you can check the map, use one item, bet and make deals.'],
  ['ITEMS', 'You can carry two. Get them at a shop or a free item space.'],
  ['BETS', 'Guess who wins the next minigame. Right wins double your bet. Wrong loses it.'],
  ['BETTING ON YOURSELF', 'Pays triple, and the coins you win are dirty.'],
  ['DEALS', 'Bribe somebody, pay for a duel, bet against one rival, or snitch. The TV does not show it.'],
  ['DIRTY COINS', 'They come from deals and from betting on yourself. Security can take them.'],
];

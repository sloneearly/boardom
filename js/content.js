// All the built-in jokes, prompts and names live here so they are easy to edit.
// These lines were written by an AI. Slone's own lines, prompts and recordings go in slone.js and are used first.
// House rules for text: short, plain, no em-dashes. See dev/BANNED_PATTERNS.md for the sentence shapes to stay away from.
import { FRIEND_BOT_NAMES, HOUSE_CRASHES, CAST_NAMES } from './slone.js?v=12220042';

export const HOST_NAME = 'HOSTO MOSTO';

export const CHARACTERS = [
  // face: eye = how the eyes are drawn (round, tall, sleepy, dot, wide, squint, uneven, big)
  //       mouth = grin, smirk, teeth, o, flat, fang, wavy, tongue
  { id: 'gloob',   name: 'Gloob',       color: '#5bb04a', shape: 'round',  eyes: 1, hat: 'leaf',      eye: 'big',    mouth: 'grin' },
  { id: 'toast',   name: 'Mr. Toast',   color: '#e2a85a', shape: 'square', eyes: 2, hat: 'top',       eye: 'dot',    mouth: 'flat' },
  { id: 'plinky',  name: 'Plinky',      color: '#e86fa8', shape: 'tall',   eyes: 2, hat: 'bow',       eye: 'tall',   mouth: 'o' },
  { id: 'soupman', name: 'Soup Man',    color: '#d9463b', shape: 'wide',   eyes: 1, hat: 'cone',      eye: 'sleepy', mouth: 'teeth' },
  { id: 'doux',    name: 'Doux',        color: '#3fb0a8', shape: 'bean',   eyes: 1, hat: 'antenna',   eye: 'squint', mouth: 'smirk' },
  { id: 'wobbles', name: 'Sir Wobbles', color: '#8a5bd1', shape: 'pear',   eyes: 2, hat: 'crown',     eye: 'uneven', mouth: 'wavy' },
  { id: 'grub',    name: 'Grub',        color: '#c9b13a', shape: 'wide',   eyes: 2, hat: 'none',      eye: 'wide',   mouth: 'fang' },
  { id: 'blortjr', name: 'Blort Jr.',   color: '#2f4fa8', shape: 'round',  eyes: 1, hat: 'propeller', eye: 'round',  mouth: 'tongue' },
  // seven more after playtest 3 ("more blobs to choose from")
  { id: 'mochi',   name: 'Mochi',       color: '#f2c7d9', shape: 'gumdrop', eyes: 2, hat: 'flower',   eye: 'dot',     mouth: 'cat' },
  { id: 'pip',     name: 'Pip',         color: '#f07a2a', shape: 'drop',    eyes: 1, hat: 'cap',      eye: 'big',     mouth: 'grin' },
  { id: 'cumulo',  name: 'Cumulo',      color: '#9fd3ee', shape: 'cloud',   eyes: 2, hat: 'halo',     eye: 'sleepy',  mouth: 'o' },
  { id: 'spud',    name: 'Spud',        color: '#9a6a42', shape: 'potato',  eyes: 2, hat: 'chef',     eye: 'uneven',  mouth: 'flat' },
  { id: 'zappa',   name: 'Zappa',       color: '#b5dd3f', shape: 'tall',    eyes: 3, hat: 'horns',    eye: 'round',   mouth: 'teeth' },
  { id: 'nana',    name: 'Nana',        color: '#a7a9b4', shape: 'wide',    eyes: 2, hat: 'beanie',   eye: 'glasses', mouth: 'smirk' },
  { id: 'trix',    name: 'Trix',        color: '#c23a8a', shape: 'tri',     eyes: 1, hat: 'none',     eye: 'wide',    mouth: 'fang' },
];

// Empty seats are filled by the show's crew. Names from slone.js (friends, pets) go first.
const CREW_NAMES = ['SEAT FILLER', 'STAGEHAND', 'UNDERSTUDY', 'CAMERA 2', 'BOOM MIC', 'CUE CARD', 'NIGHT SHIFT', 'STUNT DOUBLE'];
export const BOT_NAMES = [...FRIEND_BOT_NAMES.map((n) => String(n).toUpperCase().slice(0, 12)).filter(Boolean), ...CREW_NAMES];

// Minigames that are switched off unless the host ticks them back on (admin page, minigame list).
// Each one shares its idea with a game that stayed in. The code is all still here. See CUTS.md for the reasons.
export const BENCHED = ['mash', 'waiting', 'boxes', 'math', 'trapdoor', 'rigged', 'orderup'];

export const WAIT_LINES = ['Answer sent.', 'Got it.', 'Sent. Watch the TV.'];

// Buttons on the phone while you wait. They pop up over your blob on the TV.
export const HECKLES = ['BOO!', 'LET\'S GO!', 'RIGGED', 'NICE', 'HURRY UP', 'LOL'];

export const INTRO_LINES = [
  "Welcome to BOARDOM! I'm Hosto Mosto.",
  "The studio is a casino now. Don't ask.",
  'Buy Golden Soup. Your first can is {first} coins. After that, {cost}. Most soup wins.',
];

// The one line on a minigame's how-to card. Show, don't tell: the TV has a picture for the rest.
export const HOW = {
  mash: 'MASH!', waiting: 'TAP AT 10 SECONDS', quickdraw: 'TAP WHEN IT SAYS DRAW', boxes: 'ONE BOX HAS A BOMB', greed: 'HIGHEST NUMBER NOBODY ELSE PICKS',
  quip: 'WRITE AN ANSWER, THEN VOTE', janken: 'BEAT THE HOST', math: 'FASTEST RIGHT ANSWER', swat: 'TAP ZIMBLORTS, SKIP THE BOMBS', stools: 'SIT WHEN THE MUSIC STOPS',
  tug: 'MASH TO PULL', copy: 'COPY THE PATTERN', colors: 'TAP THE INK COLOR', stack: 'TAP TO DROP', hotsoup: 'PASS THE POT',
  favorite: 'GIVE THE HOST WHAT HE WANTS', trapdoor: 'PICK A SAFE TILE', rigged: 'BET WHERE FEW BET', landing: 'OPEN YOUR CHUTE LATE', orderup: 'REMEMBER THE ORDER',
  steer: 'GET HOME IN ONE PIECE', ops: 'AIM AND FIRE',
  bumper: 'SHOVE THEM OFF THE PLATE', paint: 'PAINT THE MOST FLOOR', derby: 'FIVE LAPS. YOUR PHONE IS THE WINDSHIELD', flood: 'CLIMB TO STAY DRY',
  ball: 'MEATBALL IN THEIR BOWL', cycles: 'DO NOT TOUCH A CARPET', putt: 'HOLD FOR POWER, LET GO', heist: 'GRAB CHIPS, STAY OUT OF THE LIGHT',
  ghost: 'START THE MACHINES. FLASH THE GHOST',
  charts: 'TAKE THE CROWN, KEEP THE CROWN', cops: 'ROBBERS GRAB CASH, COPS TAG ROBBERS', tanks: 'SHOTS BOUNCE TWICE', extras: 'STAY OUT OF REACH, PICK UP FRIENDS', balloons: 'LAND ON THEIR BALLOONS',
  ctf: 'CARRY THEIR SOUP HOME', props: 'SHOOT THE PROPS THAT ARE PEOPLE', intern: 'FOLLOW THE CLUES ON YOUR PHONE', lava: 'KEEP MOVING', pyro: 'BLAST THE CRATES, NOT YOURSELF', standoff: 'HOLD. WAIT FOR DRAW. DRAG UP.',
  rally: 'RUN TO THE BALL. TAP A SHOT WHEN IT IS CLOSE', alley: 'ONE BOWLS. THE REST ARE THE PINS',
  papz: 'BE IN THE PICTURE. OR TAKE IT', tram: 'JUMP THE SIGNS. DUCK THE BEAMS', turn: 'RED BAR: JUMP. BLUE BAR: DUCK',
  pies: 'THROW PIES. DO NOT GET HIT', storm: 'STAY OUT OF THE SOUP. LAST BLOB WINS', demo: 'RAM THEIR SIDES. LAST CAR RUNNING WINS',
  cater: 'COOK WHAT YOUR TICKET SAYS. SERVE CARL', dogs: 'STEER, SHOOT, STAY OUT OF THE STORM', band: 'TAP WHEN THE NOTE HITS THE LINE',
  safe: 'TURN THE DIAL. HOLD STILL ON THE NUMBER', makeup: 'REMEMBER THE FACE. PUT IT BACK', climb: 'TAP A HOLD YOU CAN REACH',
  chairs: 'THREE LAPS. STAY AHEAD OF THE BALL', getaway: 'ONE DRIVES. ONE THROWS MONEY AT THE COPS', sets: 'BUILD ONE TRAP. THEN RUN THE COURSE',
  rat: 'PICK UP CHIPS. TRUST NOBODY', dolly: 'STAND BY THE DOLLY TO PUSH IT. OR TO STOP IT', monster: 'ARMY: GET BEHIND IT. MONSTER: STOMP', fingers: 'LIFT WALLETS. CALL SECURITY ON A THIEF', quiet: 'FREEZE WHEN YOUR CAMERA IS LIVE',
  shop: 'FIND THE THREE THINGS. GET THEM TO THE TILL', room: 'CARRY THE TRAY. GENTLY', crew: 'CARRY IT TO THE SET. MIND THE BACK END',
  hit: 'BLEND IN. TOUCH THE GOLD MARKS', tour: 'TAP WHAT POPS UP. NOT THE STAFF',
  crash: 'STOP THE NEEDLE. STEER. SMASH THE SET', fish: 'CAST. REEL. LET GO WHEN IT GOES RED', air: 'SAY YOUR ORDER OUT LOUD. DO WHAT YOU HEAR',
  quiz: 'WATCH THE SCREEN. STAND ON THE ANSWER', mecha: 'STOP A REEL ON YOUR SYMBOL', moon: 'LAND SOFT. YOUR PHONE HAS THE DIALS', market: 'TRADE BLIND. NINE OF A KIND RINGS THE BELL', fix: 'YOUR PHONE HAS A SECRET ORDER. DO IT', swords: 'GUARD THE LINE THEY SWING AT. STRIKE WHERE THEY ARE NOT',
};
// A game whose rules need spelling out: the warm-up screen lists these, numbered, in place of the controls.
export const RULES = {
  market: ['Collect 9 cards of ONE kind.', 'Tap a pile you do not want. Offer 1 to 4 cards from it.', 'Everyone sees your NUMBER. Nobody sees the kind.', 'Tap a player offering the SAME number. You swap, blind.', '9 of a kind: RING THE BELL. You win the round.', 'Hold the ZIMBLORT card at the bell: minus 3.'],
};
// What each control does in the big games, for the warm-up screen. First word is the picture: stick, drag or btn.
export const CONTROLS = {
  ops: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'drag the right side'], ['btn', 'FIRE', 'red button'], ['btn2', 'SCOPE', 'blue button']],
  bumper: [['stick', 'MOVE', 'left thumb'], ['btn', 'DASH', 'hits hard']],
  paint: [['stick', 'MOVE', 'left thumb'], ['btn', 'SPLAT', 'big circle of paint']],
  derby: [['drag', 'STEER', 'drag left and right'], ['btn', 'BOOST', '3 per race']],
  flood: [['stick', 'LEFT / RIGHT', 'left thumb'], ['btn', 'JUMP', 'right thumb']],
  ball: [['stick', 'MOVE', 'left thumb'], ['btn', 'DASH', 'smacks the meatball']],
  cycles: [['stick', 'STEER', 'you never stop'], ['btn', 'HOP', 'jumps one carpet']],
  putt: [['stick', 'AIM', 'point the dotted line'], ['btn', 'HOLD, THEN LET GO', 'longer is harder']],
  heist: [['stick', 'MOVE', 'left thumb'], ['btn', 'DASH', 'fast, and mugs a rival']],
  ctf: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'drag the right side'], ['btn', 'FIRE', 'not while you carry soup'], ['btn2', 'SCOPE', 'blue button']],
  props: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'drag the right side'], ['btn', 'FIRE or LOCK', 'seeker shoots, props freeze'], ['btn2', 'SCOPE or SWAP', 'props change shape']],
  ghost: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'crew: drag the right side'], ['btn', 'FLASH', 'crew: stuns the ghost. Ghost: LIGHTS'] ],
  intern: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'hunters: drag the right side'], ['btn', 'DECOY', 'Intern only: fools the meters']],
  lava: [['stick', 'MOVE', 'left thumb'], ['btn', 'HOP', 'clears one gap']],
  charts: [['stick', 'MOVE', 'left thumb'], ['btn', 'SHOVE', 'tap. Hold it to dig in']],
  cops: [['stick', 'MOVE', 'left thumb'], ['btn', 'DASH', 'in jail it rattles the bars']],
  tanks: [['stick', 'DRIVE', 'the gun points where you go'], ['btn', 'FIRE', 'three shots at a time']],
  extras: [['stick', 'MOVE', 'you shoot by yourself'], ['btn', 'DASH', 'out of a tight spot']],
  balloons: [['stick', 'DRIFT', 'left and right'], ['btn', 'FLAP', 'tap, tap, tap to rise']],
  pyro: [['stick', 'MOVE', 'left thumb'], ['btn', 'LIGHT', 'drops a firework']],
  swords: [['stick', 'GUARD', 'up = HIGH, middle = MID, down = LOW'], ['btn', 'STRIKE', 'swings at the line your guard is on'], ['stick', 'FEINT', 'move the stick while you wind up'], ['btn2', 'BLOCK', 'match their line and they are stunned']],
  fix: [['drag', 'STEER', 'drag left and right. The horse runs by itself'], ['btn', 'WHIP', '3 a race. Fast'], ['btn2', 'WHOA', 'hold it to slow down. So does the grass'], ['btn', 'SECRET ORDER', 'top of your phone. Do it to score']],
  quiz: [['stick', 'MOVE', 'be on a tile when the clock runs out'], ['btn', 'SHOVE', 'pushes whoever you face'], ['btn2', 'YOUR HINT', 'on your phone. One hint a game is a lie']],
  mecha: [['stick', 'MOVE', 'walk over chips to pick them up'], ['btn', 'THROW', 'stops the reel you stand under'], ['btn2', 'YOUR SYMBOL', 'on your phone. It changes']],
  cater: [['stick', 'MOVE', 'walk the kitchen'], ['btn', 'DO IT', 'take, put down, pick up, serve'], ['btn2', 'TICKET', 'what to cook is on your phone']],
  dogs: [['stick', 'STEER', 'point where you want to fly'], ['btn', 'FIRE', 'shoots straight ahead']],
  band: [['btn', '1 2 3', 'tap the lane when its note hits the line'], ['btn2', 'NOTES', 'they come down on your phone']],
  safe: [['drag', 'TURN', 'drag round the dial. It goes stiff near a number'], ['btn', 'HOLD STILL', 'on the number, until the ring fills'], ['btn2', 'JAM', 'tap a rival after each number you find']],
  makeup: [['drag', 'DRAG', 'the parts onto the face'], ['btn', 'SLIDER', 'sizes the part you touched last']],
  climb: [['btn', 'TAP', 'a hold inside the dotted ring'], ['btn2', 'TOO FAR', 'is a slip. So is a loose hold']],
  chairs: [['drag', 'STEER', 'drag left and right. The chair rolls by itself'], ['btn', 'TUCK', '3 a race, and one more each lap'], ['btn2', 'THE BALL', 'if it hits you, you get two free tucks']],
  sets: [['drag', 'BUILD', 'pick a trap, drag it onto the set, PLACE IT'], ['stick', 'RUN', 'left and right. JUMP jumps'], ['btn2', 'OUT OR HOME', 'drop sandbags from the rafters']],
  getaway: [['drag', 'DRIVER', 'drag to steer. NITRO is the burst'], ['btn', 'PASSENGER', 'tap a cop or a rival in the back window'], ['btn2', 'COPS', 'slow whoever they catch']],
  rat: [['stick', 'MOVE', 'walk over chips to pick them up'], ['drag', 'LOOK', 'drag the right side'], ['btn2', 'REPORT', 'next to a body. The room votes'], ['btn', 'TAG', 'Rats only, and only when nobody can see']],
  dolly: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'drag the right side'], ['btn', 'FIRE', 'three hits splats them'], ['btn2', 'THE DOLLY', 'stand next to it: pushers push, the other team blocks']],
  monster: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'army only'], ['btn', 'FIRE', 'army: only counts from behind it'], ['btn2', 'STOMP', 'monster: flattens everyone close']],
  fingers: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'drag the right side'], ['btn', 'LIFT', 'next to a guest or a rival. Takes a second'], ['btn2', 'SECURITY', 'look at a thief and press it']],
  quiet: [['stick', 'MOVE', 'extras: only when your camera is not live'], ['drag', 'LOOK', 'drag the right side'], ['btn', 'DIRECTOR', 'four camera buttons. Cut to where they are moving']],
  shop: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'drag the right side'], ['btn', 'GRAB', 'takes what is in front of you. Three fit'], ['btn2', 'RAM', 'run into a slower cart and it spills']],
  room: [['stick', 'MOVE', 'slowly. Starts and stops slide the glasses'], ['drag', 'LOOK', 'turn gently too'], ['btn2', 'ARROW', 'points at the room, then the kitchen']],
  crew: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'the back end swings when you turn'], ['btn', 'GRAB', 'at the truck, or where a prop was dropped']],
  hit: [['stick', 'WALK', 'slowly, like an extra'], ['btn', 'WAVE', 'on a gold mark to score. Extras nearby wave too'], ['btn2', 'HITMAN', 'drag the scope, then FIRE. A few shots only']],
  tour: [['btn', 'TAP', 'a target to shoot it'], ['btn2', 'RELOAD', 'after six shots'], ['btn', 'FORK', 'shoot the sign for the way you want']],
  crash: [['btn', 'TAP', 'stops the power needle'], ['drag', 'STEER', 'drag left and right in the air'], ['btn2', 'TUCK', 'hold it to dive onto something']],
  fish: [['drag', 'CAST', 'drag in the water and let go'], ['btn', 'REEL', 'hold it. Let go when the line is red'], ['btn2', 'CUT', 'cast across a rival who has a fish on']],
  air: [['btn', 'YOUR ORDER', 'read it out loud. It is for another desk'], ['btn2', 'YOUR DESK', 'do what the others shout']],
  moon: [['stick', 'LEAN', 'left and right'], ['btn', 'THRUST', 'hold it. Fuel is short'], ['btn2', 'DIALS', 'falling, fuel and lean are on your phone']],
  pies: [['stick', 'MOVE, AND AIM', 'you throw the way you face'], ['btn', 'THROW', 'three pies. Racks in the corners have more'], ['btn2', 'CATCH', 'tap just before a pie lands on you']],
  storm: [['stick', 'MOVE', 'stay on the dry ground'], ['btn', 'USE', 'slap, chicken, plunger or banana'], ['stick', 'CRATES', 'walk into one for a weapon']],
  demo: [['stick', 'STEER', 'the car goes where the stick points'], ['btn', 'REVERSE', 'hold it to back up'], ['stick', 'AIM FOR', 'their sides and tails, not their nose']],
  papz: [['stick', 'MOVE', 'the photographer moves the camera'], ['btn', 'SNAP', 'photographer: it takes a moment to fire'], ['btn2', 'DASH', 'everyone else: get in the picture']],
  tram: [['stick', 'RUN', 'hold it DOWN to duck a beam'], ['btn', 'JUMP', 'over the yellow signs'], ['btn2', 'SHOVE', 'pushes whoever you face']],
  turn: [['stick', 'MOVE', 'stay off the rim'], ['btn', 'JUMP', 'over the RED bar'], ['btn2', 'DUCK', 'hold it under the BLUE bar']],
  alley: [['stick', 'BOWLER: AIM', 'left and right. After the throw it bends the ball'], ['btn', 'BOWLER: THROW', 'hold for power, let go'], ['stick', 'PINS: WADDLE', 'get out of the way'], ['btn2', 'PINS: HOP', 'over the ball. Once a ball']],
  rally: [['stick', 'RUN, AND AIM', 'where the stick points is where it goes'], ['btn', 'TOPSPIN / FLAT', 'safe and high / fast and risky'], ['btn2', 'SLICE / DROP', 'slow and low / short and soft'], ['btn', 'SERVE', 'tap to toss, tap again at the top']],
};

// code = the 3 letters shown on the TV sidebar. use = can be played before a roll.
export const ITEMS = {
  double: { name: 'Double Dice',  code: '2X',  price: 6,  use: true,  short: 'roll two dice' },
  slow:   { name: 'Slow Dice',    code: 'SLO', price: 4,  use: true,  short: 'choose a roll of 1, 2 or 3' },
  peel:   { name: 'Banana Peel',  code: 'PEL', price: 4,  use: true,  short: 'trap the space you are on' },
  swap:   { name: 'Swapper',      code: 'SWP', price: 8,  use: true,  target: true, short: 'trade places with a rival' },
  glove:  { name: 'Thief Glove',  code: 'GLV', price: 8,  use: true,  target: true, short: 'steal 7 coins from a rival' },
  magnet: { name: 'Soup Magnet',  code: 'MAG', price: 15, use: true,  short: 'warp to just before the soup' },
  shield: { name: 'Shield',       code: 'SHD', price: 6,  use: false, short: 'blocks the next bad thing' },
  laundry: { name: 'Money Laundry', code: 'LDY', price: 7, use: false, short: 'the Tax Ghost finds nothing on you' },
};
// The Soup Magnet is never free. It is sold at the shop.
export const ITEM_DROPS = ['double', 'double', 'slow', 'slow', 'peel', 'peel', 'swap', 'glove', 'glove', 'shield', 'shield', 'laundry', 'laundry'];

export const WHEEL = [
  { label: '+10', text: '{name} wins 10 coins.' },
  { label: '-5', text: '{name} loses 5 coins to the house.' },
  { label: 'ITEM', text: '{name} wins an item.' },
  { label: '+3 ALL', text: "Everybody gets 3 coins. You're welcome, says {name}." },
  { label: 'BIG SWAP', text: '{name} hit the BIG SWAP. Nobody is safe.' },
  { label: 'NADA', text: 'Nothing for {name}.' },
  { label: '+20', text: 'JACKPOT! 20 coins for {name}.' },
  { label: 'SOUP?!', text: 'A FREE GOLDEN SOUP for {name}! That slice was not supposed to be on there.' },
];

// What a slice turns into when Bev has been paid.
export const WHEEL_NICE = { label: '+5', text: '5 coins for {name}. Bev looked after you.' };

export const TURN_LINES = [
  'The crowd goes mild for {name}.',
  'Eyes on {name}.',
  "{name}, you're up.",
];
// Turn lines that depend on how the game is going. {n} is a count, {coins} is what they hold.
// The last show on this TV, if two or more of the same people are back. {win} won it, {n} soups. {a} stole from {b}
export const LAST_NIGHT = ['Last time on this TV, {win} won with {n}. I kept the can.', '{win} won the last one with {n} soups. Nobody has to let that happen again.'];
export const LAST_THEFT = ['And {a} stole a soup off {b}. {b} is sitting right there.', "{b}, {a} still has a soup of yours. I'm only saying."];
// Things that open up after the first round, one a round, when somebody at the table is new here
export const SYSTEMS = {
  bets: { title: 'BETS ARE OPEN', sub: 'ON YOUR PHONE, EVERY ROUND', say: 'New: bet on the minigame. Guess the winner and your coins come back with double on top.' },
  deals: { title: 'THE BACK ROOM IS OPEN', sub: 'THE DEALS BUTTON ON YOUR PHONE', say: 'New: DEALS. Bribes, hit jobs and side bets. The TV will not tell anybody.' },
};
// Doubles: a pair's turn begins ({name} is both of them), and a blob that got none of the steps
export const PAIR_LINES = ['{name}. Two dice, one wallet.', '{name}, you are up. Talk it over.', 'It is {name}. Decide who does the walking.', '{name}. One of you has to be sensible.'];
export const PAIR_STAY = ['{name} sits this one out.', '{name} stays right here.', 'No steps for {name}.'];
export const LEAD_LINES = ['{name} is in first now. {old} was.', 'New name on top: {name}.', '{old} just lost first place to {name}.'];
// A record on this TV. {name}, {label} is the new number, {old} is whose it was
export const RECORD_LINES = ['House record. {label}, by {name}. {old} had it.', '{label}. Nobody has ever done better on this TV. Sorry, {old}.'];
// Ten seconds left on the turn clock, and the dice will roll by themselves. {n} is the seconds
export const TURN_HURRY = ['{n} seconds, {name}. Then I roll for you.', '{name}. {n} seconds. The dice are getting restless.', 'We do have other guests, {name}. {n} seconds.'];
export const TURN_STATE = {
  last: ['{name} has been in last place for {n} turns.', "Still last, {name}. I've checked twice.", '{n} turns at the bottom for {name}. Somebody send a bribe.'],
  lead: ['Everybody is chasing {name}.', "{name} is in the lead. Don't look down."],
  broke: ["{name} has no coins. Even the Tax Ghost isn't interested.", '{name} is playing for free at this point.'],
  rich: ['{name} is sitting on {coins} coins. The Golden Soup is right there.', '{coins} coins and counting, {name}. Spend some.'],
  dirty: ["{name} is carrying dirty money. Security has the list.", "That isn't all clean, {name}. We can see the board."],
};

export const BLUE_LINES = ['Blue space. +{n} coins.', '+{n} coins for landing on blue.'];
export const RED_LINES = ['Red space. Lose {n} coins.', 'Red. The show keeps {n} coins.'];
// {n} = how many times running this player has landed on red
export const RED_AGAIN = ["Red again, {name}. That's {n} in a row.", '{n} reds running for {name}. The floor has it in for you.'];
export const NO_SOUP_MONEY = ['{name} is short for the Golden Soup.', 'The can stays on the shelf. {name} needs {need} more coins.'];
export const SOUP_GET = ['{name} got the GOLDEN SOUP!', 'First Golden Soup for {name}!'];
export const SOUP_GET_MORE = ['A Golden Soup for {name}! That makes {soups}.', "{name} buys another. That's {soups}."];
export const SOUP_SKIP = ['{name} walked past the Golden Soup with {coins} coins in hand.', 'No sale. {name} keeps the coins.'];

// Open Mic prompts. q is the prompt, bots are answers a bot may give to it.
// {p} becomes the name of somebody in the room. House prompts in slone.js are used before these.
export const QUIP_PROMPTS = [
  { q: 'What Hosto Mosto keeps under his hat', bots: ['a second, worse hat', 'the last host'] },
  { q: 'Why the Intern has not been paid', bots: ['paid in time with Hosto', 'the Tax Ghost got there first'] },
  { q: 'What the Tax Ghost does with all those coins', bots: ['buys more sheets', 'pays its own taxes, badly'] },
  { q: 'A show Hosto got fired from', bots: ['the weather, for guessing', 'a funeral he tried to host'] },
  { q: "The name of Zimblort's mixtape", bots: ['Kept the Wallet', 'Deals, Volume 2'] },
  { q: 'What {p} is really doing on their phone right now', bots: ['losing a bet', 'texting the Tax Ghost'] },
  { q: 'The real reason {p} keeps landing on red', bots: ['the dice know something', '{p} asked for it'] },
  { q: "What Security found in {p}'s pockets", bots: ["somebody else's coins", 'a smaller pair of pockets'] },
  { q: 'A bribe that would actually work on {p}', bots: ['two coins and a compliment', 'being left alone'] },
  { q: 'What is behind the vault door in this casino', bots: ['another, smaller casino', 'the Intern, still filing'] },
  { q: 'The one rule in the Back Room', bots: ['no receipts', 'the ghost drinks free'] },
  { q: 'What Catering Carl puts in the Golden Soup', bots: ['he will not say', "yesterday's Golden Soup"] },
  { q: 'Why the studio turned into a casino', bots: ['Hosto lost a bet', 'the ratings asked for it'] },
  { q: 'What {p} would do with a Golden Soup', bots: ['sell it back at a loss', 'put it on the mantel'] },
  { q: 'The worst prize this show ever gave away', bots: ['a used cue card', 'lunch with Hosto'] },
  { q: 'What the crowd is really thinking right now', bots: ['is {p} okay', 'when is lunch'] },
  { q: 'A new house rule that would ruin this game night', bots: ['winner does the dishes', 'phones face down'] },
  { q: 'What {p} tells people this game is called', bots: ['that phone game', 'my evening, gone'] },
  { q: 'The Director yells CUT. What went wrong?', bots: ['Hosto read the wrong card', 'a blob left through the wall'] },
  { q: 'What the lie detector asks when nobody is listening', bots: ['do you like me', 'is that your real hat'] },
];

export const EMPTY_QUIP = [
  '[forgot to type anything]',
  '[left it blank]',
];
// What a bot writes when a prompt has no answers of its own (house prompts, mostly).
export const BOT_QUIPS = [
  'the intern wrote this',
  'I vote for me',
  'a second, worse hat',
  'whatever Carl is selling',
  'this answer is a prop',
  'I was told there would be coins',
  'no comment, on advice of the ghost',
  'ask me after the show',
];

// After a minigame the host says what happened. game.js picks a line that fits (a streak, a comeback,
// a close finish) and falls back to these. {win} won, {lose} came last, {wl} and {sl} are the top two scores.
export const MG_FACTS = {
  streak: ["That's {n} in a row for {win}.", '{win} again. {n} straight.', '{n} wins running. Somebody stop {win}.'],
  first: ['First win of the night for {win}.', '{win} is on the board at last.'],
  fromLast: ['{win} is last on the board and first in that.', 'Bottom of the standings, top of that game. {win}.'],
  loseRun: ['{lose} has come last {n} times running.', "That's {n} last places in a row for {lose}. We're keeping count."],
  scores: ['{win}: {wl}. {second}: {sl}.', '{wl} for {win}. Next best was {second} with {sl}.'],
  tie: ['{names} split it.', 'A tie at the top: {names}.'],
  named: ['{win} wins. {lose} was also there.', '{lose}, the game started a while ago.', 'Somebody check {win} for cheating.', 'I had money on {lose}.'],
  plain: ['Pay them.', "I've seen enough.", ''],
  none: ['Nobody wins that one.', 'No winner. The coins stay with the house.'],
};
export const SOUP_LINES = ['GOLDEN SOUP! {cost} coins.', '{name} has reached a Golden Soup. {cost} coins.'];
// The camera goes to where the next can is. {name} is the closest player, {n} is their steps
export const SOUP_MOVED = ['The next can is out. {name} is closest, {n} steps away.', 'New can, new spot. {n} steps for {name}, more for everybody else.', 'There it is. {name} could be there in {n} steps.'];
export const GOLD_LINES = ['Gold space! +{n} coins.', '+{n} coins on gold. Security is watching.'];

// Hosto's Favorite: a hint, and the one thing he wants to see.
export const HOST_HINTS = [
  ['I have a headache. Nobody move.', 'DO NOTHING'], ["I'm off to lunch. Say goodbye.", 'WAVE'], ['I was just crowned King of Daytime TV.', 'BOW'], ['The band is playing my song.', 'DANCE'],
  ['I want to be left alone.', 'DO NOTHING'], ["I can't see you back there. Get my attention.", 'WAVE'], ['Show some respect.', 'BOW'], ["I'm bored. Move those feet.", 'DANCE'],
  ["I'm taking a nap. Shhh.", 'DO NOTHING'], ['I spotted you across the casino floor.', 'WAVE'], ['Curtain call. The show is over.', 'BOW'], ['Somebody put a coin in the jukebox.', 'DANCE'],
];
export const MACHINE_LINES = ['The machine believes {name}. The machine is wrong. That money is clean now.', '{name} beat the machine. The money walks.', 'Not a twitch from {name}. That money is clean now.'];
export const LUCKY_LINES = ['LUCKY BOX! Hit it when the bar is full.', 'A lucky box for {name}. Full bar pays best.'];
// The Tax Ghost. It says very little.
export const GHOST_LINES = ['{name}. You owe. {n} coins.', '{n} coins, {name}. For the ledger.', 'I have always been here, {name}. {n} coins.', 'Receipts, {name}. {n} coins.', 'Everyone pays. Today, {name}. {n} coins.', '{name}. {n} coins. Do not run.'];
// Security's lie detector reads these out. One for a clean player, three for a dirty one.
export const SECURITY_QS = ['Is this your money?', 'Did you bet on yourself?', 'Anything to declare?', 'Who paid you?', 'Would you lie to me?', 'Why are you sweating?', 'Is that your real hat?'];
// What a bribe can say. No typing, so nothing rude reaches another phone.
export const BRIBE_NOTES = ['No reason.', 'Leave me alone.', 'You know what to do.', 'Go duel someone else.', 'Bet on me.', 'We are even.'];
// Every accessory a blob can wear. Picked in the lobby.
export const HATS = ['none', 'top', 'bow', 'cone', 'leaf', 'antenna', 'crown', 'propeller', 'flower', 'cap', 'halo', 'chef', 'horns', 'beanie'];

// The people on the casino floor (cast.js draws them). Slone can rename any of them and give them lines in slone.js.
// {name} is the player, {n} coins, {need} what they are short, {cost} the price.
export const CAST = {
  soup: { name: 'DOTTIE', color: '#e8a03a',
    open: ['Golden Soup, {name}. {cost} coins. Careful, the can is hot.', "You look thin, {name}. It's {cost} coins.", "{cost} coins. And I'll want the can back."],
    first: ["Your first can's half price, {name}. {cost} coins, just this once.", 'New customer, {name}? {cost} coins. Next time you pay like the rest.'],
    broke: ["You're {need} short, {name}. I'll be here.", '{need} more coins, dear. I had a line earlier.'],
    sold: ["Blow on it first.", 'There. Eat it while the lights are on you.'],
    no: ['Suit yourself. {coins} coins in that pocket and an empty stomach.', '{name} walked past hot soup. I saw it.'] },
  slot: { name: 'GRUMBO', color: '#7a1f3a',
    open: ['A slot machine, {name}. {cost} coins. Do wipe your feet.', '{cost} coins buys you this one, {name}. I polished it myself. I had someone polish it.', "Ah. A customer. {cost} coins, and please don't breathe on the glass."],
    taken: ["This one belongs to {owner}. For {cost} coins, it doesn't.", '{owner} paid less than {cost}. I find that easy to forget.'],
    sold: ["Yours, {name}. Try not to lean on it.", "Sold. I'll be lying down in the back."],
    no: ['I thought not.', 'Then stop touching it, {name}.'],
    broke: ["You're {need} short, {name}. There's a gumball machine outside.", '{need} coins short. How did you get past the rope?'],
    pay: ["{name} feeds {owner}'s machine. {n} coins.", '{n} coins from {name}, straight to {owner}. I only watch.'],
    own: ['Playing your own machine, {name}. I will look away.', 'Your machine, {name}. This pull is on the house.'] },
  wheel: { name: 'BEV', color: '#2f8f86',
    open: ["Evening, {name}. Wheel's sticky tonight. Could be stickier.", "You want luck, hon, or you want help?"],
    bribe: ["I didn't see that. Neither did the wheel.", '{n} coins. Look at that, my foot slipped.'],
    clean: ['Straight spin. Your funeral.', 'No tip. Okay. Round it goes.'] },
  sec: { name: 'PAT', color: '#26365f',
    badge: ['Clean, {name}. Hold my badge. One file a round, and tell nobody. Or tell everybody.', "You're honest, {name}. That's rare in here. Take the badge."],
    open: ['Evening, {name}. Step up to the machine.', "{name}. Hands where I can see them. You don't have hands. Step up anyway."] },
  bank: { name: 'LEONARD', color: '#5a6b3a',
    open: ['All {n}? I had just finished counting it, {name}.', "{n} coins. That's everyone's fines, {name}. I'd stacked them by year."],
    empty: ["There's nothing in there, {name}. Please take 3 and go.", 'Empty. I check every hour, {name}. Here are 3.'] },
  cannon: { name: 'GUNNAR', color: '#4a5a3a',
    open: ['WHAT? FIVE COINS! IT IS VERY SAFE!', 'FIVE COINS, {name}! KEEP YOUR EYES IN!'],
    sold: ['IN YOU GO!', 'THIS NEXT PART IS LOUD!'],
    no: ['WHAT? OKAY!', 'SUIT YOURSELF! I HEARD NOTHING!'] },
  dir: { name: 'THE DIRECTOR', color: '#1f1c26',
    twist: ["{name}, you're last. That makes you interesting. Change my floor.", 'I need a new set for the ending. {name} is losing, so {name} picks.'],
    m: ['CUT! High Roller Row is closed. The light is wrong.'], o: ['CUT! The Strip is closed. I need it empty.'], open: ["CUT! Every road is open. I've lost interest."] },
  intern: { name: 'THE INTERN', color: '#f0b429',
    open: ["Is this yours, {name}? It can be yours.", 'Free item, {name}. They said get rid of the box.', "Hi {name}. I'm allowed to give you one thing."] },
};
for (const k in CAST) if (CAST_NAMES[k]) CAST[k].name = CAST_NAMES[k];

// Catering Carl runs the shop. He calls everybody hon and has no patience.
export const CARL = {
  open: ["What'll it be, hon?", "Shop's open. Don't touch the display.", 'Buying or loitering, hon?', "I've got three things and no patience."],
  sold: ['{item}. No refunds, hon.', "Sold. Don't tell me what you do with it."],
  no: ['Then keep walking, hon.', 'Window shoppers. Every night.'],
  broke: ["You can't afford that, hon."],
};
// Zimblort sells deals in the middle of the floor. He whispers, and he talks about himself by name.
export const ZIM_NAME = 'Zimblort';
// Stealing a soup. {name} pays, {who} loses the can
export const STEAL = {
  open: ['Psst, {name}. Somebody here has soup. Somebody here has {n} coins.', 'For {n} coins, {name}, Zimblort takes a soup off anyone. Anyone.'],
  pick: ['Point, {name}. Zimblort does the rest.', 'Which one, {name}? Zimblort has small quiet hands.'],
  done: ['{name} took a Golden Soup off {who}.', 'That was {who} dropping to {n}. {name} is not even sorry.'],
  no: ['Honest people. Zimblort is disgusted.', 'Fine. Zimblort was never here.'],
};
// The Big Swap: three reels say who loses, what, and who gets it. {a} loses, {b} gains
export const BIG_SWAP = { open: ['Three reels. Somebody loses, somebody wins, and {name} is on the buttons.', 'Everybody is on the reels, {name}. Everybody.'], done: ['{a} hands {b} {what}.', '{What}, straight from {a} to {b}.'], same: ['{a} had none of it. The reels are embarrassed.'] };
// The last turns: whoever is in last place picks what the Director does to the floor
export const TWISTS = [
  { id: 'gold', label: 'RED TURNS GOLD', sub: 'every red space pays 8, doubled', pic: 'gold', say: 'Every red space is gold now.' },
  { id: 'lucky', label: 'BLUE GETS LUCKY', sub: 'every blue space is a lucky box', pic: 'box', say: 'Every blue space is a lucky box now.' },
  { id: 'sale', label: 'SOUP SALE', sub: 'every can is 10 coins', pic: 'sale', say: 'Every can on the floor is 10 coins now.' },
  { id: 'cans', label: 'MORE SOUP', sub: 'three more cans on the floor', pic: 'cans', say: 'Three more cans just hit the floor.' },
];
// Bonus soups. The show draws them at random at the end. desc is what it was for, stat is what it counts
export const BONUS = [
  { title: 'MINIGAME STAR', desc: 'Most coins from minigames', stat: 'mgCoins' },
  { title: 'RED SPACE MAGNET', desc: 'Landed on the most red spaces', stat: 'reds' },
  { title: 'MARATHON BLOB', desc: 'Walked the most spaces', stat: 'walked' },
  { title: 'BIG LOSER', desc: 'Came last in the most minigames', stat: 'mgLast' },
  { title: 'HAUNTED', desc: 'Most visits from the Tax Ghost', stat: 'ghost' },
  { title: 'BAD BETS', desc: 'Lost the most coins betting', stat: 'betLost' },
  { title: 'LANDLORD', desc: 'Made the most from slot machines', stat: 'fed' },
  { title: 'ROBBED', desc: 'Had the most soup stolen', stat: 'robbed' },
  { title: 'SHOPPER', desc: 'Spent the most at the counters', stat: 'spent' },
  { title: 'QUESTION MARK', desc: 'Most surprises', stat: 'events' },
];
export const ZIM = {
  open: ['Psst. Wanna make a deal?', 'Psst. Over here. Zimblort has offers.', 'Psst. You look like you need a shortcut.'],
  flip: ['Heads, you win. Tails, Zimblort wins.'],
  heads: ['Heads. Take your 15 and go.'],
  tails: ['Tails. Zimblort thanks you for the 10.'],
  rob: ['Got {take} coins off {rich}. Kept the wallet.'],
  safe: ['Four coins. Safe. Zimblort is bored of you.'],
};
// What a drunk driver can hit in Inebriated Steering. Slone's local landmarks (slone.js) are mixed in.
export const CRASHES = [...HOUSE_CRASHES, 'a mailbox', 'a hydrant', 'a hot dog cart', 'a parked hearse', 'a mime', 'a very slow pigeon', 'the same cone twice', 'a wedding'];

// ---------------------------------------------------------------- fun events (fun.js)
// The roast replay: the first player out of a minigame, slowed down while the host takes them apart. {name}
export const ROASTS = [
  'Slow it down. Slower. There. That is {name} giving up.',
  '{name} went out first. Folks, they had a phone. It was in their hand.',
  'Look at {name}. Look at that form. Straight into the floor.',
  'The practice round was right there, {name}. It was free.',
  'We paused the tape so {name} could see it too. That is a gift.',
  'Every great team needs someone to lose first. Thank you, {name}.',
  '{name} has played this game before. You would never know.',
  'Run it back. {name} still loses. Run it back again. Still losing.',
];
// The winning moment, slowed down, called like a sports replay. {name}
export const REPLAY_WIN = ['Watch the feet. Watch the hands. {name} takes it.', 'Slow motion. Every frame. {name}, that was art.', 'Run it back. There. That is {name} winning it.'];
// Zimblort's commentary from the booth. {name} is anyone in the game
export const BOOTH = ['I have money on this.', 'Look at {name}. Big moves.', 'I would not have done that.', 'That is going in my book.', '{name}! Do the thing!', 'Nobody tell the Tax Ghost about this.', 'I am not allowed in the building. Watching anyway.'];
// Hosto, playing the warm-up himself and losing it
export const PRACTICE = ['Hold on. I am playing too.', 'Wait. Which one am I?', 'This phone is broken.', 'I was letting you win.'];
// The silly awards at the end of every show. No soups, just glory. stat: which number in p.stats decides it
export const SILLY = [
  { title: 'MOST STEPS', desc: 'Walked the furthest and still lost?', stat: 'walked' },
  { title: 'CLOSEST TO THE GHOST', desc: 'The Tax Ghost knows your address.', stat: 'ghost' },
  { title: 'MOST TIME IN LAST', desc: 'Kept the bottom warm for everyone.', stat: 'lastTotal' },
  { title: 'BIGGEST BET LOST', desc: 'Gave the Bank the most.', stat: 'betLost' },
  { title: 'DUEL ADDICT', desc: 'Picked the most fights.', stat: 'duels' },
];
// The fake ads in a commercial break: who, the big line, the small print
export const ADS = [
  { id: 'lawyer', who: 'ZIMBLORT', head: 'HURT ON A BOARD?', sub: 'Call Zimblort. He is not a lawyer.', tag: '555-BLORT' },
  { id: 'catering', who: 'CARL', head: "CARL'S CATERING", sub: 'It is soup. It is always soup.', tag: 'NOW WITH SPOONS' },
  { id: 'laundry', who: 'LAUNDRY', head: 'MONEY LAUNDRY', sub: 'We wash it. No questions.', tag: 'OPEN LATE' },
  { id: 'tax', who: 'TAX', head: 'TAX GHOST TAX PREP', sub: 'We find you. We file you.', tag: 'NO REFUNDS' },
];
export const FAMOUS_NAME = 'BLOBBY STARR';

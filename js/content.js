// All the jokes, prompts and names live here so they are easy to edit.
// House rules for text: short, plain, no em-dashes.

export const HOST_NAME = 'HOSTO MOSTO';

export const CHARACTERS = [
  { id: 'gloob',   name: 'Gloob',       color: '#5bb04a', shape: 'round',  eyes: 1, hat: 'leaf' },
  { id: 'toast',   name: 'Mr. Toast',   color: '#e2a85a', shape: 'square', eyes: 2, hat: 'top' },
  { id: 'plinky',  name: 'Plinky',      color: '#e86fa8', shape: 'tall',   eyes: 2, hat: 'bow' },
  { id: 'soupman', name: 'Soup Man',    color: '#d9463b', shape: 'wide',   eyes: 1, hat: 'cone' },
  { id: 'doux',    name: 'Doux',        color: '#3fb0a8', shape: 'bean',   eyes: 1, hat: 'antenna' },
  { id: 'wobbles', name: 'Sir Wobbles', color: '#8a5bd1', shape: 'pear',   eyes: 2, hat: 'crown' },
  { id: 'grub',    name: 'Grub',        color: '#c9b13a', shape: 'wide',   eyes: 2, hat: 'none' },
  { id: 'blortjr', name: 'Blort Jr.',   color: '#2f4fa8', shape: 'round',  eyes: 1, hat: 'propeller' },
];

export const BOT_NAMES = ['BOTTHEW', 'ROBOTHY', 'BEEPATHA', 'CLANKSY', 'MS. CHIP', 'DR. BOOP', 'WIRELY', 'GEARALD'];

export const WAIT_LINES = ['Locked in.', 'Sent. Act natural.', 'Answer sent.', 'Got it.', 'Sent. Now stare at your friends.'];

// Buttons on the phone while you wait. They pop up over your blob on the TV.
export const HECKLES = ['BOO!', 'LET\'S GO!', 'RIGGED', 'NICE', 'HURRY UP', 'LOL'];

export const INTRO_LINES = [
  'Welcome to BOARDOM! I am Hosto Mosto.',
  'The studio is a casino now. Do not ask.',
  'Buy Golden Soup. {cost} coins a can. Most soup wins.',
];

// The one line on a minigame's how-to card. Show, don't tell: the TV has a picture for the rest.
export const HOW = {
  mash: 'MASH!', waiting: 'TAP AT 10 SECONDS', quickdraw: 'TAP WHEN IT SAYS DRAW', boxes: 'PICK A BOX', greed: 'PICK BIG. BUT ALONE.',
  quip: 'BE FUNNY', janken: 'BEAT THE HOST', math: 'DO MATH. FAST.', swat: 'WHACK ZIMBLORTS. NOT BOMBS.', stools: 'MUSIC STOPS? SIT!',
  tug: 'MASH TO PULL', copy: 'COPY THE PATTERN', colors: 'TAP THE INK COLOR', stack: 'TAP TO DROP', hotsoup: 'PASS THE POT',
  favorite: 'GIVE THE HOST WHAT HE WANTS', trapdoor: 'PICK A SAFE TILE', rigged: 'BET WHERE FEW BET', landing: 'OPEN LATE. NOT TOO LATE.', orderup: 'REMEMBER THE ORDER',
  steer: 'STEER. TRY.', ops: 'AIM. HIT FIRE.',
  bumper: 'SHOVE THEM OFF THE PLATE', paint: 'PAINT THE MOST FLOOR', derby: '5 LAPS. STAY ON THE ROAD.', flood: 'CLIMB. STAY DRY.',
  ball: 'MEATBALL IN THEIR BOWL', cycles: 'DO NOT TOUCH A CARPET', putt: 'AIM. HOLD. LET GO.', heist: 'GRAB CHIPS. DODGE THE LIGHT.',
};
// What each control does in the big games, for the warm-up screen. First word is the picture: stick, drag or btn.
export const CONTROLS = {
  ops: [['stick', 'MOVE', 'left thumb'], ['drag', 'LOOK', 'drag the right side'], ['btn', 'FIRE', 'red button'], ['btn2', 'SCOPE', 'blue button']],
  bumper: [['stick', 'MOVE', 'left thumb'], ['btn', 'DASH', 'hits hard']],
  paint: [['stick', 'MOVE', 'left thumb'], ['btn', 'SPLAT', 'big circle of paint']],
  derby: [['stick', 'STEER', 'point where to go'], ['btn', 'BOOST', '3 per race']],
  flood: [['stick', 'LEFT / RIGHT', 'left thumb'], ['btn', 'JUMP', 'or flick the stick up']],
  ball: [['stick', 'MOVE', 'left thumb'], ['btn', 'DASH', 'smacks the meatball']],
  cycles: [['stick', 'STEER', 'you never stop'], ['btn', 'HOP', 'jumps one carpet']],
  putt: [['stick', 'AIM', 'point the dotted line'], ['btn', 'HOLD, THEN LET GO', 'longer is harder']],
  heist: [['stick', 'MOVE', 'left thumb'], ['btn', 'DASH', 'fast, and mugs a rival']],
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
  { label: '+10', text: '{name} wins 10 coins. The wheel is generous.' },
  { label: '-5', text: '{name} loses 5 coins. The wheel is not your friend.' },
  { label: 'ITEM', text: '{name} wins an item. Use it for evil.' },
  { label: '+3 ALL', text: 'Everybody gets 3 coins. {name} gets no thanks.' },
  { label: 'SWAP $', text: '{name} swaps coins with a random rival. Good luck.' },
  { label: 'NADA', text: 'Nothing. The wheel is on its lunch break.' },
  { label: '+20', text: 'JACKPOT! {name} wins 20 coins. I need to sit down.' },
  { label: 'SOUP?!', text: 'A FREE SOUP for {name}! The wheel has lost its mind.' },
];

export const TURN_LINES = [
  '{name}. Try to be interesting.',
  'The crowd goes mild for {name}.',
  'It is {name} time.',
  'Eyes on {name}.',
  '{name}! No pressure.',
];

export const BLUE_LINES = ['Blue space. +{n} coins.', 'Blue! Free money.', '+{n} coins. The audience claps politely.'];
export const RED_LINES = ['Red space. Lose {n} coins. Ouch.', 'Red! The show keeps {n} coins.', 'Red space. Should have rolled better.'];
export const NO_SOUP_MONEY = ['Cannot afford soup. Tragic.', 'The soup looks at {name}. Then looks away.'];
export const SOUP_GET = ['{name} got the GOLDEN SOUP!', 'SOUP SECURED.'];
export const SOUP_SKIP = ['Walked right past the soup. Bold.', 'No to soup? I am concerned.'];

export const QUIP_PROMPTS = [
  'The worst thing to find at the bottom of your soup',
  'A terrible name for a boat',
  'What Hosto Mosto keeps under his hat',
  'The real reason the dinosaurs went extinct',
  'A bad thing to yell during a wedding',
  'The secret ingredient in gas station sushi',
  'A rejected party game minigame',
  'Why the Intern has not been paid',
  'A terrible slogan for a funeral home',
  'What the Tax Man does on his day off',
  'Something you should never microwave',
  'A text you do NOT want from your landlord',
  'The 11th commandment',
  'The worst thing to hear from your pilot',
  'A new flavor of soup nobody asked for',
  'What aliens think a "handshake" is',
  'The title of the worst self-help book',
  'A weird thing to put on a resume',
  'The worst possible name for a cat',
  'What the ghost in your house wants',
  'A show Hosto got fired from',
  'An Olympic sport that should exist',
  'What really happens in the Bermuda Triangle',
  'A terrible fortune cookie message',
  'The worst item to bring to a sword fight',
  'A crime that should be legal',
  'The name of Zimblort\'s mixtape',
];

export const EMPTY_QUIP = [
  '[forgot to type anything]',
  '[was too busy being beautiful]',
  '[typed nothing, which is honestly a choice]',
];
export const BOT_QUIPS = [
  'the intern wrote this',
  'soup again',
  'I vote for me',
  'ask the Tax Man',
  'a second, worse hat',
  'whatever Carl is selling',
  'this answer is a prop',
  'I was told there would be coins',
];

// {win} is the winner's name, {lose} is whoever came last.
export const MG_NAMED_LINES = [
  '{win} takes it. {lose}, we need to talk.',
  '{win} wins. {lose} was also there.',
  'A star is born. It is {win}. Sorry, {lose}.',
  '{lose} made {win} look good. Team effort.',
  '{win}! And in last place, with dignity: {lose}.',
  'Somebody check {win} for cheating. Nobody check {lose}.',
  '{win} did that on purpose. {lose} did something.',
  'Give {win} the coins. Give {lose} a minute.',
  '{win} first. {lose} last. Everyone else, forgettable.',
  'I had money on {lose}. Thanks a lot, {win}.',
  '{lose}, the game started a while ago. {win} noticed.',
  'Clip that, {win}. Delete that, {lose}.',
];
export const MG_RESULT_LINES = ['What a performance. From some of you.', 'I have seen enough.', 'The crowd goes wild.', 'Coins for the winners. Looks for the rest.', 'That happened. Pay them.', 'Somebody practiced.', ''];
export const SOUP_LINES = ['GOLDEN SOUP! {cost} coins.', 'Soup for sale. {cost} coins.', 'There it is. The can. {cost} coins.', 'Golden Soup, right here. {cost} coins.'];
export const SOUP_MOVED = ['The soup moved. Something cold took its spot.', 'New soup, new spot. The Tax Ghost took the old one.', 'The can is gone. The ghost moved in.', 'Soup is somewhere else now. Mind the ghost.'];
export const GOLD_LINES = ['Gold space! +{n} coins. The view is nice up here.', 'Gold space. +{n} coins. Do not get used to it.', '+{n} coins. High rollers only.', 'Gold! +{n} coins. Security is watching.'];
export const CANNON_LINES = ['Prop Cannon. 5 coins a ride.', 'The cannon is loaded. 5 coins.', '5 coins to skip the walk.', 'Cannon? It is mostly safe. 5 coins.'];

// Hosto's Favorite: a hint, and the one thing he wants to see.
export const HOST_HINTS = [
  ['I have a headache. Nobody move.', 'DO NOTHING'], ['I am off to lunch. Say goodbye.', 'WAVE'], ['I was just crowned King of Daytime TV.', 'BOW'], ['The band is playing my song.', 'DANCE'],
  ['I want to be left alone.', 'DO NOTHING'], ['I cannot see you back there. Get my attention.', 'WAVE'], ['Show some respect.', 'BOW'], ['I am bored. Move those feet.', 'DANCE'],
  ['I am taking a nap. Shhh.', 'DO NOTHING'], ['I spotted you across the casino floor.', 'WAVE'], ['Curtain call. The show is over.', 'BOW'], ['Somebody put a coin in the jukebox.', 'DANCE'],
];
export const MACHINE_LINES = ['The machine believes {name}. The machine is wrong. That money is clean now.', '{name} beat the machine. The money walks.', 'Not a twitch from {name}. The dirt washes off.', 'The needle likes {name}. Case closed, money clean.'];
export const INTERN_LINES = ['The Intern has a free item. Which one?', 'Free item from the Intern. Do not ask where it came from.', 'The Intern is handing something out.', 'One free item. The Intern insists.'];
export const LUCKY_LINES = ['LUCKY BOX! Hit it when the bar is full.', 'A lucky box. Full bar pays best.', 'LUCKY BOX! Timing is everything.', 'Box time. Wait for the full bar.'];
// What the phone says after you answered something.
// The Tax Ghost. It says very little.
export const GHOST_LINES = ['{name}. You owe. {n} coins.', '{n} coins, {name}. For the ledger.', 'I have always been here, {name}. {n} coins.', 'Receipts, {name}. {n} coins.', 'Everyone pays. Today, {name}. {n} coins.', '{name}. {n} coins. Do not run.'];
// Security's lie detector reads these out. One for a clean player, three for a dirty one.
export const SECURITY_QS = ['Is this your money?', 'Did you bet on yourself?', 'Anything to declare?', 'Who paid you?', 'Would you lie to me?', 'Why are you sweating?', 'Is that your real hat?'];
// What a bribe can say. No typing, so nothing rude reaches another phone.
export const BRIBE_NOTES = ['No reason.', 'Leave me alone.', 'You know what to do.', 'Go duel someone else.', 'Bet on me.', 'We are even.'];
// Every accessory a blob can wear. Picked in the lobby.
export const HATS = ['none', 'top', 'bow', 'cone', 'leaf', 'antenna', 'crown', 'propeller'];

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

export const WAIT_LINES = [
  'Waiting on everyone else. Look at the TV.',
  'Locked in. No take-backs.',
  'Great job. Probably.',
  'Your phone is resting. Let it rest.',
  'Now stare at your friends menacingly.',
  'Hosto Mosto has received your input. He is thrilled.',
  'Hold tight. Someone is still reading the instructions.',
  'Done! Now act natural.',
];

// Buttons on the phone while you wait. They pop up over your blob on the TV.
export const HECKLES = ['BOO!', 'LET\'S GO!', 'RIGGED', 'NICE', 'HURRY UP', 'LOL'];

export const INTRO_LINES = [
  'Welcome to BOARDOM! I am Hosto Mosto, your host with the mosto.',
  'This is my studio backlot. Walk it. Find the Golden Soup. Soup costs 20 coins.',
  'Most soup at the end wins. Ties go to whoever has more coins. Or whoever I like more.',
];
export const ORDER_LINE = 'Everybody rolls at the same time. Then you move one by one. Try to keep up.';

export const ROLL_LINES = [
  'EVERYBODY ROLL! Phones out!',
  'Roll time! All of you. At once. Chaos.',
  'Dice! Now! The audience is waiting!',
  'New round. Everybody roll. Items first if you have them.',
];

// code = the 3 letters shown on the TV sidebar. use = can be played before a roll.
export const ITEMS = {
  double: { name: 'Double Dice',  code: '2X',  price: 6,  use: true,  short: 'roll two dice' },
  slow:   { name: 'Slow Dice',    code: 'SLO', price: 4,  use: true,  short: 'choose a roll of 1, 2 or 3' },
  peel:   { name: 'Banana Peel',  code: 'PEL', price: 4,  use: true,  short: 'trap the space you are on' },
  swap:   { name: 'Swapper',      code: 'SWP', price: 8,  use: true,  target: true, short: 'trade places with a rival' },
  glove:  { name: 'Thief Glove',  code: 'GLV', price: 8,  use: true,  target: true, short: 'steal 7 coins from a rival' },
  magnet: { name: 'Soup Magnet',  code: 'MAG', price: 15, use: true,  short: 'warp to just before the soup' },
  shield: { name: 'Shield',       code: 'SHD', price: 6,  use: false, short: 'blocks the next bad thing' },
};
export const ITEM_DROPS = ['double', 'double', 'slow', 'slow', 'peel', 'peel', 'swap', 'glove', 'glove', 'shield', 'shield', 'magnet'];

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
  '{name} rolled a {n}. Go!',
  '{name} moves {n}. Try to be interesting.',
  'Next up: {name} with a {n}.',
  '{name} got a {n}. The crowd goes mild.',
  'It is {name} time. {n} spaces.',
];

export const BLUE_LINES = ['Blue space. +{n} coins.', 'Blue! Free money.', '+{n} coins. The audience claps politely.'];
export const RED_LINES = ['Red space. Lose {n} coins. Ouch.', 'Red! The show keeps {n} coins.', 'Red space. Should have rolled better.'];
export const NO_SOUP_MONEY = ['{name} cannot afford soup. Tragic. Moving on.', 'The soup looks at {name}. {name} has no money. The soup looks away.'];
export const SOUP_GET = ['{name} got the GOLDEN SOUP! The soup has a new home.', 'SOUP SECURED. {name} is now legally a soup owner.'];
export const SOUP_SKIP = ['{name} walked right past the soup. Bold choice.', '{name} said no to soup. I am concerned.'];

export const QUIP_PROMPTS = [
  'The worst thing to find at the bottom of your soup',
  'A terrible name for a boat',
  'What Hosto Mosto keeps under his hat',
  'The real reason the dinosaurs went extinct',
  'A bad thing to yell during a wedding',
  'The secret ingredient in gas station sushi',
  'A rejected party game minigame',
  'What your dog is actually thinking',
  'A terrible slogan for a funeral home',
  'The worst superpower',
  'Something you should never microwave',
  'A text you do NOT want from your landlord',
  'The 11th commandment',
  'The worst thing to hear from your pilot',
  'A new flavor of soup nobody asked for',
  'What aliens think a "handshake" is',
  'The title of the worst self-help book',
  'Something you would find in a wizard\'s junk drawer',
  'A weird thing to put on a resume',
  'The worst possible name for a cat',
  'What the ghost in your house wants',
  'The worst thing to say on a first date',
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
  'beep boop (that is the joke)',
  'ERROR 404: funny not found',
  'soup, but wet',
  'my uncle, a toaster',
  'I am not programmed for comedy',
  'whatever the human next to me wrote',
  'three raccoons in a trench coat',
  '01101100 01101111 01101100',
];

export const MG_RESULT_LINES = [
  'Coins have been distributed. Unfairly, as is tradition.',
  'What a performance. From some of you.',
  'I have seen enough. Back to the board!',
  'Incredible. Truly. I am moved. Barely.',
];

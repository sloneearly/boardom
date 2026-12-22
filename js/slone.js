// SLONE'S FILE.
//
// Everything in here is for Slone and his friends to fill in by hand. Nothing in it was written by the AI
// except the comments and the examples inside the comments.
//
// How it works:
//   - Every slot starts empty. The game runs fine with all of them empty: it uses its built-in lines and
//     stock sounds instead. An empty slot never shows up on screen.
//   - Every slot is marked SLONE-TODO. Fill it in, then delete the mark.
//   - `python3 tools/slone_check.py` lists which slots are still empty and checks that every file you name exists.
//   - SLONE_TODO.md (top of the repo) explains each slot and why it matters.
//
// House rules for text: short, plain, no em-dashes. Your own voice. Inside jokes welcome.
// Names in curly braces are filled in by the game: {name}, {win}, {lose}, {p} (a random player in the room).

// ---------------------------------------------------------------- 1. Open Mic prompts (the write-an-answer game)
// SLONE-TODO: 10 or more prompts written by you and the people you play with.
// House prompts are picked before the built-in ones. {p} becomes the name of somebody in the room.
// Examples (delete them, they are only here to show the shape):
//   'The real reason {p} was late tonight',
//   'What {p} orders at the drive-through',
export const HOUSE_PROMPTS = [
];

// ---------------------------------------------------------------- 2. Names for the bots
// SLONE-TODO: up to 8 names, 12 letters or fewer, ALL CAPS. Friends who could not make it, pets, professors.
// Bots take these names first. With none, bots are named after the show's crew (SEAT FILLER, STAGEHAND...).
export const FRIEND_BOT_NAMES = [
];

// ---------------------------------------------------------------- 3. Hosto Mosto's lines, in your words
// SLONE-TODO: your own lines for the host. Any list can stay empty.
// When a list has lines, Hosto uses one of yours about half the time in that spot.
export const HOSTO = {
  intro: [],     // said once at the start of a show, after "Welcome to BOARDOM!"
  turn: [],      // when a person's turn starts. {name}
  winner: [],    // after a minigame. {win} is the winner, {lose} came last
  lastPlace: [], // when the player whose turn it is has been in last place for a while. {name}
  podium: [],    // on the final results screen. {win} won the whole game
  roast: [],     // the roast replay: the first player out of a minigame, slowed down. {name}. Be mean. It is a party
  // One short thing Hosto says at the very end of every show. A catchphrase. Leave '' for none.
  signoff: '',
};

// ---------------------------------------------------------------- 3b. The people on the casino floor
// Grumbo is yours. The rest of these names are placeholders the AI picked. Type a new one to rename them everywhere.
// SLONE-TODO: rename anyone you like (ALL CAPS, 12 letters or fewer), and give them lines in their own voice.
export const CAST_NAMES = {
  slot: 'GRUMBO',  // the snob who sells the slot machines
  soup: '',        // sells the Golden Soup. Old, small, hairnet, ladle (DOTTIE)
  wheel: '',       // runs the wheel. Beehive hair, gum, takes bribes (BEV)
  sec: '',         // Security. A square with a tiny cap (PAT)
  bank: '',        // the Bank. Green visor, sad about it (LEONARD)
  cannon: '',      // fires the cannon. One eyebrow left (GUNNAR)
  dir: '',         // closes the roads. Beret and megaphone (THE DIRECTOR)
  intern: '',      // hands out free items. Has not slept (THE INTERN)
};
// Their lines. Yours are used about half the time once a list has any. {name} is the player, {n} is a number of coins.
export const CAST_LINES = {
  slot: { open: [], taken: [], sold: [], no: [], broke: [], pay: [], own: [] }, // taken: it is {owner}'s. pay: {name} landed on {owner}'s and paid {n}. own: {name} landed on their own
  soup: { open: [], sold: [], no: [], broke: [] },
  wheel: { open: [], bribe: [], clean: [] },  // bribe: she took {n}. clean: no bribe
  sec: { open: [], badge: [] },   // badge: {name} passed and holds the badge now
  bank: { open: [], empty: [] },  // open: {name} takes the {n} coins. empty: there was nothing
  cannon: { open: [], sold: [], no: [] },
  dir: { open: [], m: [], o: [], twist: [] }, // m: closes High Roller Row. o: closes the Strip. twist: {name} is last and picks the ending
  intern: { open: [] },
};

// ---------------------------------------------------------------- 4. Things to crash into
// SLONE-TODO: places and things from your town for Inebriated Steering ("SLONE hit ...").
// Written so they fit after "hit": 'the water tower', 'a rental scooter'.
export const HOUSE_CRASHES = [
];

// ---------------------------------------------------------------- 4b. Words that are not DRAW
// SLONE-TODO: words Hosto says in Standoff to make people flinch before he says DRAW. ALL CAPS, 12 letters or fewer.
// They work best when they start like DRAW, or when they are a name everyone at the table knows.
// With none, the built-in list is used (DRAPES, DRAWER, DRAGON...). Yours are mixed in with it.
// Examples (delete them): 'DR PEPPER', 'DREW',
export const HOUSE_FAKE_DRAWS = [
];

// ---------------------------------------------------------------- 5. Your recordings
// SLONE-TODO: record these and drop the files into assets/audio/slone/ (MP3, WAV or M4A all work).
// Then list the file names here. Several takes in one slot are picked at random.
// A slot with no files uses the stock sound, so you can do these a few at a time.
// See assets/audio/slone/README.md for what to record and how long each one should be.
export const RECORDINGS = {
  // The crowd: you and your friends in one room, phone on the table.
  crowd_cheer: [],   // everybody cheering, 2 to 3 seconds. Plays on every minigame win and every soup bought
  crowd_clap: [],    // polite clapping, about 2 seconds
  crowd_aww: [],     // a let-down "awww", about 1 second
  crowd_gasp: [],    // a sharp gasp, under 1 second
  crowd_laugh: [],   // a real laugh, 1 to 2 seconds
  // Hosto Mosto's voice: you, or the friend with the best announcer voice.
  hosto_3: [],       // "Three!"
  hosto_2: [],       // "Two!"
  hosto_1: [],       // "One!"
  hosto_go: [],      // "Go!"
  hosto_time: [],    // "Time!" or "Finish!" when a minigame ends
  hosto_winner: [],  // "Winner!" or whatever Hosto would yell
  hosto_congrats: [], // said over the final results
  hosto_minigame: [], // "Minigame!" when the curtain closes
  // Music: a theme that is only BOARDOM's. Hummed, played, anything. It loops.
  theme_title: [],   // one file. Replaces the music of the opening and the main menu
  theme_lobby: [],   // one file. Replaces the lobby music
  theme_end: [],     // one file. Replaces the final results music
};

// ---------------------------------------------------------------- 6. Credits
// These rows show on the WHO MADE THIS screen (TV and phone). A row with '' is left out.
// SLONE-TODO: fill each one in once it is true. Do not fill one in before it is.
export const CREDITS = {
  voices: '',       // e.g. 'Hosto Mosto is voiced by Slone Early.'
  crowd: '',        // e.g. 'The crowd is Slone and whoever was over that night.'
  theme: '',        // e.g. 'Theme hummed by Slone.'
  prompts: '',      // e.g. 'House prompts by the Thursday group.'
  playtesters: '',  // e.g. 'Playtested by: ...'
};

// ---------------------------------------------------------------- 7. Your sketches
// SLONE-TODO: photos or scans of your own drawings (the Hosto sketch, early blobs, board drafts).
// Put the image files in assets/slone/ and list up to 3 file names. They show on the credits screen.
export const SKETCHES = [
];

// Every sound in the game, and which file it plays. All files are in assets/audio. Most come from Kenney's free CC0 packs
// (see assets/audio/CREDITS.md). The ones named boardom_* are BOARDOM's own, built from its theme (dev/music/).
// To swap a sound, change its file names here. The stock file each boardom_ sound replaced is named in the comment beside it.
// Slone's own recordings (the crowd, Hosto's voice, a theme) are listed in slone.js and take over the
// slots named in OWN below as soon as they exist. Stock impact sounds get a little random pitch (r) so no two hits sound stamped.
//   f: files (one is picked at random)   v: volume   r: [low, high] playback speed   also: [[other sound, delay in seconds]]
//   duck: seconds the music steps back for this sound   duckTo: how far (0 = silent, the default; 0.35 = about a third)
export const AUDIO_BASE = new URL('../assets/audio/', import.meta.url).href;
const seq = (name, a, b) => Array.from({ length: b - a + 1 }, (_, i) => name + String(a + i).padStart(3, '0'));

export const SFX = {
  // menus and choices: rising = yes, falling = no, dull = denied
  join: { f: ['confirmation_001'], v: 0.7 },
  pick: { f: ['select_001', 'select_002', 'select_003'], v: 0.6, r: [0.94, 1.06] },
  back: { f: ['back_001'], v: 0.6 },
  denied: { f: ['error_004'], v: 0.6 },
  pop: { f: ['drop_001', 'drop_002', 'drop_003', 'drop_004'], v: 0.6, r: [0.94, 1.06] },
  heckle: { f: ['pluck_001'], v: 0.5 },
  count: { f: ['tick_001'], v: 0.22, r: [1.3, 1.5] },
  tick: { f: ['tick_002'], v: 0.7 },
  // the board
  // BOARDOM's own jingles: each one is a piece of the theme (dev/music/boardom_jingles.ceol)
  turn: { f: ['boardom_turn'], v: 0.9 }, // the first three notes on bells, with no third so it fits over any of the music (was jingles-steel_08)
  round: { f: ['boardom_round'], v: 1.35, duck: 1.4, duckTo: 0.35 }, // the second half of the first bar, on brass (was jingles-steel_00)
  rattle: { f: ['dice-shake-1', 'dice-shake-2', 'dice-shake-3'], v: 0.9 },
  thunk: { f: ['dice-throw-1', 'dice-throw-2', 'dice-throw-3'], v: 1, also: [['wood', 0]] },
  wood: { f: ['impactwood_heavy_000'], v: 0.6 },
  dice: { f: ['confirmation_002'], v: 0.55 },
  step: { f: seq('footstep_wood_', 0, 4), v: 0.4, r: [0.9, 1.15] },
  hop: { f: ['phasejump1', 'phasejump2'], v: 0.3 },
  land: { f: seq('impactsoft_medium_', 0, 2), v: 0.9, r: [0.94, 1.06] },
  coin: { f: ['chips-collide-1', 'chips-collide-2', 'chips-stack-1'], v: 0.9, also: [['coins', 0.05]] },
  coins: { f: ['handlecoins2'], v: 0.5 },
  bad: { f: ['boardom_bad'], v: 0.55, also: [['thud', 0]] }, // the tune's last slide, backwards (was jingles-pizzicato_14)
  thud: { f: ['impactpunch_medium_000', 'impactpunch_medium_001'], v: 0.7, r: [0.94, 1.06] },
  sad: { f: ['boardom_sad'], v: 1.15, duck: 1.8, duckTo: 0.35 }, // the fall from the high note, in minor, on a muted trumpet (was jingles-steel_10)
  soup: { f: ['boardom_soup'], v: 1.4, duck: 1.2, duckTo: 0.35, also: [['sparkle', 0.1], ['coins', 0.3]] }, // up the chord to the slide (was jingles-retro_11)
  sparkle: { f: ['powerup7', 'powerup2'], v: 0.35 },
  event: { f: ['boardom_event'], v: 0.65, also: [['question', 0]] }, // three notes that stop on the seventh, like a question (was jingles-pizzicato_06)
  question: { f: ['question_001', 'question_002', 'question_003'], v: 0.45 },
  frenzy: { f: ['boardom_frenzy'], v: 0.7, duck: 2.0, duckTo: 0.35, also: [['say_hurry', 0.7]] }, // the first three notes climbing by half steps (was jingles-saxophone_06)
  zap: { f: ['zap1'], v: 0.45 },
  // the Tax Ghost: ordinary sounds played far too slowly
  ghost: { f: ['lowdown'], v: 0.9, r: [0.42, 0.46], also: [['ghostb', 0], ['ghostc', 0.25]] },
  ghostb: { f: ['bong_001'], v: 0.9, r: [0.28, 0.3] },
  ghostc: { f: ['question_004'], v: 0.5, r: [0.3, 0.34] },
  haunt: { f: ['woosh7'], v: 0.45, r: [0.4, 0.5] },
  bomb: { f: seq('explosioncrunch_', 0, 2), v: 1, r: [0.94, 1.06] },
  // show business
  whoosh: { f: ['woosh2', 'woosh3', 'woosh8'], v: 0.7, r: [0.94, 1.06] },
  swish: { f: ['woosh1', 'woosh4', 'woosh5', 'woosh6'], v: 0.6, r: [0.94, 1.06] },
  curtain: { f: ['cloth1'], v: 1, also: [['cloth', 0.15], ['longwoosh', 0]] },
  cloth: { f: ['cloth2', 'cloth3', 'cloth4'], v: 0.9, r: [0.94, 1.06] },
  longwoosh: { f: ['woosh7'], v: 0.5 },
  slam: { f: seq('impactpunch_heavy_', 0, 2), v: 1, r: [0.94, 1.06], also: [['plate', 0]] },
  plate: { f: ['impactplate_heavy_000'], v: 0.45 },
  roll: { f: seq('impactgeneric_light_', 0, 4), v: 0.5, r: [0.9, 1.1] },
  bell: { f: ['impactbell_heavy_000'], v: 0.5 },
  mgstart: { f: ['boardom_mgstart'], v: 0.9, duck: 1.6, duckTo: 0.35 }, // the first bar of the theme jumping to the high note (was jingles-saxophone_01)
  n3: { f: ['vo_3'], v: 1, also: [['tick', 0]] }, n2: { f: ['vo_2'], v: 1, also: [['tick', 0]] }, n1: { f: ['vo_1'], v: 1, also: [['tick', 0]] },
  go: { f: ['vo_go'], v: 1, also: [['bell', 0]] },
  whistle: { f: ['vof_time'], v: 1, also: [['bell2', 0]] },
  bell2: { f: ['impactbell_heavy_001'], v: 0.55 },
  fanfare: { f: ['boardom_fanfare'], v: 1.4, duck: 1.2, duckTo: 0.35, also: [['say_winner', 0.4]] }, // the slide, then up to the high note (was jingles-steel_13)
  // BOARDOM's own winner sting (the first phrase of the theme, in major). duck = seconds the music steps aside for it.
  sting: { f: ['boardom_sting'], v: 0.9, duck: 3.9, also: [['say_winner', 0.4]] },
  win: { f: ['boardom_win'], v: 1.4, duck: 2.2, duckTo: 0.35, also: [['say_congrats', 0.6]] }, // the second bar of the theme, an octave up (was jingles-retro_16 with jhit)
  jhit: { f: ['jingles-hit_02'], v: 0.7 },
  say_hurry: { f: ['vo_hurry_up'], v: 1 }, say_winner: { f: ['vof_winner'], v: 1 }, say_congrats: { f: ['vo_congratulations'], v: 1 },
  say_tie: { f: ['vo_its_a_tie'], v: 1 }, say_final: { f: ['vo_final_round'], v: 1 }, say_ready: { f: ['vo_ready'], v: 1 },
  // minigames
  draw: { f: ['laserretro_000'], v: 0.8, also: [['smash', 0]] },
  smash: { f: ['impactglass_heavy_000'], v: 0.7, r: [0.94, 1.06] },
  note: { f: ['glass_001', 'glass_002', 'glass_003', 'glass_004', 'glass_005'], v: 0.5 },
  pad0: { f: ['bong_001'], v: 0.8, r: [0.75, 0.75] }, pad1: { f: ['bong_001'], v: 0.8, r: [0.94, 0.94] }, pad2: { f: ['bong_001'], v: 0.8, r: [1.12, 1.12] }, pad3: { f: ['bong_001'], v: 0.8, r: [1.41, 1.41] },
  honk: { f: ['twotone1'], v: 0.45 },
  crash: { f: ['explosioncrunch_003'], v: 0.9, also: [['smash', 0]] },
  gulp: { f: ['drip1', 'drip2', 'drip3'], v: 1 },
  // Blob Ops
  shoot: { f: seq('lasersmall_', 0, 2), v: 0.4, r: [0.9, 1.1] },
  hit: { f: ['impactpunch_medium_000', 'impactpunch_medium_001'], v: 0.6, r: [0.94, 1.06] },
  frag: { f: ['explosioncrunch_004'], v: 0.6 },
  boom: { f: ['explosioncrunch_003', 'explosioncrunch_004'], v: 0.55, r: [0.9, 1.12] }, // a firework going off in Pyrotechnics: no flash, there are too many of them
  // Blob Ops used to open with a fighting-game announcer ("DEATHMATCH", "MULTI KILL"). Wrong show. It is a bell and a zap now.
  opsstart: { f: ['impactbell_heavy_001'], v: 0.8, also: [['zap', 0.12]] },
  multi: { f: ['powerup7'], v: 0.6, also: [['sparkle', 0.1]] },
  respawn: { f: ['phaserup1'], v: 0.35 },
  // the crowd is built from many tiny claps
  clap: { f: [...seq('impactgeneric_light_', 0, 4), ...seq('footstep_concrete_', 0, 2)], v: 0.22, r: [0.8, 1.5] },
  aww: { f: ['lowdown'], v: 0.5 },
  gasp: { f: ['question_004'], v: 0.6 },
  laugh: { f: ['pepsound1', 'pepsound2', 'pepsound3', 'pepsound4', 'pepsound5'], v: 0.3, r: [0.9, 1.3] },
};

// Talking noises: one short sample per letter, pitched up and down a scale. base = how deep the voice is.
export const VOICES = {
  hosto: { f: 'pluck_002', base: 0.55, v: 0.6 },
  zim: { f: 'pepsound3', base: 1.5, v: 0.3 },
  carl: { f: 'drop_002', base: 0.8, v: 0.6 },
  tax: { f: 'bong_001', base: 0.5, v: 0.6 },
};
export const PLAYER_VOICES = ['pluck_001', 'drop_003', 'select_005', 'pepsound1'];

export const MUSIC = {
  // BOARDOM's own music (assets/audio/music/boardom_*.mp3, sources and notes in dev/music/). Every track is the same two-bar tune in a new costume.
  // The stock tracks they replaced are still in the folder: put the old name back to switch.
  title: 'boardom_theme', // the opening and the main menu (was swinging_pants)
  lobby: 'boardom_theme', // was wacky_waiting. Same file as the title, so it carries on without a restart
  board: 'boardom_board', // was mishief_stroll
  frenzy: 'boardom_final', // the last turns (was mission_plausible)
  backroom: 'boardom_backroom', // Security's lie detector
  results: 'boardom_results', // the tally after a minigame and the awards: the tune as a cha-cha (was cheerful_annoyance)
  end: 'boardom_end', // the final scores: the tune as a music-box waltz (was night_at_the_beach)
  // The minigames: five songs, picked by the feel of the game (tune in scenes.js). They replaced fifteen Kenney loops:
  // polka_train, italian_mom, farm_frolics, swinging_pants, drumming_sticks, retro_reggae, time_driving, alpha_dance,
  // retro_mystic, infinite_descent, space_cadet, german_virtue, flowing_rocks, retro_comedy and retro_beat, all still in the folder.
  show: 'boardom_showtime', // the quick party games: a galop in D, tuba and honky-tonk piano
  sly: 'boardom_undertable', // bluffing, greed, heists and duels: spy lounge in D minor, clarinet and brushes
  action: 'boardom_mayhem', // the brawls and shooters: gallop rock in D minor that bursts into D Lydian
  drive: 'boardom_joyride', // the driving games: road rock in D on a harmonica that swerves up to E flat and back
  spooky: 'boardom_basement', // the dungeon games: a skeleton jig in 6/8, the theme played backwards on a xylophone
};
// The true length of each loop in seconds, from the original files. The player loops over exactly this much,
// so the beat never skips at the seam. A new track without an entry here falls back to trimming silence.
export const MUSIC_LEN = {
  alpha_dance: 14.78143, cheerful_annoyance: 12, drumming_sticks: 14.75, farm_frolics: 10.67, italian_mom: 29.54, mishief_stroll: 31.84, mission_plausible: 10.5,
  night_at_the_beach: 10.75, polka_train: 16.03, retro_reggae: 7.97396, swinging_pants: 24.21, time_driving: 8.04, wacky_waiting: 12,
  retro_mystic: 47.98438, retro_comedy: 5.97621, retro_beat: 15.35, infinite_descent: 12, space_cadet: 24.16, german_virtue: 8, flowing_rocks: 30.75,
  boardom_theme: 58.18181, boardom_board: 70.81483, boardom_backroom: 71.96399, boardom_final: 54.85714, boardom_results: 33.1034, boardom_end: 43.2,
  boardom_showtime: 37.89469, boardom_undertable: 57.36, boardom_mayhem: 48, boardom_joyride: 48.69556, boardom_basement: 41.73905,
};
// These pick up where they left off when they come back, so the first bars are not the most-heard music in the game.
export const MUSIC_RESUME = ['board'];

// The few sounds a phone plays (kept small so they load fast on mobile data).
export const PHONE = {
  tap: 'click1', ok: 'confirmation_001', no: 'error_003', turn: 'boardom_turn_phone', rattle: 'dice-shake-2', land: 'die-throw-1',
  coin: 'handlecoins2', lose: 'error_006', shout: 'pluck_001', shoot: 'lasersmall_001', hurt: 'impactpunch_medium_000', frag: 'powerup2',
  crash: 'explosioncrunch_003', respawn: 'phaserup1', youwin: 'vo_you_win', youlose: 'vo_you_lose', squeak: 'twotone1',
};

// Which of Slone's recording slots (slone.js, RECORDINGS) replaces which stock sound.
// A slot with no files changes nothing. The bells and ticks that go with a sound still play.
export const OWN = {
  sfx: { n3: 'hosto_3', n2: 'hosto_2', n1: 'hosto_1', go: 'hosto_go', whistle: 'hosto_time', say_winner: 'hosto_winner', say_congrats: 'hosto_congrats', laugh: 'crowd_laugh' },
  add: { mgstart: 'hosto_minigame' },                 // played on top of the stock sound, not in place of it
  crowd: { cheer: 'crowd_cheer', clap: 'crowd_clap', aww: 'crowd_aww', gasp: 'crowd_gasp', laugh: 'crowd_laugh' },
  music: { title: 'theme_title', lobby: 'theme_lobby', end: 'theme_end' },
};

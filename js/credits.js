// Who made what. One list, shown on the TV (press I) and on every phone (WHO MADE THIS).
// Keep every line exactly true. If something changes (a new recording, a hand-drawn picture), change the line.
// Slone's own rows come from slone.js and only show once he has filled them in.
import { CREDITS } from './slone.js?v=12091655';

const mine = [
  [CREDITS.voices, 'VOICES'], [CREDITS.crowd, 'THE CROWD'], [CREDITS.theme, 'THEME'], [CREDITS.prompts, 'HOUSE PROMPTS'], [CREDITS.playtesters, 'PLAYTESTERS'],
].filter(([text]) => typeof text === 'string' && text.trim()).map(([text, head]) => [head, text.trim()]);

export const CREDIT_ROWS = [
  ['GAME DESIGN AND DIRECTION', 'Slone Early: the idea, the host, the look, which games exist, what got cut, and how it should feel.'],
  ['CHARACTERS', "Hosto Mosto comes from Slone's own sketch. Zimblort is Slone's own character, from his pixel art. Both were redrawn in code for this game."],
  ['CODE, DRAWINGS, MOST OF THE WORDS', 'Written by an AI (Claude, by Anthropic) from Slone\'s direction and playtest notes. Every picture in the game is drawn by code, live. None of it is a generated image.'],
  ...mine,
  ['ORIGINAL MUSIC', "The theme, the board, Back Room, last-turns, results and end music, the winner sting and the jingles: written by an AI (Claude) in Bosca Ceoil Blue on Slone's computer, at his direction. One tune in many costumes. Synth sounds, no samples."],
  ['SOUND AND MUSIC', mine.some(([h]) => h === 'VOICES' || h === 'THE CROWD' || h === 'THEME') ? 'Everything else you hear is a recording by Kenney (kenney.nl), public domain. None of it is generated.' : 'Everything else you hear is a recording by Kenney (kenney.nl), public domain. None of it is generated. The crowd is built from small impact sounds.'],
  ['FONT', 'VCR OSD Mono by Riciery Leal.'],
  ['PHONE CONNECTION', 'PeerJS (MIT license).'],
  ['OWES A LOT TO', 'Mario Party, Wii Party and the Jackbox Party Packs. The write-and-vote game is the Quiplash idea.'],
];
// One line for the lobby and the end screen.
export const CREDIT_LINE = 'Designed and directed by Slone Early. Code, drawings and most words by an AI.';

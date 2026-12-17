// How the fifth batch of big minigames looks on the TV. One file per game: see biggames5.js.
import { RALLYDRAW } from './tv_rally.js?v=12171656';
import { SWORDDRAW } from './tv_swords.js?v=12171656';
import { FIXDRAW } from './tv_fix.js?v=12171656';
import { MARKETDRAW } from './tv_market.js?v=12171656';
import { ALLEYDRAW } from './tv_alley.js?v=12171656';
// These paint the whole screen and put up their own name board, so the usual title and time bar stay off.
import { DRAW6A } from './tv_batch6a.js?v=12171656';
import { DRAW6B } from './tv_batch6b.js?v=12171656';
import { DRAW7A } from './tv_batch7a.js?v=12171656';
export const BIGDRAW5 = { ...RALLYDRAW, ...SWORDDRAW, ...FIXDRAW, ...MARKETDRAW, ...ALLEYDRAW, ...DRAW6A, ...DRAW6B, ...DRAW7A };
export const OWN_STAGE = new Set(Object.keys(BIGDRAW5));

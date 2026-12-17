// How the fifth batch of big minigames looks on the TV. One file per game: see biggames5.js.
import { RALLYDRAW } from './tv_rally.js?v=12171110';
import { SWORDDRAW } from './tv_swords.js?v=12171110';
import { FIXDRAW } from './tv_fix.js?v=12171110';
import { MARKETDRAW } from './tv_market.js?v=12171110';
import { ALLEYDRAW } from './tv_alley.js?v=12171110';
// These paint the whole screen and put up their own name board, so the usual title and time bar stay off.
export const BIGDRAW5 = { ...RALLYDRAW, ...SWORDDRAW, ...FIXDRAW, ...MARKETDRAW, ...ALLEYDRAW };
export const OWN_STAGE = new Set(Object.keys(BIGDRAW5));

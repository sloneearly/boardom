// How the fifth batch of big minigames looks on the TV. One file per game: see biggames5.js.
import { RALLYDRAW } from './tv_rally.js?v=12221800';
import { SWORDDRAW } from './tv_swords.js?v=12221800';
import { FIXDRAW } from './tv_fix.js?v=12221800';
import { MARKETDRAW } from './tv_market.js?v=12221800';
import { ALLEYDRAW } from './tv_alley.js?v=12221800';
// These paint the whole screen and put up their own name board, so the usual title and time bar stay off.
import { DRAW6A } from './tv_batch6a.js?v=12221800';
import { DRAW6B } from './tv_batch6b.js?v=12221800';
import { DRAW7A } from './tv_batch7a.js?v=12221800';
import { DRAW7B } from './tv_batch7b.js?v=12221800';
import { DRAW8A } from './tv_batch8a.js?v=12221800';
import { DRAW8B } from './tv_batch8b.js?v=12221800';
import { DRAW8C } from './tv_batch8c.js?v=12221800';
import { DRAW9A } from './tv_batch9a.js?v=12221800';
import { DRAW10 } from './tv_batch10.js?v=12221800';
import { DRAW11 } from './tv_batch11.js?v=12221800';
export const BIGDRAW5 = { ...RALLYDRAW, ...SWORDDRAW, ...FIXDRAW, ...MARKETDRAW, ...ALLEYDRAW, ...DRAW6A, ...DRAW6B, ...DRAW7A, ...DRAW7B, ...DRAW8A, ...DRAW8B, ...DRAW8C, ...DRAW9A, ...DRAW10, ...DRAW11 };
export const OWN_STAGE = new Set(Object.keys(BIGDRAW5));

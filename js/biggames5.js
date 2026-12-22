// BOARDOM big minigames, fifth batch on. Each of these has its own files: the rules, and how the TV draws it.
//   RALLY (rally.js, tv_rally.js)     tennis in the Backlot. A duel, and doubles when four play
//   PROP SWORD DUEL (swords.js, tv_swords.js, sword_view.js)   fencing in three lines. A duel, or a bracket with bets
import { RALLY_GAMES } from './rally.js?v=12212125';
//   THE FIX IS IN (fix.js, tv_fix.js)   a horse race with secret orders, on the first-person racer
import { SWORD_GAMES } from './swords.js?v=12212125';
//   BLACK MARKET (market.js, tv_market.js, market_art.js)   trade blind for nine of a kind and ring the bell
import { FIX_GAMES } from './fix.js?v=12212125';
//   BLOB ALLEY (alley.js, tv_alley.js, alley_view.js)   one bowls, the rest are pins that can waddle and hop
import { MARKET_GAMES } from './market.js?v=12212125';
import { ALLEY_GAMES } from './alley.js?v=12212125';
// Production batch 2 (batch6a.js, tv_batch6a.js): PAPARAZZI, RUNAWAY TRAM, HOSTO'S TURNTABLE
import { BATCH6A } from './batch6a.js?v=12212125';
// (batch6b.js, tv_batch6b.js): PIE FIGHT, SOUP STORM, DEMOLITION DERBY
import { BATCH6B } from './batch6b.js?v=12212125';
// Production batch 3 (batch7a.js, tv_batch7a.js): DEADLY QUIZ SHOW, MECHA ZIMBLORT, MOON LANDING TAKE 3
import { BATCH7A } from './batch7a.js?v=12212125';
// second half (batch7b.js, tv_batch7b.js): CATERING CHAOS, DOGFIGHT OVER THE LOT, HOUSE BAND
import { BATCH7B } from './batch7b.js?v=12212125';
// Production batch 4, the touch games (batch8a.js, tv_batch8a.js, phone_apps.js): SAFECRACKER, MAKEUP DEPARTMENT, CLIMB THE BILLBOARD
import { BATCH8A } from './batch8a.js?v=12212125';
// second half (batch8b.js, tv_batch8b.js, phone_apps2.js): CATCH OF THE DAY, LIVE ON AIR
import { BATCH8B } from './batch8b.js?v=12212125';
// third part (batch8c.js, crash_sim.js, tv_batch8c.js): CRASH TEST BLOBS
import { BATCH8C } from './batch8c.js?v=12212125';
// Production batch 5 (batch9a.js, tv_batch9a.js, phone_apps3.js): THE HIT, STUDIO TOUR SHOOTOUT
import { BATCH9A } from './batch9a.js?v=12212125';
// Production batch 7 (batch10.js, tv_batch10.js): OFFICE CHAIR DOWNHILL, GETAWAY
import { BATCH10 } from './batch10.js?v=12212125';
import { BATCH11 } from './batch11.js?v=12212125';
export const BIG5 = [...RALLY_GAMES, ...SWORD_GAMES, ...FIX_GAMES, ...MARKET_GAMES, ...ALLEY_GAMES, ...BATCH6A, ...BATCH6B, ...BATCH7A, ...BATCH7B, ...BATCH8A, ...BATCH8B, ...BATCH8C, ...BATCH9A, ...BATCH10, ...BATCH11];

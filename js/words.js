// The word filter for anything players type that ends up on the TV: names, shouts, Quip Soup answers.
// Levels: 'open' = no filter, 'mod' = hateful words blocked, 'strict' = hateful words and swearing blocked.
// The lists are stored scrambled (rot13) so the repo is not a page of slurs. Add to them the same way.
const un = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
const squeeze = (s) => s.replace(/(.)\1+/g, '$1');
const list = (s) => s.split(' ').map((w) => squeeze(un(w)));
// matched anywhere inside what was typed
const HATE_IN = list('avttre avttn snttbg sntt ergneq genaal xvxr puvax jrgonpx anmv uvgyre encvfg');
const RUDE_IN = list('shpx fuvg ovgpu phag nffubyr chffl cravf intvan juber fyhg onfgneq cbea');
// matched only as a whole word, because they hide inside innocent ones
const HATE_WORD = list('fcvp pbba qlxr tbbx encr xlf snt');
const RUDE_WORD = list('nff qvpx pbpx qnza cvff penc gvgf frk phz jnax gjng');
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };

export function blocked(text, level = 'mod') {
  if (level === 'open' || !text) return false;
  const plain = String(text).toLowerCase().replace(/[013457@$]/g, (c) => LEET[c]);
  const words = plain.split(/[^a-z]+/).filter(Boolean).map(squeeze), joined = squeeze(plain.replace(/[^a-z]/g, ''));
  const hit = (ins, whole) => ins.some((w) => joined.includes(w)) || whole.some((w) => words.includes(w) || joined === w);
  return hit(HATE_IN, HATE_WORD) || (level === 'strict' && hit(RUDE_IN, RUDE_WORD));
}

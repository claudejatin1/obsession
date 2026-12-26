import { Rng } from '../rng.js';
import { buildCinema } from './cinema.js';
import { buildArchive } from './archive.js';
import { buildStreets } from './streets.js';
import { buildHouse } from './house.js';
import { buildNegative } from './negative.js';
import { buildLantern, buildCrimson, buildCamp } from './films.js';

export const LEVELS = {
  cinema: { name: 'The Eclipse Cinema', build: buildCinema }, archive: { name: 'The Film Archive', build: buildArchive },
  streets: { name: 'Blackwood', build: buildStreets }, house: { name: 'The Director\'s House', build: buildHouse }, negative: { name: 'The Negative', build: buildNegative },
  lantern: { name: 'Das letzte Licht (1922)', build: buildLantern }, crimson: { name: 'Crimson Sleep (1971)', build: buildCrimson }, camp: { name: 'Camp Hollow (1984)', build: buildCamp },
};
// The Eclipse exists in three states: the first night, the re-dressed set of chapter 5, and the final screening.
export const variantOf = (id, chapter) => (id !== 'cinema' ? 0 : chapter >= 7 ? 7 : chapter >= 5 ? 5 : 0);
// Same id + seed + variant always yields the same level on every machine.
export const buildLevel = (id, seed, chapter) => { const v = variantOf(id, chapter); return LEVELS[id].build({ rng: new Rng(`${seed}:${id}:${v}`), chapter: v }); };

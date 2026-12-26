import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './bot.js';
import { SCARES } from '../shared/constants.js';

// Runs only the jumpscare clock, so nothing else in the building can interfere with the timing.
function run(s, p, seconds) {
  const seen = [], emit = s.emit; s.emit = function (e, to) { if (e.e === 'jump') seen.push({ k: e.k, to, at: s.time }); return emit.apply(this, arguments); };
  for (let i = 0; i < seconds * 2; i++) { s.time += 0.5; s.director.jump(p, 0.5); } s.emit = emit; return seen;
}
const game = (o = {}) => { const s = newGame({ seed: 'jump', chapter: 1, ...o }), p = s.addPlayer('a', { name: 'a', key: 'a' }); s.handle('a', { t: 'loaded' }); for (const e of s.entities) e.present = false; p.lastHit = -99; return [s, p]; };

for (const mode of ['rare', 'normal', 'often']) test(`jumpscares come at uneven intervals: ${mode}`, () => {
  const [s, p] = game(), hp = p.health; s.handle('a', { t: 'pref', scares: mode }); assert.equal(p.scares, mode);
  const seen = run(s, p, 6000), gaps = seen.slice(1).map((x, i) => x.at - seen[i].at), [lo, hi] = SCARES[mode];
  assert.ok(seen.length > 6000 / hi - 2, `${seen.length} scares`); for (const g of gaps) assert.ok(g >= lo - 1 && g <= hi + 1, `gap ${g}`); assert.ok(Math.max(...gaps) > Math.min(...gaps) * 1.5, 'gaps vary');
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i].k, seen[i - 1].k); assert.ok(seen.every((x) => x.to === 'a'), 'only the scared player sees it'); assert.equal(p.health, hp);
});
test('none when switched off, in the prologue, or during a chase', () => {
  const [s, p] = game(); s.handle('a', { t: 'pref', scares: 'off' }); assert.equal(run(s, p, 2000).length, 0);
  s.handle('a', { t: 'pref', scares: 'often' }); s.chapter = 0; assert.equal(run(s, p, 1000).length, 0);
  s.chapter = 1; const v = s.entities[0]; Object.assign(v, { present: true, state: 'chasing', seenBy: null, x: p.x + 3, z: p.z }); assert.equal(run(s, p, 1000).length, 0);
});
test('a made-up setting is ignored', () => { const [s, p] = game(); s.handle('a', { t: 'pref', scares: '__proto__' }); assert.equal(p.scares, 'normal'); });

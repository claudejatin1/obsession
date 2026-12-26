import test from 'node:test';
import assert from 'node:assert/strict';
import { Bot, newGame } from './bot.js';

test('a save survives JSON and the campaign can be finished from it', () => {
  const s = newGame({ seed: 'matinee' }), b = new Bot(s, 'solo'); let saved; b.log = (e) => e.e === 'save' && (saved = e.data);
  b.play(4); assert.equal(s.chapter, 5); saved = JSON.parse(JSON.stringify(saved)); assert.equal(saved.chapter, 5);
  const t = newGame({ save: saved }), c = new Bot(t, 'solo'); assert.equal(t.chapter, 5); assert.equal(t.seed, s.seed); assert.deepEqual([...t.reels], [...s.reels]); c.play(7, 'burn'); assert.ok(t.ended);
});

test('two playthroughs are laid out differently, the same seed is not', () => {
  const at = (seed) => { const s = newGame({ seed }); return s.level.objects.filter((o) => o.type === 'item').map((o) => `${o.kind}:${o.x.toFixed(1)},${o.z.toFixed(1)}`).join('|'); };
  assert.equal(at('one'), at('one')); assert.notEqual(at('one'), at('two'));
});

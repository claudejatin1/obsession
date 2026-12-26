// Plays the whole campaign, start to ending, through real client messages. Monsters are live; the bot just cannot die.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Bot, newGame } from './bot.js';

test('the campaign can be finished with every reel and the true ending', () => {
  const s = newGame({ seed: 'opening-night' }), b = new Bot(s, 'a'), seen = []; let saved, ending; b.log = (e) => { if (e.e === 'chapter') seen.push(e.n); if (e.e === 'save') saved = e.data; if (e.e === 'ending') ending = e; };
  b.play(7, 'houselights', true); assert.equal(s.reels.size, 9); assert.deepEqual(seen, [1, 2, 3, 4, 5, 6, 7]); for (let i = 0; i < 10; i++) b.step(); assert.equal(ending?.id, 'houselights'); assert.ok(saved);
});

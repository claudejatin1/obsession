// Players do not follow the script. This explorer uses anything it can reach in a random order and must still be able to finish.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './bot.js';
import { Rng } from '../shared/rng.js';

function explore(seed, chapter = 0, max = 3000) {
  const s = newGame({ seed, chapter }), rng = new Rng('order' + seed), log = []; let was, stall = 0; s.addPlayer('a', { name: 'a', key: 'solo' }); s.handle('a', { t: 'loaded' }); const p = s.players.get('a');
  s.hurt = () => {}; s.director.tick = () => {}; s.provoke = () => {}; const step = (n = 1) => { for (let i = 0; i < n && !s.ended; i++) { p.health = p.sanity = 100; s.entities.length = 0; s.tick(1 / 30); for (const { ev } of s.drain()) if (ev.e === 'level') s.handle('a', { t: 'loaded' }); } };
  const open = (d) => (!d.locked || !!(d.key && s.team[d.key])) && (d.style !== 'phase' || d.isOpen), reach = (x, z, r) => { const w = s.level.path(p.x, p.z, x, z, open), e = w?.at(-1); return e && Math.hypot(e[0] - x, e[1] - z) <= r ? e : null; };
  const go = (e) => { p.x = e[0]; p.z = e[1]; p.y = s.level.floorY(...e); };
  const answer = { power: (q) => { for (let m = 1; m < 128; m++) { const on = [0, 1, 2, 3, 4, 5, 6].filter((i) => m & (1 << i)); if (on.reduce((a, i) => a + q.pub.loads[i], 0) === q.pub.target) return { on }; } }, frames: (q) => ({ order: [0, 1, 2, 3, 4, 5, 6].map((i) => q.key.indexOf(i)) }), align: () => ({ x: 0, y: 0, a: 0 }), soundtrack: (q) => ({ seq: q.key }), keypad: (q) => ({ code: q.key }), letters: (q) => ({ code: q.key }), finalcut: (q) => ({ order: q.key, last: 'burn' }) };
  for (let n = 0, tries = 0; n < max && !s.ended && tries < 30000; tries++) {
    const acts = [...s.level.zones.map((z) => ({ z })), ...s.level.objects.filter((o) => s.active(o) && !['hide', 'charge', 'projector'].includes(o.type)).map((o) => ({ o }))], aim = s.curStep(), at = aim.at?.[1]; if (aim.id !== was) { was = aim.id; stall = 0; } const hunt = ++stall > 60 && rng.chance(0.5) && acts.find((q) => q.o?.id === at), a = hunt || rng.pick(stall > 60 ? acts.filter((q) => q.z || !['doc', 'reel'].includes(q.o.type)) : acts); // wander first, then follow the objective
    if (a.z) { const e = reach(a.z.x + a.z.w / 2, a.z.z + a.z.d / 2, 3); if (!e) continue; n++; go(e); p.yaw = rng.range(0, 6.28); log.push('zone ' + a.z.id); step(3); if (s.levelId === 'negative') s.set('loopBroken'); continue; } // the loop is walked by the campaign bot
    const e = reach(a.o.x, a.o.z, a.o.r ?? 2.5); if (!e) continue; n++; go(e); if (a.o.type === 'door' && rng.chance(0.5)) continue; log.push(a.o.id); s.handle('a', { t: 'use', id: a.o.id }); if (a.o.type === 'puzzle') s.handle('a', { t: 'puz', id: a.o.id, d: answer[a.o.puzzle](s.puz(a.o.puzzle)) }); if (a.o.group) for (const o of s.level.objects.filter((q) => q.group === a.o.group && s.active(q))) { const w = reach(o.x, o.z, 2.5); if (w) { go(w); s.handle('a', { t: 'use', id: o.id }); } } step(3); if (n % 5 === 0) step(31);
  }
  assert.ok(s.ended, `seed ${seed} got stuck in ${s.levelId}, chapter ${s.chapter}: "${s.objective().text}" after ${log.slice(-12).join(', ')}`);
}
const seeds = process.env.SEEDS?.split(',') ?? ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'];
for (const seed of seeds) test(`the campaign can be finished in any order, ${seed}`, () => explore(seed));
for (let c = 1; c < 8; c++) test(`chapter select ${c} can be finished in any order`, () => explore(seeds[0], c));

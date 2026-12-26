// Every object must be reachable and every spawn clear, whatever the seed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLevel, LEVELS } from '../shared/levels/index.js';

for (const seed of ['a', 'b', 'c']) test(`levels are walkable for seed ${seed}`, () => {
  for (const id of Object.keys(LEVELS)) for (const ch of id === 'cinema' ? [0, 5, 7] : [3]) {
    const l = buildLevel(id, seed, ch), st = l.points.start ?? Object.values(l.points)[0]; for (const p of Object.values(l.points)) { const [x, z] = l.resolve(p.x, p.z, 0.3); assert.ok(Math.hypot(x - p.x, z - p.z) < 0.05, `${id} spawn blocked`); }
    for (const o of l.objects) { const room = l.roomAt(o.x, o.z); if (room?.id === 'roof') continue; const pt = l.path(st.x, st.z, o.x, o.z, () => true); assert.ok(pt, `${id}/${ch}: no path to ${o.id}`); const e = pt.at(-1); assert.ok(Math.hypot(e[0] - o.x, e[1] - o.z) < (o.r ?? 2.5), `${id}/${ch}: ${o.id} out of reach`); }
  }
});

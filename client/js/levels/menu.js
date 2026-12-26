// The title screen is a room too: an empty house, a lit screen, and one seat that is not always empty.
import { Level } from '../../../shared/level.js';
import { Rng } from '../../../shared/rng.js';
export function buildMenuLevel() {
  const b = new Level('menu', 24, 26, { mood: 'menu' }), r = new Rng(4); b.room('house', 2, 2, 20, 22, { top: 7, h: 7, slope: { axis: 'z', a: 6, ya: -1.4, b: 22, yb: 0.4 }, floor: 'carpet', wall: 'velvet', ceil: 'dark', name: 'The Eclipse' });
  for (let q = 0; q < 8; q++) for (let i = 0; i < 24; i++) if (i !== 11 && i !== 12) b.prop(r.chance(0.04) ? 'seatBroken' : 'seat', 4.5 + i * 0.65, 8.5 + q * 1.5, Math.PI, { v: r.int(0, 3) }); b.prop('bigScreen', 12, 2.4, 0, { screen: 'main', scale: 0.8, y: 1.5 }); for (const x of [3.4, 20.6]) b.prop('curtain', x, 2.7, 0, { tall: 1 }); for (const z of [8, 15]) for (const [x, q] of [[2.15, Math.PI / 2], [21.85, -Math.PI / 2]]) b.light(x, z, { y: 2.6, int: 0.8, range: 8, kind: 'sconce', rot: q, circuit: 'always', color: 0xff9a58, flicker: 0.25 });
  b.light(12, 5, { y: 3, int: 3, range: 20, color: 0xc8d4ff, circuit: 'always', kind: 'none', flicker: 0.12 }); for (let i = 0; i < 9; i++) b.prop(r.pick(['papers', 'debris']), r.range(4, 20), r.range(4, 22), r.range(0, 6), { v: i }); return b.finalize();
}

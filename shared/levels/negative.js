// THE NEGATIVE. The cinema printed backwards. In here light gives you away, and walls move when nobody watches them.
import { Level } from '../level.js';
import { N, S, E, W, scatter, hideItems } from './util.js';

export function buildNegative({ rng }) {
  const b = new Level('negative', 86, 84, { mood: 'negative' });
  const n = { floor: 'negfloor', wall: 'negwall', ceil: 'negwall' };
  b.room('arrival', 38, 74, 10, 8, { ...n, h: 5, name: 'The Lobby, Reversed' });
  b.room('endless', 41, 44, 4, 30, { ...n, h: 3, name: 'A Corridor' });
  b.room('hub', 32, 28, 22, 16, { ...n, h: 11, name: 'The House of Seats' });
  // Three wings
  b.room('wA', 18, 34, 14, 4, { ...n, h: 3.4, name: 'Left Reel' }); b.room('wA2', 4, 26, 14, 20, { ...n, h: 7, name: 'The Inverted Room' });
  b.room('wB', 54, 34, 14, 4, { ...n, h: 3.4, name: 'Right Reel' }); b.room('wB2', 68, 26, 14, 20, { ...n, h: 7, name: 'The Room of Doors' });
  b.room('wC', 41, 18, 4, 10, { ...n, h: 3.4, name: 'Take-up' }); b.room('wC2', 32, 4, 22, 14, { ...n, h: 9, name: 'The Gate' });
  b.room('return1', 4, 10, 4, 16, { ...n, h: 3, name: 'A Corridor' }); b.room('return2', 8, 10, 24, 4, { ...n, h: 3, name: 'A Corridor' });
  b.room('return3', 78, 10, 4, 16, { ...n, h: 3, name: 'A Corridor' }); b.room('return4', 54, 10, 24, 4, { ...n, h: 3, name: 'A Corridor' });
  b.open('z', 41, 74, 4, { h: 3 }); b.open('z', 41, 44, 4, { h: 3 });
  b.open('x', 32, 34, 4, { h: 3.2 }); b.open('x', 18, 34, 4, { h: 3.2 }); b.open('x', 54, 34, 4, { h: 3.2 }); b.open('x', 68, 34, 4, { h: 3.2 }); b.open('z', 41, 28, 4, { h: 3.2 }); b.open('z', 41, 18, 4, { h: 3.2 });
  // Phase walls exist or not depending on whether anybody is looking.
  b.door('ph1', 'z', 5, 26, 2, { style: 'phase', h: 3, isOpen: rng.chance(0.5) }); b.open('x', 8, 10, 4, { h: 3 }); b.door('ph2', 'x', 32, 11, 2, { style: 'phase', h: 3, isOpen: true });
  b.door('ph3', 'z', 79, 26, 2, { style: 'phase', h: 3, isOpen: rng.chance(0.5) }); b.open('x', 78, 10, 4, { h: 3 }); b.door('ph4', 'x', 54, 11, 2, { style: 'phase', h: 3, isOpen: true });
  b.point('start', 43, 79, 0); b.point('hub', 43, 41, 0);

  b.prop('chandelier', 43, 78, 0, { y: 0.0, flip: 1 }); b.prop('desk', 43, 81.4, S); b.prop('clock', 38.5, 76, W, { v: 1 }); for (let i = 0; i < 9; i++) b.prop('ceilSeat', 38.8 + i, 77, 0, { y: 5 });
  for (let z = 46; z < 73; z += 4) { b.prop('poster', 41.13, z, W, { v: 13 }); b.prop('poster', 44.87, z + 2, E, { v: 13 }); b.light(43, z, { int: 0.7, range: 6, circuit: 'always', kind: 'tube', y: 2.9, color: 0xbfe0ff, flicker: z % 8 ? 0 : 0.3 }); }
  for (let i = 0; i < 90; i++) { const a = rng.range(0, 6.28), r = rng.range(2, 9.5); b.prop('floatSeat', 43 + Math.cos(a) * r * 1.1, 36 + Math.sin(a) * r * 0.78, rng.range(0, 6), { y: rng.range(1.9, 9.5), tilt: rng.range(-1.4, 1.4) }); }
  for (const [x, z] of [[36, 31.5], [50, 31.5], [36, 40.5], [50, 40.5]]) b.prop('monolith', x, z, rng.range(-0.3, 0.3)); b.prop('eye', 43, 28.4, N, { y: 6 });
  b.light(43, 36, { int: 2.4, range: 16, y: 7, circuit: 'always', color: 0xdff2ff, kind: 'none', flicker: 0.05 }); scatter(b, rng, 'hub', ['filmStrand', 'debris', 'glass'], 14);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) b.prop('ceilSeat', 6 + i * 1.2, 29 + r * 3, 0, { y: 7 }); b.row('mannequin', 5, 6.5, 44, 2.2, 0, 0, { v: 2 }); b.prop('table', 11, 40, 0.4, { v: 1 }); b.prop('sofa', 7, 38, W); b.light(11, 32, { int: 1.6, range: 11, y: 1.2, circuit: 'always', color: 0xffd0d0, kind: 'none', flicker: 0.2 }); scatter(b, rng, 'wA2', ['debris', 'papers', 'filmStrand'], 9);
  for (let i = 0; i < 6; i++) { b.prop('locker', 69.4 + i * 2.1, 26.45, N, { v: 4 }); b.prop('painted', 70 + (i % 3) * 4.6, 31 + (i / 3 | 0) * 9, i, { v: i }); } b.light(75, 36, { int: 1.6, range: 12, y: 5, circuit: 'always', color: 0xd0ffd8, kind: 'none' }); scatter(b, rng, 'wB2', ['debris', 'glass', 'filmStrand'], 9);
  b.prop('bigScreen', 43, 4.5, N, { screen: 'gate', y: 0.8, scale: 0.9 }); b.collider(43, 4.4, 17, 0.5, 2); for (let i = 0; i < 2; i++) b.prop('eye', 34.5 + i * 17, 11, i ? E : W, { y: 5 }); b.light(43, 6.4, { int: 2.6, range: 16, y: 4, circuit: 'always', color: 0xffffff, kind: 'none', flicker: 0.2 }); b.row('chair', 6, 38, 13.6, 2, 0, S); scatter(b, rng, 'wC2', ['filmStrand', 'debris', 'blood'], 12);
  for (const [x, z] of [[24, 36], [61, 36], [43, 23], [6, 18], [20, 12], [80, 18], [66, 12]]) b.light(x, z, { int: 0.7, range: 7, circuit: 'always', kind: 'tube', y: 2.9, color: 0xbfe0ff, flicker: rng.chance(0.5) ? 0.4 : 0 });
  for (const id of ['wA', 'wB', 'wC', 'return2', 'return4']) scatter(b, rng, id, ['filmStrand', 'papers', 'glass'], 5);

  [['anchorA', 5.2, 31, W], ['anchorB', 80.8, 42, E], ['anchorC', 51.6, 14.4, -2.4]].forEach(([id, x, z, r]) => { b.prop('projector', x, z, r, { v: 2 }); b.obj(id, 'lever', x, z, { y: 1.2, r: 2.8, group: 'anchor', latch: true, prompt: 'Stop this projector' }); });
  b.obj('finalPortal', 'portal', 43, 5.6, { y: 1.6, r: 3.6, to: 'cinema', point: 'booth', when: 'anchorsDown', prompt: 'Step out through the screen', gather: true });
  b.obj('doc_neg', 'doc', 43, 81.2, { y: 0.84, doc: 'negative' }); b.obj('doc_neg2', 'doc', 11, 40, { y: 0.82, doc: 'negative2' });
  b.obj('reel9', 'reel', 30, 12.4, { y: 0.1, reel: 9 });
  hideItems(b, rng, [[34, 42.6, 0.08], [52.4, 29.4, 0.08], [16.6, 27.4, 0.08], [69.6, 44.6, 0.08], [33.4, 16.6, 0.08], [66, 11, 0.08], [7, 12, 0.08]], [['med1', 'medkit'], ['tonic1', 'tonic'], ['tonic2', 'tonic'], ['flash1', 'flash'], ['bat1', 'battery']]);

  const inLoop = (z) => z > 46 && z < 58;
  b.script = {
    enter(s) { s.local.loop = 0; },
    // The corridor never ends while you walk forward. It lets you through once you look behind you.
    tick(s) {
      if (s.flags.loopBroken) return;
      const alive = s.alive(); if (!alive.length) return;
      for (const p of alive) {
        const back = Math.cos(p.yaw) < -0.6;
        if (p.z < 60 && p.z > 44 && back && s.local.loop >= 1) { s.set('loopBroken'); s.say('narr', 'Behind you there is only a wall. Ahead, for the first time, there is a room.', 6); s.sound('stinger', p.x, p.z, 1); s.awardAll('lookback'); return; }
        if (inLoop(p.z) && p.z < 48.2 && !back) { for (const q of alive) if (q.z < 60 && q.z > 44) { q.z += 12; s.teleported(q); } s.local.loop++; s.sound('loop', p.x, p.z); if (s.local.loop === 2) s.say('narr', 'You have passed this poster before.', 4); if (s.local.loop === 4) s.say('narr', 'It only gets longer while you walk away from it. Look behind you.', 6); }
      }
    },
    // Phase walls toggle when unobserved.
    slow(s) { for (const id of ['ph1', 'ph2', 'ph3', 'ph4']) if (s.rng.chance(0.25)) { const d = b.doors.find((o) => o.id === id); if (!s.observed(d.cx, d.cz, 26) && !s.anyNear(d.cx, d.cz, 3)) s.openDoor(id, !d.isOpen, true); } },
    lever: { anchor(s) { s.set('anchorsDown'); s.screen('door'); s.cine('gate'); s.sound('projectorStop', 43, 8, 3); s.say('voss', 'You have stopped the machine. Now who is watching?', 6); } },
    use: {},
  };
  return b.finalize();
}

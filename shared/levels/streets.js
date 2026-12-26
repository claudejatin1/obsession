// BLACKWOOD. Fog, rain, one long street and six buildings that still have the lights on.
import { Level } from '../level.js';
import { N, S, E, W, scatter, hideItems, lockerAt } from './util.js';

export function buildStreets({ rng }) {
  const b = new Level('streets', 100, 78, { mood: 'streets' });
  const out = { outdoor: true, h: 8, wall: 'brick', surface: 'wet' };
  b.room('main', 4, 34, 92, 12, { ...out, floor: 'asphalt', name: 'Main Street' });
  b.room('cross', 46, 6, 9, 28, { ...out, floor: 'asphalt', name: 'Voss Road' });
  b.room('alleyW', 24, 20, 3, 14, { ...out, floor: 'asphalt', name: 'Alley' });
  b.room('alleyN', 24, 16, 22, 4, { ...out, floor: 'asphalt', name: 'Back Alley' });
  b.room('alleyS', 38, 46, 3, 22, { ...out, floor: 'asphalt', name: 'Alley' });
  b.room('parking', 64, 60, 30, 14, { ...out, floor: 'asphalt', name: 'Parking Lot' });
  b.room('alleyP', 41, 64, 23, 4, { ...out, floor: 'asphalt', name: 'Back Lane' });
  b.room('lotLink', 84, 46, 5, 14, { ...out, floor: 'asphalt', name: 'Lot Entrance' });
  b.room('video', 8, 47, 15, 13, { h: 3.4, floor: 'carpet80', wall: 'plaster', facade: 'brickRed', name: 'Rewind Video' });
  b.room('videoBack', 8, 60, 15, 6, { floor: 'concrete', wall: 'concrete', facade: 'brickRed', name: 'Rewind Video, back room' });
  b.room('diner', 42, 47, 20, 11, { h: 3.4, floor: 'checker', wall: 'tile', facade: 'chrome', name: 'Showtime Diner' });
  b.room('kitchen', 42, 58, 20, 5, { h: 3.2, floor: 'tile', wall: 'tile', facade: 'chrome', name: 'Diner Kitchen' });
  b.room('police', 56, 19, 18, 14, { h: 3.4, floor: 'lino', wall: 'plaster', facade: 'stone', name: 'Blackwood Police' });
  b.room('evidence', 74, 19, 8, 7, { floor: 'concrete', wall: 'concrete', facade: 'stone', name: 'Evidence Room' });
  b.room('cells', 74, 26, 8, 7, { floor: 'concrete', wall: 'concrete', facade: 'stone', name: 'Holding Cells' });
  b.room('paper', 28, 21, 17, 12, { h: 3.6, floor: 'wood', wall: 'panel', facade: 'brickRed', name: 'The Blackwood Ledger' });
  b.room('flat', 6, 20, 16, 13, { h: 3, floor: 'wood', wall: 'damask', facade: 'siding', name: '14 Main Street' });
  b.room('garage', 66, 47, 16, 11, { h: 4, floor: 'concrete', wall: 'concrete', facade: 'siding', name: 'Halloran Repairs' });

  b.open('z', 46, 34, 9, { h: 8 }); b.open('z', 24, 34, 3, { h: 8 }); b.open('z', 24, 20, 3, { h: 8 }); b.open('x', 46, 16, 4, { h: 8 }); b.open('z', 38, 46, 3, { h: 8 }); b.open('x', 41, 64, 4, { h: 8 }); b.open('x', 64, 64, 4, { h: 8 }); b.open('z', 84, 46, 5, { h: 8 }); b.open('z', 84, 60, 5, { h: 8 });
  // Building shells sit one metre back from the street; thin porches join them.
  const porch = (id, x, z, w, d, facade) => b.room(id, x, z, w, d, { ...out, floor: 'concrete', facade, noWay: true, name: 'Doorway' });
  porch('pVideo', 14, 46, 3, 1); b.open('z', 14, 46, 3, { h: 8 }); b.door('videoDoor', 'z', 15, 47, 1, { style: 'glass' });
  porch('pDiner', 50, 46, 4, 1); b.open('z', 50, 46, 4, { h: 8 }); b.door('dinerDoor', 'z', 51, 47, 2, { style: 'glass' });
  porch('pPolice', 62, 33, 4, 1); b.open('z', 62, 34, 4, { h: 8 }); b.door('policeDoor', 'z', 63, 33, 2, { style: 'glass' });
  porch('pPaper', 34, 33, 3, 1); b.open('z', 34, 34, 3, { h: 8 }); b.door('paperDoor', 'z', 35, 33, 1);
  porch('pFlat', 12, 33, 3, 1); b.open('z', 12, 34, 3, { h: 8 }); b.door('flatDoor', 'z', 13, 33, 1);
  porch('pGarage', 72, 46, 5, 1); b.open('z', 72, 46, 5, { h: 8 }); b.open('z', 73, 47, 3, { h: 3 });
  porch('wVideo', 9, 46, 4, 1); b.open('z', 9, 46, 4, { h: 8 }); b.window('z', 9, 47, 4, { y0: 0.7, h: 2.5 }); porch('wDiner', 43, 46, 6, 1); b.open('z', 43, 46, 6, { h: 8 }); b.window('z', 43, 47, 6, { y0: 0.9, h: 2.5 }); porch('wDiner2', 55, 46, 6, 1); b.open('z', 55, 46, 6, { h: 8 }); b.window('z', 55, 47, 6, { y0: 0.9, h: 2.5 });
  porch('wPaper', 38, 33, 5, 1); b.open('z', 38, 34, 5, { h: 8 }); b.window('z', 38, 33, 5, { y0: 0.9, h: 2.4 });
  b.door('videoBackDoor', 'z', 20, 60, 1, { style: 'metal' }); b.door('kitchenDoor', 'z', 58, 58, 1, { style: 'metal' }); b.room('kExit', 44, 63, 2, 1, { ...out, floor: 'concrete', noWay: true, name: 'Doorway' }); b.door('kitchenBack', 'z', 44, 63, 1, { style: 'metal' }); b.open('z', 44, 64, 2, { h: 8 });
  b.door('evidenceDoor', 'x', 74, 22, 1, { style: 'metal' }); b.door('cellsDoor', 'x', 74, 29, 1, { style: 'bars' }); b.door('paperBack', 'z', 30, 21, 1, { style: 'metal' }); b.room('pbExit', 30, 20, 2, 1, { ...out, floor: 'concrete', noWay: true, name: 'Doorway' }); b.open('z', 30, 20, 2, { h: 8 });

  b.point('start', 6.5, 42, E); b.point('cross', 50, 30, 0);
  // Street dressing
  for (let x = 10; x < 94; x += 14) { b.prop('streetlamp', x, 35, 0); b.light(x, 35, { y: 4.3, int: 2.0, range: 13, color: 0xffb46a, circuit: 'always', kind: 'street', flicker: rng.chance(0.3) ? 0.5 : 0 }); if (x + 7 < 94) { b.prop('streetlamp', x + 7, 45.2, 0); b.light(x + 7, 45, { y: 4.3, int: rng.chance(0.4) ? 0 : 1.8, range: 13, color: 0xffb46a, circuit: 'always', kind: 'street' }); } }
  for (const [x, z, r, v] of [[20, 43.6, W, 0], [31, 36.4, W + 0.08, 1], [60, 43.4, W, 2], [82, 36.6, E + 0.2, 3], [49, 14, 0.1, 1], [70, 66, 0, 2], [75, 66.4, 0, 0], [86, 70, 0.4, 3], [76, 52.4, 0, 1]]) b.prop('car', x, z, r, { v });
  for (const [t, x, z, r] of [['bench', 28, 45.4, S], ['bin', 26.6, 45.2, 0], ['hydrant', 44.6, 35.2, 0], ['bench', 58, 34.8, N], ['payphone', 90, 35, N], ['bin', 41, 20 - 0.6, 0], ['bin', 27.4, 19.2, 0], ['crate', 39.6, 66.6, 0.3], ['barrel', 40.4, 60, 0], ['boxes', 38.6, 52, 0], ['bin', 62, 64.7, 0], ['tree', 7, 35.4, 0], ['tree', 47, 8, 0], ['tree', 53.8, 11, 0], ['tree', 93, 73, 0], ['fence', 90, 73.5, 0], ['bush', 53.6, 20, 0], ['sign', 47, 32.6, 0.2]]) b.prop(t, x, z, r, { v: 2 });
  scatter(b, rng, 'main', ['puddle', 'papers', 'puddle', 'debris'], 40); scatter(b, rng, 'cross', ['puddle', 'papers'], 12); scatter(b, rng, 'alleyN', ['puddle', 'debris', 'papers'], 10); scatter(b, rng, 'parking', ['puddle', 'papers'], 12); scatter(b, rng, 'alleyS', ['puddle', 'debris'], 8);
  b.light(50, 10, { y: 4, int: 1.4, range: 12, circuit: 'always', color: 0x9fb4d8, kind: 'none' }); b.light(34, 18, { y: 3, int: 1.1, range: 9, circuit: 'always', kind: 'bulb', flicker: 0.3 }); b.light(39.5, 56, { y: 3, int: 1, range: 8, circuit: 'always', kind: 'bulb' }); b.light(52, 66, { y: 3, int: 1, range: 9, circuit: 'always', kind: 'bulb', flicker: 0.5 }); b.light(78, 67, { y: 5, int: 1.8, range: 15, circuit: 'always', kind: 'none', color: 0xcfe0ff });
  // Video store
  for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) b.prop('tapeRack', 11.4 + i * 1.7, 49.6 + r * 2.4, 0, { v: r * 2 + i });
  b.prop('counter', 20.6, 50, W); b.prop('counter', 20.6, 52, W); b.prop('register', 20.6, 51, W, { y: 1.08 }); b.row('tapeRack', 4, 22.7, 54.4, 0, 1.45, E, {}); b.prop('tv', 18, 59.4, S, { on: 1 }); b.prop('mannequin', 9, 59, 2.4, { v: 1 });
  for (let i = 0; i < 4; i++) b.prop('poster', 8.13, 49 + i * 2.6, W, { v: i + 13 });
  b.light(15, 51, { int: 1.4, range: 9, circuit: 'always', color: 0xff6ad0, kind: 'tube', y: 3.2 }); b.light(18, 58, { int: 1.0, range: 7, circuit: 'always', color: 0x70b8ff, kind: 'none', y: 1.6, flicker: 0.3 }); b.light(15, 63, { int: 0.8, range: 7, circuit: 'always', kind: 'bulb' });
  b.prop('shelf', 9, 65.5, S); b.prop('shelf', 10.3, 65.5, S); b.prop('desk', 15, 65.4, S); b.prop('chair', 15, 64.3, S); b.prop('boxes', 21.8, 65, 0); lockerAt(b, 'hideVideo', 12.4, 65.4, S); scatter(b, rng, 'video', ['papers', 'debris', 'glass'], 8); scatter(b, rng, 'videoBack', ['papers', 'debris'], 5);
  // Diner
  for (let i = 0; i < 4; i++) { b.prop('booth', 44 + i * 1.9 + (i > 1 ? 9 : 0), 48.2, N); b.prop('table', 44 + i * 1.9 + (i > 1 ? 9 : 0), 49.2, 0, { v: 3 }); }
  b.row('counter', 6, 45, 54.6, 2.05, 0, S); b.row('stool', 6, 45, 53.6, 2.05, 0, 0, { v: 2 }); b.prop('jukebox', 61.3, 51.5, E); b.prop('glassCase', 58.6, 54.6, S); b.prop('payphone', 42.7, 52, W);
  b.light(48, 51, { int: 1.4, range: 9, circuit: 'always', color: 0x9fffe0, kind: 'tube', y: 3.2 }); b.light(57, 51, { int: 1.4, range: 9, circuit: 'always', color: 0xff8f9f, kind: 'tube', y: 3.2, flicker: 0.2 }); b.light(52, 60.5, { int: 1, range: 9, circuit: 'always', kind: 'tube' });
  b.row('counter', 5, 46, 62.5, 2.05, 0, S); b.prop('glassCase', 49, 58.6, N); b.prop('shelf', 52, 58.5, N); b.prop('sink', 57, 62.6, S); lockerAt(b, 'hideKitchen', 61.4, 61.6, E); scatter(b, rng, 'diner', ['papers', 'glass', 'debris', 'blood'], 8); scatter(b, rng, 'kitchen', ['puddle', 'blood', 'debris'], 6);
  // Police
  b.row('counter', 4, 59, 28, 2.05, 0, 0); b.prop('desk', 60, 23, 0.1); b.prop('chair', 60, 22, N); b.prop('desk', 65, 23, -0.1); b.prop('chair', 65, 22, N); b.prop('desk', 70, 23, 0); b.prop('chair', 70, 22, N); b.row('cabinet', 6, 57, 19.4, 0.75, 0, N); b.prop('bench', 57, 31.8, S); b.prop('plant', 73.3, 32.3, 0); b.prop('clock', 72.6, 19.4, N); b.prop('radio', 65, 23, 0, { y: 0.78 });
  b.light(61, 24, { int: 1.2, range: 9, circuit: 'always', kind: 'tube', y: 3.3 }); b.light(69, 24, { int: 1.2, range: 9, circuit: 'always', kind: 'tube', y: 3.3, flicker: 0.4 }); b.light(64, 31, { int: 1, range: 7, circuit: 'always', kind: 'tube', y: 3.3 }); b.light(78, 22, { int: 0.9, range: 7, circuit: 'always', kind: 'bulb' }); b.light(78, 29, { int: 0.7, range: 7, circuit: 'always', kind: 'bulb', flicker: 0.5 });
  b.row('shelf', 4, 76, 19.4, 1.3, 0, N, {}); b.prop('locker', 81.5, 22.6, E, { v: 2 }); b.obj('evidenceLocker', 'puzzle', 81.2, 22.6, { y: 1.2, puzzle: 'keypad', when: '!lockerOpen', prompt: 'Try the evidence locker' });
  b.prop('bed', 80.8, 31.2, 0); b.prop('toilet', 77, 32.5, S); b.prop('bodybag', 78.6, 28.4, 0.4); b.obj('doc_cell', 'doc', 81.8, 29, { y: 1.4, doc: 'cell', prompt: 'Read the cell wall' });
  lockerAt(b, 'hidePolice', 73.5, 26.4, E); scatter(b, rng, 'police', ['papers', 'papers', 'debris', 'glass'], 12); scatter(b, rng, 'evidence', ['papers', 'debris'], 4);
  // Newspaper
  b.prop('press', 32, 25, W); b.prop('press', 32, 29, W); b.prop('desk', 38, 24, 0); b.prop('chair', 38, 23, N); b.prop('desk', 42, 24, 0); b.prop('bookcase', 44.6, 27, E); b.prop('bookcase', 44.6, 28.3, E); b.prop('boxes', 40, 31, 0); b.prop('boxes', 41.2, 31.2, 0.4); b.row('cabinet', 3, 35.5, 21.45, 0.75, 0, N); lockerAt(b, 'hidePaper', 28.5, 31.6, W);
  b.light(33, 27, { int: 1, range: 8, circuit: 'always', kind: 'bulb', y: 3.2 }); b.light(40, 25, { int: 1.1, range: 8, circuit: 'always', kind: 'lamp', y: 2.4 }); scatter(b, rng, 'paper', ['papers', 'papers', 'papers', 'debris'], 20);
  // Flat
  b.prop('bed', 8, 22.4, 0); b.prop('wardrobe', 11, 20.5, N); b.prop('sofa', 17, 27, 0); b.prop('tv', 17, 30.4, S, { on: 1 }); b.prop('table', 19, 22, W); b.prop('chair', 18, 22, W); b.prop('bookcase', 6.3, 27, W); b.prop('rug', 17, 28.6, 0); b.prop('piano', 9, 32.4, S); b.prop('lamp', 20.6, 30.8, 0);
  for (let i = 0; i < 5; i++) b.prop('photo', 13 + i * 0.7, 20.12, N, { v: i }); b.light(17, 29, { int: 1.0, range: 7, circuit: 'always', color: 0x90b8ff, kind: 'none', y: 1.5, flicker: 0.4 }); b.light(9, 24, { int: 0.8, range: 7, circuit: 'always', kind: 'bulb' }); scatter(b, rng, 'flat', ['papers', 'debris', 'glass', 'blood'], 9); lockerAt(b, 'hideFlat', 21.4, 24.6, E);
  // Garage
  b.prop('shelf', 66.5, 50, W); b.prop('shelf', 66.5, 52, W); b.prop('barrel', 80.8, 57, 0); b.prop('barrel', 80.1, 57.3, 0); b.prop('counter', 70, 57.4, S); b.prop('crate', 81, 48.4, 0); b.light(74, 52, { int: 1.2, range: 10, circuit: 'always', kind: 'tube', y: 3.8, flicker: 0.3 }); scatter(b, rng, 'garage', ['puddle', 'debris', 'papers'], 8);

  // Evidence is scattered: which building holds which document changes every playthrough.
  const ev = rng.shuffle([[60, 23.1, 0.84], [38, 24.1, 0.84], [20.6, 50.2, 1.14], [47, 54.5, 1.14], [19, 22, 0.82], [70, 57.3, 1.14], [15, 65.3, 0.84]]);
  ['ledger', 'membership', 'policefile'].forEach((d, i) => b.obj('ev' + i, 'item', ev[i][0], ev[i][1], { y: ev[i][2], kind: 'evidence', doc: d, prompt: ['Take the newspaper clipping', 'Take the membership card', 'Take the case file'][i] }));
  hideItems(b, rng, ev.slice(3).map((e) => [e[0] + 0.45, e[1], e[2]]).concat([[31, 18, 0.08], [66.4, 62, 0.08], [81, 48.4, 0.88], [52, 58.8, 0.08], [9, 65.1, 0.08], [44.4, 31, 0.08]]), [['bat1', 'battery'], ['bat2', 'battery'], ['med1', 'medkit'], ['tonic1', 'tonic'], ['flash1', 'flash'], ['flash2', 'flash']]);
  b.obj('doc_board', 'doc', 65, 23, { y: 0.84, doc: 'board' });
  b.obj('charge1', 'charge', 57.6, 58.35, { y: 1.2 }); b.prop('panel', 57.4, 58.2, N, { charge: 1 });
  b.prop('fence', 49, 6.5, 0); b.prop('fence', 52, 6.5, 0); b.obj('housePath', 'portal', 50.5, 7, { y: 1.1, r: 3, to: 'house', point: 'start', needsTeam: ['housekey', 1], needText: 'Voss Road goes on into the trees. You need the key to his house first', prompt: 'Follow the road to the Voss house', gather: true });
  b.script = { enter() {}, use: {} };
  return b.finalize();
}

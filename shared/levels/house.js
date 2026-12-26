// THE DIRECTOR'S HOUSE. Domestic, small, and wrong. The Viewer knows this house better than you do.
import { Level } from '../level.js';
import { N, S, E, W, scatter, hideItems, lockerAt } from './util.js';

export function buildHouse({ rng }) {
  const b = new Level('house', 56, 58, { mood: 'house' });
  b.room('yard', 6, 42, 38, 14, { outdoor: true, h: 8, floor: 'grass', wall: 'forest', name: 'Voss Property', surface: 'grass' });
  b.room('porch', 20, 39, 10, 3, { outdoor: true, h: 8, floor: 'wood', wall: 'siding', facade: 'siding', name: 'Porch', surface: 'wood' });
  b.room('hall', 22, 25, 6, 14, { h: 3.2, floor: 'wood', wall: 'damask', facade: 'siding', name: 'Hall' });
  b.room('living', 9, 28, 13, 11, { h: 3.2, floor: 'wood', wall: 'damask', facade: 'siding', name: 'Living Room' });
  b.room('dining', 28, 30, 11, 9, { h: 3.2, floor: 'wood', wall: 'panel', facade: 'siding', name: 'Dining Room' });
  b.room('kitchen', 28, 22, 11, 8, { h: 3.2, floor: 'checker', wall: 'tile', facade: 'siding', name: 'Kitchen' });
  b.room('study', 9, 19, 13, 9, { h: 3.2, floor: 'wood', wall: 'panel', name: 'Locked Study' });
  b.room('landing', 22, 8, 6, 17, { top: 6, h: 3, floor: 'wood', wall: 'damask', slope: { axis: 'z', a: 17, ya: 3, b: 24, yb: 0 }, name: 'Stairs' });
  b.room('bedroom', 9, 6, 13, 11, { y: 3, h: 3, floor: 'carpetRed', wall: 'damask', name: 'Voss\'s Bedroom' });
  b.room('gallery', 28, 6, 12, 7, { y: 3, h: 3, floor: 'wood', wall: 'plaster', name: 'Photograph Gallery' });
  b.room('cutting', 28, 13, 12, 8, { y: 3, h: 3, floor: 'wood', wall: 'plaster', name: 'Cutting Room' });
  b.room('cellarStair', 4, 20, 5, 2, { top: 2.6, h: 2.6, slope: { axis: 'x', a: 4.5, ya: -2.4, b: 8.5, yb: 0 }, floor: 'concrete', wall: 'brick', ceil: 'concrete', noWay: true, name: 'Behind the Bookcase' });
  b.room('cellar', 1, 22, 7, 14, { y: -2.4, h: 2.7, floor: 'concrete', wall: 'brick', ceil: 'concrete', name: 'Hidden Basement', surface: 'wet' });
  b.room('cellarFoot', 3, 20, 1, 2, { y: -2.4, h: 2.7, top: 2.6, floor: 'concrete', wall: 'brick', ceil: 'concrete', noWay: true, name: 'Behind the Bookcase' });
  b.room('secretScreen', 1, 37, 7, 4, { y: -2.4, h: 2.7, floor: 'carpetRed', wall: 'velvet', ceil: 'dark', name: 'Secret Screening Room' });
  b.room('cellarGap', 3, 36, 2, 1, { y: -2.4, h: 2.4, floor: 'concrete', wall: 'brick', ceil: 'concrete', noWay: true, name: 'Hidden Basement' });

  b.open('z', 20, 42, 10, { h: 8 }); b.door('frontDoor', 'z', 24, 39, 2, { style: 'double' });
  b.open('x', 22, 32, 3, { h: 2.6 }); b.door('diningDoor', 'x', 28, 34, 1); b.door('kitchenDoor', 'x', 28, 26, 1); b.open('z', 32, 30, 2, { h: 2.4 });
  b.door('studyDoor', 'z', 14, 28, 1, { locked: true, sealed: 'A brass combination lock. Four letters.' });
  b.open('z', 23, 25, 4, { h: 3 }); b.door('bedroomDoor', 'x', 22, 12, 1); b.door('galleryDoor', 'x', 28, 9, 1); b.door('cuttingDoor', 'x', 28, 15, 1); b.open('z', 36, 13, 1, { h: 2.2 });
  b.door('bookDoor', 'x', 9, 20, 1, { style: 'secret', locked: true, sealed: 'A draught comes from behind the books.' }); b.open('x', 4, 20, 2, { h: 2.4 }); b.open('z', 3, 22, 1, { h: 2.2 });
  b.open('z', 3, 36, 2, { h: 2.2 }); b.door('secretScreenDoor', 'z', 3, 37, 1, { style: 'padded' });

  b.point('start', 25, 53, 0); b.point('cellar', 4, 34, 0);
  for (const [x, z] of [[8, 45], [12, 52], [16, 46], [35, 47], [40, 52], [33, 54], [41, 44], [10, 48]]) b.prop('tree', x, z, rng.range(0, 6)); b.prop('car', 33, 49.8, 0.5, { v: 1 }); b.prop('streetlamp', 21, 50, 0); b.light(21, 50, { y: 4.3, int: 1.8, range: 13, circuit: 'always', color: 0xffc080, kind: 'street', flicker: 0.2 });
  b.prop('bench', 21.2, 40, W); b.light(25, 40.6, { y: 2.7, int: 1.2, range: 8, circuit: 'always', kind: 'sconce', rot: N }); scatter(b, rng, 'yard', ['bush', 'puddle', 'bush', 'papers'], 16);
  // Hall
  b.prop('clock', 22.4, 37, W); b.prop('rug', 25, 32, W); b.prop('mirror', 27.88, 31.6, E, { live: 'hall' }); for (let i = 0; i < 6; i++) b.prop('painting', i % 2 ? 22.13 : 27.87, 26.4 + (i >> 1) * 1.5, i % 2 ? W : E, { v: i }); b.prop('table', 27.5, 36.4, E, { scale: 0.8 }); b.light(25, 32, { int: 1.0, range: 9, circuit: 'always', kind: 'chandelier', y: 2.9 }); b.light(25, 13, { int: 0.8, range: 9, circuit: 'always', kind: 'ceiling', flicker: 0.2 });
  // Living
  b.prop('sofa', 15.5, 33, 0); b.prop('armchair', 12, 31.4, W + 0.4); b.prop('armchair', 12, 35, W); b.prop('tv', 15.5, 37.6, S, { on: 1 }); b.prop('bookcase', 9.35, 31, W); b.prop('bookcase', 9.35, 36.6, W); b.prop('piano', 19.5, 38.3, S); b.prop('rug', 15.5, 35.2, 0, { v: 1 }); b.prop('lamp', 18.6, 29, 0); b.prop('mannequin', 20.9, 29.2, -0.5, { v: 3 }); b.prop('glassCase', 18.5, 28.55, N);
  b.light(15, 34, { int: 0.9, range: 9, circuit: 'always', kind: 'none', y: 1.6, color: 0x8fb0ff, flicker: 0.35 }); b.light(18.6, 29.2, { int: 0.9, range: 7, circuit: 'always', kind: 'none', y: 1.6, color: 0xffb060 });
  for (let i = 0; i < 5; i++) b.prop('poster', 10.4 + i * 1.4, 38.87, S, { v: 20 + i }); scatter(b, rng, 'living', ['papers', 'reels', 'debris'], 6);
  // Dining: a table still laid for the audience
  b.prop('table', 32.8, 34.6, 0); b.prop('table', 34.2, 34.6, 0); for (let i = 0; i < 4; i++) { b.prop('chair', 32.2 + i * 0.9, 33.7, N); b.prop('chair', 32.2 + i * 0.9, 35.5, S); } b.prop('mannequin', 38.2, 38, -2.4, { v: 2 }); b.prop('cabinet', 38.6, 33, E); b.prop('chandelier', 33.5, 34.6, 0, { y: 3.2, scale: 0.6 }); b.light(33.5, 34.6, { int: 1.1, range: 8, circuit: 'always', kind: 'none', y: 2.4 }); scatter(b, rng, 'dining', ['glass', 'papers', 'blood'], 5); lockerAt(b, 'hideDining', 28.5, 37.8, W);
  // Kitchen
  b.row('counter', 4, 30, 22.4, 2.05, 0, N); b.prop('sink', 38.6, 25, E); b.prop('table', 33.5, 26.2, 0); b.prop('chair', 33.5, 27.1, S); b.prop('locker', 38.6, 28.4, E, { v: 3 }); b.light(33.5, 26, { int: 1, range: 8, circuit: 'always', kind: 'tube', color: 0xdfeee0, flicker: 0.2 }); scatter(b, rng, 'kitchen', ['puddle', 'glass', 'debris'], 6);
  // Study
  b.prop('desk', 15, 22.6, 0); b.prop('chair', 15, 21.5, N); b.row('bookcase', 6, 11, 19.35, 1.25, 0, N, {}); b.prop('bookcase', 9.35, 23.4, W); b.prop('armchair', 19.6, 25.6, E); b.prop('rug', 15, 23.6, 0, { v: 2 }); b.prop('smallProjector', 20.8, 21, E); b.light(15, 22.6, { int: 1.1, range: 7, circuit: 'always', kind: 'lamp', y: 2.0 }); b.prop('painting', 21.87, 23.4, E, { v: 13 }); scatter(b, rng, 'study', ['papers', 'papers', 'reels'], 7);
  b.obj('doc_diary', 'doc', 15, 22.7, { y: 0.84, doc: 'diary' }); b.prop('papers', 15, 22.7, 0.1, { y: 0.79, scale: 0.4 });
  b.obj('bookLever', 'use', 9.5, 21.6, { y: 1.3, prompt: 'Pull the book titled THE LAST DIRECTOR', when: '!cellarOpen' }); b.prop('bookcase', 9.35, 22.1, W);
  b.obj('studyLock', 'puzzle', 14.5, 28.2, { y: 1.3, puzzle: 'letters', when: '!studyOpen', prompt: 'Try the combination' });
  // Upstairs
  b.prop('bed', 12, 8, 0); b.prop('wardrobe', 18, 6.45, N); b.prop('chair', 14.4, 9, W); b.prop('mirror', 9.12, 13, W, { live: 'bed' }); b.prop('desk', 20.4, 16, E); b.prop('rug', 14.6, 11.6, 0); b.prop('lamp', 10, 6.6, 0); b.prop('whitesheet', 20.6, 7.4, 0); b.light(12.5, 10.5, { int: 0.9, range: 8, circuit: 'always', kind: 'none', y: 1.8, color: 0xffa860 }); lockerAt(b, 'hideBed', 16, 16.4, S); scatter(b, rng, 'bedroom', ['papers', 'debris', 'blood'], 6);
  for (let i = 0; i < 12; i++) b.prop('photo', 29 + i * 0.85, 6.12, N, { v: i }); for (let i = 0; i < 7; i++) b.prop('photo', 39.87, 7 + i * 0.8, E, { v: 12 + i }); b.prop('bench', 34, 9.6, 0); b.light(34, 9.4, { int: 1.2, range: 8, circuit: 'always', kind: 'ceiling', color: 0xff7050 }); scatter(b, rng, 'gallery', ['glass', 'papers'], 4);
  b.obj('doc_gallery', 'doc', 34, 6.3, { y: 1.5, doc: 'gallery', prompt: 'Study the photographs' });
  b.prop('editBench', 31, 20.5, S); b.prop('editBench', 34, 20.5, S, { v: 1 }); b.prop('filmShelf', 39.5, 16, E); b.prop('filmShelf', 39.5, 18.2, E); b.prop('stool', 31, 19.4, 0); for (let i = 0; i < 8; i++) b.prop('filmStrand', rng.range(29, 38), rng.range(14, 19), 0); b.light(33, 18, { int: 1, range: 7, circuit: 'always', kind: 'bulb' }); lockerAt(b, 'hideCut', 28.5, 19.8, W);
  // Cellar and secret screening
  b.prop('crate', 6.8, 24, 0.2); b.prop('barrel', 1.6, 25, 0); b.prop('boiler', 6.6, 30, 0); b.prop('bodybag', 2.2, 29, 0); b.prop('bodybag', 2.3, 31.4, 0.1); b.prop('mannequin', 7.4, 34.8, -2.2, { v: 4 }); b.light(4, 27, { int: 0.7, range: 7, circuit: 'always', kind: 'bulb', flicker: 0.4, y: 2.4 }); b.light(4, 33.5, { int: 0.6, range: 6, circuit: 'always', kind: 'bulb', y: 2.4 }); scatter(b, rng, 'cellar', ['blood', 'puddle', 'debris', 'blood'], 9);
  b.prop('tv', 6.6, 39, E, { on: 1, scale: 1.4 }); b.row('seat', 2, 3, 38.7, 0, 0.65, W, {}); b.collider(3, 39.05, 0.6, 1.3, 1); b.light(5.6, 39, { int: 1.4, range: 6, circuit: 'always', kind: 'none', y: 1.3, color: 0x70a0ff, flicker: 0.4 }); b.prop('tapeRack', 1.4, 40, W);
  b.obj('campPortal', 'portal', 6.2, 39, { y: 1.1, r: 2.6, to: 'camp', point: 'start', when: '!campDone', prompt: 'Press PLAY and lean closer', gather: true });
  b.obj('backPortal', 'portal', 6.2, 39, { y: 1.1, r: 2.6, to: 'cinema', point: 'lobby', when: 'campDone', prompt: 'Reach into the static', gather: true });

  b.obj('reel5', 'reel', 20.5, 15.9, { y: 0.88, reel: 5 });
  hideItems(b, rng, [[33.5, 26.2, 0.82], [30, 22.5, 1.14], [36.1, 22.5, 1.14], [12, 33.2, 0.08], [33.4, 34.6, 0.82], [34, 9.6, 0.52], [34, 20.4, 0.9], [18.5, 28.7, 1.3], [38.6, 33, 1.46], [10.4, 10, 0.08]], [['bat1', 'battery'], ['bat2', 'battery'], ['med1', 'medkit'], ['tonic1', 'tonic'], ['flash1', 'flash']]);
  b.zone('hall', 22, 26, 6, 11);
  b.script = {
    enter(s) { if (s.flags.studyOpen) s.lockDoor('studyDoor', false); if (s.flags.cellarOpen) { s.lockDoor('bookDoor', false); s.openDoor('bookDoor', true); } },
    zone: { hall(s) { if (!s.flags.houseIn) { s.set('houseIn'); s.sound('piano', 19.5, 38, 1.4); s.say('narr', 'Somewhere to the left, one piano key is pressed. And again.', 5); } } },
    use: { bookLever(s) { s.set('cellarOpen'); s.lockDoor('bookDoor', false); s.openDoor('bookDoor', true); s.sound('grind', 9, 20, 2); s.noise(9, 20, 14); s.say('narr', 'The bookcase swings in. Warm air. Popcorn.', 5); } },
  };
  return b.finalize();
}

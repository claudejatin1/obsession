// Three films you can walk around inside. Each one has its own look, its own rule and its own monster.
import { Level } from '../level.js';
import { N, S, E, W, scatter, hideItems, lockerAt } from './util.js';

// DAS LETZTE LICHT, 1922. Silent. The Somnambulist cannot move while it is being watched.
export function buildLantern({ rng }) {
  const b = new Level('lantern', 58, 58, { mood: 'lantern', film: 'DAS LETZTE LICHT', year: 1922, rule: 'It moves only between the frames you see. Do not look away.' });
  const o = { outdoor: true, h: 7, floor: 'painted', wall: 'painted', name: 'Painted Street', surface: 'wood' };
  b.room('square', 20, 22, 18, 16, { ...o, name: 'The Square' });
  b.room('lane1', 26, 38, 5, 16, { ...o, name: 'The Lower Lane' }); b.room('lane2', 6, 28, 14, 4, { ...o, name: 'The Crooked Lane' }); b.room('lane3', 38, 26, 14, 4, { ...o, name: 'The Narrow Lane' }); b.room('lane4', 28, 6, 4, 16, { ...o, name: 'The Upper Lane' });
  b.room('court1', 4, 14, 10, 14, { ...o, name: 'The Clockmaker\'s Court' }); b.room('court2', 44, 30, 10, 14, { ...o, name: 'The Hangman\'s Yard' }); b.room('court3', 14, 4, 14, 8, { ...o, name: 'The Painter\'s Roof' });
  b.room('inn', 38, 12, 12, 11, { h: 3.6, floor: 'painted', wall: 'painted', ceil: 'painted', facade: 'painted', name: 'The Inn' });
  b.open('z', 26, 38, 5, { h: 7 }); b.open('x', 20, 28, 4, { h: 7 }); b.open('x', 38, 26, 4, { h: 7 }); b.open('z', 28, 22, 4, { h: 7 }); b.open('z', 7, 28, 4, { h: 7 }); b.open('z', 46, 30, 4, { h: 7 }); b.open('x', 28, 7, 3, { h: 7 });
  b.room('innstep', 42, 23, 2, 3, { ...o, noWay: true, name: 'The Inn' }); b.door('innDoor', 'z', 42, 23, 1); b.open('z', 42, 26, 2, { h: 7 });
  b.room('cut', 32, 16, 6, 2, { ...o, noWay: true, name: 'Between Two Flats' }); b.open('x', 32, 16, 2, { h: 7 }); b.door('innBack', 'x', 38, 16, 1);
  b.point('start', 28.5, 52, 0);
  for (const [x, z, r] of [[22, 24, 0.3], [35.6, 24.4, -0.3], [22, 35.6, 2.8], [35.4, 35.6, 3.5], [6.2, 16.2, 0.5], [12, 25.8, 2.7], [52, 41.6, 3.6], [46, 41.8, 2.6], [16.4, 5.6, 0.2]]) b.prop('crookedHouse', x, z, r, { v: rng.int(0, 3) });
  b.prop('gallows', 49, 37, 0.2); b.prop('clock', 9, 14.5, N, { scale: 1.5 }); b.prop('monolith', 29, 30, 0.2, { v: 1 }); for (const [x, z] of rng.sample([[27, 39.5], [30.2, 44], [8, 31.4], [16, 28.5], [41, 29.4], [50, 26.6], [28.6, 14], [31.3, 19]], 6)) b.prop('painted', x, z, rng.range(-0.2, 0.2), { v: x | 0, ghost: true });
  b.prop('tree', 24, 30.4, 0, { v: 1 }); b.prop('tree', 34, 31, 0, { v: 1 }); b.prop('barrel', 30.2, 41, 0); b.prop('crate', 26.7, 45, 0.3);
  b.prop('table', 42, 18, 0.2); b.prop('chair', 42, 19, S); b.prop('chair', 43.2, 17.6, E); b.row('counter', 3, 41, 13.2, 2.05, 0, N); b.prop('table', 47, 19, -0.3); lockerAt(b, 'hideInn', 49.4, 14, E); lockerAt(b, 'hideLane', 26.5, 49, W); b.light(43, 17, { int: 1.4, range: 9, circuit: 'always', kind: 'lamp', y: 2.8 });
  [[9, 20.5], [49, 33], [21, 8]].forEach(([x, z], i) => { b.prop('lantern', x, z, 0); b.obj('lantern' + i, 'lever', x, z, { y: 1.4, group: 'lanterns', latch: true, prompt: 'Light the lantern' }); b.light(x, z, { y: 2, int: 2.4, range: 11, circuit: 'lantern' + i, kind: 'none' }); });
  for (const [x, z] of [[28.5, 48], [29, 27], [13, 30], [45, 28], [30, 12]]) b.light(x, z, { y: 4.6, int: 1.8, range: 13, circuit: 'always', kind: 'none', flicker: 0.12 });
  b.prop('sign', 29, 22.6, N); scatter(b, rng, 'square', ['papers', 'debris', 'puddle'], 8);
  b.obj('filmExit', 'portal', 28.5, 53.6, { y: 1.3, to: 'cinema', point: 'theatre', when: 'lanternsLit', needsTeam: ['archivekey', 1], needText: 'You cannot leave without the key. It is on the gravestone in the square', prompt: 'Leave the picture', gather: true, look: 'frameDoor', yaw: S });
  b.obj('archivekey', 'item', 29, 28.6, { y: 1.1, kind: 'archivekey', when: 'lanternsLit', prompt: 'Take the key from the gravestone' });
  b.obj('reel3', 'reel', 47.4, 19, { y: 0.84, reel: 3 }); b.obj('doc_title', 'doc', 28.5, 50, { y: 1.2, doc: 'lantern', prompt: 'Read the title card', look: 'card' });
  hideItems(b, rng, [[26.7, 45, 0.88], [42, 18, 0.82], [5, 27, 0.08], [53, 31.4, 0.08], [15, 10.8, 0.08]], [['bat1', 'battery'], ['med1', 'medkit'], ['tonic1', 'tonic']]);
  b.script = {
    enter(s) { s.spawnFilm('somnambulist', 29, 9); for (let i = 0; i < 3; i++) if (s.flags['lit_lantern' + i]) s.circuit('lantern' + i, true); },
    leverOne(s, o) { s.circuit(o.id, true); s.say('card', ['"Ein Licht."', '"Zwei Lichter."', '"Es wird Morgen."'][s.leverCount('lanterns') - 1] ?? '', 4); },
    lever: { lanterns(s) { s.set('lanternsLit'); s.say('card', '"The key lies with the dead. The door lies where you came in."', 6); } }, use: {},
  };
  return b.finalize();
}

// CRIMSON SLEEP, 1971. In red light she cannot see you. In blue light she sees nothing else.
export function buildCrimson({ rng }) {
  const b = new Level('crimson', 56, 54, { mood: 'crimson', film: 'CRIMSON SLEEP', year: 1971, rule: 'She is blind to red. In blue light she sees everything.' });
  const c = { floor: 'checker', wall: 'giallo', ceil: 'dark', h: 4 };
  b.room('foyer', 23, 44, 10, 8, { ...c, name: 'Accademia Voss' }); b.room('longhall', 26, 12, 4, 32, { ...c, name: 'The Long Hall' });
  b.room('studio', 6, 28, 20, 12, { ...c, h: 5, floor: 'wood', name: 'Dance Studio' }); b.room('dressing', 30, 30, 14, 10, { ...c, name: 'Dressing Room' }); b.room('sewing', 30, 16, 14, 10, { ...c, name: 'Costume Workshop' });
  b.room('dorm', 6, 12, 20, 12, { ...c, name: 'Dormitory' }); b.room('sideE', 44, 16, 3, 24, { ...c, h: 3, name: 'Service Hall' }); b.room('sideW', 3, 12, 3, 28, { ...c, h: 3, name: 'Gallery' }); b.room('stage', 20, 2, 16, 10, { ...c, h: 6, floor: 'wood', wall: 'velvet', name: 'The Little Stage' });
  b.open('z', 26, 44, 4, { h: 3 }); b.door('studioDoor', 'x', 26, 35, 2, { style: 'double' }); b.door('dressDoor', 'x', 30, 36, 1); b.door('sewDoor', 'x', 30, 20, 1); b.door('dormDoor', 'x', 26, 18, 1); b.door('dressE', 'x', 44, 33, 1); b.door('sewE', 'x', 44, 22, 1); b.door('studioW', 'x', 6, 33, 1); b.door('dormW', 'x', 6, 16, 1); b.open('z', 26, 12, 4, { h: 3.4 });
  b.point('start', 28, 50, 0);
  const R = 0xff1430, B = 0x1f5cff;
  // Each pool of light belongs to a colour circuit. The colours trade places on a timer.
  const pool = (x, z, k, o = {}) => b.light(x, z, { y: 3.6, int: 2.6, range: 8, circuit: 'always', kind: 'gel', color: k ? B : R, gel: k, ...o });
  [[28, 47, 0], [28, 40, 1], [28, 33, 0], [28, 26, 1], [28, 19, 0], [10, 34, 1], [16, 34, 0], [22, 34, 1], [34, 35, 0], [40, 35, 1], [34, 21, 1], [40, 21, 0], [10, 18, 0], [16, 18, 1], [22, 18, 0], [45.5, 36, 0], [45.5, 28, 1], [45.5, 20, 0], [4.5, 36, 0], [4.5, 27, 1], [4.5, 18, 0], [24, 7, 0], [32, 7, 1]].forEach(([x, z, k]) => pool(x, z, k));
  b.row('barre', 5, 9, 28.3, 3.2, 0, N); b.prop('mirror', 13, 39.85, S, { live: 'studio' }); b.prop('mirror', 16, 39.85, S); b.prop('piano', 23.5, 38.8, S + 0.3); b.row('mannequin', 5, 9, 31, 3.2, 0, 0, { v: 5 }); b.row('mannequin', 4, 10.6, 36.4, 3.2, 0, 1, { v: 5 });
  for (let i = 0; i < 4; i++) { b.prop('desk', 32 + i * 3, 39.4, S); b.prop('stool', 32 + i * 3, 38.4, 0); } b.prop('wardrobe', 32, 30.45, N); b.prop('wardrobe', 38, 30.45, N); lockerAt(b, 'hideDress', 35, 30.4, N); b.row('sewing', 4, 32, 25.4, 2.8, 0, S); b.row('mannequin', 5, 32.6, 17.2, 2.2, 0, 0, { v: 5 }); b.prop('table', 37, 21, 0); lockerAt(b, 'hideSew', 43.4, 18, E);
  for (let i = 0; i < 6; i++) b.prop('bed', 8.4 + i * 2.9, 13.4, 0); b.prop('wardrobe', 24, 23.5, S); lockerAt(b, 'hideDorm', 8, 23.4, S); b.prop('plant', 23.7, 44.8, 0); b.prop('plant', 32.3, 44.8, 0); b.prop('sofa', 24.2, 48.5, W); for (let i = 0; i < 6; i++) { b.prop('poster', 26.13, 14 + i * 4.6, W, { v: 30 + i }); } b.row('curtain', 8, 21, 2.4, 2, 0, N, { tall: 1 }); b.row('chair', 5, 23, 9.6, 2.2, 0, S);
  for (const id of ['longhall', 'studio', 'dressing', 'sewing', 'dorm', 'stage']) scatter(b, rng, id, ['papers', 'blood', 'glass', 'debris'], 6);
  hideItems(b, rng, [[9, 38.6, 0.08], [41, 39.4, 0.86], [32, 39.4, 0.86], [37, 21, 0.84], [40.4, 25.4, 0.9], [14.2, 14.4, 0.6], [22.9, 14.4, 0.6], [20.8, 4, 0.08], [4.4, 13, 0.08]], [['strip1', 'strip'], ['strip2', 'strip'], ['strip3', 'strip'], ['med1', 'medkit'], ['tonic1', 'tonic'], ['flash1', 'flash']]);
  b.obj('reel6', 'reel', 34.8, 3.4, { y: 0.1, reel: 6 }); b.obj('doc_crimson', 'doc', 28, 48, { y: 1.2, doc: 'crimson', look: 'card', prompt: 'Read the title card' });
  b.obj('filmExit', 'portal', 28, 3.4, { y: 1.3, to: 'archive', point: 'chamber', needsTeam: ['strip', 3], needsUnless: 'crimsonDone', needText: 'The stage door is a painted flat. The scene is missing three strips', prompt: 'Take your bow', gather: true, look: 'frameDoor', yaw: N });
  b.script = {
    enter(s) { s.spawnFilm('seamstress', 36, 24); s.local.gel = 0; s.local.t = 0; },
    slow(s, dt) { s.local.t += dt; if (s.local.t > 13) { s.local.t = 0; s.local.gel ^= 1; s.emit({ e: 'gel', v: s.local.gel }); s.sound('gel', 28, 26, 2); } },
    leave(s) { s.set('crimsonDone'); s.team.strip = 0; }, use: {},
  };
  return b.finalize();
}

// CAMP HOLLOW, 1984. He walks. He always knows where the running is.
export function buildCamp({ rng }) {
  const b = new Level('camp', 76, 70, { mood: 'camp', film: 'CAMP HOLLOW', year: 1984, rule: 'He never runs. He hears you when you do.' });
  const o = { outdoor: true, h: 6, floor: 'grass', wall: 'forest', surface: 'grass' };
  b.room('clearing', 22, 24, 30, 24, { ...o, name: 'Camp Hollow' }); b.room('trailS', 34, 48, 5, 16, { ...o, name: 'Entrance Road', floor: 'dirt' }); b.room('trailW', 8, 34, 14, 4, { ...o, name: 'West Trail', floor: 'dirt' }); b.room('trailE', 52, 30, 14, 4, { ...o, name: 'East Trail', floor: 'dirt' });
  b.room('lake', 4, 14, 14, 20, { ...o, name: 'Hollow Lake', floor: 'dirt' }); b.room('trailN', 18, 16, 38, 4, { ...o, name: 'North Trail', floor: 'dirt' }); b.room('nLink', 36, 20, 4, 4, { ...o, name: 'North Trail', floor: 'dirt', noWay: true }); b.room('archery', 56, 12, 14, 18, { ...o, name: 'Archery Range' });
  b.room('roadside', 28, 60, 18, 8, { ...o, name: 'Parking', floor: 'dirt' }); 
  const cab = { h: 2.9, floor: 'wood', wall: 'logs', ceil: 'wood', facade: 'logs' };
  b.room('cabin1', 42, 26, 8, 7, { ...cab, name: 'Cabin Three' }); b.room('cabin2', 24, 39, 8, 7, { ...cab, name: 'Counselors\' Cabin' }); b.room('mess', 24, 26, 10, 7, { ...cab, name: 'Mess Hall' });
  b.open('z', 34, 48, 5, { h: 6 }); b.open('x', 22, 34, 4, { h: 6 }); b.open('x', 52, 30, 4, { h: 6 }); b.open('z', 9, 34, 4, { h: 6 }); b.open('x', 18, 16, 4, { h: 6 }); b.open('z', 36, 20, 4, { h: 6 }); b.open('z', 36, 24, 4, { h: 6 }); b.open('x', 56, 16, 4, { h: 6 }); b.open('z', 58, 30, 4, { h: 6 }); b.open('z', 34, 60, 5, { h: 6 });
  b.door('cabin1Door', 'z', 45, 33, 1); b.door('cabin2Door', 'x', 32, 42, 1); b.door('messDoor', 'x', 34, 29, 1); b.door('messBack', 'z', 27, 33, 1); b.window('x', 42, 28, 2); b.window('z', 27, 39, 2); b.window('z', 30, 33, 2);
  b.point('start', 36.5, 57, 0);
  for (let i = 0; i < 70; i++) { const r = rng.pick(['clearing', 'lake', 'archery', 'clearing', 'roadside', 'trailN']); const m = b.roomById[r], x = rng.range(m.x + 0.6, m.x + m.w - 0.6), z = rng.range(m.z + 0.6, m.z + m.d - 0.6); const near = [[37, 36, 4], [33, 29, 2.5], [45.5, 34.4, 2.5], [33.4, 42.5, 2.5], [36.5, 48, 4], [36.5, 60, 4], [38, 24, 4], [27.5, 34, 2], [24, 36, 3.5], [51, 32, 3.5], [11, 33, 4], [18, 18, 4], [57, 18, 4], [60, 29, 4], [38, 20, 4], [38, 64, 5], [6, 20, 3], [66, 14, 3], [55, 18, 4]].some(([a, c, q]) => Math.hypot(a - x, c - z) < q); if (near || b.roomAt(x, z) !== m || ['cabin', 'mess'].some((k) => b.roomAt(x + 0.6, z)?.id.startsWith(k) || b.roomAt(x - 0.6, z)?.id.startsWith(k) || b.roomAt(x, z + 0.6)?.id.startsWith(k) || b.roomAt(x, z - 0.6)?.id.startsWith(k))) continue; b.prop(rng.chance(0.8) ? 'pine' : rng.pick(['rock', 'bush', 'log']), x, z, rng.range(0, 6), { scale: rng.range(0.85, 1.2) }); }
  b.prop('campfire', 37, 36, 0); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5; b.prop('log', 37 + Math.cos(a) * 2.6, 36 + Math.sin(a) * 2.6, -a + W); } b.light(37, 36, { y: 1, int: 2.6, range: 13, circuit: 'always', color: 0xff8a3a, kind: 'none', flicker: 0.35 });
  b.prop('car', 38, 65, W, { v: 4 }); b.obj('wagon', 'use', 38, 64.1, { y: 0.9, r: 3, needsTeam: ['carpart', 3], needText: 'Fuel, a battery cable and the keys are missing', prompt: 'Start the station wagon' });
  b.prop('sign', 33, 60.8, N, { v: 5 }); b.prop('tent', 48, 43, 0.5); b.prop('tent', 45, 45.4, -0.2); b.prop('tent', 62, 26, 1); b.row('painted', 4, 60, 12.6, 2.6, 0, N, { v: 9 }); b.row('dock', 4, 6, 20, 0, 1, 0); b.prop('fence', 54, 34.0 - 0.3, 0);
  for (const [r, x, z] of [['cabin1', 42, 26], ['cabin2', 24, 39]]) { b.prop('bed', x + 1.2, z + 1.4, 0); b.prop('bed', x + 6.8, z + 1.4, 0); b.prop('table', x + 4, z + 5.2, 0); b.light(x + 4, z + 3.5, { int: 1, range: 7, circuit: 'always', kind: 'bulb', y: 2.6 }); lockerAt(b, 'hide_' + r, x + (r === 'cabin1' ? 7.5 : 0.5), z + 4.4, r === 'cabin1' ? E : W); scatter(b, rng, r, ['papers', 'blood', 'debris'], 5); }
  for (let i = 0; i < 2; i++) { b.prop('table', 27.4 + i * 2.6, 29.6, 0); b.prop('bench', 27.4 + i * 2.6, 28.7, 0); } b.row('counter', 3, 26, 26.5, 2.05, 0, N); b.light(29, 29.5, { int: 1, range: 8, circuit: 'always', kind: 'bulb', y: 2.6, flicker: 0.3 }); scatter(b, rng, 'mess', ['papers', 'debris', 'blood'], 6);
  for (const [x, z] of [[36.5, 54], [15, 36], [58, 32], [30, 18], [48, 18], [11, 22], [63, 20], [37, 64], [47, 38], [28, 36]]) b.light(x, z, { y: 5, int: 1.1, range: 13, circuit: 'always', color: 0x7d9be0, kind: 'none' });
  hideItems(b, rng, [[6, 21.4, 0.18], [46, 31.2, 0.84], [28, 44.2, 0.84], [30, 29.6, 0.84], [28, 26.5, 1.14], [66, 14, 0.08], [48, 41, 0.1], [54.4, 17, 0.08], [16.4, 31, 0.08]], [['part1', 'carpart'], ['part2', 'carpart'], ['part3', 'carpart'], ['med1', 'medkit'], ['tonic1', 'tonic'], ['bat1', 'battery']]);
  b.obj('reel8', 'reel', 7, 16, { y: 0.1, reel: 8 }); b.obj('doc_camp', 'doc', 36.5, 55, { y: 1.2, doc: 'camp', look: 'card', prompt: 'Read the title card' });
  b.script = {
    enter(s) { s.spawnFilm('counselor', 38, 18); },
    use: { wagon(s) { s.set('campDone'); s.team.carpart = 0; s.sound('engine', 38, 65, 2); s.say('card', 'THE END?', 4); s.giveTeam('diary', 1); s.goLevel('house', 'cellar'); } },
  };
  return b.finalize();
}

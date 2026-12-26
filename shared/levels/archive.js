// THE FILM ARCHIVE. Tall shelves, long sight lines, and the Cutter.
import { Level } from '../level.js';
import { N, S, E, W, scatter, hideItems, lockerAt } from './util.js';

export function buildArchive({ rng }) {
  const b = new Level('archive', 62, 60, { mood: 'archive' });
  b.room('entry', 27, 50, 6, 6, { h: 3.4, floor: 'concrete', wall: 'concrete', ceil: 'concrete', name: 'Archive Entrance' });
  b.room('spine', 28, 21, 4, 29, { h: 4, floor: 'lino', wall: 'concrete', ceil: 'concrete', name: 'Central Aisle' });
  b.room('stacksA', 6, 22, 22, 18, { h: 5.4, floor: 'concrete', wall: 'concrete', ceil: 'concrete', name: 'Stacks, 1919 to 1955' });
  b.room('vault', 32, 22, 20, 16, { h: 5, floor: 'lino', wall: 'steel', ceil: 'concrete', name: 'Cold Vault' });
  b.room('editing', 32, 40, 16, 10, { h: 3.2, floor: 'wood', wall: 'panel', name: 'Editing Suite' });
  b.room('listening', 12, 42, 16, 9, { h: 3.2, floor: 'carpet', wall: 'acoustic', ceil: 'dark', name: 'Listening Room' });
  b.room('records', 6, 10, 16, 10, { h: 3.2, floor: 'lino', wall: 'plaster', name: 'Records Office' });
  b.room('loopN', 22, 17, 30, 3, { h: 3, floor: 'concrete', wall: 'concrete', ceil: 'concrete', name: 'Service Passage' });
  b.room('secret', 8, 40, 2, 11, { h: 2.4, floor: 'concrete', wall: 'brick', ceil: 'concrete', name: 'Behind the Wall' });
  b.room('secret2', 2, 4, 3, 47, { h: 2.4, floor: 'concrete', wall: 'brick', ceil: 'concrete', noWay: true, name: 'Behind the Wall' });
  b.room('secretLink', 5, 49, 3, 2, { h: 2.4, floor: 'concrete', wall: 'brick', ceil: 'concrete', noWay: true, name: 'Behind the Wall' });
  b.room('secretTop', 5, 4, 21, 3, { h: 2.4, floor: 'concrete', wall: 'brick', ceil: 'concrete', noWay: true, name: 'Behind the Wall' });
  b.room('chamber', 26, 1, 26, 15, { h: 7.5, floor: 'steel', wall: 'acoustic', ceil: 'dark', name: 'Experimental Projection Chamber' });
  b.room('lift', 54, 40, 4, 4, { h: 3, floor: 'steel', wall: 'steel', ceil: 'steel', name: 'Service Lift' });
  b.room('liftHall', 48, 41, 6, 3, { h: 3, floor: 'concrete', wall: 'concrete', ceil: 'concrete', name: 'Lift Hall' });

  b.open('z', 28, 50, 4, { h: 2.8 });
  b.open('x', 28, 24, 3, { h: 3 }); b.open('x', 28, 35, 3, { h: 3 });
  b.door('vaultDoor', 'x', 32, 29, 2, { style: 'steel', h: 2.5 });
  b.door('editDoor', 'x', 32, 44, 1); b.door('listenDoor', 'x', 28, 45, 1, { style: 'padded' });
  b.open('z', 29, 21, 2, { h: 2.6 }); b.room('spineTop', 28, 20, 4, 1, { h: 3, floor: 'lino', wall: 'concrete', ceil: 'concrete', noWay: true, name: 'Central Aisle' });
  b.open('z', 28, 20, 4, { h: 2.8 });
  b.door('recordsDoor', 'x', 22, 18, 1); b.door('vaultBack', 'z', 48, 22, 1, { style: 'metal' });
  b.room('vaultLobby', 47, 20, 3, 2, { h: 3, floor: 'concrete', wall: 'concrete', ceil: 'concrete', noWay: true, name: 'Service Passage' });
  b.open('z', 47, 20, 3, { h: 2.6 });
  b.room('listenGap', 10, 43, 2, 2, { h: 2.4, floor: 'concrete', wall: 'brick', ceil: 'concrete', noWay: true, name: 'Behind the Wall' });
  b.door('secretPanel', 'x', 12, 43, 1, { style: 'secret', locked: true, sealed: 'The wall here sounds hollow.' }); b.open('x', 10, 43, 1, { h: 2.1 });
  b.open('x', 8, 49, 2, { h: 2.2 }); b.open('x', 5, 49, 2, { h: 2.2 }); b.open('x', 5, 4, 3, { h: 2.2 });
  b.door('chamberDoor', 'x', 26, 5, 1, { style: 'steel' });
  b.door('chamberFront', 'z', 38, 16, 2, { style: 'steel', locked: true, sealed: 'No handle on this side.' }); b.room('chamberGap', 38, 16, 2, 1, { h: 3, floor: 'concrete', wall: 'concrete', ceil: 'concrete', noWay: true, name: 'Service Passage' }); b.open('z', 38, 17, 2, { h: 2.6 });
  b.open('x', 48, 41, 3, { h: 2.6 }); b.door('liftDoor', 'x', 54, 41, 2, { style: 'steel', locked: true, sealed: 'The lift has no power.' });

  b.point('start', 30, 54.5, 0); b.point('chamber', 39, 12, 0);
  b.prop('sign', 30, 50.4, N, { v: 9, y: 2.8 }); b.prop('desk', 32.1, 53, E); b.prop('chair', 31, 53, W); b.prop('cabinet', 27.4, 54.8, W); b.prop('panel', 27.2, 52.4, W, { charge: 1 }); b.obj('charge1', 'charge', 27.35, 52.4, { y: 1.2 });
  b.obj('doc_index', 'doc', 32, 53, { y: 0.84, doc: 'index' }); b.prop('papers', 32, 53, 0, { y: 0.78, scale: 0.5 });
  b.light(30, 53, { int: 1.1, range: 8, circuit: 'always', kind: 'tube', y: 3.2 });
  for (let z = 24; z < 50; z += 6) b.light(30, z, { int: 0.9, range: 8, circuit: 'always', kind: 'tube', y: 3.8, flicker: z === 36 ? 0.7 : 0.05 });
  for (let i = 0; i < 6; i++) b.prop('pipes', 28.25, 23 + i * 4.6, W);

  // Stacks: four aisles of shelves with gaps to duck through. Gaps move between playthroughs.
  for (let c = 0; c < 5; c++) { const gap = rng.int(1, 4); for (let i = 0; i < 6; i++) { if (i === gap) continue; b.prop('filmShelf', 8.4 + c * 4, 24.4 + i * 2.15 + 1.2, W, { v: rng.int(0, 7) }); } }
  for (const x of [10.4, 18.4, 25]) for (const z of [27, 35]) b.light(x, z, { int: 0.8, range: 8, circuit: 'always', kind: 'bulb', y: 4.4, flicker: rng.chance(0.4) ? 0.5 : 0 });
  b.prop('crate', 26.6, 23, 0); b.prop('reels', 14.4, 31, 0.4); b.prop('stool', 6.8, 39, 0); lockerAt(b, 'hideA', 27.4, 32, E); lockerAt(b, 'hideA2', 10, 39.4, S);
  scatter(b, rng, 'stacksA', ['reels', 'papers', 'filmStrand', 'debris', 'puddle'], 22);
  // Vault
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) if (!(r === 1 && i === 2)) b.prop('filmShelf', 37 + i * 2.1, 24.6 + r * 5.2 + (r > 0 ? 0.6 : 0), 0, { v: rng.int(0, 7), cold: 1 });
  b.row('cabinet', 5, 51.5, 25, 0, 0.9, E); b.prop('editBench', 49, 37.2, S); b.light(42, 27.6, { int: 1.1, range: 9, circuit: 'always', kind: 'tube', color: 0xa8d4ff, y: 4.6 }); b.light(48, 34, { int: 1.0, range: 9, circuit: 'always', kind: 'tube', color: 0xa8d4ff, y: 4.6, flicker: 0.3 }); b.light(36, 34, { int: 0.7, range: 7, circuit: 'always', kind: 'tube', color: 0xa8d4ff, y: 4.6 });
  scatter(b, rng, 'vault', ['papers', 'reels', 'filmStrand', 'puddle'], 12); lockerAt(b, 'hideV', 33, 37.4, S);
  // Editing suite
  for (let i = 0; i < 3; i++) { b.prop('editBench', 35 + i * 4, 40.6, N, { v: i }); b.prop('stool', 35 + i * 4, 41.7, 0); }
  b.prop('smallProjector', 46.8, 46.2, E); b.obj('proj_edit', 'projector', 46.8, 46.2, { y: 1.2, screen: 'edit' }); b.prop('filmShelf', 40, 49.5, S); b.prop('filmShelf', 37.8, 49.5, S); b.prop('table', 42.6, 46, 0.1); b.prop('mannequin', 33.2, 48.8, 2.4, { v: 3 });
  b.obj('doc_cutter', 'doc', 42.6, 46, { y: 0.82, doc: 'cutter' }); b.prop('papers', 42.6, 46, 0, { y: 0.77, scale: 0.5 });
  b.light(39, 41.6, { int: 1, range: 6, circuit: 'always', color: 0xffd9a0, kind: 'lamp', y: 2.4 }); b.light(43, 46, { int: 1.1, range: 8, circuit: 'always', kind: 'tube' });
  for (let i = 0; i < 7; i++) b.prop('filmStrand', rng.range(33, 47), rng.range(42.5, 48.5), rng.range(0, 6));
  // Listening room
  b.prop('micPanel', 20, 42.6, N); b.obj('soundtrack', 'puzzle', 20, 42.75, { y: 1.2, puzzle: 'soundtrack', when: '!secretOpen', needsTeam: ['recording', 3], needText: 'The tape deck expects three recordings', prompt: 'Play the recordings' });
  b.prop('radio', 16, 42.8, N, { y: 0.78 }); b.prop('desk', 16, 42.7, N); for (const x of [16, 20, 24]) b.prop('armchair', x, 46.4, Math.PI); b.prop('shelf', 27.6, 49.6, E, { v: 5 }); b.prop('rug', 20, 46.4, 0, { v: 2 });
  b.light(20, 44.4, { int: 1.1, range: 8, circuit: 'always', color: 0xffb060, y: 2.9 }); b.light(15, 48.5, { int: 0.6, range: 6, circuit: 'always', color: 0xffb060, y: 2.9 }); scatter(b, rng, 'listening', ['papers', 'filmStrand'], 6);
  b.prop('smallProjector', 26.6, 43.4, W); b.obj('proj_listen', 'projector', 26.6, 43.4, { y: 1.2, screen: 'listen' });
  // Records
  b.row('cabinet', 6, 7, 10.45, 0.75, 0, N); b.row('cabinet', 5, 14, 10.45, 0.75, 0, N); b.prop('desk', 12, 15, 0); b.prop('chair', 12, 14, N); b.prop('desk', 17, 15, 0); b.prop('bookcase', 6.3, 14, W); b.prop('bookcase', 6.3, 15.3, W); b.prop('clock', 6.4, 18.6, W);
  b.obj('doc_attendance', 'doc', 12, 15.1, { y: 0.84, doc: 'attendance' }); b.prop('papers', 12, 15.1, 0.4, { y: 0.79, scale: 0.6 }); b.light(13, 15, { int: 1.1, range: 9, circuit: 'always', kind: 'tube', flicker: 0.15 }); lockerAt(b, 'hideR', 20.6, 10.4, N); scatter(b, rng, 'records', ['papers', 'papers', 'debris'], 10);
  b.light(30, 18.5, { int: 0.6, range: 7, circuit: 'always', kind: 'bulb', flicker: 0.4 }); b.light(44, 18.5, { int: 0.6, range: 7, circuit: 'always', kind: 'bulb' }); b.row('pipes', 12, 24, 17.2, 2.2, 0, N); scatter(b, rng, 'loopN', ['puddle', 'debris', 'blood'], 9);
  // Secret passage and chamber
  for (const [x, z] of [[9, 46], [3.5, 46], [3.5, 34], [3.5, 22], [3.5, 10], [10, 5.5], [20, 5.5]]) b.light(x, z, { int: 0.5, range: 6, circuit: 'always', kind: 'bulb', y: 2.2, flicker: 0.3, color: 0xffa050 });
  scatter(b, rng, 'secret2', ['debris', 'papers', 'blood', 'puddle'], 16); scatter(b, rng, 'secretTop', ['debris', 'papers'], 8);
  b.obj('doc_wall', 'doc', 2.2, 28, { y: 1.5, doc: 'wall', prompt: 'Read the scratches' });
  b.prop('bigScreen', 39, 1.5, N, { screen: 'chamber', scale: 0.7, y: 0.4 }); b.collider(39, 1.4, 13, 0.4, 2);
  b.prop('projector', 39, 13.6, S); b.row('chair', 5, 36.6, 8, 1.2, 0, S); b.prop('generator', 28, 12.6, W); b.prop('generator', 50, 12.6, E); b.prop('monolith', 30, 3.2, 0.3); b.prop('monolith', 48, 3.2, -0.3); b.prop('bodybag', 47, 10, 1.4); b.prop('bodybag', 48.4, 9.6, 1.5);
  b.prop('panel', 26.2, 9.4, W, { v: 2 }); b.prop('panel', 51.8, 9.4, E, { v: 2 });
  b.obj('leverL', 'lever', 26.4, 9.4, { y: 1.2, group: 'chamber', prompt: 'Throw the left breaker' }); b.obj('leverR', 'lever', 51.6, 9.4, { y: 1.2, group: 'chamber', prompt: 'Throw the right breaker' });
  b.light(39, 3.4, { int: 3, range: 16, y: 3.4, color: 0xff5040, circuit: 'crimson', kind: 'none', flicker: 0.1 }); b.light(30, 9, { int: 0.9, range: 9, circuit: 'always', color: 0xff7040, y: 4, kind: 'bulb' }); b.light(48, 9, { int: 0.9, range: 9, circuit: 'always', color: 0xff7040, y: 4, kind: 'bulb', flicker: 0.3 });
  scatter(b, rng, 'chamber', ['filmStrand', 'debris', 'papers', 'glass', 'blood'], 16);
  b.obj('doc_experiment', 'doc', 39, 13.4, { y: 1.5, doc: 'experiment' });
  b.obj('crimsonPortal', 'portal', 39, 2.3, { y: 1.5, r: 3.4, to: 'crimson', point: 'start', when: 'chamberOn', prompt: 'Step into the picture', gather: true });
  // Lift
  b.light(51, 42.5, { int: 0.7, range: 7, circuit: 'always', kind: 'bulb', flicker: 0.4 }); b.light(56, 42, { int: 1, range: 6, circuit: 'lift', kind: 'tube' });
  b.prop('panel', 57.8, 42, E); b.obj('liftUp', 'portal', 57.6, 42, { y: 1.2, to: 'streets', point: 'start', when: 'crimsonDone', prompt: 'Take the lift to street level', gather: true });
  scatter(b, rng, 'liftHall', ['puddle', 'debris'], 4);

  b.obj('reel4', 'reel', 51.2, 37, { y: 0.1, reel: 4 });
  hideItems(b, rng, [[14.4, 24, 0.08], [26.6, 23, 0.88], [7, 32, 0.08], [22.4, 38.8, 0.08], [49, 37.2, 0.88], [44, 22.8, 0.08], [35, 40.7, 0.88], [43, 40.7, 0.88], [17, 15.2, 0.84], [8.5, 10.6, 1.46], [50.6, 23, 0.08], [27.4, 19.4, 0.08], [16, 42.8, 0.84], [51, 18, 0.08]],
    [['rec1', 'recording', { log: 1 }], ['rec2', 'recording', { log: 2 }], ['rec3', 'recording', { log: 3 }], ['bat1', 'battery'], ['bat2', 'battery'], ['med1', 'medkit'], ['tonic1', 'tonic'], ['flash1', 'flash']]);

  b.script = {
    enter(s) { if (s.flags.chamberOn) s.circuit('crimson', true); if (s.flags.crimsonDone) { s.circuit('lift', true); s.lockDoor('liftDoor', false); s.lockDoor('chamberFront', false); } if (s.flags.secretOpen) { s.lockDoor('secretPanel', false); s.openDoor('secretPanel', true); } },
    lever: { chamber(s) { s.set('chamberOn'); s.circuit('crimson', true); s.cine('chamber'); s.sound('projectorStart', 39, 13, 2); s.noise(39, 13, 40, 'projector'); s.say('voss', 'No audience. No screen. Only light, and whatever it lands on.', 6); } },
    use: {},
  };
  return b.finalize();
}

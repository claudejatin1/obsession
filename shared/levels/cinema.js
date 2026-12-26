// THE ECLIPSE. The hub of the campaign: chapters 0-2, 5 and 7 all happen here, and it changes each time.
import { Level } from '../level.js';
import { N, S, E, W, scatter, hideItems, lockerAt } from './util.js';

export const ROWS = 13, SEATS = 26, ROW_Z = 19.5, ROW_PITCH = 1.5;
export const seatX = (n) => (n < 13 ? 30.3 + n * 0.65 : 41.9 + (n - 13) * 0.65);
export const rowZ = (r) => ROW_Z + r * ROW_PITCH;
export const seatName = (r, n) => `${String.fromCharCode(65 + r)}-${n + 1}`;

export function buildCinema({ rng, chapter }) {
  const late = chapter >= 5, final = chapter >= 7;
  const b = new Level('cinema', 84, 82, { mood: final ? 'final' : late ? 'frame13' : 'eclipse' });

  // ---- rooms ----------------------------------------------------------------
  b.room('forecourt', 24, 70, 32, 11, { h: 11, floor: 'asphalt', wall: 'brick', outdoor: true, name: 'Blackwood, outside the Eclipse', surface: 'wet' });
  b.room('vestibule', 35, 66, 10, 4, { h: 4, floor: 'checker', wall: 'deco', ceil: 'gold', name: 'Grand Entrance' });
  b.room('lobby', 26, 50, 28, 16, { h: 6.5, floor: 'carpet', wall: 'deco', ceil: 'gold', name: 'Lobby' });
  b.room('ticket', 37, 60, 6, 3, { h: 3, floor: 'wood', wall: 'panel', name: 'Ticket Booth' });
  b.room('concession', 54, 52, 11, 11, { h: 3.6, floor: 'checker', wall: 'tile', name: 'Concession Stand' });
  b.room('corrW', 23, 20, 3, 46, { h: 3, floor: 'carpet', wall: 'damask', name: 'West Corridor' });
  b.room('corrE', 54, 20, 3, 32, { h: 3, floor: 'carpet', wall: 'damask', name: 'East Corridor' });
  b.room('mens', 14, 60, 9, 6, { floor: 'tile', wall: 'tile', name: 'Gentlemen' });
  b.room('womens', 14, 54, 9, 6, { floor: 'tile', wall: 'tile', name: 'Ladies' });
  b.room('storage', 14, 46, 9, 8, { floor: 'concrete', wall: 'concrete', ceil: 'concrete', name: 'Storage' });
  b.room('screen2', 9, 28, 14, 14, { h: 4.6, floor: 'carpet', wall: 'velvet', ceil: 'dark', name: 'Screen Two' });
  b.room('screen3', 57, 28, 14, 14, { h: 4.6, floor: 'carpet', wall: 'velvet', ceil: 'dark', name: 'Screen Three' });
  b.room('office', 57, 43, 9, 8, { floor: 'wood', wall: 'panel', name: 'Manager\'s Office' });
  b.room('staff', 57, 20, 9, 7, { floor: 'lino', wall: 'plaster', name: 'Staff Room' });
  b.room('theatre', 28, 10, 24, 31, { top: 8.5, h: 8.5, floor: 'carpet', wall: 'velvet', ceil: 'dark', slope: { axis: 'z', a: 18, ya: -2.6, b: 41, yb: 0 }, name: 'Main Theatre' });
  b.room('tunnelL', 28, 41, 3, 9, { h: 3, floor: 'carpet', wall: 'velvet', ceil: 'dark', name: 'Theatre Entrance' });
  b.room('tunnelR', 49, 41, 3, 9, { h: 3, floor: 'carpet', wall: 'velvet', ceil: 'dark', name: 'Theatre Entrance' });
  b.room('cloak', 31, 44, 3, 6, { floor: 'wood', wall: 'panel', name: 'Cloakroom' });
  b.room('stairs', 46, 41, 3, 9, { top: 6.2, h: 3, floor: 'wood', wall: 'plaster', slope: { axis: 'z', a: 44, ya: 3, b: 49.5, yb: 0 }, name: 'Booth Stairs' });
  b.room('booth', 34, 41, 12, 7, { y: 3, h: 3, floor: 'wood', wall: 'plaster', ceil: 'concrete', name: 'Projection Booth' });
  b.room('sidehall', 52, 34, 2, 2, { top: 3, h: 3, slope: { axis: 'x', a: 52, ya: -0.7, b: 54, yb: 0 }, wall: 'velvet', floor: 'carpet', ceil: 'dark', name: 'Side Exit' });
  b.room('maint', 6, 17, 17, 3, { h: 2.8, floor: 'concrete', wall: 'concrete', ceil: 'concrete', name: 'Maintenance Corridor' });
  b.room('maintE', 23, 17, 3, 3, { h: 2.8, floor: 'concrete', wall: 'concrete', ceil: 'concrete', name: 'Maintenance Corridor' });
  b.room('electrical', 6, 9, 9, 8, { h: 3.2, floor: 'concrete', wall: 'concrete', ceil: 'concrete', name: 'Electrical Room' });
  b.room('downstairs', 18, 10, 3, 7, { top: 2.8, h: 3, slope: { axis: 'z', a: 10.5, ya: -3.2, b: 16.5, yb: 0 }, floor: 'concrete', wall: 'concrete', ceil: 'concrete', name: 'Basement Stairs' });
  b.room('basement', 8, 0, 16, 9, { y: -3.2, h: 3, floor: 'concrete', wall: 'brick', ceil: 'concrete', name: 'Basement', surface: 'wet' });
  b.room('downfoot', 18, 9, 3, 1, { y: -3.2, h: 3, top: 2.8, floor: 'concrete', wall: 'concrete', ceil: 'concrete', noWay: true, name: 'Basement Stairs' });
  b.room('crawl', 24, 5, 4, 2, { h: 2.4, top: -0.3, slope: { axis: 'x', a: 24.5, ya: -3.2, b: 27.5, yb: -2.6 }, floor: 'concrete', wall: 'brick', ceil: 'concrete', name: 'Service Crawl' });
  b.room('backstage', 28, 4, 24, 5, { y: -2.6, h: 9, floor: 'wood', wall: 'brick', ceil: 'dark', name: 'Behind the Screen' });
  b.room('wing', 29, 9, 2, 1, { y: -2.6, h: 2.4, floor: 'wood', wall: 'brick', ceil: 'dark', noWay: true, name: 'Stage Door' });
  b.room('ladder', 54, 17, 3, 3, { h: 3.4, floor: 'concrete', wall: 'concrete', ceil: 'concrete', name: 'Roof Access' });
  b.room('roof', 60, 1, 22, 14, { y: 9, h: 1.1, floor: 'asphalt', wall: 'brick', outdoor: true, name: 'Rooftop', surface: 'wet' });

  // ---- openings -------------------------------------------------------------
  b.door('frontDoors', 'z', 38, 70, 4, { style: 'double', h: 2.8, locked: true });
  b.open('z', 37, 66, 6, { h: 3.2 });
  b.door('ticketDoor', 'x', 43, 61, 1);
  b.window('z', 38, 63, 4, { y0: 1.05, h: 2.2 });
  b.open('x', 54, 54, 6, { h: 3 });
  b.open('x', 26, 56, 3, { h: 2.7 }); b.open('x', 54, 50, 2, { h: 2.6 });
  b.door('mensDoor', 'x', 23, 62, 1); b.door('womensDoor', 'x', 23, 56, 1); b.door('storageDoor', 'x', 23, 49, 1, { style: 'metal' });
  b.door('screen2Door', 'x', 23, 34, 2, { style: 'padded' }); b.door('screen3Door', 'x', 57, 34, 2, { style: 'padded' });
  b.door('officeDoor', 'x', 57, 46, 1, { locked: !late, key: 'officekey' });
  b.door('staffDoor', 'x', 57, 23, 1);
  b.open('z', 28, 50, 3, { h: 2.6 }); b.open('z', 49, 50, 3, { h: 2.6 });
  b.door('theatreL', 'z', 29, 41, 2, { style: 'padded', isOpen: late }); b.door('theatreR', 'z', 49, 41, 2, { style: 'padded', isOpen: late });
  b.door('cloakDoor', 'z', 32, 50, 1);
  b.door('stairsDoor', 'z', 47, 50, 1, { locked: !late, key: 'boothkey', style: 'metal' });
  b.open('x', 46, 42, 1, { h: 2.2 });
  b.window('z', 38, 41, 4, { y0: 1.1, h: 2.0 });
  b.door('sideExit', 'x', 52, 34, 2, { style: 'padded' }); b.open('x', 54, 34, 2, { h: 2.4 });
  b.door('maintDoor', 'z', 24, 20, 1, { style: 'metal' }); b.open('x', 23, 17, 3, { h: 2.8 });
  b.door('electricalDoor', 'z', 10, 17, 1, { style: 'metal' }); b.open('z', 18, 17, 3, { h: 2.6 });
  b.open('z', 18, 10, 3, { h: 2.6 }); b.open('z', 18, 9, 3, { h: 2.6 });
  b.open('x', 24, 5, 2, { h: 2 }); b.door('crawlGate', 'x', 28, 5, 1, { style: 'metal', locked: !late, sealed: 'Something heavy leans against the other side.' });
  b.open('z', 29, 9, 2, { h: 2.4 }); b.door('stageDoor', 'z', 29, 10, 1, { style: 'metal', locked: !late, sealed: 'Bolted from behind the screen.' });
  b.door('ladderDoor', 'z', 55, 20, 1, { style: 'metal' });

  // ---- forecourt -----------------------------------------------------------
  b.prop('marquee', 40, 71.0, N, { y: 4.2 });
  b.prop('kiosk', 33.2, 72.4, N); b.prop('streetlamp', 29, 77, 0); b.prop('streetlamp', 51, 77, 0);
  b.prop('car', 47.5, 78.6, W, { v: 1 }); b.prop('bench', 47, 71.4, N); b.prop('bin', 45.2, 71.6, 0); b.prop('hydrant', 31, 78.4, 0);
  for (const x of [35.5, 44.5]) b.prop('poster', x, 70.13, N, { v: x | 0, y: 0.1 });
  scatter(b, rng, 'forecourt', ['puddle', 'papers', 'puddle', 'debris'], 14);
  b.light(29, 77, { y: 4.3, int: 2.2, range: 14, color: 0xffb46a, circuit: 'always', kind: 'street' });
  b.light(51, 77, { y: 4.3, int: 2, range: 14, color: 0xffb46a, circuit: 'always', kind: 'street', flicker: 0.4 });
  b.light(40, 72.4, { y: 3.7, int: 2.4, range: 12, color: 0xff5a3c, circuit: 'always', kind: 'neon', flicker: 0.15 });
  b.light(33.2, 74, { y: 2.9, int: 2.6, range: 8, color: 0xffd08a, circuit: 'always', kind: 'none' });
  b.obj('ticket', 'item', 33.2, 73.12, { y: 1.18, kind: 'ticket', prompt: 'Take the ticket with your name on it', script: true });
  b.obj('doc_poster', 'doc', 35.5, 70.2, { y: 1.5, doc: 'poster', prompt: 'Look at the poster' });
  b.point('start', 40, 79.4, 0); b.zone('enter', 27, 51, 26, 13);

  // ---- vestibule and lobby ---------------------------------------------------
  for (const x of [35.8, 44.2]) { b.prop('plant', x, 67.0, 0); b.prop('poster', x, 69.87, S, { v: x * 3 | 0 }); }
  b.prop('chandelier', 40, 55.5, 0, { y: 6.5 });
  for (const [x, z] of [[33, 52.2], [47, 52.2]]) b.prop('sofa', x + 2.2, z, N, { v: 1 });
  for (const x of [31.6, 48.4]) for (const z of [54, 61]) b.prop('pillar', x, z, 0, { v: 1 });
  for (let i = 0; i < 4; i++) { b.prop('ropePost', 36.2 + i * 2.5, 58.4, 0, { v: i < 3 ? 1 : 0 }); }
  b.prop('clock', 40, 50.4, N); b.prop('roundTable', 29, 63, 0); b.prop('chair', 28.1, 63, W); b.prop('chair', 29.9, 63.2, E + 0.4);
  b.prop('piano', 52.9, 64, E); b.prop('stool', 51.8, 64, 0);
  for (const [x, z, r, v] of [[26.13, 53, W, 1], [26.13, 61, W, 2], [53.87, 63.6, E, 3], [34.6, 50.13, N, 4], [45.4, 50.13, N, 5]]) b.prop('poster', x, z, r, { v });
  b.prop('mannequin', 27.2, 64.8, 2.4, { v: 1 }); b.prop('trash', 53.3, 57.0, 0);
  scatter(b, rng, 'lobby', ['papers', 'debris', 'glass', 'papers'], 16);
  b.light(40, 56, { y: 5.0, int: 3, range: 16, kind: 'chandelier' });
  for (const [x, z, r] of [[26.2, 58.5, W], [26.2, 55, W], [53.8, 61.7, E], [53.8, 53, E]]) b.light(x, z, { y: 2.3, int: 1.2, range: 7, kind: 'sconce', rot: r });
  b.light(40, 65.5, { y: 3.0, int: 0.9, range: 9, color: 0xff3a22, circuit: 'always', kind: 'exit', rot: S });
  b.light(28.6, 50.3, { y: 2.85, int: 0.7, range: 8, color: 0xff3a22, circuit: 'always', kind: 'exit', rot: N });
  b.light(40, 68, { y: 3.5, int: 0.8, range: 8, circuit: 'always', flicker: 0.5 });
  b.prop('desk', 40, 62.35, S); b.prop('stool', 40, 61.5, 0); b.prop('cabinet', 37.5, 60.6, W); b.prop('register', 39, 62.4, S, { y: 0.78 });
  b.light(40, 61.3, { y: 2.6, int: 1, range: 5, circuit: 'always', color: 0xffc67a, flicker: 0.25 });
  b.obj('flashlight', 'item', 40.6, 62.2, { y: 0.85, kind: 'flashlight', prompt: 'Take the usher\'s flashlight' });
  b.obj('doc_invite', 'doc', 39.9, 62.3, { y: 0.82, doc: 'boxoffice' });
  b.prop('papers', 39.9, 62.3, 0.2, { y: 0.79, scale: 0.35 });
  b.point('lobby', 40, 57.2, 0);

  // ---- concession -----------------------------------------------------------
  for (let i = 0; i < 3; i++) b.prop(i === 1 ? 'glassCase' : 'counter', 58.2, 54.4 + i * 2.05, W + Math.PI, { v: i });
  b.prop('popcorn', 63.9, 54, E); b.prop('counter', 63.9, 56.4, E); b.prop('register', 58.2, 58.4, E, { y: 1.08 });
  b.prop('shelf', 62, 52.4, N, { v: 2 }); b.prop('shelf', 60.6, 52.4, N, { v: 3 }); b.prop('boxes', 63.8, 61.8, 0.2); b.prop('trash', 55.2, 61.8, 0);
  b.prop('roundTable', 56.4, 60.9, 0); b.prop('stool', 57.3, 61.4, 0);
  b.prop('poster', 60, 62.87, S, { v: 6 }); scatter(b, rng, 'concession', ['papers', 'glass', 'debris'], 9);
  b.light(56.8, 57, { int: 1.4, range: 8, y: 3.2, color: 0xffe2b0 }); b.light(62, 57, { int: 1.4, range: 8, y: 3.2, color: 0xffe2b0, flicker: 0.2 });
  b.obj('doc_menu', 'doc', 58.15, 56.5, { y: 1.3, doc: 'menu' });

  // ---- corridors --------------------------------------------------------------
  for (let z = 24; z < 64; z += 8) { b.light(24.5, z, { int: 0.9, range: 7, flicker: z === 40 ? 0.6 : 0 }); if (z < 50) b.light(55.5, z, { int: 0.9, range: 7, flicker: z === 32 ? 0.6 : 0 }); }
  for (const [x, z, r, v] of [[23.13, 44.5, W, 7], [25.87, 30, E, 8], [23.13, 24, W, 9], [54.13, 40, W, 10], [54.13, 26, W, 11], [56.87, 31, E, 12]]) b.prop('poster', x, z, r, { v });
  b.prop('bench', 25.5, 52, E); b.prop('plant', 25.4, 65.2, 0); b.prop('trash', 23.5, 46, 0); b.prop('chair', 54.5, 44, W); b.prop('cabinet', 56.5, 38, E);
  lockerAt(b, 'hideW', 25.6, 42, E); lockerAt(b, 'hideE', 54.4, 29, W);
  scatter(b, rng, 'corrW', ['papers', 'debris', 'puddle'], 12); scatter(b, rng, 'corrE', ['papers', 'debris', 'blood'], 8);

  // ---- bathrooms -------------------------------------------------------------
  for (const [id, z0] of [['mens', 60], ['womens', 54]]) {
    for (let i = 0; i < 3; i++) { b.prop('sink', 19 + i * 1.1, z0 + 0.35, N); b.prop('toilet', 14.8 + i * 1.35, z0 + 5.4, S); b.prop('stall', 15.45 + i * 1.35, z0 + 5.2, 0); }
    b.prop('mirror', 20.1, z0 + 0.12, N, { live: id }); b.prop('trash', 22.5, z0 + 0.6, 0);
    b.light(18.5, z0 + 3, { int: 1.2, range: 8, color: 0xd8f0e0, kind: 'tube', flicker: id === 'mens' ? 0.5 : 0 });
    scatter(b, rng, id, ['puddle', 'papers', 'glass'], 5);
  }
  b.obj('doc_mirror', 'doc', 20.1, 54.3, { y: 1.5, doc: 'mirror', prompt: 'Read the writing on the mirror' });

  // ---- storage and cloakroom ----------------------------------------------------
  b.prop('shelf', 15, 46.4, N, { v: 1 }); b.prop('shelf', 16.4, 46.4, N, { v: 4 }); b.prop('filmShelf', 19, 46.5, N);
  b.prop('crate', 14.8, 52.8, 0.2); b.prop('boxes', 16, 53.1, 0); b.prop('crate', 15, 51.6, 0.5); b.row('seatBroken', 3, 19, 52.6, 0.7, 0, 0.3); b.prop('mannequin', 21.8, 52.9, S, { v: 2 });
  b.prop('barrel', 21.9, 46.7, 0); b.prop('whitesheet', 18, 49.6, 0.4); scatter(b, rng, 'storage', ['debris', 'papers', 'glass'], 7);
  b.light(18.5, 50, { int: 1, range: 7, kind: 'bulb', flicker: 0.2 }); lockerAt(b, 'hideStorage', 14.5, 49.2, W);
  b.prop('wardrobe', 32.5, 44.45, N); b.prop('boxes', 31.6, 46.4, 0); b.light(32.5, 47, { int: 0.8, range: 5, kind: 'bulb' });

  // ---- small screens ----------------------------------------------------------
  for (const [id, x0, m] of [['screen2', 9, 1], ['screen3', 57, -1]]) {
    const sx = m > 0 ? x0 + 0.35 : x0 + 13.65, rot = m > 0 ? W : E;
    b.prop('screenSmall', sx, 35, rot, { screen: id });
    for (let r = 0; r < 5; r++) for (const [zc, n] of [[31.1, 6], [38.9, 6]]) {
      const x = m > 0 ? x0 + 4 + r * 1.5 : x0 + 10 - r * 1.5;
      for (let i = 0; i < n; i++) b.prop(rng.chance(0.08) ? 'seatBroken' : 'seat', x, zc - 1.6 + i * 0.65, rot + Math.PI, { v: rng.int(0, 3) });
      b.collider(x, zc, 0.6, 3.9, 1);
    }
    b.prop('smallProjector', m > 0 ? x0 + 12.4 : x0 + 1.6, 37.2, m > 0 ? E : W, { v: 1 });
    b.light(x0 + 7, 35, { int: 0.7, range: 11, y: 4, color: 0xffb070 });
    scatter(b, rng, id, ['papers', 'debris', 'glass'], 7);
    b.prop('curtain', m > 0 ? x0 + 0.3 : x0 + 13.7, 31.4, rot); b.prop('curtain', m > 0 ? x0 + 0.3 : x0 + 13.7, 38.6, rot);
    b.obj('proj_' + id, 'projector', m > 0 ? x0 + 12.4 : x0 + 1.6, 37.2, { y: 1.2, screen: id, needCircuit: 'main', when: late ? '!align' : undefined });
    if (late) b.obj('align_' + id, 'puzzle', m > 0 ? x0 + 12.4 : x0 + 1.6, 37.2, { y: 1.2, puzzle: 'align', part: id === 'screen2' ? 1 : 2, when: 'filmFetched', prompt: 'Adjust this projector' });
  }

  // ---- office and staff room ------------------------------------------------------
  b.prop('desk', 62, 47.2, W); b.prop('chair', 63, 47.3, E); b.prop('cabinet', 65.5, 44, E); b.prop('cabinet', 65.5, 44.8, E); b.prop('bookcase', 61, 43.35, N, { v: 1 }); b.prop('bookcase', 62.3, 43.35, N, { v: 2 });
  b.prop('sofa', 60, 50.4, S, { v: 2 }); b.prop('lamp', 62, 47.8, 0, { y: 0.0, x: 58, z: 50.4 }); b.prop('rug', 61.6, 47.2, 0, { v: 1 }); b.prop('painting', 65.87, 47.5, E, { v: 1 }); b.prop('payphone', 58, 43.7, N);
  b.prop('papers', 62, 47.2, 0.3, { y: 0.79, scale: 0.6 }); scatter(b, rng, 'office', ['papers', 'papers', 'debris'], 6);
  b.light(61.5, 47, { int: 1.3, range: 8, kind: 'lamp' });
  b.obj('boothkey', 'item', 62, 47.6, { y: 0.84, kind: 'boothkey' }); b.obj('doc_office', 'doc', 62, 46.9, { y: 0.82, doc: 'manager' });
  b.obj('phone', 'use', 58, 43.95, { y: 1.35, prompt: 'Answer the telephone', when: 'phoneRing' });
  b.prop('table', 61, 23.5, 0); b.prop('chair', 60.4, 24.4, S); b.prop('chair', 61.6, 24.4, S); b.prop('chair', 61, 22.6, N); b.prop('counter', 64, 20.5, N); b.prop('sofa', 65.4, 24, E);
  b.row('locker', 3, 58, 26.6, 0.8, 0, S); lockerAt(b, 'hideStaff', 61.4, 26.6, S); b.prop('tv', 58, 20.6, N);
  b.light(61, 23.5, { int: 1.2, range: 8, kind: 'tube', color: 0xdde8d8, flicker: 0.1 }); scatter(b, rng, 'staff', ['papers', 'debris'], 5);
  b.obj('doc_roster', 'doc', 61, 23.5, { y: 0.84, doc: 'roster' }); b.prop('papers', 61, 23.5, 0, { y: 0.77, scale: 0.5 });

  // ---- theatre -------------------------------------------------------------
  for (let r = 0; r < ROWS; r++) {
    for (let n = 0; n < SEATS; n++) b.prop(rng.chance(0.03) ? 'seatBroken' : 'seat', seatX(n), rowZ(r), S, { v: rng.int(0, 3) });
    for (const cx of [34.2, 45.8]) b.collider(cx, rowZ(r), 8.5, 0.62, 1);
    b.prop('sign', 39.35, rowZ(r), W, { scale: 0.18, row: String.fromCharCode(65 + r) });
  }
  b.prop('bigScreen', 40, 10.35, N, { screen: 'main', y: 0.7 }); b.collider(40, 10.3, 18.6, 0.5, 2);
  for (const x of [30.6, 49.4]) for (let i = 0; i < 1; i++) b.prop('curtain', x, 10.6, N, { tall: 1 });
  b.prop('reels', 36, 13, 0.4); scatter(b, rng, 'theatre', ['papers', 'debris', 'papers', 'glass'], 26);
  for (const z of [16, 25, 34]) for (const [x, r] of [[28.2, W], [51.8, E]]) b.light(x, z, { y: 3.0, int: 1.2, range: 9, kind: 'sconce', rot: r, color: 0xff9a58 });
  b.light(40, 14, { y: 3.2, int: 3.4, range: 22, color: 0xbfd0ff, circuit: 'screen', kind: 'none', flicker: 0.12 });
  b.light(51.7, 37, { y: 2.6, int: 0.7, range: 8, color: 0xff3a22, circuit: 'always', kind: 'exit', rot: E });
  b.light(29.6, 12, { y: 2.6, int: 0.6, range: 7, color: 0xff3a22, circuit: 'always', kind: 'exit', rot: N });
  b.zone('theatre', 29, 24, 22, 16); b.point('theatre', 40, 15.2, S); b.point('back', 40, 38.6, 0);

  // Audience: a few living people sit among the shapes. Seats are drawn from the seed.
  const taken = new Set(), figures = [];
  const seatPick = () => { for (;;) { const r = rng.int(2, 10), n = rng.pick([1, 3, 5, 8, 10, 11, 14, 15, 17, 19, 21, 24]); const k = r * 100 + n; if (!taken.has(k) && !taken.has(k + 1) && !taken.has(k - 1)) { taken.add(k); return [r, n]; } } };
  for (let i = 0; i < 10; i++) { const [r, n] = seatPick(); figures.push({ r, n, real: i < 3, who: i }); }
  b.figures = figures;
  if (chapter <= 2) figures.forEach((f, i) => b.obj('fig' + i, 'figure', seatX(f.n), rowZ(f.r), { y: 1.0, real: f.real, who: f.who, seat: seatName(f.r, f.n), when: 'audience', yaw: 0 }));
  if (final) for (let i = 0; i < 46; i++) { const [r, n] = [rng.int(0, 12), rng.int(0, 25)]; const k = 'm' + r + '_' + n; if (taken.has(k)) continue; taken.add(k); b.obj('crowd' + i, 'figure', seatX(n), rowZ(r), { crowd: true, yaw: 0, who: i, y: 1 }); }
  b.obj('screenPortal', 'portal', 40, 11.4, { y: 1.6, r: 4, to: 'lantern', point: 'start', when: 'screenOpen', prompt: 'Step into the picture', gather: true });
  if (late) {
    const cands = rng.sample(Array.from({ length: 11 }, (_, r) => r + 1), 5).map((r) => [r, rng.pick([12, 13, 11, 14])]);
    b.reserved = cands[0]; cands.forEach(([r, n], i) => b.obj('sit' + i, 'use', seatX(n), rowZ(r), { y: 0.8, r: 1.6, seat: seatName(r, n), right: i === 0, prompt: `Sit in ${seatName(r, n)}`, when: 'aligned' }));
    b.obj('negPortal', 'portal', 40, 8.6, { y: 1.5, to: 'negative', point: 'start', when: 'sat', prompt: 'Walk into the back of the screen', gather: true, r: 3 });
    b.light(40, 7.4, { y: 2, int: 2, range: 10, color: 0x8fb4ff, circuit: 'always', kind: 'none', flicker: 0.3 });
  }

  // ---- projection booth ----------------------------------------------------------
  b.prop('projector', 40, 42.6, S, { main: 1 }); b.prop('projector', 36.8, 42.6, S, { v: 1 }); b.prop('editBench', 36, 47.3, S); b.prop('filmShelf', 39.6, 47.5, S); b.prop('filmShelf', 41.8, 47.5, S); b.prop('stool', 36, 46.2, 0);
  b.prop('cabinet', 34.5, 44.4, W); b.prop('reels', 43.2, 47.0, 0.5); b.prop('panel', 45.8, 46, E); scatter(b, rng, 'booth', ['papers', 'reels', 'debris', 'filmStrand'], 9);
  b.light(40, 45, { int: 1.2, range: 8, y: 2.6, kind: 'bulb' }); b.light(36, 46.8, { int: 0.8, range: 4, y: 1.6, color: 0xffe6c0, kind: 'none' });
  b.obj('doc_booth', 'doc', 41.6, 47.05, { y: 1.3, doc: 'projectionist' });
  b.obj('splice', 'puzzle', 36, 47.1, { y: 1.1, puzzle: 'frames', when: '!spliced', prompt: 'Use the splicing bench', off: late });
  b.obj('mainProj', 'use', 40, 42.6, { y: 1.25, prompt: 'Thread and start the projector', when: late ? 'never' : 'spliced' });
  if (late && !final) b.obj('align_main', 'puzzle', 40, 42.6, { y: 1.25, puzzle: 'align', part: 0, when: 'filmFetched', prompt: 'Adjust the main projector' });
  if (final) {
    b.obj('finalcut', 'puzzle', 36, 47.1, { y: 1.1, puzzle: 'finalcut', when: '!cut', prompt: 'Edit the final reel' });
    b.obj('finalrun', 'use', 40, 42.6, { y: 1.25, prompt: 'Run the final reel', when: 'relit' });
    b.obj('breaker', 'use', 10.5, 9.35, { y: 1.3, prompt: 'Force the main breaker shut', when: 'blackout' });
  }
  b.point('booth', 43.6, 43.4, W);

  // ---- maintenance, basement, backstage, roof -----------------------------------------------
  b.row('pipes', 7, 7.5, 17.2, 2, 0, N, { y: 0 }); b.prop('barrel', 6.6, 19.4, 0); b.prop('crate', 14, 19.4, 0.2); b.light(12, 18.5, { int: 0.9, range: 7, kind: 'bulb', circuit: 'always', flicker: 0.5 }); b.light(24.5, 18.5, { int: 0.8, range: 6, kind: 'bulb' });
  scatter(b, rng, 'maint', ['puddle', 'debris', 'papers'], 8);
  b.prop('panel', 10.5, 9.2, N, { v: 1 }); b.prop('generator', 8, 14.4, W); b.prop('panel', 8.6, 9.2, N); b.prop('shelf', 14.6, 12, E); b.prop('barrel', 6.7, 10, 0);
  b.light(10.5, 11.5, { int: 0.9, range: 6, circuit: 'always', color: 0xff5030, kind: 'bulb', flicker: 0.2 }); scatter(b, rng, 'electrical', ['debris', 'puddle'], 4);
  b.obj('fusebox', 'puzzle', 10.5, 9.35, { y: 1.3, puzzle: 'power', when: '!power', needsTeam: ['fuse', 3], needText: 'Three fuses are missing', prompt: 'Restore the power' });
  b.obj('doc_wiring', 'doc', 8.6, 9.35, { y: 1.4, doc: 'wiring' });
  b.prop('boiler', 12, 1.6, 0); b.prop('boiler', 15, 1.6, 0); b.row('pipes', 7, 9.5, 0.2, 2, 0, N); b.prop('crate', 22.8, 1.2, 0.3); b.prop('crate', 22.4, 2.2, 0); b.prop('barrel', 9, 7.8, 0); b.prop('boxes', 10.4, 8, 0); b.prop('whitesheet', 21, 2, 1); b.prop('bodybag', 18.6, 1.7, 0.2);
  lockerAt(b, 'hideBase', 23.6, 8, E); scatter(b, rng, 'basement', ['puddle', 'puddle', 'debris', 'blood'], 11);
  b.light(12, 5, { int: 1, range: 8, kind: 'bulb' }); b.light(20, 5, { int: 1, range: 8, kind: 'bulb', flicker: 0.5 }); b.light(19.5, 13, { int: 0.7, range: 6, kind: 'bulb', y: 2.6 });
  b.prop('sign', 8.25, 4.5, W, { v: 9 }); b.obj('archiveDoor', 'portal', 8.25, 4.5, { y: 1.2, to: 'archive', point: 'start', needsTeam: ['archivekey', 1], needText: 'A steel door marked ARCHIVE. The lock is ice cold.', prompt: 'Unlock the archive', gather: true, look: 'steelDoor', yaw: W });
  b.prop('crate', 33, 4.7, 0.2); b.prop('boxes', 35, 4.8, 0); b.row('curtain', 10, 32, 8.7, 1.8, 0, S, { tall: 1 }); b.prop('whitesheet', 46, 5.4, 0); b.prop('mannequin', 48.4, 5, 0.3, { v: 3 }); b.prop('mannequin', 49.4, 5.4, -0.3, { v: 4 }); b.prop('shelf', 51.6, 7, E); b.prop('reels', 44, 5.2, 0);
  scatter(b, rng, 'backstage', ['debris', 'papers', 'filmStrand', 'blood'], 14); b.light(30, 6.5, { int: 0.7, range: 7, kind: 'bulb', circuit: 'always', flicker: 0.4 });
  b.obj('roofUp', 'portal', 55.5, 17.3, { y: 1.5, warp: [71, 12.8, 0], prompt: 'Climb to the roof', look: 'ladder', yaw: N }); b.light(55.5, 18.5, { int: 0.8, range: 5, kind: 'bulb' });
  b.obj('roofDown', 'portal', 71, 14.6, { y: 0.8, warp: [55.5, 18.9, S], prompt: 'Climb down', look: 'hatch', yaw: S });
  b.prop('acUnit', 65, 4, 0.1); b.prop('acUnit', 68, 5, 0); b.prop('tank', 78, 5, 0); b.prop('vent', 74, 9, 0); b.prop('vent', 63, 10, 0); b.prop('chair', 71, 2.6, S); scatter(b, rng, 'roof', ['puddle', 'puddle', 'debris'], 9);
  b.light(71, 13.5, { y: 2.4, int: 1.2, range: 10, color: 0xff6040, circuit: 'always', kind: 'none' });
  b.obj('doc_roof', 'doc', 71, 2.6, { y: 0.6, doc: 'rooftop' });

  // ---- collectibles and supplies ------------------------------------------------------
  b.obj('reel1', 'reel', 12.4, 40.6, { y: 0.1, reel: 1 }); b.obj('reel2', 'reel', 78, 8.2, { y: 0.1, reel: 2 }); b.obj('reel7', 'reel', 50.6, 5, { y: 0.1, reel: 7, when: late ? undefined : 'never' });
  const spots = [[15, 46.5, 1.12], [14.8, 52.8, 0.88], [19, 60.4, 0.98], [21.2, 54.4, 0.98], [63.9, 56.4, 1.16], [62, 52.5, 1.12], [61.4, 23.3, 0.84], [64, 20.6, 1.16], [22.4, 35.6, 0.08], [57.9, 41.2, 0.08], [32.4, 48.6, 0.08],
    [29, 63, 0.84], [53, 53.4, 0.08], [6.7, 10, 0.98], [25.5, 52, 0.55], [54.5, 44, 0.55], [14.6, 57.2, 0.08], [70.3, 29, 0.08], [9.8, 29, 0.08]];
  const items = [];
  if (chapter < 2) items.push(['fuse1', 'fuse'], ['fuse2', 'fuse'], ['fuse3', 'fuse'], ['officekey', 'officekey'], ['frame1', 'frame'], ['frame2', 'frame'], ['frame3', 'frame']);
  items.push(['bat1', 'battery'], ['bat2', 'battery'], ['med1', 'medkit'], ['tonic1', 'tonic'], ['flash1', 'flash'], ...(final ? [['bat3', 'battery'], ['med2', 'medkit'], ['flash2', 'flash'], ['flash3', 'flash']] : []));
  hideItems(b, rng, spots, items.map(([id, k]) => [id + '_' + chapter, k]));
  b.prop('panel', 25.85, 38, E, { charge: 1 }); b.obj('charge1', 'charge', 25.75, 38, { y: 1.2 }); b.prop('panel', 56.85, 50, E, { charge: 1 }); b.obj('charge2', 'charge', 56.75, 50, { y: 1.2 });

  if (late) { // the building has been re-dressed as a set
    b.row('mannequin', 5, 24.5, 26, 0, 7.6, 0, { v: 2 }); for (let i = 0; i < 10; i++) b.prop('filmStrand', rng.range(28, 52), rng.range(51, 62), rng.range(0, 6), { y: 0 });
    b.obj('film13', 'item', 40, 55.9, { y: 0.9, kind: 'frame', prompt: 'Take the frame with your face on it', script: true, when: '!filmFetched', off: final });
    b.prop('roundTable', 40, 55.6, 0);
  }

  b.script = {
    enter(s) {
      // Nobody gets in without a ticket, and nobody gets out once they are in.
      s.doorById('frontDoors').sealed = s.flags.inside ? 'It will not open.' : 'Tickets only. Yours is waiting at the red kiosk, to the left of these doors.';
      s.lockDoor('frontDoors', !!s.flags.inside || !s.team.ticket); if (s.flags.inside || !s.team.ticket) s.openDoor('frontDoors', false, true);
      if (late) { s.circuit('main', true); s.circuit('screen', true); }
      if (s.flags.power) s.circuit('main', true); if (s.flags.projecting) s.circuit('screen', true);
      if (s.flags.blackout) { s.circuit('main', false); s.circuit('screen', false); }
    },
    take: {
      ticket(s) { s.say('narr', 'SCREENING 001. ADMIT ONE. The name printed on the stub is yours.', 6); s.sound('neon', 40, 71); s.lockDoor('frontDoors', false); s.openDoor('frontDoors', true); s.screen('title'); },
      film13(s) { s.set('filmFetched'); s.say('narr', 'It is frame 13. You are in it, standing exactly where you are standing now.', 6); s.screen('live'); },
    },
    zone: {
      enter(s, p) {
        if (!s.flags.inside) { s.set('inside'); s.doorById('frontDoors').sealed = 'It will not open.'; s.bringInside(); s.openDoor('frontDoors', false); s.lockDoor('frontDoors', true); s.sound('slam', 40, 70, 3); s.cine('doors'); s.say('narr', 'The doors lock behind you.', 4); }
      },
      theatre(s) {
        if (s.flags.projecting && !s.flags.audience && s.chapter === 2) { s.set('audience'); s.cine('audience'); s.screen('viewer'); s.sound('stinger', 40, 20, 2); s.say('voss', 'Please. Remain seated. Three of you are still breathing.', 6); }
        if (final && !s.flags.finalEntered) { s.set('finalEntered'); s.cine('final'); s.say('voss', 'There you are. We kept your seat warm for twenty years.', 6); s.screen('live'); }
      },
    },
    use: {
      phone(s, p) { s.set('phoneRing', false); s.say('phone', 'A recording of your own voice reads out a seat number. Then it says: "Do not let them finish the film."', 8); s.sanity(p, -8); s.awardAll('answered'); },
      mainProj(s) { s.set('projecting'); s.circuit('screen', true); s.screen('leader'); s.sound('projectorStart', 40, 42); s.noise(40, 42, 30, 'projector'); s.cine('projector'); s.say('narr', 'Light pours through the port. Below, somebody coughs.', 5); },
      breaker(s) { s.set('blackout', false); s.set('relit'); s.circuit('main', true); s.circuit('screen', true); s.sound('powerUp', 10, 10, 3); s.noise(10, 10, 60); s.provokeAll(1); s.say('voss', 'It is coming down the stairs. It would like you to sit.', 5); },
      finalrun(s) { s.runFinal(); },
      ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => ['sit' + i, (s, p, o) => {
        if (o.right) { s.set('sat'); s.openDoor('stageDoor', true); s.lockDoor('stageDoor', false); s.lockDoor('crawlGate', false); s.cine('seat'); s.screen('future'); s.say('voss', 'Watch closely. This is the part where you stand up and go behind the screen.', 7); }
        else { s.say('narr', 'The seat is wet. Something sits down in the row behind you.', 4); s.sanity(p, -14); s.provoke(p, 0.35); s.sound('seat', p.x, p.z + 1.4); }
      }])),
    },
  };
  return b.finalize();
}

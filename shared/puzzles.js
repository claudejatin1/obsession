// Puzzle rules. `make` runs on the server from the session seed; only `pub` is ever sent to players.
import { Rng } from './rng.js';

export const FRAME_COUNT = 7;
export const CLIPS = [
  { id: 'invite', text: 'A ticket on a doormat', scene: 'ticket' }, { id: 'enter', text: 'The doors close', scene: 'doors' }, { id: 'archive', text: 'A man who moves in cuts', scene: 'shelves' },
  { id: 'house', text: 'The director at his desk', scene: 'desk' }, { id: 'negative', text: 'The other side of the screen', scene: 'negative' },
];
export const FINAL_CLIPS = [
  { id: 'seat', text: 'You take your seat', scene: 'seat' }, { id: 'burn', text: 'The print catches fire', scene: 'fire' }, { id: 'director', text: 'You sit down at the projector', scene: 'booth' }, { id: 'houselights', text: 'The house lights come up', scene: 'lights' },
];

export const PUZZLES = {
  // Close breakers so the loads add up to exactly the marked number.
  power: {
    title: 'Main panel',
    make(r) { let loads; do { loads = Array.from({ length: 7 }, () => r.int(3, 19)); } while (new Set(loads).size < 7); const on = r.sample([0, 1, 2, 3, 4, 5, 6], 3 + r.int(0, 1)); return { pub: { loads, target: on.reduce((a, i) => a + loads[i], 0) }, key: null }; },
    check(p, d) { const s = (d.on ?? []).filter((v, i, a) => Number.isInteger(v) && v >= 0 && v < 7 && a.indexOf(v) === i).reduce((a, i) => a + p.pub.loads[i], 0); return s === p.pub.target; },
    fail(s, p, pl) { s.sound('spark', pl.x, pl.z, 2); s.noise(pl.x, pl.z, 14); s.sanity(pl, -4); },
    done(s) { s.team.fuse = 0; s.set('power'); s.circuit('main', true); s.cine('power'); s.sound('powerUp', 10, 10, 3); s.say('narr', 'Every light in the building comes on, including the ones that were removed.', 5); },
  },
  // Order seven frames by the clock that is visible in each shot.
  frames: {
    title: 'Splicing bench',
    make(r) { const mins = []; let m = r.int(20, 34); for (let i = 0; i < FRAME_COUNT; i++) { m += r.int(1, 4); mins.push(m); } const order = r.shuffle([0, 1, 2, 3, 4, 5, 6]); return { pub: { cards: order.map((i) => ({ scene: i, min: mins[i] })), missing: [1, 3, 5] }, key: order }; },
    ready: (s) => (s.team.frame ?? 0) >= 3,
    check(p, d) { return Array.isArray(d.order) && d.order.length === FRAME_COUNT && d.order.every((c, i) => p.key[c] === i); },
    fail(s, p, pl) { s.sanity(pl, -3); s.say('narr', 'The strip jams. The clock in the picture does not agree with you.', 4); },
    done(s) { s.team.frame = 0; s.set('spliced'); s.sound('splice', 36, 47); s.say('narr', 'Seven frames. In the last one the seat is empty.', 5); },
  },
  // Three projectors each throw part of a message. Every player at a projector moves one layer.
  align: {
    title: 'Projector alignment',
    make(r) { return { pub: { layers: [0, 1, 2].map(() => ({ x: r.pick([-1, 1]) * r.range(0.35, 0.9), y: r.pick([-1, 1]) * r.range(0.25, 0.7), a: r.range(-0.5, 0.5) })), touched: [false, false, false] }, key: null }; },
    // `part` comes from the machine being used, so three rooms have to be visited.
    move(p, d, o) { const l = p.pub.layers[o.part], c = (v) => Math.max(-1, Math.min(1, Number(v) || 0)); l.x = c(d.x); l.y = c(d.y); l.a = c(d.a); p.pub.touched[o.part] = true; },
    check(p) { return p.pub.touched.every(Boolean) && p.pub.layers.every((l) => Math.abs(l.x) < 0.07 && Math.abs(l.y) < 0.07 && Math.abs(l.a) < 0.07); },
    extra: (s) => ({ message: s.level.reserved ? `YOUR SEAT ${String.fromCharCode(65 + s.level.reserved[0])}-${s.level.reserved[1] + 1}` : '' }),
    done(s) { s.set('aligned'); s.screen('message'); s.sound('stinger', 40, 20, 1); s.say('narr', 'Three pictures become one. It is a seat number.', 5); },
  },
  // Repeat the melody heard on the recordings. Each length is played back before input.
  soundtrack: {
    title: 'Listening desk',
    make(r) { const seq = []; while (seq.length < 6) { const n = r.int(0, 5); if (seq[seq.length - 1] !== n) seq.push(n); } return { pub: { seq, pads: 6 }, key: seq }; },
    check(p, d) { return Array.isArray(d.seq) && d.seq.length === p.key.length && d.seq.every((v, i) => v === p.key[i]); },
    fail(s, p, pl) { s.noise(pl.x, pl.z, 26, 'projector'); s.sound('tapeWrong', pl.x, pl.z, 2); s.say('narr', 'The tape runs backwards. Something in the stacks looks up.', 4); },
    done(s) { s.set('secretOpen'); s.lockDoor('secretPanel', false); s.openDoor('secretPanel', true); s.sound('grind', 12, 43, 2); s.say('narr', 'Behind the acoustic panel, a passage breathes out.', 5); },
  },
  keypad: {
    title: 'Evidence locker', make(r) { return { pub: { digits: 4 }, key: String(r.int(1951, 1979)) }; },
    check: (p, d) => String(d.code) === p.key,
    fail(s, p, pl) { s.sound('buzz', pl.x, pl.z); s.noise(pl.x, pl.z, 9); },
    done(s) { s.set('lockerOpen'); s.giveTeam('housekey', 1); s.sound('unlock', 81, 22); s.say('narr', 'Evidence bag 13. A house key. The tag is signed with today\'s date.', 5); },
  },
  letters: {
    title: 'Study lock', make(r) { return { pub: { letters: 4 }, key: r.pick(['REEL', 'SEAT', 'FILM', 'GATE', 'LENS', 'IRIS']) }; },
    check: (p, d) => String(d.code).toUpperCase() === p.key,
    fail(s, p, pl) { s.sound('buzz', pl.x, pl.z); s.noise(pl.x, pl.z, 9); s.sanity(pl, -2); },
    done(s) { s.set('studyOpen'); s.lockDoor('studyDoor', false); s.openDoor('studyDoor', true); s.sound('unlock', 14, 28); },
  },
  // Put the story in order, then choose the last clip. The last clip is the ending.
  finalcut: {
    title: 'The final cut',
    make(r) { return { pub: { shuffled: r.shuffle(CLIPS.map((c) => c.id)) }, key: CLIPS.map((c) => c.id) }; },
    extra: (s) => ({ allowed: s.endingsAllowed() }),
    check(p, d, s) { return Array.isArray(d.order) && d.order.length === 5 && d.order.every((c, i) => c === p.key[i]) && s.endingsAllowed().includes(d.last); },
    fail(s, p, pl) { s.sanity(pl, -3); s.say('narr', 'That is not how it happened. Ticket, doors, archive, house, negative.', 5); },
    done(s, p, d) { s.set('cut'); s.set('choice', d.last); s.giveTeam('finalreel', 1); s.set('blackout'); s.circuit('main', false); s.circuit('screen', false); s.sound('powerDown', 40, 45, 3); s.sound('splice', 36, 47); s.provokeAll(1); s.say('voss', 'It has seen the ending. It does not want you to show it to the others.', 6); },
  },
};
export const makePuzzle = (id, seed) => PUZZLES[id].make(new Rng(`${seed}:puzzle:${id}`));

import test from 'node:test';
import assert from 'node:assert/strict';
import { Bot, newGame } from './bot.js';

test('nobody gets in without the ticket, and the doors open once it is taken', () => {
  const s = newGame({ seed: 'door' }), b = new Bot(s, 'solo'); b.use('frontDoors'); assert.equal(s.doorById('frontDoors').isOpen, false); assert.equal(b.walk(40, 57, 1.5, 300), false); assert.ok(!s.flags.inside); b.use('ticket'); assert.ok(b.walk(40, 57, 1.5)); assert.equal(s.chapter, 1); assert.ok(s.doorById('frontDoors').locked);
});
test('a save that was already locked in without a ticket recovers', () => {
  const s = newGame({ seed: 'door' }), save = JSON.parse(JSON.stringify(s.serialize())); save.flags.inside = true; save.pos = { x: 40, z: 57, yaw: 0 }; save.doors.cinema = { frontDoors: [0, 1] };
  const t = newGame({ save }), b = new Bot(t, 'solo'); assert.ok(b.p.z > 70, 'back on the street'); b.use('ticket'); assert.ok(b.walk(40, 57, 1.5)); assert.equal(t.chapter, 1);
});
test('co-op players left on the street come in with the group, and so do late arrivals', () => {
  const s = newGame({ seed: 'door', mode: 'coop' }), b = new Bot(s, 'a'); s.addPlayer('b', { name: 'b', key: 'b' }); s.handle('b', { t: 'loaded' }); b.use('ticket'); b.walk(40, 57, 1.5); assert.ok(s.flags.inside); assert.ok(s.players.get('b').z < 70); for (let i = 0; i < 40; i++) b.step(); assert.ok(s.addPlayer('c', { name: 'c', key: 'c' }).z < 70);
});

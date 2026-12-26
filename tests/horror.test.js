// The systems that make the game what it is: hunting, dying, being remembered, and seeing different things.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './bot.js';
import { Viewer, Phantom } from '../shared/sim/entities.js';

const game = (o = {}, ids = ['a']) => { const s = newGame({ chapter: 1, ...o }); for (const id of ids) { s.addPlayer(id, { name: id, key: id }); s.handle(id, { t: 'loaded' }); } s.drain(); return s; };
const put = (p, x, z, yaw = 0) => Object.assign(p, { x, z, yaw, y: 0 });
const run = (s, secs, each) => { const evs = []; for (let i = 0; i < secs * 30; i++) { each?.(i); s.tick(1 / 30); evs.push(...s.drain()); } return evs; };

test('the Viewer chases, strikes, kills, and the room remembers', () => {
  const s = game(), p = s.players.get('a'); put(p, 40, 56, Math.PI); s.director.next = 1e9; s.director.vt = 1e9; const v = s.director.viewer; v.appear('hunting', { x: 30, z: 54 }, p); v.anger = 1; v.lkp = { x: 40, z: 56 }; p.light = true;
  const states = new Set(); let died = null, mem = null; run(s, 90, () => { states.add(v.state); v.anger = 1; if (v.state === 'dormant' && !p.dead) { v.appear('hunting', { x: 30, z: 54 }, p); v.anger = 1; } }).forEach(({ ev }) => { if (ev.e === 'death') died = ev; if (ev.e === 'memory') mem = ev.m; });
  assert.ok(states.has('chasing') && states.has('attacking'), [...states].join()); assert.ok(died, 'player should have died'); assert.equal(mem.deaths[0].by, 'viewer'); assert.equal(p.dead, false, 'and respawned'); assert.ok(p.health > 0);
  // A later game with the same memory restages it, in the same place.
  const old = JSON.parse(JSON.stringify(mem)), d = old.deaths[0]; d.at -= 60000; const t = game({ seed: 'another', memory: old }), q = t.players.get('a'); put(q, d.x, d.z); const e = run(t, 0.5).find(({ ev }) => ev.e === 'echo'); assert.ok(e, 'no echo'); assert.equal(e.ev.d.x, d.x); assert.ok(e.ev.d.trace.length > 0);
});

test('hiding breaks a chase when nobody saw you climb in', () => {
  const s = game(), p = s.players.get('a'), o = s.level.objects.find((q) => q.type === 'hide'); put(p, o.exit[0], o.exit[1]); s.use(p, o.id); assert.equal(p.hidden, o.id); s.director.next = 1e9; const v = s.director.viewer; v.appear('hunting', { x: 40, z: 54 }, p); v.anger = 1; v.lkp = { x: p.x, z: p.z }; run(s, 25); assert.equal(p.health, 100);
});

test('in co-op one player sees it and the other sees an empty corridor', () => {
  const s = game({ mode: 'coop' }, ['a', 'b']), [a, b] = [...s.players.values()]; put(a, 38, 56); put(b, 42, 56); s.director.next = 1e9;
  s.entities.push(new Phantom(s, 40, 48.0 + 4, ['a'])); const ids = (id) => s.snapshot(id).en.map((e) => e.t); assert.deepEqual(ids('a'), ['viewer']); assert.deepEqual(ids('b'), []);
  s.entities.length = 0; let split = 0; const v = new Viewer(s, 30, 54); s.entities.push(v); for (let i = 0; i < 60; i++) { v.appear('observing', { x: 30, z: 54 }, a); if (ids('a').length !== ids('b').length) split++; } assert.ok(split > 15 && split < 50, `split ${split} of 60`);
});

test('a teammate can revive, and clients cannot cheat movement or damage', () => {
  const s = game({ mode: 'coop' }, ['a', 'b']), [a, b] = [...s.players.values()]; s.director.next = s.director.vt = 1e9; put(a, 40, 55); put(b, 41, 55); s.hurt(a, 500, 'viewer'); assert.ok(a.down && !a.dead);
  let q = 0; run(s, 8, () => s.handle('b', { t: 'in', s: ++q, f: 0, r: 0, y: 0, p: 0, b: 8, dt: 1 / 30 })); assert.equal(a.down, false); assert.equal(a.health, 45);
  const x = b.x, z = b.z; run(s, 1, () => { for (let i = 0; i < 12; i++) s.handle('b', { t: 'in', s: ++q, f: 99, r: 0, y: Math.PI / 2, p: 0, b: 1, dt: 0.06 }); }); assert.ok(Math.hypot(b.x - x, b.z - z) < 6.5, `moved ${Math.hypot(b.x - x, b.z - z)}`);
  s.handle('b', { t: 'use', id: 'finalrun' }); s.handle('b', { t: 'puz', id: 'finalcut', d: null }); s.handle('b', { t: 'item', a: 'use', slot: 99 }); s.handle('b', { t: 'use', id: '__proto__' }); assert.ok(!s.ended);
});

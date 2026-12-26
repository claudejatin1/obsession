// Real sockets against the real server.
import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { createServer } from '../server/server.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
class Player {
  constructor(url) { this.url = url; this.log = []; this.wake = []; }
  async open(extra = {}) { const ws = (this.ws = new WebSocket(this.url)); ws.on('message', (d) => { const m = JSON.parse(d); this.log.push(m); if (m.t === 'world') { this.world = m; this.send({ t: 'loaded' }); } if (m.t === 'snap') this.snap = m; if (m.t === 'lobby') this.lobby = m; this.wake.splice(0).forEach((f) => f()); }); ws.on('close', (c) => { this.closed = c; this.wake.splice(0).forEach((f) => f()); }); await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); this.send({ t: 'hello', name: extra.name ?? 'P', outfit: 'guest', ...extra }); const w = await this.until((m) => m.t === 'welcome'); this.id = w.id; this.token = w.token; return w; }
  send(m) { this.ws.send(JSON.stringify(m)); }
  async until(f, ms = 4000) { const end = Date.now() + ms; let i = 0; for (;;) { for (; i < this.log.length; i++) if (f(this.log[i])) return this.log.splice(i, 1)[0]; if (Date.now() > end) throw new Error('timed out waiting for ' + f); await Promise.race([new Promise((r) => this.wake.push(r)), wait(100)]); i = Math.min(i, this.log.length); } }
  async check(f, ms = 4000) { const end = Date.now() + ms; while (!f(this)) { if (Date.now() > end) throw new Error('never became true: ' + f); await wait(25); } }
}
async function venue(t, o) { const app = createServer({ db: ':memory:', ...o }); t.after(() => app.close()); await new Promise((r) => app.server.listen(0, r)); const port = app.server.address().port; return { app, url: `ws://localhost:${port}`, http: `http://localhost:${port}` }; }
async function pair(v) { const a = new Player(v.url), b = new Player(v.url); await a.open({ name: 'Ada' }); await b.open({ name: 'Bo' }); a.send({ t: 'host', public: true, difficulty: 'matinee' }); await a.check((p) => p.lobby); const code = a.lobby.code; b.send({ t: 'join', code: code.toLowerCase() }); await a.check((p) => p.lobby.players.length === 2); return { a, b, code }; }
const start = async ({ a, b }) => { b.send({ t: 'ready', v: true }); await a.check((p) => p.lobby.players[1].ready); a.send({ t: 'start' }); await a.check((p) => p.snap?.pl.length === 1); await b.check((p) => p.snap?.pl.length === 1); };

test('host, join, ready, play, and see each other move', async (t) => {
  const v = await venue(t), g = await pair(v), { a, b } = g; a.send({ t: 'start' }); assert.match((await a.until((m) => m.t === 'err')).text, /ready/); b.send({ t: 'start' }); await wait(100); assert.ok(!b.world, 'only the host can start');
  await start(g); assert.equal(a.world.seed, b.world.seed); const seen = () => b.snap.pl[0], x0 = seen().x, z0 = seen().z; for (let i = 1; i <= 40; i++) { a.send({ t: 'ins', q: [{ s: i, f: 1, r: 0, y: 0, p: 0, b: 0, dt: 0.033 }] }); await wait(33); } await b.check(() => Math.hypot(seen().x - x0, seen().z - z0) > 1); await a.check((p) => p.snap.ack === 40); assert.ok(Math.abs(a.snap.me.z - seen().z) < 0.3);
  a.send({ t: 'chat', m: '<b>it is behind you</b>' }); const c = await b.until((m) => m.t === 'ev' && m.e.some((e) => e.e === 'chat')); assert.equal(c.e.find((e) => e.e === 'chat').text, 'bit is behind you/b'); b.send({ t: 'sig', to: a.id, d: { type: 'offer' } }); assert.equal((await a.until((m) => m.t === 'sig')).from, b.id);
});

test('a dropped player gets the same seat back, and the host role moves on', async (t) => {
  const v = await venue(t), g = await pair(v), { a, b } = g; await start(g); const pos = a.snap.me; a.ws.terminate(); await b.check((p) => p.lobby.host === b.id && p.lobby.players.some((q) => !q.connected)); await b.check((p) => p.snap.pl[0].k === 0);
  const r = new Player(v.url), w = await r.open({ token: a.token, resume: true, name: 'Ada' }); assert.equal(w.id, a.id); assert.equal(w.room, g.code); await r.check((p) => p.snap); assert.ok(Math.hypot(r.snap.me.x - pos.x, r.snap.me.z - pos.z) < 0.5); await b.check((p) => p.snap.pl[0].k === 1);
  r.ws.close(1000); await b.check((p) => p.lobby.players.length === 1 && p.snap.pl.length === 0);
});

test('an expired seat is released without hurting the session', async (t) => { const v = await venue(t, { hold: 200 }), g = await pair(v); await start(g); g.a.ws.terminate(); await g.b.check((p) => p.lobby.players.length === 1); const at = g.b.snap.time; await g.b.check((p) => p.snap.time > at + 0.3); });

test('matchmaking, private rooms, kicks and limits', async (t) => {
  const v = await venue(t), { a, b, code } = await pair(v), c = new Player(v.url); await c.open({ name: 'Cy' }); c.send({ t: 'list' }); const l = await c.until((m) => m.t === 'listing'); assert.deepEqual(l.rooms.map((r) => [r.code, r.n]), [[code, 2]]); await wait(130); c.send({ t: 'quick' }); await c.check((p) => p.lobby?.code === code);
  b.send({ t: 'kick', id: c.id }); await wait(150); assert.equal(a.lobby.players.length, 3); a.send({ t: 'kick', id: c.id }); await c.until((m) => m.t === 'left'); await wait(130); c.send({ t: 'join', code }); assert.match((await c.until((m) => m.t === 'err')).text, /removed/); a.send({ t: 'config', public: false }); await a.check((p) => p.lobby.public === false); await wait(130); c.send({ t: 'list' }); assert.equal((await c.until((m) => m.t === 'listing')).rooms.length, 0);
  for (let i = 0; i < 400; i++) c.ws.send('{"t":"ping","at":1}'); await c.check((p) => p.closed === 4008);
});

test('a group can reopen its campaign by code, and tokens are never stored', async (t) => {
  const v = await venue(t, { linger: 0 }), g = await pair(v); g.a.send({ t: 'config', chapter: 2 }); await g.a.check((p) => p.lobby.chapter === 2); await start(g); g.a.ws.close(1000); g.b.ws.close(1000); await wait(100); v.app.rooms.sweep(); assert.equal(v.app.rooms.rooms.size, 0);
  const r = new Player(v.url); await r.open({ token: g.a.token }); r.send({ t: 'join', code: g.code }); await r.check((p) => p.lobby); assert.equal(r.lobby.saved, true); assert.equal(r.lobby.chapter, 2); const x = new Player(v.url); await x.open(); x.send({ t: 'join', code: 'ZZZZZ' }); await x.until((m) => m.t === 'err'); const rows = v.app.store.db.prepare('SELECT * FROM profiles').all(); assert.ok(rows.length >= 2 && !JSON.stringify(rows).includes(g.a.token));
});

test('only the public folders are served', async (t) => {
  const v = await venue(t), get = (p) => fetch(v.http + p).then((r) => r.status); assert.equal(await get('/'), 200); assert.equal(await get('/client/'), 200); assert.equal(await get('/shared/constants.js'), 200); for (const p of ['/server/server.js', '/package.json', '/client/..%2fpackage.json', '/.env', '/data/screening.db', '/client']) assert.equal(await fetch(v.http + p, { redirect: 'manual' }).then((r) => r.status), p === '/client' ? 301 : 404, p);
});

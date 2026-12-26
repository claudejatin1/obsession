// Lobbies, room codes, matchmaking, and what happens when people drop out.
import { randomInt, randomBytes } from 'node:crypto';
import { HostedSession } from './game-session.js';
import { CHAPTERS } from '../shared/campaign.js';
import { DIFFICULTY, MAX_PLAYERS } from '../shared/constants.js';

const ALPHA = 'BCDFGHJKLMNPQRSTVWXZ23456789', newCode = () => Array.from({ length: 5 }, () => ALPHA[randomInt(ALPHA.length)]).join('');

export class Room {
  constructor(mgr, code, config) { Object.assign(this, { mgr, code, config }); this.clients = new Set(); this.host = null; this.session = null; this.seats = new Map(); this.members = []; this.save = null; this.memory = null; this.banned = new Set(); this.emptyAt = Date.now(); }
  get playing() { return !!this.session && !this.session.ended; }
  lobby() { return { t: 'lobby', code: this.code, host: this.host?.id, ...this.config, saved: !!this.save, playing: this.playing, players: [...this.clients].map((c) => ({ id: c.id, name: c.profile.name, outfit: c.profile.outfit, ready: c.ready, connected: c.connected, ping: c.ping })) }; }
  broadcast(m = this.lobby()) { const s = JSON.stringify(m); for (const c of this.clients) c.send(s); }
  join(c) {
    if (this.banned.has(c.profile.id)) return c.send({ t: 'err', text: 'The host removed you from this room.' }); if (this.clients.size >= MAX_PLAYERS) return c.send({ t: 'err', text: 'That room is full.' });
    c.room = this; c.ready = false; this.clients.add(c); this.host ??= c; this.emptyAt = 0; if (!this.members.includes(c.profile.id)) this.members.push(c.profile.id); this.broadcast(); if (this.playing) this.session.add(c);
  }
  leave(c, text) { if (!this.clients.delete(c)) return; clearTimeout(this.seats.get(c)); this.seats.delete(c); c.room = null; c.ready = false; this.session?.remove(c); if (text) c.send({ t: 'left', text }); this.pass(c); this.broadcast(); if (!this.clients.size) { this.emptyAt = Date.now(); this.persist(); } }
  pass(c) { if (this.host === c) this.host = [...this.clients].find((q) => q !== c && q.connected) ?? [...this.clients].find((q) => q !== c) ?? (this.clients.has(c) ? c : null); }
  // Keep the seat for a while; phones lose signal and browsers reload.
  dropped(c) { this.session?.drop(c); if (this.host === c) this.pass(c); this.broadcast(); this.seats.set(c, setTimeout(() => { this.leave(c); this.mgr.players.forget(c); }, this.mgr.hold)); this.seats.get(c).unref?.(); }
  back(c) { clearTimeout(this.seats.get(c)); this.seats.delete(c); this.broadcast(); if (this.playing) this.session.rejoin(c); }
  configure(c, m) { if (c !== this.host || this.playing) return; if (Object.hasOwn(DIFFICULTY, m.difficulty)) this.config.difficulty = m.difficulty; if (Number.isInteger(m.chapter) && CHAPTERS[m.chapter] && m.chapter !== this.config.chapter) { this.config.chapter = m.chapter; this.save = null; } if (typeof m.public === 'boolean') this.config.public = m.public; for (const q of this.clients) if (q !== c) q.ready = false; this.broadcast(); }
  start(c) {
    if (c !== this.host || this.playing) return; if ([...this.clients].some((q) => q !== c && q.connected && !q.ready)) return c.send({ t: 'err', text: 'Not everybody is ready.' });
    this.session = new HostedSession(this, { seed: randomBytes(5).toString('hex'), difficulty: this.config.difficulty, chapter: this.config.chapter, save: this.save, memory: this.memory }); for (const q of this.clients) if (q.connected) this.session.add(q); this.session.start(); this.broadcast();
  }
  persist() { if (this.session) { this.save = this.session.ended ? null : this.session.save; this.memory = this.session.memory ?? this.memory; if (this.save) this.config.chapter = this.save.chapter ?? this.config.chapter; } if (this.save || this.memory) this.mgr.store.saveRoom(this.code, this.config, this.members, this.save, this.memory); }
  crash() { this.session.stop(); this.session = null; for (const c of [...this.clients]) this.leave(c, 'The server had to stop this screening. Rejoin with the same code to continue from the last checkpoint.'); }
  dispose() { this.persist(); this.session?.stop(); for (const t of this.seats.values()) clearTimeout(t); this.mgr.rooms.delete(this.code); }
}

export class RoomManager {
  constructor(store, players, { hold = 90_000, linger = 120_000, max = 200 } = {}) { Object.assign(this, { store, players, hold, linger, max }); this.rooms = new Map(); this.timer = setInterval(() => this.sweep(), 10_000); this.timer.unref(); }
  create(c, m) { if (this.rooms.size >= this.max) return void c.send({ t: 'err', text: 'The server is full. Try again later.' }); let code; do code = newCode(); while (this.rooms.has(code) || this.store.room(code)); const r = new Room(this, code, { public: !!m.public, difficulty: Object.hasOwn(DIFFICULTY, m.difficulty) ? m.difficulty : 'standard', chapter: 0 }); this.rooms.set(code, r); r.join(c); return r; }
  join(c, code) {
    code = String(code ?? '').toUpperCase().slice(0, 5); let r = this.rooms.get(code);
    if (!r) { const s = this.store.room(code); if (s?.members.includes(c.profile.id) && this.rooms.size < this.max) { r = new Room(this, code, s.config); r.members = s.members; r.save = s.save; r.memory = s.memory; this.rooms.set(code, r); } } // a group picking its campaign back up
    if (!r) return c.send({ t: 'err', text: 'No room has that code.' }); r.join(c);
  }
  listing() { return [...this.rooms.values()].filter((r) => r.config.public && r.host && r.clients.size < MAX_PLAYERS && !r.session?.ended).slice(0, 50).map((r) => ({ code: r.code, host: r.host.profile.name, n: r.clients.size, chapter: r.session?.sim.chapter ?? r.config.chapter, difficulty: r.config.difficulty, playing: r.playing })); }
  quick(c) { const l = [...this.rooms.values()].filter((r) => r.config.public && r.clients.size && r.clients.size < MAX_PLAYERS && !r.session?.ended && !r.banned.has(c.profile.id)).sort((a, b) => a.playing - b.playing || b.clients.size - a.clients.size)[0]; if (l) l.join(c); else this.create(c, { public: true }); }
  sweep() { for (const r of this.rooms.values()) if (!r.clients.size && Date.now() - r.emptyAt > this.linger) r.dispose(); this.players.flushAll(); }
  close() { clearInterval(this.timer); for (const r of [...this.rooms.values()]) r.dispose(); }
}

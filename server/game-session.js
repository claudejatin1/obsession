// Runs the shared simulation for one room. This is the authority: clients send intentions and receive results.
import { GameSession } from '../shared/sim/session.js';
import { TICK_RATE, SNAPSHOT_RATE } from '../shared/constants.js';

const STEP = 1 / TICK_RATE, EVERY = Math.round(TICK_RATE / SNAPSHOT_RATE);
const GAME = new Set(['in', 'ins', 'loaded', 'use', 'light', 'item', 'puz', 'chat', 'mark', 'pref']);

export class HostedSession {
  constructor(room, { seed, difficulty, chapter, save, memory }) { this.room = room; this.sim = new GameSession({ seed, mode: 'coop', difficulty, chapter, save, memory }); this.save = save ?? this.sim.serialize(); this.memory = memory ?? null; this.n = 0; this.last = performance.now(); this.acc = 0; this.ended = false; }
  start() { this.timer = setInterval(() => this.pump(), 1000 / TICK_RATE); this.timer.unref?.(); }
  stop() { clearInterval(this.timer); }
  add(c) { this.sim.addPlayer(c.id, { name: c.profile.name, outfit: c.profile.outfit, key: c.profile.id }); this.flush(); c.send({ t: 'started' }); c.send(this.sim.world(c.id)); }
  // A returning player gets the whole world again instead of a guess at what they missed.
  rejoin(c) { const p = this.sim.players.get(c.id); if (!p) return this.add(c); p.connected = true; p.loaded = false; p.loadT = 0; p.queue.length = 0; this.flush(); c.send(this.sim.world(c.id)); }
  drop(c) { this.sim.disconnect(c.id); }
  remove(c) { this.sim.removePlayer(c.id); this.flush(); }
  handle(c, m) { if (!GAME.has(m.t)) return; this.sim.handle(c.id, m); if (m.t !== 'in' && m.t !== 'ins') this.flush(); }
  pump() {
    try {
      const now = performance.now(); this.acc = Math.min(0.25, this.acc + (now - this.last) / 1000); this.last = now; const anyone = [...this.room.clients].some((c) => c.connected); if (!anyone) { this.acc = 0; return; } // nobody watching: the film waits
      while (this.acc >= STEP) { this.acc -= STEP; this.sim.tick(STEP); this.n++; if (this.n % EVERY === 0) for (const c of this.room.clients) if (c.connected) c.snap(this.sim.snapshot(c.id)); } this.flush();
    } catch (e) { console.error(`[room ${this.room.code}]`, e); this.room.crash(); }
  }
  flush() {
    for (let guard = 0; guard < 5; guard++) {
      const evs = this.sim.drain(); if (!evs.length) return; let level = false; const all = [], own = new Map();
      for (const { to, ev } of evs) {
        if (ev.e === 'level') { level = true; continue; } if (ev.e === 'save') { this.save = ev.data; this.room.persist(); all.push({ e: 'save' }); continue; } if (ev.e === 'memory') { this.memory = ev.m; continue; } if (ev.e === 'ending') this.ended = true;
        this.credit(ev, to); if (to) { if (!own.has(to)) own.set(to, []); own.get(to).push(ev); } else { all.push(ev); for (const l of own.values()) l.push(ev); }
      }
      for (const c of this.room.clients) { const list = own.has(c.id) ? merge(evs, c.id) : all; if (list.length) c.send({ t: 'ev', e: list }); } if (level) for (const c of this.room.clients) c.send(this.sim.world(c.id));
    }
  }
  // Experience and achievements are counted here, never reported by the browser.
  credit(ev, to) {
    if (!['xp', 'ach', 'death', 'ending'].includes(ev.e)) return; for (const c of this.room.clients) { if (to && c.id !== to) continue; const p = c.profile; if (ev.e === 'xp') { p.xp += ev.n; c.send({ t: 'progress', xp: p.xp }); } else if (ev.e === 'ach') { if (!p.stats.ach.includes(ev.id)) p.stats.ach.push(ev.id); } else if (ev.e === 'death') { if (ev.id !== c.id) continue; p.stats.deaths++; } else { p.stats.runs++; p.stats.endings[ev.id] = (p.stats.endings[ev.id] ?? 0) + 1; } c.dirty = true; }
  }
}
const merge = (evs, id) => evs.filter(({ to, ev }) => (!to || to === id) && !['level', 'memory'].includes(ev.e)).map(({ ev }) => (ev.e === 'save' ? { e: 'save' } : ev));

// The encounter director. Decides when something happens, avoids repeating itself between playthroughs,
// restages the player's own deaths, and gives different players different evidence.
import { STATES as S } from '../game-types.js';
import { SCARES as JUMPS } from '../constants.js';
import { Viewer, Cutter, Phantom } from './entities.js';

// Set-piece scares. `c` = weight condition, `run` = what happens to player p.
const SCARES = {
  lightsOut: { c: (s) => s.circuits.main || s.levelId !== 'cinema', run: (s, p) => { s.emit({ e: 'blackout', dur: s.rng.range(3, 7) }); s.sound('powerDown', p.x, p.z, 1); } },
  doorSlam: { c: (s, p) => s.level.doors.some((d) => d.isOpen && d.style !== 'phase' && near(d.cx, d.cz, p, 3, 14)), run: (s, p) => { const d = s.level.doors.find((o) => o.isOpen && o.style !== 'phase' && near(o.cx, o.cz, p, 3, 14)); s.openDoor(d.id, false); s.sound('slam', d.cx, d.cz, 1.6); s.noise(d.cx, d.cz, 12); } },
  doorCreak: { c: (s, p) => s.level.doors.some((d) => !d.isOpen && !d.locked && d.style !== 'phase' && near(d.cx, d.cz, p, 4, 14)), run: (s, p) => { const d = s.level.doors.find((o) => !o.isOpen && !o.locked && o.style !== 'phase' && near(o.cx, o.cz, p, 4, 14)); s.openDoor(d.id, true); } },
  steps: { run: (s, p) => behind(s, p, 'fakeSteps', 5) }, whisper: { run: (s, p) => behind(s, p, 'whisper', 1.4) }, knock: { run: (s, p) => behind(s, p, 'knock', 6) }, breath: { c: (s, p) => p.sanity < 80, run: (s, p) => behind(s, p, 'breath', 0.7) },
  seats: { c: (s) => s.levelId === 'cinema', run: (s, p) => { for (let i = 0; i < 4; i++) behind(s, p, 'seat', 4 + i); } },
  phone: { c: (s) => s.levelId === 'cinema' && s.flags.power && !s.flags.phoneRing && s.chapter < 5, run: (s) => { s.set('phoneRing'); s.sound('phone', 58, 44, 2); } },
  crowd: { w: 1.6, run: (s, p) => { const spots = []; for (let i = 0; i < 40 && spots.length < s.rng.int(4, 8); i++) { const a = s.rng.range(0, 6.28), r = s.rng.range(6, 13), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (s.level.roomAt(x, z) && !s.level.sees(p.x, p.z, x, z, 9) === false && !s.observed(x, z)) { const [u, v] = s.level.resolve(x, z, 0.35); if (Math.hypot(u - x, v - z) < 0.3) spots.push([+x.toFixed(2), +z.toFixed(2)]); } } if (spots.length) s.emit({ e: 'crowd', at: spots, dur: 25 }, pickFor(s, p)); } },
  phantomEnd: { w: 1.6, run: (s, p) => phantom(s, p, false) }, phantomRun: { c: (s, p) => p.sanity < 60, run: (s, p) => phantom(s, p, true) },
  flick: { run: (s, p) => s.emit({ e: 'malfunction', dur: s.rng.range(1.5, 4) }, p.id) },
  filmGlitch: { w: 1.3, c: (s, p) => p.sanity < 85, run: (s, p) => { s.emit({ e: 'hallu', k: s.rng.pick(['silent', 'vhs', 'negative', 'giallo']), dur: s.rng.range(7, 13) }, p.id); } },
  objective: { c: (s, p) => p.sanity < 65, run: (s, p) => s.emit({ e: 'fakeobj', text: s.rng.pick(['Sit down', 'Do not turn around', 'Return to your seat. The film is about to start', 'Let it finish', 'Count the audience again']), dur: 6 }, p.id) },
  connection: { c: (s, p) => p.sanity < 50, run: (s, p) => s.emit({ e: 'fakenet', dur: 6 }, p.id) },
  ticket: { c: (s, p) => p.sanity < 70 && !s.local.torn, run: (s, p) => { s.local.torn = 1; s.emit({ e: 'faketicket', dur: 40 }, p.id); } },
  mirror: { w: 2, c: (s, p) => s.level.props.some((q) => q.live && near(q.x, q.z, p, 0, 9)), run: (s, p) => s.emit({ e: 'mirror', dur: 14 }, p.id) },
  radio: { run: (s) => s.say('radio', s.rng.pick(['...a hundred and thirteen. A hundred and thirteen. Please take your...', '...patrons are asked not to look at the gentleman in the aisle...', '...this is a recording of a recording of you...', '...the exits are for display only...']), 5) },
  roll: { run: (s, p) => behind(s, p, 'roll', 5) }, laugh: { c: (s, p) => p.sanity < 75, run: (s, p) => behind(s, p, 'laugh', 9) },
};
const near = (x, z, p, a, b) => { const d = Math.hypot(x - p.x, z - p.z); return d >= a && d <= b; };
const behind = (s, p, n, d) => { const a = p.yaw + s.rng.range(-0.9, 0.9); s.sound(n, p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 1.2, p.id); };
const pickFor = (s, p) => p.id;
function phantom(s, p, walk) {
  const cands = s.level.waypoints.concat(Array.from({ length: 24 }, () => ({ x: p.x + s.rng.range(-15, 15), z: p.z + s.rng.range(-15, 15) }))).filter((w) => near(w.x, w.z, p, 8, 20) && s.level.roomAt(w.x, w.z) && s.level.sees(p.x, p.z, w.x, w.z, 1.7) && !s.observed(w.x, w.z));
  const w = s.rng.pick(cands); if (!w) return false; const [x, z] = s.level.resolve(w.x, w.z, 0.35); s.entities.push(new Phantom(s, x, z, [p.id], s.levelId === 'archive' ? s.rng.pick(['viewer', 'cutter']) : 'viewer', walk));
}

export class Director {
  constructor(s) { this.s = s; this.next = 22; this.anger = 0.1; this.echoed = new Set(); this.recent = []; this.vt = 30; }
  // Called whenever a level is (re)populated.
  reset() {
    const s = this.s; this.viewer = null; this.next = s.rng.range(16, 30);
    if (s.level.env.film) return;
    if (!(s.levelId === 'archive')) { this.viewer = new Viewer(s, 1, 1); s.entities.push(this.viewer); this.vt = s.levelId === 'cinema' && s.chapter < 1 ? 1e9 : s.rng.range(20, 40) * s.diff.cooldown; }
    else { const w = s.level.waypoints.find((q) => q.room === 'vault'); s.entities.push(new Cutter(s, w.x, w.z)); }
    this.anger = [0, 0.12, 0.3, 0.35, 0.45, 0.5, 0.6, 0.85][s.chapter] + (s.diffId === 'midnight' ? 0.12 : s.diffId === 'matinee' ? -0.08 : 0);
  }
  chapter() { if (this.vt > 1e8) this.vt = 45; this.anger = Math.min(1, this.anger + 0.08); this.next = Math.min(this.next, 14); }
  provoke(p, a) { this.anger = Math.min(1, this.anger + a * 0.5); const v = this.viewer; if (!v) return; if (!v.present) this.vt = Math.min(this.vt, a >= 1 ? 6 : 12); else if (a >= 0.5) { v.anger = 1; v.lkp = { x: p.x, z: p.z }; v.target = p; if (v.state === S.OBSERVING || v.state === S.STALKING) v.to(S.HUNTING); } }

  // A room where somebody died remembers it.
  entered(p, room) {
    const s = this.s, i = s.memory.deaths.findIndex((d) => d.level === s.levelId && d.room === room.id && !this.echoed.has(d.at) && Date.now() - d.at > 20000);
    if (i < 0) return; const d = s.memory.deaths[i]; this.echoed.add(d.at);
    const all = s.alive(); const who = all.length > 1 && s.rng.chance(0.5) ? s.rng.sample(all, s.rng.int(1, all.length - 1)) : all; if (!who.includes(p)) who.push(p);
    for (const q of who) { s.emit({ e: 'echo', d }, q.id); s.award(q, 'echo'); s.sanity(q, -7); }
  }
  // Jumpscares. Each player has a private clock, so nobody can count the seconds and in co-op only one person screams.
  // They cost a little sanity and never health, and they stay out of real chases.
  jump(p, dt) {
    const s = this.s, span = Object.hasOwn(JUMPS, p.scares) ? JUMPS[p.scares] : JUMPS.normal; if (!span || s.chapter === 0) { p.jumpT = undefined; return; }
    if (p.jumpT === undefined || p.jumpFor !== p.scares) { p.jumpFor = p.scares; p.jumpT = s.rng.range(span[0] * 0.6, span[1] * 0.8); } if ((p.jumpT -= dt) > 0) return;
    if (s.entities.some((e) => e.present && !e.seenBy && [S.CHASING, S.HUNTING, S.ATTACKING].includes(e.state) && Math.hypot(e.x - p.x, e.z - p.z) < 24) || s.time - p.lastHit < 12) { p.jumpT = s.rng.range(6, 15); return; }
    const kinds = p.hidden ? ['bang'] : ['face', 'turn', 'drop', 'dash', 'splice', 'bang'].filter((k) => !(p.jumps ?? []).includes(k)), k = s.rng.pick(kinds); p.jumps = [...(p.jumps ?? []), k].slice(-3);
    p.jumpT = span[0] + (span[1] - span[0]) * s.rng.next() ** 1.4; this.next = Math.max(this.next, 7); s.emit({ e: 'jump', k }, p.id); s.sanity(p, -5);
  }
  tick(dt) {
    const s = this.s, all = s.alive(); if (!all.length) return; for (const p of all) this.jump(p, dt);
    // The Viewer arrives from somewhere nobody can see, then walks.
    const v = this.viewer;
    if (v && v.state === S.DORMANT && (this.vt -= dt) <= 0) {
      const T = v.pick() ?? all[0]; v.anger = Math.min(1, Math.max(0, this.anger + (100 - T.sanity) * 0.003)); const at = this.entrance(T, v);
      if (at) { const r = s.rng.next(); v.appear(v.anger > 0.8 && r < 0.6 ? S.HUNTING : r < 0.5 ? S.OBSERVING : S.STALKING, at, T); this.anger = Math.min(0.95, this.anger + 0.03); }
      this.vt = at ? 1e7 : 5;
    }
    if (v && v.state === S.DORMANT && this.vt > 1e6 && this.vt < 1e8) this.vt = v.cool;
    // Calm stretches matter as much as scares, so wait out any chase.
    if (s.entities.some((e) => e.present && (e.state === S.CHASING || e.state === S.HUNTING) && !e.seenBy)) { this.next = Math.max(this.next, 9); return; }
    if ((this.next -= dt) > 0) return;
    if (s.levelId === 'cinema' && s.chapter === 0) { this.next = 20; return; }
    const p = s.rng.pick(all); this.next = s.rng.range(20, 46) * (0.6 + p.sanity / 180) * (0.7 + s.diff.cooldown * 0.3);
    const opts = Object.entries(SCARES).filter(([k, d]) => !this.recent.includes(k) && (!d.c || d.c(s, p))).map(([k, d]) => [k, (d.w ?? 1) / (1 + (s.memory.seen[k] ?? 0) * 0.8)]);
    let r = s.rng.next() * opts.reduce((a, o) => a + o[1], 0); const k = (opts.find((o) => (r -= o[1]) <= 0) ?? opts[0])?.[0]; if (!k) return;
    SCARES[k].run(s, p); this.recent.push(k); if (this.recent.length > 6) this.recent.shift(); s.memory.seen[k] = (s.memory.seen[k] ?? 0) + 1; this.last = k;
  }
  // Out of sight, reachable, and a believable walk away.
  entrance(T, v) {
    const s = this.s, c = s.rng.shuffle(s.level.waypoints.concat(Array.from({ length: 30 }, () => ({ x: T.x + s.rng.range(-24, 24), z: T.z + s.rng.range(-24, 24) }))));
    for (const w of c) { const d = Math.hypot(w.x - T.x, w.z - T.z); if (d < 9 || d > 30 || !s.level.roomAt(w.x, w.z) || s.observed(w.x, w.z, 40)) continue; const pt = s.level.path(w.x, w.z, T.x, T.z, v.pass); if (!pt) continue; const e = pt[0], l = pt[pt.length - 1]; if (Math.hypot(e[0] - w.x, e[1] - w.z) > 1.5 || Math.hypot(l[0] - T.x, l[1] - T.z) > 2) continue; return { x: e[0], z: e[1] }; }
    return null;
  }
}

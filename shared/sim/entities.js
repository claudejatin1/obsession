// Entity brains. Every monster has its own rule. They navigate with A*, see through a field of view, hear noises,
// remember where you were, and are never teleported in front of anyone.
import { STATES as S } from '../game-types.js';

export const FOV_SEEN = 0.55;  // cosine of the half angle that counts as "a player is looking at it"
const hyp = Math.hypot, turn = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * Math.min(1, k); };

class Entity {
  constructor(s, type, x, z) {
    Object.assign(this, { s, type, x, z, y: s.level.floorY(x, z), yaw: 0, state: S.DORMANT, t: 0, present: true, solid: true, gone: false, id: 'e' + s.nextId++, path: null, pi: 0, rt: 0, target: null, lkp: null, aware: new Map(), stunned: 0, seenBy: null, hiddenFrom: null, doorT: 0, damage: 1 });
  }
  to(st) { if (this.state !== st) { this.state = st; this.t = 0; this.path = null; } }
  dist(p) { return hyp(p.x - this.x, p.z - this.z); }
  face(x, z, k) { this.yaw = turn(this.yaw, Math.atan2(-(x - this.x), -(z - this.z)), k); }
  pass = (d) => !d.locked && !(d.style === 'phase' && !d.isOpen);
  // Walk towards a point. Returns 'there', 'moving' or 'stuck'.
  go(x, z, speed, dt) {
    if (hyp(x - this.x, z - this.z) < 0.5) return 'there';
    this.rt -= dt;
    if (!this.path || (this.rt <= 0 && hyp(x - this.gx, z - this.gz) > 0.8) || this.rt < -4) {
      this.path = this.s.level.path(this.x, this.z, x, z, this.pass); this.pi = 1; this.gx = x; this.gz = z; this.rt = 0.45;
      if (!this.path) return 'stuck';
    }
    const wp = this.path[Math.min(this.pi, this.path.length - 1)]; if (!wp) return 'there';
    const d = hyp(wp[0] - this.x, wp[1] - this.z), step = speed * dt;
    const nx = this.x + (wp[0] - this.x) * Math.min(1, step / (d || 1)), nz = this.z + (wp[1] - this.z) * Math.min(1, step / (d || 1));
    for (const o of this.s.level.doors) if (!o.isOpen && hyp(o.cx - nx, o.cz - nz) < 0.9) {
      const h = o.axis === 'x' ? Math.abs(nx - o.cx) < 0.55 : Math.abs(nz - o.cz) < 0.55;
      if (h) { this.doorT += dt; this.face(o.cx, o.cz, dt * 8); if (this.doorT > (this.state === S.CHASING ? 0.35 : 0.8)) { this.doorT = 0; this.s.openDoor(o.id, true); this.onDoor?.(o); } return 'moving'; }
    }
    this.face(wp[0], wp[1], dt * 7); this.x = nx; this.z = nz; this.y = this.s.level.floorY(nx, nz);
    if (d <= step + 0.02) { this.pi++; if (this.pi >= this.path.length) { this.path = null; return hyp(x - this.x, z - this.z) < 1.2 ? 'there' : 'stuck'; } }
    return 'moving';
  }
  // How strongly this player registers right now, 0 to 1.
  sight(p, range = 22) {
    if (p.hidden) return 0;
    const d = this.dist(p), dx = p.x - this.x, dz = p.z - this.z; if (d > range) return 0;
    const facing = d < 1.2 ? 1 : (-Math.sin(this.yaw) * dx - Math.cos(this.yaw) * dz) / d; if (facing < 0.25) return 0;
    if (!this.s.level.sees(this.x, this.z, p.x, p.z, p.crouch ? 0.9 : 1.55)) return 0;
    let v = 0.35 + Math.min(0.5, p.lit * 0.5) + (p.light ? 0.45 : 0); if (p.crouch) v *= 0.6; if (p.moved > 0.02) v *= 1.15;
    return Math.min(1, v * (1.25 - d / range) * (0.6 + facing * 0.5) * this.s.diff.sense);
  }
  // Build up awareness instead of spotting players instantly.
  perceive(dt, range) {
    let best = null, bv = 0;
    for (const p of this.s.alive()) { const v = this.sight(p, range), a = this.aware.get(p.id) ?? 0, n = Math.max(0, Math.min(1, a + (v > 0 ? v * 1.7 : -0.25) * dt)); this.aware.set(p.id, n); if (v > 0) { p.seenHiding = this.s.time; } if (n > bv && v > 0) { bv = n; best = p; } }
    return [best, bv];
  }
  heard() { let b = null, bv = 0; for (const n of this.s.noises) { const d = hyp(n.x - this.x, n.z - this.z), r = n.r * this.s.diff.sense; if (d < r) { const v = 1 - d / r + (n.kind === 'projector' ? 0.5 : 0); if (v > bv) { bv = v; b = n; } } } return b; }
  nearest() { return this.s.alive().filter((p) => !p.hidden).sort((a, b) => this.dist(a) - this.dist(b))[0]; }
  // In co-op prefer whoever is alone, shaken, or loud.
  pick() { let b = null, bs = -1e9; for (const p of this.s.alive()) { if (p.hidden) continue; const v = (p.iso ?? 0) * 0.05 + (100 - p.sanity) * 0.01 + p.noise * 0.06 - this.dist(p) * 0.03; if (v > bs) { bs = v; b = p; } } return b; }
  seen(range = 30) { return this.s.observed(this.x, this.z, range); }
  strike(p, k = 1) { this.s.hurt(p, this.s.diff.damage * this.damage * k, this.type); }
  // A reachable place nobody can see, at a sensible distance from the target.
  hideSpot(from, min, max) {
    const s = this.s, c = s.rng.shuffle(s.level.waypoints.concat(s.level.waypoints.map((w) => ({ x: w.x + s.rng.range(-3, 3), z: w.z + s.rng.range(-3, 3) }))));
    for (const w of c) { const d = hyp(w.x - from.x, w.z - from.z); if (d < min || d > max || !s.level.roomAt(w.x, w.z) || s.alive().some((p) => s.level.sees(p.x, p.z, w.x, w.z, 9))) continue; const pt = s.level.path(from.x, from.z, w.x, w.z, this.pass); if (pt && pt.length > 1) { const e = pt[pt.length - 1]; if (hyp(e[0] - w.x, e[1] - w.z) < 2) return { x: e[0], z: e[1] }; } }
    return null;
  }
  // Lockers work unless it watched you climb in, or it is thorough.
  checkLocker(p, dt) {
    const o = this.s.level.objectById[p.hidden]; if (!o) return false;
    const watched = p.hideT - (p.seenHiding ?? -99) < 1.2, thorough = this.s.diffId === 'midnight' && this.s.rng.chance(0.0025);
    if (!watched && !thorough) return false;
    if (this.go(o.exit[0], o.exit[1], 3.4, dt) !== 'moving' && this.dist(p) < 2.2) { this.s.sound('lockerBang', o.x, o.z, 2); this.s.unhide(p); this.strike(p, 0.8); return true; }
    return true;
  }
  stun() { this.stunned = 4; this.s.sound('shriek', this.x, this.z, 1.6); }
  update(dt) { this.t += dt; if (this.stunned > 0) { this.stunned -= dt; if (this.stunned > 0) return; this.afterStun?.(); } this.think(dt); }
}

// THE VIEWER. Watches, follows, and only sometimes comes for you.
export class Viewer extends Entity {
  constructor(s, x, z) { super(s, 'viewer', x, z); this.present = false; this.solid = false; this.anger = 0; this.looked = 0; this.cool = 18; this.patience = 20; this.search = []; }
  appear(state, at, target) {
    this.x = at.x; this.z = at.z; this.y = this.s.level.floorY(at.x, at.z); this.present = true; this.looked = 0; this.target = target; this.to(state); this.face(target.x, target.z, 1); this.aware.clear(); this.lkp = { x: target.x, z: target.z }; this.patience = this.s.rng.range(9, 20);
    // In co-op, sometimes only part of the group can see it. They have to tell each other.
    const all = this.s.alive(); this.hiddenFrom = null;
    if (all.length > 1 && this.s.rng.chance(0.55)) this.hiddenFrom = new Set(this.s.rng.sample(all.map((p) => p.id), this.s.rng.int(1, all.length - 1)));
  }
  afterStun() { this.anger *= 0.4; this.to(S.RETREATING); }
  leave(dt) { this.to(S.DISAPPEARING); }
  think(dt) {
    const s = this.s, spd = s.diff.speed; this.solid = [S.HUNTING, S.CHASING, S.ATTACKING].includes(this.state);
    if (this.state === S.DORMANT) { this.present = false; return; }
    const darkBlind = s.levelId === 'negative';
    let [seenP, aw] = this.perceive(dt, 24); if (seenP && darkBlind && !seenP.light && this.dist(seenP) > 2.5) { seenP = null; aw = 0; }
    const ear = this.heard(); if (this.target && (!s.players.has(this.target.id) || this.target.down || this.target.dead)) this.target = this.pick();
    if (!this.target) return this.leave();
    const T = this.target, d = this.dist(T), watched = s.alive().some((p) => !this.hiddenFrom?.has(p.id) && s.observed(this.x, this.z, 26)) && !T.hidden;
    if (watched) this.looked += dt;
    switch (this.state) {
      case S.OBSERVING: // Stand still and look back.
        this.face(T.x, T.z, dt * 2);
        if (d < 6.5) { if (s.rng.chance(this.anger)) { this.to(S.CHASING); s.sound('scream', this.x, this.z, 2); } else this.leave(); }
        else if (this.looked > 2.6) { if (s.rng.chance(this.anger * 0.7)) this.to(S.HUNTING); else this.leave(); }
        else if (this.t > this.patience) this.to(this.anger > 0.25 ? S.STALKING : S.DISAPPEARING);
        break;
      case S.STALKING: { // Follow without a sound. Freeze when watched.
        if (ear && ear.r > 9 && this.anger > 0.4) { this.lkp = { x: ear.x, z: ear.z }; this.to(S.INVESTIGATING); break; }
        if (watched) { this.face(T.x, T.z, dt * 5); if (this.looked > 3.5) this.to(s.rng.chance(this.anger) ? S.CHASING : S.RETREATING); }
        else if (d > 7) { if (this.go(T.x, T.z, 2.3 * spd, dt) === 'stuck') this.leave(); } else this.face(T.x, T.z, dt * 3);
        if (aw > 0.85 && this.anger > 0.45) { this.to(S.HUNTING); s.sound('growl', this.x, this.z, 1.3); }
        if (this.t > this.patience + 14) this.to(this.anger > 0.5 ? S.HUNTING : S.RETREATING);
        break; }
      case S.INVESTIGATING: {
        if (seenP && aw > 0.5) { this.target = seenP; this.to(S.CHASING); s.sound('scream', this.x, this.z, 2); break; }
        const r = this.go(this.lkp.x, this.lkp.z, 2.2 * spd, dt); if (r !== 'moving') { this.yaw += dt * 1.1; if (this.look0 === undefined) this.look0 = this.t; if (this.t - this.look0 > 4) { this.look0 = undefined; this.to(this.anger > 0.5 ? S.HUNTING : S.RETREATING); } }
        break; }
      case S.HUNTING: { // Search around the last known position.
        if (seenP && aw > 0.42) { this.target = seenP; this.to(S.CHASING); s.sound('scream', this.x, this.z, 2); break; }
        if (ear && ear.r > 4) { this.lkp = { x: ear.x, z: ear.z }; this.search = []; }
        if (T.hidden && d < 9 && this.checkLocker(T, dt)) break;
        const goal = this.search[0] ?? this.lkp; if (this.go(goal.x, goal.z, 2.9 * spd, dt) !== 'moving') { this.search.shift(); if (!this.search.length) this.search = s.rng.sample(s.level.waypoints.filter((w) => hyp(w.x - this.lkp.x, w.z - this.lkp.z) < 16), 3).map((w) => ({ x: w.x, z: w.z })); if (!this.search.length) this.to(S.RETREATING); }
        if (this.t > s.diff.search * (1 + this.anger) + 6) { this.anger = Math.max(0.15, this.anger - 0.3); this.to(S.RETREATING); }
        break; }
      case S.CHASING: {
        const see = seenP ?? (this.sight(T, 30) > 0 ? T : null);
        if (see) { this.target = see; this.lkp = { x: see.x, z: see.z }; this.lost = 0; } else this.lost = (this.lost ?? 0) + dt;
        if (T.hidden) { if (this.checkLocker(T, dt)) break; if (this.lost > 1) { this.to(S.HUNTING); break; } }
        if (this.target && !this.target.hidden && this.dist(this.target) < 1.35) { this.to(S.ATTACKING); s.sound('lunge', this.x, this.z, 1.5); break; }
        const r = this.go(this.lkp.x, this.lkp.z, 4.15 * spd, dt); if (this.lost > 3.2 || (r !== 'moving' && !see)) { this.lost = 0; this.to(S.HUNTING); }
        break; }
      case S.ATTACKING:
        this.face(T.x, T.z, dt * 10); if (this.t > 0.42 && !this.did) { this.did = true; if (d < 2.1 && !T.hidden) { this.strike(T); this.hit = true; } }
        if (this.t > 1.1) { this.did = false; const h = this.hit; this.hit = false; if (h) this.anger *= 0.55; this.to(h ? S.RETREATING : S.CHASING); }
        break;
      case S.RETREATING:
        if (!this.away) { this.away = this.hideSpot(this, 9, 40); if (!this.away) { this.leave(); break; } }
        if (this.go(this.away.x, this.away.z, 3.4 * spd, dt) !== 'moving' || this.t > 9) { this.away = null; if (!watched || this.t > 9) this.leave(); }
        break;
      case S.DISAPPEARING:
        if (this.t < dt * 1.5) s.emit({ e: 'flicker', x: this.x, z: this.z });
        if (this.t > 0.9) { this.present = false; this.cool = s.rng.range(24, 55) * s.diff.cooldown * (1.3 - this.anger * 0.6); this.to(S.DORMANT); }
        break;
    }
  }
}

// THE CUTTER. Moves in jump cuts, comes to running projectors, shuts doors behind him and lies with sound.
export class Cutter extends Entity {
  constructor(s, x, z) { super(s, 'cutter', x, z); this.cut = 0; this.bank = 0; this.lure = 14; this.damage = 1.05; this.to(S.STALKING); }
  hop(x, z, step, every, dt) { // advance along the path only on the cut
    this.cut += dt; if (this.cut < every) return 'moving'; this.cut = 0; let r = 'moving'; for (let i = 0; i < 12 && r === 'moving'; i++) r = this.go(x, z, step / 12 / 0.05, 0.05); if (this.s.time - (this.ls ?? 0) > 0.5) { this.ls = this.s.time; this.s.sound('snip', this.x, this.z, 0.9); } return r;
  }
  onDoor(o) { if (this.state !== S.CHASING) { this.shut = o; this.shutT = this.s.time + 1.6; } }
  stun() { this.stunned = 3; this.s.sound('shriek', this.x, this.z, 1.5); }
  afterStun() { const h = this.hideSpot(this, 12, 60); if (h) { this.x = h.x; this.z = h.z; this.y = this.s.level.floorY(h.x, h.z); } this.to(S.STALKING); this.goal = null; }
  think(dt) {
    const s = this.s, spd = s.diff.speed; if (this.shut && s.time > this.shutT) { if (hyp(this.shut.cx - this.x, this.shut.cz - this.z) > 0.8) { s.openDoor(this.shut.id, false); this.shut.jam = s.time + 6; } this.shut = null; }
    if ((this.lure -= dt) < 0) { this.lure = s.rng.range(13, 26); const p = this.pick(); if (p) { const a = s.rng.range(0, 6.28); s.sound(s.rng.pick(['fakeSteps', 'fakeVoice', 'projectorStart', 'fakeDoor']), p.x + Math.cos(a) * 8, p.z + Math.sin(a) * 8, 1, s.rng.pick(s.alive()).id); } }
    const [p, aw] = this.perceive(dt, 18), ear = this.heard();
    if (ear && (ear.kind === 'projector' || (ear.r > 5 && this.state !== S.CHASING))) { this.lkp = { x: ear.x, z: ear.z }; if (this.state !== S.CHASING || ear.kind === 'projector' && !p) this.to(S.INVESTIGATING); }
    switch (this.state) {
      case S.STALKING: if (p && aw > 0.5) { this.target = p; this.to(S.CHASING); s.sound('cutterScream', this.x, this.z, 1.6); break; }
        if (!this.goal) { const w = s.rng.pick(s.level.waypoints); this.goal = { x: w.x, z: w.z }; } if (this.hop(this.goal.x, this.goal.z, 1.5, 0.85, dt) !== 'moving') { this.wait = (this.wait ?? 0) + dt; this.yaw += dt; if (this.wait > 3) { this.wait = 0; this.goal = null; } } break;
      case S.INVESTIGATING: if (p && aw > 0.45) { this.target = p; this.to(S.CHASING); s.sound('cutterScream', this.x, this.z, 1.6); break; } if (this.hop(this.lkp.x, this.lkp.z, 1.6, 0.6, dt) !== 'moving') { this.yaw += dt * 1.5; if ((this.wait = (this.wait ?? 0) + dt) > 5) { this.wait = 0; this.to(S.STALKING); } } break;
      case S.CHASING: { const T = this.target; if (!T || T.down || T.dead) { this.to(S.STALKING); break; } if (T.hidden) { if (this.checkLocker(T, dt)) break; if (this.t > 1) { this.to(S.STALKING); break; } }
        if (this.sight(T, 24) > 0) { this.lkp = { x: T.x, z: T.z }; this.lost = 0; } else this.lost = (this.lost ?? 0) + dt; if (this.dist(T) < 1.5 && !T.hidden) { this.to(S.ATTACKING); break; }
        this.hop(this.lkp.x, this.lkp.z, 1.55 * spd, 0.4, dt); if (this.lost > 4.5) { this.lost = 0; this.to(S.INVESTIGATING); } break; }
      case S.ATTACKING: { const T = this.target; this.face(T.x, T.z, 0.3); if (this.t > 0.5 && !this.did) { this.did = true; s.sound('snip', this.x, this.z, 2); if (this.dist(T) < 2.1 && !T.hidden) this.strike(T); } if (this.t > 1.6) { this.did = false; this.goal = null; this.to(S.STALKING); this.aware.clear(); } break; }
      default: this.to(S.STALKING);
    }
  }
}

// THE SOMNAMBULIST (1922). Cannot move while anyone is watching it.
export class Somnambulist extends Entity {
  constructor(s, x, z) { super(s, 'somnambulist', x, z); this.rest = 9; }
  stun() { this.rest = 9; this.s.sound('shriek', this.x, this.z, 1); this.vanish(); }
  vanish() { const f = this.nearest() ?? this, h = this.hideSpot(f, 14, 60); if (h) { this.x = h.x; this.z = h.z; this.y = this.s.level.floorY(h.x, h.z); this.path = null; } }
  think(dt) {
    const s = this.s; if (this.rest > 0) { this.rest -= dt; this.to(S.DORMANT); return; }
    const T = this.nearest(); if (!T) return; const d = this.dist(T);
    if (this.seen(40)) { this.to(S.OBSERVING); return; } // frozen between frames
    this.to(S.CHASING); this.face(T.x, T.z, 1); if (d < 1.15) { this.strike(T, 1.1); this.rest = 7; this.vanish(); return; }
    this.go(T.x, T.z, (d > 14 ? 3.6 : 2.7) * s.diff.speed, dt); if (s.time - (this.ls ?? 0) > 0.6) { this.ls = s.time; s.sound('scrape', this.x, this.z, 0.8); }
  }
}

// THE SEAMSTRESS (1971). Blind to red light, relentless in blue.
export class Seamstress extends Entity {
  constructor(s, x, z) { super(s, 'seamstress', x, z); this.to(S.STALKING); }
  sight(p, range) { if (p.gel === 'red' && this.dist(p) > 1.1) return 0; return super.sight(p, range) * (p.gel === 'blue' ? 2 : 0.8); }
  think(dt) {
    const s = this.s, spd = s.diff.speed, [p, aw] = this.perceive(dt, 20), ear = this.heard(); if (ear && ear.r > 6 && this.state !== S.CHASING && this.state !== S.ATTACKING) { this.lkp = { x: ear.x, z: ear.z }; this.to(S.INVESTIGATING); }
    if (p && aw > 0.4 && this.state !== S.CHASING && this.state !== S.ATTACKING) { this.target = p; this.to(S.CHASING); s.sound('gasp', this.x, this.z, 1.7); }
    switch (this.state) {
      case S.STALKING: if (!this.goal) { const near = this.pick(), w = s.rng.pick(s.level.waypoints.filter((q) => !near || hyp(q.x - near.x, q.z - near.z) < 20)) ?? s.level.waypoints[0]; this.goal = { x: w.x, z: w.z }; } if (this.go(this.goal.x, this.goal.z, 1.5 * spd, dt) !== 'moving') { this.yaw += dt * 0.8; if ((this.wait = (this.wait ?? 0) + dt) > 3.5) { this.wait = 0; this.goal = null; } } break;
      case S.INVESTIGATING: if (this.go(this.lkp.x, this.lkp.z, 2.5 * spd, dt) !== 'moving') { this.yaw += dt * 1.4; if ((this.wait = (this.wait ?? 0) + dt) > 4) { this.wait = 0; this.to(S.STALKING); } } break;
      case S.CHASING: { const T = this.target; if (!T || T.down || T.dead) { this.to(S.STALKING); break; } if (T.hidden && this.checkLocker(T, dt)) break; if (this.sight(T, 30) > 0) { this.lkp = { x: T.x, z: T.z }; this.lost = 0; } else this.lost = (this.lost ?? 0) + dt; if (this.dist(T) < 1.3 && !T.hidden && (T.gel !== 'red' || this.lost < 0.8)) { this.to(S.ATTACKING); break; } this.go(this.lkp.x, this.lkp.z, 3.9 * spd, dt); if (this.lost > 1.8) { this.lost = 0; this.aware.clear(); s.sound('hum', this.x, this.z, 1.2); this.to(S.INVESTIGATING); } break; }
      case S.ATTACKING: { const T = this.target; this.face(T.x, T.z, dt * 9); if (this.t > 0.45 && !this.did) { this.did = true; if (this.dist(T) < 2) this.strike(T); } if (this.t > 1.8) { this.did = false; this.goal = null; this.aware.clear(); this.to(S.STALKING); } break; }
      default: this.to(S.STALKING);
    }
  }
}

// THE COUNSELOR (1984). Always walking towards you. Running tells him to hurry.
export class Counselor extends Entity {
  constructor(s, x, z) { super(s, 'counselor', x, z); this.rush = 0; this.rest = 8; this.damage = 1.35; }
  think(dt) {
    const s = this.s; if (this.rest > 0) { this.rest -= dt; this.to(S.DORMANT); return; }
    const ear = this.heard(); if (ear && ear.r > 9) this.rush = 4.5; for (const n of s.noises) if (n.r > 11) this.rush = Math.max(this.rush, 3); this.rush -= dt;
    let T = this.nearest(); const hid = s.alive().find((p) => p.hidden && this.dist(p) < 14); if (!T && !hid) return;
    if (hid && (!T || this.dist(hid) < this.dist(T))) { if (this.checkLocker(hid, dt)) return; if (!T) { this.to(S.INVESTIGATING); if (!this.goal || this.go(this.goal.x, this.goal.z, 1.5, dt) !== 'moving') { const w = s.rng.pick(s.level.waypoints); this.goal = { x: w.x, z: w.z }; } return; } }
    if (this.state === S.ATTACKING) { this.face(T.x, T.z, dt * 8); if (this.t > 0.7 && !this.did) { this.did = true; s.sound('axe', this.x, this.z, 1.6); if (this.dist(T) < 2.2) this.strike(T); } if (this.t > 1.4) { this.did = false; this.rest = 3.5; } return; }
    if (this.dist(T) < 1.5) return this.to(S.ATTACKING);
    this.to(this.rush > 0 ? S.CHASING : S.STALKING); this.go(T.x, T.z, (this.rush > 0 ? 3.3 : 1.75) * s.diff.speed, dt);
  }
}

// A thing that is not there. Only some players see it, and it never hurts anyone.
export class Phantom extends Entity {
  constructor(s, x, z, forIds, look = 'viewer', walk = false) { super(s, look, x, z); this.solid = false; this.seenBy = new Set(forIds); this.walk = walk; this.to(S.OBSERVING); }
  stun() { this.gone = true; }
  think(dt) {
    const p = this.s.players.get([...this.seenBy][0]); if (!p || this.t > 16) { this.gone = true; return; } this.face(p.x, p.z, dt * 4); const d = this.dist(p);
    if (this.walk && d > 1.2) { this.state = S.CHASING; this.go(p.x, p.z, 3.4, dt); }
    if (d < (this.walk ? 1.5 : 4.5)) { this.gone = true; this.s.emit({ e: 'burn', x: this.x, z: this.z }, p.id); this.s.sound('whisper', this.x, this.z, 1.5, p.id); this.s.sanity(p, -3); }
  }
}

const TYPES = { viewer: Viewer, cutter: Cutter, somnambulist: Somnambulist, seamstress: Seamstress, counselor: Counselor };
export const createEntity = (s, type, x, z) => new TYPES[type](s, x, z);

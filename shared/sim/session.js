// The authoritative game. Runs on the Node server for co-op and inside the browser for solo play, so both modes
// share the same rules. It never touches the DOM or the network: input arrives through handle(), output leaves through `out`.
import { PLAYER, BTN, DIFFICULTY, INVENTORY_SLOTS, OUTFITS, SCARES } from '../constants.js';
import { ITEMS, MODES } from '../game-types.js';
import { buildLevel } from '../levels/index.js';
import { stepPlayer } from '../movement.js';
import { cleanInput, cleanText } from '../protocol.js';
import { Rng } from '../rng.js';
import { PUZZLES, makePuzzle } from '../puzzles.js';
import { CHAPTERS, seedChapter } from '../campaign.js';
import { DOCS, RECORDINGS } from '../story.js';
import { createEntity, FOV_SEEN } from './entities.js';
import { Director } from './director.js';

const GROUPS = { lanterns: ['lantern0', 'lantern1', 'lantern2'], anchor: ['anchorA', 'anchorB', 'anchorC'], chamber: ['leverL', 'leverR'] };

export class GameSession {
  /** @param {{seed:string,mode?:string,difficulty?:string,chapter?:number,save?:object,memory?:object}} o */
  constructor(o) {
    let sv = o.save;
    this.seed = String(sv?.seed ?? o.seed ?? Date.now()); this.mode = o.mode ?? MODES.SOLO;
    this.diffId = DIFFICULTY[sv?.difficulty ?? o.difficulty] ? (sv?.difficulty ?? o.difficulty) : 'standard'; this.diff = DIFFICULTY[this.diffId];
    this.rng = new Rng(this.seed + ':live:' + (sv?.time ?? 0));
    this.memory = { deaths: [], seen: {}, runs: 0, ...o.memory };
    this.players = new Map(); this.out = []; this.time = sv?.time ?? 0; this.local = {}; this.entities = []; this.nextId = 1;
    this.chapter = Math.max(0, Math.min(7, sv?.chapter ?? o.chapter ?? 0)); this.step = 0;
    const base = sv ?? { ...seedChapter(this.chapter), taken: [], doors: {}, reels: [] };
    this.flags = { ...base.flags }; this.team = { ...base.team }; this.taken = new Set(base.taken); this.doorState = structuredClone(base.doors ?? {}); this.reels = new Set(base.reels);
    // Early saves could be locked inside the cinema without a ticket. Send those players back out to collect it.
    if (sv && this.chapter === 0 && this.flags.inside && !this.team.ticket) { delete this.flags.inside; sv = { ...sv, level: 'cinema', pos: 'start' }; }
    this.puzzles = {}; this.levers = {}; this.projectors = {}; this.circuits = {};
    this.stats = { deaths: 0, revives: 0, flashes: 0, mistakes: 0, ...sv?.stats };
    this.savedPlayers = sv?.players ?? {};
    this.director = new Director(this);
    this.ended = false; this.wiped = 0; this.slowT = 0; this.noises = [];
    const ch = CHAPTERS[this.chapter];
    this.loadLevel(sv?.level ?? ch.level, sv?.pos ?? ch.point);
    this.cp = { level: this.levelId, pos: this.spawn };
    this.syncStep(true);
  }

  // ---- output ----------------------------------------------------------------
  emit(ev, to = null) { this.out.push({ to, ev }); }
  drain() { const o = this.out; this.out = []; return o; }
  say(who, text, dur = 4, to) { this.emit({ e: 'say', who, text, dur }, to); }
  sound(n, x, z, v = 1, to) { this.emit({ e: 'snd', n, x: +x.toFixed(2), z: +z.toFixed(2), v }, to); }
  cine(id, to) { this.emit({ e: 'cine', id }, to); }
  screen(mode) { this.screenMode = mode; this.emit({ e: 'screen', mode }); }
  award(p, id) { this.emit({ e: 'ach', id }, p.id); }
  awardAll(id) { this.emit({ e: 'ach', id }); }

  // ---- state changes that every client mirrors ---------------------------------
  set(k, v = true) { if (this.flags[k] === v) return; if (v === false) delete this.flags[k]; else this.flags[k] = v; this.emit({ e: 'flag', k, v }); }
  circuit(k, on) { if (!!this.circuits[k] === on) return; this.circuits[k] = on; this.emit({ e: 'circ', k, on }); }
  doorById(id) { return this.level.doors.find((d) => d.id === id); }
  openDoor(id, open, quiet) {
    const d = this.doorById(id); if (!d || d.isOpen === open) return;
    if (!open && this.anyNear(d.cx, d.cz, 0.55)) return;
    d.isOpen = open; this.saveDoor(d); this.emit({ e: 'door', i: d.di, open, locked: d.locked, q: quiet ? 1 : 0 });
  }
  lockDoor(id, locked) { const d = this.doorById(id); if (!d || d.locked === locked) return; d.locked = locked; this.saveDoor(d); this.emit({ e: 'door', i: d.di, open: d.isOpen, locked, q: 1 }); }
  saveDoor(d) { if (d.style !== 'phase') (this.doorState[this.level.id + (this.variant() || '')] ??= {})[d.id] = [d.isOpen ? 1 : 0, d.locked ? 1 : 0]; }
  variant() { return this.levelId === 'cinema' && this.chapter >= 5 ? (this.chapter >= 7 ? 7 : 5) : 0; }
  giveTeam(kind, n = 1) { this.team[kind] = (this.team[kind] ?? 0) + n; this.emit({ e: 'team', team: { ...this.team }, got: kind }); }

  // ---- queries used by level scripts -----------------------------------------------
  alive() { return [...this.players.values()].filter((p) => p.connected && !p.down && !p.dead && p.loaded); }
  anyNear(x, z, r) { for (const p of this.players.values()) if (p.connected && Math.hypot(p.x - x, p.z - z) < r) return true; return this.entities.some((e) => e.present && Math.hypot(e.x - x, e.z - z) < r); }
  leverCount(g) { return GROUPS[g].filter((id) => this.flags['lit_' + id]).length; }
  livingFound() { return [0, 1, 2].filter((i) => this.flags['fig_fig' + i]).length; }
  endingsAllowed() { const n = this.reels.size; return ['seat', 'burn', ...(n >= 4 ? ['director'] : []), ...(n >= 7 ? ['houselights'] : [])]; }
  // Is a point inside somebody's view?
  observed(x, z, range = 30, ignore) {
    return this.alive().some((p) => {
      if (p === ignore || p.hidden) return false; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      if (d > range) return false; if (d < 0.8) return true;
      if ((-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d < FOV_SEEN) return false;
      return this.level.sees(p.x, p.z, x, z, 1.7);
    });
  }
  lightAt(x, z) {
    let v = 0;
    for (const l of this.level.lights) {
      if (l.circuit !== 'always' && !this.circuits[l.circuit]) continue;
      const d = Math.hypot(l.x - x, l.z - z); if (d > l.range * 0.8 || !l.int) continue;
      const k = (1 - d / (l.range * 0.8)) * Math.min(1.5, l.int); if (k > 0.05 && this.level.sees(l.x, l.z, x, z, 9)) v += k;
    }
    return v;
  }
  gelAt(x, z) { let b = null, bd = 1e9; for (const l of this.level.lights) if (l.gel !== undefined) { const d = Math.hypot(l.x - x, l.z - z); if (d < bd && this.level.sees(l.x, l.z, x, z, 9)) { bd = d; b = l; } } return !b || bd > 5.2 ? 'dark' : (b.gel ^ (this.local.gel ?? 0)) ? 'blue' : 'red'; }

  // ---- levels ------------------------------------------------------------------------
  loadLevel(id, where) {
    this.levelId = id; this.level = buildLevel(id, this.seed, this.chapter); this.local = {}; this.circuits = {}; this.projectors = {}; this.levers = {}; this.noises = []; this.screenMode = null;
    const ds = this.doorState[id + (this.variant() || '')] ?? {};
    for (const d of this.level.doors) if (ds[d.id]) { d.isOpen = !!ds[d.id][0]; d.locked = !!ds[d.id][1]; }
    const pt = typeof where === 'string' ? (this.level.points[where] ?? Object.values(this.level.points)[0]) : where;
    this.spawn = { x: pt.x, z: pt.z, yaw: pt.yaw ?? 0 };
    this.zonesHit = new Set(); this.populate();
  }
  populate() { this.entities = []; this.level.script.enter?.(this); this.director.reset(); }
  goLevel(id, point) {
    this.level.script.leave?.(this);
    this.set(id + 'In'); this.levelId = id; this.checkSteps(true); // may start the next chapter, which decides how the level is dressed
    this.loadLevel(id, point);
    let i = 0; for (const p of this.players.values()) this.place(p, this.spawn, i++);
    for (const p of this.players.values()) { p.loaded = false; p.loadT = 0; p.down = p.dead = false; p.health = Math.max(p.health, 40); }
    this.checkSteps(true); this.checkpoint(); this.emit({ e: 'level' });
  }
  place(p, at, i = 0) {
    const off = [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8]][i % 4];
    [p.x, p.z] = this.level.resolve(at.x + off[0], at.z + off[1], PLAYER.radius); if (!this.level.roomAt(p.x, p.z)) { p.x = at.x; p.z = at.z; }
    p.yaw = at.yaw ?? 0; p.pitch = 0; p.y = this.level.floorY(p.x, p.z); p.vx = p.vz = p.vy = p.air = 0; p.hidden = null; p.queue.length = 0; p.room = null; p.trace = [];
    this.teleported(p);
  }
  // The front doors lock for good, so anybody still on the street comes in with the group.
  bringInside() { let i = 0; for (const p of this.players.values()) if (p.z > 69.5 && this.levelId === 'cinema') { this.place(p, { x: 40, z: 66.5, yaw: 0 }, i++); this.emit({ e: 'fade' }, p.id); } }
  teleported(p) { p.warp = (p.warp ?? 0) + 1; }

  // ---- players -----------------------------------------------------------------------
  addPlayer(id, prof = {}) {
    let p = this.players.get(id);
    if (p) { p.connected = true; p.loaded = false; p.loadT = 0; p.queue.length = 0; return p; }
    const sv = this.savedPlayers[prof.key ?? 'solo'] ?? {};
    p = { id, key: prof.key ?? 'solo', name: cleanText(prof.name, 16) || 'Patron', outfit: OUTFITS[prof.outfit] ? prof.outfit : 'patron', vx: 0, vz: 0, vy: 0, air: 0, stamina: 100, winded: false, queue: [], budget: 0, ack: 0, connected: true, loaded: false, loadT: 0,
      health: sv.health ?? 100, sanity: sv.sanity ?? 100, battery: sv.battery ?? 100, light: false, beam: 0.5, inv: sv.inv ?? [{ kind: 'battery', n: 1 }], hidden: null, down: false, dead: false, downT: 0, rev: 0, trace: [], traceT: 0, lit: 0, lastHit: -99, examined: {}, scares: 'normal', noise: 0, step: 0, joined: this.time };
    this.players.set(id, p); this.place(p, this.cp?.level === this.levelId ? this.cp.pos : this.spawn, this.players.size - 1);
    this.emit({ e: 'join', id, name: p.name }); return p;
  }
  removePlayer(id) { const p = this.players.get(id); if (!p) return; this.savedPlayers[p.key] = this.packPlayer(p); this.players.delete(id); this.emit({ e: 'leave', id, name: p.name }); }
  disconnect(id) { const p = this.players.get(id); if (p) { p.connected = false; p.queue.length = 0; p.hidden = null; } }
  packPlayer(p) { return { health: Math.max(30, p.health), sanity: p.sanity, battery: p.battery, inv: p.inv }; }

  hurt(p, dmg, by) {
    if (p.down || p.dead || this.ended || this.time - p.lastHit < 1) return;
    p.lastHit = this.time; p.health -= dmg; p.hidden = null; this.emit({ e: 'hurt', id: p.id, by, dmg }); this.sanity(p, -12);
    if (p.health <= 0) { p.health = 0; this.fall(p, by); }
  }
  fall(p, by) {
    const others = this.alive().filter((q) => q !== p);
    this.recordDeath(p, by); this.stats.deaths++; this.award(p, 'firstdeath');
    if (others.length) { p.down = true; p.downT = PLAYER.bleedOut; p.rev = 0; this.emit({ e: 'down', id: p.id, by }); }
    else { p.dead = true; this.emit({ e: 'death', id: p.id, by }); if (!this.alive().length) this.wiped = 5; }
  }
  recordDeath(p, by) {
    const r = this.level.roomAt(p.x, p.z);
    this.memory.deaths.push({ level: this.levelId, room: r?.id, roomName: r?.name, x: +p.x.toFixed(2), z: +p.z.toFixed(2), by, outfit: p.outfit, name: p.name, trace: p.trace.slice(-24), at: Date.now(), n: this.stats.deaths });
    if (this.memory.deaths.length > 16) this.memory.deaths.shift();
    this.emit({ e: 'memory', m: this.memory });
  }
  sanity(p, d) { if (d < 0) d *= this.diff.sanity; p.sanity = Math.max(0, Math.min(100, p.sanity + d)); }
  respawn() {
    this.wiped = 0;
    if (this.cp.level !== this.levelId) { this.loadLevel(this.cp.level, this.cp.pos); this.emit({ e: 'level' }); for (const p of this.players.values()) { p.loaded = false; p.loadT = 0; } }
    else { for (const k of Object.keys(this.levers)) delete this.levers[k]; this.populate(); }
    let i = 0; for (const p of this.players.values()) { p.down = p.dead = false; p.health = 70; p.sanity = Math.max(45, p.sanity); p.battery = Math.max(40, p.battery); p.stamina = 100; this.place(p, this.cp.pos, i++); }
    this.emit({ e: 'respawn' });
  }

  // ---- messages from clients ------------------------------------------------------------
  handle(id, m) {
    const p = this.players.get(id); if (!p || !m) return;
    switch (m.t) {
      case 'in': if (p.queue.length < 40) p.queue.push(cleanInput(m)); break;
      case 'ins': if (Array.isArray(m.q)) for (const i of m.q.slice(0, 12)) if (p.queue.length < 40 && i) p.queue.push(cleanInput(i)); break;
      case 'loaded': p.loaded = true; break;
      case 'use': this.use(p, String(m.id)); break;
      case 'light': if (this.team.flashlight && !p.down) { p.light = !!m.on && p.battery > 0; p.beam = Math.max(0, Math.min(1, Number(m.beam) || 0)); } break;
      case 'item': this.item(p, m.a, m.slot | 0); break;
      case 'puz': this.puzzle(p, String(m.id), m.d ?? {}, m.a); break;
      case 'chat': { const text = cleanText(m.m, 160); if (text) this.emit({ e: 'chat', id, name: p.name, text }); break; }
      case 'pref': if (Object.hasOwn(SCARES, m.scares)) p.scares = m.scares; break;
      case 'mark': this.emit({ e: 'mark', id, x: Number(m.x) || 0, y: Number(m.y) || 0, z: Number(m.z) || 0 }); break;
    }
  }

  active(o) {
    if (this.taken.has(this.levelId + ':' + o.id) || o.off) return false;
    if (!o.when) return true; return o.when[0] === '!' ? !this.flags[o.when.slice(1)] : !!this.flags[o.when];
  }
  inReach(p, o) {
    const r = o.r ?? PLAYER.reach;
    if (Math.hypot(p.x - o.x, p.z - o.z) > r + 0.7) return false;
    return o.type === 'door' || o.type === 'puzzle' || o.type === 'portal' || o.type === 'hide' || this.level.sees(p.x, p.z, p.x + (o.x - p.x) * 0.9, p.z + (o.z - p.z) * 0.9, 9);
  }
  use(p, id) {
    if (p.dead || p.down) return;
    if (p.hidden) { this.unhide(p); return; }
    const o = this.level.objectById[id]; if (!o || !this.active(o) || !this.inReach(p, o)) return;
    const deny = (text) => { this.emit({ e: 'deny', text }, p.id); this.sound('locked', o.x, o.z, 0.7); };
    if (o.needsTeam && !this.flags[o.needsUnless] && (this.team[o.needsTeam[0]] ?? 0) < o.needsTeam[1]) return deny(o.needText + '.');
    if (o.needCircuit && !this.circuits[o.needCircuit]) return deny('No power.');
    const sc = this.level.script;
    switch (o.type) {
      case 'door': {
        const d = this.level.doors[o.door];
        if (d.locked) {
          if (d.key && this.team[d.key]) { this.lockDoor(d.id, false); this.sound('unlock', o.x, o.z); this.openDoor(d.id, true); return; }
          return deny(d.sealed ?? (d.key ? `Locked. It needs the ${ITEMS[d.key].name}.` : 'It will not open.'));
        }
        if (d.jam > this.time) return deny('Something is holding it shut.');
        this.openDoor(d.id, !d.isOpen); this.noise(o.x, o.z, p.crouch ? 3 : 7); break;
      }
      case 'item': {
        const def = ITEMS[o.kind];
        if (def.team) { this.take(o); this.giveTeam(o.kind); if (o.log) this.emit({ e: 'rec', ...RECORDINGS[o.log], n: o.log }); if (o.doc) this.sendDoc(p, o.doc); }
        else { if (!this.addItem(p, o.kind)) return deny('Your pockets are full.'); this.take(o); this.emit({ e: 'got', kind: o.kind }, p.id); }
        this.sound('pickup', o.x, o.z, 0.6); if (o.script) sc.take?.[o.id]?.(this, p, o); break;
      }
      case 'reel': this.take(o); this.reels.add(o.reel); this.sound('reel', o.x, o.z); this.emit({ e: 'reel', n: o.reel, have: [...this.reels], by: p.name }); this.sanity(p, -6); if (this.reels.size === 9) this.awardAll('reels'); this.checkpoint(); break;
      case 'doc': this.sendDoc(p, o.doc); this.sound('paper', o.x, o.z, 0.5); break;
      case 'hide': {
        if ([...this.players.values()].some((q) => q.hidden === o.id)) return deny('Someone is already in there.');
        p.hidden = o.id; p.hideT = this.time; p.light = false; [p.x, p.z] = o.inside; p.yaw = o.yaw; p.y = this.level.floorY(p.x, p.z); p.vx = p.vz = 0; this.teleported(p); this.sound('locker', o.x, o.z); this.noise(o.x, o.z, 4); break;
      }
      case 'charge': if (p.battery > 97) return deny('Already charged.'); p.battery = 100; this.sound('charge', o.x, o.z); this.noise(o.x, o.z, 6); this.emit({ e: 'got', kind: 'charge' }, p.id); break;
      case 'projector': { const on = !(this.projectors[o.id] > this.time); this.projectors[o.id] = on ? this.time + 30 : 0; this.emit({ e: 'proj', id: o.id, on, screen: o.screen }); this.sound(on ? 'projectorStart' : 'projectorStop', o.x, o.z); break; }
      case 'lever': {
        if (o.latch) { if (this.flags['lit_' + o.id]) return; this.set('lit_' + o.id); sc.leverOne?.(this, o); }
        else { this.levers[o.id] = this.time + (this.players.size > 1 ? 5 : 26); this.emit({ e: 'lever', id: o.id, on: true }); if (this.players.size < 2) this.say('narr', 'The breaker ticks as it winds back up.', 3); }
        this.sound('lever', o.x, o.z); this.noise(o.x, o.z, 10);
        const all = GROUPS[o.group]; if (all.every((i) => this.flags['lit_' + i] || this.levers[i] > this.time)) { for (const i of all) { this.set('lit_' + i); delete this.levers[i]; } sc.lever?.[o.group]?.(this); }
        break;
      }
      case 'puzzle': { const q = this.puz(o.puzzle), P = PUZZLES[o.puzzle]; if (P.ready && !P.ready(this)) return deny('Frames are still missing from the strip.'); this.emit({ e: 'puzzle', id: o.id, kind: o.puzzle, title: P.title, part: o.part, pub: { ...q.pub, ...P.extra?.(this) } }, p.id); break; }
      case 'figure': this.figure(p, o); break;
      case 'portal': this.portal(p, o); break;
      case 'use': sc.use?.[o.id]?.(this, p, o); break;
    }
    this.checkSteps();
  }
  take(o) { this.taken.add(this.levelId + ':' + o.id); this.emit({ e: 'take', id: o.id }); }
  sendDoc(p, id) {
    const d = DOCS[id]; let body = d.body;
    if (id === 'ledger') body = `TWENTY YEARS OF ELIAS VOSS\n\nThe reclusive owner of the Eclipse made his first picture in ${this.puz('keypad').key}, aged eleven, with a camera he claimed to have "found already running".\n\nHe has not been seen since the final screening. Neither has anybody else.`;
    if (id === 'gallery') body = `Nineteen photographs of the same empty chair, over nineteen years. In each one the chair is closer.\n\nFour have a letter pencilled on the back. In order of date they read:\n\n${this.puz('letters').key.split('').join('  .  ')}`;
    this.emit({ e: 'doc', id, title: d.title, body }, p.id);
  }
  figure(p, o) {
    if (o.crowd) { this.say('narr', 'It does not turn. Everyone else does.', 3, p.id); this.sanity(p, -4); return; }
    if (this.flags['fig_' + o.id]) return;
    if (!p.examined[o.id]) {
      p.examined[o.id] = 1;
      const real = ['Breath fogs in front of her mouth. She is trying not to blink.', 'His fingers are dug into the armrest. There is a pulse in his neck.', 'A child. The eyes follow your light, then flick to the row behind.'];
      const fake = ['Under the brim there is no face, only more brim.', 'The coat is buttoned over nothing.', 'It is warm. It has no weight. The seat has not folded down.', 'It is smiling at the screen. The smile goes all the way round.'];
      this.say('narr', `${o.seat}. ${o.real ? real[o.who % 3] : fake[o.who % 4]}`, 5, p.id); this.emit({ e: 'examined', id: o.id }, p.id); if (!o.real) this.sanity(p, -3); return;
    }
    if (o.real) {
      this.set('fig_' + o.id); this.say('narr', ['She stands, whispers "thank you, is it over?", and goes.', 'He runs. He does not look at the screen.', 'The child takes your hand for a second. Then the seat is empty.'][o.who % 3], 5); this.sound('seat', o.x, o.z);
      if (this.livingFound() >= 3) { this.set('screenOpen'); this.screen('door'); this.sound('stinger', 40, 14, 2); if (!this.stats.mistakes) this.awardAll('perfect'); this.say('voss', 'You have ruined the house count. Come and explain yourself. Up here. In the picture.', 7); }
    } else { this.stats.mistakes++; this.sanity(p, -16); this.emit({ e: 'turn' }); this.sound('choir', o.x, o.z, 1.4); this.provoke(p, 0.5); this.say('narr', 'Every head in the theatre turns to look at you.', 4); }
  }
  portal(p, o) {
    if (o.warp) { [p.x, p.z] = [o.warp[0], o.warp[1]]; p.yaw = o.warp[2]; p.y = this.level.floorY(p.x, p.z); p.vx = p.vz = 0; this.teleported(p); this.sound('ladder', p.x, p.z); this.emit({ e: 'fade' }, p.id); return; }
    const need = this.alive(); const here = need.filter((q) => q === p || Math.hypot(q.x - o.x, q.z - o.z) < 7);
    if (o.gather && here.length < need.length) return this.emit({ e: 'deny', text: `Wait for the others (${here.length}/${need.length} here).` }, p.id);
    if ([...this.players.values()].some((q) => q.connected && q.down)) return this.emit({ e: 'deny', text: 'Somebody is down. Do not leave them.' }, p.id);
    this.emit({ e: 'portal', film: !!this.level.env.film || ['lantern', 'crimson', 'camp'].includes(o.to) }); this.goLevel(o.to, o.point);
    if (this.levelId === 'streets' && this.chapter < 4) this.checkSteps();
  }
  unhide(p) { const o = this.level.objectById[p.hidden]; p.hidden = null; if (o) { [p.x, p.z] = this.level.resolve(o.exit[0], o.exit[1], PLAYER.radius); this.teleported(p); this.sound('locker', o.x, o.z); } }

  // ---- inventory ---------------------------------------------------------------------------
  addItem(p, kind) {
    const st = p.inv.find((s) => s.kind === kind && s.n < (ITEMS[kind].stack ?? 1)); if (st) { st.n++; return true; }
    if (p.inv.length >= INVENTORY_SLOTS) return false; p.inv.push({ kind, n: 1 }); return true;
  }
  item(p, a, i) {
    const s = p.inv[i]; if (!s || p.dead || p.down) return; const spend = () => { if (--s.n <= 0) p.inv.splice(p.inv.indexOf(s), 1); };
    if (a === 'use') {
      if (s.kind === 'battery') { if (p.battery > 95) return this.emit({ e: 'deny', text: 'The flashlight is already full.' }, p.id); p.battery = Math.min(100, p.battery + 50); this.sound('battery', p.x, p.z, 0.6); }
      else if (s.kind === 'medkit') { if (p.health >= 100) return this.emit({ e: 'deny', text: 'You are not hurt.' }, p.id); p.health = Math.min(100, p.health + 50); this.sound('heal', p.x, p.z, 0.6); }
      else if (s.kind === 'tonic') { p.sanity = Math.min(100, p.sanity + 45); this.sound('drink', p.x, p.z, 0.6); }
      else if (s.kind === 'flash') this.flash(p); else return;
      spend();
    } else if (a === 'drop') {
      const [x, z] = this.level.resolve(p.x - Math.sin(p.yaw) * 0.7, p.z - Math.cos(p.yaw) * 0.7, 0.15); this.spawnDrop(s.kind, x, z); spend(); this.sound('drop', x, z, 0.5);
    } else if (a === 'give') {
      const q = this.alive().filter((o) => o !== p).sort((u, v) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(v.x - p.x, v.z - p.z))[0];
      if (!q || Math.hypot(q.x - p.x, q.z - p.z) > 3) return this.emit({ e: 'deny', text: 'No teammate close enough.' }, p.id);
      if (!this.addItem(q, s.kind)) return this.emit({ e: 'deny', text: `${q.name} has no room.` }, p.id);
      const kind = s.kind; spend(); this.emit({ e: 'got', kind, from: p.name }, q.id); this.emit({ e: 'note', text: `You gave ${q.name}: ${ITEMS[kind].name}` }, p.id);
    }
  }
  spawnDrop(kind, x, z) { const o = { id: 'drop' + this.nextId++, type: 'item', kind, x, z, y: this.level.floorY(x, z) + 0.08 }; this.level.objects.push(o); this.level.objectById[o.id] = o; this.emit({ e: 'drop', o }); }
  flash(p) {
    this.emit({ e: 'flash', id: p.id, x: p.x, z: p.z }); this.sound('flash', p.x, p.z, 1.5); this.noise(p.x, p.z, 12); this.stats.flashes++;
    for (const e of this.entities) { if (!e.present) continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d < 11 && (d < 1.5 || (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d > 0.3) && this.level.sees(p.x, p.z, e.x, e.z, 1.8)) { e.stun(); this.award(p, 'flash'); } }
  }

  // ---- puzzles -------------------------------------------------------------------------------
  puz(k) { return (this.puzzles[k] ??= makePuzzle(k, this.seed)); }
  puzzle(p, id, d, a) {
    const o = this.level.objectById[id]; if (!o || o.type !== 'puzzle' || !this.active(o) || !this.inReach(p, o)) return;
    if (o.needsTeam && (this.team[o.needsTeam[0]] ?? 0) < o.needsTeam[1]) return;
    const P = PUZZLES[o.puzzle], q = this.puz(o.puzzle); if (P.ready && !P.ready(this)) return;
    if (P.move) { P.move(q, d, o); this.emit({ e: 'pub', kind: o.puzzle, pub: { ...q.pub, ...P.extra?.(this) } }); if (!P.check(q, d, this)) return; }
    else if (!P.check(q, d, this)) { P.fail?.(this, q, p); this.emit({ e: 'solve', kind: o.puzzle, ok: false }, p.id); return; }
    P.done(this, p, d); this.emit({ e: 'solve', kind: o.puzzle, ok: true }); this.checkSteps();
  }

  // ---- AI hooks --------------------------------------------------------------------------------
  noise(x, z, r, kind = 'step') { this.noises.push({ x, z, r, kind }); }
  provoke(p, amount) { this.director.provoke(p, amount); }
  provokeAll(a) { for (const p of this.alive()) this.provoke(p, a); }
  spawnFilm(type, x, z) { this.entities.push(createEntity(this, type, x, z)); }

  // ---- campaign -----------------------------------------------------------------------------------
  curStep() { return CHAPTERS[this.chapter].steps[this.step]; }
  syncStep(silent) { const st = CHAPTERS[this.chapter].steps; this.step = 0; while (this.step < st.length - 1 && st[this.step].done(this)) this.step++; if (!silent) this.sendObjective(); }
  objective() { const c = CHAPTERS[this.chapter], s = c.steps[this.step]; const at = s.at && s.at[0] === this.levelId ? this.level.objectById[s.at[1]] : null; return { chapter: this.chapter, step: s.id, n: this.step, of: c.steps.length, text: typeof s.text === 'function' ? s.text(this) : s.text, at: at ? [at.x, at.y, at.z] : null }; }
  sendObjective() { const o = this.objective(), k = o.chapter + o.text + this.levelId; if (k !== this.objKey) { this.objKey = k; this.emit({ e: 'obj', o }); } }
  checkSteps(quiet) {
    if (this.ended) return; let moved = false;
    for (let guard = 0; guard < 40; guard++) {
      const c = CHAPTERS[this.chapter], s = c.steps[this.step]; if (!s.done(this)) break;
      moved = true; this.emit({ e: 'xp', n: 25, why: 'objective' });
      if (this.step < c.steps.length - 1) this.step++;
      else if (this.chapter < 7) {
        this.awardAll('ch' + this.chapter); this.emit({ e: 'xp', n: 150, why: 'chapter', chapter: this.chapter });
        this.chapter++; this.step = 0; const n = CHAPTERS[this.chapter]; this.emit({ e: 'chapter', n: this.chapter, name: n.name, tag: n.tag, quote: n.quote });
        this.director.chapter();
      } else break;
    }
    this.sendObjective(); if (moved && !quiet) this.checkpoint();
  }
  checkpoint() {
    const p = this.alive()[0]; const pos = p && !p.hidden ? { x: +p.x.toFixed(2), z: +p.z.toFixed(2), yaw: +p.yaw.toFixed(2) } : this.spawn;
    // Never save a position with something about to grab you.
    if (this.entities.some((e) => e.present && e.solid && Math.hypot(e.x - pos.x, e.z - pos.z) < 6)) this.cp = { level: this.levelId, pos: this.cp?.level === this.levelId ? this.cp.pos : this.spawn };
    else this.cp = { level: this.levelId, pos };
    this.emit({ e: 'save', data: this.serialize() });
  }
  serialize() {
    const players = { ...this.savedPlayers }; for (const p of this.players.values()) players[p.key] = structuredClone(this.packPlayer(p));
    return { v: 1, seed: this.seed, difficulty: this.diffId, chapter: this.chapter, level: this.cp.level, pos: this.cp.pos, flags: { ...this.flags }, team: { ...this.team }, taken: [...this.taken], doors: structuredClone(this.doorState), reels: [...this.reels], players, time: Math.round(this.time), stats: { ...this.stats }, at: Date.now() };
  }
  runFinal() { if (this.ended) return; this.set('ended'); this.ended = true; const id = this.flags.choice ?? 'burn'; this.entities = []; this.awardAll('end_' + id); this.awardAll('ch7'); this.emit({ e: 'xp', n: 600, why: 'ending' }); this.memory.runs++; this.emit({ e: 'memory', m: this.memory }); this.emit({ e: 'ending', id, stats: { ...this.stats, time: this.time, reels: this.reels.size, difficulty: this.diffId } }); }

  // ---- main loop -------------------------------------------------------------------------------------
  tick(dt) {
    if (this.ended) return;
    const waiting = [...this.players.values()].some((p) => p.connected && !p.loaded && (p.loadT += dt) < 25);
    if (waiting) return;
    this.time += dt;
    for (const p of this.players.values()) if (p.connected) this.tickPlayer(p, dt);
    if (this.wiped > 0) { this.wiped -= dt; if (this.wiped <= 0) this.respawn(); return; }
    for (const [id, t] of Object.entries(this.projectors)) if (t) { if (t < this.time) { this.projectors[id] = 0; this.emit({ e: 'proj', id, on: false }); } else if (Math.floor(this.time) !== Math.floor(this.time - dt)) { const o = this.level.objectById[id]; this.noise(o.x, o.z, 45, 'projector'); } }
    for (const [id, t] of Object.entries(this.levers)) if (t < this.time) { delete this.levers[id]; this.emit({ e: 'lever', id, on: false }); const o = this.level.objectById[id]; this.sound('lever', o.x, o.z); }
    const cur = this.level; this.level.script.tick?.(this, dt);
    for (const z of this.level.zones) if (!this.zonesHit.has(z.id) || !z.once) for (const p of this.alive()) if (p.x > z.x && p.x < z.x + z.w && p.z > z.z && p.z < z.z + z.d) { this.level.script.zone?.[z.id]?.(this, p); break; }
    for (const e of this.entities) e.update(dt);
    this.entities = this.entities.filter((e) => !e.gone); this.noises.length = 0;
    if (this.level !== cur) return;
    this.director.tick(dt);
    if ((this.slowT += dt) >= 1) { this.slowT -= 1; this.level.script.slow?.(this, 1); this.checkSteps(); }
  }
  tickPlayer(p, dt) {
    p.budget = Math.min(0.35, p.budget + dt * 1.05);
    p.slow = p.down ? 0.22 : p.health < 30 ? 0.86 : 1;
    let hold = p.holding;
    for (const inp of p.queue) {
      p.ack = inp.s; hold = !!(inp.b & BTN.HOLD);
      if (inp.dt > p.budget) continue; p.budget -= inp.dt;
      if (p.dead) continue;
      if (p.hidden) { p.yaw = inp.y; p.pitch = inp.p; continue; }
      if (p.down) inp.b = BTN.CROUCH;
      stepPlayer(p, inp, this.level, inp.dt); p.step += p.moved;
      if (p.step > 1.5) { p.step = 0; const r = p.crouch ? 1.4 : p.sprint ? 12 : 5; this.noise(p.x, p.z, r); p.noise = Math.max(p.noise, r); }
    }
    p.queue.length = 0; p.holding = hold; p.noise = Math.max(0, p.noise - dt * 6);
    if (p.dead) return;
    if ((p.traceT += dt) > 0.3) { p.traceT = 0; p.trace.push([+p.x.toFixed(2), +p.z.toFixed(2), +p.yaw.toFixed(2)]); if (p.trace.length > 26) p.trace.shift(); }
    // Being down, and being picked back up.
    if (p.down) {
      const h = this.alive().find((q) => q.holding && Math.hypot(q.x - p.x, q.z - p.z) < 1.9);
      if (h) { p.rev += dt / PLAYER.reviveTime; if (p.rev >= 1) { p.down = false; p.health = 45; p.rev = 0; this.stats.revives++; this.award(h, 'reviver'); this.emit({ e: 'revived', id: p.id, by: h.name }); } }
      else { p.rev = Math.max(0, p.rev - dt * 0.5); p.downT -= dt; if (p.downT <= 0) { p.down = false; p.dead = true; this.emit({ e: 'death', id: p.id, by: 'time' }); } }
      if (!this.alive().length && !this.wiped) this.wiped = 5;
      return;
    }
    // Flashlight, light level, sanity.
    if (p.light) { p.battery -= dt * (0.32 + p.beam * 0.26) * this.diff.drain; if (p.battery <= 0) { p.battery = 0; p.light = false; this.emit({ e: 'lightout' }, p.id); } }
    if ((p.litT = (p.litT ?? 0) - dt) <= 0) { p.litT = 0.4; p.lit = this.lightAt(p.x, p.z); p.gel = this.level.id === 'crimson' ? this.gelAt(p.x, p.z) : null; const mates = this.alive().filter((q) => q !== p); p.iso = mates.length ? Math.min(...mates.map((q) => Math.hypot(q.x - p.x, q.z - p.z))) : 0; }
    const lit = p.lit + (p.light ? 0.6 : 0); let ds = lit < 0.18 ? -0.55 : lit > 0.7 && p.sanity < 70 ? 0.35 : 0; if (p.iso > 18) ds -= 0.25; this.sanity(p, ds * dt);
    let th = 0; for (const e of this.entities) if (e.present) { const d = Math.hypot(e.x - p.x, e.z - p.z); const k = e.state === 'chasing' || e.state === 'attacking' ? 1 : e.state === 'hunting' ? 0.7 : 0.45; th = Math.max(th, k * Math.max(0, 1 - d / 22)); if (d < 9 && !e.hiddenFrom?.has(p.id) && this.level.sees(p.x, p.z, e.x, e.z, 1.8)) this.sanity(p, -1.6 * dt); } p.threat = th;
    const r = this.level.roomAt(p.x, p.z); if (r && r.id !== p.room) { p.room = r.id; this.director.entered(p, r); }
  }

  // ---- views for clients --------------------------------------------------------------------------------
  world(id) {
    return { t: 'world', id, seed: this.seed, mode: this.mode, difficulty: this.diffId, chapter: this.chapter, level: this.levelId, flags: { ...this.flags }, team: { ...this.team }, circuits: { ...this.circuits }, taken: [...this.taken].filter((k) => k.startsWith(this.levelId + ':')).map((k) => k.slice(this.levelId.length + 1)),
      doors: this.level.doors.map((d) => [d.isOpen ? 1 : 0, d.locked ? 1 : 0]), drops: this.level.objects.filter((o) => o.id.startsWith('drop') && this.active(o)), reels: [...this.reels], obj: this.objective(), gel: this.local.gel ?? 0, screen: this.screenMode, time: this.time, projectors: Object.keys(this.projectors).filter((k) => this.projectors[k] > this.time),
      players: [...this.players.values()].map((p) => ({ id: p.id, name: p.name, outfit: p.outfit })) };
  }
  snapshot(id) {
    const f = (n) => Math.round(n * 1000) / 1000, me = this.players.get(id); if (!me) return null;
    return { t: 'snap', time: f(this.time), ack: me.ack,
      me: { x: me.x, y: me.y, z: me.z, vx: me.vx, vz: me.vz, vy: me.vy, air: me.air, stamina: me.stamina, winded: me.winded, jumpHeld: me.jumpHeld, slow: me.slow, warp: me.warp, yaw: me.yaw, health: f(me.health), sanity: f(me.sanity), battery: f(me.battery), light: me.light, hidden: me.hidden, down: me.down, dead: me.dead, downT: f(me.downT), rev: f(me.rev), th: f(me.threat ?? 0), lit: f(me.lit), gel: me.gel, inv: me.inv },
      pl: [...this.players.values()].filter((p) => p !== me).map((p) => ({ i: p.id, n: p.name, o: p.outfit, x: f(p.x), y: f(p.y), z: f(p.z), w: f(p.yaw), p: f(p.pitch ?? 0), c: p.crouch ? 1 : 0, r: p.sprint ? 1 : 0, l: p.light ? 1 : 0, b: f(p.beam), h: p.hidden ? 1 : 0, d: p.down ? 1 : p.dead ? 2 : 0, v: f(p.rev), k: p.connected ? 1 : 0, hp: Math.round(p.health) })),
      en: this.entities.filter((e) => e.present && !e.hiddenFrom?.has(id) && (!e.seenBy || e.seenBy.has(id))).map((e) => ({ i: e.id, t: e.type, x: f(e.x), y: f(e.y), z: f(e.z), w: f(e.yaw), s: e.state, m: e.mirror ? 1 : 0 })) };
  }
}

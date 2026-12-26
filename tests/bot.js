// A headless player that finishes the campaign through the same messages a real client sends.
import { GameSession } from '../shared/sim/session.js';
import { PUZZLES } from '../shared/puzzles.js';

export class Bot {
  constructor(s, id, { god = true } = {}) { this.s = s; this.id = id; this.p = s.addPlayer(id, { name: id, key: id }); this.seq = 0; this.god = god; s.handle(id, { t: 'loaded' }); }
  input(f, yaw, b = 0) { this.s.handle(this.id, { t: 'in', s: ++this.seq, f, r: 0, y: yaw, p: 0, b, dt: 1 / 30 }); }
  step() { if (this.god) { this.p.health = 100; this.p.sanity = 100; this.p.stamina = 100; } this.s.tick(1 / 30); for (const { ev } of this.s.drain()) { if (ev.e === 'level') this.s.handle(this.id, { t: 'loaded' }); this.log?.(ev); } }
  others = () => {};
  // Walk to within `reach` of a point, opening doors on the way.
  walk(x, z, reach = 1.6, max = 5400) {
    const s = this.s, lvl = s.level, p = this.p; let path = null, i = 0, re = 0, last = [p.x, p.z], stuck = 0;
    for (let n = 0; n < max; n++) {
      if (s.level !== lvl) return true; if (Math.hypot(p.x - x, p.z - z) < reach && (path === null || i >= path.length - 1 || lvl.sees(p.x, p.z, x, z, 9))) return true;
      if (p.hidden) s.handle(this.id, { t: 'use', id: p.hidden });
      if (!path || --re < 0) { path = lvl.path(p.x, p.z, x, z, (d) => (!d.locked || !!(d.key && s.team[d.key])) && (d.style !== 'phase' || d.isOpen)); i = 1; re = 45; if (!path) { this.input(0, p.yaw); this.step(); this.others(); re = 0; if (++stuck > 600) return false; continue; } }
      while (i < path.length - 1 && Math.hypot(path[i][0] - p.x, path[i][1] - p.z) < 0.3) i++;
      const w = path[Math.min(i, path.length - 1)], yaw = Math.atan2(-(w[0] - p.x), -(w[1] - p.z));
      for (const d of lvl.doors) if (!d.isOpen && d.style !== 'phase' && Math.hypot(d.cx - p.x, d.cz - p.z) < 1.7 && n % 8 === 0) s.handle(this.id, { t: 'use', id: d.id });
      this.input(1, yaw, 1); this.step(); this.others();
      if (n % 60 === 59) { if (Math.hypot(p.x - last[0], p.z - last[1]) < 0.2) { this.input(-1, yaw + 0.7); this.step(); re = 0; } last = [p.x, p.z]; }
    }
    return false;
  }
  use(id) { const o = this.s.level.objectById[id]; if (!o) throw new Error('no object ' + id + ' in ' + this.s.levelId); if (!this.walk(o.x, o.z, Math.min(2.1, (o.r ?? 2.5) - 0.3))) throw new Error(`cannot reach ${id} in ${this.s.levelId} from ${this.p.x.toFixed(1)},${this.p.z.toFixed(1)}`); this.s.handle(this.id, { t: 'use', id }); this.step(); }
  collect(kind) { for (const o of this.s.level.objects.filter((q) => q.kind === kind && this.s.active(q))) this.use(o.id); }
  solve(objId, d) { this.use(objId); this.s.handle(this.id, { t: 'puz', id: objId, d }); this.step(); }
  subset(loads, target) { for (let m = 1; m < 128; m++) { const on = [0, 1, 2, 3, 4, 5, 6].filter((i) => m & (1 << i)); if (on.reduce((a, i) => a + loads[i], 0) === target) return on; } }

  play(upTo = 7, ending = 'burn', reels = false) {
    const s = this.s, need = (c, m) => { if (!c) throw new Error('campaign stalled: ' + m + ' at ' + JSON.stringify(s.objective())); };
    const grab = () => { if (reels) for (const o of s.level.objects.filter((q) => q.type === 'reel' && s.active(q) && q.id !== 'reel2')) this.use(o.id); };
    if (s.chapter === 0) { this.use('ticket'); this.walk(40, 60.2 - 3, 1.5); need(s.chapter === 1, 'prologue'); }
    if (s.chapter === 1 && upTo >= 1) { this.use('flashlight'); this.collect('fuse'); this.solve('fusebox', { on: this.subset(s.puz('power').pub.loads, s.puz('power').pub.target) }); need(s.flags.power, 'power'); this.collect('officekey'); this.use('boothkey'); this.collect('frame'); this.solve('splice', { order: [0, 1, 2, 3, 4, 5, 6].map((i) => s.puz('frames').key.indexOf(i)) }); need(s.flags.spliced, 'splice'); grab(); if (reels) { this.use('roofUp'); this.use('reel2'); this.use('roofDown'); } this.use('mainProj'); need(s.chapter === 2, 'projector'); }
    if (s.chapter === 2 && upTo >= 2) { this.walk(40, 37, 2); need(s.flags.audience, 'audience'); for (const i of [0, 1, 2]) { this.use('fig' + i); this.use('fig' + i); } need(s.flags.screenOpen, 'living'); this.use('screenPortal'); need(s.levelId === 'lantern', 'screen'); for (const i of [0, 1, 2]) this.use('lantern' + i); grab(); this.use('archivekey'); this.use('filmExit'); need(s.chapter === 3, 'lantern exit'); }
    if (s.chapter === 3 && upTo >= 3) { if (s.levelId === 'cinema') this.use('archiveDoor'); need(s.levelId === 'archive', 'archive'); this.collect('recording'); grab(); this.solve('soundtrack', { seq: s.puz('soundtrack').key }); need(s.flags.secretOpen, 'soundtrack'); this.chamber(); need(s.flags.chamberOn, 'chamber'); this.use('crimsonPortal'); need(s.levelId === 'crimson', 'crimson'); this.collect('strip'); grab(); this.use('filmExit'); need(s.flags.crimsonDone, 'bow'); this.use('liftUp'); need(s.chapter === 4, 'lift'); }
    if (s.chapter === 4 && upTo >= 4) { this.collect('evidence'); this.solve('evidenceLocker', { code: s.puz('keypad').key }); this.use('housePath'); need(s.levelId === 'house', 'house'); this.use('doc_gallery'); this.solve('studyLock', { code: s.puz('letters').key }); this.use('bookLever'); grab(); this.use('campPortal'); need(s.levelId === 'camp', 'camp'); this.collect('carpart'); grab(); this.use('wagon'); need(s.flags.campDone, 'wagon'); this.use('backPortal'); need(s.chapter === 5, 'static'); }
    if (s.chapter === 5 && upTo >= 5) { this.use('film13'); for (const o of ['align_main', 'align_screen2', 'align_screen3']) this.solve(o, { x: 0, y: 0, a: 0 }); need(s.flags.aligned, 'align'); this.use('sit0'); need(s.flags.sat, 'seat'); this.use('stageDoor'); if (!s.doorById('stageDoor').isOpen) this.use('stageDoor'); if (reels) this.use('reel7'); this.use('negPortal'); need(s.chapter === 6, 'negative'); }
    if (s.chapter === 6 && upTo >= 6) { for (let k = 0; k < 3; k++) this.walk(43, 47, 0.5, 700); for (let i = 0; i < 10; i++) { this.input(0, Math.PI); this.step(); } need(s.flags.loopBroken, 'loop'); for (const a of ['anchorA', 'anchorB', 'anchorC']) this.use(a); grab(); this.use('finalPortal'); need(s.chapter === 7, 'gate'); }
    if (s.chapter === 7 && upTo >= 7) { this.solve('finalcut', { order: s.puz('finalcut').key, last: ending }); need(s.flags.cut, 'cut'); this.use('breaker'); this.use('finalrun'); need(s.ended, 'ending'); }
  }
  chamber() { this.use('leverL'); this.use('leverR'); }
}
export const newGame = (o) => new GameSession({ seed: 'test', difficulty: 'standard', ...o });
export { PUZZLES };

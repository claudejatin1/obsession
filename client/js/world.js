// Turns a shared Level into meshes and keeps them in step with the game state.
import * as THREE from 'three';
import { Reflector } from 'three/addons/Reflector.js';
import { WALL } from '../../shared/level.js';
import { surfaceMaterial, radialTexture } from './textures.js';
import { Kit, classMaterial } from './objects/kit.js';
import { buildProp, propKey, hasModel } from './objects/props.js';
import { itemModel } from './objects/items.js';
import { Crowd, makeAvatar, makeEntity, animate } from './entities/characters.js';
import { ScreenSystem } from './screen.js';

const TRIM = { deco: 0x7a5a2a, damask: 0x2c1d15, panel: 0x2c1d15, velvet: 0x2a0d12, plaster: 0x3a342b, giallo: 0x2a1014, tile: 0x2f3a36 };
class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(P, n, U, C) { const o = this.p.length / 3; for (let k = 0; k < 4; k++) { this.p.push(...P[k]); this.n.push(...n); this.u.push(...U[k]); this.c.push(C[k], C[k], C[k]); } const [a, b, c] = P, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] > 0) this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); else this.i.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}

export class World {
  constructor(level, scene, q, renderer, mood) {
    Object.assign(this, { level, scene, q, renderer, mood }); this.group = new THREE.Group(); scene.add(this.group); this.dispose_ = [];
    this.rooms = level.rooms.map((r) => { const g = new THREE.Group(); g.name = r.id; this.group.add(g); return { r, g, bufs: {}, kit: new Kit(), insts: new Map() }; });
    this.visible = new Set(level.rooms.map((r) => r.i)); this.doorViews = []; this.mirrors = []; this.objs = new Map(); this.anims = []; this.echoes = [];
    this.screens = new ScreenSystem(this, renderer, q);
    this.shell(); this.doors(); this.props(); this.fixtures(); this.finishRooms(); this.adjacency(); this.sky();
    this.glint = new THREE.SpriteMaterial({ map: radialTexture([[0, 'rgba(255,240,200,1)'], [0.2, 'rgba(255,220,150,.5)'], [1, 'rgba(255,200,120,0)']], 64), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true });
    this.crowd = new Crowd(60, true); this.group.add(this.crowd.group); this.standing = new Crowd(10, false); this.group.add(this.standing.group); this.standT = 0; this.turnT = 0;
  }
  buf(room, mat) { return (this.rooms[room.i].bufs[mat] ??= new Buf()); }

  // ---- floors, walls, ceilings ------------------------------------------------
  shell() {
    const L = this.level, { w, d } = L, g = (i, j) => (i < 0 || j < 0 || i >= w || j >= d ? -1 : L.grid[j * w + i]);
    const ops = new Map(); for (const o of L.openings) { const cx = o.axis === 'x' ? o.x : o.x + o.w / 2, cz = o.axis === 'x' ? o.z + o.w / 2 : o.z; const a = o.axis === 'x' ? L.floorY(cx - 0.01, cz) : L.floorY(cx, cz - 0.01), b = L.floorY(cx + (o.axis === 'x' ? 0.01 : 0), cz + (o.axis === 'x' ? 0 : 0.01)); o.base = o.kind === 'window' ? Math.max(a, b) : Math.max(a, b); o.top = o.base + o.h; for (let k = 0; k < o.w; k++) ops.set(o.axis === 'x' ? `x${o.x},${o.z + k}` : `z${o.x + k},${o.z}`, o); }
    for (const r of L.rooms) { // greedy rectangles over the cells this room still owns
      const done = new Set(), rects = []; for (let j = r.z; j < r.z + r.d; j++) for (let i = r.x; i < r.x + r.w; i++) { if (g(i, j) !== r.i || done.has(j * w + i)) continue; let x1 = i; while (x1 + 1 < r.x + r.w && g(x1 + 1, j) === r.i && !done.has(j * w + x1 + 1)) x1++; let z1 = j; grow: while (z1 + 1 < r.z + r.d) { for (let q = i; q <= x1; q++) if (g(q, z1 + 1) !== r.i || done.has((z1 + 1) * w + q)) break grow; z1++; } for (let b = j; b <= z1; b++) for (let a = i; a <= x1; a++) done.add(b * w + a); rects.push([i, j, x1 + 1, z1 + 1]); }
      const ao = rects.length === 1 && !r.outdoor;
      for (const [x0, z0, x1, z1] of rects) {
        const cuts = (a, b, ax) => { const s = new Set([a, b]); if (ao && b - a > 1.6) { s.add(a + 0.75); s.add(b - 0.75); } if (r.slope?.axis === ax) for (const v of [r.slope.a, r.slope.b]) if (v > a && v < b) s.add(v); return [...s].sort((p, q) => p - q); };
        const X = cuts(x0, x1, 'x'), Z = cuts(z0, z1, 'z'), sh = (x, z) => (ao && (x === x0 || x === x1 || z === z0 || z === z1) ? 0.45 : 1), fm = surfaceMaterial(r.floor, r.surface === 'wet').userData.metres, cm = r.outdoor ? 1 : surfaceMaterial(r.ceil).userData.metres;
        const fb = this.buf(r, r.floor + (r.surface === 'wet' ? '~wet' : '')), cb = r.outdoor ? null : this.buf(r, r.ceil), top = L.ceilY(r);
        for (let a = 0; a < X.length - 1; a++) for (let b = 0; b < Z.length - 1; b++) { const c = [[X[a], Z[b]], [X[a + 1], Z[b]], [X[a + 1], Z[b + 1]], [X[a], Z[b + 1]]]; fb.quad(c.map(([x, z]) => [x, L.floorIn(r, x, z), z]), [0, 1, 0], c.map(([x, z]) => [x / fm, z / fm]), c.map(([x, z]) => sh(x, z))); cb?.quad(c.map(([x, z]) => [x, top, z]), [0, -1, 0], c.map(([x, z]) => [x / cm, z / cm]), c.map(([x, z]) => sh(x, z) * 0.85)); }
      }
    }
    const scan = (ax) => { const n = ax === 'x' ? w + 1 : d + 1, m = ax === 'x' ? d : w; for (let i = 0; i < n; i++) for (const dir of [1, -1]) { let run = null; const flush = () => { if (run) { this.wall(ax, i, run.a, run.b, dir, L.rooms[run.r], run.nb < 0 ? null : L.rooms[run.nb], run.op, run.e0, run.e1); run = null; } };
      for (let j = 0; j <= m; j++) { const near = j === m ? -1 : ax === 'x' ? g(dir > 0 ? i : i - 1, j) : g(j, dir > 0 ? i : i - 1), far = j === m ? -1 : ax === 'x' ? g(dir > 0 ? i - 1 : i, j) : g(j, dir > 0 ? i - 1 : i); if (near < 0 || near === far) { flush(); continue; } const op = ops.get(ax === 'x' ? `x${i},${j}` : `z${j},${i}`) ?? null, room = L.rooms[near], split = room.slope && room.slope.axis !== ax; if (run && run.r === near && run.nb === far && run.op === op && !split) { run.b = j + 1; continue; } const prev = run; const cont = prev && prev.r === near; if (cont) prev.e1 = 0; flush(); run = { r: near, nb: far, a: j, b: j + 1, op, e0: cont ? 0 : 1, e1: 1 }; } flush(); } };
    scan('x'); scan('z');
    // Door and arch casings.
    for (const o of L.openings) { if (o.style === 'phase' || o.style === 'secret' || o.h > 4) continue; const room = L.roomAt(o.axis === 'x' ? o.x + 0.5 : o.x + 0.5, o.axis === 'x' ? o.z + 0.5 : o.z + 0.5), k = this.rooms[room.i].kit, c = { metal: 0x3d4346, steel: 0x3d4346, bars: 0x2d3336, glass: 0x6c7478 }[o.style] ?? 0x2a1a13, cls = c === 0x2a1a13 ? 'satin' : 'metal', cx = o.axis === 'x' ? o.x : o.x + o.w / 2, cz = o.axis === 'x' ? o.z + o.w / 2 : o.z, y0 = o.kind === 'window' ? o.base + o.y0 : o.base - 0.05, H = o.top - y0, bx = (w1, h1, off, y) => (o.axis === 'x' ? k.box(0.27, h1, w1, cx, y, cz + off, c, cls) : k.box(w1, h1, 0.27, cx + off, y, cz, c, cls)); for (const s of [-1, 1]) bx(0.09, H, s * (o.w / 2 - 0.03), y0 + H / 2); bx(o.w + 0.12, 0.09, 0, o.top - 0.02); if (o.kind === 'window') { bx(o.w + 0.12, 0.07, 0, y0); if (o.axis === 'x') k.box(0.02, H, o.w, cx, y0 + H / 2, cz, 0xbfd4d8, 'glass'); else k.box(o.w, H, 0.02, cx, y0 + H / 2, cz, 0xbfd4d8, 'glass'); } }
  }
  wall(ax, i, a, b, dir, r, nb, op, e0, e1) {
    const L = this.level, off = dir * WALL, p = i + off, A = a - (e0 ? WALL : 0), B = b + (e1 ? WALL : 0), at = (s) => L.floorIn(r, ax === 'x' ? p : s, ax === 'x' ? s : p), fa = at(Math.max(a, A)), fb = at(Math.min(b, B)), top = L.ceilY(r); if (r.outdoor && nb?.outdoor) return;
    const name = r.outdoor ? nb?.facade ?? (nb && !nb.outdoor ? 'brick' : r.wall) : r.wall, mt = surfaceMaterial(name).userData.metres, buf = this.buf(r, name), n = ax === 'x' ? [dir, 0, 0] : [0, 0, dir], P = (s, y) => (ax === 'x' ? [p, y, s] : [s, y, p]);
    const strip = (ya0, yb0, ya1, yb1) => { if (Math.max(ya1 - ya0, yb1 - yb0) < 0.02) return; const rows = [[0, 1]]; const h = Math.min(ya1 - ya0, yb1 - yb0); const cuts = r.outdoor || h < 1.6 ? [0, 1] : [0, 0.55 / h, 1 - 0.5 / h, 1], sh = cuts.length === 4 ? [0.42, 0.95, 1, 0.55] : [r.outdoor ? 0.6 : 0.75, 0.9]; for (let k = 0; k < cuts.length - 1; k++) { const y = (s, q) => (s ? yb0 + (yb1 - yb0) * q : ya0 + (ya1 - ya0) * q), c0 = cuts[k], c1 = cuts[k + 1], pa = y(0, c0), pb = y(1, c0), qa = y(0, c1), qb = y(1, c1); buf.quad([P(A, pa), P(B, pb), P(B, qb), P(A, qa)], n, [[A / mt, pa / mt], [B / mt, pb / mt], [B / mt, qb / mt], [A / mt, qa / mt]], [sh[k], sh[k], sh[k + 1], sh[k + 1]]); } };
    if (!op) {
      strip(fa, fb, top, top); const k = this.rooms[r.i].kit, len = B - A, mid = (A + B) / 2;
      if (!r.outdoor && Math.abs(fa - fb) < 0.01 && TRIM[r.wall]) { const q = i + dir * (WALL + 0.012), c = TRIM[r.wall]; ax === 'x' ? k.box(0.03, 0.16, len, q, fa + 0.08, mid, c, 'satin') : k.box(len, 0.16, 0.03, mid, fa + 0.08, q, c, 'satin'); if (['deco', 'damask', 'panel', 'velvet'].includes(r.wall)) { ax === 'x' ? k.box(0.09, 0.14, len, q, top - 0.07, mid, c, 'satin') : k.box(len, 0.14, 0.09, mid, top - 0.07, q, c, 'satin'); if (r.h < 5) ax === 'x' ? k.box(0.035, 0.06, len, q, fa + 1.02, mid, c, 'satin') : k.box(len, 0.06, 0.035, mid, fa + 1.02, q, c, 'satin'); } }
      if (r.outdoor && nb?.facade && !['forest', 'painted', 'logs'].includes(nb.facade) && r.h > 6) for (let s = a + 1.2; s < b - 0.8; s += 2.6) { const lit = ((s * 7 + i * 13) | 0) % 5 === 0, q = i + dir * (WALL + 0.02); const bx = (w1, h1, y, c, cls, t = 0.05) => (ax === 'x' ? k.box(t, h1, w1, q, y, s, c, cls) : k.box(w1, h1, t, s, y, q, c, cls)); bx(1.16, 1.66, 5.4, 0x1f1c1a, 'satin'); bx(1.0, 1.5, 5.4, lit ? 0x8a6a36 : 0x10161c, lit ? 'glow' : 'satin', 0.08); bx(0.05, 1.5, 5.4, 0x1f1c1a, 'satin', 0.11); bx(1.0, 0.05, 5.4, 0x1f1c1a, 'satin', 0.11); bx(1.3, 0.1, 4.55, 0x3a3632, 'satin', 0.2); }
    } else {
      if (top > op.top) strip(Math.max(fa, op.top), Math.max(fb, op.top), top, top); if (op.kind === 'window') strip(fa, fb, op.base + op.y0, op.base + op.y0); else if (op.base > Math.min(fa, fb) + 0.03) strip(fa, fb, op.base, op.base);
    }
  }

  // ---- doors ----------------------------------------------------------------------
  doors() {
    for (const o of this.level.doors) {
      const g = new THREE.Group(); g.position.set(o.cx, o.base, o.cz); if (o.axis === 'x') g.rotation.y = Math.PI / 2; const room = this.level.roomAt(o.cx + (o.axis === 'x' ? 0.3 : 0), o.cz + (o.axis === 'x' ? 0 : 0.3)); this.group.add(g); const leaves = [], H = o.h - 0.05, n = o.w >= 2 && o.style !== 'phase' && o.style !== 'secret' ? 2 : 1, W = (o.w - 0.08) / n;
      for (let i = 0; i < n; i++) { const hinge = new THREE.Group(), s = n === 1 ? -1 : i ? 1 : -1; hinge.position.x = s * (o.w / 2 - 0.04); const k = new Kit(), cx = -s * W / 2; this.leaf(k, o, W, H, cx, s); for (const { cls, geo } of k.build()) { const m = new THREE.Mesh(geo, cls.startsWith('wall:') ? surfaceMaterial(cls.slice(5)) : classMaterial(cls)); m.castShadow = true; m.receiveShadow = true; hinge.add(m); } g.add(hinge); leaves.push({ hinge, s, x: hinge.position.x }); }
      this.doorViews.push({ o, g, leaves, k: o.isOpen ? 1 : 0, room });
    }
  }
  leaf(k, o, W, H, cx, s) {
    const w = W - 0.02, knob = (c = 0x9a7836) => { for (const z of [-1, 1]) { k.sph(0.032, cx - s * (w / 2 - 0.09), 1.0, z * 0.065, c, 'metal', { n: 8, m: 6 }); k.cyl(0.03, 0.03, 0.012, cx - s * (w / 2 - 0.09), 1.0, z * 0.034, c, 'metal', { rx: 1.57 }); } };
    switch (o.style) {
      case 'metal': k.box(w, H, 0.055, cx, H / 2, 0, 0x4d565a, 'metal'); for (const y of [0.35, H - 0.4]) k.box(w * 0.86, 0.1, 0.075, cx, y, 0, 0x3f474b, 'metal'); for (const z of [-1, 1]) k.box(0.03, 0.2, 0.05, cx - s * (w / 2 - 0.1), 1.05, z * 0.05, 0x9aa2a6, 'metal'); break;
      case 'steel': k.box(w, H, 0.1, cx, H / 2, 0, 0x5b6468, 'metal'); for (let i = 0; i < 4; i++) k.box(w * 0.9, 0.07, 0.13, cx, 0.3 + i * (H - 0.5) / 3, 0, 0x454d50, 'metal'); k.box(0.1, 0.5, 0.15, cx - s * (w / 2 - 0.12), 1.1, 0, 0xa07a20, 'metal'); break;
      case 'padded': k.box(w, H, 0.07, cx, H / 2, 0, 0x4a1118, 'satin'); for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) for (const z of [-1, 1]) k.sph(0.02, cx - w * 0.3 + x * w * 0.3, 0.35 + y * (H - 0.6) / 4, z * 0.045, 0x9a7836, 'metal', { n: 6, m: 4 }); for (const z of [-1, 1]) k.cyl(0.018, 0.018, 0.5, cx - s * (w / 2 - 0.1), 1.1, z * 0.08, 0x9a7836, 'metal'); k.cyl(0.12, 0.12, 0.08, cx, H * 0.76, 0, 0x10161a, 'satin', { rx: 1.57, n: 18 }); break;
      case 'double': k.box(w, H, 0.06, cx, H / 2, 0, 0x37231a, 'satin'); k.box(w * 0.7, H * 0.5, 0.03, cx, H * 0.64, 0, 0x9fb4b8, 'glass'); for (const z of [-1, 1]) { k.box(w * 0.7, H * 0.24, 0.02, cx, H * 0.2, z * 0.035, 0x4a3022, 'satin'); k.box(0.04, 0.6, 0.05, cx - s * (w / 2 - 0.1), 1.1, z * 0.07, 0x9a7836, 'metal'); k.box(w, 0.2, 0.012, cx, 0.12, z * 0.035, 0x9a7836, 'metal'); } break;
      case 'glass': for (const q of [-1, 1]) k.box(0.08, H, 0.05, cx + q * (w / 2 - 0.04), H / 2, 0, 0x7a8488, 'metal'); k.box(w, 0.2, 0.05, cx, 0.1, 0, 0x7a8488, 'metal'); k.box(w, 0.1, 0.05, cx, H - 0.05, 0, 0x7a8488, 'metal'); k.box(w - 0.1, H - 0.3, 0.02, cx, H / 2, 0, 0xbfd4d8, 'glass'); for (const z of [-1, 1]) k.cyl(0.015, 0.015, 0.4, cx - s * (w / 2 - 0.05), 1.05, z * 0.06, 0x9aa2a6, 'metal'); break;
      case 'bars': for (let i = 0; i < 7; i++) k.cyl(0.018, 0.018, H, cx - w / 2 + 0.07 + i * (w - 0.14) / 6, H / 2, 0, 0x4a4f52, 'metal', { n: 7 }); for (const y of [0.1, 1.1, H - 0.1]) k.box(w, 0.06, 0.05, cx, y, 0, 0x4a4f52, 'metal'); break;
      case 'secret': if (o.id === 'bookDoor') { for (const { geo, cls } of buildProp({ type: 'bookcase', v: 1 })) k.add(geo.clone(), cls, 0x4a3024, cx, 0, 0.05); } else k.box(o.w + 0.06, H + 0.1, 0.24, cx, H / 2, 0, 0x8a8a90, 'wall:acoustic', { b: 0.005 }); break;
      case 'phase': k.box(o.w + 0.1, o.h + 0.6, 0.24, cx, o.h / 2 + 0.2, 0, 0xffffff, 'wall:negwall', { b: 0.004 }); break;
      default: k.box(w, H, 0.05, cx, H / 2, 0, 0x4a3022, 'satin'); for (const z of [-1, 1]) for (const [y, h] of [[H * 0.25, H * 0.34], [H * 0.7, H * 0.44]]) { k.box(w * 0.76, h, 0.014, cx, y, z * 0.026, 0x2f1d14, 'satin'); k.box(w * 0.64, h - 0.12, 0.016, cx, y, z * 0.032, 0x55382a, 'satin'); } knob();
    }
  }

  // ---- props --------------------------------------------------------------------------
  props() {
    const o = new THREE.Object3D(); for (const p of this.level.props) {
      const r = this.level.roomAt(p.x, p.z) ?? this.level.rooms[0], ri = this.rooms[r.i]; o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.rot, 0); const s = p.scale ?? 1; o.scale.setScalar(s);
      if (p.type === 'floatSeat') o.rotation.set(p.tilt, p.rot, p.tilt * 0.7); if (p.type === 'ceilSeat') o.rotation.set(Math.PI, p.rot, 0); if (p.flip) { o.rotation.x = Math.PI; } o.updateMatrix();
      if (p.live) this.mirror(p, r); if (p.screen) this.screens.addProp(p, ri.g);
      const key = propKey(p); let e = ri.insts.get(key); if (!e) ri.insts.set(key, (e = { p, mats: [] })); e.mats.push(o.matrix.clone());
    }
    for (const ri of this.rooms) for (const { p, mats } of ri.insts.values()) for (const { cls, geo } of buildProp(p)) { const m = new THREE.InstancedMesh(geo, classMaterial(cls), mats.length); mats.forEach((q, i) => m.setMatrixAt(i, q)); const flat = cls.startsWith('decal'); m.castShadow = !flat && cls !== 'glass' && cls !== 'glow'; m.receiveShadow = !flat; if (flat) m.renderOrder = 1; m.computeBoundingSphere(); ri.g.add(m); }
    // Projection beams.
    if (this.level.id === 'cinema') this.beam = this.cone(new THREE.Vector3(40, 4.3, 41.2), new THREE.Vector3(40, 1.7, 10.8), 8.4, 3.3); if (this.level.id === 'archive') this.beam = this.cone(new THREE.Vector3(39, 1.3, 12.9), new THREE.Vector3(39, 3.2, 2), 5.6, 2.2);
  }
  cone(from, to, hw, hh) {
    const g = new THREE.BufferGeometry(), v = [from.x, from.y, from.z], c = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [to.x + x, to.y + y, to.z]); const pos = [], t = []; const N = this.q.level > 1 ? 9 : 4; for (let i = 0; i < 4; i++) { pos.push(...v, ...c[i], ...c[(i + 1) % 4]); t.push(0, 0, 1, 0, 1, 1); } for (let i = 1; i < N; i++) { const y = to.y - hh + (2 * hh * i) / N; pos.push(...v, to.x - hw, y, to.z, to.x + hw, y, to.z); t.push(0, 0, 1, 0, 1, 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Color(0xbfd0ff) } }, vertexShader: 'varying vec3 w;varying vec2 u;void main(){u=uv;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,k;uniform vec3 c;varying vec3 w;varying vec2 u;float n(vec3 p){return .5+.25*sin(p.x*1.3+t*.5+sin(p.z*.7))+.25*sin(p.y*2.1-t*.3+p.z*.4);}void main(){float a=(.035+.05*(1.-u.x))*n(w)*k*(.92+.08*sin(t*61.));gl_FragColor=vec4(c*a,1.);}' })); m.frustumCulled = false; this.group.add(m); return m;
  }
  mirror(p, room) {
    const w = 1.76, h = 1.16, g = new THREE.PlaneGeometry(w, h); let m; if (this.q.mirrors) { m = new Reflector(g, { textureWidth: this.q.mirrors, textureHeight: this.q.mirrors * 0.66 | 0, color: 0x9aa8a4, clipBias: 0.003 }); m.camera.layers.enable(2); } else m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2a3234, roughness: 0.15, metalness: 0.9 })); m.position.set(p.x + Math.sin(p.rot) * 0.03, p.y + 1.55, p.z + Math.cos(p.rot) * 0.03); m.rotation.y = p.rot; this.rooms[room.i].g.add(m); this.mirrors.push({ m, p });
  }

  // ---- lamps ------------------------------------------------------------------------------
  fixtures() {
    const L = this.level.lights, bulbs = [], cones = []; L.forEach((l, i) => {
      const r = this.level.roomAt(l.x, l.z); if (!r) return; const k = this.rooms[r.i].kit, top = r.outdoor ? l.y : this.level.ceilY(r), fx = Math.sin(l.rot ?? 0), fz = Math.cos(l.rot ?? 0); let s = null;
      switch (l.kind) {
        case 'ceiling': k.lathe([[0.06, 0], [0.24, -0.05], [0.26, -0.09]], l.x, l.y + 0.14, l.z, 0x7a5a2a, 'metal'); k.cyl(0.012, 0.012, Math.max(0.02, top - l.y - 0.12), l.x, (top + l.y + 0.12) / 2, l.z, 0x7a5a2a, 'metal', { n: 6 }); s = [0.2, 0.08, 0.2, 0]; cones.push([l, i]); break;
        case 'tube': k.box(1.3, 0.07, 0.16, l.x, Math.min(top - 0.04, l.y + 0.08), l.z, 0x8b9290, 'metal'); s = [0.6, 0.026, 0.026, -0.02 + Math.min(0, top - 0.13 - l.y)]; break;
        case 'bulb': k.cyl(0.006, 0.006, Math.max(0.05, top - l.y), l.x, (top + l.y) / 2, l.z, 0x111111, 'matte', { n: 5 }); k.cyl(0.026, 0.026, 0.07, l.x, l.y + 0.06, l.z, 0x222222, 'metal'); s = [0.045, 0.055, 0.045, 0]; cones.push([l, i]); break;
        case 'sconce': k.box(0.14, 0.34, 0.05, l.x + fx * 0.02, l.y - 0.05, l.z + fz * 0.02, 0x7a5a2a, 'metal', { ry: l.rot }); k.lathe([[0.03, -0.12], [0.11, 0.08]], l.x + fx * 0.13, l.y, l.z + fz * 0.13, 0x9a7836, 'metal'); s = [0.075, 0.1, 0.075, 0.06, fx * 0.13, fz * 0.13]; break;
        case 'exit': k.box(0.56, 0.26, 0.1, l.x + fx * 0.02, l.y, l.z + fz * 0.02, 0x141414, 'metal', { ry: l.rot }); k.plane(0.5, 0.2, l.x + fx * 0.075, l.y, l.z + fz * 0.075, 0xffffff, 'neon:EXIT|#ff4030', { ry: l.rot }); break;
        case 'lamp': k.lathe([[0.02, 0.14], [0.2, -0.04]], l.x, l.y + 0.05, l.z, 0x234434, 'satin'); k.cyl(0.008, 0.008, Math.max(0.05, top - l.y - 0.15), l.x, (top + l.y + 0.15) / 2, l.z, 0x7a5a2a, 'metal', { n: 5 }); s = [0.05, 0.05, 0.05, 0.02]; cones.push([l, i]); break;
        case 'gel': k.cyl(0.14, 0.16, 0.24, l.x, l.y + 0.12, l.z, 0x141416, 'metal'); s = [0.13, 0.02, 0.13, 0]; cones.push([l, i]); break; case 'street': cones.push([l, i]); break;
      }
      if (s) bulbs.push([l, i, s]);
    });
    const o = new THREE.Object3D(), mk = (geo, mat, list, f) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length; list.forEach((e, i) => { f(e); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color(0)); }); m.userData.list = list; m.computeBoundingSphere(); m.frustumCulled = false; this.group.add(m); return m; };
    this.bulbs = mk(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial(), bulbs, ([l, , s]) => { o.position.set(l.x + (s[4] ?? 0), l.y + s[3], l.z + (s[5] ?? 0)); o.rotation.set(0, 0, 0); o.scale.set(s[0], s[1], s[2]); });
    if (this.q.level > 0 && cones.length) { const g = new THREE.CylinderGeometry(0.1, 1, 1, 18, 1, true); g.translate(0, -0.5, 0); this.cones = mk(g, new THREE.ShaderMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 c,n,p;varying float h;void main(){h=-position.y;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);p=q.xyz;n=normalMatrix*mat3(instanceMatrix)*vec3(normal.x,0.,normal.z);c=instanceColor;gl_Position=projectionMatrix*q;}',
      // Bright through the middle, gone at the silhouette, and never a wall of light when you stand inside it.
      fragmentShader: 'varying vec3 c,n,p;varying float h;void main(){float f=abs(dot(normalize(n),normalize(-p)));float a=pow(f,2.4)*pow(1.-h,1.5)*smoothstep(.6,3.5,length(p));gl_FragColor=vec4(c*a*.3,1.);}' }), cones, ([l]) => { const h = l.y - this.level.floorY(l.x, l.z); o.position.set(l.x, l.y, l.z); o.rotation.set(0, 0, 0); o.scale.set(h * 0.5, h, h * 0.5); }); }
  }
  finishRooms() {
    for (const e of this.rooms) { for (const [name, b] of Object.entries(e.bufs)) { const [n, wet] = name.split('~'), m = new THREE.Mesh(b.geo(), surfaceMaterial(n, !!wet)); m.receiveShadow = true; m.castShadow = false; e.g.add(m); } if (Object.keys(e.kit.parts).length) for (const { cls, geo } of e.kit.build()) { const m = new THREE.Mesh(geo, classMaterial(cls)); m.receiveShadow = true; e.g.add(m); } e.bufs = e.kit = e.insts = null; }
    this.group.traverse((o) => { if (o.isMesh || o.isInstancedMesh) { o.matrixAutoUpdate = o.parent !== this.group && !o.parent?.name ? o.matrixAutoUpdate : o.matrixAutoUpdate; } });
  }

  // ---- which rooms can be seen -----------------------------------------------------------------
  adjacency() { const L = this.level; this.links = L.rooms.map(() => []); for (const o of L.openings) { const a = o.axis === 'x' ? L.roomAt(o.x - 0.5, o.z + 0.5) : L.roomAt(o.x + 0.5, o.z - 0.5), b = L.roomAt(o.x + 0.5, o.z + 0.5); this.links[a.i].push([b.i, o]); this.links[b.i].push([a.i, o]); } }
  cull(x, z) {
    const r = this.level.roomAt(x, z); if (!r) return; const seen = new Set([r.i]), q = [[r.i, 0]]; while (q.length) { const [i, n] = q.shift(); if (n > 9) continue; for (const [j, o] of this.links[i]) { if (seen.has(j)) continue; if (o.kind === 'door' && !o.isOpen && !['glass', 'bars', 'double'].includes(o.style) && (this.doorViews[o.di]?.k ?? 0) < 0.02) continue; const d = Math.hypot((o.axis === 'x' ? o.x : o.x + o.w / 2) - x, (o.axis === 'x' ? o.z + o.w / 2 : o.z) - z); if (d > this.q.view) continue; seen.add(j); q.push([j, n + 1]); } }
    this.visible = seen; for (const e of this.rooms) e.g.visible = seen.has(e.r.i); for (const d of this.doorViews) d.g.visible = d.g.userData.gone ? false : seen.has(this.level.roomAt(d.o.cx + 0.3, d.o.cz + 0.3)?.i) || seen.has(this.level.roomAt(d.o.cx - 0.3, d.o.cz - 0.3)?.i);
  }

  // ---- outside --------------------------------------------------------------------------------
  sky() {
    if (this.mood.moon) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture([[0, 'rgba(235,240,250,1)'], [0.11, 'rgba(215,225,240,1)'], [0.13, 'rgba(150,175,210,.32)'], [0.5, 'rgba(90,120,160,.08)'], [1, 'rgba(0,0,0,0)']], 256), fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(70); this.moon = s; this.group.add(s); }
    const n = this.q.rain; if (this.mood.rain && n) { const p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * 24 - 12, z = Math.random() * 24 - 12, y = Math.random() * 12; p.set([x, y, z, x + 0.03, y + 0.45, z], i * 6); e.set([0, 1], i * 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() } }, vertexShader: 'uniform float t;uniform vec3 c;attribute float e;varying float a;void main(){vec3 p=position;p.x=mod(p.x-c.x+12.,24.)-12.;p.z=mod(p.z-c.z+12.,24.)-12.;p.y=mod(position.y-e*.45-t*13.,12.)+e*.45-3.;a=(1.-e)*.34*smoothstep(12.,3.,length(p.xz));gl_Position=projectionMatrix*viewMatrix*vec4(p+c,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.6,.7,.82,a);}' })); this.rain.frustumCulled = false; this.group.add(this.rain); }
    // Dust hangs in every interior.
    const m = this.q.dust; if (m) { const p = new Float32Array(m * 3); for (let i = 0; i < m * 3; i++) p[i] = Math.random() * 10; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() }, d: { value: new THREE.Vector3(0, 0, -1) }, k: { value: 0 }, px: { value: 2 } }, vertexShader: 'uniform float t,k,px;uniform vec3 c,d;varying float a;void main(){vec3 p=position+vec3(sin(t*.13+position.y),t*-.04+sin(t*.2+position.x)*.2,cos(t*.11+position.z));p=mod(p-c+5.,10.)-5.;float l=length(p);float s=smoothstep(.86,.97,dot(normalize(p),d))*k;a=(.05+s*.75)*smoothstep(5.,1.,l)*smoothstep(.2,.7,l);vec4 q=viewMatrix*vec4(p+c,1.);gl_Position=projectionMatrix*q;gl_PointSize=px*(1.2+fract(position.x*7.)*1.4)/max(.4,-q.z)*2.;}', fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.93,.82)*a*smoothstep(.5,.1,r),1.);}' })); this.dust.frustumCulled = false; this.group.add(this.dust); }
  }

  // ---- interactive objects ------------------------------------------------------------------------
  refresh(state) {
    const live = new Set(); this.state = state; const seated = [];
    for (const o of this.level.objects) {
      if (!state.active(o)) continue;
      if (o.type === 'figure') { if (!state.flags['fig_' + o.id]) seated.push({ x: o.x, y: this.level.floorY(o.x, o.z), z: o.z, yaw: Math.PI, real: o.real, id: o.id }); continue; }
      live.add(o.id); if (this.objs.has(o.id)) continue; const v = this.objectView(o); this.objs.set(o.id, v); if (v) this.group.add(v);
    }
    for (const [id, v] of this.objs) if (!live.has(id)) { if (v) this.group.remove(v); this.objs.delete(id); }
    const k = seated.map((s) => s.id).join(); if (k !== this.seatKey) { this.seatKey = k; this.crowd.set(seated); }
    for (const [id, v] of this.objs) if (v?.userData.lamp) v.userData.lamp.material = state.flags['lit_' + id] || state.levers?.[id] ? LAMP_ON : LAMP_OFF;
  }
  objectView(o) {
    const g = new THREE.Group(); g.position.set(o.x, o.y, o.z); const fl = this.level.floorY(o.x, o.z);
    const glint = (s = 0.16, y = 0.08) => { const q = new THREE.Sprite(this.glint); q.scale.setScalar(s); q.position.y = y; g.add(q); g.userData.glint = q; };
    if (o.look) { for (const { cls, geo } of buildProp({ type: o.look })) { const m = new THREE.Mesh(geo, classMaterial(cls)); m.castShadow = true; g.add(m); } g.position.y = fl; g.rotation.y = o.yaw ?? 0; if (o.type === 'doc') glint(0.16, 1.7); return g; }
    if (o.type === 'item' || o.type === 'reel' || (o.type === 'doc' && o.y - fl < 1.2)) { const m = itemModel(o.type === 'reel' ? 'reel' : o.type === 'doc' ? 'doc' : o.kind); m.position.y = -0.06; m.rotation.y = (o.x * 7 + o.z * 3) % 6; m.traverse((q) => (q.castShadow = false)); g.add(m); glint(o.type === 'reel' ? 0.3 : 0.18); return g; }
    if (o.type === 'lever') { const k = new Kit(); k.box(0.08, 0.26, 0.05, 0, 0.1, 0.2, 0x8a2018, 'metal'); const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), LAMP_OFF); l.position.set(0, 0.55, 0); g.add(l); g.userData.lamp = l; return g; }
    if (o.type === 'portal') { const s = new THREE.Sprite(this.glint); s.scale.set(2.2, 2.8, 1); s.material = this.glint; g.add(s); g.userData.portal = s; return g; }
    if (o.type === 'use' && o.seat) { const k = new Kit(); k.plane(0.12, 0.07, 0, 0.0, 0.3, 0xffffff, `text:${o.seat}|#2a1210|#ffcf8a`); for (const { cls, geo } of k.build()) g.add(new THREE.Mesh(geo, classMaterial(cls))); g.rotation.y = 0; glint(0.12, 0); return g; }
    return null;
  }

  // ---- scares --------------------------------------------------------------------------------------
  showCrowd(spots, at, dur) { this.standT = dur; this.standing.set(spots.map(([x, z]) => ({ x, z, y: this.level.floorY(x, z), yaw: Math.atan2(at.x - x, at.z - z) }))); }
  // Replay somebody's last seconds, then leave what is left of them on the floor.
  addEcho(d) { const g = makeAvatar(d.outfit), k = makeEntity(d.by === 'time' ? 'viewer' : d.by); for (const r of [g, k]) { r.root.traverse((m) => { if (m.isMesh) { m.material = ECHO; m.castShadow = false; } }); this.group.add(r.root); } k.root.visible = false; const mark = new THREE.Group(); for (const { cls, geo } of buildProp({ type: 'blood', v: d.n % 3 })) mark.add(new THREE.Mesh(geo, classMaterial(cls))); mark.position.set(d.x, this.level.floorY(d.x, d.z) + 0.01, d.z); mark.scale.setScalar(1.3); this.group.add(mark); this.echoes.push({ d, g, k, t: 0 }); }
  updateEchoes(dt, t) {
    for (const e of this.echoes) { e.t += dt; const tr = e.d.trace, n = tr.length, f = Math.min(n - 1, e.t / 0.3), i = Math.min(n - 2, f | 0), end = n * 0.3; let x = e.d.x, z = e.d.z, yaw = 0, v = 0;
      if (n > 1 && e.t < end) { const a = tr[Math.max(0, i)], b = tr[Math.max(0, i) + 1], q = f - i; x = a[0] + (b[0] - a[0]) * q; z = a[1] + (b[1] - a[1]) * q; yaw = b[2]; v = Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3; e.yaw = yaw; }
      e.g.root.position.set(x, this.level.floorY(x, z), z); e.g.root.rotation.y = (e.yaw ?? 0) + Math.PI; animate(e.g, { dt, t, speed: v, down: e.t > end + 0.5 });
      if (e.t > end - 1.6 && e.t < end + 3) { const q = Math.max(0, (end - e.t) * 2.2), a = (e.yaw ?? 0); e.k.root.visible = true; const kx = x + Math.sin(a) * (0.8 + q), kz = z + Math.cos(a) * (0.8 + q); e.k.root.position.set(kx, this.level.floorY(kx, kz), kz); e.k.root.rotation.y = a + Math.PI; animate(e.k, { dt, t, speed: q > 0.05 ? 3 : 0, state: e.t > end - 0.2 ? 'attacking' : 'chasing', st: e.t - end }); } else e.k.root.visible = false; }
    ECHO.opacity = 0.34 + Math.sin(t * 23) * 0.06 + (Math.sin(t * 3.1) > 0.9 ? -0.2 : 0);
  }

  update(dt, t, cam, rig, ctx) {
    this.cull(cam.position.x, cam.position.z);
    for (const d of this.doorViews) { const o = d.o, tgt = o.isOpen ? 1 : 0; if (o.style === 'phase') { d.g.userData.gone = o.isOpen; continue; } if (d.k !== tgt) { d.k += Math.sign(tgt - d.k) * Math.min(Math.abs(tgt - d.k), dt * (ctx.slam && !tgt ? 7 : 2.6)); const e = d.k * d.k * (3 - 2 * d.k); for (const l of d.leaves) { if (o.style === 'secret') { l.hinge.position.x = l.x - e * (o.w + 0.02); l.hinge.position.z = 0; } else if (o.style === 'steel') l.hinge.position.x = l.x + l.s * e * (o.w / d.leaves.length - 0.06); else l.hinge.rotation.y = l.s * e * 1.62 * (o.flip ? -1 : 1); } } if (!d.init) { d.init = 1; const e = d.k; for (const l of d.leaves) { if (o.style === 'secret') l.hinge.position.x = l.x - e * (o.w + 0.02); else if (o.style === 'steel') l.hinge.position.x = l.x + l.s * e * (o.w / d.leaves.length - 0.06); else l.hinge.rotation.y = l.s * e * 1.62; } } }
    const c = C1; for (const m of [this.bulbs, this.cones]) if (m) { m.userData.list.forEach(([l, i], n) => { const v = rig.states[i] ?? 0; if (l.gel !== undefined) c.set((l.gel ^ ctx.gel) ? 0x2456ff : 0xff1430); else c.set(l.color); c.multiplyScalar(m === this.cones ? Math.min(1.1, v * 0.34) : 0.03 + v * 1.5); m.setColorAt(n, c); }); if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    if (this.beam) { const on = ctx.circuits[this.level.id === 'cinema' ? 'screen' : 'crimson'] ? 1 : 0, u = this.beam.material.uniforms; u.t.value = t; u.k.value += (on - u.k.value) * dt * 2; this.beam.visible = u.k.value > 0.01; if (this.level.id === 'archive') u.c.value.set(0xff6050); }
    if (this.moon) { this.moon.position.set(cam.position.x + 60, 62, cam.position.z - 120); const r = this.level.roomAt(cam.position.x, cam.position.z); this.outside = !!r?.outdoor; } if (this.rain) { const r = this.level.roomAt(cam.position.x, cam.position.z); this.rain.visible = !!r?.outdoor; this.rain.material.uniforms.t.value = t; this.rain.material.uniforms.c.value.copy(cam.position); }
    if (this.dust) { const u = this.dust.material.uniforms; u.t.value = t; u.c.value.copy(cam.position); cam.getWorldDirection(u.d.value); u.k.value = ctx.light ? 1 : 0; u.px.value = ctx.px; }
    this.glint.opacity = 0.3 + 0.22 * Math.sin(t * 2.6); for (const v of this.objs.values()) if (v?.userData.portal) v.userData.portal.scale.set(2 + Math.sin(t * 2) * 0.15, 2.7 + Math.cos(t * 1.7) * 0.15, 1);
    const p = cam.position; this.turnT = Math.max(0, this.turnT - dt); this.crowd.group.visible = this.crowd.list.length > 0; if (this.crowd.group.visible) this.crowd.update(dt, t, p, this.turnT > 0 || this.level.env.mood === 'final');
    if (this.standT > 0) { this.standT -= dt; this.standing.group.visible = true; this.standing.update(dt, t, p, true); const near = this.standing.list.some((l) => Math.hypot(l.x - p.x, l.z - p.z) < 3.6); if (near || this.standT <= 0) { this.standT = 0; ctx.onCrowdGone?.(); } } else this.standing.group.visible = false;
    if (this.echoes.length) this.updateEchoes(dt, t); this.screens.update(dt, t, cam, ctx);
  }
  dispose() { this.scene.remove(this.group); this.group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isReflector) o.dispose(); }); for (const e of this.rooms) for (const m of e.g.children) if (m.isMesh && !m.isInstancedMesh) m.geometry.dispose(); this.screens.dispose(); }
}
const C1 = new THREE.Color(), LAMP_ON = new THREE.MeshBasicMaterial({ color: 0x50ff80 }), LAMP_OFF = new THREE.MeshBasicMaterial({ color: 0xff3020 });
const ECHO = new THREE.MeshBasicMaterial({ color: 0x8fa8b4, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
export { hasModel };

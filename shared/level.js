// Level geometry shared by the renderer, the player controller and the server-side AI.
// A level is a 1 m grid of rooms. Walls appear wherever two different rooms touch, unless an opening is declared.
import { PROPS } from './props.js';

export const WALL = 0.1;              // half thickness
const NAV = 0.5;                      // navigation cell size
const NAV_R = 0.21;
const EDGE_NONE = 0, EDGE_WALL = 1, EDGE_WINDOW = 2, EDGE_DOOR = 3;

export class Level {
  constructor(id, w, d, env = {}) {
    this.id = id; this.w = w; this.d = d; this.env = env;
    this.grid = new Int16Array(w * d).fill(-1);
    this.rooms = []; this.roomById = {}; this.openings = []; this.doors = []; this.props = []; this.lights = [];
    this.objects = []; this.objectById = {}; this.points = {}; this.zones = []; this.colliders = []; this.waypoints = [];
    this.script = {};
  }

  // ---- construction -------------------------------------------------------
  room(id, x, z, w, d, o = {}) {
    const r = { id, i: this.rooms.length, x, z, w, d, y: 0, h: 3, floor: 'concrete', wall: 'plaster', ceil: 'plaster', name: id, ...o };
    this.rooms.push(r); this.roomById[id] = r;
    for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) this.grid[j * this.w + i] = r.i;
    if (!o.noWay) this.waypoints.push({ x: x + w / 2, z: z + d / 2, room: id });
    return r;
  }
  // axis 'x': the wall plane is x = const and the opening spans z..z+w. axis 'z': plane z = const, spans x..x+w.
  open(axis, x, z, w = 1, o = {}) {
    const op = { axis, x, z, w, kind: 'arch', h: 2.3, i: this.openings.length, ...o };
    this.openings.push(op); return op;
  }
  door(id, axis, x, z, w = 1, o = {}) {
    const op = this.open(axis, x, z, w, { kind: 'door', style: 'wood', id, isOpen: false, locked: false, ...o });
    op.di = this.doors.length; this.doors.push(op);
    const cx = axis === 'x' ? x : x + w / 2, cz = axis === 'x' ? z + w / 2 : z;
    op.cx = cx; op.cz = cz;
    if (op.style !== 'phase') this.obj(id, 'door', cx, cz, { y: 1.1, door: op.di });
    return op;
  }
  window(axis, x, z, w, o = {}) { return this.open(axis, x, z, w, { kind: 'window', y0: 1.0, h: 2.1, ...o }); }
  prop(type, x, z, rot = 0, o = {}) {
    const p = { type, x, z, rot, ...o }; this.props.push(p); return p;
  }
  // A line of props along a direction.
  row(type, n, x, z, dx, dz, rot, o = {}) { for (let i = 0; i < n; i++) this.prop(type, x + dx * i, z + dz * i, rot, { ...o, v: i }); }
  collider(x, z, w, d, h) { this.colliders.push({ x, z, hw: w / 2, hd: d / 2, c: 1, s: 0, h }); }
  light(x, z, o = {}) { const l = { x, z, y: 2.7, color: 0xffd9a0, int: 1, range: 9, kind: 'ceiling', circuit: 'main', i: this.lights.length, ...o }; this.lights.push(l); return l; }
  obj(id, type, x, z, o = {}) {
    if (this.objectById[id]) throw new Error('duplicate object ' + id + ' in ' + this.id);
    const ob = { id, type, x, z, y: 1, ...o }; ob.oy = ob.y; this.objects.push(ob); this.objectById[id] = ob; return ob;
  }
  point(id, x, z, yaw = 0) { this.points[id] = { x, z, yaw }; }
  zone(id, x, z, w, d, o = {}) { this.zones.push({ id, x, z, w, d, ...o }); }

  // ---- queries ------------------------------------------------------------
  roomAt(x, z) {
    const i = Math.floor(x), j = Math.floor(z);
    if (i < 0 || j < 0 || i >= this.w || j >= this.d) return null;
    const r = this.grid[j * this.w + i];
    return r < 0 ? null : this.rooms[r];
  }
  floorIn(r, x, z) {
    const s = r.slope; if (!s) return r.y;
    const v = s.axis === 'x' ? x : z, t = Math.min(1, Math.max(0, (v - s.a) / (s.b - s.a)));
    return s.ya + (s.yb - s.ya) * t;
  }
  floorY(x, z) { const r = this.roomAt(x, z); return r ? this.floorIn(r, x, z) : 0; }
  ceilY(r) { return r.top ?? r.y + r.h; }

  finalize() {
    const { w, d } = this;
    this.ex = new Int16Array((w + 1) * d); this.ez = new Int16Array(w * (d + 1));
    const g = (i, j) => (i < 0 || j < 0 || i >= w || j >= d ? -1 : this.grid[j * w + i]);
    for (let j = 0; j < d; j++) for (let i = 0; i <= w; i++) if (g(i - 1, j) !== g(i, j)) this.ex[j * (w + 1) + i] = EDGE_WALL;
    for (let j = 0; j <= d; j++) for (let i = 0; i < w; i++) if (g(i, j - 1) !== g(i, j)) this.ez[j * w + i] = EDGE_WALL;
    for (const o of this.openings) for (let k = 0; k < o.w; k++) {
      const v = o.kind === 'arch' ? EDGE_NONE : o.kind === 'window' ? EDGE_WINDOW : EDGE_DOOR + o.di;
      const x = o.axis === 'x' ? o.x : o.x + k, z = o.axis === 'x' ? o.z + k : o.z;
      const a = o.axis === 'x' ? g(x - 1, z) : g(x, z - 1), b = g(x, z);
      if (a === b || a < 0 || b < 0) throw new Error(`${this.id}: opening ${o.id ?? ''} at ${o.axis} ${x},${z} is not between two rooms`);
      if (o.axis === 'x') this.ex[z * (w + 1) + x] = v; else this.ez[z * w + x] = v;
    }
    // Static boxes: merged wall runs and props.
    this.boxes = this.colliders.slice();
    const run = (get, n, m, make) => {
      for (let a = 0; a < n; a++) { let s = -1; for (let b = 0; b <= m; b++) {
        const on = b < m && (get(a, b) === EDGE_WALL || get(a, b) === EDGE_WINDOW);
        if (on && s < 0) s = b; if (!on && s >= 0) { make(a, s, b); s = -1; }
      } }
    };
    const wall = (x, z, hw, hd) => this.boxes.push({ x, z, hw, hd, c: 1, s: 0, h: 99, wall: true });
    run((i, j) => this.ex[j * (w + 1) + i], w + 1, d, (x, a, b) => wall(x, (a + b) / 2, WALL, (b - a) / 2 + WALL));
    run((j, i) => this.ez[j * w + i], d + 1, w, (z, a, b) => wall((a + b) / 2, z, (b - a) / 2 + WALL, WALL));
    for (const p of this.props) {
      const def = PROPS[p.type]; if (!def) throw new Error('unknown prop ' + p.type);
      if (!def.solid || p.ghost) continue;
      const k = p.scale ?? 1;
      this.boxes.push({ x: p.x, z: p.z, hw: def.w * k / 2, hd: def.d * k / 2, c: Math.cos(p.rot), s: Math.sin(p.rot), h: def.h * k });
    }
    for (const o of this.doors) {
      const hw = o.axis === 'x' ? WALL : o.w / 2, hd = o.axis === 'x' ? o.w / 2 : WALL;
      o.box = { x: o.cx, z: o.cz, hw, hd, c: 1, s: 0, h: 99, door: o };
      this.boxes.push(o.box);
    }
    this.hw = Math.ceil(w / 4); this.hash = Array.from({ length: this.hw * Math.ceil(d / 4) }, () => []);
    for (const b of this.boxes) {
      const ex = Math.abs(b.hw * b.c) + Math.abs(b.hd * b.s) + 0.5, ez = Math.abs(b.hw * b.s) + Math.abs(b.hd * b.c) + 0.5;
      for (let j = Math.max(0, Math.floor((b.z - ez) / 4)); j <= Math.min(Math.ceil(d / 4) - 1, Math.floor((b.z + ez) / 4)); j++)
        for (let i = Math.max(0, Math.floor((b.x - ex) / 4)); i <= Math.min(this.hw - 1, Math.floor((b.x + ex) / 4)); i++) this.hash[j * this.hw + i].push(b);
    }
    // Objects keep y relative to the floor in level files; make it absolute here.
    for (const o of this.objects) o.y = o.oy + this.floorY(o.x + (o.fx ?? 0), o.z + (o.fz ?? 0));
    for (const l of this.lights) l.y += this.floorY(l.x, l.z);
    for (const p of this.props) p.y = (p.y ?? 0) + this.floorY(p.x, p.z);
    this.buildNav();
    return this;
  }
  near(x, z) {
    const i = Math.min(this.hw - 1, Math.max(0, Math.floor(x / 4))), j = Math.min(this.hash.length / this.hw - 1, Math.max(0, Math.floor(z / 4)));
    return this.hash[j * this.hw + i];
  }

  // Push a circle out of everything solid. Returns the corrected position.
  resolve(x, z, r) {
    for (let it = 0; it < 3; it++) {
      let hit = false;
      for (const b of this.near(x, z)) {
        if (b.door && b.door.isOpen) continue;
        const dx = x - b.x, dz = z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
        const cx = Math.max(-b.hw, Math.min(b.hw, lx)), cz = Math.max(-b.hd, Math.min(b.hd, lz));
        let ox = lx - cx, oz = lz - cz, d2 = ox * ox + oz * oz;
        if (d2 >= r * r) continue;
        hit = true;
        let nx, nz;
        if (d2 > 1e-9) { const l = Math.sqrt(d2), k = (r - l) / l; nx = lx + ox * k; nz = lz + oz * k; }
        else { // centre is inside the box: leave by the nearest face
          const px = b.hw - Math.abs(lx), pz = b.hd - Math.abs(lz);
          if (px < pz) { nx = Math.sign(lx || 1) * (b.hw + r); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (b.hd + r); }
        }
        x = b.x + nx * b.c + nz * b.s; z = b.z - nx * b.s + nz * b.c;
      }
      if (!hit) break;
    }
    return [x, z];
  }
  move(x, z, dx, dz, r) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    for (let i = 0; i < n; i++) {
      const [nx, nz] = this.resolve(x + dx / n, z + dz / n, r);
      if (!this.roomAt(nx, nz)) break;
      x = nx; z = nz;
    }
    return [x, z];
  }

  // Can a point at height `eye` above the floor be seen across the grid? Tall props block, low ones only block low targets.
  sees(ax, az, bx, bz, targetH = 1.5) {
    let x = Math.floor(ax), z = Math.floor(az); const ex = Math.floor(bx), ez = Math.floor(bz);
    const dx = bx - ax, dz = bz - az, sx = Math.sign(dx), sz = Math.sign(dz);
    const tdx = dx ? Math.abs(1 / dx) : Infinity, tdz = dz ? Math.abs(1 / dz) : Infinity;
    let tx = dx ? ((sx > 0 ? x + 1 : x) - ax) / dx : Infinity, tz = dz ? ((sz > 0 ? z + 1 : z) - az) / dz : Infinity;
    const blocked = (e) => e === EDGE_WALL || (e >= EDGE_DOOR && !this.doors[e - EDGE_DOOR].isOpen && this.doors[e - EDGE_DOOR].style !== 'bars');
    for (let i = 0; i < 400 && (x !== ex || z !== ez); i++) {
      if (tx < tz) { if (blocked(this.ex[z * (this.w + 1) + (sx > 0 ? x + 1 : x)])) return false; x += sx; tx += tdx; }
      else { if (blocked(this.ez[(sz > 0 ? z + 1 : z) * this.w + x])) return false; z += sz; tz += tdz; }
      if (x < 0 || z < 0 || x >= this.w || z >= this.d) return false;
    }
    const len = Math.hypot(dx, dz), steps = Math.ceil(len / 2), seen = new Set();
    for (let i = 0; i <= steps; i++) for (const b of this.near(ax + dx * i / (steps || 1), az + dz * i / (steps || 1))) {
      if (b.wall || b.door || b.h < targetH || seen.has(b)) continue;
      seen.add(b);
      if (segHitsBox(ax, az, bx, bz, b)) return false;
    }
    return true;
  }

  // ---- navigation ---------------------------------------------------------
  buildNav() {
    const nw = (this.nw = this.w * 2), nd = (this.nd = this.d * 2);
    this.nav = new Uint8Array(nw * nd); this.navDoor = new Int16Array(nw * nd).fill(-1);
    const save = this.doors.map((o) => o.isOpen); this.doors.forEach((o) => (o.isOpen = true));
    for (let j = 0; j < nd; j++) for (let i = 0; i < nw; i++) {
      const x = (i + 0.5) * NAV, z = (j + 0.5) * NAV;
      if (!this.roomAt(x, z)) continue;
      const [rx, rz] = this.resolve(x, z, NAV_R);
      if (Math.abs(rx - x) + Math.abs(rz - z) < 0.012) this.nav[j * nw + i] = 1;
    }
    this.doors.forEach((o, i) => (o.isOpen = save[i]));
    for (const o of this.doors) for (let k = 0; k < o.w * 2; k++) for (const s of [-1, 0]) {
      const i = o.axis === 'x' ? o.x * 2 + s : o.x * 2 + k, j = o.axis === 'x' ? o.z * 2 + k : o.z * 2 + s;
      this.navDoor[j * nw + i] = o.di;
    }
    this.gScore = new Float32Array(nw * nd); this.stamp = new Int32Array(nw * nd); this.from = new Int32Array(nw * nd); this.stampN = 0;
  }
  navOk(i, j, pass) {
    if (i < 0 || j < 0 || i >= this.nw || j >= this.nd) return false;
    const k = j * this.nw + i; if (!this.nav[k]) return false;
    const d = this.navDoor[k]; return d < 0 || pass(this.doors[d]);
  }
  nearestNav(x, z, pass) {
    const ci = Math.floor(x / NAV), cj = Math.floor(z / NAV);
    let best = -1, bd = 1e9;
    for (let r = 0; r <= 5; r++) {
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !this.navOk(i, j, pass)) continue;
        const d = Math.hypot((i + 0.5) * NAV - x, (j + 0.5) * NAV - z); if (d < bd) { bd = d; best = j * this.nw + i; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  // A* over the navigation grid. `pass(door)` decides which doors can be walked through.
  path(ax, az, bx, bz, pass = defaultPass) {
    const s = this.nearestNav(ax, az, pass), t = this.nearestNav(bx, bz, pass);
    if (s < 0 || t < 0) return null;
    const { nw, gScore, stamp, from } = this, st = ++this.stampN, ti = t % nw, tj = (t / nw) | 0;
    const h = (k) => { const a = Math.abs((k % nw) - ti), b = Math.abs(((k / nw) | 0) - tj); return Math.max(a, b) + 0.414 * Math.min(a, b); };
    const heap = new Heap(); gScore[s] = 0; stamp[s] = st; from[s] = -1; heap.push(s, h(s));
    let found = false;
    while (heap.n) {
      const k = heap.pop(); if (k === t) { found = true; break; }
      const i = k % nw, j = (k / nw) | 0, gk = gScore[k];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if ((!di && !dj) || !this.navOk(i + di, j + dj, pass)) continue;
        if (di && dj && (!this.navOk(i + di, j, pass) || !this.navOk(i, j + dj, pass))) continue;
        const n = (j + dj) * nw + i + di, dr = this.navDoor[n];
        const c = gk + (di && dj ? 1.414 : 1) + (dr >= 0 && !this.doors[dr].isOpen ? 3 : 0);
        if (stamp[n] === st && c >= gScore[n] - 1e-3) continue; // the margin stops rounding ties from being queued for ever
        stamp[n] = st; gScore[n] = c; from[n] = k; heap.push(n, c + h(n));
      }
    }
    if (!found) return null;
    const pts = []; for (let k = t; k >= 0; k = from[k]) pts.push([((k % nw) + 0.5) * NAV, (((k / nw) | 0) + 0.5) * NAV]);
    pts.reverse();
    // String pulling, but never across a door so the walker still stops to open it.
    const out = [pts[0]]; let a = 0;
    while (a < pts.length - 1) { let b = Math.min(pts.length - 1, a + 24); while (b > a + 1 && !this.navClear(pts[a], pts[b])) b--; out.push(pts[b]); a = b; }
    return out;
  }
  navClear(p, q) {
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.2);
    for (let i = 0; i <= n; i++) {
      const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n, k = Math.floor(z / NAV) * this.nw + Math.floor(x / NAV);
      if (!this.nav[k] || this.navDoor[k] >= 0) return false;
    }
    return true;
  }
}

const defaultPass = (d) => !d.locked && !(d.style === 'phase' && !d.isOpen);

function segHitsBox(ax, az, bx, bz, b) {
  const tr = (x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.c - dz * b.s, dx * b.s + dz * b.c]; };
  const [px, pz] = tr(ax, az), [qx, qz] = tr(bx, bz);
  let t0 = 0, t1 = 1;
  for (const [p, d, h] of [[px, qx - px, b.hw], [pz, qz - pz, b.hd]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) return false; continue; }
    let a = (-h - p) / d, c = (h - p) / d; if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false;
  }
  return true;
}

class Heap {
  constructor() { this.k = []; this.v = []; this.n = 0; }
  push(k, v) { let i = this.n++; while (i > 0) { const p = (i - 1) >> 1; if (this.v[p] <= v) break; this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p; } this.k[i] = k; this.v[i] = v; }
  pop() {
    const top = this.k[0], k = this.k[--this.n], v = this.v[this.n]; let i = 0;
    for (;;) { let c = 2 * i + 1; if (c >= this.n) break; if (c + 1 < this.n && this.v[c + 1] < this.v[c]) c++; if (this.v[c] >= v) break; this.k[i] = this.k[c]; this.v[i] = this.v[c]; i = c; }
    this.k[i] = k; this.v[i] = v; return top;
  }
}

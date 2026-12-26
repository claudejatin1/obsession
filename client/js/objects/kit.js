// Modelling kit. Props and characters are assembled from bevelled boxes, turned profiles and tubes,
// then merged so one prop costs one draw call per material class.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { surface, posterTexture, textTexture, decalTexture } from '../textures.js';

const C = new THREE.Color(), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);

// A box whose edges catch the light: 24 vertices, 44 triangles, normals shared across the bevel.
export function bevelBox(w, h, d, b = 0.02) {
  b = Math.min(b, w * 0.49, h * 0.49, d * 0.49); const pos = [], nor = [], idx = [], id = {};
  const H = [w / 2, h / 2, d / 2];
  for (let c = 0; c < 8; c++) { const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]; for (let a = 0; a < 3; a++) { id[c * 3 + a] = pos.length / 3; for (let k = 0; k < 3; k++) { pos.push(s[k] * (k === a ? H[k] : H[k] - b)); nor.push(k === a ? s[k] : 0); } } }
  const tri = (i, j, k) => { const p = (n) => new THREE.Vector3(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]), A = p(i), B = p(j), D = p(k); const n = B.clone().sub(A).cross(D.clone().sub(A)); if (n.dot(A.add(B).add(D)) < 0) idx.push(i, k, j); else idx.push(i, j, k); };
  const quad = (a, e, f, g) => { tri(a, e, f); tri(e, g, f); };
  for (let a = 0; a < 3; a++) { const u = 1 << ((a + 1) % 3), v = 1 << ((a + 2) % 3); for (const s of [0, 1 << a]) quad(id[s * 3 + a], id[(s | u) * 3 + a], id[(s | v) * 3 + a], id[(s | u | v) * 3 + a]); }
  for (let a = 0; a < 3; a++) { const o = 1 << a, p = (a + 1) % 3, q = (a + 2) % 3; for (const i of [0, 1 << p]) for (const j of [0, 1 << q]) { const c = i | j; quad(id[c * 3 + p], id[(c | o) * 3 + p], id[c * 3 + q], id[(c | o) * 3 + q]); } }
  for (let c = 0; c < 8; c++) tri(id[c * 3], id[c * 3 + 1], id[c * 3 + 2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
// A limb: a tube of varying radius through a list of [x,y,z,radius] points, closed at both ends.
export function limb(pts, sides = 9, flat = 1) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), n = Math.max(3, (pts.length - 1) * 4), pos = [], idx = [];
  const fr = curve.computeFrenetFrames(n, false); const rad = (t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, f | 0), k = f - i, s = k * k * (3 - 2 * k); return pts[i][3] * (1 - s) + pts[i + 1][3] * s; };
  for (let i = 0; i <= n; i++) { const t = i / n, p = curve.getPoint(t), r = rad(t); for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r * flat; pos.push(p.x + fr.normals[i].x * u + fr.binormals[i].x * v, p.y + fr.normals[i].y * u + fr.binormals[i].y * v, p.z + fr.normals[i].z * u + fr.binormals[i].z * v); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; idx.push(a, b, a + sides, b, b + sides, a + sides); }
  const c0 = pos.length / 3; pos.push(pts[0][0], pts[0][1], pts[0][2]); const L = pts[pts.length - 1]; pos.push(L[0], L[1], L[2]); for (let j = 0; j < sides; j++) { idx.push(c0, (j + 1) % sides, j); idx.push(c0 + 1, n * sides + j, n * sides + (j + 1) % sides); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export class Kit {
  constructor() { this.parts = {}; }
  // cls: matte satin metal fabric glass glow, or "poster:3", "text:..." and other textured classes.
  add(g, cls, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, uv = false) {
    if (g.index === null) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); }
    g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE)); const n = g.attributes.position.count, col = new Float32Array(n * 3); C.set(color); for (let i = 0; i < n; i++) { col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!uv || !g.attributes.uv) { const p = g.attributes.position.array, q = g.attributes.normal.array, t = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = Math.abs(q[i * 3]), b = Math.abs(q[i * 3 + 1]), c = Math.abs(q[i * 3 + 2]); const [u, v] = a > b && a > c ? [2, 1] : b > c ? [0, 2] : [0, 1]; t[i * 2] = p[i * 3 + u] * 0.9; t[i * 2 + 1] = p[i * 3 + v] * 0.9; } g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    (this.parts[cls] ??= []).push(g); return this;
  }
  box(w, h, d, x, y, z, color, cls = 'matte', o = {}) { return this.add(bevelBox(w, h, d, o.b ?? 0.015), cls, color, x, y, z, o.rx, o.ry, o.rz); }
  cyl(rt, rb, h, x, y, z, color, cls = 'matte', o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.n ?? 12, 1, !!o.open), cls, color, x, y, z, o.rx, o.ry, o.rz); }
  sph(r, x, y, z, color, cls = 'matte', o = {}) { const g = new THREE.SphereGeometry(r, o.n ?? 12, o.m ?? 9); if (o.s) g.scale(...o.s); return this.add(g, cls, color, x, y, z, o.rx, o.ry, o.rz); }
  tor(r, t, x, y, z, color, cls = 'metal', o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.m ?? 6, o.n ?? 18, o.a ?? Math.PI * 2), cls, color, x, y, z, o.rx, o.ry, o.rz); }
  lathe(pts, x, y, z, color, cls = 'matte', o = {}) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), o.n ?? 14), cls, color, x, y, z, o.rx, o.ry, o.rz); }
  limb(pts, color, cls = 'matte', o = {}) { return this.add(limb(pts, o.n ?? 8, o.flat ?? 1), cls, color, o.x, o.y, o.z, o.rx, o.ry, o.rz); }
  plane(w, h, x, y, z, color, cls, o = {}) { return this.add(new THREE.PlaneGeometry(w, h), cls, color, x, y, z, o.rx, o.ry, o.rz, true); }
  build() { return Object.entries(this.parts).map(([cls, gs]) => ({ cls, geo: gs.length > 1 ? mergeGeometries(gs) : gs[0] })); }
}

const cache = new Map();
export function classMaterial(cls) {
  if (cache.has(cls)) return cache.get(cls);
  const S = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), tx = surface('prop'); let m; const [k, a] = cls.split(':');
  switch (k) {
    case 'satin': m = S({ map: tx.map, roughness: 0.48, normalMap: tx.normalMap }); break;
    case 'metal': m = S({ map: tx.map, roughness: 0.36, metalness: 0.75, normalMap: tx.normalMap, envMapIntensity: 0.9 }); break;
    case 'fabric': { const f = surface('fabric'); m = S({ map: tx.map, roughness: 1, normalMap: f.normalMap, side: THREE.DoubleSide }); break; }
    case 'skin': m = S({ map: tx.map, roughness: 0.62 }); break;
    case 'glass': m = S({ roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.13, depthWrite: false, envMapIntensity: 1.6 }); break;
    case 'glow': m = new THREE.MeshBasicMaterial({ vertexColors: true }); break;
    case 'poster': m = new THREE.MeshStandardMaterial({ map: posterTexture(+a), roughness: 0.7 }); break;
    case 'text': { const [t, bg, fg] = a.split('|'); m = new THREE.MeshStandardMaterial({ map: textTexture(t.split('/'), { bg, fg, font: `700 ${t.length < 3 ? 100 : 34}px Georgia, serif`, border: fg }), roughness: 0.6 }); break; }
    case 'neon': { const [t, fg] = a.split('|'); m = new THREE.MeshBasicMaterial({ map: textTexture([t], { w: 1024, h: 160, bg: '#120504', fg, font: '700 118px Georgia, serif' }) }); break; }
    case 'decal': m = new THREE.MeshStandardMaterial({ map: decalTexture(a, +cls.split(':')[2] || 1), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: a === 'puddle' || a === 'blood' ? 0.06 : 0.8, metalness: a === 'puddle' ? 0.4 : 0, envMapIntensity: a === 'puddle' ? 1.4 : 0.4 }); break;
    case 'static': m = new THREE.MeshBasicMaterial({ color: 0xffffff }); m.userData.static = true; break;
    default: m = S({ map: tx.map, roughness: 0.9, normalMap: tx.normalMap });
  }
  cache.set(cls, m); return m;
}
export function clearKitMaterials() { cache.clear(); }
export const eachClassMaterial = (f) => cache.forEach(f);

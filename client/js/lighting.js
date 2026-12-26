// Lighting. Levels have dozens of lamps but only a small, fixed pool of real lights that follows the player,
// so shaders never recompile and phones keep up.
import * as THREE from 'three';
import { radialTexture } from './textures.js';

// Visual identity of each location.
export const MOODS = {
  eclipse: { fog: 0x0a0608, dens: 0.028, sky: 0x6a4a52, ground: 0x2a1a16, amb: 0.75, expo: 1.0, tint: [1.04, 0.98, 0.94] },
  frame13: { fog: 0x0b0503, dens: 0.034, sky: 0x7a4838, ground: 0x2a1510, amb: 0.75, expo: 1.0, tint: [1.1, 0.96, 0.84] },
  final: { fog: 0x0c0204, dens: 0.036, sky: 0x7a2a30, ground: 0x220a0c, amb: 0.75, expo: 1.0, tint: [1.12, 0.9, 0.88] },
  archive: { fog: 0x060a0a, dens: 0.034, sky: 0x46605c, ground: 0x1a201c, amb: 0.62, expo: 1.0, tint: [0.92, 1.03, 0.97] },
  streets: { fog: 0x10151c, dens: 0.042, sky: 0x5a708c, ground: 0x1a1c20, amb: 0.55, expo: 1.05, tint: [0.93, 0.99, 1.08], rain: 1, moon: 1 },
  house: { fog: 0x0a0908, dens: 0.032, sky: 0x6a604a, ground: 0x241c14, amb: 0.62, expo: 1.0, tint: [1.05, 1.0, 0.88], rain: 1, moon: 1 },
  negative: { fog: 0xb4c6cf, dens: 0.045, sky: 0xdff2ff, ground: 0x9fb2bc, amb: 0.75, expo: 0.82, tint: [0.92, 1.0, 1.06] },
  lantern: { fog: 0x3c3a36, dens: 0.03, sky: 0xc9c4b8, ground: 0x4a4640, amb: 0.75, expo: 1.0, tint: [1, 1, 1], style: 1, moon: 1 },
  crimson: { fog: 0x0c0308, dens: 0.026, sky: 0x5a2038, ground: 0x200a14, amb: 0.62, expo: 1.05, tint: [1.05, 0.95, 1.0], style: 2 },
  camp: { fog: 0x0a1420, dens: 0.036, sky: 0x5070a0, ground: 0x18201c, amb: 2.2, expo: 1.3, tint: [0.95, 1.0, 1.08], style: 3, moon: 1 },
  menu: { fog: 0x070405, dens: 0.04, sky: 0x5a3a40, ground: 0x1c100e, amb: 0.35, expo: 1.0, tint: [1.05, 0.97, 0.92] },
};

export class LightRig {
  constructor(scene, q) {
    this.scene = scene; this.q = q; this.group = new THREE.Group(); scene.add(this.group);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.4); this.group.add(this.hemi);
    this.pool = Array.from({ length: q.lights }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.6); l.userData = { src: null, k: 0 }; this.group.add(l); return l; });
    // The player's flashlight is the only shadow caster.
    const f = (this.flash = new THREE.SpotLight(0xfff0d4, 0, 26, 0.42, 0.55, 0.85)); f.castShadow = q.shadow > 0; if (f.castShadow) { f.shadow.mapSize.set(q.shadow, q.shadow); f.shadow.camera.near = 0.15; f.shadow.camera.far = 24; f.shadow.bias = -0.0006; f.shadow.normalBias = 0.03; f.shadow.radius = 3; f.map = cookie(); } this.group.add(f, f.target);
    // Team flashlights: cheap, no shadows.
    this.team = Array.from({ length: q.teamLights }, () => { const s = new THREE.SpotLight(0xffeccb, 0, 18, 0.42, 0.7, 1.2); this.group.add(s, s.target); return s; });
    this.burst = new THREE.PointLight(0xdfeeff, 0, 26, 1.2); this.group.add(this.burst); this.blackout = 0; this.flicker = 1; this.t = 0; this.states = [];
  }
  setLevel(level, mood) { this.level = level; this.mood = mood; this.hemi.color.set(mood.sky); this.hemi.groundColor.set(mood.ground); this.scene.fog = new THREE.FogExp2(mood.fog, mood.dens); this.scene.background = new THREE.Color(mood.fog); this.states = level.lights.map(() => 1); this.pool.forEach((l) => { l.userData.src = null; l.userData.k = 0; l.intensity = 0; }); this.colors = level.lights.map((l) => new THREE.Color(l.color)); }
  // Current brightness of a level lamp, 0..1.x, including power, flicker and blackouts.
  lampLevel(i, circuits, gel) {
    const l = this.level.lights[i]; if (l.circuit !== 'always' && !circuits[l.circuit]) return 0; if (this.blackout > 0 && l.kind !== 'exit') return 0;
    let v = l.int; if (l.flicker) { const n = Math.sin(this.t * 13.1 + i * 7) * Math.sin(this.t * 5.3 + i * 3) + Math.sin(this.t * 31 + i) * 0.35; v *= 1 - l.flicker * Math.max(0, n) * 0.9; if (l.flicker > 0.3 && Math.sin(this.t * 0.9 + i * 5) > 0.86) v *= 0.15; }
    return v * (l.kind === 'exit' ? 1 : this.flicker);
  }
  update(dt, t, cam, circuits, gel, visible, brightness, fp) {
    this.t = t; if (!this.level) return; this.blackout = Math.max(0, this.blackout - dt); this.flicker += ((this.flickT > 0 ? (Math.sin(t * 47) > 0.1 ? 1 : 0.06) : 1) - this.flicker) * Math.min(1, dt * 30); this.flickT = Math.max(0, (this.flickT ?? 0) - dt);
    this.hemi.intensity = this.mood.amb * 2.7 * brightness * (this.blackout > 0 ? 0.55 : 1);
    const ls = this.level.lights, scored = []; for (let i = 0; i < ls.length; i++) { const v = (this.states[i] = this.lampLevel(i, circuits, gel)); if (v < 0.02 && !ls[i].flicker) continue; if (circuitOff(ls[i], circuits)) continue; const d = Math.hypot(ls[i].x - cam.x, ls[i].z - cam.z), r = this.level.roomAt(ls[i].x, ls[i].z); if (d > 34) continue; scored.push([d - Math.min(3, ls[i].int) * 1.5 + (r && visible && !visible.has(r.i) ? 14 : 0), i]); }
    scored.sort((a, b) => a[0] - b[0]); const want = new Set(scored.slice(0, this.pool.length).map((s) => s[1])); for (const p of this.pool) if (p.userData.src !== null && want.has(p.userData.src)) want.delete(p.userData.src); else p.userData.dying = p.userData.src !== null;
    const free = [...want]; for (const p of this.pool) { const u = p.userData; if (u.dying) { u.k -= dt * 5; if (u.k <= 0) { u.k = 0; u.src = null; u.dying = false; } } if (u.src === null && free.length) { u.src = free.shift(); const l = ls[u.src]; const off = l.kind === 'sconce' || l.kind === 'exit' ? 0.35 : 0; p.position.set(l.x + Math.sin(l.rot ?? 0) * off, l.y - (l.kind === 'chandelier' ? 0.5 : 0.18), l.z + Math.cos(l.rot ?? 0) * off); p.distance = l.range * 1.5; } if (u.src === null) { p.intensity = 0; continue; } if (!u.dying) u.k = Math.min(1, u.k + dt * 4); const l = ls[u.src]; if (l.gel !== undefined) p.color.set((l.gel ^ gel) ? 0x2456ff : 0xff1430); else p.color.copy(this.colors[u.src]); p.intensity = this.states[u.src] * u.k * 12 * (0.55 + brightness * 0.45); }
    if (this.burst.intensity > 0) this.burst.intensity = Math.max(0, this.burst.intensity - dt * 260);
  }
  setFlash(on, beam, battery, pos, dir, t, trouble) { const f = this.flash; let v = on ? 1 : 0; if (on && (battery < 12 || trouble > 0)) v *= Math.sin(t * 37) * Math.sin(t * 11.3) > -0.25 + trouble * 0.5 ? 1 : 0.08; f.intensity += (v * (13 + beam * 17) - f.intensity) * 0.5; if (f.intensity < 0.05) f.intensity = 0; f.angle = 0.58 - beam * 0.3; f.penumbra = 0.55; f.position.copy(pos); f.target.position.copy(pos).addScaledVector(dir, 6); f.target.updateMatrixWorld(); }
  dispose() { this.scene.remove(this.group); this.flash.shadow?.map?.dispose(); }
}
const circuitOff = (l, c) => l.circuit !== 'always' && !c[l.circuit];
let ck; function cookie() { return (ck ??= radialTexture([[0, '#ffffff'], [0.3, '#f0f0f0'], [0.5, '#c8c8c8'], [0.58, '#c4c4c4'], [0.75, '#808080'], [0.9, '#303030'], [1, '#000000']], 256)); }

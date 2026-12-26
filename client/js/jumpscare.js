// Jumpscares. The simulation decides when; this decides how it looks from where the player is standing.
// A scare waits for a fair moment: no menu open, no cutscene, and enough empty floor in front of the player.
import * as THREE from 'three';
import { makeEntity, animate } from './entities/characters.js';

const H = new THREE.Vector3(), Q = new THREE.Quaternion(), LOOK = { archive: 'cutter', lantern: 'somnambulist', crimson: 'seamstress', camp: 'counselor' }, ROOM = { face: 1.3, drop: 1.6, splice: 1.3, dash: 5, turn: 0, bang: 0 }, PATIENCE = 14;
const ease = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;

export class Jumpscares {
  constructor(game) { this.g = game; this.now = null; this.rigs = {}; }
  // Built while the level loads, so the scare itself never stutters.
  prepare(level) { this.clear(); const k = LOOK[level.id] ?? 'viewer', r = (this.rig = this.rigs[k] ??= this.build(k)); r.root.traverse((o) => { o.frustumCulled = false; }); this.g.scene.add(r.root); r.root.visible = true; }
  // The Viewer has no face until it wants you to see one.
  build(k) {
    const r = makeEntity(k); if (k !== 'viewer') return r; const box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3(); r.root.updateMatrixWorld(true); r.J.head.traverse((o) => { if (o.isMesh) box.union(new THREE.Box3().setFromObject(o)); }); r.J.head.worldToLocal(box.getCenter(mid)); box.getSize(size).divideScalar(r.root.scale.x);
    const black = new THREE.MeshBasicMaterial({ color: 0x020101, fog: false }), wet = new THREE.MeshStandardMaterial({ color: 0x5a0f12, roughness: 0.25 }), bone = new THREE.MeshStandardMaterial({ color: 0xb8ab8c, roughness: 0.5 }), eye = new THREE.MeshBasicMaterial({ color: 0xfff2d0, fog: false }), ball = new THREE.SphereGeometry(1, 20, 14);
    const face = new THREE.Group(); face.position.copy(mid); r.J.head.add(face); const put = (mat, x, y, z, a, b, c) => { const m = new THREE.Mesh(ball, mat); m.position.set(x * size.x, y * size.y, z * size.z); m.scale.set(a * size.x, b * size.y, c * size.z); face.add(m); return m; };
    for (const s of [-1, 1]) { put(black, s * 0.2, 0.13, 0.36, 0.125, 0.085, 0.12); put(eye, s * 0.19, 0.125, 0.48, 0.018, 0.012, 0.012); } put(wet, 0, -0.17, 0.31, 0.2, 0.2, 0.14); put(black, 0, -0.17, 0.35, 0.165, 0.175, 0.13);
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.9; put(bone, Math.sin(a) * 0.12, -0.17 + Math.cos(a) * 0.09, 0.455, 0.017, 0.032, 0.02); put(bone, Math.sin(a) * 0.14, -0.17 - Math.cos(a) * 0.155, 0.42, 0.015, 0.026, 0.02); } return r;
  }
  hide() { if (this.rig) this.rig.root.visible = false; }
  clear() { this.now = null; if (this.rig) { this.g.scene.remove(this.rig.root); this.rig = null; } }
  start(kind) { if (this.rig && !this.now) this.now = { kind, phase: 'wait', t: 0 }; }

  // Clear floor straight ahead, in metres.
  space(max) { const p = this.g.pl.p, y = this.g.input.yaw, L = this.g.level; for (let d = 0.4; d <= max; d += 0.3) { const x = p.x - Math.sin(y) * d, z = p.z - Math.cos(y) * d, [a, b] = L.resolve(x, z, 0.22); if (!L.roomAt(x, z) || Math.hypot(a - x, b - z) > 0.05 || !L.sees(p.x, p.z, x, z, 9)) return d - 0.3; } return max; }
  // Put the creature's face, not its feet, at a chosen distance and height in front of the lens.
  pose(cam, dist, dy, side, dt, t, o = {}) {
    const r = this.rig, y = o.yaw ?? this.g.input.yaw, fx = -Math.sin(y), fz = -Math.cos(y); animate(r, { dt, t, speed: o.speed ?? 0, state: o.state ?? 'attacking' }); r.root.visible = true;
    r.root.rotation.set(0, o.face ?? Math.atan2(-fx, -fz), o.flip ? Math.PI : 0); r.root.position.set(0, 0, 0); r.root.updateMatrixWorld(true);
    if (!o.ground) { r.J.head.parent.getWorldQuaternion(Q).invert(); r.J.head.quaternion.copy(Q.multiply(r.root.quaternion)); } // look straight down the lens, however the body is bent
    r.J.head.getWorldPosition(H); const x = cam.position.x + fx * dist - fz * side, z = cam.position.z + fz * dist + fx * side;
    if (o.ground) r.root.position.set(x, this.g.level.floorY(x, z), z); else r.root.position.set(x - H.x, cam.position.y + Math.tan(Math.max(-0.7, Math.min(0.7, this.g.input.pitch))) * dist + dy - H.y, z - H.z); const b = this.g.rig.burst; b.position.set(cam.position.x + fx * dist * 0.3, cam.position.y + (o.under ?? -0.35), cam.position.z + fz * dist * 0.3); b.intensity = o.light ?? 3; if (dist < 2) this.g.rig.flash.intensity *= 0.16; // so close, the torch would bleach it white
  }
  hit(sound = 'jump', kick = 1) { this.g.audio.play(sound, null, null, sound === 'jump' ? 0.9 : 1.1); this.g.pl.kick = Math.max(this.g.pl.kick ?? 0, kick); navigator.vibrate?.(sound === 'jump' ? [60, 30, 160] : 70); }
  end(black) { this.hide(); this.g.rig.burst.intensity = 0; if (black) { this.g.fx.fade = 0.96; this.g.fx.fadeTo = 0; this.g.rig.flickT = 0.6; } this.now = null; }

  update(dt, t, cam) {
    const n = this.now, g = this.g; if (!n) return; if (g.me?.dead || g.me?.down) return this.end(false); n.t += dt; const P = g.pl.p, yaw = g.input.yaw;
    if (n.phase === 'wait') {
      if (g.ui.open || g.cine || (g.me.hidden && n.kind !== 'bang') || (ROOM[n.kind] && this.space(ROOM[n.kind]) < ROOM[n.kind] - 0.31)) { if (n.t > PATIENCE) { n.kind = g.me.hidden || g.ui.open || g.cine ? null : 'bang'; if (!n.kind) this.now = null; } return; }
      n.phase = 'go'; n.t = 0; n.side = Math.random() < 0.5 ? -1 : 1; n.yaw = yaw; n.x = P.x; n.z = P.z;
      if (n.kind === 'turn') { n.phase = 'lure'; g.audio.play('breath', P.x + Math.sin(yaw), P.z + Math.cos(yaw), 1.3); } else if (n.kind === 'dash') this.hit('rush', 0.3); else if (n.kind === 'bang') { this.hit(g.me.hidden ? 'lockerBang' : 'slam', 0.7); g.audio.play('rush', null, null, 0.7); g.rig.blackout = 1.4; } else this.hit();
    }
    // Something breathes behind you. It only appears if you turn round.
    if (n.phase === 'lure') { const off = Math.abs(Math.atan2(Math.sin(yaw - n.yaw), Math.cos(yaw - n.yaw))); if (off > 2 && this.space(1.3) >= 0.9) { n.kind = 'face'; n.phase = 'go'; n.t = 0.1; this.hit(); } else if (n.t > 11) this.now = null; return; }
    const k = n.t, shake = () => (Math.random() - 0.5) * 0.035;
    switch (n.kind) {
      case 'face': if (k > 0.72) return this.end(true); this.pose(cam, 0.47 + 1.8 * (1 - ease(k / 0.17)) + shake(), -0.13 + shake(), shake(), dt * 3, t, { light: 0.7 }); break;
      case 'drop': if (k > 1.05) return this.end(true); this.pose(cam, 0.95, 0.02 + 1.9 * (1 - ease(k / 0.13)) + Math.sin(k * 22) * 0.05 * Math.exp(-k * 4), Math.sin(k * 7) * 0.07, dt * 3, t, { flip: true, light: 1.1, state: 'observing' }); break;
      case 'splice': { if (k > 0.62) return this.end(false); const on = k < 0.1 || k > 0.4; if (on) { this.pose(cam, k < 0.1 ? 0.95 : 0.47, -0.13, shake(), dt * 3, t, { light: 0.9 }); g.fx.neg = 1; if (k > 0.4 && !n.second) { n.second = 1; this.hit(); } } else { this.hide(); g.rig.burst.intensity = 0; g.fx.neg = 0; } break; }
      case 'dash': if (k > 0.62) return this.end(false); this.pose(cam, 4.2, 0, n.side * (3.2 - k * 10.5), dt * 2.5, t, { yaw: n.yaw, ground: true, speed: 7, state: 'chasing', light: 5, face: n.yaw + (n.side > 0 ? -1 : 1) * Math.PI / 2, under: 0 }); break;
      case 'bang': if (k > 0.5) return this.end(false); break;
    }
  }
}

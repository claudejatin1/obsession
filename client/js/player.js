// The local player: prediction, reconciliation and the camera.
import * as THREE from 'three';
import { stepPlayer } from '../../shared/movement.js';
import { PLAYER } from '../../shared/constants.js';

const H = 1 / 60;
export class LocalPlayer {
  constructor(input) { this.input = input; this.p = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, air: 0, stamina: 100, yaw: 0, pitch: 0, moved: 0 }; this.prev = { x: 0, y: 0, z: 0 }; this.pending = []; this.seq = 0; this.acc = 0; this.err = new THREE.Vector3(); this.eye = PLAYER.eye; this.bob = 0; this.sway = new THREE.Vector2(); this.speed = 0; this.roll = 0; this.kick = 0; this.warp = -1; this.flashDir = new THREE.Vector3(0, 0, -1); this.flashPos = new THREE.Vector3(); this.me = {}; }
  teleport(m) { Object.assign(this.p, { x: m.x, y: m.y, z: m.z, vx: 0, vz: 0, vy: 0, air: 0 }); Object.assign(this.prev, { x: m.x, y: m.y, z: m.z }); this.pending = []; this.err.set(0, 0, 0); this.input.yaw = m.yaw; this.input.pitch = 0; this.ySmooth = m.y; }
  // Server truth arrives: rewind to it, replay what it has not seen yet, and hide the difference over a few frames.
  reconcile(m, level) {
    this.me = m; if (m.warp !== this.warp) { this.warp = m.warp; this.teleport(m); return; } this.pending = this.pending.filter((i) => i.s > m.ack); const q = this.p, bx = q.x, by = q.y, bz = q.z, yaw = q.yaw, pitch = q.pitch, moved = q.moved, cr = q.crouch, sp = q.sprint; Object.assign(q, { x: m.x, y: m.y, z: m.z, vx: m.vx, vz: m.vz, vy: m.vy, air: m.air, stamina: m.stamina, winded: m.winded, jumpHeld: m.jumpHeld, slow: m.slow });
    if (!m.hidden && !m.dead) for (const i of this.pending) stepPlayer(q, i, level, i.dt); q.yaw = yaw; q.pitch = pitch; q.moved = moved; q.crouch = cr; q.sprint = sp; const dx = bx - q.x, dy = by - q.y, dz = bz - q.z, d = Math.hypot(dx, dz); if (d > 1.5) { this.err.set(0, 0, 0); Object.assign(this.prev, { x: q.x, y: q.y, z: q.z }); } else if (d > 0.0005 || Math.abs(dy) > 0.001) { this.err.x += dx; this.err.y += dy; this.err.z += dz; this.prev.x -= dx; this.prev.y -= dy; this.prev.z -= dz; }
  }
  update(dt, level, link, frozen) {
    this.acc = Math.min(this.acc + dt, 0.12); let stepped = 0; while (this.acc >= H) {
      this.acc -= H; if (frozen) continue; const s = this.input.state(), i = { t: 'in', s: ++this.seq, f: +s.f.toFixed(3), r: +s.r.toFixed(3), y: +this.input.yaw.toFixed(4), p: +this.input.pitch.toFixed(4), b: s.b, dt: H }; const q = this.p; Object.assign(this.prev, { x: q.x, y: q.y, z: q.z });
      if (this.me.down) i.b |= 2; if (!this.me.hidden && !this.me.dead) { stepPlayer(q, i, level, H); stepped += q.moved; } else { q.yaw = i.y; q.pitch = i.p; q.moved = 0; } this.pending.push(i); if (this.pending.length > 120) this.pending.shift(); link.send(i);
    }
    this.speed += ((dt > 0 ? stepped / dt : 0) - this.speed) * Math.min(1, dt * 9); return stepped;
  }
  // First-person camera with breathing, footsteps, landing and damage.
  camera(cam, dt, t, set) {
    const q = this.p, k = Math.min(1, this.acc / H), P = this.prev, hid = this.me.hidden, down = this.me.down || this.me.dead; this.err.multiplyScalar(Math.max(0, 1 - dt * 11)); const x = P.x + (q.x - P.x) * k + this.err.x, z = P.z + (q.z - P.z) * k + this.err.z, y = P.y + (q.y - P.y) * k + this.err.y; this.ySmooth = this.ySmooth === undefined ? y : this.ySmooth + (y - this.ySmooth) * Math.min(1, dt * 14);
    const te = this.me.dead ? 0.18 : down ? 0.42 : hid ? 1.52 : q.crouch ? PLAYER.eyeCrouch : PLAYER.eye; this.eye += (te - this.eye) * Math.min(1, dt * (down ? 5 : 9)); this.bob += this.speed * dt * (q.sprint ? 2.05 : 2.5); const a = set.shake ? Math.min(1, this.speed / 2.7) * (q.sprint ? 0.055 : 0.03) : 0, by = Math.abs(Math.sin(this.bob)) * a, bx = Math.cos(this.bob) * a * 0.55, br = Math.sin(t * 1.5) * 0.008;
    this.kick = Math.max(0, this.kick - dt * 2.4); const kk = set.shake ? this.kick : this.kick * 0.2; const yaw = this.input.yaw, sx = Math.cos(yaw), sz = -Math.sin(yaw); cam.position.set(x + sx * bx, this.ySmooth + this.eye + by + br, z + sz * bx); this.roll += ((this.me.dead ? 1.2 : down ? 0.3 : 0) + Math.sin(this.bob) * a * 0.12 - this.roll) * Math.min(1, dt * 6);
    cam.rotation.set(this.input.pitch + Math.sin(t * 41) * kk * 0.05, yaw + Math.sin(t * 37) * kk * 0.05, this.roll + Math.sin(t * 29) * kk * 0.07, 'YXZ'); cam.updateMatrixWorld();
    const d = cam.getWorldDirection(TMP); this.flashDir.lerp(d, Math.min(1, dt * 13)).normalize(); this.flashPos.copy(cam.position).add(TMP2.set(sx * 0.2, -0.22 + by * 0.6, sz * 0.2));
    this.view = { x, y: this.ySmooth, z };
  }
}
const TMP = new THREE.Vector3(), TMP2 = new THREE.Vector3();

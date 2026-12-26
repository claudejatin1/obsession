// Player movement. The client runs it for prediction and the server runs it for truth, so both must use this file.
import { PLAYER, BTN } from './constants.js';

export function stepPlayer(p, inp, level, dt) {
  const len = Math.hypot(inp.f, inp.r), k = len > 1 ? 1 / len : 1;
  const crouch = !!(inp.b & BTN.CROUCH);
  const wantSprint = !!(inp.b & BTN.SPRINT) && inp.f > 0.3 && !crouch;
  if (p.winded && p.stamina > 25) p.winded = false;
  const sprint = wantSprint && !p.winded && p.stamina > 0;
  let speed = crouch ? PLAYER.crouch : sprint ? PLAYER.sprint : PLAYER.walk;
  speed *= (p.slow ?? 1) * (p.speedMul ?? 1);
  const s = Math.sin(inp.y), c = Math.cos(inp.y), f = inp.f * k, r = inp.r * k;
  const tx = (-s * f + c * r) * speed, tz = (-c * f - s * r) * speed;
  const a = Math.min(1, PLAYER.accel * dt);
  p.vx += (tx - p.vx) * a; p.vz += (tz - p.vz) * a;
  const ox = p.x, oz = p.z;
  [p.x, p.z] = level.move(p.x, p.z, p.vx * dt, p.vz * dt, PLAYER.radius);
  p.moved = Math.hypot(p.x - ox, p.z - oz);
  // Vertical: floors are height fields, plus a small hop.
  if ((inp.b & BTN.JUMP) && p.air <= 0 && !crouch && p.stamina > 10 && !p.jumpHeld) { p.vy = PLAYER.jump; p.air = 0.001; p.stamina -= 8; }
  p.jumpHeld = !!(inp.b & BTN.JUMP);
  if (p.air > 0 || p.vy > 0) { p.air += p.vy * dt; p.vy -= PLAYER.gravity * dt; if (p.air <= 0) { p.air = 0; p.vy = 0; } }
  p.y = level.floorY(p.x, p.z) + p.air;
  p.crouch = crouch; p.sprint = sprint && p.moved > 0.4 * PLAYER.walk * dt;
  if (p.sprint) { p.stamina -= PLAYER.staminaDrain * dt; if (p.stamina <= 0) { p.stamina = 0; p.winded = true; } }
  else p.stamina = Math.min(100, p.stamina + PLAYER.staminaRegen * (p.moved > 0.01 ? 0.7 : 1.3) * dt);
  p.yaw = inp.y; p.pitch = inp.p;
}

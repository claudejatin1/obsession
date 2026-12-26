// What is the player looking at, and what can they do with it?
import { ITEMS } from '../../shared/game-types.js';
import { REELS } from '../../shared/story.js';
import { PLAYER } from '../../shared/constants.js';

export function promptFor(o, st, level) {
  switch (o.type) {
    case 'door': { const d = level.doors[o.door]; return d.locked ? (d.key && st.team[d.key] ? 'Unlock the door' : 'Try the door') : d.isOpen ? 'Close the door' : 'Open the door'; }
    case 'item': return o.prompt ?? `Take the ${ITEMS[o.kind].name}`; case 'reel': return `Take the reel: ${REELS[o.reel].title}`; case 'doc': return o.prompt ?? 'Read'; case 'hide': return 'Hide'; case 'charge': return 'Recharge the flashlight'; case 'projector': return st.projectors.has(o.id) ? 'Stop the projector' : 'Start the projector';
    case 'figure': return o.crowd ? 'Look at them' : st.examined.has(o.id) ? 'Give them a ticket. They are alive' : `Examine the figure in ${o.seat}`; default: return o.prompt ?? 'Use';
  }
}
export function findTarget(level, st, eye, dir, pos) {
  let best = null, bs = 0; for (const o of level.objects) {
    if (o.type === 'figure' && o.crowd) { if (Math.abs(o.x - pos.x) + Math.abs(o.z - pos.z) > 3) continue; } if (!st.active(o)) continue; const reach = (o.r ?? PLAYER.reach) + 0.3, hx = o.x - pos.x, hz = o.z - pos.z; if (Math.abs(hx) > reach || Math.abs(hz) > reach || Math.hypot(hx, hz) > reach) continue;
    const ox = o.x - eye.x, oy = o.y - eye.y, oz = o.z - eye.z, d = Math.hypot(ox, oy, oz) || 0.01, c = (ox * dir.x + oy * dir.y + oz * dir.z) / d, wide = o.type === 'door' ? 0.62 : o.type === 'portal' || o.type === 'hide' ? 0.7 : 0.86; if (c < wide && !(d < 0.75 && c > 0.2)) continue; const s = c * 1.6 - d * 0.16 + (o.type === 'door' ? -0.25 : o.type === 'item' || o.type === 'reel' ? 0.15 : 0); if (s <= bs) continue;
    if (!['door', 'puzzle', 'portal', 'hide'].includes(o.type) && !level.sees(pos.x, pos.z, pos.x + hx * 0.9, pos.z + hz * 0.9, 9)) continue; if (o.type === 'door' && !level.sees(pos.x, pos.z, pos.x + hx * 0.85, pos.z + hz * 0.85, 9)) continue; best = o; bs = s;
  }
  return best;
}

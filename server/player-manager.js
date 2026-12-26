// Who is connected. A Client is one browser; it keeps its identity across a dropped socket.
import { randomBytes } from 'node:crypto';
import { OUTFITS, levelFromXp } from '../shared/constants.js';
import { cleanText } from '../shared/protocol.js';

export class Client {
  constructor(ws, profile, token) { Object.assign(this, { ws, profile, token }); this.id = randomBytes(6).toString('base64url'); this.room = null; this.ready = false; this.ping = 0; this.dirty = false; }
  get connected() { return this.ws?.readyState === 1; }
  send(m) { if (this.connected) this.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); }
  // Snapshots are disposable: a slow connection skips them instead of falling further behind.
  snap(m) { if (this.connected && this.ws.bufferedAmount < 200_000) this.ws.send(JSON.stringify(m)); }
}

export class PlayerManager {
  constructor(store) { this.store = store; this.online = new Map(); } // profile id -> Client
  hello(ws, m) {
    const name = cleanText(m.name, 16) || 'Patron'; let profile = this.store.find(m.token), token = m.token, guest = false;
    const cur = profile && this.online.get(profile.id);
    if (cur && (m.resume || !cur.connected)) { const old = cur.ws; cur.ws = ws; if (old !== ws) { old.replaced = true; old.close(4001, 'replaced'); } this.dress(cur, name, m.outfit); return { client: cur, resumed: true }; }
    if (cur) { profile = null; guest = true; } // the same browser in a second tab plays as somebody new
    if (!profile) ({ token, profile } = this.store.create(name, 'guest'));
    const c = new Client(ws, profile, token); c.guest = guest; this.dress(c, name, m.outfit); this.online.set(profile.id, c); return { client: c, resumed: false };
  }
  dress(c, name, outfit) { const n = cleanText(name, 16); if (n) c.profile.name = n; const o = Object.hasOwn(OUTFITS, outfit) ? OUTFITS[outfit] : null; if (o && levelFromXp(c.profile.xp).level >= o.level) c.profile.outfit = outfit; else if (!Object.hasOwn(OUTFITS, c.profile.outfit)) c.profile.outfit = Object.keys(OUTFITS)[0]; c.dirty = true; }
  forget(c) { this.flush(c); if (this.online.get(c.profile.id) === c) this.online.delete(c.profile.id); }
  flush(c) { if (c.dirty) { c.dirty = false; this.store.save(c.profile); } }
  flushAll() { for (const c of this.online.values()) this.flush(c); }
}

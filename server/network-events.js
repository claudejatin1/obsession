// The WebSocket front door: authentication, rate limits, and routing messages to rooms.
import { WebSocketServer } from 'ws';

const LOBBY_GAP = 120; // ms between joining or opening rooms
export function attachNetwork(http, { players, rooms, origins = [], perIp = 12, trustProxy = false }) {
  const wss = new WebSocketServer({ server: http, maxPayload: 32 * 1024 }), ips = new Map();
  const ipOf = (req) => (trustProxy && String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1).trim()) || req.socket.remoteAddress;
  wss.on('connection', (ws, req) => {
    const ip = ipOf(req), n = (ips.get(ip) ?? 0) + 1; ips.set(ip, n); ws.on('close', () => { const k = ips.get(ip) - 1; k > 0 ? ips.set(ip, k) : ips.delete(ip); }); ws.on('error', () => {});
    if (origins.length && !origins.includes(req.headers.origin)) return ws.close(4003, 'origin'); if (n > perIp) return ws.close(4008, 'too many connections');
    let c = null, tokens = 200, at = Date.now(), lobbyAt = 0; ws.alive = true; const late = setTimeout(() => !c && ws.close(4002, 'hello expected'), 8000);
    ws.on('pong', () => { ws.alive = true; });
    ws.on('message', (raw) => {
      const now = Date.now(); tokens = Math.min(200, tokens + (now - at) * 0.1); at = now; if (--tokens < 0) return ws.close(4008, 'too many messages');
      let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
      try {
        if (!c) { if (m.t !== 'hello') return; clearTimeout(late); const r = players.hello(ws, m); c = r.client; c.send({ t: 'welcome', id: c.id, token: c.token, guest: !!c.guest, room: c.room?.code ?? null, profile: { xp: c.profile.xp } }); if (c.room) c.room.back(c); return; }
        if (c.ws !== ws) return; if (m.t === 'ping') { if (Number.isFinite(m.at)) { c.send({ t: 'pong', at: m.at }); ws.pingAt ??= 0; if (now - ws.pingAt > 4000) { ws.pingAt = now; const s = performance.now(); ws.ping(); ws.once('pong', () => { c.ping = Math.round(performance.now() - s); }); } } return; }
        if (m.t === 'sig') { const to = [...(c.room?.clients ?? [])].find((q) => q.id === m.to); to?.send({ t: 'sig', from: c.id, ...(m.c ? { c: m.c } : { d: m.d }) }); return; }
        if (['host', 'join', 'quick', 'list', 'leave', 'ready', 'config', 'profile', 'start', 'kick'].includes(m.t)) {
          if (['host', 'join', 'quick'].includes(m.t)) { if (now - lobbyAt < LOBBY_GAP) return; lobbyAt = now; } const r = c.room;
          switch (m.t) {
            case 'host': case 'join': case 'quick': if (r) r.leave(c); if (m.name) players.dress(c, m.name, m.outfit); m.t === 'host' ? rooms.create(c, m) : m.t === 'join' ? rooms.join(c, m.code) : rooms.quick(c); break;
            case 'list': c.send({ t: 'listing', rooms: rooms.listing() }); break; case 'leave': r?.leave(c); break; case 'ready': if (r) { c.ready = !!m.v; r.broadcast(); } break; case 'config': r?.configure(c, m); break; case 'profile': players.dress(c, m.name, m.outfit); r?.broadcast(); break; case 'start': r?.start(c); break;
            case 'kick': { const k = r?.host === c && [...r.clients].find((q) => q.id === m.id && q !== c); if (k) { r.banned.add(k.profile.id); r.leave(k, 'The host removed you from the room.'); } break; }
          } return;
        }
        c.room?.session?.handle(c, m);
      } catch (e) { console.error('[message]', m.t, e); }
    });
    // 1000 and 1005 mean the player chose to leave. Anything else is treated as a lost connection.
    ws.on('close', (code) => { clearTimeout(late); if (!c || c.ws !== ws || ws.replaced) return; if (c.room && code !== 1000 && code !== 1005) c.room.dropped(c); else { c.room?.leave(c); players.forget(c); } });
  });
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000); beat.unref(); wss.on('close', () => clearInterval(beat)); return wss;
}

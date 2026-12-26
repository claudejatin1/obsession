// The box office: serves the game files and hosts co-op sessions.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Store } from './persistence.js';
import { PlayerManager } from './player-manager.js';
import { RoomManager } from './room-manager.js';
import { attachNetwork } from './network-events.js';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.LICENSE': 'text/plain' };

export function createServer({ db = 'data/screening.db', origins = [], hold, linger, max, perIp, trustProxy } = {}) {
  const store = new Store(db), players = new PlayerManager(store), rooms = new RoomManager(store, players, Object.fromEntries(Object.entries({ hold, linger, max }).filter(([, v]) => v !== undefined)));
  const server = http.createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p === '/healthz') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ ok: true, rooms: rooms.rooms.size, players: players.online.size })); }
      if (p === '/client' ) { res.writeHead(301, { location: '/client/' }); return res.end(); } if (p.endsWith('/')) p += 'index.html'; const file = normalize(join(ROOT, p)), rel = file.slice(ROOT.length + 1);
      if (!file.startsWith(ROOT + sep) || !(rel === 'index.html' || rel.startsWith('client' + sep) || rel.startsWith('shared' + sep)) || !(await stat(file)).isFile()) throw new Error('not found'); // only the public folders are served
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }); res.end(await readFile(file));
    } catch { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('No such reel.'); }
  });
  const wss = attachNetwork(server, { players, rooms, origins, ...(perIp ? { perIp } : {}), trustProxy });
  return { server, rooms, players, store, async close() { rooms.close(); players.flushAll(); for (const c of wss.clients) { c.replaced = true; c.terminate(); } wss.close(); await new Promise((r) => server.close(r)); store.close(); } };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  if (existsSync(join(ROOT, '.env'))) process.loadEnvFile(join(ROOT, '.env')); const e = process.env, port = Number(e.PORT) || 8080;
  const app = createServer({ db: e.DATABASE_FILE || join(ROOT, 'data', 'screening.db'), origins: (e.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean), max: Number(e.MAX_ROOMS) || undefined, trustProxy: e.TRUST_PROXY === '1' });
  app.store.prune(); app.server.listen(port, () => console.log(`The Final Screening is open on http://localhost:${port}`)); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => app.close().then(() => process.exit(0)));
}

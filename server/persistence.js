// Profiles and co-op campaigns in SQLite, using the driver that ships with Node.
// There are no passwords. A browser holds a random token; the database only holds its SHA-256.
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const hash = (t) => createHash('sha256').update(String(t)).digest('hex');
const blank = () => ({ deaths: 0, runs: 0, endings: {}, ach: [] });

export class Store {
  constructor(file = 'data/screening.db') {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    const db = (this.db = new DatabaseSync(file));
    db.exec(`PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;
      CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL, name TEXT NOT NULL, outfit TEXT NOT NULL, xp INTEGER NOT NULL DEFAULT 0, stats TEXT NOT NULL, seen INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, config TEXT NOT NULL, members TEXT NOT NULL, save TEXT, memory TEXT, updated INTEGER NOT NULL);`);
    this.q = {
      byToken: db.prepare('SELECT * FROM profiles WHERE token_hash = ?'), addProfile: db.prepare('INSERT INTO profiles (id, token_hash, name, outfit, xp, stats, seen) VALUES (?, ?, ?, ?, 0, ?, ?)'),
      saveProfile: db.prepare('UPDATE profiles SET name = ?, outfit = ?, xp = ?, stats = ?, seen = ? WHERE id = ?'), room: db.prepare('SELECT * FROM rooms WHERE code = ?'),
      saveRoom: db.prepare('INSERT INTO rooms (code, config, members, save, memory, updated) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(code) DO UPDATE SET config = excluded.config, members = excluded.members, save = excluded.save, memory = excluded.memory, updated = excluded.updated'),
      dropRoom: db.prepare('DELETE FROM rooms WHERE code = ?'), oldRooms: db.prepare('DELETE FROM rooms WHERE updated < ?'),
    };
  }
  find(token) { if (typeof token !== 'string' || token.length < 20) return null; const r = this.q.byToken.get(hash(token)); return r ? { id: r.id, name: r.name, outfit: r.outfit, xp: r.xp, stats: { ...blank(), ...JSON.parse(r.stats) } } : null; }
  create(name, outfit) { const token = randomBytes(24).toString('base64url'), p = { id: randomBytes(9).toString('base64url'), name, outfit, xp: 0, stats: blank() }; this.q.addProfile.run(p.id, hash(token), name, outfit, JSON.stringify(p.stats), Date.now()); return { token, profile: p }; }
  save(p) { this.q.saveProfile.run(p.name, p.outfit, p.xp, JSON.stringify(p.stats), Date.now(), p.id); }
  room(code) { const r = this.q.room.get(code); return r ? { code: r.code, config: JSON.parse(r.config), members: JSON.parse(r.members), save: r.save && JSON.parse(r.save), memory: r.memory && JSON.parse(r.memory) } : null; }
  saveRoom(code, config, members, save, memory) { this.q.saveRoom.run(code, JSON.stringify(config), JSON.stringify(members), save ? JSON.stringify(save) : null, memory ? JSON.stringify(memory) : null, Date.now()); }
  dropRoom(code) { this.q.dropRoom.run(code); }
  prune(days = 30) { this.q.oldRooms.run(Date.now() - days * 864e5); }
  close() { this.db.close(); }
}

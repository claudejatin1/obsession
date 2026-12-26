// Message names shared by the browser and the server. All messages are JSON objects with a `t` field.
export const C2S = {
  HELLO: 'hello', HOST: 'host', JOIN: 'join', QUICK: 'quick', LIST: 'list', LEAVE: 'leave',
  READY: 'ready', CONFIG: 'config', PROFILE: 'profile', START: 'start', KICK: 'kick',
  INPUT: 'in', USE: 'use', LIGHT: 'light', ITEM: 'item', PUZZLE: 'puz', CHAT: 'chat',
  SIGNAL: 'sig', PING: 'ping', LOADED: 'loaded', MARK: 'mark',
};
export const S2C = {
  WELCOME: 'welcome', LOBBY: 'lobby', LISTING: 'listing', ERROR: 'err', STARTED: 'started',
  WORLD: 'world', SNAP: 'snap', EVENTS: 'ev', PONG: 'pong', SIGNAL: 'sig', LEFT: 'left', PROGRESS: 'progress',
};

const num = (v, lo, hi, d = 0) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

// Clean one untrusted movement input. Everything that comes from a client passes through here.
export function cleanInput(m) {
  return {
    s: num(m.s, 0, 2 ** 40) | 0, f: num(m.f, -1, 1), r: num(m.r, -1, 1),
    y: num(m.y, -1e4, 1e4), p: num(m.p, -1.6, 1.6), b: num(m.b, 0, 15) | 0, dt: num(m.dt, 0, 0.06),
  };
}
export const cleanText = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max);

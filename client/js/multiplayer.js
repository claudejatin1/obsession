// Two ways to reach the same game. LocalLink runs the simulation in this tab; NetLink talks to the Node server.
import { GameSession } from '../../shared/sim/session.js';
import { TICK_RATE, INTERP_DELAY } from '../../shared/constants.js';

export class LocalLink {
  constructor(opts, prof) { this.local = true; this.delay = 0.05; this.paused = false; this.s = new GameSession({ ...opts, mode: 'solo' }); this.id = 'me'; this.s.addPlayer('me', prof); this.acc = 0; this.inbox = []; this.out = (m) => {}; }
  start() { this.out(this.s.world('me')); this.flush(); }
  send(m) { this.s.handle('me', m); if (m.t === 'loaded' || !['in', 'ins'].includes(m.t)) this.flush(); }
  flush() { for (let g = 0; g < 4; g++) { const evs = this.s.drain(); if (!evs.length) return; const list = []; let lvl = false; for (const { to, ev } of evs) { if (to && to !== 'me') continue; if (ev.e === 'level') lvl = true; else list.push(ev); } if (list.length) this.out({ t: 'ev', e: list }); if (lvl) this.out(this.s.world('me')); } }
  tick(dt) { if (this.paused) return; this.acc = Math.min(this.acc + dt, 0.2); const h = 1 / TICK_RATE; let n = 0; while (this.acc >= h) { this.acc -= h; this.s.tick(h); n++; } if (n) { this.flush(); this.out(this.s.snapshot('me')); } }
  close() { this.closed = true; }
}

export class NetLink {
  constructor(url) { this.url = url; this.delay = INTERP_DELAY; this.ping = 0; this.out = () => {}; this.status = () => {}; this.q = []; this.voice = null; }
  connect(hello) {
    this.hello = hello; this.closed = false; return new Promise((res, rej) => {
      let ws; try { ws = new WebSocket(this.url); } catch { return rej(new Error('That server address is not valid.')); } this.ws = ws; const to = setTimeout(() => { ws.close(); rej(new Error('The server did not answer. Free hosts can take a minute to wake up, so try again.')); }, 12000);
      ws.onopen = () => { ws.send(JSON.stringify({ t: 'hello', ...this.hello })); this.beat = setInterval(() => this.raw({ t: 'ping', at: performance.now() }), 2000); };
      ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'pong') { this.ping = Math.round(performance.now() - m.at); return; } if (m.t === 'welcome') { clearTimeout(to); this.id = m.id; this.hello.token = m.token; this.retry = 0; this.status('online'); res(m); } if (m.t === 'sig') { this.voice?.signal(m); return; } this.out(m); };
      ws.onerror = () => { clearTimeout(to); rej(new Error('Could not reach the server.')); }; ws.onclose = () => { clearTimeout(to); clearInterval(this.beat); if (this.closed) return; this.status('lost'); this.reconnect(); };
    });
  }
  // Keep trying for a minute. The server holds our place in the room for longer than that.
  reconnect() { if (this.closed) return; this.retry = (this.retry ?? 0) + 1; if (this.retry > 12) { this.status('gone'); return; } this.timer = setTimeout(() => { this.connect({ ...this.hello, resume: true }).then((m) => this.out({ t: 'resumed', room: m.room })).catch(() => {}); }, Math.min(6000, 600 * this.retry)); }
  raw(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  send(m) { if (m.t === 'in') { this.q.push(m); if (this.q.length >= 2) this.flushInputs(); } else this.raw(m); }
  flushInputs() { if (this.q.length) { this.raw({ t: 'ins', q: this.q }); this.q = []; } }
  tick() {} start() {}
  close() { this.closed = true; clearInterval(this.beat); clearTimeout(this.timer); this.voice?.stop(); this.ws?.close(); }
}

// Optional proximity voice. Peers connect directly with WebRTC; the server only passes the handshake along.
export class Voice {
  constructor(link, audio) { this.link = link; this.audio = audio; this.peers = new Map(); this.talking = false; link.voice = this; }
  async start() { if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser has no microphone access here.'); this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); this.push(false); this.on = true; }
  push(v) { this.talking = v; this.stream?.getAudioTracks().forEach((t) => (t.enabled = v)); }
  peer(id) { let p = this.peers.get(id); if (p) return p; const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }); p = { pc, gain: null }; this.peers.set(id, p); this.stream?.getTracks().forEach((t) => pc.addTrack(t, this.stream)); if (!this.stream) pc.addTransceiver('audio', { direction: 'recvonly' }); pc.onicecandidate = (e) => e.candidate && this.link.raw({ t: 'sig', to: id, c: e.candidate }); pc.ontrack = (e) => { const el = new Audio(); el.srcObject = e.streams[0] ?? new MediaStream([e.track]); el.muted = true; el.play().catch(() => {}); const a = this.audio; if (!a.ctx) return; p.gain = a.ctx.createGain(); a.ctx.createMediaStreamSource(el.srcObject).connect(p.gain).connect(a.bus.voice); }; return p; }
  async sync(ids) { for (const id of ids) if (!this.peers.has(id) && this.link.id < id) { const { pc } = this.peer(id); await pc.setLocalDescription(await pc.createOffer()); this.link.raw({ t: 'sig', to: id, d: pc.localDescription }); } for (const [id, p] of this.peers) if (!ids.includes(id)) { p.pc.close(); this.peers.delete(id); } }
  async signal(m) { try { const { pc } = this.peer(m.from); if (m.d) { await pc.setRemoteDescription(m.d); if (m.d.type === 'offer') { await pc.setLocalDescription(await pc.createAnswer()); this.link.raw({ t: 'sig', to: m.from, d: pc.localDescription }); } } else if (m.c) await pc.addIceCandidate(m.c); } catch (e) { console.warn('voice', e.message); } }
  // Near teammates are clear, far ones fade to nothing.
  distances(map) { for (const [id, p] of this.peers) if (p.gain) { const d = map.get(id) ?? 99; p.gain.gain.value = Math.max(0, 1 - (d - 2) / 20) ** 1.5 || 0; } }
  stop() { this.stream?.getTracks().forEach((t) => t.stop()); for (const p of this.peers.values()) p.pc.close(); this.peers.clear(); this.on = false; }
}

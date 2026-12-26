// The living movie screen. It films the player from impossible places, replays what they did, and shows what has not happened yet.
import * as THREE from 'three';
import { classMaterial } from './objects/kit.js';

export class ScreenSystem {
  constructor(world, renderer, q) {
    this.w = world; this.r = renderer; this.q = q; this.mode = null; this.t = 0; this.next = 0; this.small = new Map(); this.big = []; this.trace = [];
    this.rt = new THREE.WebGLRenderTarget(q.screen, q.screen * 0.42 | 0, { type: THREE.HalfFloatType }); this.cam = new THREE.PerspectiveCamera(48, 1 / 0.42, 0.1, 40);
    this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 216; this.g = this.cv.getContext('2d'); this.ct = new THREE.CanvasTexture(this.cv); this.ct.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.ShaderMaterial({ uniforms: { a: { value: this.rt.texture }, b: { value: this.ct }, live: { value: 0 }, on: { value: 0 }, t: { value: 0 }, tint: { value: new THREE.Color(0xffffff) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D a,b;uniform float live,on,t;uniform vec3 tint;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec2 v=u+vec2(0.,(h(vec2(floor(t*12.)))-.5)*.008);vec3 c=mix(texture2D(b,v).rgb,texture2D(a,v).rgb*2.2,live);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,.12)*vec3(1.04,1.,.9);c+=(h(u*431.+floor(t*24.))-.5)*.13;float s=step(.9985,h(vec2(floor(u.x*300.),floor(t*9.))));c+=s*.35;c*=.86+.14*h(vec2(floor(t*18.),1.));c*=1.-.5*pow(length((u-.5)*vec2(1.5,1.25)),2.5);gl_FragColor=vec4(c*tint*on*1.35+.004,1.);}' });
  }
  addProp(p, parent) {
    const big = p.type === 'bigScreen', s = p.scale ?? 1, w = (big ? 17.6 : 5.2) * s, h = (big ? 7 : 2.9) * s, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat); m.position.set(p.x + Math.sin(p.rot) * 0.03, p.y + (big ? 4.0 : 2.2) * s, p.z + Math.cos(p.rot) * 0.03); m.rotation.y = p.rot; parent.add(m);
    if (big) this.big.push(m); else { const mm = this.mat.clone(); mm.uniforms.b.value = this.ct; mm.uniforms.a.value = this.rt.texture; m.material = mm; this.small.set(p.screen, m); }
  }
  set(mode) { this.mode = mode; this.t = 0; }
  smallOn(id, on) { const m = this.small.get(id); if (m) m.userData.on = on; }
  draw(t) {
    const g = this.g, W = 512, H = 216, cx = W / 2, cy = H / 2, mode = this.mode ?? 'leader'; g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8e2d0'; g.strokeStyle = '#e8e2d0';
    if (mode === 'leader') { const n = 8 - (Math.floor(this.t) % 7), a = (this.t % 1) * Math.PI * 2 - Math.PI / 2; g.fillStyle = '#b8b2a2'; g.fillRect(0, 0, W, H); g.fillStyle = '#8e897b'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 400, -Math.PI / 2, a); g.fill(); g.strokeStyle = '#141414'; g.lineWidth = 3; for (const r of [70, 88]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(0, cy); g.lineTo(W, cy); g.moveTo(cx, 0); g.lineTo(cx, H); g.stroke(); g.fillStyle = '#141414'; g.font = '700 110px Georgia'; g.fillText(n, cx, cy + 6); }
    else if (mode === 'title') { g.font = '700 44px Georgia'; g.fillText('THE FINAL SCREENING', cx, cy - 12); g.font = '16px Georgia'; g.fillText('a film by everyone who is watching', cx, cy + 34); }
    else if (mode === 'message') { g.font = '700 40px Georgia'; g.fillText(this.text ?? '', cx, cy); }
    else if (mode === 'door') { const s = 1 + Math.sin(t) * 0.03; g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, W, H); const q = g.createRadialGradient(cx, cy, 5, cx, cy, 160); q.addColorStop(0, '#fffbe8'); q.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = '#fffef4'; g.fillRect(cx - 32 * s, cy - 70 * s, 64 * s, 160 * s); g.fillStyle = '#0c0c0c'; g.beginPath(); g.ellipse(cx + 4, cy + 2, 6, 7, 0, 0, 7); g.fill(); g.fillRect(cx - 2, cy + 8, 12, 80); }
    else if (mode === 'static') { const im = g.createImageData(W, H); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 190; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
    else if (mode === 'viewer') { g.fillStyle = '#080808'; g.fillRect(0, 0, W, H); const k = Math.min(1, this.t / 16), R = 34 + k * 62; g.save(); g.translate(cx + Math.sin(t * 0.7) * 3, cy + 26 + R * 0.1); g.rotate(0.16 * k); const q = g.createRadialGradient(-R * 0.2, -R * 0.3, R * 0.2, 0, 0, R * 1.35); q.addColorStop(0, '#d8d3c6'); q.addColorStop(0.7, '#8e897c'); q.addColorStop(1, '#25231f'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, R * 0.62, R, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(20,18,16,.55)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * R * 0.24, -R * 0.12, R * 0.13, R * 0.1, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(30,26,24,.4)'; g.beginPath(); g.ellipse(0, R * 0.48, R * 0.2, R * 0.018, 0, 0, 7); g.fill(); g.restore(); g.fillStyle = '#080808'; g.fillRect(cx - R, cy + 26 + R * 1.05, R * 2, 80); }
    this.ct.needsUpdate = true;
  }
  update(dt, t, cam, ctx) {
    this.t += dt; const L = this.w.level.id, lit = L === 'cinema' ? ctx.circuits.screen : L === 'archive' ? ctx.circuits.crimson : true, near = this.big.length && (this.w.visible.has(this.w.level.roomAt(this.big[0].position.x, this.big[0].position.z + 0.5)?.i));
    const u = this.mat.uniforms; u.t.value = t; u.on.value += ((lit ? 1 : 0.0) - u.on.value) * Math.min(1, dt * 3); if (L === 'archive') u.tint.value.set(0xff7060);
    let smallVisible = false; for (const [id, m] of this.small) { const v = m.material.uniforms; v.t.value = t; const on = m.userData.on ? 1 : 0; v.on.value += (on - v.on.value) * Math.min(1, dt * 3); v.live.value = on && Math.sin(t * 0.35 + id.length) > 0.2 ? 1 : 0; smallVisible ||= v.on.value > 0.05; }
    if (!near && !smallVisible) return; const live = ['live', 'future', 'recorded'].includes(this.mode) || (L === 'negative'); u.live.value = live ? 1 : 0; this.next -= dt; if (this.next > 0) return; this.next = 1 / this.q.screenFps;
    if (!live || smallVisible) this.draw(t); if (live || smallVisible) this.film(t, ctx);
  }
  // Render the scene from a camera that should not exist.
  film(t, ctx) {
    const p = ctx.me; if (!p) return; const c = this.cam, k = Math.floor(t / 6) % 3, a = p.yaw, L = this.w.level; const tries = [[3.4, 0.5], [2.6, -0.9], [1.6, 0.2]], [d, o] = tries[k]; let x = p.x + Math.sin(a + o) * d, z = p.z + Math.cos(a + o) * d; if (!L.sees(p.x, p.z, x, z, 9)) { x = p.x + Math.sin(a) * 0.7; z = p.z + Math.cos(a) * 0.7; } const y = L.floorY(p.x, p.z);
    c.position.set(x, y + (k === 1 ? 2.5 : 1.9), z); c.lookAt(p.x, y + 1.2, p.z); c.layers.enable(2); if (this.mode === 'future') c.layers.enable(3); const vis = this.big.map((m) => m.visible); this.big.forEach((m) => (m.visible = false)); for (const m of this.small.values()) m.visible = false; const f = this.w.scene.fog, sh = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false; const old = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(this.w.scene, c); this.r.setRenderTarget(old); this.r.shadowMap.autoUpdate = sh; this.big.forEach((m, i) => (m.visible = vis[i])); for (const m of this.small.values()) m.visible = true; this.w.scene.fog = f;
  }
  dispose() { this.rt.dispose(); this.ct.dispose(); }
}
let stat; export function staticNoise(t) { // television snow, shared by every set
  const m = classMaterial('static'); if (!stat) { const c = document.createElement('canvas'); c.width = 64; c.height = 48; stat = { g: c.getContext('2d'), tx: new THREE.CanvasTexture(c), n: 0 }; stat.tx.magFilter = THREE.NearestFilter; } if (m.map !== stat.tx) { m.map = stat.tx; m.needsUpdate = true; } if (t - stat.n < 0.07) return; stat.n = t; const im = stat.g.createImageData(64, 48); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 170 + 20; im.data[i] = v * 0.8; im.data[i + 1] = v * 0.92; im.data[i + 2] = v; im.data[i + 3] = 255; } stat.g.putImageData(im, 0, 0); stat.tx.needsUpdate = true;
}

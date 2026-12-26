// Local persistence: settings, profile, campaign save and what the cinema remembers about you.
import { levelFromXp } from '../../shared/constants.js';
import { ACHIEVEMENTS } from '../../shared/campaign.js';

const K = { settings: 'tfs.settings', profile: 'tfs.profile', save: 'tfs.save', memory: 'tfs.memory', net: 'tfs.net', touch: 'tfs.touch' };
const get = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) ?? '{}') }; } catch { return { ...d }; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const isTouch = () => new URLSearchParams(location.search).has('touch') || (matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0);

export const DEFAULTS = { quality: 'auto', resolution: 1, fps: 0, brightness: 1, mouse: 1, touch: 1, invert: false, master: 0.8, music: 0.7, ambient: 0.8, effects: 0.9, voice: 1, mic: false, grain: true, shake: true, subtitles: true, hints: true, scares: 'normal' };
export class Store {
  constructor() { this.settings = get(K.settings, DEFAULTS); this.profile = get(K.profile, { name: '', outfit: 'patron', xp: 0, ach: [], stats: { deaths: 0, time: 0, reels: 0, endings: {}, runs: 0 }, chapter: 0, records: {}, token: '' }); this.memory = get(K.memory, { deaths: [], seen: {}, runs: 0 }); this.net = get(K.net, { server: '', room: '', key: '' }); this.touch = get(K.touch, {}); }
  saveSettings() { put(K.settings, this.settings); } saveProfile() { put(K.profile, this.profile); } saveNet() { put(K.net, this.net); } saveTouch() { put(K.touch, this.touch); }
  setMemory(m) { this.memory = m; put(K.memory, m); }
  get campaign() { try { return JSON.parse(localStorage.getItem(K.save)); } catch { return null; } }
  set campaign(d) { if (d) put(K.save, d); else localStorage.removeItem(K.save); }
  addXp(n) { const a = levelFromXp(this.profile.xp).level; this.profile.xp += n; this.saveProfile(); const b = levelFromXp(this.profile.xp).level; return b > a ? b : 0; }
  achieve(id) { if (!ACHIEVEMENTS[id] || this.profile.ach.includes(id)) return false; this.profile.ach.push(id); this.saveProfile(); return true; }
  reachChapter(n) { if (n > this.profile.chapter) { this.profile.chapter = n; this.saveProfile(); } }
}

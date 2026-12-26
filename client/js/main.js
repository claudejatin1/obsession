import { Store, isTouch } from './save-system.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { UI } from './ui.js';
import { Game } from './game.js';

const boot = document.getElementById('boot'), msg = document.getElementById('bootmsg');
const fail = (e) => { console.error(e); boot.classList.remove('off'); msg.textContent = /webgl/i.test(e?.message ?? '') ? 'This browser could not start WebGL. Try updating it, or turn on hardware acceleration.' : `The film broke: ${e?.message ?? e}. Reload to try again.`; };
try {
  const store = new Store(), canvas = document.getElementById('view'), audio = new AudioEngine(store.settings), input = new Input(canvas, store, isTouch()), ui = new UI(document.getElementById('ui'), store, audio);
  const game = new Game(canvas, store, audio, input, ui); ui.attach(game); game.menu(); const q = new URLSearchParams(location.search); q.get('room') ? ui.multi('join') : ui.title();
  for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => audio.unlock(), { passive: true }); document.addEventListener('gesturestart', (e) => e.preventDefault());
  if (q.has('debug')) window.__tfs = { game, ui, store, audio, input };
  requestAnimationFrame(() => requestAnimationFrame(() => { boot.classList.add('off'); }));
} catch (e) { fail(e); }

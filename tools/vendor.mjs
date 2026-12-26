// Copies the exact three.js build the game uses into client/vendor so the site needs no build step and no CDN.
import { copyFileSync, mkdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), n = (p) => new URL('node_modules/three/' + p, root), v = (p) => new URL('client/vendor/' + p, root);
mkdirSync(v('addons/'), { recursive: true });
copyFileSync(n('build/three.module.min.js'), v('three.module.min.js'));
copyFileSync(n('LICENSE'), v('three.LICENSE'));
for (const f of ['utils/BufferGeometryUtils.js', 'objects/Reflector.js']) copyFileSync(n('examples/jsm/' + f), v('addons/' + f.split('/').pop()));
console.log('vendored three.js');

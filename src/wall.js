import { Stage } from './stage.js';
const s = new Stage(document.getElementById('stage'));
wall.on('wall', (v) => s.set(v));
wall.on('pause', (p) => s.pause(p));
wall.on('stats', (d) => s.stats(d));

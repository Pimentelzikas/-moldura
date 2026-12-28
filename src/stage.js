// O "palco": o mesmo código desenha a área de trabalho e a prévia dentro do app.
import { Painter } from './scenes.js';
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const p2 = (n) => String(n).padStart(2, '0');
const WMO = (c) => c === 0 ? 'Céu limpo' : c <= 2 ? 'Poucas nuvens' : c === 3 ? 'Nublado' : c <= 48 ? 'Neblina' : c <= 57 ? 'Garoa' : c <= 67 ? 'Chuva' : c <= 77 ? 'Neve' : c <= 82 ? 'Pancadas de chuva' : c <= 86 ? 'Neve' : 'Tempestade';
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

export class Stage {
  constructor(root) {
    this.root = root; root.classList.add('stage');
    this.v = { widgets: [], settings: { fps: 30, quality: 0.75, volume: 0 } };
    this.paused = false; this.t = 40 + Math.random() * 60; this.st = { cpu: 0, ram: 0 };
    this.box = el('div'); root.append(this.box);
    navigator.getBattery?.().then((b) => { const f = () => { this.bat = [Math.round(b.level * 100), b.charging]; this.widgets(); }; b.onlevelchange = b.onchargingchange = f; f(); });
    this.clock = setInterval(() => this.minute(), 1000);
    this.loop = this.loop.bind(this); this.last = performance.now(); this.raf = requestAnimationFrame(this.loop);
  }
  destroy() { clearInterval(this.clock); cancelAnimationFrame(this.raf); this.root.replaceChildren(); this.painter?.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  set(v) {
    const key = v.wp ? v.wp.id : '';
    this.v = v;
    if (key !== this.key) { this.key = key; this.swap(v.wp); }
    this.place(); this.widgets();
    if (this.media?.tagName === 'VIDEO') { this.media.volume = Math.min(1, v.settings.volume / 100); this.media.muted = !v.settings.volume; }
  }
  swap(wp) {
    const old = this.layer;
    this.painter = null; this.media = null;
    const layer = this.layer = el('div', 'layer');
    if (wp?.type === 'scene') { const c = el('canvas'); this.painter = new Painter(c); this.scene = wp.scene; this.media = c; this.frame(); }
    else if (wp) {
      const src = 'moldura://lib/' + wp.id.slice(2);
      const m = this.media = el(wp.type === 'image' ? 'img' : wp.type === 'video' ? 'video' : 'iframe');
      if (wp.type === 'video') { m.loop = true; m.muted = true; m.autoplay = !this.paused; m.playsInline = true; }
      if (wp.type === 'html') { m.setAttribute('sandbox', 'allow-scripts'); m.style.pointerEvents = 'none'; }
      m.src = src;
    }
    if (this.media) layer.append(this.media);
    this.root.insertBefore(layer, this.box);
    if (old) { this.root.insertBefore(old, this.box); requestAnimationFrame(() => { old.style.opacity = 0; }); setTimeout(() => { old.querySelector('canvas')?.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext(); old.querySelector('video')?.pause(); old.remove(); }, 950); }
  }
  place() {
    if (!this.media) return;
    const p = this.v.pos || { x: 50, y: 50, z: 1, fit: 'cover' }, s = this.media.style;
    s.objectFit = p.fit; s.objectPosition = `${p.x}% ${p.y}%`; s.transformOrigin = `${p.x}% ${p.y}%`; s.transform = p.z > 1 ? `scale(${p.z})` : '';
  }
  pause(p) {
    this.paused = p;
    const m = this.media;
    if (m?.tagName === 'VIDEO') p ? m.pause() : m.play().catch(() => {});
    if (m?.tagName === 'IFRAME') m.style.display = p ? 'none' : '';
  }
  frame() {
    const q = this.v.settings.quality, w = Math.max(2, Math.round(this.root.clientWidth * devicePixelRatio * q)), h = Math.max(2, Math.round(this.root.clientHeight * devicePixelRatio * q));
    this.painter.draw(this.scene, this.t, w, h);
  }
  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = now - this.last;
    if (dt < 1000 / this.v.settings.fps - 2) return;
    this.last = now;
    if (this.paused || !this.painter) return;
    this.t += Math.min(dt, 100) / 1000;
    this.frame();
  }
  stats(d) { this.st = d; this.box.querySelectorAll('.sis').forEach((e) => this.fillStats(e)); }
  fillStats(e) { ['cpu', 'ram'].forEach((k) => { e.querySelector('.' + k).style.setProperty('--v', this.st[k]); e.querySelector('.n' + k).textContent = Math.round(this.st[k] * 100) + '%'; }); }
  minute() { const m = new Date().getMinutes(); if (m !== this.min) this.widgets(true); }
  widgets(force) {
    const sig = JSON.stringify([this.v.widgets, this.v.weather, this.v.music, this.bat]);
    if (!force && sig === this.sig) return;
    this.sig = sig; this.min = new Date().getMinutes();
    this.box.replaceChildren(...this.v.widgets.map((w) => {
      const e = el('div', `wg ${w.tone}${w.plate ? ' plate' : ''}`);
      e.dataset.id = w.id; e.style.left = w.x + '%'; e.style.top = w.y + '%'; e.style.setProperty('--s', w.s);
      this.body(e, w); return e;
    }));
  }
  body(e, w) {
    const d = new Date(), f = (o) => d.toLocaleDateString('pt-BR', o);
    if (w.type === 'relogio') e.append(el('div', 'hora', `${p2(d.getHours())}:${p2(d.getMinutes())}`));
    else if (w.type === 'data') e.append(el('div', 'dia', cap(f({ weekday: 'long' }))), el('div', 'sub', f({ day: 'numeric', month: 'long' })));
    else if (w.type === 'saudacao') { const x = d.getHours(); e.append(el('div', 'dia', x < 5 ? 'Boa madrugada' : x < 12 ? 'Bom dia' : x < 18 ? 'Boa tarde' : 'Boa noite'), el('div', 'sub', w.text || cap(f({ weekday: 'long', day: 'numeric', month: 'long' })))); }
    else if (w.type === 'musica') { const k = this.v.music; e.append(el('div', 'mus', k?.title || 'Nada tocando'), el('div', 'sub', k?.title ? k.artist || (k.playing ? 'Tocando agora' : 'Pausado') : 'Dê play no Spotify, YouTube ou outro player')); }
    else if (w.type === 'bateria') { const [n, c] = this.bat || [100, true]; const b = el('div', 'bat'); const i = el('i'); i.style.setProperty('--v', n / 100); b.append(i, el('b', '', n + '%')); e.append(b, el('div', 'sub', c ? 'Na tomada' : 'Na bateria')); }
    else if (w.type === 'calendario') {
      e.append(el('div', 'mes', cap(f({ month: 'long' }))));
      const t = el('table', 'cal'), head = el('tr'); 'DSTQQSS'.split('').forEach((x) => head.append(el('th', '', x))); t.append(head);
      const n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); let c = new Date(d.getFullYear(), d.getMonth(), 1).getDay(), r = el('tr');
      for (let i = 0; i < c; i++) r.append(el('td'));
      for (let i = 1; i <= n; i++) { const td = el('td', i === d.getDate() ? 'hj' : ''); td.append(el('span', '', i)); r.append(td); if (++c % 7 === 0) { t.append(r); r = el('tr'); } }
      if (r.children.length) t.append(r); e.append(t);
    } else if (w.type === 'nota') e.append(el('div', 'nota', w.text || 'Escreva sua nota'));
    else if (w.type === 'clima') {
      const k = this.v.weather;
      e.append(el('div', 'tmp', k ? k.temp + '°' : '--°'), el('div', 'sub', k ? `${WMO(k.code)} em ${k.city}` : 'Escolha a cidade em Ajustes'));
      if (k) e.append(el('div', 'sub', `Máx. ${k.max}°, mín. ${k.min}°`));
    } else if (w.type === 'sistema') {
      const s = el('div', 'sis'); s.append(el('b', '', 'CPU'), el('i', 'cpu'), el('span', 'ncpu'), el('b', '', 'Memória'), el('i', 'ram'), el('span', 'nram')); e.append(s); this.fillStats(s);
    }
  }
}

// O "palco": o mesmo código desenha a área de trabalho e a prévia dentro do app.
import { Painter } from './scenes.js';
import { Effects } from './effects.js';
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const p2 = (n) => String(n).padStart(2, '0');
const WMO = (c) => c === 0 ? 'Céu limpo' : c <= 2 ? 'Poucas nuvens' : c === 3 ? 'Nublado' : c <= 48 ? 'Neblina' : c <= 57 ? 'Garoa' : c <= 67 ? 'Chuva' : c <= 77 ? 'Neve' : c <= 82 ? 'Pancadas de chuva' : c <= 86 ? 'Neve' : 'Tempestade';
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const svgEl = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

// "são dez e vinte": a hora por extenso
const UN = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta'];
const num = (n) => n < 20 ? UN[n] : DEZ[n / 10 | 0] + (n % 10 ? ' e ' + UN[n % 10] : '');
export function porExtenso(h, m) {
  const special = h === 0 ? 'meia-noite' : h === 12 ? 'meio-dia' : null;
  const h12 = h % 12;
  const hora = special || (h12 === 1 ? 'uma' : h12 === 2 ? 'duas' : num(h12));
  const verbo = h === 12 || h === 0 || h12 === 1 ? 'é' : 'são';
  const resto = m === 0 ? (special ? 'em ponto' : h12 === 1 ? 'hora' : 'horas') : m === 30 ? 'e meia' : 'e ' + num(m);
  return [verbo, hora, resto];
}
export function diasAte(data, hoje = new Date()) {
  const [a, m, d] = data.split('-').map(Number);
  return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) / 864e5);
}

// filtros de imagem em CSS (também usados nas miniaturas dos presets)
export function filterCss(f, height) {
  if (!f) return '';
  const blur = (f.blur || 0) * (height || 1080) / 1080, parts = [];
  if (f.brilho != null && f.brilho !== 1) parts.push(`brightness(${f.brilho})`);
  if (f.sat != null && f.sat !== 1) parts.push(`saturate(${f.sat})`);
  if (blur) parts.push(`blur(${blur}px)`);
  return parts.join(' ');
}

export class Stage {
  constructor(root, opts = {}) {
    this.root = root; root.classList.add('stage');
    this.preview = !!opts.preview; // prévia dentro do app: barras de som de mentirinha
    this.v = { widgets: [], settings: { fps: 30, quality: 0.75, volume: 0 } };
    this.paused = false; this.t = 40 + Math.random() * 60; this.st = { cpu: 0, ram: 0 };
    this.vin = el('div', 'vin'); this.box = el('div'); root.append(this.vin, this.box);
    this.fx = null; this.analyser = null;
    navigator.getBattery?.().then((b) => { const f = () => { this.bat = [Math.round(b.level * 100), b.charging]; this.widgets(); }; b.onlevelchange = b.onchargingchange = f; f(); });
    this.clock = setInterval(() => this.second(), 1000);
    this.loop = this.loop.bind(this); this.last = performance.now(); this.raf = requestAnimationFrame(this.loop);
  }
  destroy() { clearInterval(this.clock); cancelAnimationFrame(this.raf); this.fx?.destroy(); this.root.replaceChildren(); this.painter?.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  set(v) {
    const key = v.wp ? v.wp.id : '';
    this.v = v;
    if (key !== this.key) { this.key = key; this.swap(v.wp); }
    this.place(); this.look(); this.widgets();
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
    this.root.insertBefore(layer, this.vin);
    if (old) { this.root.insertBefore(old, layer.nextSibling); requestAnimationFrame(() => { old.style.opacity = 0; }); setTimeout(() => { old.querySelector('canvas')?.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext(); old.querySelector('video')?.pause(); old.remove(); }, 950); }
  }
  place() {
    if (!this.media) return;
    const p = this.v.pos || { x: 50, y: 50, z: 1, fit: 'cover' }, s = this.media.style;
    s.objectFit = p.fit; s.objectPosition = `${p.x}% ${p.y}%`; s.transformOrigin = `${p.x}% ${p.y}%`; s.transform = p.z > 1 ? `scale(${p.z})` : '';
  }
  // filtros (brilho, cor, desfoque, vinheta) e efeito animado por cima
  look() {
    const f = this.v.fx || {}, l = this.layer;
    if (l) {
      l.style.filter = filterCss(f, this.root.clientHeight);
      l.style.scale = f.blur ? '1.06' : ''; // esconde a borda transparente do desfoque
      l.classList.toggle('respirar', f.efeito === 'respirar');
    }
    this.vin.style.opacity = f.vinheta || 0;
    const kind = f.efeito && f.efeito !== 'respirar' ? f.efeito : '';
    if ((this.fx?.kind || '') !== kind) {
      this.fx?.destroy(); this.fx = null;
      if (kind) { this.fx = new Effects(kind); this.root.insertBefore(this.fx.canvas, this.box); }
    }
  }
  pause(p) {
    this.paused = p;
    this.root.classList.toggle('parado', p);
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
    if (this.paused) return;
    this.t += Math.min(dt, 100) / 1000;
    if (this.painter) this.frame();
    this.fx?.draw(Math.min(dt, 100) / 1000, this.root.clientWidth, this.root.clientHeight);
    for (const c of this.box.querySelectorAll('canvas.viz')) this.drawViz(c);
  }
  drawViz(c) {
    const n = 48, w = Math.max(2, Math.round(c.clientWidth * devicePixelRatio)), h = Math.max(2, Math.round(c.clientHeight * devicePixelRatio));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const x = c.getContext('2d'); x.clearRect(0, 0, w, h);
    let data = null;
    if (this.analyser) { data = this.buf ||= new Uint8Array(this.analyser.frequencyBinCount); this.analyser.getByteFrequencyData(data); }
    this.lv ||= new Float32Array(n);
    x.fillStyle = getComputedStyle(c).color;
    const bw = w / (n * 1.6);
    for (let i = 0; i < n; i++) {
      // metade espelhada: graves no meio, agudos nas pontas
      const k = Math.abs(i - (n - 1) / 2) / (n / 2);
      const target = data ? (data[Math.floor(k ** 1.4 * data.length * 0.7)] / 255) ** 1.6
        : this.preview ? (0.25 + 0.55 * Math.abs(Math.sin(i * 0.53 + this.t * 2.1) * Math.sin(i * 0.17 - this.t * 1.3))) * (1 - k * 0.5) : 0;
      this.lv[i] += (target - this.lv[i]) * (target > this.lv[i] ? 0.5 : 0.18);
      const bh = Math.max(bw, this.lv[i] * h);
      x.beginPath(); x.roundRect(i * (w / n) + (w / n - bw) / 2, h - bh, bw, bh, bw / 2); x.fill();
    }
  }
  stats(d) { this.st = d; this.box.querySelectorAll('.sis').forEach((e) => this.fillStats(e)); }
  fillStats(e) { ['cpu', 'ram'].forEach((k) => { e.querySelector('.' + k).style.setProperty('--v', this.st[k]); e.querySelector('.n' + k).textContent = Math.round(this.st[k] * 100) + '%'; }); }
  second() {
    if (new Date().getMinutes() !== this.min) return this.widgets(true);
    this.box.querySelectorAll('[data-vivo]').forEach((e) => this.live(e));
  }
  widgets(force) {
    const sig = JSON.stringify([this.v.widgets, this.v.weather, this.v.music, this.bat]);
    if (!force && sig === this.sig) return;
    this.sig = sig; this.min = new Date().getMinutes();
    this.box.replaceChildren(...this.v.widgets.map((w) => {
      const e = el('div', `wg ${w.tone} a-${w.a || 'centro'} f-${w.f || 'padrao'}${w.plate ? ' plate' : ''}`);
      e.dataset.id = w.id; e.style.left = w.x + '%'; e.style.top = w.y + '%'; e.style.setProperty('--s', w.s);
      if (w.color) e.style.color = w.color;
      this.body(e, w); return e;
    }));
    this.box.querySelectorAll('[data-vivo]').forEach((e) => this.live(e));
  }
  // partes que mudam a cada segundo (segundos e ponteiros)
  live(e) {
    const d = new Date();
    if (e.dataset.vivo === 'seg') e.textContent = p2(d.getSeconds());
    else if (e.dataset.vivo === 'ponteiros') {
      const s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
      e.querySelector('.ph').setAttribute('transform', `rotate(${h * 30} 100 100)`);
      e.querySelector('.pm').setAttribute('transform', `rotate(${m * 6} 100 100)`);
      e.querySelector('.ps')?.setAttribute('transform', `rotate(${s * 6} 100 100)`);
    }
  }
  relogio(e, w) {
    const d = new Date(), H = d.getHours();
    const hh = w.h12 ? String(H % 12 || 12) : p2(H), mm = p2(d.getMinutes()), ap = H < 12 ? 'am' : 'pm';
    const extras = () => { const x = el('span', 'mini'); if (w.sec) { const s = el('i'); s.dataset.vivo = 'seg'; x.append(s); } if (w.h12) x.append(el('i', '', ap)); return w.sec || w.h12 ? x : ''; };
    if (w.v === 'empilhado') { e.append(el('div', 'pilha', hh.padStart(2, '0')), el('div', 'pilha m', mm), extras()); }
    else if (w.v === 'extenso') { const [v, hora, resto] = porExtenso(H, d.getMinutes()); e.append(el('div', 'ext-v', v), el('div', 'ext-h', hora), el('div', 'ext-m', resto)); }
    else if (w.v === 'flip') { const b = el('div', 'flip'); b.append(el('div', 'carta', hh.padStart(2, '0')), el('div', 'carta', mm)); e.append(b, extras()); }
    else if (w.v === 'analogico') {
      const s = svgEl('svg', { viewBox: '0 0 200 200', class: 'mostrador', 'data-vivo': 'ponteiros' });
      for (let i = 0; i < 12; i++) s.append(svgEl('line', { x1: 100, y1: 8, x2: 100, y2: i % 3 ? 15 : 24, class: i % 3 ? 'tq' : 'tq forte', transform: `rotate(${i * 30} 100 100)` }));
      s.append(svgEl('line', { x1: 100, y1: 108, x2: 100, y2: 52, class: 'ph' }), svgEl('line', { x1: 100, y1: 112, x2: 100, y2: 22, class: 'pm' }));
      if (w.sec) s.append(svgEl('line', { x1: 100, y1: 122, x2: 100, y2: 18, class: 'ps' }));
      s.append(svgEl('circle', { cx: 100, cy: 100, r: 4.5, class: 'eixo' }));
      e.append(s);
    } else { const h = el('div', 'hora', `${hh}:${mm}`); h.append(extras()); e.append(h); }
  }
  body(e, w) {
    const d = new Date(), f = (o) => d.toLocaleDateString('pt-BR', o);
    if (w.type === 'relogio') this.relogio(e, w);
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
    } else if (w.type === 'contagem') {
      if (!w.d) e.append(el('div', 'dia', '--'), el('div', 'sub', 'Escolha a data'));
      else {
        const n = diasAte(w.d), alvo = w.text || 'o grande dia';
        if (n === 0) e.append(el('div', 'dia', 'É hoje'), el('div', 'sub', cap(alvo)));
        else e.append(el('div', 'tmp', String(Math.abs(n))), el('div', 'sub', `${Math.abs(n) === 1 ? 'dia' : 'dias'} ${n > 0 ? 'para' : 'desde'} ${alvo}`));
      }
    } else if (w.type === 'tarefas') {
      e.append(el('div', 'mes', 'Hoje'));
      const l = el('ul', 'tarefas'), items = (w.text || 'Escreva uma tarefa por linha').split('\n').filter((x) => x.trim()).slice(0, 8);
      l.append(...items.map((t) => { const feito = /^x\s+/i.test(t); return el('li', feito ? 'feito' : '', t.replace(/^x\s+/i, '')); }));
      e.append(l);
    } else if (w.type === 'frase') e.append(el('div', 'frase', w.text || 'Escreva sua frase'));
    else if (w.type === 'ano') {
      const a = d.getFullYear(), ini = new Date(a, 0, 1), fim = new Date(a + 1, 0, 1), pct = Math.floor(((d - ini) / (fim - ini)) * 100);
      const bar = el('div', 'barra-ano'); bar.style.setProperty('--v', pct / 100);
      e.append(el('div', 'tmp', pct + '%'), el('div', 'sub', `de ${a} já passou`), bar);
    } else if (w.type === 'audio') e.append(el('canvas', 'viz'));
  }
}

const box = document.getElementById('d');
const P = { apps: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', dado: 'M4 7h3c5 0 5 10 10 10h3M17 4l3 3-3 3M17 14l3 3-3 3M4 17h3c1.5 0 2.5-.9 3.3-2.1M13.7 9.1C14.5 7.9 15.5 7 17 7h3', prev: 'M18 6v12l-9-6zM6 6v12', next: 'M6 6v12l9-6zM18 6v12', play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14' };
const svg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', P[d]); s.append(p); return s; };
const btn = (cls, label, kid, fn) => { const b = document.createElement('button'); b.className = cls; b.title = label; b.setAttribute('aria-label', label); b.append(kid); b.onclick = fn; return b; };
const div = (c, t) => { const e = document.createElement('div'); e.className = c; if (t != null) e.textContent = t; return e; };
const time = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
let clock;
dock.on('dock', (v) => {
  box.className = v.style;
  const kids = [btn('a', 'Todos os apps', svg('apps'), () => dock.call('menu')), ...v.items.map((i) => { let k; if (i.icon) { k = new Image(); k.src = i.icon; k.alt = ''; } else k = div('lt', i.name[0]?.toUpperCase()); return btn('a', i.name, k, () => dock.call('open', i.id)); }), btn('a', 'Sortear wallpaper', svg('dado'), () => dock.call('shuffle')), div('sep')];
  if (v.music.title) { const m = div('mu'); m.append(div('', v.music.title), div('', v.music.artist)); kids.push(m, btn('k', 'Anterior', svg('prev'), () => dock.call('media', 'anterior')), btn('k', v.music.playing ? 'Pausar' : 'Tocar', svg(v.music.playing ? 'pause' : 'play'), () => dock.call('media', 'tocar')), btn('k', 'Próxima', svg('next'), () => dock.call('media', 'proxima'))); }
  kids.push(clock = div('h', time())); box.replaceChildren(...kids);
});
setInterval(() => { if (clock) clock.textContent = time(); }, 1000);

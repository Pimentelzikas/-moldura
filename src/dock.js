const box = document.getElementById('d');
const P = {
  apps: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', dado: 'M4 7h3c5 0 5 10 10 10h3M17 4l3 3-3 3M17 14l3 3-3 3M4 17h3c1.5 0 2.5-.9 3.3-2.1M13.7 9.1C14.5 7.9 15.5 7 17 7h3',
  prev: 'M18 6v12l-9-6zM6 6v12', next: 'M6 6v12l9-6zM18 6v12', play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14',
  vol: 'M5 10v4h3l5 4V6L8 10zM17 9a4 4 0 0 1 0 6',
};
const svg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', P[d]); s.append(p); return s; };
const btn = (cls, label, kid, fn) => { const b = document.createElement('button'); b.className = cls; b.title = label; b.setAttribute('aria-label', label); b.append(kid); b.onclick = fn; return b; };
const div = (c, t) => { const e = document.createElement('div'); e.className = c; if (t != null) e.textContent = t; return e; };
const time = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const day = () => new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).replaceAll('.', '');
const icon = (src, name) => { if (src) { const k = new Image(); k.src = src; k.alt = ''; return k; } return div('lt', (name || '?')[0].toUpperCase()); };
let clock, date, mode;

const appBtns = (v) => v.items.map((i) => btn('a', i.name, icon(i.icon, i.name), () => dock.call('open', i.id)));
const media = (v) => {
  if (!v.music?.title) return [];
  const m = div('mu'); m.append(div('', v.music.title), div('', v.music.artist));
  return [m, btn('k', 'Anterior', svg('prev'), () => dock.call('media', 'anterior')), btn('k', v.music.playing ? 'Pausar' : 'Tocar', svg(v.music.playing ? 'pause' : 'play'), () => dock.call('media', 'tocar')), btn('k', 'Próxima', svg('next'), () => dock.call('media', 'proxima'))];
};

function floating(v) {
  return [btn('a', 'Todos os apps', svg('apps'), () => dock.call('menu')), ...appBtns(v), btn('a', 'Sortear wallpaper', svg('dado'), () => dock.call('shuffle')), div('sep'), ...media(v), (clock = div('h', time()))];
}

function bar(v) {
  const left = div('z'), mid = div('z wins'), right = div('z right');
  left.append(btn('a', 'Todos os apps', svg('apps'), () => dock.call('menu')), ...appBtns(v));
  mid.append(...v.windows.map((w) => {
    const b = btn('w' + (w.active ? ' on' : ''), w.title, icon(w.icon, w.name), () => dock.call('activate', w.h));
    b.append(div('', w.title)); return b;
  }));
  if (v.show.musica) right.append(...media(v));
  if (v.show.sistema && v.stats) right.append(div('st', `CPU ${Math.round(v.stats.cpu * 100)}% · RAM ${Math.round(v.stats.ram * 100)}%`));
  if (v.show.clima && v.weather) right.append(div('st', `${v.weather.temp}° ${v.weather.city}`));
  if (v.show.volume) {
    const s = btn('k', 'Volume: role a roda do mouse, clique para silenciar', svg('vol'), () => dock.call('media', 'mudo'));
    s.onwheel = (e) => dock.call('media', e.deltaY < 0 ? 'mais' : 'menos');
    right.append(s);
  }
  const when = div('when');
  clock = div('h', time()); when.append(clock);
  if (v.show.data) { date = div('dt', day()); when.append(date); }
  right.append(when);
  return [left, mid, right];
}

dock.on('dock', (v) => {
  mode = v.mode; date = null;
  document.body.className = v.mode === 'barra' ? 'barra ' + v.pos : 'bar ' + v.pos;
  box.className = v.style;
  const scroll = box.querySelector('.wins')?.scrollLeft || 0;
  box.replaceChildren(...(v.mode === 'barra' ? bar(v) : floating(v)));
  const w = box.querySelector('.wins'); if (w) { w.scrollLeft = scroll; w.onwheel = (e) => { w.scrollLeft += e.deltaY; }; }
});
setInterval(() => { if (clock) clock.textContent = time(); if (date) date.textContent = day(); }, 1000);

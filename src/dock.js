import { groupApps, nextWindow } from './group.js';
const box = document.getElementById('d');
const P = {
  apps: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', dado: 'M4 7h3c5 0 5 10 10 10h3M17 4l3 3-3 3M17 14l3 3-3 3M4 17h3c1.5 0 2.5-.9 3.3-2.1M13.7 9.1C14.5 7.9 15.5 7 17 7h3',
  prev: 'M18 6v12l-9-6zM6 6v12', next: 'M6 6v12l9-6zM18 6v12', play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14',
  vol: 'M5 10v4h3l5 4V6L8 10zM17 9a4 4 0 0 1 0 6', fundo: 'M6 15l6-6 6 6', nota: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
};
const svg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', P[d]); s.append(p); return s; };
const div = (c, ...kids) => { const e = document.createElement('div'); e.className = c; e.append(...kids.filter((k) => k != null && k !== false)); return e; };
const btn = (cls, label, fn, ...kids) => { const b = document.createElement('button'); b.className = cls; b.title = label; b.setAttribute('aria-label', label); b.append(...kids); b.onclick = fn; return b; };
const img = (src, cls = '') => { const k = new Image(); k.src = src; k.alt = ''; k.className = cls; k.draggable = false; return k; };
const time = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const day = () => new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).replaceAll('.', '');
// sem ícone próprio: a inicial num quadrado com cor que sai do nome
const icon = (src, name) => {
  if (src) return img(src);
  const t = div('lt', (name || '?')[0].toUpperCase());
  t.style.setProperty('--h', [...String(name)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7));
  return t;
};
let clock, date;

// um botão por programa: abre se estiver fechado, alterna entre as janelas se estiver aberto
function appBtn(g, names) {
  const active = g.wins.some((w) => w.active);
  const label = g.wins.length ? g.wins.map((w) => w.title).join('\n') : g.name;
  const b = btn('a' + (g.wins.length ? ' run' : '') + (active ? ' on' : '') + (g.wins.length > 1 ? ' multi' : ''), label,
    (e) => (g.wins.length && !(e.shiftKey && g.id) ? dock.call('activate', nextWindow(g.wins).h) : dock.call('open', g.id)),
    icon(g.icon, g.name), div('dot'));
  if (g.id) b.onauxclick = (e) => { if (e.button === 1) dock.call('open', g.id); }; // botão do meio: abre outra
  if (names && g.wins.length) { b.classList.add('named'); b.append(div('tt', (g.wins.find((w) => w.active) || g.wins[0]).title)); }
  return b;
}
const start = () => btn('a start', 'Todos os apps (Ctrl + Alt + Espaço)', () => dock.call('menu'), img('marca.svg'));

function media(v) {
  if (!v.music?.title) return null;
  const k = (label, i, key) => btn('k', label, () => dock.call('media', key), svg(i));
  return div('player', div('cover', svg('nota')), div('mu', div('', v.music.title), div('', v.music.artist)),
    k('Anterior', 'prev', 'anterior'), k(v.music.playing ? 'Pausar' : 'Tocar', v.music.playing ? 'pause' : 'play', 'tocar'), k('Próxima', 'next', 'proxima'));
}

function floating(v) {
  const apps = groupApps(v.items, []).map((g) => appBtn(g));
  clock = div('h', time());
  return [start(), ...apps, btn('a', 'Sortear wallpaper', () => dock.call('shuffle'), svg('dado')), div('sep'), media(v), clock].filter(Boolean);
}

function bar(v) {
  const show = v.show;
  const left = div('z left', show.clima && v.weather && div('chip', div('temp', `${v.weather.temp}°`), div('place', v.weather.city)),
    show.sistema && v.stats && div('chip st', `CPU ${Math.round(v.stats.cpu * 100)}%  ·  RAM ${Math.round(v.stats.ram * 100)}%`));
  const groups = groupApps(v.items, v.windows);
  const mid = div('z mid', start(), div('wins', ...groups.map((g) => appBtn(g, show.nomes))));
  clock = div('h', time());
  date = show.data ? div('dt', day()) : null;
  let vol = null;
  if (show.volume) {
    vol = btn('k', 'Som, Wi-Fi e bateria (role a roda para o volume)', () => dock.call('pop', 'som'), svg('vol'));
    vol.onwheel = (e) => dock.call('media', e.deltaY < 0 ? 'mais' : 'menos');
  }
  const right = div('z right', show.musica && media(v),
    div('tray', btn('k', 'Apps em segundo plano', (e) => { const r = e.currentTarget.getBoundingClientRect(); dock.call('pop', 'fundo', r.left + r.width / 2); }, svg('fundo')), vol),
    btn('when', 'Calendário e notificações', () => dock.call('pop', 'data'), clock, date || ''));
  return [left, mid, right];
}

dock.on('dock', (v) => {
  date = null;
  document.body.className = v.mode === 'barra' ? 'barra ' + v.pos : 'bar ' + v.pos;
  box.className = v.style;
  const scroll = box.querySelector('.wins')?.scrollLeft || 0;
  box.replaceChildren(...(v.mode === 'barra' ? bar(v) : floating(v)));
  const w = box.querySelector('.wins'); if (w) { w.scrollLeft = scroll; w.onwheel = (e) => { w.scrollLeft += e.deltaY; }; }
});
setInterval(() => { if (clock) clock.textContent = time(); if (date) date.textContent = day(); }, 1000);

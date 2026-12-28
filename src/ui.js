import { SCENES, CATS, Painter, scene } from './scenes.js';
import { Stage } from './stage.js';
const $ = (s, r = document) => r.querySelector(s);
const call = (...a) => moldura.call(...a);
let S, view = 'galeria', cat = 'Tudo', q = '', mon = null, sel = null, stage = null, drag = null;

function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false));
  return e;
}
const ICONS = { heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z', more: 'M5 12h.01M12 12h.01M19 12h.01' };
const icon = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', ICONS[n]); if (n === 'more') p.setAttribute('stroke-width', '3'); s.append(p); return s; };
let tt; const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600); };

const KIND = { image: 'Imagem', video: 'Vídeo', html: 'HTML' };
const items = () => [...S.library.map((x) => ({ ...x, cat: 'Meus', kind: /\.gif$/i.test(x.file) ? 'GIF' : KIND[x.type] })), ...SCENES.map((s) => ({ id: 's:' + s.id, title: s.title, cat: s.cat, kind: s.cat, scene: s.id }))];
const titleOf = (id) => id?.startsWith('s:') ? scene(id.slice(2))?.title : S.library.find((x) => x.id === id)?.title;
const wpOf = (id) => !id ? null : id.startsWith('s:') ? { id, type: 'scene', scene: id.slice(2) } : { id, type: S.library.find((x) => x.id === id)?.type };
const viewOf = (key) => ({ wp: wpOf(S.monitors[key]?.wp), pos: S.monitors[key]?.pos, widgets: S.widgets[key] || [], weather: S.weather, music: S.music, settings: { fps: 30, quality: 0.8, volume: 0 } });
const curMon = () => S.displays.find((d) => d.key === mon) || S.displays.find((d) => d.primary) || S.displays[0];

// miniaturas: um só contexto WebGL pinta todas
const paint = new Painter(document.createElement('canvas'));
const thumbs = new Map();
function sceneThumb(id) {
  if (!thumbs.has(id)) { paint.draw(id, 48, 640, 360); const c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(paint.canvas, 0, 0); thumbs.set(id, c); }
  const c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(thumbs.get(id), 0, 0); return c;
}
function hoverPlay(btn, cv, id) {
  let raf, t = 48, last;
  const go = (n) => { t += last ? Math.min(100, n - last) / 1000 : 0; last = n; paint.draw(id, t, 640, 360); cv.getContext('2d').drawImage(paint.canvas, 0, 0); raf = btn.isConnected ? requestAnimationFrame(go) : 0; };
  btn.addEventListener('pointerenter', () => { last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(go); });
  btn.addEventListener('pointerleave', () => cancelAnimationFrame(raf));
}
const busy = new Set();
async function makeThumb(it) {
  if (it.thumb || busy.has(it.id) || it.type === 'html') return;
  busy.add(it.id);
  try {
    const src = 'moldura://lib/' + it.id.slice(2);
    const m = document.createElement(it.type === 'video' ? 'video' : 'img'); m.crossOrigin = 'anonymous';
    await new Promise((ok, no) => {
      setTimeout(() => no(new Error('tempo')), 15000); m.onerror = no;
      if (it.type === 'video') { m.muted = true; m.preload = 'auto'; m.onloadeddata = () => { m.onseeked = ok; m.currentTime = Math.min(1, (m.duration || 2) / 2); }; } else m.onload = ok;
      m.src = src;
    });
    const w = m.videoWidth || m.naturalWidth, hh = m.videoHeight || m.naturalHeight, k = Math.max(640 / w, 360 / hh);
    const c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(m, (640 - w * k) / 2, (360 - hh * k) / 2, w * k, hh * k);
    await call('thumb', it.id, c.toDataURL('image/jpeg', 0.85));
  } catch { toast(`Não consegui abrir "${it.title}". O formato pode não ter suporte.`); }
}

async function doApply(id) {
  const many = S.displays.length > 1;
  if (!many) { await call('apply', id, S.displays[0].key); return toast(`${titleOf(id)} está na sua tela.`); }
  const go = async (k) => { $('#dlg').close(); await call('apply', id, k); toast(`${titleOf(id)} está na sua tela.`); };
  ask('Em qual tela?', null, [h('button', { class: 'btn pri', onclick: () => go('todos') }, 'Todas'), ...S.displays.map((d) => h('button', { class: 'btn', onclick: () => go(d.key) }, `Tela ${d.n}`))]);
}
function ask(title, body, btns) { const d = $('#dlg'); d.replaceChildren(h('h3', {}, title), body || '', h('div', { class: 'row' }, btns)); d.showModal(); }
const closeDlg = () => $('#dlg').close();
function more(it) {
  const inp = h('input', { type: 'text', value: it.title, maxlength: 80, 'aria-label': 'Nome', style: 'width:100%;margin-top:10px' });
  ask('Editar wallpaper', inp, [
    h('button', { class: 'btn pri', onclick: () => { call('rename', it.id, inp.value); closeDlg(); } }, 'Salvar nome'),
    h('button', { class: 'btn', onclick: () => ask(`Remover "${it.title}"?`, h('p', {}, 'Sai da Moldura. O arquivo original no seu computador continua onde está.'), [h('button', { class: 'btn pri', onclick: () => { call('remove', it.id); closeDlg(); } }, 'Remover'), h('button', { class: 'btn', onclick: closeDlg }, 'Cancelar')]) }, 'Remover'),
    h('button', { class: 'btn', onclick: closeDlg }, 'Cancelar')]);
}
function imported(r) { if (!r) return; if (r.added) { cat = 'Meus'; render(); } toast((r.added ? `${r.added} ${r.added > 1 ? 'adicionados' : 'adicionado'}.` : '') + (r.failed.length ? ` Não deu para usar: ${r.failed.slice(0, 3).join(', ')}` : '')); }
const doImport = async () => imported(await call('import'));

function card(it) {
  const on = S.displays.some((d) => S.monitors[d.key]?.wp === it.id), fav = S.favorites.includes(it.id);
  let pic;
  if (it.scene) pic = sceneThumb(it.scene);
  else if (it.thumb) pic = h('img', { src: 'moldura://thumb/' + it.id.slice(2), alt: '' });
  else { pic = h('span', { style: 'color:#fff' }, it.type === 'html' ? 'HTML' : 'Preparando prévia'); makeThumb(it); }
  const b = h('button', { class: 'pic', 'aria-label': `Usar ${it.title}`, onclick: () => doApply(it.id) }, pic);
  if (it.scene) hoverPlay(b, pic, it.scene);
  return h('article', { class: 'card' + (on ? ' on' : '') }, b, h('div', { class: 'lab' }, h('div', {}, h('b', {}, it.title), h('span', {}, on ? 'Na sua tela agora' : it.kind)),
    h('button', { class: 'ic' + (fav ? ' sel' : ''), 'aria-label': fav ? 'Tirar dos favoritos' : 'Favoritar', 'aria-pressed': String(fav), onclick: () => call('fav', it.id) }, icon('heart')),
    !it.scene && h('button', { class: 'ic', 'aria-label': 'Editar', onclick: () => more(it) }, icon('more'))));
}
function gridKids() {
  const n = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const list = items().filter((i) => (cat === 'Tudo' || (cat === 'Favoritos' ? S.favorites.includes(i.id) : i.cat === cat)) && n(i.title).includes(n(q)));
  if (list.length) return h('div', { class: 'grid' }, list.map(card));
  if (q) return h('div', { class: 'empty' }, h('h3', {}, 'Nada com esse nome'), h('p', {}, 'Tente outra palavra ou volte para Tudo.'));
  if (cat === 'Meus') return h('div', { class: 'empty' }, h('h3', {}, 'Coloque os seus aqui'), h('p', {}, 'Arraste fotos, GIFs, vídeos ou arquivos HTML para esta janela.'), h('button', { class: 'btn pri', onclick: doImport }, 'Escolher arquivos'));
  return h('div', { class: 'empty' }, h('h3', {}, 'Nenhum favorito ainda'), h('p', {}, 'Toque no coração de um wallpaper para guardar aqui.'));
}
function galeria() {
  const d = curMon(), id = S.monitors[d.key]?.wp;
  const fr = h('div', { class: 'frame' }, h('div'));
  const shown = id || 's:ronin';
  stage = new Stage(fr.firstChild); stage.set(id ? viewOf(d.key) : { ...viewOf(d.key), wp: wpOf(shown), widgets: [] }); stage.pause(S.paused);
  const holder = h('div', {}, gridKids());
  return [h('section', { class: 'hero' }, fr, h('div', {}, h('h2', {}, titleOf(shown)), h('p', {}, id ? (S.paused ? 'Pausado na sua tela.' : 'Na sua tela agora.') : 'Sozinho debaixo da lua de sangue. Um bom começo.'),
    h('div', { class: 'row' }, id ? [h('button', { class: 'btn pri', onclick: () => call('shuffle') }, 'Sortear outro'), h('button', { class: 'btn', onclick: () => call('pause', !S.paused) }, S.paused ? 'Retomar' : 'Pausar'), h('button', { class: 'btn', onclick: () => go('setup') }, 'Ajustar na tela')]
      : h('button', { class: 'btn pri', onclick: () => doApply(shown) }, 'Usar este')))),
  h('div', { class: 'bar' }, ['Tudo', 'Favoritos', 'Meus', ...CATS].map((c) => h('button', { class: 'chip', 'aria-pressed': String(c === cat), onclick: () => { cat = c; render(); } }, c)), h('span', { class: 'sp' }),
    h('input', { type: 'search', placeholder: 'Buscar', 'aria-label': 'Buscar', value: q, oninput: (e) => { q = e.target.value; holder.replaceChildren(gridKids()); } }), h('button', { class: 'btn', onclick: engine }, 'Wallpaper Engine'), h('button', { class: 'btn', onclick: doImport }, 'Adicionar meus')), holder];
}

const WN = { relogio: 'Relógio', data: 'Data', calendario: 'Calendário', nota: 'Nota', clima: 'Clima', sistema: 'CPU e memória', musica: 'Música', bateria: 'Bateria', saudacao: 'Saudação' };
const WPOS = { relogio: [50, 24], data: [50, 44], calendario: [84, 30], nota: [18, 28], clima: [16, 78], sistema: [80, 84], musica: [20, 84], bateria: [90, 10], saudacao: [50, 50] };
const putWidgets = (k, l) => { S.widgets[k] = l; call('widgets', k, l); };
function setup() {
  const d = curMon(); mon = d.key;
  const m = S.monitors[d.key], list = S.widgets[d.key] || [], w = list.find((x) => x.id === sel);
  const box = h('div'), fr = h('div', { class: 'frame' + (m?.wp ? ' pan' : ''), style: `aspect-ratio:${d.bounds.width}/${d.bounds.height}` }, box);
  stage = new Stage(box); stage.set(viewOf(d.key)); stage.pause(S.paused); mark();
  fr.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.wg'), r = fr.getBoundingClientRect();
    if (g) { const it = list.find((x) => x.id === g.dataset.id); drag = { it, r, ox: e.clientX, oy: e.clientY, x: it.x, y: it.y, moved: false }; }
    else if (m?.wp) { m.pos ||= { x: 50, y: 50, z: 1, fit: 'cover' }; drag = { pos: m.pos, r, ox: e.clientX, oy: e.clientY, x: m.pos.x, y: m.pos.y, moved: false }; }
    if (drag) fr.setPointerCapture(e.pointerId);
  });
  fr.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.ox) / drag.r.width * 100, dy = (e.clientY - drag.oy) / drag.r.height * 100, cl = (v) => Math.max(0, Math.min(100, v));
    if (Math.abs(dx) + Math.abs(dy) > .6) drag.moved = true;
    if (!drag.moved) return;
    if (drag.it) { drag.it.x = cl(drag.x + dx); drag.it.y = cl(drag.y + dy); if (Math.abs(drag.it.x - 50) < 1) drag.it.x = 50; if (Math.abs(drag.it.y - 50) < 1) drag.it.y = 50; }
    else { drag.pos.x = cl(drag.x - dx); drag.pos.y = cl(drag.y - dy); }
    stage.set(viewOf(d.key)); mark();
  });
  const up = () => { if (!drag) return; const g = drag; drag = null; if (g.it) { sel = g.it.id; if (g.moved) putWidgets(d.key, list); render(); } else { if (g.moved) call('pos', d.key, g.pos); if (sel) { sel = null; render(); } } };
  fr.addEventListener('pointerup', up); fr.addEventListener('pointercancel', up);
  let wt; const zoom = (z) => { m.pos ||= { x: 50, y: 50, z: 1, fit: 'cover' }; m.pos.z = Math.max(1, Math.min(4, z)); stage.set(viewOf(d.key)); mark(); clearTimeout(wt); wt = setTimeout(() => call('pos', d.key, m.pos), 250); };
  if (m?.wp) fr.addEventListener('wheel', (e) => { e.preventDefault(); zoom((m.pos?.z || 1) * (e.deltaY < 0 ? 1.06 : .94)); const s = $('#zoom'); if (s) s.value = m.pos.z; }, { passive: false });
  const upd = (p, re) => { Object.assign(w, p); putWidgets(d.key, list); stage.set(viewOf(d.key)); mark(); if (re) render(); };
  const add = (t) => { const [x, y] = WPOS[t]; const n = { id: crypto.randomUUID(), type: t, x, y, s: 1, tone: 'claro', plate: ['calendario', 'nota', 'sistema', 'musica'].includes(t), text: '' }; sel = n.id; putWidgets(d.key, [...list, n]); render(); if (t === 'clima' && !S.settings.city) toast('Escolha a sua cidade em Ajustes para o clima aparecer.'); };
  const chk = (label, on, fn) => h('label', { class: 'fld' }, h('span', {}, label, h('input', { type: 'checkbox', class: 'sw', checked: on, onchange: (e) => fn(e.target.checked) })));
  return [h('h2', {}, 'Minha tela'), h('div', { class: 'setup' }, h('div', {}, fr,
    S.displays.length > 1 && h('div', { class: 'mons' }, S.displays.map((x) => h('button', { class: 'chip', 'aria-pressed': String(x.key === d.key), onclick: () => { mon = x.key; sel = null; render(); } }, `Tela ${x.n}${x.primary ? ' (principal)' : ''}`)))),
  h('div', { class: 'panel' },
    w ? h('section', {}, h('h3', {}, WN[w.type]),
      ['nota', 'saudacao'].includes(w.type) && h('label', { class: 'fld' }, h('span', {}, 'Texto'), h('textarea', { value: w.text, maxlength: 400, placeholder: w.type === 'nota' ? 'Escreva sua nota' : 'Frase embaixo da saudação', oninput: (e) => upd({ text: e.target.value }) })),
      h('label', { class: 'fld' }, h('span', {}, 'Tamanho'), h('input', { type: 'range', min: .4, max: 3, step: .05, value: w.s, oninput: (e) => upd({ s: +e.target.value }) })),
      chk('Texto escuro', w.tone === 'escuro', (v) => upd({ tone: v ? 'escuro' : 'claro' })), chk('Fundo atrás do texto', w.plate, (v) => upd({ plate: v })),
      h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { class: 'btn', onclick: () => { sel = null; render(); } }, 'Pronto'), h('button', { class: 'btn', onclick: () => { sel = null; putWidgets(d.key, list.filter((x) => x !== w)); render(); } }, 'Tirar da tela'))) : null,
    h('section', {}, h('h3', {}, 'Widgets'), h('p', {}, m?.wp ? 'Adicione e arraste na prévia para posicionar.' : 'Escolha um wallpaper na Galeria primeiro. Os widgets ficam por cima dele.'), h('div', { class: 'adds' }, Object.keys(WN).map((t) => h('button', { class: 'btn', disabled: !m?.wp, onclick: () => add(t) }, WN[t])))),
    m?.wp && h('section', {}, h('h3', {}, 'Enquadramento'), h('p', {}, 'Arraste a imagem para mover e use a roda do mouse para aproximar.'),
      h('label', { class: 'fld' }, h('span', {}, 'Zoom'), h('input', { id: 'zoom', type: 'range', min: 1, max: 4, step: .02, value: m.pos?.z || 1, oninput: (e) => zoom(+e.target.value) })),
      !m.wp.startsWith('s:') && chk('Mostrar inteiro, sem cortar', m.pos?.fit === 'contain', (v) => { m.pos = { x: 50, y: 50, z: 1, ...m.pos, fit: v ? 'contain' : 'cover' }; call('pos', d.key, m.pos); }),
      h('button', { class: 'lk', onclick: () => call('pos', d.key, null) }, 'Voltar ao original')),
    m?.wp && h('section', {}, h('button', { class: 'btn', onclick: () => { call('apply', null, d.key); toast('Seu papel de parede do Windows voltou.'); } }, 'Voltar ao papel de parede do Windows'))))];
}
const mark = () => stage?.root.querySelectorAll('.wg').forEach((e) => e.classList.toggle('sel', e.dataset.id === sel));

function ajustes() {
  const s = S.settings, set = (p) => call('settings', p);
  const opt = (t, d, c) => h('div', { class: 'opt' }, h('div', {}, h('b', {}, t), d && h('p', {}, d)), c);
  const sw = (k, t, d) => opt(t, d, h('input', { type: 'checkbox', class: 'sw', 'aria-label': t, checked: s[k], onchange: (e) => set({ [k]: e.target.checked }) }));
  const pick = (k, t, d, o, n) => opt(t, d, h('select', { 'aria-label': t, onchange: (e) => set({ [k]: n ? +e.target.value : e.target.value }) }, o.map(([v, l]) => { const x = h('option', { value: v }, l); x.selected = String(s[k]) === String(v); return x; })));
  const res = h('div', { class: 'res' }), inp = h('input', { type: 'text', placeholder: 'Nome da cidade', 'aria-label': 'Cidade' });
  const find = async () => { if (!inp.value.trim()) return; try { const l = await call('city', inp.value); res.replaceChildren(...(l.length ? l.map((c) => h('button', { class: 'btn', onclick: () => set({ city: c }) }, `${c.name}, ${c.where}`)) : [h('p', {}, 'Não achei essa cidade. Confira a grafia.')])); } catch { toast('Sem resposta do serviço de clima. Confira a internet e tente de novo.'); } };
  inp.addEventListener('keydown', (e) => e.key === 'Enter' && find());
  return h('div', { class: 'set' }, h('h2', {}, 'Ajustes'),
    h('section', {}, h('h3', {}, 'Troca automática'), pick('rotate', 'Trocar sozinho', null, [[0, 'Nunca'], [15, 'A cada 15 minutos'], [60, 'A cada hora'], [240, 'A cada 4 horas'], [1440, 'Uma vez por dia']], true), pick('rotateFrom', 'Sortear entre', null, [['tudo', 'Toda a galeria'], ['favoritos', 'Só favoritos']])),
    h('section', {}, h('h3', {}, 'Desempenho'), sw('pauseFullscreen', 'Pausar em jogos e tela cheia'), sw('pauseMaximized', 'Pausar com janela maximizada'), sw('pauseBattery', 'Pausar na bateria'),
      pick('fps', 'Fluidez', 'Vale para os quadros da coleção. Menos quadros, menos uso da placa de vídeo.', [[15, 'Leve (15 fps)'], [30, 'Normal (30 fps)'], [60, 'Máxima (60 fps)']], true), pick('quality', 'Nitidez', null, [[.5, 'Leve'], [.75, 'Normal'], [1, 'Máxima']], true)),
    h('section', {}, h('h3', {}, 'Som'), opt('Volume dos vídeos', 'Em zero, os wallpapers ficam mudos.', h('input', { type: 'range', min: 0, max: 100, value: s.volume, 'aria-label': 'Volume', onchange: (e) => set({ volume: +e.target.value }) }))),
    h('section', {}, h('h3', {}, 'Clima'), opt(s.city ? s.city.name : 'Nenhuma cidade', 'Usada só para buscar a previsão no Open-Meteo.', h('div', {}, h('div', { class: 'row' }, inp, h('button', { class: 'btn', onclick: find }, 'Buscar')), res))),
    h('section', {}, h('h3', {}, 'App'), pick('theme', 'Aparência', null, [['claro', 'Clara'], ['escuro', 'Escura']]), sw('autostart', 'Abrir com o Windows', 'Seu wallpaper volta sozinho ao ligar o computador.'), sw('closeToTray', 'Fechar mantém o wallpaper', 'O X esconde a janela. A Moldura continua perto do relógio.'),
      opt('Pasta de dados', `Versão ${S.version}`, h('button', { class: 'btn', onclick: () => call('folder') }, 'Abrir pasta'))));
}
async function engine() {
  const r = await call('engine');
  if (!r.found) return ask('Não achei o Wallpaper Engine', h('p', {}, 'Ele precisa estar instalado pela Steam neste computador, com pelo menos um wallpaper assinado na oficina.'), h('button', { class: 'btn pri', onclick: closeDlg }, 'Entendi'));
  const pick = new Set();
  ask('Seus vídeos do Wallpaper Engine', h('div', {}, h('p', {}, r.items.length ? 'São os que você já assinou. Ficam só no seu computador, para uso pessoal.' : 'Nenhum vídeo entre os que você assinou.', r.other ? ` Outros ${r.other} são cenas ou páginas que só rodam lá dentro.` : ''),
    h('div', { class: 'pickl' }, r.items.map((x) => h('label', {}, h('input', { type: 'checkbox', onchange: (e) => e.target.checked ? pick.add(x.n) : pick.delete(x.n) }), x.title)))), [
    r.items.length && h('button', { class: 'btn pri', onclick: async () => { if (!pick.size) return toast('Marque pelo menos um.'); closeDlg(); const k = await call('engineImport', [...pick]); cat = 'Meus'; render(); toast(`${k} ${k === 1 ? 'importado' : 'importados'}.`); } }, 'Importar marcados'), h('button', { class: 'btn', onclick: closeDlg }, 'Fechar')].filter(Boolean));
}
const onlyWin = () => !S.windows && h('p', { class: 'note' }, 'Esta parte só funciona no Windows.');
let appList = null, aq = '';
function dockV() {
  const d = S.dock, pins = h('div', { class: 'pins' }), list = h('div', { class: 'alist' });
  call('dockItems').then((l) => pins.replaceChildren(...(l.length ? l.map((a) => h('div', { class: 'pinrow' }, a.icon ? h('img', { src: a.icon, alt: '' }) : h('i', {}, a.name[0]), h('b', {}, a.name), h('button', { class: 'lk', 'aria-label': `Mover ${a.name} para a esquerda`, onclick: () => call('pinMove', a.id, -1) }, 'Antes'), h('button', { class: 'lk', 'aria-label': `Mover ${a.name} para a direita`, onclick: () => call('pinMove', a.id, 1) }, 'Depois'), h('button', { class: 'lk', onclick: () => call('pin', a.id) }, 'Tirar'))) : [h('p', { class: 'note' }, 'Nenhum app fixado. Escolha na lista ao lado.')])));
  const fill = () => { const l = (appList || []).filter((a) => !d.pins.includes(a.id) && a.name.toLowerCase().includes(aq.toLowerCase())).slice(0, 60); list.replaceChildren(...(l.length ? l.map((a) => h('button', { class: 'btn', onclick: () => call('pin', a.id) }, a.name)) : [h('p', { class: 'note' }, appList ? 'Nada com esse nome.' : 'Procurando seus apps')])); };
  fill(); if (!appList) call('apps').then((l) => { appList = l; fill(); });
  return [h('h2', {}, 'Dock'), h('p', { class: 'note' }, 'Uma barra flutuante com seus apps, a música e o relógio. Fica acima da barra do Windows e some quando uma janela ocupa a tela toda.'), onlyWin(),
    h('div', { class: 'row', style: 'margin:16px 0 26px' }, h('button', { class: 'btn' + (d.on ? '' : ' pri'), onclick: () => call('dockSet', { on: !d.on }) }, d.on ? 'Desligar dock' : 'Ligar dock'), [['vidro', 'Vidro'], ['solido', 'Sólido'], ['limpo', 'Só ícones']].map(([k, l]) => h('button', { class: 'chip', 'aria-pressed': String(d.style === k), onclick: () => call('dockSet', { style: k }) }, l))),
    h('div', { class: 'two' }, h('section', {}, h('h3', {}, 'Fixados'), pins, h('button', { class: 'lk', onclick: () => call('pinFile') }, 'Fixar um arquivo .exe')), h('section', {}, h('h3', {}, 'Seus apps'), h('input', { type: 'search', placeholder: 'Buscar app', 'aria-label': 'Buscar app', value: aq, style: 'width:100%', oninput: (e) => { aq = e.target.value; fill(); } }), list)),
    h('p', { class: 'note' }, 'Com o dock ligado, Ctrl + Alt + Espaço abre o menu com todos os apps.')];
}
function cursores() {
  const g = h('div', { class: 'curs' }), c = S.cursors;
  const act = async (f, ok) => { try { await f(); toast(ok); } catch { toast(S.windows ? 'Não consegui trocar o cursor. Veja a pasta de dados em Ajustes.' : 'Só funciona no Windows.'); } };
  call('cursors').then((r) => g.replaceChildren(...r.packs.map((p) => h('article', { class: r.on === p.id ? 'on' : '' }, p.own ? h('div', { class: 'cp' }, `${p.n} cursores`) : h('img', { class: 'cp ' + p.id, src: `cursores/${p.id}/previa.png`, alt: '' }), h('div', { class: 'lab' }, h('div', {}, h('b', {}, p.name), r.on === p.id && h('span', {}, 'Em uso')), p.own && h('button', { class: 'lk', onclick: () => call('cursorRemove', p.id) }, 'Remover'), h('button', { class: 'btn', disabled: r.on === p.id, onclick: () => act(() => call('cursorApply', p.id), 'Cursor trocado no Windows inteiro.') }, 'Usar'))))));
  return [h('h2', {}, 'Cursores'), h('p', { class: 'note' }, 'Vale para o Windows inteiro e continua mesmo com a Moldura fechada. O seu cursor atual fica guardado para voltar quando quiser.'), onlyWin(),
    h('div', { class: 'row', style: 'margin:16px 0 26px' }, h('button', { class: 'btn', onclick: async () => { const r = await call('cursorImport'); if (r) toast(r.error || `Pacote importado com ${r.ok} cursores.`); } }, 'Importar pasta com .cur e .ani'), c.on && h('button', { class: 'btn', onclick: () => act(() => call('cursorRestore'), 'Seu cursor antigo voltou.') }, 'Voltar ao meu cursor')), g];
}
let pic = null, model = 'foto', busyAI = '', done = null;
function melhorar() {
  const imgs = S.library.filter((x) => x.type === 'image' && /\.(jpe?g|png|webp)$/i.test(x.file)); if (!imgs.some((x) => x.id === pic)) pic = imgs[0]?.id;
  const url = (id) => 'moldura://lib/' + id.slice(2);
  const start = async () => {
    if (!(await call('aiReady'))) return ask('Baixar o motor de IA?', h('p', {}, 'São 45 MB, uma vez só, direto do projeto Real-ESRGAN no GitHub. Depois tudo roda no seu computador e a imagem não sai dele.'), [h('button', { class: 'btn pri', onclick: async () => { closeDlg(); busyAI = 'Baixando o motor de IA'; render(); try { await call('aiInstall'); busyAI = ''; go2(); } catch { busyAI = ''; render(); toast('Não consegui baixar o motor. Confira a internet e o antivírus e tente de novo.'); } } }, 'Baixar'), h('button', { class: 'btn', onclick: () => { closeDlg(); go2(); } }, 'Usar sem IA'), h('button', { class: 'btn', onclick: closeDlg }, 'Cancelar')]);
    go2();
  };
  const go2 = async () => { const from = pic; busyAI = 'Melhorando a imagem. Pode levar alguns minutos'; done = null; render(); let r; try { r = await call('enhance', from, model); } catch { r = { error: 'Algo deu errado ao melhorar essa imagem.' }; } busyAI = ''; if (r.ok) { done = { a: from, b: r.ok }; toast(r.ai ? 'Pronta e salva em Meus.' : 'Salva em Meus, no modo simples. A IA precisa do motor baixado e de uma placa de vídeo compatível.'); } else toast(r.error); if (view === 'melhorar') render(); };
  if (done && ![done.a, done.b].every((i) => S.library.some((x) => x.id === i))) done = null;
  let show = null;
  if (done) { const top = h('img', { src: url(done.a), alt: 'Antes', style: 'clip-path:inset(0 50% 0 0)' }), ln = h('span', { style: 'left:50%' }); show = h('div', { class: 'cmp' }, h('img', { src: url(done.b), alt: 'Depois' }), top, ln, h('input', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': 'Comparar antes e depois', oninput: (e) => { top.style.clipPath = `inset(0 ${100 - e.target.value}% 0 0)`; ln.style.left = e.target.value + '%'; } })); }
  else if (pic) show = h('div', { class: 'cmp' }, h('img', { src: url(pic), alt: '' }));
  return [h('h2', {}, 'Melhorar imagem'), h('p', { class: 'note' }, 'Aumenta a resolução até 4K e tira o borrado. Funciona com as imagens que você adicionou.'),
    imgs.length ? [show, h('div', { class: 'row', style: 'margin:16px 0' }, [['foto', 'Foto'], ['desenho', 'Desenho ou anime']].map(([k, l]) => h('button', { class: 'chip', 'aria-pressed': String(model === k), onclick: () => { model = k; render(); } }, l)), h('button', { class: 'btn pri', disabled: !!busyAI, onclick: start }, busyAI || 'Melhorar esta'), done && h('button', { class: 'btn', onclick: () => doApply(done.b) }, 'Usar na tela')), h('div', { class: 'strip' }, imgs.map((x) => h('button', { 'aria-label': x.title, 'aria-pressed': String(x.id === pic), onclick: () => { pic = x.id; done = null; render(); } }, h('img', { src: x.thumb ? 'moldura://thumb/' + x.id.slice(2) : url(x.id), alt: '' }))))].filter(Boolean)
      : h('div', { class: 'empty' }, h('h3', {}, 'Nenhuma imagem ainda'), h('p', {}, 'Adicione uma foto ou arte para melhorar.'), h('button', { class: 'btn pri', onclick: async () => { const r = await call('import'); if (r) { render(); toast(`${r.added} ${r.added === 1 ? 'adicionada' : 'adicionadas'}.`); } } }, 'Escolher imagem'))].flat();
}
const VIEWS = { galeria, setup, dock: dockV, cursores, melhorar, ajustes };
function render() {
  if (drag) return;
  document.documentElement.dataset.theme = S.settings.theme;
  stage?.destroy(); stage = null;
  document.querySelectorAll('#nav button').forEach((b) => b.dataset.v === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const v = $('#view'), top = v.scrollTop; v.replaceChildren(...[VIEWS[view]()].flat().filter(Boolean)); v.scrollTop = top; mark();
}
function go(v) { view = v; sel = null; $('#view').scrollTop = 0; render(); $('#view').scrollTop = 0; }
$('#nav').addEventListener('click', (e) => e.target.dataset.v && go(e.target.dataset.v));
moldura.on('state', (n) => {
  const typing = document.activeElement?.matches?.('textarea,input[type=search],input[type=range]');
  S = n;
  if (drag) return;
  if (typing) stage?.set(viewOf(curMon().key)), mark(); else render();
});
moldura.on('stats', (d) => stage?.stats(d)); moldura.on('toast', toast);
let dc = 0; const files = (e) => [...e.dataTransfer.types].includes('Files');
addEventListener('dragenter', (e) => { if (files(e)) { dc++; $('#drop').classList.add('on'); } });
addEventListener('dragleave', (e) => { if (files(e) && --dc <= 0) { dc = 0; $('#drop').classList.remove('on'); } });
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', async (e) => { e.preventDefault(); dc = 0; $('#drop').classList.remove('on'); const p = [...e.dataTransfer.files].map((f) => moldura.pathOf(f)).filter(Boolean); if (p.length) { view = 'galeria'; imported(await call('drop', p)); } });
S = await call('get'); render();

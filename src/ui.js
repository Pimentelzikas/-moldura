import { SCENES, CATS, Painter, scene } from './scenes.js';
import { Stage, filterCss } from './stage.js';
import { PRESETS, PRESET_CATS } from './presets.js';
import { createExplore } from './explore.js';
const $ = (s, r = document) => r.querySelector(s);
const call = (...a) => moldura.call(...a);
let S, view = 'explorar', cat = 'Tudo', q = '', mon = null, sel = null, stage = null, drag = null, explore = null, minis = [];
let presetCat = 'todos', presetScroll = 0;
const applied = {};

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
const viewOf = (key) => ({ wp: wpOf(S.monitors[key]?.wp), pos: S.monitors[key]?.pos, fx: S.monitors[key]?.fx, widgets: S.widgets[key] || [], weather: S.weather, music: S.music, settings: { fps: 30, quality: 0.8, volume: 0 } });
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
    h('button', { class: 'btn', onclick: () => ask(`Remover "${it.title}"?`, h('p', {}, 'Sai do Vitral. O arquivo original no seu computador continua onde está.'), [h('button', { class: 'btn pri', onclick: () => { call('remove', it.id); closeDlg(); } }, 'Remover'), h('button', { class: 'btn', onclick: closeDlg }, 'Cancelar')]) }, 'Remover'),
    h('button', { class: 'btn', onclick: closeDlg }, 'Cancelar')]);
}
function imported(r) { if (!r) return; if (r.added) { cat = 'Meus'; view = 'galeria'; render(); } toast((r.added ? `${r.added} ${r.added > 1 ? 'adicionados' : 'adicionado'}.` : '') + (r.failed.length ? ` Não deu para usar: ${r.failed.slice(0, 3).join(', ')}` : '')); }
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
  stage = new Stage(fr.firstChild, { preview: true }); stage.set({ ...viewOf(d.key), wp: wpOf(shown), widgets: [] }); stage.pause(S.paused);
  const holder = h('div', {}, gridKids());
  return [h('section', { class: 'hero' }, fr, h('div', { class: 'over' }, h('small', {}, id ? (S.paused ? 'Pausado na sua tela' : 'Na sua tela agora') : 'Um bom começo'), h('h2', {}, titleOf(shown)),
    h('div', { class: 'row' }, id ? [h('button', { class: 'btn pri', onclick: () => call('shuffle') }, 'Sortear outro'), h('button', { class: 'btn', onclick: () => call('pause', !S.paused) }, S.paused ? 'Retomar' : 'Pausar'), h('button', { class: 'btn', onclick: () => go('setup') }, 'Ajustar na tela')]
      : h('button', { class: 'btn pri', onclick: () => doApply(shown) }, 'Usar este')))),
  h('div', { class: 'bar' }, ['Tudo', 'Favoritos', 'Meus', ...CATS].map((c) => h('button', { class: 'chip', 'aria-pressed': String(c === cat), onclick: () => { cat = c; render(); } }, c)),
    h('div', { class: 'row tools' }, h('input', { type: 'search', placeholder: 'Buscar', 'aria-label': 'Buscar', value: q, oninput: (e) => { q = e.target.value; holder.replaceChildren(gridKids()); } }), h('button', { class: 'btn', onclick: engine }, 'Wallpaper Engine'), h('button', { class: 'btn', onclick: doImport }, 'Adicionar meus'))), holder];
}

const WN = { relogio: 'Relógio', data: 'Data', calendario: 'Calendário', saudacao: 'Saudação', clima: 'Clima', musica: 'Música', audio: 'Barras do som', tarefas: 'Tarefas', frase: 'Frase', contagem: 'Contagem', ano: 'Ano', nota: 'Nota', sistema: 'CPU e memória', bateria: 'Bateria' };
const WPOS = { relogio: [50, 24], data: [50, 44], calendario: [84, 30], nota: [18, 28], clima: [16, 78], sistema: [80, 84], musica: [20, 84], bateria: [90, 10], saudacao: [50, 50], audio: [50, 86], tarefas: [20, 40], frase: [50, 82], contagem: [82, 70], ano: [50, 68] };
const PLATE = ['calendario', 'nota', 'sistema', 'musica', 'tarefas'];
const FX0 = { brilho: 1, sat: 1, blur: 0, vinheta: 0, efeito: '' };
const COLORS = [['', 'Automática'], ['#f3e9dc', 'Creme'], ['#e8484f', 'Vermelho'], ['#f4b6c2', 'Rosa'], ['#b9a7ff', 'Lilás'], ['#9fd3ff', 'Azul'], ['#d9c27c', 'Dourado']];
const EFFECTS = [['', 'Nenhum'], ['respirar', 'Zoom lento'], ['chuva', 'Chuva'], ['neve', 'Neve'], ['brasas', 'Brasas'], ['petalas', 'Pétalas'], ['vagalumes', 'Vaga-lumes'], ['poeira', 'Poeira no ar']];
const putWidgets = (k, l) => { S.widgets[k] = l; call('widgets', k, l); };
const putFx = (k, fx) => { (S.monitors[k] ||= { wp: null, pos: null }).fx = fx; call('fx', k, fx); };
let undo = null;

const withIds = (list) => list.map((w) => ({ a: 'centro', f: 'padrao', v: 'digital', tone: 'claro', plate: false, text: '', ...w, id: crypto.randomUUID() }));
// textos que vieram de um preset não contam como "coisa que você escreveu"
const sig = (w) => `${w.type}|${w.text || ''}|${w.d || ''}`;
const EXEMPLOS = new Set(PRESETS.flatMap((p) => p.widgets.map(sig)));
function applyPreset(d, p, own) {
  undo = { key: d.key, widgets: S.widgets[d.key] || [], fx: S.monitors[d.key]?.fx || null };
  // mantém o que você escreveu nas tarefas, na frase, na contagem... (o seu preset salvo volta exatamente como era)
  const mine = new Map(own ? [] : (S.widgets[d.key] || []).filter((w) => (w.text || w.d) && !EXEMPLOS.has(sig(w))).map((w) => [w.type, w]));
  const list = withIds(p.widgets).map((w) => (mine.has(w.type) ? { ...w, text: mine.get(w.type).text || w.text, d: mine.get(w.type).d || w.d } : w));
  sel = null; applied[d.key] = p.id; putWidgets(d.key, list); putFx(d.key, { ...FX0, ...p.fx }); render();
  if (list.some((w) => w.type === 'clima') && !S.settings.city) toast('Escolha a sua cidade em Ajustes para o clima aparecer.');
}
const SAMPLE = { weather: { city: 'sua cidade', temp: 24, code: 1, max: 28, min: 18 }, music: { title: 'Sua música', artist: 'Artista', playing: true } };
function presetCard(d, p, own) {
  const id = S.monitors[d.key]?.wp, it = id && !id.startsWith('s:') && S.library.find((x) => x.id === id);
  const bg = id?.startsWith('s:') ? sceneThumb(id.slice(2)) : it && (it.thumb ? h('img', { src: 'moldura://thumb/' + it.id.slice(2), alt: '' }) : it.type === 'image' ? h('img', { src: 'moldura://lib/' + it.id.slice(2), alt: '' }) : null);
  if (bg) bg.style.filter = filterCss(p.fx, 120);
  const layer = h('div', { class: 'vazio' }), box = h('div', { class: 'mini' }, bg, layer);
  const st = new Stage(layer, { preview: true });
  st.set({ wp: null, fx: p.fx ? { ...p.fx, efeito: '' } : null, widgets: withIds(p.widgets), ...SAMPLE, settings: { fps: 4, quality: 0.5, volume: 0 } });
  minis.push(st);
  return h('article', { class: 'preset' + (applied[d.key] === p.id ? ' on' : '') },
    h('button', { 'aria-label': `Usar o preset ${p.name}`, onclick: () => applyPreset(d, p, own) }, box),
    h('div', { class: 'lab' }, h('b', {}, p.name), own && h('button', { class: 'lk', onclick: () => call('presetRemove', p.id) }, 'Apagar')));
}

// faixa de presets logo abaixo da prévia, para clicar e ver o resultado na hora
function presetStrip(d) {
  const cats = [...PRESET_CATS, ...(S.presets.length ? [['meus', 'Meus']] : [])];
  if (!cats.some(([c]) => c === presetCat)) presetCat = 'todos';
  const show = (list, own) => list.map((p) => presetCard(d, p, own));
  const strip = h('div', { class: 'pstrip', onscroll: (e) => { presetScroll = e.target.scrollLeft; } },
    ...(['todos', 'meus'].includes(presetCat) ? show(S.presets, true) : []),
    ...show(PRESETS.filter((p) => presetCat === 'todos' || p.cat === presetCat), false));
  // a roda do mouse anda para o lado
  strip.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); strip.scrollLeft += e.deltaY; } }, { passive: false });
  requestAnimationFrame(() => { strip.scrollLeft = presetScroll; });
  return h('div', { class: 'presets' },
    h('div', { class: 'head' }, h('h3', {}, 'Presets'),
      h('div', { class: 'chips' }, cats.map(([c, l]) => h('button', { class: 'chip', 'aria-pressed': String(presetCat === c), onclick: () => { presetCat = c; presetScroll = 0; render(); } }, l))),
      h('span', { class: 'sp' }),
      undo?.key === d.key && h('button', { class: 'lk', onclick: () => { const u = undo; undo = null; sel = null; delete applied[u.key]; putWidgets(u.key, u.widgets); putFx(u.key, u.fx || { ...FX0 }); render(); } }, 'Desfazer'),
      h('button', { class: 'btn', onclick: () => { const inp = h('input', { type: 'text', maxlength: 30, placeholder: 'Nome do preset', style: 'width:100%;margin-top:10px' }); ask('Salvar como preset', inp, [h('button', { class: 'btn pri', onclick: async () => { closeDlg(); toast(await call('presetSave', d.key, inp.value) ? 'Preset salvo.' : 'Coloque um widget ou um filtro antes de salvar.'); } }, 'Salvar'), h('button', { class: 'btn', onclick: closeDlg }, 'Cancelar')]); } }, 'Salvar o meu')),
    strip);
}

function widgetPanel(d, list, w, upd) {
  const chips = (label, key, options) => h('div', { class: 'fld' }, h('span', {}, label), h('div', { class: 'chips' }, options.map(([v, l]) => h('button', { class: 'chip', 'aria-pressed': String((w[key] || options[0][0]) === v), onclick: () => upd({ [key]: v }, true) }, l))));
  const chk = (label, on, fn) => h('label', { class: 'fld' }, h('span', {}, label, h('input', { type: 'checkbox', class: 'sw', checked: on, onchange: (e) => fn(e.target.checked) })));
  const area = (label, ph) => h('label', { class: 'fld' }, h('span', {}, label), h('textarea', { value: w.text, maxlength: 400, placeholder: ph, oninput: (e) => upd({ text: e.target.value }) }));
  return h('section', {}, h('h3', {}, WN[w.type]),
    w.type === 'nota' && area('Texto', 'Escreva sua nota'),
    w.type === 'saudacao' && area('Texto', 'Frase embaixo da saudação'),
    w.type === 'frase' && area('Frase', 'Escreva sua frase'),
    w.type === 'tarefas' && area('Uma tarefa por linha', 'Comece com "x " para marcar como feita'),
    w.type === 'contagem' && [h('label', { class: 'fld' }, h('span', {}, 'Para o quê?'), h('input', { type: 'text', value: w.text, maxlength: 60, placeholder: 'o casamento, as férias…', style: 'width:100%', oninput: (e) => upd({ text: e.target.value }) })),
      h('label', { class: 'fld' }, h('span', {}, 'Data'), h('input', { type: 'date', value: w.d || '', style: 'width:100%', onchange: (e) => upd({ d: e.target.value }) }))],
    w.type === 'relogio' && [chips('Estilo', 'v', [['digital', 'Digital'], ['empilhado', 'Empilhado'], ['analogico', 'Ponteiros'], ['extenso', 'Por extenso'], ['flip', 'Flip']]),
      w.v !== 'extenso' && chk('Mostrar segundos', w.sec, (v) => upd({ sec: v }, true)),
      !['extenso', 'analogico'].includes(w.v) && chk('Formato de 12 horas', w.h12, (v) => upd({ h12: v }, true))],
    w.type !== 'audio' && chips('Fonte', 'f', [['padrao', 'Padrão'], ['fina', 'Fina'], ['serifa', 'Serifada']]),
    chips('Alinhar', 'a', [['centro', 'Centro'], ['esq', 'Esquerda'], ['dir', 'Direita']]),
    h('label', { class: 'fld' }, h('span', {}, 'Tamanho'), h('input', { type: 'range', min: .4, max: 3, step: .05, value: w.s, oninput: (e) => upd({ s: +e.target.value }) })),
    h('div', { class: 'fld' }, h('span', {}, 'Cor'), h('div', { class: 'cores' }, COLORS.map(([c, l]) => h('button', { class: 'cor' + (c ? '' : ' auto'), style: c ? `background:${c}` : null, title: l, 'aria-label': l, 'aria-pressed': String((w.color || '') === c), onclick: () => upd({ color: c }, true) })),
      h('input', { type: 'color', value: w.color || '#ffffff', 'aria-label': 'Outra cor', title: 'Outra cor', onchange: (e) => upd({ color: e.target.value }, true) }))),
    !w.color && chk('Texto escuro', w.tone === 'escuro', (v) => upd({ tone: v ? 'escuro' : 'claro' }, true)),
    chk('Fundo atrás', w.plate, (v) => upd({ plate: v }, true)),
    h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { class: 'btn', onclick: () => { sel = null; render(); } }, 'Pronto'), h('button', { class: 'btn', onclick: () => { sel = null; putWidgets(d.key, list.filter((x) => x !== w)); render(); } }, 'Tirar da tela')));
}

function setup() {
  const d = curMon(); mon = d.key;
  const m = S.monitors[d.key], list = S.widgets[d.key] || [], w = list.find((x) => x.id === sel);
  const box = h('div'), fr = h('div', { class: 'frame' + (m?.wp ? ' pan' : ''), style: `aspect-ratio:${d.bounds.width}/${d.bounds.height};--ar:${d.bounds.width / d.bounds.height}` }, box);
  stage = new Stage(box, { preview: true }); stage.set(viewOf(d.key)); stage.pause(S.paused); mark();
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
  const add = (t) => { const [x, y] = WPOS[t]; const n = { id: crypto.randomUUID(), type: t, x, y, s: 1, tone: 'claro', plate: PLATE.includes(t), text: '', v: 'digital', f: 'padrao', a: 'centro' }; sel = n.id; putWidgets(d.key, [...list, n]); render(); if (t === 'clima' && !S.settings.city) toast('Escolha a sua cidade em Ajustes para o clima aparecer.'); };

  const fx = { ...FX0, ...m?.fx };
  let ft; const setFx = (p) => { Object.assign(fx, p); S.monitors[d.key].fx = fx; stage.set(viewOf(d.key)); mark(); clearTimeout(ft); ft = setTimeout(() => call('fx', d.key, fx), 200); };
  const slide = (label, key, min, max, step) => h('label', { class: 'fld' }, h('span', {}, label), h('input', { type: 'range', min, max, step, value: fx[key], 'aria-label': label, oninput: (e) => setFx({ [key]: +e.target.value }) }));

  const side = h('div', { class: 'panel' },
    w ? widgetPanel(d, list, w, upd) : null,
    h('section', {}, h('h3', {}, 'Widgets'), h('p', {}, m?.wp ? 'Adicione e arraste na prévia para posicionar. Clique num widget para mudar o estilo.' : 'Escolha um wallpaper em Explorar primeiro. Os widgets ficam por cima dele.'), h('div', { class: 'adds' }, Object.keys(WN).map((t) => h('button', { class: 'btn', disabled: !m?.wp, onclick: () => add(t) }, WN[t])))),
    m?.wp && h('section', {}, h('h3', {}, 'Visual'), slide('Brilho', 'brilho', .3, 1.3, .01), slide('Cor (tudo à esquerda é P&B)', 'sat', 0, 1.6, .01), slide('Desfoque', 'blur', 0, 20, .5), slide('Sombra nas bordas', 'vinheta', 0, 1, .01),
      h('label', { class: 'fld' }, h('span', {}, 'Efeito animado'), h('select', { style: 'width:100%', onchange: (e) => setFx({ efeito: e.target.value }) }, EFFECTS.map(([v, l]) => { const o = h('option', { value: v }, l); o.selected = fx.efeito === v; return o; }))),
      h('button', { class: 'lk', onclick: () => { putFx(d.key, { ...FX0 }); render(); } }, 'Voltar ao original')),
    m?.wp && h('section', {}, h('h3', {}, 'Enquadramento'), h('p', {}, 'Arraste a imagem para mover e use a roda do mouse para aproximar.'),
      h('label', { class: 'fld' }, h('span', {}, 'Zoom'), h('input', { id: 'zoom', type: 'range', min: 1, max: 4, step: .02, value: m.pos?.z || 1, oninput: (e) => zoom(+e.target.value) })),
      !m.wp.startsWith('s:') && h('label', { class: 'fld' }, h('span', {}, 'Mostrar inteiro, sem cortar', h('input', { type: 'checkbox', class: 'sw', checked: m.pos?.fit === 'contain', onchange: (e) => { m.pos = { x: 50, y: 50, z: 1, ...m.pos, fit: e.target.checked ? 'contain' : 'cover' }; call('pos', d.key, m.pos); } }))),
      h('button', { class: 'lk', onclick: () => call('pos', d.key, null) }, 'Voltar ao original')),
    h('section', {}, h('h3', {}, 'Área de trabalho'), h('label', { class: 'fld' }, h('span', {}, 'Esconder os ícones', h('input', { type: 'checkbox', class: 'sw', checked: S.desktop.hideIcons, onchange: (e) => call('desktopSet', { hideIcons: e.target.checked }) }))),
      h('p', {}, 'Deixa só o wallpaper e os widgets. Os arquivos continuam lá e voltam quando você desligar.')),
    m?.wp && h('section', {}, h('button', { class: 'btn', onclick: () => { call('apply', null, d.key); toast('Seu papel de parede do Windows voltou.'); } }, 'Voltar ao papel de parede do Windows')));

  const presets = m?.wp && presetStrip(d);

  return [h('h2', {}, 'Minha tela'), h('div', { class: 'setup' }, h('div', {}, fr,
    S.displays.length > 1 && h('div', { class: 'mons' }, S.displays.map((x) => h('button', { class: 'chip', 'aria-pressed': String(x.key === d.key), onclick: () => { mon = x.key; sel = null; render(); } }, `Tela ${x.n}${x.primary ? ' (principal)' : ''}`))),
    presets), side)];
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
  const up = S.update, UP = { procurando: 'Procurando versão nova…', baixando: `Baixando a versão ${up?.version} (${up?.progress}%)`, pronta: `Versão ${up?.version} pronta para instalar.`, atual: 'Você está na versão mais nova.', 'sem-versao': 'Ainda não há versão publicada para baixar.', erro: up?.msg, ocioso: 'O Vitral confere sozinho de tempos em tempos.' };
  return h('div', { class: 'set' }, h('h2', {}, 'Ajustes'),
    h('section', {}, h('h3', {}, 'Atualização'), sw('autoUpdate', 'Atualizar sozinho', 'Baixa a versão nova em segundo plano e instala quando a janela está fechada e o PC parado.'),
      opt(`Versão ${S.version}`, up ? UP[up.state] || '' : 'Só no app instalado no Windows.', up?.state === 'pronta' ? h('button', { class: 'btn pri', onclick: () => call('updateInstall') }, 'Reiniciar e atualizar') : h('div', { class: 'row' }, up?.state === 'erro' && h('button', { class: 'lk', onclick: () => call('updatePage') }, 'Baixar pelo navegador'), h('button', { class: 'btn', disabled: !up || ['procurando', 'baixando'].includes(up.state), onclick: () => call('updateCheck') }, 'Verificar agora')))),
    h('section', {}, h('h3', {}, 'Troca automática'), pick('rotate', 'Trocar sozinho', null, [[0, 'Nunca'], [15, 'A cada 15 minutos'], [60, 'A cada hora'], [240, 'A cada 4 horas'], [1440, 'Uma vez por dia']], true), pick('rotateFrom', 'Sortear entre', null, [['tudo', 'Toda a galeria'], ['meus', 'Só os que baixei ou importei'], ['favoritos', 'Só favoritos']])),
    h('section', {}, h('h3', {}, 'Desempenho'), sw('pauseFullscreen', 'Pausar em jogos e tela cheia'), sw('pauseMaximized', 'Pausar com janela maximizada'), sw('pauseBattery', 'Pausar na bateria'),
      pick('fps', 'Fluidez', 'Vale para os quadros da coleção. Menos quadros, menos uso da placa de vídeo.', [[15, 'Leve (15 fps)'], [30, 'Normal (30 fps)'], [60, 'Máxima (60 fps)']], true), pick('quality', 'Nitidez', null, [[.5, 'Leve'], [.75, 'Normal'], [1, 'Máxima']], true)),
    h('section', {}, h('h3', {}, 'Som'), opt('Volume dos vídeos', 'Em zero, os wallpapers ficam mudos.', h('input', { type: 'range', min: 0, max: 100, value: s.volume, 'aria-label': 'Volume', onchange: (e) => set({ volume: +e.target.value }) }))),
    h('section', {}, h('h3', {}, 'Clima'), opt(s.city ? s.city.name : 'Nenhuma cidade', 'Usada só para buscar a previsão no Open-Meteo.', h('div', {}, h('div', { class: 'row' }, inp, h('button', { class: 'btn', onclick: find }, 'Buscar')), res))),
    h('section', {}, h('h3', {}, 'App'), pick('theme', 'Aparência', null, [['claro', 'Clara'], ['escuro', 'Escura']]), sw('autostart', 'Abrir com o Windows', 'Seu wallpaper volta sozinho ao ligar o computador.'), sw('closeToTray', 'Fechar mantém o wallpaper', 'O X esconde a janela. O Vitral continua perto do relógio.'),
      opt('Pasta de dados', 'Onde ficam os wallpapers baixados.', h('button', { class: 'btn', onclick: () => call('folder') }, 'Abrir pasta'))));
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
  const bar = d.mode === 'barra';
  const set = (p) => call('dockSet', p);
  const chips = (label, key, options) => h('div', { class: 'opt' }, h('div', {}, h('b', {}, label)), h('div', { class: 'chips' }, options.map(([v, l]) => h('button', { class: 'chip', 'aria-pressed': String(d[key] === v), onclick: () => set({ [key]: v }) }, l))));
  const sw = (label, desc, on, fn) => h('div', { class: 'opt' }, h('div', {}, h('b', {}, label), desc && h('p', {}, desc)), h('input', { type: 'checkbox', class: 'sw', 'aria-label': label, checked: on, onchange: (e) => fn(e.target.checked) }));
  const SHOW = [['janelas', 'Janelas abertas'], ['nomes', 'Nomes das janelas'], ['musica', 'Música'], ['volume', 'Volume'], ['clima', 'Clima'], ['sistema', 'CPU e memória'], ['data', 'Data']];
  const FORMATS = [['dock', 'Dock flutuante', 'Ícones soltos no rodapé. Some quando uma janela está maximizada.'], ['barra', 'Barra de tarefas', 'Largura toda, com apps no centro, música e relógio.']];
  const winBar = h('section', { class: 'winbar box' });
  const drawWinBar = (t) => {
    const pick = (k, label, desc, options) => h('div', { class: 'opt' }, h('div', {}, h('b', {}, label), desc && h('p', {}, desc)), h('select', { 'aria-label': label, onchange: async (e) => { try { drawWinBar(await call('taskbarSet', k, +e.target.value)); } catch { toast('O Windows não deixou mudar isso.'); } } }, options.map(([v, l]) => { const o = h('option', { value: v }, l); o.selected = +t[k] === v; return o; })));
    winBar.replaceChildren(h('h3', {}, 'Barra do Windows'), h('p', { class: 'note' }, 'Para quem prefere continuar com a barra original, só mais limpa.'),
      (t.windows11 || !S.windows) && pick('align', 'Posição dos ícones', 'Windows 11', [[1, 'Centro'], [0, 'Esquerda']]),
      pick('search', 'Busca na barra', null, [[0, 'Escondida'], [1, 'Só o ícone'], [2, 'Caixa']]),
      pick('taskview', 'Botão "Visão de tarefas"', null, [[0, 'Escondido'], [1, 'Visível']]),
      pick('autohide', 'Esconder automaticamente', 'A barra só aparece quando o mouse encosta embaixo.', [[0, 'Não'], [1, 'Sim']]));
  };
  call('taskbar').then(drawWinBar);
  return [h('div', { class: 'head' }, h('h2', {}, 'Barra e dock'), h('span', { class: 'sp' }), h('button', { class: 'btn' + (d.on ? '' : ' pri'), onclick: () => set({ on: !d.on }) }, d.on ? 'Desligar' : 'Ligar')), onlyWin(),
    h('div', { class: 'formats' }, FORMATS.map(([v, l, t]) => h('button', { class: 'format', 'aria-pressed': String(d.mode === v), onclick: () => set({ mode: v }) }, h('div', { class: 'mock ' + v }, [1, 2, 3, 4, 5].map(() => h('i'))), h('b', {}, l), h('p', {}, t)))),
    bar && d.on && !d.hideBar && h('p', { class: 'aviso' }, 'A barra do Windows continua aparecendo, e a do Vitral fica logo acima dela. Ligue “Esconder a barra do Windows” para a sua ficar no rodapé.'),
    h('div', { class: 'set box' }, chips('Posição', 'pos', [['baixo', 'Embaixo'], ['cima', 'Em cima']]), chips('Visual', 'style', [['vidro', 'Vidro'], ['solido', 'Sólido'], ['claro', 'Claro'], ['limpo', 'Transparente']]),
      sw('Esconder a barra do Windows', 'Fica só a do Vitral. A do Windows volta sozinha se você desligar ou fechar o app.', d.hideBar, (v) => set({ hideBar: v })),
      bar && h('div', { class: 'opt' }, h('div', {}, h('b', {}, 'Mostrar na barra')), h('div', { class: 'chips' }, SHOW.map(([k, l]) => h('button', { class: 'chip', 'aria-pressed': String(d.show[k]), onclick: () => set({ show: { [k]: !d.show[k] } }) }, l))))),
    h('div', { class: 'two' }, h('section', { class: 'box' }, h('h3', {}, 'Fixados'), pins, h('button', { class: 'lk', onclick: () => call('pinFile') }, 'Fixar um arquivo .exe')), h('section', { class: 'box' }, h('h3', {}, 'Seus apps'), h('input', { type: 'search', placeholder: 'Buscar app', 'aria-label': 'Buscar app', value: aq, style: 'width:100%', oninput: (e) => { aq = e.target.value; fill(); } }), list)),
    h('p', { class: 'note' }, 'Com o dock ou a barra ligados, Ctrl + Alt + Espaço abre o menu com todos os apps.'), h('div', { class: 'set' }, winBar)];
}
function cursores() {
  const g = h('div', { class: 'curs' }), c = S.cursors;
  const act = async (f, ok) => { try { await f(); toast(ok); } catch { toast(S.windows ? 'Não consegui trocar o cursor. Veja a pasta de dados em Ajustes.' : 'Só funciona no Windows.'); } };
  call('cursors').then((r) => g.replaceChildren(...r.packs.map((p) => h('article', { class: r.on === p.id ? 'on' : '' }, p.own ? h('div', { class: 'cp' }, `${p.n} cursores`) : h('img', { class: 'cp ' + p.id, src: `cursores/${p.id}/previa.png`, alt: '' }), h('div', { class: 'lab' }, h('div', {}, h('b', {}, p.name), r.on === p.id && h('span', {}, 'Em uso')), p.own && h('button', { class: 'lk', onclick: () => call('cursorRemove', p.id) }, 'Remover'), h('button', { class: 'btn', disabled: r.on === p.id, onclick: () => act(() => call('cursorApply', p.id), 'Cursor trocado no Windows inteiro.') }, 'Usar'))))));
  return [h('h2', {}, 'Cursores'), h('p', { class: 'note' }, 'Vale para o Windows inteiro e continua mesmo com o Vitral fechado. O seu cursor atual fica guardado para voltar quando quiser.'), onlyWin(),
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
function explorar() {
  explore ||= createExplore({ h, icon, call, toast, apply: doApply, getState: () => S });
  explore.update();
  return explore.root;
}
const VIEWS = { explorar, galeria, setup, dock: dockV, cursores, melhorar, ajustes };
function render() {
  if (drag) return;
  document.documentElement.dataset.theme = S.settings.theme;
  stage?.destroy(); stage = null;
  minis.forEach((m) => m.destroy()); minis = [];
  badge();
  document.querySelectorAll('#nav button').forEach((b) => b.dataset.v === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const v = $('#view'), top = v.scrollTop; v.replaceChildren(...[VIEWS[view]()].flat().filter(Boolean)); v.scrollTop = top; mark();
}
function badge() {
  const b = $('#update');
  b.hidden = S.update?.state !== 'pronta';
  if (!b.hidden) b.textContent = `Atualizar para ${S.update.version}`;
}
function go(v) { view = v; sel = null; $('#view').scrollTop = 0; render(); $('#view').scrollTop = 0; }
$('#nav').addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (b) go(b.dataset.v); });
moldura.on('state', (n) => {
  const typing = document.activeElement?.matches?.('textarea,input[type=search],input[type=range],input[type=text],input[type=date],input[type=color]');
  S = n;
  if (drag) return;
  if (view === 'explorar') { badge(); explore?.update(); return; }
  if (typing) stage?.set(viewOf(curMon().key)), mark(); else render();
});
moldura.on('update', (u) => { S.update = u; badge(); if (view === 'ajustes' && !document.activeElement?.matches?.('input[type=text],input[type=range]')) render(); });
$('#update').addEventListener('click', () => call('updateInstall'));
moldura.on('stats', (d) => stage?.stats(d)); moldura.on('toast', toast);
let dc = 0; const files = (e) => [...e.dataTransfer.types].includes('Files');
addEventListener('dragenter', (e) => { if (files(e)) { dc++; $('#drop').classList.add('on'); } });
addEventListener('dragleave', (e) => { if (files(e) && --dc <= 0) { dc = 0; $('#drop').classList.remove('on'); } });
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', async (e) => { e.preventDefault(); dc = 0; $('#drop').classList.remove('on'); const p = [...e.dataTransfer.files].map((f) => moldura.pathOf(f)).filter(Boolean); if (p.length) { view = 'galeria'; imported(await call('drop', p)); } });
S = await call('get'); render();

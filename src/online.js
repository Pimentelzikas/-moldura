// Wallpapers da internet: busca no Wallhaven (API pública, só conteúdo livre) e baixa para a biblioteca.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const API_URL = 'https://wallhaven.cc/api/v1/search';
// O filtro "livre" do site ainda deixa passar imagem sensual; estes termos limpam isso.
const HIDE = ' -ecchi -cleavage -boobs -ass -bikini -lingerie -thighs -cheerleaders';

const CATS = [
  { id: 'alta', name: 'Em alta', q: '', sorting: 'toplist' },
  { id: 'anime', name: 'Anime', q: 'anime dark', categories: '010' },
  { id: 'pb', name: 'Preto e branco', q: 'monochrome' },
  { id: 'vermelho', name: 'Vermelho', q: 'red dark' },
  { id: 'japao', name: 'Japão', q: 'japan night', categories: '100' },
  { id: 'samurai', name: 'Samurai', q: 'samurai' },
  { id: 'carros', name: 'Carros', q: 'car night' },
  { id: 'neymar', name: 'Neymar', q: 'neymar' },
  { id: 'messi', name: 'Messi', q: 'lionel messi' },
  { id: 'cr7', name: 'CR7', q: 'cristiano ronaldo' },
  { id: 'cyber', name: 'Cyberpunk', q: 'cyberpunk' },
  { id: 'minimal', name: 'Minimal', q: 'minimalism dark', categories: '100' },
  { id: 'paisagem', name: 'Paisagem', q: 'nature landscape', categories: '100' },
  // segunda fileira da aba Explorar
  ...[['scarface', 'Scarface', 'scarface'], ['breaking', 'Breaking Bad', 'breaking bad'], ['peaky', 'Peaky Blinders', 'peaky blinders'],
    ['got', 'Game of Thrones', 'game of thrones'], ['stranger', 'Stranger Things', 'stranger things'], ['casapapel', 'La Casa de Papel', 'money heist'],
    ['round6', 'Round 6', 'squid game'], ['wandinha', 'Wandinha', 'wednesday addams'], ['tlou', 'The Last of Us', 'the last of us'],
    ['arcane', 'Arcane', 'arcane'], ['saul', 'Better Call Saul', 'better call saul'], ['vikings', 'Vikings', 'vikings ragnar'], ['dexter', 'Dexter', 'dexter morgan'],
    ['coringa', 'Coringa', 'joker'], ['aranha', 'Homem-Aranha', 'spider-man']].map(([id, name, q]) => ({ id, name, q, serie: true })),
];
const SORTS = ['favorites', 'toplist', 'date_added', 'random'];

// O site entende melhor inglês: troca as palavras mais comuns.
const PT = {
  carro: 'car', carros: 'car', moto: 'motorcycle', lua: 'moon', sol: 'sun', praia: 'beach', mar: 'ocean', floresta: 'forest', chuva: 'rain', neve: 'snow',
  cidade: 'city', flor: 'flower', flores: 'flowers', gato: 'cat', cachorro: 'dog', noite: 'night', montanha: 'mountain', japao: 'japan', espaco: 'space',
  estrelas: 'stars', preto: 'black', branco: 'white', vermelho: 'red', roxo: 'purple', azul: 'blue', rosa: 'pink', verde: 'green', fogo: 'fire', ceu: 'sky',
  caveira: 'skull', futebol: 'soccer', coringa: 'joker', dragao: 'dragon', lobo: 'wolf', leao: 'lion', menina: 'girl', garota: 'girl', garoto: 'boy', anjo: 'angel',
};
const translate = (q) => String(q).split(/\s+/).map((w) => PT[w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()] || w).join(' ').trim();

// Escolhe a proporção a partir da tela, para não vir imagem cortada.
function fitFor(px) {
  const w = px?.w || 1920, h = px?.h || 1080, r = w / h;
  const ratios = r > 2.1 ? '21x9,32x9' : r < 1 ? '9x16,10x16' : '16x9,16x10';
  const atleast = r > 2.1 ? '2560x1080' : r < 1 ? '1080x1920' : '1920x1080';
  return { ratios, atleast };
}

function buildUrl({ cat, q, sort, page, seed, px }) {
  const c = CATS.find((x) => x.id === cat);
  const text = q ? translate(q).slice(0, 80) : c?.q || '';
  const sorting = SORTS.includes(sort) ? sort : c?.sorting || 'favorites';
  const p = new URLSearchParams({ q: (text + HIDE).trim(), categories: (!q && c?.categories) || '111', purity: '100', sorting, ...fitFor(px) });
  if (sorting === 'toplist') p.set('topRange', '1M');
  if (sorting === 'random' && /^[A-Za-z0-9]{6}$/.test(seed || '')) p.set('seed', seed);
  p.set('page', String(Math.max(1, Math.min(500, +page || 1))));
  return API_URL + '?' + p;
}

const okImage = (u) => /^https:\/\/w\.wallhaven\.cc\/full\/[a-z0-9]{2}\/wallhaven-[a-z0-9]+\.(jpg|jpeg|png)$/i.test(u);
const okThumb = (u) => /^https:\/\/th\.wallhaven\.cc\/(lg|orig|small)\/[a-z0-9]{2}\/[a-z0-9]+\.(jpg|jpeg|png)$/i.test(u);

module.exports = ({ fetch, state, libDir, addToLibrary, screenPx }) => {
  const seen = new Map(); // id -> dados da última busca; a interface só manda o id
  const inflight = new Map();

  async function get(url, ms) {
    const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'Moldura' } });
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
    return r;
  }

  async function search(opts = {}) {
    let j;
    try { j = await (await get(buildUrl({ ...opts, px: screenPx() }), 20000)).json(); }
    catch (e) { return { error: e.status === 429 ? 'Muitas buscas seguidas. Espere um minutinho.' : 'Sem resposta do Wallhaven. Confira a internet e tente de novo.' }; }
    const items = [];
    for (const x of j.data || []) {
      const id = String(x.id || ''), thumb = x.thumbs?.large;
      if (!/^[a-z0-9]{4,8}$/i.test(id) || x.purity !== 'sfw' || !okImage(x.path) || !okThumb(thumb)) continue;
      if (seen.size > 3000) seen.delete(seen.keys().next().value);
      seen.set(id, { path: x.path, size: +x.file_size || 0 });
      items.push({ id, thumb, res: String(x.resolution || ''), page: `https://wallhaven.cc/w/${id}` });
    }
    return { items, page: +j.meta?.current_page || 1, last: +j.meta?.last_page || 1, seed: j.meta?.seed || null };
  }

  const have = (id) => state().library.find((x) => x.wh === id);

  async function fetchImage(id, title) {
    const old = have(id);
    if (old) return old.id;
    const it = seen.get(id);
    if (!it) throw new Error('Faça a busca de novo e tente outra vez.');
    if (it.size > 60e6) throw new Error('Essa imagem é grande demais (mais de 60 MB).');
    const r = await get(it.path, 180000);
    if (!/^image\/(jpeg|png)/.test(r.headers.get('content-type') || '')) throw new Error('O site não devolveu uma imagem.');
    const buf = Buffer.from(await r.arrayBuffer());
    if (!buf.length || buf.length > 60e6) throw new Error('Download incompleto.');
    const ext = path.extname(new URL(it.path).pathname).slice(1).toLowerCase();
    const file = crypto.randomUUID() + '.' + ext;
    await fs.promises.writeFile(path.join(libDir(), file), buf);
    return addToLibrary({ file, type: 'image', title: String(title || 'Wallpaper').slice(0, 80), wh: id });
  }

  function download(id, title) {
    id = String(id);
    if (!inflight.has(id)) inflight.set(id, fetchImage(id, title).finally(() => inflight.delete(id)));
    return inflight.get(id);
  }

  return { search, download, cats: () => CATS.map(({ id, name, serie }) => ({ id, name, serie: !!serie })) };
};
Object.assign(module.exports, { buildUrl, translate, fitFor, okImage, okThumb });

// Aba Explorar: wallpapers da internet. O painel é montado uma vez e só é atualizado depois.
const SORTS = [['', 'Melhores'], ['favorites', 'Mais curtidos'], ['toplist', 'Em alta no mês'], ['date_added', 'Novos'], ['random', 'Surpresa']];

export function createExplore({ h, icon, call, toast, apply, getState }) {
  const ex = { cat: 'alta', q: '', sort: '', items: [], page: 0, last: 1, seed: '', loading: false, error: '', run: 0, started: false };
  const busy = new Set();
  let cats = [], qt;

  const chips = h('div', { class: 'cats' });
  const grid = h('div', { class: 'grid web' });
  const more = h('div', { class: 'more' });
  const search = h('input', { type: 'search', placeholder: 'Buscar: lua, carro, gato, anime…', 'aria-label': 'Buscar wallpapers na internet', oninput: (e) => { ex.q = e.target.value.trim(); clearTimeout(qt); qt = setTimeout(reload, 700); } });
  const sort = h('select', { 'aria-label': 'Ordem', onchange: (e) => { ex.sort = e.target.value; reload(); } }, SORTS.map(([v, l]) => h('option', { value: v }, l)));
  const root = h('div', { class: 'explore' },
    h('div', { class: 'head' }, h('h2', {}, 'Explorar'), h('span', { class: 'sp' }), search, sort),
    chips, grid, more,
    h('p', { class: 'credit' }, 'Imagens do Wallhaven, enviadas pela comunidade. Use no seu computador; os direitos são de quem criou.'));

  const chip = (c) => h('button', { class: 'chip', 'aria-pressed': String(!ex.q && c.id === ex.cat), onclick: () => { ex.cat = c.id; ex.q = ''; search.value = ''; reload(); } }, c.name);
  const drawChips = () => chips.replaceChildren(
    h('div', { class: 'bar' }, cats.filter((c) => !c.serie).map(chip)),
    h('small', {}, 'Filmes e séries'),
    h('div', { class: 'bar' }, cats.filter((c) => c.serie).map(chip)));

  function drawMore() {
    const retry = h('button', { class: 'btn', onclick: () => load() }, ex.error ? 'Tentar de novo' : 'Carregar mais');
    if (ex.loading) more.replaceChildren(h('span', {}, 'Buscando…'));
    else if (ex.error) more.replaceChildren(h('span', {}, ex.error), retry);
    else if (ex.started && !ex.items.length) more.replaceChildren(h('span', {}, 'Nada encontrado. Tente outra palavra, de preferência em inglês.'));
    else if (ex.page < ex.last) more.replaceChildren(retry);
    else more.replaceChildren();
  }

  const libOf = (id) => getState().library.find((x) => x.wh === id);
  // nome bonito para a galeria: a busca ou a categoria, sem o código do site
  const title = () => (ex.q || cats.find((c) => c.id === ex.cat)?.name || 'Wallpaper').replace(/^./, (c) => c.toUpperCase());

  async function get(it) {
    busy.add(it.id); mark();
    const r = await call('download', it.id, title()).catch(() => ({ error: 'Não consegui baixar.' }));
    busy.delete(it.id); mark();
    if (r.error) toast(r.error);
    return r.ok;
  }
  async function use(it) { if (busy.has(it.id)) return; const id = await get(it); if (id) apply(id); }
  async function love(it) {
    if (busy.has(it.id)) return;
    const had = libOf(it.id), id = had?.id || await get(it);
    if (!id) return;
    const on = getState().favorites.includes(id);
    await call('fav', id);
    toast(on ? 'Tirado dos favoritos.' : 'Salvo nos favoritos.');
  }

  function card(it) {
    const pic = h('button', { class: 'pic', 'aria-label': `Usar wallpaper ${it.id}`, onclick: () => use(it) }, h('img', { src: it.thumb, alt: '', loading: 'lazy' }), h('span', { class: 'state' }));
    const heart = h('button', { class: 'heart', 'aria-label': 'Favoritar', onclick: () => love(it) }, icon('heart'));
    return h('article', { class: 'card web', 'data-wh': it.id }, pic, heart,
      h('button', { class: 'res', title: 'Ver no Wallhaven', onclick: () => call('webPage', it.id) }, it.res.replace('x', ' × ')));
  }
  function mark() {
    const s = getState();
    for (const c of grid.children) {
      const id = c.dataset.wh, lib = libOf(id), on = lib && s.displays.some((d) => s.monitors[d.key]?.wp === lib.id);
      c.classList.toggle('on', !!on); c.classList.toggle('busy', busy.has(id));
      c.querySelector('.heart').classList.toggle('sel', !!lib && s.favorites.includes(lib.id));
      c.querySelector('.state').textContent = busy.has(id) ? 'Baixando…' : on ? 'Na sua tela' : lib ? 'Baixado' : '';
    }
  }

  async function load() {
    if (ex.loading) return;
    const run = ex.run;
    ex.loading = true; ex.error = ''; drawMore();
    const r = await call('search', { cat: ex.cat, q: ex.q, sort: ex.sort, page: ex.page + 1, seed: ex.seed }).catch(() => ({ error: 'A busca falhou.' }));
    if (run !== ex.run) return; // ela já mudou de categoria
    ex.loading = false; ex.started = true;
    if (r.error) ex.error = r.error;
    else {
      const have = new Set(ex.items.map((x) => x.id)), fresh = r.items.filter((x) => !have.has(x.id));
      ex.items.push(...fresh); ex.page = r.page; ex.last = r.last; ex.seed = r.seed || ex.seed;
      grid.append(...fresh.map(card)); mark();
    }
    drawMore();
    // se a tela é alta e a primeira página não encheu, o fim continua visível
    if (!ex.error && seen) setTimeout(() => seen && near(), 300);
  }
  function reload() {
    ex.run++; Object.assign(ex, { items: [], page: 0, last: 1, seed: '', loading: false, error: '', started: false });
    grid.replaceChildren(); drawChips(); load();
  }
  // carrega a próxima página sozinho quando chega perto do fim
  let seen = false;
  const near = () => { if (root.isConnected && ex.started && !ex.error && ex.page < ex.last) load(); };
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen) near(); }, { rootMargin: '400px' }).observe(more);

  call('onlineCats').then((c) => { cats = c; drawChips(); load(); });
  return { root, update: mark };
}

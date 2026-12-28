const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const createOnline = require('../src/online.js');
const { buildUrl, translate, fitFor, okImage, okThumb } = createOnline;

const IMG = 'https://w.wallhaven.cc/full/ab/wallhaven-ab12cd.jpg';
const item = (o) => ({ id: 'ab12cd', purity: 'sfw', path: IMG, file_size: 10, resolution: '1920x1080', thumbs: { large: 'https://th.wallhaven.cc/lg/ab/ab12cd.jpg' }, ...o });
const res = (body, type = 'application/json') => ({ ok: true, status: 200, headers: { get: () => type }, json: async () => body, arrayBuffer: async () => Buffer.from(body) });

function make(replies) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moldura-')), state = { library: [] }, urls = [];
  const online = createOnline({
    fetch: async (u) => { urls.push(u); return replies(u); }, state: () => state, libDir: () => dir, screenPx: () => ({ w: 1920, h: 1080 }),
    addToLibrary: (e) => { state.library.push({ id: 'u:1', ...e }); return 'u:1'; },
  });
  return { online, state, urls, dir };
}

test('a busca pede só conteúdo livre e esconde termos sensuais', () => {
  const u = new URL(buildUrl({ q: 'lua vermelha', px: { w: 1920, h: 1080 } }));
  assert.equal(u.searchParams.get('purity'), '100');
  assert.match(u.searchParams.get('q'), /^moon .* -lingerie/);
  assert.equal(u.searchParams.get('atleast'), '1920x1080');
});
test('tradução, formato da tela e endereços aceitos', () => {
  assert.equal(translate('Japão noite'), 'japan night');
  assert.equal(fitFor({ w: 3440, h: 1440 }).ratios, '21x9,32x9');
  assert.equal(fitFor({ w: 1080, h: 1920 }).ratios, '9x16,10x16');
  assert.ok(okImage(IMG));
  assert.ok(!okImage('https://w.wallhaven.cc.evil.example/full/ab/wallhaven-ab12cd.jpg'));
  assert.ok(!okThumb('http://th.wallhaven.cc/lg/ab/ab12cd.jpg'));
});
test('a busca descarta resultado que não é livre ou vem de outro endereço', async () => {
  const { online } = make(() => res({ data: [item(), item({ id: 'zz99zz', purity: 'sketchy' }), item({ id: 'qq11qq', path: 'https://evil.example/x.jpg' })], meta: { current_page: 1, last_page: 3 } }));
  const r = await online.search({ cat: 'anime' });
  assert.deepEqual(r.items.map((i) => i.id), ['ab12cd']);
  assert.equal(r.last, 3);
});
test('erro de rede vira mensagem', async () => {
  const { online } = make(() => ({ ok: false, status: 429 }));
  assert.match((await online.search({})).error, /Espere/);
});
test('baixa uma vez e reaproveita', async () => {
  const { online, state, urls, dir } = make((u) => (u === IMG ? res('jpg-de-teste', 'image/jpeg') : res({ data: [item()] })));
  await online.search({});
  assert.equal(await online.download('ab12cd', 'Lua'), 'u:1');
  assert.equal(await online.download('ab12cd', 'Lua'), 'u:1');
  assert.equal(state.library.length, 1);
  assert.equal(urls.filter((u) => u === IMG).length, 1);
  assert.equal(fs.readFileSync(path.join(dir, state.library[0].file), 'utf8'), 'jpg-de-teste');
});
test('não grava o que não é imagem, nem baixa o que não veio da busca', async () => {
  const { online, state } = make((u) => (u === IMG ? res('<html>', 'text/html') : res({ data: [item()] })));
  await assert.rejects(online.download('ab12cd'), /busca/);
  await online.search({});
  await assert.rejects(online.download('ab12cd'), /imagem/);
  assert.equal(state.library.length, 0);
});

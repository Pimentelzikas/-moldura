const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const createUpdater = require('../src/updater.js');

const BODY = Buffer.from('instalador de teste');
const SHA = crypto.createHash('sha256').update(BODY).digest('hex');
const latest = (o = {}) => ({ version: '0.3.9', sha256: SHA, size: BODY.length, ...o });

function make({ info = latest(), status = 200, idle = true, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moldura-')) } = {}) {
  const calls = { run: [], quit: 0, downloads: 0, urls: [] };
  let tried = null;
  const up = createUpdater({
    version: '0.3.0', repo: 'x/y', dir, log: () => {}, onStatus: () => {}, auto: () => true, canInstall: () => idle,
    memory: { get: () => tried, set: (v) => { tried = v; } }, run: (f, a) => calls.run.push(a), quit: () => calls.quit++,
    fetch: async (u) => {
      calls.urls.push(u);
      if (u.endsWith('/latest.json')) return { ok: status === 200, status, json: async () => info };
      calls.downloads++;
      return { ok: true, status: 200, body: [BODY] };
    },
  });
  return { up, calls, dir };
}

test('compara versões', () => {
  assert.ok(createUpdater.newer('0.3.10', '0.3.9'));
  assert.ok(createUpdater.newer('v1.0.0', '0.9.9'));
  assert.ok(!createUpdater.newer('0.3.0', '0.3.0'));
  assert.ok(!createUpdater.newer('lixo', '0.3.0'));
});
test('baixa, confere e instala em silêncio uma vez só', async () => {
  const { up, calls } = make();
  await up.check();
  assert.deepEqual(calls.run, [['/S', '/OCULTO']]);
  assert.equal(calls.quit, 1);
  up.maybeInstall();
  assert.equal(calls.run.length, 1);
});
test('não instala enquanto o PC está em uso, mas aceita o clique', async () => {
  const { up, calls } = make({ idle: false });
  assert.equal((await up.check()).state, 'pronta');
  assert.equal(calls.run.length, 0);
  assert.ok(up.install(true));
  assert.deepEqual(calls.run[0], ['/S', '/ABRIR']);
});
test('recusa arquivo que não bate com o publicado, ou sem assinatura', async () => {
  for (const o of [{ sha256: '0'.repeat(64) }, { sha256: undefined }, { sha256: 'abc' }]) {
    const { up, calls } = make({ info: latest(o) });
    assert.equal((await up.check()).state, 'erro');
    assert.equal(calls.run.length, 0);
  }
});
test('não usa a API (tem limite de consultas) e baixa da versão exata', async () => {
  const { up, calls } = make({ idle: false });
  await up.check();
  assert.deepEqual(calls.urls, ['https://github.com/x/y/releases/latest/download/latest.json', 'https://github.com/x/y/releases/download/v0.3.9/Moldura-Setup.exe']);
});
test('versão estranha no latest.json não vira endereço', async () => {
  const { up, calls } = make({ info: latest({ version: '9.9.9/../../evil' }) });
  assert.equal((await up.check()).state, 'atual');
  assert.equal(calls.downloads, 0);
});
test('limite do GitHub vira aviso para esperar', async () => {
  const s = await make({ status: 429 }).up.check();
  assert.equal(s.state, 'erro');
  assert.match(s.msg, /esperar/);
});
test('instalador trocado em disco não roda', async () => {
  const { up, calls, dir } = make({ idle: false });
  await up.check();
  fs.writeFileSync(path.join(dir, fs.readdirSync(dir)[0]), 'trocado');
  assert.ok(!up.install(true));
  assert.equal(calls.run.length, 0);
});
test('não baixa de novo o que já está no disco', async () => {
  const first = make({ idle: false });
  await first.up.check();
  const second = make({ idle: false, dir: first.dir });
  assert.equal((await second.up.check()).state, 'pronta');
  assert.equal(second.calls.downloads, 0);
});
test('sem versão publicada não é erro', async () => {
  assert.equal((await make({ status: 404 }).up.check()).state, 'sem-versao');
});

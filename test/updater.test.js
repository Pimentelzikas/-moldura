const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const createUpdater = require('../src/updater.js');

const BODY = Buffer.from('instalador de teste');
const SHA = crypto.createHash('sha256').update(BODY).digest('hex');
const release = (o = {}) => ({ tag_name: 'v0.3.9', assets: [{ name: 'Moldura-Setup.exe', size: BODY.length, digest: 'sha256:' + SHA, browser_download_url: 'https://github.com/x/y/releases/download/v0.3.9/Moldura-Setup.exe', ...o }] });

function make({ rel = release(), status = 200, idle = true, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moldura-')) } = {}) {
  const calls = { run: [], quit: 0, downloads: 0 };
  let tried = null;
  const up = createUpdater({
    version: '0.3.0', repo: 'x/y', dir, log: () => {}, onStatus: () => {}, auto: () => true, canInstall: () => idle,
    memory: { get: () => tried, set: (v) => { tried = v; } }, run: (f, a) => calls.run.push(a), quit: () => calls.quit++,
    fetch: async (u) => {
      if (u.includes('api.github.com')) return { ok: status === 200, status, json: async () => rel };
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
  for (const o of [{ digest: 'sha256:' + '0'.repeat(64) }, { digest: undefined }, { browser_download_url: 'https://evil.example/x.exe' }]) {
    const { up, calls } = make({ rel: release(o) });
    assert.equal((await up.check()).state, 'erro');
    assert.equal(calls.run.length, 0);
  }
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

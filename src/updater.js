// Atualização automática: olha a última versão publicada no GitHub, baixa o instalador,
// confere a assinatura SHA-256 e instala em silêncio quando não atrapalha.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const SETUP = 'Moldura-Setup.exe';
const parse = (v) => { const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v || '').trim()); return m && m.slice(1).map(Number); };
function newer(a, b) { // a é mais nova que b?
  const x = parse(a), y = parse(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

module.exports = ({ version, repo, dir, fetch, run, quit, log, onStatus, auto, canInstall, memory }) => {
  let status = { state: 'ocioso', version: null, progress: 0 };
  let ready = null, busy = false;
  const set = (p) => { status = { ...status, ...p }; onStatus(status); };

  async function get(url, ms, accept) {
    const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'Moldura', Accept: accept || 'application/vnd.github+json' } });
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
    return r;
  }

  const hashOf = (file) => { try { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); } catch { return ''; } };

  async function download(asset, sha, ver) {
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `Moldura-Setup-${ver}.exe`), part = file + '.baixando';
    if (hashOf(file) === sha) return file; // já tinha baixado antes de o app fechar
    for (const f of fs.readdirSync(dir)) fs.rmSync(path.join(dir, f), { force: true, recursive: true });
    const r = await get(asset.browser_download_url, 20 * 60000, 'application/octet-stream');
    const hash = crypto.createHash('sha256'), out = fs.openSync(part, 'w');
    let got = 0, shown = 0;
    try {
      for await (const chunk of r.body) {
        const b = Buffer.from(chunk);
        hash.update(b); fs.writeSync(out, b); got += b.length;
        const pct = asset.size ? Math.floor((got / asset.size) * 100) : 0;
        if (pct >= shown + 5) { shown = pct; set({ progress: Math.min(100, pct) }); }
      }
    } finally { fs.closeSync(out); }
    if (hash.digest('hex') !== sha) { fs.rmSync(part, { force: true }); throw new Error('o arquivo baixado não bate com o publicado'); }
    fs.renameSync(part, file);
    return file;
  }

  async function check(manual) {
    if (busy) return status;
    if (!repo) { set({ state: 'desligado' }); return status; }
    busy = true;
    try {
      if (!ready) set({ state: 'procurando', progress: 0 });
      const rel = await (await get(`https://api.github.com/repos/${repo}/releases/latest`, 20000)).json();
      const ver = String(rel.tag_name || '').replace(/^v/, '');
      if (!newer(ver, version)) { ready = null; set({ state: 'atual', version: null }); return status; }
      if (ready?.version !== ver) {
        const asset = (rel.assets || []).find((a) => a.name === SETUP);
        if (!asset || !String(asset.browser_download_url).startsWith('https://github.com/')) throw new Error('a versão nova não tem instalador');
        const sha = /^sha256:([0-9a-f]{64})$/i.exec(asset.digest || '')?.[1]?.toLowerCase();
        if (!sha) throw new Error('a versão nova veio sem verificação de segurança');
        ready = null;
        set({ state: 'baixando', version: ver, progress: 0 });
        ready = { version: ver, file: await download(asset, sha, ver), sha };
      }
      set({ state: 'pronta', version: ver, progress: 100 });
    } catch (e) {
      // 404 = ainda não há versão publicada, ou o repositório é privado.
      if (e.status === 404) set({ state: 'sem-versao', version: null });
      else { log('atualização', e); if (!ready) set({ state: 'erro', version: null, msg: e.status === 403 ? 'O GitHub pediu para esperar um pouco.' : 'Não consegui verificar agora.' }); }
    } finally { busy = false; }
    if (!manual) maybeInstall();
    return status;
  }

  // open = reabrir com a janela na frente; senão volta quietinho na bandeja.
  function install(open) {
    if (!ready) return false;
    // Confere de novo: o arquivo ficou em disco esperando a hora de instalar.
    if (hashOf(ready.file) !== ready.sha) { ready = null; set({ state: 'erro', msg: 'O instalador baixado sumiu ou mudou.' }); return false; }
    memory.set(ready.version);
    try { run(ready.file, ['/S', open ? '/ABRIR' : '/OCULTO']); }
    catch (e) { log('atualização', e); set({ state: 'erro', msg: 'O Windows não deixou instalar.' }); return false; }
    quit();
    return true;
  }

  // Instala sozinho só uma vez por versão, para não entrar em laço se algo falhar.
  function maybeInstall() {
    if (ready && auto() && memory.get() !== ready.version && canInstall()) install(false);
  }

  return { check, install, maybeInstall, status: () => status };
};
module.exports.newer = newer;

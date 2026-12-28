// Apps da Microsoft Store: o ícone não está no .exe, está nas imagens do pacote (AppxManifest.xml).
const fs = require('fs'), path = require('path');

const rank = (f) => {
  const size = +(/targetsize-(\d+)/i.exec(f)?.[1] || 0), scale = +(/scale-(\d+)/i.exec(f)?.[1] || 0);
  if (/contrast-/i.test(f)) return -1;
  if (size) return (size >= 40 && size <= 96 ? 1000 - size : size) + (/unplated/i.test(f) ? 2000 : 0);
  return scale ? 500 - Math.abs(200 - scale) : 1;
};

// dir = pasta do pacote. Devolve o caminho da melhor versão do logo pequeno, ou null.
function packageLogo(dir) {
  try {
    const xml = fs.readFileSync(path.join(dir, 'AppxManifest.xml'), 'utf8');
    const rel = (/Square44x44Logo="([^"]+)"/.exec(xml) || /<Logo>([^<]+)<\/Logo>/.exec(xml))?.[1];
    if (!rel) return null;
    const full = path.resolve(dir, ...rel.split(/[\\/]/));
    if (!full.startsWith(path.resolve(dir) + path.sep)) return null;
    const folder = path.dirname(full), ext = path.extname(full).toLowerCase(), base = path.basename(full, path.extname(full)).toLowerCase();
    const found = fs.readdirSync(folder).filter((f) => { const n = f.toLowerCase(); return n === base + ext || (n.startsWith(base + '.') && n.endsWith(ext)); })
      .sort((a, b) => rank(b) - rank(a));
    return found.length ? path.join(folder, found[0]) : null;
  } catch { return null; }
}

// pasta do pacote a partir do .exe de um app da Loja
function packageDir(exe) {
  if (!/[\\/]windowsapps[\\/]/i.test(exe)) return null;
  for (let d = path.dirname(exe), i = 0; i < 4; i++, d = path.dirname(d)) if (fs.existsSync(path.join(d, 'AppxManifest.xml'))) return d;
  return null;
}

module.exports = { packageLogo, packageDir };

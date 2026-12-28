// Dock, menu de apps, cursores, melhoria por IA, música e importação do Wallpaper Engine.
const { app, BrowserWindow, dialog, screen, shell, nativeImage, net, globalShortcut } = require('electron');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { spawn, execFile } = require('child_process');
const win32 = require('./win32');
const SRC = __dirname, SYS = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32');
const PS = path.join(SYS, 'WindowsPowerShell', 'v1.0', 'powershell.exe');

module.exports = (ctx) => {
  const { S, log, changed, guard, addFile, toast } = ctx;
  const DATA = app.getPath('userData');
  const run = (exe, args, opt = {}) => new Promise((ok, no) => execFile(exe, args, { windowsHide: true, maxBuffer: 2e7, ...opt }, (e, out) => (e ? no(e) : ok(out))));

  // ---- lista de apps instalados ----
  let apps = null;
  async function listApps() {
    if (apps) return apps;
    const out = new Map();
    const walk = (dir, depth = 0) => {
      let l = []; try { l = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const f of l) {
        const p = path.join(dir, f.name);
        if (f.isDirectory() && depth < 4) walk(p, depth + 1);
        else if (/\.lnk$/i.test(f.name)) {
          const name = f.name.slice(0, -4);
          if (/uninstall|desinstalar|readme|leia-?me|release notes|website|documenta/i.test(name) || out.has(name.toLowerCase())) continue;
          let target = ''; try { target = shell.readShortcutLink(p).target; } catch {}
          if (/\.(url|chm|txt|html?|pdf)$/i.test(target)) continue;
          out.set(name.toLowerCase(), { id: 'l:' + p, name, open: p, icon: /\.exe$/i.test(target) && fs.existsSync(target) ? target : p });
        }
      }
    };
    if (win32.isWin) {
      for (const b of [process.env.APPDATA, process.env.ProgramData]) if (b) walk(path.join(b, 'Microsoft', 'Windows', 'Start Menu', 'Programs'));
      try { // apps da Microsoft Store
        const o = await run(PS, ['-NoProfile', '-NonInteractive', '-Command', "$j=ConvertTo-Json @(Get-StartApps|Select-Object Name,AppID) -Compress;[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($j))"], { timeout: 20000 });
        for (const a of JSON.parse(Buffer.from(o.trim(), 'base64').toString('utf8'))) {
          const k = String(a.Name).toLowerCase();
          if (/![^\\]+$/.test(a.AppID) && !out.has(k)) out.set(k, { id: 's:' + a.AppID, name: String(a.Name), store: a.AppID });
        }
      } catch (e) { log('apps da loja', e); }
    }
    return (apps = [...out.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
  }
  const icons = new Map();
  async function iconOf(a) {
    if (!a?.icon) return null;
    if (!icons.has(a.icon)) { try { icons.set(a.icon, (await app.getFileIcon(a.icon, { size: 'large' })).toDataURL()); } catch { icons.set(a.icon, null); } }
    return icons.get(a.icon);
  }
  const custom = (id) => (id.startsWith('f:') ? { id, name: path.basename(id.slice(2)).replace(/\.(exe|lnk)$/i, ''), open: id.slice(2), icon: id.slice(2) } : null);
  const findApp = async (id) => (S().dock.pins.includes(id) && custom(id)) || (await listApps()).find((a) => a.id === id);
  async function openApp(id) {
    const a = await findApp(String(id));
    if (!a) return;
    if (a.store) spawn('explorer.exe', ['shell:AppsFolder\\' + a.store], { detached: true, stdio: 'ignore' }).unref();
    else { const e = await shell.openPath(a.open); if (e) toast(`Não consegui abrir ${a.name}.`); }
    menu?.hide();
  }

  // ---- dock ----
  let dock = null, menu = null, hidden = false, music = { title: '', artist: '', playing: false };
  const DH = 96;
  const dockItems = async () => Promise.all(S().dock.pins.map(async (id) => { const a = await findApp(id); return a && { id, name: a.name, icon: await iconOf(a) }; })).then((l) => l.filter(Boolean));
  const dockView = async () => ({ items: await dockItems(), style: S().dock.style, music });
  function placeDock() {
    if (!dock || dock.isDestroyed()) return;
    const a = screen.getPrimaryDisplay().workArea, w = Math.min(a.width, 240 + S().dock.pins.length * 58 + (music.title ? 268 : 0));
    dock.setBounds({ x: Math.round(a.x + (a.width - w) / 2), y: a.y + a.height - DH, width: w, height: DH });
  }
  async function pushDock() { if (dock && !dock.isDestroyed()) { placeDock(); const v = await dockView(); if (dock && !dock.isDestroyed()) dock.webContents.send('dock', v); } }
  const small = (file, o) => { const w = new BrowserWindow({ frame: false, transparent: true, resizable: false, skipTaskbar: true, show: false, hasShadow: false, maximizable: false, fullscreenable: false, webPreferences: { preload: path.join(SRC, 'preload-dock.js') }, ...o }); guard(w); w.loadURL('moldura://app/' + file); return w; };
  function syncDock() {
    if (S().dock.on && !dock) {
      dock = small('dock.html', { width: 400, height: DH, focusable: false, alwaysOnTop: true });
      dock.setAlwaysOnTop(true, 'pop-up-menu'); hidden = false;
      dock.webContents.on('did-finish-load', async () => { await pushDock(); dock?.showInactive(); });
      dock.on('closed', () => { dock = null; });
      menu = small('menu.html', { width: 620, height: 560, alwaysOnTop: true });
      menu.on('blur', () => menu?.hide()); menu.on('closed', () => { menu = null; });
      globalShortcut.register('Control+Alt+Space', toggleMenu);
    } else if (!S().dock.on && dock) { globalShortcut.unregister('Control+Alt+Space'); menu?.destroy(); dock.destroy(); dock = menu = null; }
    else pushDock();
  }
  function toggleMenu() {
    if (!menu) return;
    if (menu.isVisible()) return menu.hide();
    const a = screen.getPrimaryDisplay().workArea;
    menu.setPosition(Math.round(a.x + (a.width - 620) / 2), a.y + a.height - DH - 566);
    menu.webContents.send('menu', S().dock.pins); menu.show(); menu.focus();
  }
  // Some quando há janela maximizada ou jogo; volta ao encostar o mouse embaixo.
  setInterval(() => {
    if (!dock || dock.isDestroyed()) return;
    let fg = null; try { fg = win32.foreground(); } catch {}
    const d = screen.getPrimaryDisplay(), b = win32.isWin ? screen.dipToScreenRect(null, d.bounds) : d.bounds;
    const full = !!fg && fg.rect.left <= b.x && fg.rect.top <= b.y && fg.rect.right >= b.x + b.width && fg.rect.bottom >= b.y + b.height;
    const cover = !!fg && (full || fg.zoomed), m = screen.getCursorScreenPoint(), r = dock.getBounds();
    const near = !full && m.x >= r.x && m.x <= r.x + r.width && m.y >= (hidden ? r.y + r.height - 5 : r.y) && m.y <= r.y + r.height + 2;
    const h = cover && !near;
    if (h !== hidden) { hidden = h; h ? dock.hide() : dock.showInactive(); }
  }, 300);

  // ---- música (sessão de mídia do Windows) ----
  let mp = null;
  function syncMusic() {
    const need = win32.isWin && (S().dock.on || Object.values(S().widgets).flat().some((w) => w.type === 'musica'));
    if (!need && mp) { mp.kill(); mp = null; }
    if (!need || mp) return;
    const me = mp = spawn(PS, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(SRC, 'media.ps1'), '-ParentId', String(process.pid)], { windowsHide: true });
    let buf = '';
    me.stdout.on('data', (d) => {
      buf += d; const l = buf.split(/\r?\n/); buf = l.pop();
      for (const x of l) if (x.trim()) try { music = JSON.parse(Buffer.from(x.trim(), 'base64').toString('utf8')); ctx.onMusic(music); pushDock(); } catch {}
    });
    me.stderr.once('data', (d) => log('música', String(d).slice(0, 600)));
    me.on('error', (e) => log('música', e));
    me.on('exit', () => { if (mp === me) setTimeout(() => { if (mp === me) mp = null; }, 60000); });
  }

  // ---- cursores ----
  const ROLES = ['Arrow', 'Hand', 'IBeam', 'Crosshair', 'UpArrow', 'SizeAll', 'SizeWE', 'SizeNS', 'SizeNWSE', 'SizeNESW', 'Wait', 'AppStarting', 'Help', 'No'];
  const BUILTIN = { vinho: 'Vinho', carvao: 'Carvão', papel: 'Papel' };
  const CURDIR = path.join(DATA, 'cursores');
  const HINT = [['AppStarting', /appstart|working|background|trabalh/], ['SizeNWSE', /nwse|size1|dgn1|diag.*1|diagonal.*1/], ['SizeNESW', /nesw|size2|dgn2|diag.*2|diagonal.*2/], ['SizeWE', /(size|_|-|^)(we|ew)\b|horz|horiz/], ['SizeNS', /(size|_|-|^)ns\b|vert/], ['SizeAll', /sizeall|move|mover/], ['Hand', /hand|link|mao|mão/], ['IBeam', /ibeam|beam|text/], ['Crosshair', /cross|precis/], ['UpArrow', /uparrow|up|altern/], ['Help', /help|ajuda|question/], ['No', /unavail|forbid|^no\b|not/], ['Wait', /wait|busy|load|ocupad/], ['Arrow', /arrow|normal|pointer|default|cursor|seta/]];
  const packs = () => [...Object.entries(BUILTIN).map(([id, name]) => ({ id, name })), ...S().cursors.packs.map((p) => ({ id: p.id, name: p.name, own: true, n: Object.keys(p.map).length }))];
  function applyCursor(id) {
    if (!win32.isWin) throw new Error('só no Windows');
    let map;
    if (BUILTIN[id]) {
      const dir = path.join(CURDIR, id); fs.mkdirSync(dir, { recursive: true });
      map = {}; for (const r of ROLES) { map[r] = path.join(dir, r + '.cur'); fs.writeFileSync(map[r], fs.readFileSync(path.join(SRC, 'cursores', id, r + '.cur'))); }
    } else map = S().cursors.packs.find((p) => p.id === id)?.map;
    if (!map) return;
    if (!S().cursors.backup) { S().cursors.backup = win32.readCursors(ROLES); ctx.flush(); } // guarda o original antes de mexer
    const reg = { '': { type: 1, text: 'Moldura' } };
    for (const r of ROLES) reg[r] = map[r] ? { type: 2, text: map[r] } : S().cursors.backup[r];
    win32.writeCursors(reg); S().cursors.on = id; changed();
  }
  function restoreCursor() { if (S().cursors.backup && win32.isWin) win32.writeCursors(S().cursors.backup); S().cursors.backup = null; S().cursors.on = null; changed(); }
  async function importCursor() {
    const r = await dialog.showOpenDialog(ctx.ui(), { title: 'Escolha a pasta do pacote de cursores', properties: ['openDirectory'] });
    if (r.canceled) return null;
    const dir = r.filePaths[0], files = fs.readdirSync(dir).filter((f) => /\.(cur|ani)$/i.test(f) && fs.statSync(path.join(dir, f)).size < 5e6);
    if (!files.length) return { error: 'Não achei arquivos .cur ou .ani nessa pasta.' };
    const id = 'c-' + crypto.randomUUID(), to = path.join(CURDIR, id), map = {};
    fs.mkdirSync(to, { recursive: true });
    for (const f of files) { const n = path.parse(f).name.toLowerCase(), h = HINT.find(([role, re]) => !map[role] && re.test(n)); if (h) { map[h[0]] = path.join(to, h[0] + path.extname(f).toLowerCase()); fs.copyFileSync(path.join(dir, f), map[h[0]]); } }
    if (!Object.keys(map).length) { fs.rmSync(to, { recursive: true, force: true }); return { error: 'Não reconheci os nomes dos arquivos desse pacote.' }; }
    S().cursors.packs.push({ id, name: path.basename(dir).slice(0, 60), map }); changed();
    return { ok: Object.keys(map).length };
  }
  function removeCursor(id) { if (S().cursors.on === id) restoreCursor(); S().cursors.packs = S().cursors.packs.filter((p) => p.id !== id); if (/^c-[0-9a-f-]{36}$/.test(id)) fs.rm(path.join(CURDIR, id), { recursive: true, force: true }, () => {}); changed(); }

  // ---- melhorar imagem (Real-ESRGAN, roda no próprio PC) ----
  const AI = path.join(DATA, 'ia'), EXE = path.join(AI, 'realesrgan-ncnn-vulkan.exe');
  const ZIP = 'https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-windows.zip';
  const SHA = 'abc02804e17982a3be33675e4d471e91ea374e65b70167abc09e31acb412802d';
  async function installAI() {
    const r = await net.fetch(ZIP); if (!r.ok) throw new Error('HTTP ' + r.status);
    const b = Buffer.from(await r.arrayBuffer());
    if (crypto.createHash('sha256').update(b).digest('hex') !== SHA) throw new Error('arquivo diferente do esperado');
    fs.mkdirSync(AI, { recursive: true }); const z = path.join(AI, 'motor.zip'); fs.writeFileSync(z, b);
    await run(path.join(SYS, 'tar.exe'), ['-xf', z, '-C', AI]); fs.rmSync(z, { force: true });
    if (!fs.existsSync(EXE)) throw new Error('motor não apareceu');
  }
  let working = false;
  async function enhance(id, model) {
    const it = S().library.find((x) => x.id === id);
    if (!it || it.type !== 'image' || !/\.(jpe?g|png|webp)$/i.test(it.file)) return { error: 'Use uma imagem JPG, PNG ou WEBP.' };
    if (working) return { error: 'Ainda estou melhorando a anterior.' };
    working = true;
    const src = path.join(ctx.lib(), it.file), tmp = path.join(app.getPath('temp'), 'moldura-' + crypto.randomUUID() + '.jpg');
    try {
      let img = null, ai = true;
      try {
        if (!fs.existsSync(EXE)) throw new Error('motor não instalado');
        await run(EXE, ['-i', src, '-o', tmp, '-n', model === 'desenho' ? 'realesrgan-x4plus-anime' : 'realesrgan-x4plus', '-s', '4', '-f', 'jpg'], { cwd: AI, timeout: 600000 });
        img = nativeImage.createFromPath(tmp); if (img.isEmpty()) throw new Error('resultado vazio');
      } catch (e) { log('IA', e); ai = false; img = nativeImage.createFromPath(src); }
      if (img.isEmpty()) return { error: 'Não consegui abrir essa imagem.' };
      const w = img.getSize().width;
      if (ai ? w > 3840 : w < 3840) img = img.resize({ width: ai ? 3840 : Math.min(3840, w * 2), quality: 'best' });
      fs.writeFileSync(tmp, img.toJPEG(93));
      return { ok: addFile(tmp, `${it.title} (melhorada)`), ai };
    } finally { working = false; fs.rm(tmp, { force: true }, () => {}); }
  }

  // ---- Wallpaper Engine: só o que já está baixado neste PC ----
  function engineList() {
    const root = win32.steamPath(); if (!root) return { found: false, items: [] };
    const roots = new Set([path.normalize(root)]);
    try { for (const m of fs.readFileSync(path.join(root, 'steamapps', 'libraryfolders.vdf'), 'utf8').matchAll(/"path"\s+"([^"]+)"/g)) roots.add(path.normalize(m[1].replace(/\\\\/g, '\\'))); } catch {}
    const items = []; let found = false, other = 0;
    for (const r of roots) {
      const base = path.join(r, 'steamapps', 'workshop', 'content', '431960');
      let l = []; try { l = fs.readdirSync(base); found = true; } catch { continue; }
      for (const n of l) try {
        const dir = path.join(base, n), j = JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8').replace(/^\uFEFF/, ''));
        const f = path.resolve(dir, String(j.file || ''));
        if (String(j.type).toLowerCase() === 'video' && f.startsWith(dir + path.sep) && /\.(mp4|webm|m4v)$/i.test(f) && fs.existsSync(f)) items.push({ n, title: String(j.title || n).slice(0, 80), file: f }); else other++;
      } catch {}
    }
    return { found, items, other };
  }

  const dockPins = (l) => { S().dock.pins = l.slice(0, 16); changed(); pushDock(); };
  const API = {
    dockSet: (p) => { const d = S().dock; if ('on' in p) d.on = !!p.on; if (['vidro', 'solido', 'limpo'].includes(p.style)) d.style = p.style; changed(); syncDock(); syncMusic(); },
    apps: async () => (await listApps()).map(({ id, name }) => ({ id, name })),
    icon: async (id) => iconOf(await findApp(String(id))),
    dockItems,
    pin: async (id) => { id = String(id); const p = S().dock.pins; if (p.includes(id)) return dockPins(p.filter((x) => x !== id)); if (await findApp(id)) dockPins([...p, id]); },
    pinMove: (id, by) => { const p = [...S().dock.pins], i = p.indexOf(id), j = i + (by < 0 ? -1 : 1); if (i < 0 || j < 0 || j >= p.length) return; [p[i], p[j]] = [p[j], p[i]]; dockPins(p); },
    pinFile: async () => { const r = await dialog.showOpenDialog(ctx.ui(), { title: 'Fixar um programa', properties: ['openFile'], filters: [{ name: 'Programas', extensions: ['exe', 'lnk'] }] }); if (!r.canceled) { const id = 'f:' + r.filePaths[0]; if (!S().dock.pins.includes(id)) dockPins([...S().dock.pins, id]); } },
    cursors: () => ({ packs: packs(), on: S().cursors.on }),
    cursorApply: (id) => applyCursor(String(id)), cursorRestore: restoreCursor, cursorImport: importCursor, cursorRemove: (id) => removeCursor(String(id)),
    aiReady: () => fs.existsSync(EXE), aiInstall: installAI, enhance: (id, m) => enhance(String(id), m),
    engine: () => { const r = engineList(); return { found: r.found, other: r.other || 0, items: r.items.map(({ n, title }) => ({ n, title })) }; },
    engineImport: (ns) => { const l = engineList().items.filter((x) => ns.includes(x.n)); let k = 0; for (const x of l) try { addFile(x.file, x.title); k++; } catch (e) { log('wallpaper engine', e); } return k; },
  };
  const DOCK_API = {
    open: openApp, menu: toggleMenu, media: (k) => win32.mediaKey(k), moldura: () => ctx.openUI(), shuffle: () => ctx.shuffle(), hide: () => menu?.hide(), apps: API.apps, icon: API.icon,
    power: (k) => { const a = { bloquear: ['rundll32.exe', ['user32.dll,LockWorkStation']], reiniciar: ['shutdown.exe', ['/r', '/t', '0']], desligar: ['shutdown.exe', ['/s', '/t', '0']] }[k]; if (a && win32.isWin) run(path.join(SYS, a[0]), a[1]).catch((e) => log('energia', e)); },
  };
  const owns = (wc) => [dock, menu].some((w) => w && !w.isDestroyed() && w.webContents === wc);
  screen.on('display-metrics-changed', placeDock);
  app.on('will-quit', () => { mp?.kill(); globalShortcut.unregisterAll(); });
  syncDock(); syncMusic();
  return { API, DOCK_API, owns, syncMusic, music: () => music };
};

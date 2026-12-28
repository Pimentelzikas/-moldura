// Dock, menu de apps, cursores, melhoria por IA, música e importação do Wallpaper Engine.
const { app, BrowserWindow, Menu, dialog, screen, shell, nativeImage, net, globalShortcut } = require('electron');
const fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const { spawn, execFile } = require('child_process');
const win32 = require('./win32');
const { packageLogo, packageDir } = require('./appx');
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
        const o = await run(PS, ['-NoProfile', '-NonInteractive', '-Command', "$d=@{};Get-AppxPackage|ForEach-Object{$d[$_.PackageFamilyName]=$_.InstallLocation};$j=ConvertTo-Json @(Get-StartApps|ForEach-Object{@{Name=$_.Name;AppID=$_.AppID;Dir=$d[($_.AppID -split '!')[0]]}}) -Compress;[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($j))"], { timeout: 20000 });
        for (const a of JSON.parse(Buffer.from(o.trim(), 'base64').toString('utf8'))) {
          const k = String(a.Name).toLowerCase();
          if (/![^\\]+$/.test(a.AppID) && !out.has(k)) out.set(k, { id: 's:' + a.AppID, name: String(a.Name), store: a.AppID, dir: a.Dir || '' });
        }
      } catch (e) { log('apps da loja', e); }
    }
    return (apps = [...out.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
  }
  const icons = new Map();
  let generic; // o ícone "de programa qualquer" do Windows: melhor mostrar a inicial do que ele
  const fileIcon = async (file) => { try { return (await app.getFileIcon(file, { size: 'large' })).toDataURL(); } catch { return null; } };
  async function iconOf(a) {
    if (a?.dir) { if (!icons.has(a.dir)) icons.set(a.dir, storeIcon(a.dir)); return icons.get(a.dir); }
    if (!a?.icon) return null;
    if (a.icon.toLowerCase() === process.execPath.toLowerCase()) return ownIcon();
    if (!icons.has(a.icon)) {
      if (generic === undefined) generic = win32.isWin ? await fileIcon(path.join(os.tmpdir(), 'sem-icone-nenhum.exe')) : null;
      const url = storeIcon(packageDir(a.icon)) || (await fileIcon(a.icon));
      icons.set(a.icon, url === generic ? null : url);
    }
    return icons.get(a.icon);
  }
  function storeIcon(dir) {
    const file = dir && packageLogo(dir);
    if (!file) return null;
    const img = nativeImage.createFromPath(file);
    return img.isEmpty() ? null : img.toDataURL();
  }
  // Quando o arquivo não tem ícone, pergunta à própria janela. É num PowerShell à parte: a resposta chega depois.
  const winIcons = new Map();
  let ip = null;
  function windowIcon(hwnd, key) {
    if (winIcons.has(key)) return winIcons.get(key).url;
    if (!win32.isWin) return null;
    winIcons.set(key, { url: null, hwnd: String(hwnd) });
    if (!ip) {
      const me = ip = spawn(PS, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(SRC, 'icons.ps1'), '-ParentId', String(process.pid)], { windowsHide: true });
      let buf = '';
      me.stdout.on('data', (d) => {
        buf += d; const l = buf.split(/\r?\n/); buf = l.pop();
        for (const x of l) {
          const [id, png] = x.trim().split(' '), hit = [...winIcons.values()].find((v) => v.hwnd === id && !v.url);
          if (hit && png && png !== '-') { hit.url = 'data:image/png;base64,' + png; pushDock(false); refreshPop(); }
        }
      });
      me.stderr.on('data', (d) => log('ícones', String(d).slice(0, 600)));
      const gone = () => { if (ip === me) ip = null; };
      me.on('error', (e) => { log('ícones', e); gone(); }); me.on('exit', gone); me.stdin.on('error', gone);
    }
    ip.stdin.write(String(hwnd) + '\n');
    return null;
  }
  let own = null;
  const ownIcon = () => (own ||= nativeImage.createFromPath(path.join(SRC, 'icon.png')).resize({ width: 64, height: 64, quality: 'best' }).toDataURL());
  const custom = (id) => (id.startsWith('f:') ? { id, name: path.basename(id.slice(2)).replace(/\.(exe|lnk)$/i, ''), open: id.slice(2), icon: id.slice(2) } : null);
  const findApp = async (id) => (S().dock.pins.includes(id) && custom(id)) || (await listApps()).find((a) => a.id === id);
  async function openApp(id) {
    const a = await findApp(String(id));
    if (!a) return;
    if (a.store) spawn('explorer.exe', ['shell:AppsFolder\\' + a.store], { detached: true, stdio: 'ignore' }).unref();
    else { const e = await shell.openPath(a.open); if (e) toast(`Não consegui abrir ${a.name}.`); }
    menu?.hide();
  }

  // ---- dock e barra ----
  let dock = null, menu = null, pop = null, popMode = '', hidden = false, music = { title: '', artist: '', playing: false };
  let wins = [], winSig = '', stats = null, barWin = false;
  const DH = 96, BH = 52;
  let placed = '';
  const layoutKey = () => S().dock.pos + (S().dock.hideBar ? ':sozinha' : '');
  const isBar = () => S().dock.mode === 'barra';
  const dockItems = async () => Promise.all(S().dock.pins.map(async (id) => { const a = await findApp(id); return a && { id, name: a.name, icon: await iconOf(a), exe: /\.exe$/i.test(a.icon || '') ? a.icon : '' }; })).then((l) => l.filter(Boolean));
  const hosted = new Map();
  function realExe(w) {
    if (!/\\applicationframehost\.exe$/i.test(w.exe)) return w.exe;
    if (!hosted.get(w.h)) { if (hosted.size > 200) hosted.clear(); try { hosted.set(w.h, win32.hostedExe(w.h)); } catch (e) { log('janelas', e); } }
    return hosted.get(w.h) || ''; // sem o programa real, cada app da Loja fica separado
  }
  async function windowItems() {
    return Promise.all(wins.map(async (w) => {
      const exe = realExe(w), mine = exe.toLowerCase() === process.execPath.toLowerCase();
      const icon = (exe ? await iconOf({ icon: exe }) : null) || windowIcon(w.h, exe || w.h);
      return { h: w.h, title: w.title, active: w.active, exe, name: mine ? 'Vitral' : exe ? path.basename(exe, '.exe') : w.title, icon };
    }));
  }
  const dockView = async () => {
    const d = S().dock;
    return { mode: d.mode, pos: d.pos, style: d.style, show: d.show, items: await dockItems(), windows: isBar() && d.show.janelas ? await windowItems() : [], music, weather: ctx.weather(), stats };
  };
  function placeDock() {
    if (!dock || dock.isDestroyed()) return;
    const d = screen.getPrimaryDisplay();
    if (isBar()) {
      const top = S().dock.pos === 'cima';
      let r = null;
      if (win32.isWin) {
        const b = screen.dipToScreenRect(null, d.bounds);
        try { const p = win32.appbar(dock, S().dock.pos, { ...b, bar: Math.round(BH * d.scaleFactor) }, !!S().dock.hideBar); if (p) r = screen.screenToDipRect(null, p); } catch (e) { log('barra', e); }
        barWin = !!r;
      }
      placed = layoutKey();
      dock.setBounds(r || { x: d.bounds.x, y: top ? d.bounds.y : d.bounds.y + d.bounds.height - BH, width: d.bounds.width, height: BH });
    } else {
      const a = d.workArea, w = Math.min(a.width, 240 + S().dock.pins.length * 58 + (music.title ? 268 : 0));
      const top = S().dock.pos === 'cima';
      dock.setBounds({ x: Math.round(a.x + (a.width - w) / 2), y: top ? a.y : a.y + a.height - DH, width: w, height: DH });
    }
  }
  // O Windows demora um instante para liberar o espaço da barra dele: confere o lugar de novo depois.
  function settle() {
    for (const ms of [1000, 3000]) setTimeout(() => { if (dock && !dock.isDestroyed() && isBar()) placeDock(); }, ms);
  }
  function replaceBar() {
    try { if (barWin) win32.appbarRemove(dock); } catch (e) { log('barra', e); }
    barWin = false; placeDock(); settle();
  }
  async function pushDock(move = true) {
    if (!dock || dock.isDestroyed()) return;
    // Na barra, a posição só muda quando algo de layout muda (registrar de novo a cada música faria as janelas pularem).
    if (move && !(isBar() && barWin)) placeDock();
    const v = await dockView();
    if (dock && !dock.isDestroyed()) dock.webContents.send('dock', v);
  }
  const small = (file, o) => { const w = new BrowserWindow({ frame: false, transparent: true, resizable: false, skipTaskbar: true, show: false, hasShadow: false, maximizable: false, fullscreenable: false, ...o, webPreferences: { preload: path.join(SRC, 'preload-dock.js') } }); guard(w); w.loadURL('moldura://app/' + file); return w; };
  function closeDock() {
    if (!dock) return;
    globalShortcut.unregister('Control+Alt+Space');
    try { if (barWin) win32.appbarRemove(dock); } catch (e) { log('barra', e); }
    barWin = false; menu?.destroy(); pop?.destroy(); vp?.kill(); ip?.kill(); winIcons.clear(); if (!dock.isDestroyed()) dock.destroy(); dock = menu = pop = null;
  }
  function syncDock() {
    syncTaskbar(); // primeiro a barra do Windows, para a área livre já estar certa
    if (!S().dock.on) return closeDock();
    if (dock) {
      // ligar ou desligar "esconder a barra do Windows" muda onde a nossa fica
      if (isBar() && placed !== layoutKey()) replaceBar();
      return pushDock();
    }
    const w = dock = small('dock.html', { width: 400, height: isBar() ? BH : DH, minHeight: 1, focusable: false, alwaysOnTop: true, thickFrame: false, roundedCorners: !isBar() });
    w.setAlwaysOnTop(true, 'pop-up-menu'); hidden = false;
    w.webContents.on('did-finish-load', async () => { await pushDock(); if (!w.isDestroyed()) w.showInactive(); if (isBar()) settle(); });
    w.on('closed', () => { if (dock === w) { dock = null; barWin = false; } });
    menu = small('menu.html', { width: 620, height: 560, alwaysOnTop: true });
    const m = menu;
    m.on('blur', () => !m.isDestroyed() && m.hide()); m.on('closed', () => { if (menu === m) menu = null; });
    globalShortcut.register('Control+Alt+Space', toggleMenu);
    pop = small('pop.html', { width: 320, height: 300, alwaysOnTop: true });
    const p = pop;
    p.on('blur', () => !p.isDestroyed() && p.hide()); p.on('closed', () => { if (pop === p) pop = null; });
  }
  // Painel da barra (som, segundo plano, calendário): clicar de novo no mesmo botão fecha.
  const POP = { som: 268, fundo: 0, data: 380 };
  let popAt = null, popTurn = 0;
  async function togglePop(mode, at) {
    if (!pop || !dock || !Object.hasOwn(POP, mode)) return;
    const turn = ++popTurn;
    if (pop.isVisible() && popMode === mode) return pop.hide();
    popMode = mode; popAt = Number.isFinite(at) ? at : null;
    const apps = mode === 'fundo' ? await background() : null;
    if (turn !== popTurn || !pop || !dock) return; // outro clique chegou enquanto listava
    placePop(apps);
    pop.webContents.send('pop', { mode, apps }); pop.show(); pop.focus();
  }
  function placePop(apps) {
    const a = screen.getPrimaryDisplay().bounds, b = dock.getBounds(), top = S().dock.pos === 'cima';
    let width = 320, height = POP[popMode];
    if (popMode === 'fundo') { // do tamanho dos ícones: até 5 por linha
      const cols = Math.min(5, Math.max(1, apps.length));
      width = apps.length ? cols * 40 + 22 : 210;
      height = apps.length ? Math.min(8, Math.ceil(apps.length / cols)) * 40 + 22 : 62;
    }
    const right = Math.min(a.x + a.width, b.x + b.width) - width - 8;
    const x = popAt === null ? right : Math.max(a.x + 8, Math.min(right, b.x + popAt - width / 2));
    pop.setBounds({ x: Math.round(x), y: Math.round(top ? b.y + b.height + 6 : b.y - height - 6), width, height });
  }
  // os ícones que dependem da janela chegam depois: redesenha a caixinha se estiver aberta
  async function refreshPop() {
    if (!pop || pop.isDestroyed() || !pop.isVisible() || popMode !== 'fundo') return;
    const apps = await background();
    if (pop && !pop.isDestroyed() && popMode === 'fundo') { placePop(apps); pop.webContents.send('pop', { mode: 'fundo', apps }); }
  }

  // ---- volume (um PowerShell que fica aberto e recebe comandos) ----
  let vp = null, vq = [];
  function volume(cmd, value) {
    if (!win32.isWin || !['get', 'set', 'mute'].includes(cmd)) return Promise.resolve(null);
    if (!vp) {
      const me = vp = spawn(PS, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(SRC, 'volume.ps1'), '-ParentId', String(process.pid)], { windowsHide: true });
      let buf = '';
      me.stdout.on('data', (d) => {
        buf += d; const l = buf.split(/\r?\n/); buf = l.pop();
        for (const x of l) { const [level, muted] = x.trim().split(' '); vq.shift()?.(/^\d+$/.test(level) ? { level: +level, muted: muted === '1' } : null); }
      });
      me.stderr.on('data', (d) => log('volume', String(d).slice(0, 600)));
      const gone = () => { if (vp !== me) return; vp = null; vq.splice(0).forEach((f) => f(null)); };
      me.on('error', (e) => { log('volume', e); gone(); }); me.on('exit', gone); me.stdin.on('error', gone);
    }
    return new Promise((done) => { vq.push(done); vp.stdin.write(`${cmd} ${Math.round(Number(value) || 0)}\n`); });
  }

  // ---- apps em segundo plano ----
  let bg = [];
  async function background() {
    const skip = new Set([ctx.ui(), dock].filter((w) => w && !w.isDestroyed() && win32.isWin).map((w) => String(win32.handleOf(w))));
    const shown = new Set(win32.openWindows(skip).map((w) => realExe(w).toLowerCase()));
    shown.add(process.execPath.toLowerCase());
    bg = win32.backgroundApps(shown).sort((a, b) => path.basename(a.exe).localeCompare(path.basename(b.exe), 'pt-BR'));
    return Promise.all(bg.map(async ({ exe, h }, id) => ({ id, name: path.basename(exe).replace(/\.exe$/i, ''), icon: (await iconOf({ icon: exe })) || windowIcon(h, exe) })));
  }
  const backgroundOpen = (id) => { if (bg[id]) { pop?.hide(); shell.openPath(bg[id].exe).then((e) => e && log('abrir', e)); } };
  // botão direito: o menu do próprio Windows, como na bandeja
  function backgroundMenu(id) {
    const it = bg[id];
    if (!it || !pop) return;
    const file = path.basename(it.exe);
    Menu.buildFromTemplate([
      { label: file.replace(/\.exe$/i, ''), enabled: false },
      { type: 'separator' },
      { label: 'Abrir', click: () => { pop?.hide(); shell.openPath(it.exe).then((e) => e && log('abrir', e)); } },
      { label: 'Encerrar (fecha à força)', click: () => { pop?.hide(); run(path.join(SYS, 'taskkill.exe'), ['/IM', file, '/F']).catch((e) => log('encerrar', e)); } },
    ]).popup({ window: pop });
  }

  // atalhos para as telas do Windows que a nossa barra não refaz
  const SETTINGS = { som: 'sound', wifi: 'network-wifi', bluetooth: 'bluetooth', energia: 'powersleep', avisos: 'notifications', hora: 'dateandtime' };
  const openSettings = (k) => { if (win32.isWin && Object.hasOwn(SETTINGS, k)) { pop?.hide(); shell.openExternal('ms-settings:' + SETTINGS[k]); } };
  function toggleMenu() {
    if (!menu || !dock) return;
    if (menu.isVisible()) return menu.hide();
    const a = screen.getPrimaryDisplay().workArea, b = dock.getBounds(), top = S().dock.pos === 'cima';
    const x = isBar() ? a.x + 8 : Math.round(a.x + (a.width - 620) / 2);
    menu.setPosition(x, Math.round(top ? b.y + b.height + 6 : b.y - 566));
    menu.webContents.send('menu', S().dock.pins); menu.show(); menu.focus();
  }
  // Dock: some com janela maximizada ou jogo e volta ao encostar o mouse. Barra: só some em tela cheia.
  setInterval(() => {
    if (!dock || dock.isDestroyed()) return;
    let fg = null; try { fg = win32.foreground(); } catch {}
    const d = screen.getPrimaryDisplay(), b = win32.isWin ? screen.dipToScreenRect(null, d.bounds) : d.bounds;
    const full = !!fg && !fg.zoomed && fg.rect.left <= b.x && fg.rect.top <= b.y && fg.rect.right >= b.x + b.width && fg.rect.bottom >= b.y + b.height;
    let h;
    if (isBar()) h = full;
    else {
      const m = screen.getCursorScreenPoint(), r = dock.getBounds(), top = S().dock.pos === 'cima';
      const edge = hidden ? (top ? m.y <= r.y + 5 : m.y >= r.y + r.height - 5) : m.y >= r.y - 2;
      const near = !full && m.x >= r.x && m.x <= r.x + r.width && edge && m.y <= r.y + r.height + 2;
      h = !!fg && (full || fg.zoomed) && !near;
    }
    if (h !== hidden) { hidden = h; h ? dock.hide() : dock.showInactive(); }
    if (h && menu?.isVisible()) menu.hide();
  }, 300);
  // Janelas abertas, uso do PC e barra do Windows escondida: uma vez por segundo.
  let beat = 0, prevCpu = null;
  setInterval(() => {
    if (S().dock.on && S().dock.hideBar) try { win32.setTaskbarVisible(false); } catch {}
    if (!dock || dock.isDestroyed() || hidden || !isBar()) return;
    let changedNow = false;
    if (S().dock.show.janelas) {
      try {
        const own = new Set(BrowserWindow.getAllWindows().filter((w) => w !== ctx.ui() && !w.isDestroyed() && win32.isWin).map((w) => String(win32.handleOf(w))));
        const now = win32.openWindows(own);
        // mantém a ordem estável: quem já estava continua no mesmo lugar
        const by = new Map(now.map((w) => [w.h, w]));
        const next = [...wins.filter((w) => by.has(w.h)).map((w) => by.get(w.h)), ...now.filter((w) => !wins.some((o) => o.h === w.h))];
        const sig = JSON.stringify(next);
        wins = next; if (sig !== winSig) { winSig = sig; changedNow = true; }
      } catch (e) { log('janelas', e); }
    }
    if (S().dock.show.sistema && beat++ % 3 === 0) {
      const cpu = os.cpus().reduce((a, c) => { const tot = Object.values(c.times).reduce((x, y) => x + y, 0); return { idle: a.idle + c.times.idle, tot: a.tot + tot }; }, { idle: 0, tot: 0 });
      const use = prevCpu && cpu.tot > prevCpu.tot ? 1 - (cpu.idle - prevCpu.idle) / (cpu.tot - prevCpu.tot) : 0;
      prevCpu = cpu; stats = { cpu: use, ram: 1 - os.freemem() / os.totalmem() }; changedNow = true;
    }
    if (changedNow) pushDock(false);
  }, 1000);

  // ---- barra do Windows e ícones da área de trabalho ----
  // Enquanto a barra do Windows estiver escondida existe um arquivo-marca. Se a Moldura fechar
  // à força ou travar, o vigia (restore-bar.ps1) vê a marca e devolve a barra.
  const barMark = path.join(app.getPath('userData'), 'barra-escondida');
  let guarded = false;
  function guardBar(autoHide) {
    fs.writeFileSync(barMark, autoHide ? '1' : '0');
    if (guarded) return;
    guarded = true;
    // Um PowerShell abre o vigia por fora: processo filho direto morre junto com o app.
    const q = (t) => "'" + String(t).replaceAll("'", "''") + "'";
    const args = `-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${path.join(SRC, 'restore-bar.ps1')}" -ParentId ${process.pid} -Mark "${barMark}"`;
    const p = spawn(PS, ['-NoProfile', '-NonInteractive', '-Command', `Start-Process -WindowStyle Hidden -FilePath ${q(PS)} -ArgumentList ${q(args)}`], { windowsHide: true, stdio: 'ignore' });
    p.on('error', (e) => { guarded = false; log('barra', e); });
  }
  function syncTaskbar() {
    if (!win32.isWin) return;
    const d = S().desktop, want = S().dock.on && S().dock.hideBar;
    try {
      if (want) {
        if (!d.barHidden) { d.prevAutoHide = win32.getAutoHide(); d.barHidden = true; ctx.flush(); }
        guardBar(d.prevAutoHide);
        win32.setAutoHide(true); win32.setTaskbarVisible(false);
      } else if (d.barHidden) { showTaskbar(); d.barHidden = false; }
    } catch (e) { log('barra', e); }
  }
  function showTaskbar() { win32.setAutoHide(!!S().desktop.prevAutoHide); win32.setTaskbarVisible(true); fs.rmSync(barMark, { force: true }); }
  function syncIcons() {
    if (!win32.isWin) return;
    const d = S().desktop;
    try {
      if (d.hideIcons) { if (win32.setDesktopIcons(false)) d.iconsByUs = true; }
      else if (d.iconsByUs) { win32.setDesktopIcons(true); d.iconsByUs = false; }
    } catch (e) { log('ícones', e); }
  }
  // Ao sair, o Windows volta ao normal.
  app.on('will-quit', () => {
    try {
      if (dock && barWin) win32.appbarRemove(dock);
      if (S().desktop.barHidden) showTaskbar();
      if (S().desktop.iconsByUs) win32.setDesktopIcons(true);
    } catch (e) { log('sair', e); }
  });

  // ---- música (sessão de mídia do Windows) ----
  let mp = null;
  function syncMusic() {
    const need = win32.isWin && ((S().dock.on && (S().dock.mode !== 'barra' || S().dock.show.musica)) || Object.values(S().widgets).flat().some((w) => w.type === 'musica'));
    if (!need && mp) { mp.kill(); mp = null; }
    if (!need || mp) return;
    const me = mp = spawn(PS, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(SRC, 'media.ps1'), '-ParentId', String(process.pid)], { windowsHide: true });
    let buf = '';
    me.stdout.on('data', (d) => {
      buf += d; const l = buf.split(/\r?\n/); buf = l.pop();
      for (const x of l) if (x.trim()) try { music = JSON.parse(Buffer.from(x.trim(), 'base64').toString('utf8')); ctx.onMusic(music); pushDock(true); } catch {}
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
    const reg = { '': { type: 1, text: 'Vitral' } };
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
    dockSet: (p) => {
      const d = S().dock, before = d.mode + d.pos;
      if ('on' in p) d.on = !!p.on;
      if ('hideBar' in p) d.hideBar = !!p.hideBar;
      if (['vidro', 'solido', 'limpo', 'claro'].includes(p.style)) d.style = p.style;
      if (['dock', 'barra'].includes(p.mode)) d.mode = p.mode;
      if (['baixo', 'cima'].includes(p.pos)) d.pos = p.pos;
      if (p.show) for (const k of Object.keys(d.show)) if (k in p.show) d.show[k] = !!p.show[k];
      if (before !== d.mode + d.pos) closeDock(); // muda de formato: abre a janela de novo
      changed(); syncDock(); syncMusic();
    },
    desktopSet: (p) => { if ('hideIcons' in p) S().desktop.hideIcons = !!p.hideIcons; changed(); syncIcons(); },
    taskbar: () => win32.taskbarTweaks(),
    taskbarSet: (k, v) => { if (['align', 'taskview', 'search', 'autohide'].includes(k)) win32.setTaskbarTweak(k, +v); return win32.taskbarTweaks(); },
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
    open: openApp, menu: toggleMenu, media: (k) => win32.mediaKey(k), pop: (m, at) => togglePop(String(m), at), popHide: () => pop?.hide(), volume, backgroundOpen, backgroundMenu, settings: openSettings, activate: (h) => { if (wins.some((w) => w.h === String(h))) win32.activate(String(h)); }, moldura: () => ctx.openUI(), shuffle: () => ctx.shuffle(), hide: () => menu?.hide(), apps: API.apps, icon: API.icon,
    power: (k) => { const a = { bloquear: ['rundll32.exe', ['user32.dll,LockWorkStation']], reiniciar: ['shutdown.exe', ['/r', '/t', '0']], desligar: ['shutdown.exe', ['/s', '/t', '0']] }[k]; if (a && win32.isWin) run(path.join(SYS, a[0]), a[1]).catch((e) => log('energia', e)); },
  };
  const owns = (wc) => [dock, menu, pop].some((w) => w && !w.isDestroyed() && w.webContents === wc);
  let relay;
  for (const ev of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(ev, (_e, _d, what) => {
    if (what?.every((m) => m === 'workArea')) return; // somos nós mesmos reservando espaço: reagir aqui vira um laço
    clearTimeout(relay);
    relay = setTimeout(() => { if (dock && !dock.isDestroyed()) { replaceBar(); pushDock(false); } }, 1200);
  });
  app.on('will-quit', () => { mp?.kill(); vp?.kill(); ip?.kill(); globalShortcut.unregisterAll(); });
  syncDock(); syncMusic(); syncIcons();
  return { API, DOCK_API, owns, syncMusic, music: () => music, refreshDock: () => pushDock(false) };
};

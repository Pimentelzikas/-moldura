const { app, BrowserWindow, Tray, Menu, ipcMain, screen, dialog, protocol, powerMonitor, nativeImage, shell, net, session, desktopCapturer } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');
const { spawn } = require('child_process');
const win32 = require('./win32');
const createOnline = require('./online');
const createUpdater = require('./updater');
const PKG = require('../package.json');

const SRC = __dirname;
const TYPES = {
  image: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'bmp'],
  video: ['mp4', 'webm', 'm4v', 'mov'],
  html: ['html', 'htm'],
};
const MIME = {
  html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', svg: 'image/svg+xml',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', bmp: 'image/bmp',
  mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4', webm: 'video/webm',
};
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' moldura: data: blob: https://th.wallhaven.cc; media-src moldura:; frame-src moldura:; connect-src 'none'; object-src 'none'; base-uri 'none'";
// HTML importado roda isolado: sem internet e sem acesso ao app.
const LIB_CSP = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' data: blob:; style-src 'unsafe-inline' data:; img-src data: blob:; media-src data: blob:; font-src data:";

protocol.registerSchemesAsPrivileged([{ scheme: 'moldura', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// --sair: o instalador usa para fechar a Moldura com educação antes de atualizar.
const leaving = !app.requestSingleInstanceLock() || process.argv.includes('--sair');
if (leaving) app.quit();

// ---------- estado ----------
let DATA, LIB, FILE;
const DEFAULTS = {
  library: [], favorites: [], monitors: {}, widgets: {},
  dock: { on: false, style: 'vidro', pins: [], mode: 'dock', pos: 'baixo', hideBar: false, show: { janelas: true, musica: true, clima: true, sistema: false, volume: true, data: true, nomes: false } },
  desktop: { hideIcons: false, iconsByUs: false, barHidden: false, prevAutoHide: false },
  cursors: { on: null, backup: null, packs: [] }, presets: [], updateTried: null,
  settings: {
    volume: 0, fps: 30, quality: 0.75, theme: 'escuro',
    pauseFullscreen: true, pauseMaximized: true, pauseBattery: true,
    autostart: false, closeToTray: true, autoUpdate: true, rotate: 0, rotateFrom: 'tudo', city: null,
  },
};
let extras = null, online = null, updater = null;
let state, manualPause = false, quitting = false, ui = null, tray = null;
const walls = new Map(); // chave do monitor -> { win, paused }
let saveTimer;

function loadState() {
  DATA = app.getPath('userData');
  LIB = path.join(DATA, 'biblioteca');
  FILE = path.join(DATA, 'moldura.json');
  fs.mkdirSync(LIB, { recursive: true });
  let s = {};
  try { s = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {
    if (e.code !== 'ENOENT') try { fs.copyFileSync(FILE, FILE + '.quebrado'); } catch {}
  }
  // a cara nova nasceu escura: quem vinha da versão antiga muda uma vez (dá para voltar em Ajustes)
  if (s.ui !== 2) s.settings = { ...s.settings, theme: 'escuro' };
  state = { ...structuredClone(DEFAULTS), ...s, dock: { ...DEFAULTS.dock, ...(s.dock || {}), show: { ...DEFAULTS.dock.show, ...(s.dock?.show || {}) } }, desktop: { ...DEFAULTS.desktop, ...(s.desktop || {}) }, cursors: { ...structuredClone(DEFAULTS.cursors), ...(s.cursors || {}) }, settings: { ...DEFAULTS.settings, ...(s.settings || {}) }, ui: 2 };
}
function flush() {
  clearTimeout(saveTimer); saveTimer = null;
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 1));
  fs.renameSync(tmp, FILE);
}
function changed() {
  if (!saveTimer) saveTimer = setTimeout(flush, 400);
  const snap = snapshot();
  if (ui && !ui.isDestroyed()) ui.webContents.send('state', snap);
  for (const [key, w] of walls) if (!w.win.isDestroyed()) { w.win.webContents.send('wall', wallView(key)); syncAudio(key, w.win); }
  refreshTray();
}

const displays = () => screen.getAllDisplays()
  .sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y)
  .map((d, i) => ({ key: String(d.id), n: i + 1, primary: d.id === screen.getPrimaryDisplay().id, bounds: d.bounds, px: { w: Math.round(d.size.width * d.scaleFactor), h: Math.round(d.size.height * d.scaleFactor) } }));
const snapshot = () => ({ ...state, displays: displays(), paused: manualPause, version: app.getVersion(), windows: win32.isWin, weather, music: extras?.music(), update: updater?.status() });
function resolve(id) {
  if (!id) return null;
  if (id.startsWith('s:')) return { id, type: 'scene', scene: id.slice(2) };
  const it = state.library.find((x) => x.id === id);
  return it ? { id, type: it.type } : null;
}
function wallView(key) {
  const m = state.monitors[key] || {};
  const { volume, fps, quality } = state.settings;
  const first = displays().find((d) => state.monitors[d.key]?.wp)?.key;
  return { wp: resolve(m.wp), pos: m.pos || null, fx: m.fx || null, widgets: state.widgets[key] || [], weather, music: extras?.music(), settings: { volume: key === first ? volume : 0, fps, quality } };
}

// ---------- janelas de wallpaper ----------
const physical = (d) => (win32.isWin ? screen.dipToScreenRect(null, d.bounds) : d.bounds);

function openWall(key) {
  const d = screen.getAllDisplays().find((x) => String(x.id) === key);
  if (!d || walls.has(key)) return;
  const win = new BrowserWindow({
    ...d.bounds, frame: false, show: false, skipTaskbar: true, focusable: false, resizable: false, thickFrame: false,
    hasShadow: false, roundedCorners: false, backgroundColor: '#17181c', enableLargerThanScreen: true,
    webPreferences: { preload: path.join(SRC, 'preload-wall.js'), backgroundThrottling: false },
  });
  const rec = { win, paused: false };
  walls.set(key, rec);
  guard(win);
  win.on('closed', () => { if (walls.get(key) === rec) walls.delete(key); });
  win.webContents.on('render-process-gone', () => { if (!win.isDestroyed()) win.destroy(); });
  win.webContents.on('did-finish-load', () => {
    if (win.isDestroyed()) return;
    win.webContents.send('wall', wallView(key));
    syncAudio(key, win);
    win.showInactive();
    let ok = false;
    try { ok = win32.attach(win, physical(d)); } catch (e) { log('attach', e); }
    if (!ok) { win.destroy(); log('attach', 'não consegui prender a janela na área de trabalho'); if (ui && !warned) ui.webContents.send('toast', 'Não consegui colocar o wallpaper na área de trabalho. Vou tentar de novo em instantes.'); warned = true; }
  });
  win.loadURL('moldura://app/wall.html');
}
function syncAudio(key, win) {
  if (win.webContents.isLoading()) return;
  const on = (state.widgets[key] || []).some((w) => w.type === 'audio');
  win.webContents.executeJavaScript(`window.molduraAudio && window.molduraAudio(${on})`, true).catch((e) => log('som', e));
}
function syncWalls(rebuild) {
  const live = new Set(displays().filter((d) => state.monitors[d.key]?.wp || (state.widgets[d.key] || []).length && state.monitors[d.key]?.wp).map((d) => d.key));
  let closed = false;
  for (const [key, w] of [...walls]) if (rebuild || !live.has(key)) { walls.delete(key); if (!w.win.isDestroyed()) w.win.destroy(); closed = true; }
  for (const key of live) openWall(key);
  if (closed && !live.size) win32.restoreDesktop();
}

function log(where, e) {
  try { fs.appendFileSync(path.join(DATA, 'moldura.log'), `${new Date().toISOString()} ${where}: ${e?.stack || e}\n`); } catch {}
}

// Uma vez por segundo: precisa pausar? o Explorer reiniciou?
let lastRepair = 0, warned = false;
function tick() {
  let fg = null, batt = false;
  try { fg = win32.foreground(); } catch (e) { log('foreground', e); }
  try { batt = powerMonitor.isOnBatteryPower(); } catch {}
  const s = state.settings;
  for (const d of screen.getAllDisplays()) {
    const w = walls.get(String(d.id));
    if (!w || w.win.isDestroyed()) continue;
    let covered = false;
    if (fg) {
      const b = physical(d), r = fg.rect;
      const full = r.left <= b.x && r.top <= b.y && r.right >= b.x + b.width && r.bottom >= b.y + b.height;
      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
      const here = cx >= b.x && cx < b.x + b.width && cy >= b.y && cy < b.y + b.height;
      covered = (s.pauseFullscreen && full && !fg.zoomed) || (s.pauseMaximized && fg.zoomed && here);
    }
    const p = manualPause || covered || (s.pauseBattery && batt);
    if (p !== w.paused) { w.paused = p; w.win.webContents.send('pause', p); }
  }
  if (Date.now() - lastRepair > 4000) {
    lastRepair = Date.now();
    for (const [key, w] of [...walls]) {
      let ok = true;
      if (w.win.isDestroyed()) ok = false;
      else if (w.win.isVisible()) try { ok = win32.isAttached(w.win); } catch { ok = false; }
      if (!ok) { walls.delete(key); if (!w.win.isDestroyed()) w.win.destroy(); }
    }
    syncWalls();
  }
}

// ---------- CPU / memória / clima ----------
let prevCpu = null, weather = null;
function sendStats() {
  if (!Object.values(state.widgets).flat().some((w) => w.type === 'sistema')) return;
  const cpu = os.cpus().reduce((a, c) => { const tot = Object.values(c.times).reduce((x, y) => x + y, 0); return { idle: a.idle + c.times.idle, tot: a.tot + tot }; }, { idle: 0, tot: 0 });
  const use = prevCpu && cpu.tot > prevCpu.tot ? 1 - (cpu.idle - prevCpu.idle) / (cpu.tot - prevCpu.tot) : 0;
  prevCpu = cpu;
  const st = { cpu: use, ram: 1 - os.freemem() / os.totalmem() };
  for (const w of walls.values()) if (!w.win.isDestroyed()) w.win.webContents.send('stats', st);
  if (ui && !ui.isDestroyed() && ui.isVisible()) ui.webContents.send('stats', st);
}
async function getJSON(url) {
  const r = await net.fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
async function updateWeather() {
  const c = state.settings.city;
  if (!c) { weather = null; return; }
  const inBar = state.dock.on && state.dock.mode === 'barra' && state.dock.show.clima;
  if (!inBar && !Object.values(state.widgets).flat().some((w) => w.type === 'clima')) return;
  try {
    const j = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`);
    weather = { city: c.name, temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]) };
    changed(); extras?.refreshDock();
  } catch (e) { log('clima', e); }
}

// ---------- ações ----------
function apply(id, key) {
  if (id && !resolve(id)) return;
  const keys = key === 'todos' ? displays().map((d) => d.key) : [key];
  for (const k of keys) {
    const old = state.monitors[k] || {};
    state.monitors[k] = { wp: id, pos: old.wp === id ? old.pos : null, fx: old.fx || null };
  }
  changed(); syncWalls();
}
const SCENE_IDS = ['scenes-dark.js', 'scenes.js'].flatMap((f) => [...fs.readFileSync(path.join(SRC, f), 'utf8').matchAll(/(?:\{ id: |^  S\()'([a-z-]+)'/gm)]).map((m) => 's:' + m[1]);
function shuffle() {
  const mine = state.library.map((x) => x.id), all = [...SCENE_IDS, ...mine];
  const favs = state.favorites.filter(resolve), from = state.settings.rotateFrom;
  const base = from === 'favoritos' && favs.length ? favs : from === 'meus' && mine.length ? mine : all;
  for (const d of displays()) {
    const opts = base.filter((x) => x !== state.monitors[d.key]?.wp);
    if (opts.length) apply(opts[crypto.randomInt(opts.length)], d.key);
  }
}
let rotateTimer = null;
function setRotate() {
  clearInterval(rotateTimer);
  if (state.settings.rotate > 0) rotateTimer = setInterval(() => { if (!manualPause) shuffle(); }, state.settings.rotate * 60000);
}
function addFile(p, title) {
  const ext = path.extname(p).slice(1).toLowerCase(), type = Object.keys(TYPES).find((k) => TYPES[k].includes(ext));
  const id = 'u:' + crypto.randomUUID(), file = id.slice(2) + '.' + ext;
  fs.copyFileSync(p, path.join(LIB, file));
  state.library.unshift({ id, type, title: String(title).slice(0, 80), file, at: Date.now() });
  changed();
  return id;
}
function importPaths(paths) {
  const added = [], failed = [];
  for (const p of paths) {
    try {
      const ext = path.extname(p).slice(1).toLowerCase();
      const type = Object.keys(TYPES).find((k) => TYPES[k].includes(ext));
      if (!type || !fs.statSync(p).isFile()) { failed.push(path.basename(p)); continue; }
      added.push(addFile(p, path.basename(p, path.extname(p))));
    } catch (e) { log('importar', e); failed.push(path.basename(String(p))); }
  }
  return { added: added.length, failed };
}
function removeItem(id) {
  const it = state.library.find((x) => x.id === id);
  if (!it) return;
  state.library = state.library.filter((x) => x !== it);
  state.favorites = state.favorites.filter((x) => x !== id);
  for (const k of Object.keys(state.monitors)) if (state.monitors[k].wp === id) delete state.monitors[k];
  changed(); syncWalls();
  setTimeout(() => { for (const f of [it.file, it.file + '.thumb.jpg']) fs.rm(path.join(LIB, f), { force: true }, () => {}); }, 800);
}

const num = (v, a, b, d) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d);
const WTYPES = ['relogio', 'data', 'calendario', 'nota', 'clima', 'sistema', 'musica', 'bateria', 'saudacao', 'contagem', 'tarefas', 'frase', 'ano', 'audio'];
const pick = (v, list) => (list.includes(v) ? v : list[0]);
const cleanWidgets = (list) => (Array.isArray(list) ? list : []).slice(0, 20).filter((w) => WTYPES.includes(w?.type)).map((w) => ({
  id: String(w.id).slice(0, 40), type: w.type, x: num(w.x, 0, 100, 50), y: num(w.y, 0, 100, 50), s: num(w.s, 0.4, 3, 1),
  tone: w.tone === 'escuro' ? 'escuro' : 'claro', plate: !!w.plate, text: String(w.text || '').slice(0, 400),
  v: pick(w.v, ['digital', 'empilhado', 'analogico', 'extenso', 'flip']), f: pick(w.f, ['padrao', 'fina', 'serifa']), a: pick(w.a, ['centro', 'esq', 'dir']),
  h12: !!w.h12, sec: !!w.sec, d: /^\d{4}-\d\d-\d\d$/.test(w.d) ? w.d : '', color: /^#[0-9a-f]{6}$/i.test(w.color) ? w.color : '',
}));
const EFFECTS = ['', 'respirar', 'chuva', 'neve', 'brasas', 'petalas', 'vagalumes', 'poeira'];
const cleanFx = (f) => f ? { brilho: num(f.brilho, 0.3, 1.3, 1), sat: num(f.sat, 0, 1.6, 1), blur: num(f.blur, 0, 20, 0), vinheta: num(f.vinheta, 0, 1, 0), efeito: pick(f.efeito, EFFECTS) } : null;
const API = {
  get: () => snapshot(),
  apply: (id, key) => apply(id ? String(id) : null, String(key)),
  shuffle,
  pause: (v) => { manualPause = !!v; changed(); tick(); },
  fav: (id) => { id = String(id); state.favorites = state.favorites.includes(id) ? state.favorites.filter((x) => x !== id) : [id, ...state.favorites]; changed(); },
  pos: (key, p) => {
    const m = state.monitors[key];
    if (!m) return;
    m.pos = p ? { x: num(p.x, 0, 100, 50), y: num(p.y, 0, 100, 50), z: num(p.z, 1, 4, 1), fit: p.fit === 'contain' ? 'contain' : 'cover' } : null;
    changed();
  },
  widgets: (key, list) => {
    state.widgets[key] = cleanWidgets(list);
    changed(); updateWeather(); extras.syncMusic();
  },
  fx: (key, fx) => {
    const m = (state.monitors[key] ||= { wp: null, pos: null });
    m.fx = cleanFx(fx); changed();
  },
  presetSave: (key, name) => {
    const widgets = cleanWidgets(state.widgets[key]), fx = cleanFx(state.monitors[key]?.fx);
    if (!widgets.length && !fx) return false;
    state.presets = [...state.presets, { id: 'p-' + crypto.randomUUID(), name: String(name || '').trim().slice(0, 30) || 'Meu preset', widgets, fx }].slice(-20);
    changed(); return true;
  },
  presetRemove: (id) => { state.presets = state.presets.filter((p) => p.id !== String(id)); changed(); },
  onlineCats: () => online.cats(),
  search: (o) => online.search({ cat: String(o?.cat || ''), q: String(o?.q || ''), sort: String(o?.sort || ''), page: +o?.page || 1, seed: String(o?.seed || '') }),
  download: async (id, title) => {
    try { return { ok: await online.download(String(id), String(title || '')) }; }
    catch (e) { log('baixar', e); return { error: /^HTTP|abort|fetch|net::/i.test(e.message) || e.name === 'TimeoutError' ? 'Não consegui baixar. Confira a internet e tente de novo.' : e.message }; }
  },
  webPage: (id) => { if (/^[a-z0-9]{4,8}$/i.test(String(id))) shell.openExternal('https://wallhaven.cc/w/' + id); },
  updateCheck: () => updater?.check(true),
  updateInstall: () => updater?.install(true),
  updatePage: () => shell.openExternal(`https://github.com/${PKG.moldura?.updates}/releases/latest`),
  settings: (p) => {
    const s = state.settings, d = DEFAULTS.settings;
    for (const k of Object.keys(d)) if (k in p && k !== 'city') {
      if (typeof d[k] === 'boolean') s[k] = !!p[k];
      else if (typeof d[k] === 'number') s[k] = num(p[k], 0, 1440, d[k]);
      else s[k] = String(p[k]).slice(0, 20);
    }
    if ('city' in p) s.city = p.city ? { name: String(p.city.name).slice(0, 60), lat: num(p.city.lat, -90, 90, 0), lon: num(p.city.lon, -180, 180, 0) } : null;
    if ('autostart' in p) app.setLoginItemSettings({ openAtLogin: s.autostart, args: ['--oculto'] });
    if ('rotate' in p) setRotate();
    if ('city' in p) { weather = null; updateWeather(); }
    if ('theme' in p) overlay();
    changed(); tick();
  },
  import: async () => {
    const r = await dialog.showOpenDialog(ui, { title: 'Adicionar wallpapers', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Imagens, GIFs, vídeos e HTML', extensions: Object.values(TYPES).flat() }] });
    return r.canceled ? null : importPaths(r.filePaths);
  },
  drop: (paths) => importPaths((Array.isArray(paths) ? paths : []).map(String).slice(0, 200)),
  thumb: (id, url) => {
    const it = state.library.find((x) => x.id === id);
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(url));
    if (!it || !m || m[1].length > 2e6) return;
    fs.writeFileSync(path.join(LIB, it.file + '.thumb.jpg'), Buffer.from(m[1], 'base64'));
    it.thumb = true; changed();
  },
  rename: (id, title) => { const it = state.library.find((x) => x.id === id); if (it && String(title).trim()) { it.title = String(title).trim().slice(0, 80); changed(); } },
  remove: (id) => removeItem(String(id)),
  city: async (q) => {
    const j = await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=6&language=pt&name=' + encodeURIComponent(String(q).slice(0, 80)));
    return (j.results || []).map((c) => ({ name: c.name, where: [c.admin1, c.country].filter(Boolean).join(', '), lat: c.latitude, lon: c.longitude }));
  },
  folder: () => { shell.openPath(DATA); },
};

// ---------- protocolo interno ----------
function serve(req) {
  const u = new URL(req.url);
  const name = decodeURIComponent(u.pathname.slice(1));
  let file, csp = CSP;
  if (u.host === 'app') {
    file = path.normalize(path.join(SRC, name));
    if (!file.startsWith(SRC + path.sep)) return new Response('', { status: 403 });
  } else if (u.host === 'lib' || u.host === 'thumb') {
    const it = state.library.find((x) => x.id === 'u:' + name);
    if (!it) return new Response('', { status: 404 });
    file = path.join(LIB, it.file + (u.host === 'thumb' ? '.thumb.jpg' : ''));
    csp = LIB_CSP;
  } else return new Response('', { status: 404 });
  let st;
  try { st = fs.statSync(file); } catch { return new Response('', { status: 404 }); }
  const headers = { 'Content-Type': MIME[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream', 'Content-Security-Policy': csp, 'Access-Control-Allow-Origin': 'moldura://app', 'Accept-Ranges': 'bytes' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  let start = 0, end = st.size - 1, status = 200;
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = +m[1]; if (m[2]) end = Math.min(end, +m[2]); } else start = Math.max(0, st.size - +m[2]);
    if (start > end) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${st.size}` } });
    status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${st.size}`;
  }
  headers['Content-Length'] = String(Math.max(0, end - start + 1));
  if (!st.size) return new Response('', { headers });
  return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })), { status, headers });
}
function guard(win) {
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

// ---------- janela principal e bandeja ----------
const BAR = { claro: { color: '#f5f2ee', symbolColor: '#1c1a22', height: 40 }, escuro: { color: '#0f0e13', symbolColor: '#f4f1ec', height: 40 } };
const bar = () => BAR[state.settings.theme] || BAR.claro;
function overlay() { if (ui && win32.isWin) { ui.setTitleBarOverlay(bar()); ui.setBackgroundColor(bar().color); } }
const icon = () => nativeImage.createFromPath(path.join(SRC, 'icon.png'));
function openUI() {
  if (ui) { ui.show(); if (ui.isMinimized()) ui.restore(); ui.focus(); return; }
  ui = new BrowserWindow({
    width: 1240, height: 820, minWidth: 860, minHeight: 600, show: false, title: 'Vitral', icon: icon(), backgroundColor: bar().color,
    titleBarStyle: 'hidden', titleBarOverlay: win32.isWin ? bar() : false,
    webPreferences: { preload: path.join(SRC, 'preload.js') },
  });
  guard(ui);
  ui.removeMenu();
  ui.once('ready-to-show', () => ui.show());
  ui.on('close', (e) => { if (!quitting && state.settings.closeToTray) { e.preventDefault(); ui.hide(); } });
  ui.on('closed', () => { ui = null; if (!quitting && !state.settings.closeToTray) app.quit(); });
  ui.loadURL('moldura://app/ui.html');
}
function refreshTray() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir o Vitral', click: openUI },
    { label: 'Sortear outro wallpaper', click: shuffle },
    { label: manualPause ? 'Retomar' : 'Pausar', click: () => API.pause(!manualPause) },
    { type: 'separator' },
    { label: 'Sair', click: () => app.quit() },
  ]));
}

app.on('second-instance', (_e, argv) => { if (argv.includes('--sair')) app.quit(); else if (app.isReady()) openUI(); });
app.on('window-all-closed', () => {});
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => {
  if (!state) return;
  try { flush(); } catch (e) { log('salvar', e); }
  for (const w of walls.values()) if (!w.win.isDestroyed()) w.win.destroy();
  try { win32.restoreDesktop(); } catch {}
});
function startUpdater() {
  // Só no app instalado (em "npm start" não há o que atualizar).
  if (!win32.isWin || !app.isPackaged) return;
  updater = createUpdater({
    version: app.getVersion(), repo: PKG.moldura?.updates, dir: path.join(DATA, 'atualizacao'),
    fetch: (...a) => net.fetch(...a), log, quit: () => app.quit(),
    run: (file, args) => spawn(file, args, { detached: true, stdio: 'ignore' }).unref(),
    onStatus: (s) => { if (ui && !ui.isDestroyed()) ui.webContents.send('update', s); },
    auto: () => state.settings.autoUpdate,
    // instala sozinho só com a janela fechada, o PC parado há um minuto e sem jogo em tela cheia
    canInstall: () => {
      if (ui && ui.isVisible()) return false;
      try { if (powerMonitor.getSystemIdleTime() < 60) return false; const fg = win32.foreground(); if (fg && !fg.zoomed) { const b = physical(screen.getPrimaryDisplay()); if (fg.rect.right - fg.rect.left >= b.width && fg.rect.bottom - fg.rect.top >= b.height) return false; } } catch (e) { log('atualização', e); return false; }
      return true;
    },
    memory: { get: () => state.updateTried, set: (v) => { state.updateTried = v; flush(); } },
  });
  const check = () => { if (state.settings.autoUpdate) updater.check(); };
  setTimeout(check, 20000);
  setInterval(check, 3 * 3600000);
  setInterval(() => { if (updater.status().state === 'erro') check(); }, 20 * 60000); // deu erro: tenta antes das 3 horas
  setInterval(() => updater.maybeInstall(), 60000);
}

app.whenReady().then(() => {
  if (leaving) return;
  app.setAppUserModelId('app.moldura.desktop');
  loadState();
  protocol.handle('moldura', serve);
  online = createOnline({
    fetch: (...a) => net.fetch(...a), state: () => state, libDir: () => LIB,
    addToLibrary: ({ file, type, title, wh }) => { const id = 'u:' + path.parse(file).name; state.library.unshift({ id, type, title, file, wh, at: Date.now() }); changed(); return id; },
    screenPx: () => { const d = screen.getPrimaryDisplay(); return { w: Math.round(d.size.width * d.scaleFactor), h: Math.round(d.size.height * d.scaleFactor) }; },
  });
  // Captura o som do PC (loopback) apenas para as janelas de wallpaper, para o visualizador.
  session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
    const ours = [...walls.values()].some((w) => !w.win.isDestroyed() && w.win.webContents.mainFrame === request.frame);
    if (!ours) return callback({});
    desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } })
      .then((s) => callback(s[0] ? { video: s[0], audio: 'loopback' } : {})).catch((e) => { log('som', e); callback({}); });
  });
  ipcMain.handle('api', (e, name, ...args) => {
    if (e.sender !== ui?.webContents || e.senderFrame !== ui.webContents.mainFrame || !Object.hasOwn(API, name)) throw new Error('negado');
    return API[name](...args);
  });
  ipcMain.handle('dock', (e, name, ...args) => {
    if (!extras?.owns(e.sender) || e.senderFrame !== e.sender.mainFrame || !Object.hasOwn(extras.DOCK_API, name)) throw new Error('negado');
    return extras.DOCK_API[name](...args);
  });
  extras = require('./extras')({
    S: () => state, log, changed, flush, guard, addFile, shuffle, openUI, ui: () => ui, lib: () => LIB,
    toast: (m) => { if (ui && !ui.isDestroyed()) ui.webContents.send('toast', m); },
    onMusic: () => changed(), weather: () => weather,
  });
  Object.assign(API, extras.API);
  tray = new Tray(icon().resize({ width: 32, height: 32 }));
  tray.setToolTip('Vitral');
  tray.on('click', openUI);
  refreshTray();
  if (!process.argv.includes('--oculto')) openUI();
  syncWalls();
  startUpdater();
  let rt;
  const relayout = (_e, _d, what) => {
    // só a área livre mudou (barra reservando espaço): o wallpaper não precisa ser refeito
    if (what?.every((m) => m === 'workArea')) return;
    clearTimeout(rt); rt = setTimeout(() => { syncWalls(true); changed(); }, 900);
  };
  for (const ev of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(ev, relayout);
  setInterval(tick, 1000);
  setInterval(sendStats, 2000);
  setInterval(updateWeather, 30 * 60000);
  updateWeather(); setRotate();
});

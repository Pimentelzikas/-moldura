// Ponte com o Windows: coloca uma janela atrás dos ícones da área de trabalho
// e descobre se há um jogo/janela cobrindo a tela.
const os = require('os');
const isWin = process.platform === 'win32';
let api = null;

if (isWin) {
  const koffi = require('koffi');
  const u = koffi.load('user32.dll');
  koffi.struct('POINT', { x: 'int32_t', y: 'int32_t' });
  koffi.struct('RECT', { left: 'int32_t', top: 'int32_t', right: 'int32_t', bottom: 'int32_t' });
  const a = koffi.load('advapi32.dll');
  const k = koffi.load('kernel32.dll'), sh = koffi.load('shell32.dll'), dwm = koffi.load('dwmapi.dll');
  koffi.struct('APPBARDATA', { cbSize: 'uint32_t', hWnd: 'intptr_t', uCallbackMessage: 'uint32_t', uEdge: 'uint32_t', rc: 'RECT', lParam: 'intptr_t' });
  koffi.proto('int __stdcall EnumWindowsProc(intptr_t h, intptr_t l)');
  api = {
    appbarSize: koffi.sizeof('APPBARDATA'),
    SHAppBarMessage: sh.func('uintptr_t __stdcall SHAppBarMessage(uint32_t msg, _Inout_ APPBARDATA *d)'),
    EnumWindows: u.func('int __stdcall EnumWindows(EnumWindowsProc *cb, intptr_t l)'),
    EnumChildWindows: u.func('int __stdcall EnumChildWindows(intptr_t parent, EnumWindowsProc *cb, intptr_t l)'),
    IsWindowVisible: u.func('int __stdcall IsWindowVisible(intptr_t h)'),
    IsIconic: u.func('int __stdcall IsIconic(intptr_t h)'),
    // Async: janela de outro programa travado não pode travar a Moldura junto.
    ShowWindowAsync: u.func('int __stdcall ShowWindowAsync(intptr_t h, int cmd)'),
    SetForegroundWindow: u.func('int __stdcall SetForegroundWindow(intptr_t h)'),
    GetWindow: u.func('intptr_t __stdcall GetWindow(intptr_t h, uint32_t cmd)'),
    GetWindowTextW: u.func('int __stdcall GetWindowTextW(intptr_t h, _Out_ uint16_t *buf, int n)'),
    GetWindowThreadProcessId: u.func('uint32_t __stdcall GetWindowThreadProcessId(intptr_t h, _Out_ uint32_t *pid)'),
    BroadcastSetting: u.func('__stdcall', 'SendMessageTimeoutW', 'intptr_t', ['intptr_t', 'uint32_t', 'uintptr_t', 'str16', 'uint32_t', 'uint32_t', koffi.out(koffi.pointer('uintptr_t'))]),
    DwmGetWindowAttribute: dwm.func('int32_t __stdcall DwmGetWindowAttribute(intptr_t h, uint32_t attr, _Out_ uint32_t *v, uint32_t cb)'),
    OpenProcess: k.func('intptr_t __stdcall OpenProcess(uint32_t access, int inherit, uint32_t pid)'),
    QueryFullProcessImageNameW: k.func('int __stdcall QueryFullProcessImageNameW(intptr_t h, uint32_t flags, _Out_ uint16_t *buf, _Inout_ uint32_t *n)'),
    CloseHandle: k.func('int __stdcall CloseHandle(intptr_t h)'),
    keybd_event: u.func('void __stdcall keybd_event(uint8_t vk, uint8_t scan, uint32_t flags, uintptr_t extra)'),
    RegGetValueW: a.func('int32_t __stdcall RegGetValueW(intptr_t k, str16 sub, str16 val, uint32_t flags, _Out_ uint32_t *type, _Out_ uint16_t *buf, _Inout_ uint32_t *cb)'),
    RegSetKeyValueW: a.func('int32_t __stdcall RegSetKeyValueW(intptr_t k, str16 sub, str16 val, uint32_t type, const uint16_t *buf, uint32_t cb)'),
    RegDeleteKeyValueW: a.func('int32_t __stdcall RegDeleteKeyValueW(intptr_t k, str16 sub, str16 val)'),
    FindWindowExW: u.func('intptr_t __stdcall FindWindowExW(intptr_t parent, intptr_t after, str16 cls, str16 title)'),
    SendMessageTimeoutW: u.func('intptr_t __stdcall SendMessageTimeoutW(intptr_t h, uint32_t msg, uintptr_t w, intptr_t l, uint32_t flags, uint32_t ms, _Out_ uintptr_t *res)'),
    GetWindowLongPtrW: u.func('intptr_t __stdcall GetWindowLongPtrW(intptr_t h, int i)'),
    SetWindowLongPtrW: u.func('intptr_t __stdcall SetWindowLongPtrW(intptr_t h, int i, intptr_t v)'),
    SetLayeredWindowAttributes: u.func('int __stdcall SetLayeredWindowAttributes(intptr_t h, uint32_t key, uint8_t alpha, uint32_t flags)'),
    SetParent: u.func('intptr_t __stdcall SetParent(intptr_t h, intptr_t parent)'),
    GetParent: u.func('intptr_t __stdcall GetParent(intptr_t h)'),
    SetWindowPos: u.func('int __stdcall SetWindowPos(intptr_t h, intptr_t after, int x, int y, int w, int hh, uint32_t flags)'),
    MapWindowPoints: u.func('int __stdcall MapWindowPoints(intptr_t from, intptr_t to, _Inout_ POINT *p, uint32_t n)'),
    IsWindow: u.func('int __stdcall IsWindow(intptr_t h)'),
    IsZoomed: u.func('int __stdcall IsZoomed(intptr_t h)'),
    GetForegroundWindow: u.func('intptr_t __stdcall GetForegroundWindow()'),
    GetWindowRect: u.func('int __stdcall GetWindowRect(intptr_t h, _Out_ RECT *r)'),
    GetClassNameW: u.func('int __stdcall GetClassNameW(intptr_t h, _Out_ uint16_t *buf, int n)'),
    SystemParametersInfoW: u.func('int __stdcall SystemParametersInfoW(uint32_t a, uint32_t n, _Inout_ uint16_t *p, uint32_t f)'),
  };
}

const NOACTIVATE = 0x10, SHOW = 0x40, NOSIZE = 1, NOMOVE = 2, FRAMECHANGED = 0x20;

function findHost() {
  const progman = api.FindWindowExW(0, 0, 'Progman', null);
  if (!progman) return null;
  // Pede ao Explorer para criar a camada entre o papel de parede e os ícones.
  api.SendMessageTimeoutW(progman, 0x052c, 0xd, 0, 0, 1000, [0]);
  api.SendMessageTimeoutW(progman, 0x052c, 0xd, 1, 0, 1000, [0]);

  // Windows 11 24H2+: ícones e WorkerW são filhos do próprio Progman.
  const inner = api.FindWindowExW(progman, 0, 'SHELLDLL_DefView', null);
  const raised = (BigInt(api.GetWindowLongPtrW(progman, -20)) & 0x00200000n) !== 0n;
  if (inner && raised) {
    return { parent: progman, defView: inner, worker: api.FindWindowExW(progman, 0, 'WorkerW', null) };
  }
  // Windows 10 / 11 anteriores: o WorkerW certo é o irmão logo depois do que tem os ícones.
  let w = 0;
  for (let i = 0; i < 200; i++) {
    w = api.FindWindowExW(0, w, 'WorkerW', null);
    if (!w) break;
    if (api.FindWindowExW(w, 0, 'SHELLDLL_DefView', null)) {
      const host = api.FindWindowExW(0, w, 'WorkerW', null);
      if (host) return { parent: host };
    }
  }
  return { parent: progman, defView: inner || 0 };
}

const handleOf = (win) => win.getNativeWindowHandle().readBigInt64LE(0);

function attach(win, rect) {
  if (!isWin) return true;
  const host = findHost();
  if (!host) return false;
  const h = handleOf(win);

  let style = BigInt.asUintN(32, BigInt(api.GetWindowLongPtrW(h, -16)));
  style = (style & ~0x80cf0000n) | 0x40000000n; // sem moldura/popup, vira WS_CHILD
  api.SetWindowLongPtrW(h, -16, style);
  if (host.defView) {
    const ex = BigInt.asUintN(32, BigInt(api.GetWindowLongPtrW(h, -20))) | 0x00080000n;
    api.SetWindowLongPtrW(h, -20, ex);
    api.SetLayeredWindowAttributes(h, 0, 255, 2);
  }
  api.SetParent(h, host.parent);
  if (BigInt(api.GetParent(h)) !== BigInt(host.parent)) return false;

  const p = { x: rect.x, y: rect.y };
  api.MapWindowPoints(0, host.parent, p, 1);
  api.SetWindowPos(h, host.defView || 0, p.x, p.y, rect.width, rect.height, NOACTIVATE | SHOW | FRAMECHANGED);
  if (host.worker) api.SetWindowPos(host.worker, 1, 0, 0, 0, 0, NOACTIVATE | NOSIZE | NOMOVE);
  return true;
}

function isAttached(win) {
  if (!isWin) return true;
  const h = handleOf(win);
  return !!api.IsWindow(h) && !!api.GetParent(h);
}

const SHELL = new Set(['Progman', 'WorkerW', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd', 'XamlExplorerHostIslandWindow', 'Windows.UI.Core.CoreWindow']);
function foreground() {
  if (!isWin) return null;
  const h = api.GetForegroundWindow();
  if (!h) return null;
  const buf = new Uint16Array(256);
  const n = api.GetClassNameW(h, buf, 256);
  if (SHELL.has(String.fromCharCode(...buf.subarray(0, n)))) return null;
  const r = {};
  if (!api.GetWindowRect(h, r)) return null;
  return { rect: r, zoomed: !!api.IsZoomed(h) };
}

// Manda o Windows redesenhar o papel de parede original que já estava configurado.
function restoreDesktop() {
  if (!isWin) return;
  const buf = new Uint16Array(520);
  if (api.SystemParametersInfoW(0x73, 520, buf, 0)) api.SystemParametersInfoW(0x14, 0, buf, 0);
}

const HKCU = -2147483647, CUR = 'Control Panel\\Cursors';
function readReg(sub, val) { // null = não existe
  const buf = new Uint16Array(2048), cb = [4096], type = [0];
  if (api.RegGetValueW(HKCU, sub, val, 0x1000ffff, type, buf, cb) !== 0) return null;
  let n = cb[0] >> 1; while (n && !buf[n - 1]) n--;
  return { type: type[0], text: String.fromCharCode(...buf.subarray(0, n)) };
}
function writeReg(sub, val, v) {
  if (!v) return api.RegDeleteKeyValueW(HKCU, sub, val);
  const b = new Uint16Array(v.text.length + 1);
  for (let i = 0; i < v.text.length; i++) b[i] = v.text.charCodeAt(i);
  const e = api.RegSetKeyValueW(HKCU, sub, val, v.type, b, b.length * 2);
  if (e) throw new Error('registro ' + e);
}
const readCursors = (roles) => Object.fromEntries(['', ...roles].map((r) => [r, readReg(CUR, r)]));
function writeCursors(map) {
  for (const [r, v] of Object.entries(map)) writeReg(CUR, r, v);
  api.SystemParametersInfoW(0x57, 0, null, 0);
}
const steamPath = () => (isWin ? readReg('Software\\Valve\\Steam', 'SteamPath')?.text : null);
const VK = { tocar: 0xb3, proxima: 0xb0, anterior: 0xb1, mudo: 0xad, menos: 0xae, mais: 0xaf };
function mediaKey(k) { if (isWin && VK[k]) { api.keybd_event(VK[k], 0, 1, 0); api.keybd_event(VK[k], 0, 3, 0); } }

const text = (buf, n) => String.fromCharCode(...buf.subarray(0, Math.max(0, n)));
const className = (h) => { const b = new Uint16Array(256); return text(b, api.GetClassNameW(h, b, 256)); };

// ---------- barra de tarefas do Windows ----------
function taskbars() {
  const out = [], main = api.FindWindowExW(0, 0, 'Shell_TrayWnd', null);
  if (main) out.push(main);
  for (let h = 0, i = 0; i < 16; i++) { h = api.FindWindowExW(0, h, 'Shell_SecondaryTrayWnd', null); if (!h) break; out.push(h); }
  return out;
}
const appbarData = (h, extra) => ({ cbSize: api.appbarSize, hWnd: h, uCallbackMessage: 0x0401, uEdge: 3, rc: { left: 0, top: 0, right: 0, bottom: 0 }, lParam: 0, ...extra });
const ABM = { NEW: 0, REMOVE: 1, QUERYPOS: 2, SETPOS: 3, GETSTATE: 4, SETSTATE: 10 };
function getAutoHide() { return isWin && !!(Number(api.SHAppBarMessage(ABM.GETSTATE, appbarData(0))) & 1); }
function setAutoHide(on) {
  const h = isWin && taskbars()[0];
  if (h) api.SHAppBarMessage(ABM.SETSTATE, appbarData(h, { lParam: on ? 1 : 2 }));
}
// Só mexe no que precisa: é chamada uma vez por segundo enquanto a barra deve ficar escondida.
function setTaskbarVisible(v) {
  if (!isWin) return;
  for (const h of taskbars()) if (!!api.IsWindowVisible(h) !== v) api.ShowWindowAsync(h, v ? 5 : 0);
}

// Reserva um pedaço da tela para a nossa barra, para as janelas maximizadas não cobrirem.
// force: a barra do Windows está escondida, então o lugar dela é nosso, mesmo que o Windows
// ainda não tenha liberado o espaço (era isso que deixava a barra flutuando acima do rodapé).
function appbar(win, edge, rect, force) { // rect = monitor em pixels físicos + bar (altura)
  if (!isWin) return null;
  const h = handleOf(win), bottom = edge !== 'cima';
  const rc = { left: rect.x, right: rect.x + rect.width, top: bottom ? rect.y + rect.height - rect.bar : rect.y, bottom: bottom ? rect.y + rect.height : rect.y + rect.bar };
  api.SHAppBarMessage(ABM.NEW, appbarData(h));
  const d = appbarData(h, { uEdge: bottom ? 3 : 1, rc });
  api.SHAppBarMessage(ABM.QUERYPOS, d);
  if (force) d.rc = { ...rc };
  else if (bottom) d.rc.top = d.rc.bottom - rect.bar; else d.rc.bottom = d.rc.top + rect.bar;
  api.SHAppBarMessage(ABM.SETPOS, d);
  const r = force ? rc : d.rc;
  return { x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top };
}
function appbarRemove(win) { if (isWin && !win.isDestroyed()) api.SHAppBarMessage(ABM.REMOVE, appbarData(handleOf(win))); }

// ---------- janelas abertas (para a nossa barra) ----------
const exeCache = new Map();
function exeOf(pid) {
  if (exeCache.has(pid)) return exeCache.get(pid);
  let out = '';
  const p = api.OpenProcess(0x1000, 0, pid);
  if (p) {
    const b = new Uint16Array(1024), n = [1024];
    if (api.QueryFullProcessImageNameW(p, 0, b, n)) out = text(b, n[0]);
    api.CloseHandle(p);
  }
  if (exeCache.size > 500) exeCache.clear();
  exeCache.set(pid, out);
  return out;
}
const NOT_APPS = new Set(['Progman', 'WorkerW', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd', 'Windows.UI.Core.CoreWindow']);
function openWindows(skip) { // skip = janelas da própria Moldura que não entram
  if (!isWin) return [];
  const out = [], fg = String(api.GetForegroundWindow());
  api.EnumWindows((h) => {
    try {
      if (!api.IsWindowVisible(h) || skip?.has(String(h))) return 1;
      const ex = BigInt(api.GetWindowLongPtrW(h, -20));
      if (ex & 0x80n) return 1; // janela de ferramenta
      if (api.GetWindow(h, 4) && !(ex & 0x40000n)) return 1; // filha de outra
      const cloaked = [0];
      if (api.DwmGetWindowAttribute(h, 14, cloaked, 4) === 0 && cloaked[0]) return 1;
      const b = new Uint16Array(256), title = text(b, api.GetWindowTextW(h, b, 256));
      if (!title || NOT_APPS.has(className(h))) return 1;
      const pid = [0];
      api.GetWindowThreadProcessId(h, pid);
      out.push({ h: String(h), title, exe: exeOf(pid[0]), active: String(h) === fg });
    } catch {}
    return 1;
  }, 0);
  return out;
}
// Programas abertos sem nenhuma janela à vista (os que ficam "perto do relógio").
function backgroundApps(shown) { // shown = caminhos dos apps que já aparecem na barra, em minúsculas
  if (!isWin) return [];
  const found = new Map(), system = (process.env.SystemRoot || 'C:\\Windows').toLowerCase() + '\\';
  api.EnumWindows((h) => {
    try {
      const pid = [0];
      api.GetWindowThreadProcessId(h, pid);
      const exe = exeOf(pid[0]), key = exe.toLowerCase();
      if (!exe || pid[0] === process.pid || key.startsWith(system) || shown.has(key)) return 1;
      // guarda uma janela do programa (de preferência com título) para poder pedir o ícone dela
      const titled = api.GetWindowTextW(h, new Uint16Array(2), 2) > 0;
      const old = found.get(key);
      if (!old || (titled && !old.titled)) found.set(key, { exe, h: String(h), titled });
    } catch {}
    return 1;
  }, 0);
  return [...found.values()];
}
// Apps da Microsoft Store aparecem como "ApplicationFrameHost": o programa de verdade é uma janela filha.
function hostedExe(h) {
  if (!isWin) return '';
  const own = [0]; api.GetWindowThreadProcessId(BigInt(h), own);
  let found = '';
  api.EnumChildWindows(BigInt(h), (c) => {
    const pid = [0]; api.GetWindowThreadProcessId(c, pid);
    if (pid[0] && pid[0] !== own[0]) { found = exeOf(pid[0]); return found ? 0 : 1; }
    return 1;
  }, 0);
  return found;
}
function activate(h) {
  if (!isWin) return;
  const w = BigInt(h);
  if (!api.IsWindow(w)) return;
  if (api.IsIconic(w)) { api.ShowWindowAsync(w, 9); api.SetForegroundWindow(w); }
  else if (String(api.GetForegroundWindow()) === String(h)) api.ShowWindowAsync(w, 6);
  else api.SetForegroundWindow(w);
}

// ---------- ícones da área de trabalho ----------
function defView() {
  let v = api.FindWindowExW(api.FindWindowExW(0, 0, 'Progman', null), 0, 'SHELLDLL_DefView', null);
  for (let w = 0, i = 0; !v && i < 200; i++) { w = api.FindWindowExW(0, w, 'WorkerW', null); if (!w) break; v = api.FindWindowExW(w, 0, 'SHELLDLL_DefView', null); }
  return v;
}
function iconsVisible() {
  if (!isWin) return true;
  const v = defView(), list = v && api.FindWindowExW(v, 0, 'SysListView32', null);
  return !list || !!api.IsWindowVisible(list);
}
function setDesktopIcons(show) {
  if (!isWin) return false;
  const v = defView();
  if (!v || iconsVisible() === show) return false;
  api.SendMessageTimeoutW(v, 0x111, 0x7402, 0, 0, 1000, [0]); // o mesmo que "Exibir > Mostrar ícones"
  return true;
}

// ---------- ajustes da barra do Windows (registro) ----------
const ADV = 'Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced';
const SEARCH = 'Software\\Microsoft\\Windows\\CurrentVersion\\Search';
const TWEAKS = { align: [ADV, 'TaskbarAl', 1], taskview: [ADV, 'ShowTaskViewButton', 1], search: [SEARCH, 'SearchboxTaskbarMode', 2] };
function readDword(sub, val) {
  const buf = new Uint16Array(4), cb = [8], type = [0];
  if (api.RegGetValueW(HKCU, sub, val, 0x1000ffff, type, buf, cb) !== 0 || type[0] !== 4) return null;
  return (buf[0] | (buf[1] << 16)) >>> 0;
}
function taskbarTweaks() {
  if (!isWin) return { windows11: false, align: 1, taskview: 1, search: 2, autohide: false };
  const out = { windows11: +os.release().split('.')[2] >= 22000, autohide: getAutoHide() };
  for (const [k, [sub, val, def]] of Object.entries(TWEAKS)) out[k] = readDword(sub, val) ?? def;
  return out;
}
function setTaskbarTweak(k, v) {
  if (!isWin) return;
  if (k === 'autohide') return setAutoHide(!!v);
  const t = TWEAKS[k];
  if (!t) return;
  const n = Math.max(0, Math.min(3, v | 0));
  const e = api.RegSetKeyValueW(HKCU, t[0], t[1], 4, new Uint16Array([n, 0]), 4);
  if (e) throw new Error('registro ' + e);
  api.BroadcastSetting(0xffff, 0x1a, 0, 'TraySettings', 2, 500, [0]); // avisa o Explorer
}

module.exports = { backgroundApps, hostedExe, taskbars, getAutoHide, setAutoHide, setTaskbarVisible, appbar, appbarRemove, openWindows, activate, iconsVisible, setDesktopIcons, taskbarTweaks, setTaskbarTweak, handleOf, readCursors, writeCursors, steamPath, mediaKey, isWin, attach, isAttached, foreground, restoreDesktop };

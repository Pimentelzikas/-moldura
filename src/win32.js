// Ponte com o Windows: coloca uma janela atrás dos ícones da área de trabalho
// e descobre se há um jogo/janela cobrindo a tela.
const isWin = process.platform === 'win32';
let api = null;

if (isWin) {
  const koffi = require('koffi');
  const u = koffi.load('user32.dll');
  koffi.struct('POINT', { x: 'int32_t', y: 'int32_t' });
  koffi.struct('RECT', { left: 'int32_t', top: 'int32_t', right: 'int32_t', bottom: 'int32_t' });
  const a = koffi.load('advapi32.dll');
  api = {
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
const VK = { tocar: 0xb3, proxima: 0xb0, anterior: 0xb1 };
function mediaKey(k) { if (isWin && VK[k]) { api.keybd_event(VK[k], 0, 1, 0); api.keybd_event(VK[k], 0, 3, 0); } }

module.exports = { readCursors, writeCursors, steamPath, mediaKey, isWin, attach, isAttached, foreground, restoreDesktop };

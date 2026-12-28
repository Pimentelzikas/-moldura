const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('moldura', {
  call: (name, ...a) => ipcRenderer.invoke('api', name, ...a),
  on: (ev, fn) => { if (['state', 'stats', 'toast', 'update'].includes(ev)) ipcRenderer.on(ev, (_e, d) => fn(d)); },
  pathOf: (f) => webUtils.getPathForFile(f),
});

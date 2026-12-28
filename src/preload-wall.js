const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('wall', { on: (ev, fn) => { if (['wall', 'pause', 'stats'].includes(ev)) ipcRenderer.on(ev, (_e, d) => fn(d)); } });

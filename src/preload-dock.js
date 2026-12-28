const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dock', { call: (n, ...a) => ipcRenderer.invoke('dock', n, ...a), on: (ev, fn) => { if (['dock', 'menu', 'pop'].includes(ev)) ipcRenderer.on(ev, (_e, d) => fn(d)); } });

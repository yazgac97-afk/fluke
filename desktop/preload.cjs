// Narrow, typed bridge between the sandboxed UI and the main process. No Node APIs reach the page.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const info = ipcRenderer.sendSync('app:info');
let beforeClose = null;
ipcRenderer.on('app:before-close', async () => { try { if (beforeClose) await beforeClose(); } finally { ipcRenderer.send('app:close-ready'); } });
contextBridge.exposeInMainWorld('flukeNative', Object.freeze({
  info: Object.freeze(info),
  store: Object.freeze({
    loadAll: () => ipcRenderer.invoke('store:loadAll'),
    write: (key, json) => ipcRenderer.invoke('store:write', String(key), String(json))
  }),
  files: Object.freeze({
    save: req => ipcRenderer.invoke('files:save', { name: String(req && req.name), text: String(req && req.text) }),
    open: () => ipcRenderer.invoke('files:open')
  }),
  openExternal: url => ipcRenderer.send('shell:open', String(url)),
  setTheme: v => ipcRenderer.send('theme:set', { theme: String(v && v.theme), background: String(v && v.background) }),
  onBeforeClose: fn => { beforeClose = typeof fn === 'function' ? fn : null; }
}));

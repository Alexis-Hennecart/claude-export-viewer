const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('viewer', {
  setMenuLanguage: language => ipcRenderer.send('menu-language', language)
});

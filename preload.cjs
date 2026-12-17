const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  platform: process.platform,
  onOpenLawUrl: (callback) => ipcRenderer.on('open-law-url', (_event, url) => callback(url))
});

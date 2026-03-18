const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  onEffectImageUrl: (cb) => ipcRenderer.on('effect-image-url', (e, dataUrl) => cb(dataUrl)),
});

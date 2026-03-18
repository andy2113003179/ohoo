const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  onInitStore: (cb) => ipcRenderer.on('init-store', (e, store) => cb(store)),
  setCharacter: (character) => ipcRenderer.send('set-character', character),
  setSound: (sound) => ipcRenderer.send('set-sound', sound),
  getAssets: () => ipcRenderer.invoke('get-assets'),
});

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  onInitStore: (cb) => ipcRenderer.on('init-store', (e, store) => cb(store)),
  onSoundList: (cb) => ipcRenderer.on('sound-list', (e, list) => cb(list)),
  onUpdateCharacter: (cb) => ipcRenderer.on('update-character', (e, character) => cb(character)),
  onUpdateSound: (cb) => ipcRenderer.on('update-sound', (e, sound) => cb(sound)),
  moveWindow: (dx, dy) => ipcRenderer.send('float-move', { dx, dy }),
  showClickEffect: (characterName) => ipcRenderer.send('show-click-effect', characterName),
});

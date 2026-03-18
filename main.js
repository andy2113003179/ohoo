const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const STORE_FILE = path.join(app.getPath('userData'), 'ohou-store.json');

let floatWindow = null;
let settingsWindow = null;
let tray = null;
let clickEffectWindow = null;

// 读取本地存储
function loadStore() {
  try {
    const data = fs.readFileSync(STORE_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return { character: 'default', sound: 'ohh' };
  }
}

// 写入本地存储
function saveStore(obj) {
  fs.writeFileSync(STORE_FILE, JSON.stringify(obj, null, 2), 'utf-8');
}

function getAssetPath(...parts) {
  return path.join(__dirname, 'assets', ...parts);
}

// 悬浮窗口（初始在屏幕右下角）
function createFloatWindow() {
  const store = loadStore();
  const FLOAT_W = 200;
  const FLOAT_H = 200;
  const MARGIN = 24;
  const workArea = screen.getPrimaryDisplay().workArea;
  const floatX = workArea.x + workArea.width - FLOAT_W - MARGIN;
  const floatY = workArea.y + workArea.height - FLOAT_H - MARGIN;

  floatWindow = new BrowserWindow({
    width: FLOAT_W,
    height: FLOAT_H,
    x: floatX,
    y: floatY,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  floatWindow.loadFile(path.join(__dirname, 'index.html'));
  floatWindow.setIgnoreMouseEvents(false);
  floatWindow.webContents.on('did-finish-load', () => {
    floatWindow.webContents.send('init-store', store);
    const soundsDir = getAssetPath('sounds');
    let sounds = ['ohh'];
    try {
      if (fs.existsSync(soundsDir)) {
        sounds = fs.readdirSync(soundsDir)
          .filter(f => /\.(mp3|wav|ogg)$/i.test(f))
          .map(f => path.basename(f, path.extname(f)));
        if (sounds.length === 0) sounds = ['ohh'];
      }
    } catch (_) {}
    floatWindow.webContents.send('sound-list', sounds);
  });
  floatWindow.on('closed', () => { floatWindow = null; });
}

// 设置窗口（无菜单栏、简洁）
function createSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }
  const store = loadStore();
  settingsWindow = new BrowserWindow({
    width: 480,
    height: 560,
    show: false,
    autoHideMenuBar: true,
    title: '桌面宠物 - 设置',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload-settings.js'),
    },
  });
  settingsWindow.setMenuBarVisibility(false);
  settingsWindow.loadFile(path.join(__dirname, 'settings.html'));
  settingsWindow.on('closed', () => { settingsWindow = null; });
  settingsWindow.once('ready-to-show', () => {
    settingsWindow.show();
    settingsWindow.webContents.send('init-store', store);
  });
}

// 点击角色时：从宠物位置过渡到屏幕中央的动画窗口（约 2 秒后关闭，使用 GIF）
function showClickEffectWindow(characterName) {
  const oldWin = clickEffectWindow;
  clickEffectWindow = null;
  if (oldWin && !oldWin.isDestroyed()) {
    oldWin.removeAllListeners('closed');
    oldWin.close();
  }
  if (!floatWindow || floatWindow.isDestroyed()) return;
  const workArea = screen.getPrimaryDisplay().workArea;
  const [floatX, floatY] = floatWindow.getPosition();
  const bounds = floatWindow.getBounds();
  const petCenterX = floatX + bounds.width / 2;
  const petCenterY = floatY + bounds.height / 2;
  const relX = petCenterX - workArea.x;
  const relY = petCenterY - workArea.y;

  const name = characterName || 'default';
  const MIME = { '.gif': 'image/gif', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

  function findAndReadImage(dir) {
    const exts = ['.gif', '.GIF', '.png', '.jpg', '.jpeg', '.webp'];
    for (const ext of exts) {
      const p = path.join(dir, name + ext);
      if (fs.existsSync(p)) {
        const buf = fs.readFileSync(p);
        const mime = MIME[ext.toLowerCase()] || 'image/png';
        return 'data:' + mime + ';base64,' + buf.toString('base64');
      }
    }
    return '';
  }

  let imageDataUrl = findAndReadImage(getAssetPath('effect'));
  if (!imageDataUrl) imageDataUrl = findAndReadImage(getAssetPath('characters'));

  const win = new BrowserWindow({
    x: workArea.x,
    y: workArea.y,
    width: workArea.width,
    height: workArea.height,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    focusable: false,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload-effect.js'),
    },
  });
  clickEffectWindow = win;
  win.setIgnoreMouseEvents(true);
  win.loadFile(path.join(__dirname, 'click-effect.html'), {
    query: {
      startX: String(Math.round(relX)),
      startY: String(Math.round(relY)),
    },
  });
  win.webContents.on('did-finish-load', () => {
    if (!win.isDestroyed() && imageDataUrl) {
      win.webContents.send('effect-image-url', imageDataUrl);
    }
  });
  setTimeout(() => {
    if (!win.isDestroyed()) {
      win.close();
    }
    if (clickEffectWindow === win) clickEffectWindow = null;
  }, 2500);
  win.on('closed', () => {
    if (clickEffectWindow === win) clickEffectWindow = null;
  });
}

// 系统托盘
function createTray() {
  const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');
  let icon = null;
  if (fs.existsSync(iconPath)) {
    icon = nativeImage.createFromPath(iconPath);
  }
  if (!icon || icon.isEmpty()) {
    icon = nativeImage.createEmpty();
  }
  tray = new Tray(icon.isEmpty() ? nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAHklEQVQ4T2NkYGD4z0ABYBwNwMjAwMDAwMDwn4ECwDgagIkNAK5eBq1c+0eBAAAAAElFTkSuQmCC') : icon);
  tray.setToolTip('桌面宠物 - 左键打开设置');
  tray.on('click', () => createSettingsWindow());
  const contextMenu = Menu.buildFromTemplate([
    { label: '打开设置', click: () => createSettingsWindow() },
    { type: 'separator' },
    { label: '退出', click: () => app.quit() },
  ]);
  tray.setContextMenu(contextMenu);
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createFloatWindow();
  createSettingsWindow();
  settingsWindow.hide();
  createTray();

  // 设置窗口：选择角色
  ipcMain.on('set-character', (event, character) => {
    const store = loadStore();
    store.character = character;
    saveStore(store);
    if (floatWindow && !floatWindow.isDestroyed()) {
      floatWindow.webContents.send('update-character', character);
    }
  });

  // 设置窗口：选择音效
  ipcMain.on('set-sound', (event, sound) => {
    const store = loadStore();
    store.sound = sound;
    saveStore(store);
    if (floatWindow && !floatWindow.isDestroyed()) {
      floatWindow.webContents.send('update-sound', sound);
    }
  });

  // 悬浮窗：点击角色时在屏幕中央弹出动画
  ipcMain.on('show-click-effect', (event, characterName) => {
    showClickEffectWindow(characterName);
  });

  // 悬浮窗：拖动移动窗口（渲染进程发来位移，主进程改窗口位置）
  ipcMain.on('float-move', (event, { dx, dy }) => {
    if (floatWindow && !floatWindow.isDestroyed()) {
      const [x, y] = floatWindow.getPosition();
      floatWindow.setPosition(x + Math.round(dx), y + Math.round(dy));
    }
  });

  // 点击角色时显示屏幕中央弹窗动画
  ipcMain.on('show-click-effect', (event, characterName) => {
    showClickEffectWindow(characterName);
  });

  // 获取资源列表（角色、音效）供设置页使用，不足时用推荐占位
  const DEFAULT_CHARACTERS = ['default', 'cat', 'dog', 'rabbit'];
  const DEFAULT_SOUNDS = ['ohh', 'meow', 'pop', 'ding', 'blip'];
  ipcMain.handle('get-assets', () => {
    const charactersDir = getAssetPath('characters');
    const soundsDir = getAssetPath('sounds');
    let characters = [];
    let sounds = [];
    try {
      if (fs.existsSync(charactersDir)) {
        const names = fs.readdirSync(charactersDir)
          .filter(f => /\.(png|gif|jpg|jpeg|webp)$/i.test(f))
          .map(f => path.basename(f, path.extname(f)));
        characters = [...new Set(names)];
      }
    } catch (_) {}
    try {
      if (fs.existsSync(soundsDir)) {
        const names = fs.readdirSync(soundsDir)
          .filter(f => /\.(mp3|wav|ogg)$/i.test(f))
          .map(f => path.basename(f, path.extname(f)));
        sounds = [...new Set(names)];
      }
    } catch (_) {}
    if (characters.length === 0) characters = ['default'];
    const charSet = new Set(characters);
    DEFAULT_CHARACTERS.forEach((c) => { if (!charSet.has(c)) { characters.push(c); charSet.add(c); } });
    if (sounds.length === 0) sounds = ['ohh'];
    const soundSet = new Set(sounds);
    DEFAULT_SOUNDS.forEach((s) => { if (!soundSet.has(s)) { sounds.push(s); soundSet.add(s); } });
    return { characters, sounds };
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

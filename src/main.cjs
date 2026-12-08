const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');

const page = path.join(__dirname, 'index.html');
const title = 'Claude Export Viewer';

function createWindow() {
  const window = new BrowserWindow({
    title,
    width: 1140,
    height: 800,
    minWidth: 560,
    minHeight: 440,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
      partition: 'persist:viewer',
      preload: path.join(__dirname, 'preload.cjs')
    }
  });

  const contents = window.webContents;
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', event => event.preventDefault());
  contents.session.setPermissionRequestHandler((_contents, _permission, respond) => respond(false));
  contents.session.setPermissionCheckHandler(() => false);
  contents.session.webRequest.onBeforeRequest((request, respond) => {
    const url = new URL(request.url);
    const localAsset = url.protocol === 'file:' &&
      path.dirname(fileURLToPath(url)) === __dirname &&
      ['index.html', 'style.css', 'renderer.bundle.js'].includes(path.basename(fileURLToPath(url)));
    respond({ cancel: !localAsset && url.protocol !== 'blob:' });
  });

  window.loadFile(page);
}

function setMenu(labels) {
  const [file, edit, view, close, quit, undo, redo, cut, copy, paste, selectAll,
    resetZoom, zoomIn, zoomOut, hide, hideOthers, unhide] = labels;
  const isMac = process.platform === 'darwin';
  const macMenu = { label: title, submenu: [
    { role: 'hide', label: hide },
    { role: 'hideOthers', label: hideOthers },
    { role: 'unhide', label: unhide },
    { type: 'separator' },
    { role: 'quit', label: quit }
  ] };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(isMac ? [macMenu] : []),
    { label: file, submenu: [{ role: isMac ? 'close' : 'quit', label: isMac ? close : quit }] },
    { label: edit, submenu: [
      { role: 'undo', label: undo }, { role: 'redo', label: redo }, { type: 'separator' },
      { role: 'cut', label: cut }, { role: 'copy', label: copy }, { role: 'paste', label: paste },
      { role: 'selectAll', label: selectAll }
    ] },
    { label: view, submenu: [
      { role: 'resetZoom', label: resetZoom }, { role: 'zoomIn', label: zoomIn }, { role: 'zoomOut', label: zoomOut }
    ] }
  ]));
}

app.whenReady().then(async () => {
  const { languages, words } = await import('./i18n.mjs');
  setMenu(words('en').menu);
  ipcMain.on('menu-language', (event, language) => {
    if (event.senderFrame?.url === pathToFileURL(page).href && languages.includes(language)) {
      setMenu(words(language).menu);
    }
  });
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

const { app, BrowserWindow, Menu } = require('electron');
const path = require('node:path');
const { fileURLToPath } = require('node:url');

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
      partition: 'viewer'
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

  const menu = Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { role: 'fileMenu' },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }] }
  ]);
  Menu.setApplicationMenu(menu);
  window.loadFile(page);
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

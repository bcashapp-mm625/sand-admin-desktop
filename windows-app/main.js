// SAND admin panel as a Windows desktop app.
// Loads the live admin site in its own window, keeps the login saved on this PC,
// and sends any outside link to the normal browser.
const { app, BrowserWindow, Menu, shell, session } = require('electron');
const path = require('path');

const HOME = 'https://sand-admin-chi.vercel.app/';
const HOST = 'sand-admin-chi.vercel.app';
let win = null;

function isInternal(u) {
  try { return new URL(u).host === HOST; } catch (e) { return false; }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 900,
    minHeight: 600,
    title: 'سند — لوحة التحكم',
    backgroundColor: '#0f1115',
    autoHideMenuBar: false,
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      partition: 'persist:sand-admin',
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });

  win.loadURL(HOME);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isInternal(url)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (e, url) => {
    if (!isInternal(url)) { e.preventDefault(); shell.openExternal(url); }
  });

  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (!isMain) return;
    setTimeout(() => { if (win && !win.isDestroyed()) win.loadURL(HOME); }, 2500);
  });

  win.on('closed', () => { win = null; });
}

function buildMenu() {
  const t = {
    app: 'التطبيق',
    reload: 'إعادة تحميل',
    home: 'الرئيسية',
    print: 'طباعة',
    quit: 'إغلاق',
    view: 'العرض',
    zin: 'تكبير',
    zout: 'تصغير',
    zreset: 'الحجم الطبيعي',
    full: 'ملء الشاشة',
    tools: 'أدوات',
    dev: 'أدوات المطوّر'
  };
  const menu = Menu.buildFromTemplate([
    {
      label: t.app,
      submenu: [
        { label: t.home, accelerator: 'CmdOrCtrl+H', click: () => win && win.loadURL(HOME) },
        { label: t.reload, accelerator: 'CmdOrCtrl+R', click: () => win && win.webContents.reload() },
        { type: 'separator' },
        { label: t.print, accelerator: 'CmdOrCtrl+P', click: () => win && win.webContents.print({}) },
        { type: 'separator' },
        { label: t.quit, role: 'quit' }
      ]
    },
    {
      label: t.view,
      submenu: [
        { label: t.zin, role: 'zoomIn' },
        { label: t.zout, role: 'zoomOut' },
        { label: t.zreset, role: 'resetZoom' },
        { type: 'separator' },
        { label: t.full, role: 'togglefullscreen' }
      ]
    },
    {
      label: t.tools,
      submenu: [
        { label: t.dev, role: 'toggleDevTools' },
        { role: 'undo' }, { role: 'redo' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }
      ]
    }
  ]);
  Menu.setApplicationMenu(menu);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });

  app.whenReady().then(() => {
    buildMenu();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });

  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}

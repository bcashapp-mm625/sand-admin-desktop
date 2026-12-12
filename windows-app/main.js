const { app, BrowserWindow, ipcMain, dialog, shell, Notification, Tray, Menu, nativeImage, protocol, session } = require('electron');
const path = require('path');
const fs = require('fs');

const ASSETS = path.join(__dirname, 'assets');
const API = 'https://sand-api-bcashapp-mm625.vercel.app';
const UPDATE_REPO = 'bcashapp-mm625/sand-admin-desktop';
const VERSION = require('./package.json').version;

let win = null;
let tray = null;
let adminToken = '';
let lastEventId = null;
let pollStopped = false;
let quitting = false;

app.setAppUserModelId('com.sandstore.admin.desktop');
protocol.registerSchemesAsPrivileged([{
  scheme: 'app',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true }
}]);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.woff2': 'font/woff2'
};

function serve() {
  protocol.handle('app', async (request) => {
    try {
      const u = new URL(request.url);
      let p = decodeURIComponent(u.pathname || '/');
      if (p === '/' || p === '') p = '/index.html';
      const file = path.normalize(path.join(ASSETS, p));
      if (!file.startsWith(ASSETS)) return new Response('forbidden', { status: 403 });
      const data = await fs.promises.readFile(file);
      return new Response(data, { headers: { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' } });
    } catch (e) {
      return new Response('not found', { status: 404 });
    }
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1000, minHeight: 640,
    title: 'سند إدارة',
    backgroundColor: '#F4ECE0',
    icon: path.join(__dirname, 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });
  win.loadURL('app://sand/index.html');
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url && url !== 'about:blank') shell.openExternal(url);
    return { action: 'deny' };
  });
  win.on('close', (e) => {
    if (!quitting) { e.preventDefault(); win.hide(); }
  });
  win.on('closed', () => { win = null; });
}

function notify(title, body) {
  if (!Notification.isSupported()) return;
  try {
    const n = new Notification({ title, body, silent: false, icon: path.join(__dirname, 'icon.ico') });
    n.on('click', () => { if (win) { win.show(); win.focus(); } });
    n.show();
  } catch (e) { }
}

function eventText(ev) {
  const t = String(ev.type || '');
  if (t === 'order_status' || t === 'new_order') {
    return { title: 'طلب جديد في سند', body: ev.title || ev.message || 'وصل طلب جديد — افتح اللوحة تشوفه' };
  }
  if (t === 'chat') return { title: 'رسالة جديدة', body: ev.title || ev.message || 'فيه رسالة على الشات' };
  if (t === 'return') return { title: 'مرتجع جديد', body: ev.title || ev.message || 'فيه طلب مرتجع محتاج مراجعة' };
  if (t === 'payment') return { title: 'دفعة', body: ev.title || ev.message || 'فيه دفعة جديدة' };
  return { title: 'سند', body: ev.title || ev.message || t };
}

async function pollLoop() {
  if (pollStopped) return;
  if (!adminToken) { setTimeout(pollLoop, 3000); return; }
  try {
    const q = lastEventId === null ? '' : '&since=' + encodeURIComponent(lastEventId);
    const r = await fetch(API + '/api/events' + (q ? '?' + q.slice(1) : ''), {
      headers: { authorization: 'Bearer ' + adminToken, accept: 'application/json' }
    });
    if (r.status === 401) { adminToken = ''; }
    else if (r.ok) {
      const d = await r.json();
      if (d && d.last_id !== undefined && d.last_id !== null) lastEventId = d.last_id;
      const events = (d && d.events) || [];
      for (const ev of events) {
        if (ev && ev.channel && ev.channel !== 'admin') continue;
        const x = eventText(ev);
        notify(x.title, x.body);
      }
    }
  } catch (e) { }
  // one cheap poll every 15s instead of a held-open 25s long-poll that kept a serverless function busy nonstop
  setTimeout(pollLoop, 15000);
}

function makeTray() {
  try {
    let img = nativeImage.createFromPath(path.join(__dirname, 'icon.ico'));
    if (img.isEmpty()) img = nativeImage.createEmpty();
    tray = new Tray(img);
    const menu = Menu.buildFromTemplate([
      { label: 'فتح لوحة التحكم', click: () => { if (win) { win.show(); win.focus(); } else createWindow(); } },
      {
        label: 'تشغيل مع ويندوز', type: 'checkbox',
        checked: app.getLoginItemSettings().openAtLogin,
        click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked, args: ['--hidden'] })
      },
      { type: 'separator' },
      { label: 'خروج', click: () => { quitting = true; app.quit(); } }
    ]);
    tray.setToolTip('سند إدارة');
    tray.setContextMenu(menu);
    tray.on('double-click', () => { if (win) { win.show(); win.focus(); } });
  } catch (e) { }
}

function checkUpdates(manual) {
  const req = require('https').get('https://api.github.com/repos/' + UPDATE_REPO + '/releases/latest', {
    headers: { 'user-agent': 'SAND-Admin-Desktop/' + VERSION, accept: 'application/vnd.github+json' }
  }, (res) => {
    let b = '';
    res.on('data', (c) => b += c);
    res.on('end', () => {
      try {
        const j = JSON.parse(b);
        const tag = String(j.tag_name || '').replace(/^v/i, '');
        const asset = (j.assets || []).find((a) => /setup.*\.exe$/i.test(a.name)) || (j.assets || []).find((a) => /\.exe$/i.test(a.name));
        if (!tag || !asset) return;
        if (!isNewer(tag, VERSION)) {
          if (manual && win) dialog.showMessageBox(win, { type: 'info', title: 'سند إدارة', message: 'التطبيق محدّث بالفعل (' + VERSION + ').' });
          return;
        }
        if (!win) return;
        dialog.showMessageBox(win, {
          type: 'question', buttons: ['تحديث دلوقتي', 'بعدين'], defaultId: 0, cancelId: 1,
          title: 'تحديث جديد', message: 'فيه نسخة أحدث (' + tag + ') من تطبيق الإدارة.',
          detail: 'هينزّل المثبت ويفتحه، وبعدها التطبيق يقفل نفسه ويكمّل التثبيت.'
        }).then((r) => { if (r.response === 0) downloadAndRun(asset.browser_download_url); });
      } catch (e) { }
    });
  });
  req.on('error', () => { });
  req.setTimeout(20000, () => req.destroy());
}

function isNewer(a, b) {
  const x = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const y = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const p = x[i] || 0, q = y[i] || 0;
    if (p > q) return true;
    if (p < q) return false;
  }
  return false;
}

function downloadAndRun(url) {
  const out = path.join(app.getPath('temp'), 'SAND-Admin-Setup.exe');
  const file = fs.createWriteStream(out);
  require('https').get(url, (res) => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      file.close();
      return downloadAndRun(res.headers.location);
    }
    res.pipe(file);
    file.on('finish', () => {
      file.close(() => {
        shell.openPath(out).then(() => { quitting = true; setTimeout(() => app.quit(), 1200); });
      });
    });
  }).on('error', () => { });
}

app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });

app.whenReady().then(() => {
  serve();
  // Electron refuses camera/microphone requests unless the app answers them. The barcode
  // scanner needs the camera, so media is allowed and everything else stays denied.
  try {
    const ses = session.defaultSession;
    ses.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'media' || permission === 'camera'));
    ses.setPermissionCheckHandler((wc, permission) => permission === 'media' || permission === 'camera');
  } catch (e) { }
  const hidden = process.argv.includes('--hidden');
  createWindow();
  if (hidden && win) win.hide();
  makeTray();
  pollLoop();
  setTimeout(() => checkUpdates(false), 8000);
  setInterval(() => checkUpdates(false), 6 * 60 * 60 * 1000);
  try {
    if (!app.getLoginItemSettings().openAtLogin) app.setLoginItemSettings({ openAtLogin: true, args: ['--hidden'] });
  } catch (e) { }
});

app.on('window-all-closed', (e) => { e.preventDefault && e.preventDefault(); });
app.on('before-quit', () => { quitting = true; pollStopped = true; });

ipcMain.on('set-token', (e, token) => {
  adminToken = String(token || '');
  if (!adminToken) lastEventId = null;
});

ipcMain.on('get-version', (e) => { e.returnValue = VERSION; });

ipcMain.on('open-external', (e, url) => {
  const u = String(url || '');
  if (/^(https?:|mailto:|tel:)/i.test(u)) shell.openExternal(u);
});

ipcMain.on('print-page', () => {
  if (!win) return;
  win.webContents.print({ silent: false, printBackground: true }, () => { });
});

ipcMain.on('print-html', async (e, html) => {
  const w = new BrowserWindow({ show: false, webPreferences: { offscreen: true, javascript: false } });
  await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(String(html || '')));
  setTimeout(() => {
    w.webContents.print({ silent: false, printBackground: true }, () => { setTimeout(() => w.destroy(), 1500); });
  }, 600);
});

ipcMain.handle('save-file', async (e, name, mime, b64) => {
  try {
    const safe = String(name || 'sand-file').replace(/[\\/:*?"<>|]/g, '_');
    const res = await dialog.showSaveDialog(win, {
      title: 'حفظ الملف',
      defaultPath: path.join(app.getPath('downloads'), safe)
    });
    if (res.canceled || !res.filePath) return false;
    await fs.promises.writeFile(res.filePath, Buffer.from(String(b64 || ''), 'base64'));
    return true;
  } catch (err) {
    return false;
  }
});

ipcMain.handle('check-updates', () => { checkUpdates(true); return true; });

/* ---- automated UI check (only with --test-shots; used to verify every screen) ---- */
if (process.argv.includes('--test-shots')) {
  app.whenReady().then(async () => {
    const dir = process.env.SHOT_DIR || '/tmp/winshots';
    fs.mkdirSync(dir, { recursive: true });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const shot = async (name) => {
      try {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(path.join(dir, name + '.png'), img.toPNG());
        console.log('shot', name);
      } catch (e) { console.log('shotfail', name, e.message); }
    };
    try {
      if (!win.webContents.isLoading()) await sleep(1500);
      await new Promise((r) => { if (!win.webContents.isLoading()) return r(); win.webContents.once('did-finish-load', r); setTimeout(r, 15000); });
      await sleep(3000);
      await shot('01-login');
      const u = JSON.stringify(process.env.QA_USER || ''), p = JSON.stringify(process.env.QA_PASS || '');
      await win.webContents.executeJavaScript(`(function(){var a=document.querySelector('#lu'),b=document.querySelector('#lp'),c=document.querySelector('#lb');if(a)a.value=${u};if(b)b.value=${p};if(c)c.click();return !!(a&&b&&c)})()`);
      await sleep(7000);
      await shot('02-dash');
      const views = (process.env.VIEWS || 'orders,products,customers,integrations,health,giftcards,invdash,settings,accounting,reports').split(',');
      let i = 3;
      for (const v of views) {
        await win.webContents.executeJavaScript(`location.hash=${JSON.stringify(v)};true`);
        await sleep(4000);
        const t = await win.webContents.executeJavaScript(`(document.querySelector('#ttl')||{}).textContent||''`);
        console.log('view', v, '=>', t);
        await shot(String(i++).padStart(2, '0') + '-' + v);
      }
      const info = await win.webContents.executeJavaScript(`JSON.stringify({tok:!!localStorage.getItem('sand-admin-token'),ttl:(document.querySelector('#ttl')||{}).textContent})`);
      console.log('state', info);
    } catch (e) {
      console.log('TESTERR', e.message);
    }
    quitting = true;
    setTimeout(() => app.quit(), 500);
  });
}

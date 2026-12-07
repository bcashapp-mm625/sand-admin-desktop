const { contextBridge, ipcRenderer } = require('electron');

const VERSION = ipcRenderer.sendSync('get-version');

contextBridge.exposeInMainWorld('SandAdminNative', {
  onToken: (t) => ipcRenderer.send('set-token', String(t || '')),
  saveFile: (name, mime, b64) => ipcRenderer.invoke('save-file', String(name || ''), String(mime || ''), String(b64 || '')),
  printPage: () => ipcRenderer.send('print-page'),
  printHtml: (html) => ipcRenderer.send('print-html', String(html || '')),
  openExternal: (url) => ipcRenderer.send('open-external', String(url || '')),
  requestNotifications: () => { },
  checkUpdates: () => ipcRenderer.invoke('check-updates'),
  appVersion: () => VERSION
});

// Travel Calculator - Windows app. It opens the online app in its own window,
// so every update uploaded to GitHub reaches this app automatically.
const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('path');

const APP_URL = 'https://abuumer1993.github.io/travel-calculator/';
const HOST = 'abuumer1993.github.io';

if (!app.requestSingleInstanceLock()) { app.quit(); }

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1300, height: 850, minWidth: 900, minHeight: 600,
    title: 'Travel Calculator',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#0B2A5B',
    autoHideMenuBar: true,
    webPreferences: { partition: 'persist:travelcalculator', contextIsolation: true, sandbox: true, spellcheck: false }
  });
  Menu.setApplicationMenu(null);
  // Some AI services (GitHub Models, SambaNova) refuse calls from web pages.
  // Inside this Windows app we allow them, only for these AI addresses.
  const AI_HOSTS = ['models.github.ai', 'models.inference.ai.azure.com', 'api.sambanova.ai'];
  const ses = win.webContents.session;
  ses.webRequest.onHeadersReceived({ urls: AI_HOSTS.map(h => 'https://' + h + '/*') }, (d, cb) => {
    const h = {};
    for (const k of Object.keys(d.responseHeaders || {})) if (!/^access-control-/i.test(k)) h[k] = d.responseHeaders[k];
    h['Access-Control-Allow-Origin'] = ['https://' + HOST];
    h['Access-Control-Allow-Headers'] = ['authorization, content-type'];
    h['Access-Control-Allow-Methods'] = ['GET, POST, OPTIONS'];
    if (d.method === 'OPTIONS') cb({ responseHeaders: h, statusLine: 'HTTP/1.1 200 OK' });
    else cb({ responseHeaders: h });
  });
  win.loadURL(APP_URL);

  // Google sign-in (for Drive backup) opens as a small window inside the app;
  // other links (WhatsApp ...) open in the normal browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    try { const h = new URL(url).host; if (h === HOST || h === 'accounts.google.com') return { action: 'allow', overrideBrowserWindowOptions: { width: 520, height: 680, autoHideMenuBar: true } }; } catch (e) {}
    shell.openExternal(url); return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    try { if (new URL(url).host !== HOST && !url.startsWith('blob:') && !url.startsWith('data:')) { e.preventDefault(); shell.openExternal(url); } } catch (x) {}
  });
  // F5 = reload, Ctrl+Shift+R = reload without cache, F11 = full screen
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F5') win.webContents.reload();
    if (i.control && i.shift && i.key.toLowerCase() === 'r') win.webContents.reloadIgnoringCache();
    if (i.key === 'F11') win.setFullScreen(!win.isFullScreen());
  });
  // no internet on first open: show a simple message and retry
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (!isMain || code === -3) return;
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(
      '<body style="font-family:Segoe UI;background:#0B2A5B;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center">' +
      '<div><h2>انٹرنیٹ سے رابطہ نہیں ہو سکا</h2><p>No internet connection</p>' +
      '<button style="font-size:18px;padding:10px 24px;border-radius:8px;border:0;background:#C9A23F;color:#0B2A5B" onclick="location.href=\'' + APP_URL + '\'">دوبارہ کوشش کریں / Retry</button></div></body>'));
  });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());

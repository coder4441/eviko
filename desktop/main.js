const {
    app, BrowserWindow, screen, ipcMain, Menu, nativeImage,
    Tray, shell, Notification, utilityProcess
} = require('electron');
const path = require('path');
const fs   = require('fs');
const crypto = require('crypto');
const os = require('os');

// Global xatolarni ushlash
process.on('uncaughtException',    e => console.error('CRITICAL (uncaughtException):', e));
process.on('unhandledRejection',   e => console.error('CRITICAL (unhandledRejection):', e));

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) { app.quit(); process.exit(0); }

const { startPolling, stopPolling, syncPrinters } = require('./tray-agent');
const { getWindowsPrinters, discoverAllPrinters, directPrintJob }  = require('./printer');

// ─── Version ───────────────────────────────────────────────────────
const CURRENT_VERSION = '2.2.0';
let updateAvailable = false;
let updateUrl       = null;

// ─── Local Server ──────────────────────────────────────────────────
const LOCAL_PORT       = 3000;
const LOCAL_SERVER_URL = `http://127.0.0.1:${LOCAL_PORT}`;
let   nextProcess      = null;   // UtilityProcess instance
let   isOfflineMode    = false;
let   activeKioskUrl   = null;   // hozir yuklangan URL

// ─── Windows & Tray ────────────────────────────────────────────────
let mainWindow   = null;
let splashWindow = null;
let tray         = null;

// ─── Config ────────────────────────────────────────────────────────
const CONFIG_FILE = path.join(app.getPath('userData'), 'config_v2.json');
const MASTER_DATA_FILE = path.join(app.getPath('userData'), 'offline_master_data.json');
const OFFLINE_ORDERS_FILE = path.join(app.getPath('userData'), 'offline_orders.json');

const DEFAULT_CONFIG = {
    serverUrl:    'https://eviko.uz',
    pollInterval: 2500,
    autoStart:    true,
    kioskUrl:     'https://eviko.uz/eviko-pos',
    appMode:      'hybrid', // 'hybrid' (Lokal Wi-Fi Hub) yoki 'cloud' (Sof Online)
    localUrl:     'http://127.0.0.1:3000/eviko-pos',
};

function getLocalIpAddresses() {
    try {
        const interfaces = os.networkInterfaces();
        const results = [];
        for (const name of Object.keys(interfaces)) {
            for (const iface of interfaces[name]) {
                if (iface.family === 'IPv4' && !iface.internal) {
                    results.push({ name, address: iface.address });
                }
            }
        }
        return results;
    } catch {
        return [];
    }
}

function loadConfig() {
    try {
        if (fs.existsSync(CONFIG_FILE)) {
            const saved = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
            // Eski IP yoki eski domen bo'lsa yangi eviko.uz ga o'tkazish
            if (saved.serverUrl && (
                saved.serverUrl.includes('89.39.94.195') ||
                saved.serverUrl.includes('chaqqonpro.e-code.uz') ||
                saved.serverUrl === 'http://chaqqonpro.e-code.uz'
            )) {
                saved.serverUrl = DEFAULT_CONFIG.serverUrl;
                saved.kioskUrl  = DEFAULT_CONFIG.kioskUrl;
                saveConfig(saved);
            }
            // Eski /smart-pos URL ni yangi /eviko-pos ga o'tkazish
            if (saved.kioskUrl && saved.kioskUrl.includes('/smart-pos')) {
                saved.kioskUrl = saved.kioskUrl.replace('/smart-pos', '/eviko-pos');
                saveConfig(saved);
            }
            if (!saved.appMode) {
                saved.appMode = 'hybrid';
            }
            return { ...DEFAULT_CONFIG, ...saved };
        }
    } catch (e) {}
    return { ...DEFAULT_CONFIG };
}

function saveConfig(cfg) {
    try { fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2)); } catch (e) {}
}

// ─── SSL ────────────────────────────────────────────────────────────
app.commandLine.appendSwitch('ignore-certificate-errors');
app.on('certificate-error', (_event, _wc, _url, _err, _cert, cb) => {
    _event.preventDefault(); cb(true);
});

// ─── Auto Start ─────────────────────────────────────────────────────
function setAutoStart(enable) {
    app.setLoginItemSettings({ openAtLogin: enable, path: process.execPath, args: ['--hidden'] });
}

// ─── Icon ───────────────────────────────────────────────────────────
function getIconPath() {
    const devPath  = path.join(__dirname, 'assets', 'icon.ico');
    const prodPath = path.join(process.resourcesPath, 'assets', 'icon.ico');
    if (fs.existsSync(devPath))  return devPath;
    if (fs.existsSync(prodPath)) return prodPath;
    return null;
}

// ─── Version Check ──────────────────────────────────────────────────
async function checkForUpdates(serverUrl) {
    try {
        const res = await fetch(`${serverUrl}/api/eviko/app-version`, {
            signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) return;
        const data   = await res.json();
        const latest = data.version;
        if (latest && latest !== CURRENT_VERSION && latest > CURRENT_VERSION) {
            updateAvailable = true;
            updateUrl = data.downloadUrl || `${serverUrl}/settings`;
            console.log(`[UPDATE] Yangi versiya: ${latest}`);
            if (Notification.isSupported()) {
                new Notification({
                    title: 'EVIKO POS — Yangilanish mavjud!',
                    body:  `v${latest} versiyasi chiqdi. Yuklab olish uchun bosing.`,
                }).show();
            }
            rebuildTrayMenu();
        }
    } catch (e) { /* network error — jim */ }
}

// ─── Online/Offline Detection ────────────────────────────────────────
async function checkRemoteServer(serverUrl, kioskUrl) {
    const urls = [kioskUrl, serverUrl].filter(Boolean);
    for (const url of urls) {
        try {
            const controller = new AbortController();
            const tid = setTimeout(() => controller.abort(), 4000);
            const res = await fetch(url, { method: 'HEAD', signal: controller.signal, cache: 'no-store' });
            clearTimeout(tid);
            // 2xx yoki redirect/auth (401/302/200) = server ishlayapti
            if (res.status < 500) return true;
        } catch {
            continue;
        }
    }
    return false;
}

// ─── Local Next.js Server ────────────────────────────────────────────
async function startLocalNextServer() {
    const nextjsDir = app.isPackaged
        ? path.join(process.resourcesPath, 'nextjs')
        : path.join(__dirname, '..', 'frontend', '.next', 'standalone');

    const serverPath = path.join(nextjsDir, 'server.js');

    if (!fs.existsSync(serverPath)) {
        console.error('[LOCAL] server.js topilmadi:', serverPath);
        throw new Error(`Next.js standalone server topilmadi: ${serverPath}`);
    }

    // ── Database ──
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'pos.db');

    if (!fs.existsSync(dbPath)) {
        const candidates = app.isPackaged
            ? [path.join(process.resourcesPath, 'database', 'pos.db')]
            : [
                path.join(__dirname, '..', 'frontend', 'prisma', 'dev.db'),
                path.join(__dirname, '..', 'frontend', 'prisma', 'pos.db'),
              ];
        for (const src of candidates) {
            if (fs.existsSync(src)) {
                fs.copyFileSync(src, dbPath);
                console.log('[LOCAL] DB ko\'chirildi:', src);
                break;
            }
        }
    }

    // ── JWT Secret ──
    const jwtSecretPath = path.join(userDataPath, 'jwt_secret.txt');
    let jwtSecret;
    if (fs.existsSync(jwtSecretPath)) {
        jwtSecret = fs.readFileSync(jwtSecretPath, 'utf8').trim();
    } else {
        jwtSecret = crypto.randomBytes(32).toString('hex');
        fs.writeFileSync(jwtSecretPath, jwtSecret);
    }

    const serverEnv = {
        ...process.env,
        PORT:                    String(LOCAL_PORT),
        HOSTNAME:                '127.0.0.1',
        DATABASE_URL:            `file:${dbPath}`,
        NODE_ENV:                'production',
        JWT_SECRET:              jwtSecret,
        NEXT_TELEMETRY_DISABLED: '1',
        // Lokal server (127.0.0.1, faqat shu mashinada) print so'rovini auth'siz qabul qiladi.
        // Chek Electron IPC bridge orqali keladi → VPS round-trip yo'q (tez chek). VPS bu env'ni
        // o'rnatmaydi, shuning uchun bulutda auth o'zgarishsiz qoladi.
        LOCAL_PRINT_TRUST:       '1',
    };

    return new Promise((resolve) => {
        console.log('[LOCAL] Next.js server ishga tushirilmoqda...');

        nextProcess = utilityProcess.fork(serverPath, [], {
            env:         serverEnv,
            cwd:         nextjsDir,
            stdio:       'pipe',
            serviceName: 'eviko-pos-nextjs',
        });

        const onReady = () => resolve(LOCAL_SERVER_URL);

        nextProcess.stdout.on('data', (chunk) => {
            const msg = chunk.toString();
            console.log('[Next.js]', msg.trimEnd());
            if (/Ready|started server|listening|localhost/i.test(msg)) onReady();
        });

        nextProcess.stderr.on('data', (chunk) => {
            console.error('[Next.js ERR]', chunk.toString().trimEnd());
        });

        nextProcess.on('exit', (code) => {
            console.log('[Next.js] Chiqdi, kod:', code);
            nextProcess = null;
        });

        // 20s dan keyin server tayyor deb hisoblash (xavfsizlik uchun)
        setTimeout(onReady, 20_000);
    });
}

function stopLocalNextServer() {
    if (nextProcess) {
        try { nextProcess.kill(); } catch (_) {}
        nextProcess = null;
    }
}

// ─── Offline tayyorlik: VPS → lokal pos.db sinxronizatsiyasi ─────────
// Online paytda ishlaydi: VPS dan menyu/stol/xodim/printerni olib,
// lokal serverning sync-import ga yozadi. Offline'ga o'tganda tayyor turadi.
let _syncing = false;
async function syncReferenceData(remoteUrl) {
    if (_syncing || !remoteUrl) return;
    _syncing = true;
    try {
        const res = await fetch(`${remoteUrl}/api/eviko/sync-export`, { signal: AbortSignal.timeout(15000) });
        if (!res.ok) { console.warn('[SYNC] export HTTP', res.status); return; }
        const data = await res.json();
        if (!data || !data.ok || !data.tenantId) { console.warn('[SYNC] export bo\'sh'); return; }

        const imp = await fetch(`${LOCAL_SERVER_URL}/api/eviko/sync-import`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
            signal: AbortSignal.timeout(25000),
        });
        if (imp.ok) {
            const r = await imp.json().catch(() => ({}));
            console.log('[SYNC ✅] Lokal bazaga yozildi:', JSON.stringify(r.counts || {}));
            try {
                let masterObj = {};
                if (fs.existsSync(MASTER_DATA_FILE)) {
                    try { masterObj = JSON.parse(fs.readFileSync(MASTER_DATA_FILE, 'utf8')); } catch {}
                }
                masterObj.items = (data.products || []).map(p => ({
                    id: p.id,
                    name: p.name,
                    price: Number(p.price || 0),
                    categoryId: p.categoryId,
                    unit: p.unit || "ta",
                    barcode: p.barcode,
                    inStock: p.inStock !== false,
                    image: p.image,
                }));
                masterObj.categories = data.categories || [];
                masterObj.tables = (data.tables || []).map(t => ({
                    id: t.id,
                    name: t.tableNumber,
                    seats: t.capacity,
                    status: t.status,
                    zone: t.section || "Ichki",
                }));
                masterObj.staff = (data.staff || []).map(s => ({
                    id: s.id,
                    name: s.name,
                    role: s.role,
                    branch: s.branch,
                }));
                masterObj.printers = data.printers || [];
                masterObj.tenant = data.tenant || null;
                fs.writeFileSync(MASTER_DATA_FILE, JSON.stringify(masterObj, null, 2));
            } catch (fsErr) {
                console.warn('[SYNC master file err]', fsErr);
            }
        } else {
            console.warn('[SYNC] import HTTP', imp.status);
        }
    } catch (e) {
        if (e.name !== 'TimeoutError' && e.name !== 'AbortError') console.warn('[SYNC ❌]', e.message || String(e));
    } finally {
        _syncing = false;
    }
}

// ─── Splash ──────────────────────────────────────────────────────────
function updateSplash(statusText, badgeText) {
    if (!splashWindow || splashWindow.isDestroyed()) return;
    splashWindow.webContents.executeJavaScript(`
        (function() {
            var s = document.getElementById('status-text');
            var b = document.getElementById('mode-badge');
            if (s) s.textContent = ${JSON.stringify(statusText)};
            if (b) b.textContent = ${JSON.stringify(badgeText)};
        })();
    `).catch(() => {});
}

function createSplashWindow() {
    splashWindow = new BrowserWindow({
        width:  600,
        height: 400,
        transparent: false,
        frame:  false,
        alwaysOnTop: true,
        icon:   getIconPath(),
        webPreferences: { nodeIntegration: false, contextIsolation: true },
    });
    splashWindow.loadFile('splash.html');
    splashWindow.center();
}

// ─── Offline / Lokal POS Loader ──────────────────────────────────────
function loadOfflinePos() {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const cfg = loadConfig();
    isOfflineMode = true;

    // Gibrid rejimda monoblokdagi haqiqiy lokal kassa ochiladi
    // Sof online rejimda esa bulutdagi kassa qayta yuklanadi
    const targetUrl = cfg.appMode === 'cloud'
        ? (cfg.kioskUrl || 'https://eviko.uz/eviko-pos')
        : 'http://127.0.0.1:3000/eviko-pos';

    activeKioskUrl = targetUrl;
    rebuildTrayMenu();
    console.log('[POS LOADER] Asosiy kassa yuklanmoqda:', targetUrl);

    mainWindow.loadURL(targetUrl).catch(err => {
        console.warn('[POS LOADER] Qayta urinish (2.5s):', err?.message || String(err));
        setTimeout(() => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            mainWindow.loadURL(targetUrl).catch(() => {});
        }, 2500);
    });
}

// ─── Main Window ──────────────────────────────────────────────────────
function createMainWindow(kioskUrl) {
    const { width, height } = screen.getPrimaryDisplay().workAreaSize;
    activeKioskUrl = kioskUrl;

    mainWindow = new BrowserWindow({
        width, height,
        kiosk: true,
        show:  false,
        icon:  getIconPath(),
        webPreferences: {
            preload:         path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
            devTools:        false,
            webSecurity:     false,
        },
    });

    mainWindow.setMenu(null);
    mainWindow.setMenuBarVisibility(false);

    if (kioskUrl === 'offline') {
        loadOfflinePos();
    } else {
        mainWindow.loadURL(kioskUrl).catch(() => loadOfflinePos());
    }

    let _failRetryTimer = null;
    mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
        if (!isMainFrame || errorCode === -3) return;
        console.warn(`[FAIL LOAD] ${errorDescription} (${errorCode}) at ${validatedURL}`);

        const cfg = loadConfig();
        // Gibrid rejimda bulut javob bermasa, darhol lokal kassa (127.0.0.1:3000) ga o'tadi
        if (cfg.appMode === 'hybrid' && validatedURL && validatedURL.includes('eviko.uz')) {
            console.log('[FAILOVER] Bulut javob bermadi, lokal gibrid kassa ochilmoqda...');
            mainWindow.loadURL('http://127.0.0.1:3000/eviko-pos').catch(() => {});
            return;
        }

        if (_failRetryTimer) clearTimeout(_failRetryTimer);
        _failRetryTimer = setTimeout(() => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            const fallback = cfg.appMode === 'hybrid' ? 'http://127.0.0.1:3000/eviko-pos' : (cfg.kioskUrl || 'https://eviko.uz/eviko-pos');
            mainWindow.loadURL(fallback).catch(() => {});
        }, 3000);
    });

    mainWindow.webContents.on('render-process-gone', (_event, details) => {
        if (details.reason === 'clean-exit') return;
        console.error('[CRASH] Renderer o\'ldi:', details.reason);
        setTimeout(() => {
            if (!mainWindow) return;
            loadOfflinePos();
        }, 1500);
    });

    mainWindow.webContents.on('before-input-event', (event, input) => {
        if (
            input.key === 'F11' ||
            (input.control && input.shift && input.key.toLowerCase() === 'i') ||
            (input.control && input.key.toLowerCase() === 'r')
        ) { event.preventDefault(); }
    });

    mainWindow.once('ready-to-show', () => {
        if (splashWindow && !splashWindow.isDestroyed()) {
            splashWindow.close();
            splashWindow = null;
        }
        mainWindow.show();
        mainWindow.focus();
    });

    mainWindow.on('closed', () => { mainWindow = null; });
}

// ─── Tray ────────────────────────────────────────────────────────────
function buildTrayMenuTemplate() {
    const cfg = loadConfig();
    const modeLabel = isOfflineMode
        ? `EVIKO POS v${CURRENT_VERSION} • OFFLINE`
        : `EVIKO POS v${CURRENT_VERSION} • Online`;

    const template = [
        { label: modeLabel, enabled: false },
        {
            label: cfg.appMode === 'cloud' ? 'Rejim: 🌐 Sof Online (Bulut)' : 'Rejim: ⚡ Gibrid (Lokal Wi-Fi Hub)',
            enabled: false
        },
        {
            label: cfg.appMode === 'cloud' ? '⚡ Gibrid rejimga o\'tish' : '🌐 Sof Online rejimga o\'tish',
            click: () => {
                const newMode = cfg.appMode === 'cloud' ? 'hybrid' : 'cloud';
                cfg.appMode = newMode;
                cfg.kioskUrl = newMode === 'cloud' ? 'https://eviko.uz/eviko-pos' : 'http://127.0.0.1:3000/eviko-pos';
                saveConfig(cfg);
                if (mainWindow) mainWindow.loadURL(cfg.kioskUrl);
                rebuildTrayMenu();
            }
        },
        {
            label: '📶 Lokal Wi-Fi IP ni ko\'rish',
            click: () => {
                const ips = getLocalIpAddresses();
                const list = ips.map(i => `${i.name}: http://${i.address}:3000`).join('\n');
                if (Notification.isSupported()) {
                    new Notification({
                        title: 'EVIKO POS — Wi-Fi IP Manzili',
                        body: list || 'Lokal tarmoq topilmadi'
                    }).show();
                }
            }
        },
        { type: 'separator' },
        {
            label: 'Kassa oynasini ko\'rsatish',
            click: () => {
                if (mainWindow) {
                    if (mainWindow.isMinimized()) mainWindow.restore();
                    mainWindow.show(); mainWindow.focus();
                } else {
                    createMainWindow(activeKioskUrl || cfg.kioskUrl);
                }
            },
        },
        {
            label: 'Kassani qayta yuklash',
            click: () => {
                if (mainWindow) {
                    mainWindow.webContents.session.clearCache().then(() => mainWindow.reload());
                }
            },
        },
        { type: 'separator' },
        { label: 'Print Agent: Ishlamoqda', enabled: false },
        {
            label: 'Printerlarni sinxronlash',
            click: async () => {
                const url = isOfflineMode ? LOCAL_SERVER_URL : cfg.serverUrl;
                await syncPrinters(url);
            },
        },
        { type: 'separator' },
    ];

    if (isOfflineMode) {
        template.push({
            label: 'Online rejimga o\'tish (restart)',
            click: () => {
                stopLocalNextServer();
                app.relaunch();
                app.exit(0);
            },
        });
        template.push({ type: 'separator' });
    }

    if (updateAvailable && updateUrl) {
        template.push({
            label: 'Yangi versiya mavjud — Yuklab olish',
            click: () => shell.openExternal(updateUrl),
        });
        template.push({ type: 'separator' });
    }

    template.push({
        label: 'Sozlamalar',
        click: () => shell.openExternal(`${cfg.serverUrl}/settings`),
    });
    template.push({
        label: 'Dasturdan chiqish',
        click: () => { stopPolling(); stopLocalNextServer(); app.quit(); },
    });

    return template;
}

function rebuildTrayMenu() {
    if (!tray) return;
    tray.setContextMenu(Menu.buildFromTemplate(buildTrayMenuTemplate()));
    tray.setToolTip(isOfflineMode ? 'EVIKO POS — OFFLINE' : 'EVIKO POS Online');
}

function createTray() {
    const iconPath = getIconPath();
    const icon = iconPath && fs.existsSync(iconPath)
        ? nativeImage.createFromPath(iconPath)
        : nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAklEQVQ4jWNgYGD4DwABBAEAwGYhiQAAAABJRU5ErkJggg==');
    tray = new Tray(icon);
    rebuildTrayMenu();
    tray.on('double-click', () => {
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show(); mainWindow.focus();
        } else {
            createMainWindow(activeKioskUrl || loadConfig().kioskUrl);
        }
    });
}

// ─── IPC Handlers ────────────────────────────────────────────────────
ipcMain.handle('get-config',       ()        => loadConfig());
ipcMain.handle('get-printers',     async ()  => await getWindowsPrinters());
ipcMain.handle('printer:discover', async ()  => await discoverAllPrinters());
ipcMain.handle('get-version',      ()        => CURRENT_VERSION);
ipcMain.handle('get-agent-status', ()        => 'running');
ipcMain.handle('get-mode',         ()        => isOfflineMode ? 'offline' : 'online');
ipcMain.handle('get-app-mode',     ()        => loadConfig().appMode || 'hybrid');
ipcMain.handle('get-local-ips',    ()        => getLocalIpAddresses());
ipcMain.handle('set-app-mode',     (_event, mode) => {
    const cfg = loadConfig();
    cfg.appMode = mode;
    if (mode === 'cloud') {
        cfg.kioskUrl = 'https://eviko.uz/eviko-pos';
    } else {
        cfg.kioskUrl = 'http://127.0.0.1:3000/eviko-pos';
    }
    saveConfig(cfg);
    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.loadURL(cfg.kioskUrl);
    }
    rebuildTrayMenu();
    return true;
});
ipcMain.handle('check-online',     async ()  => {
    const cfg = loadConfig();
    return await checkRemoteServer(cfg.serverUrl, cfg.kioskUrl);
});

// ─── Lokal print bridge (Offline va Online) ──────────────────────────
ipcMain.handle('direct-print', async (_event, job) => {
    return await directPrintJob(job);
});

ipcMain.handle('local-print', async (_event, job) => {
    // 1. Agar lokal Next server ishlayotgan bo'lsa, unga jo'natib ko'ramiz
    if (nextProcess) {
        try {
            const res = await fetch(`${LOCAL_SERVER_URL}/api/eviko/print`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(job),
                signal: AbortSignal.timeout(3500),
            });
            if (res.ok) {
                const d = await res.json().catch(() => ({}));
                return { success: !!d.success, error: d.error };
            }
        } catch (_) {}
    }

    // 2. To'g'ridan-to'g'ri printer.js orqali TCP (LAN) yoki USB Spooler ga chop etish (100% offline)
    try {
        const result = await directPrintJob(job);
        if (result && result.success) {
            return { success: true };
        }
        return { success: false, fallback: true, error: result.error };
    } catch (err) {
        return { success: false, fallback: true, error: err?.message || String(err) };
    }
});

ipcMain.handle('sync-master-data', (_event, data) => {
    try {
        let current = {};
        if (fs.existsSync(MASTER_DATA_FILE)) {
            try { current = JSON.parse(fs.readFileSync(MASTER_DATA_FILE, 'utf8')); } catch {}
        }
        const merged = { ...current, ...data };
        fs.writeFileSync(MASTER_DATA_FILE, JSON.stringify(merged, null, 2));
        return true;
    } catch (e) {
        console.warn('[SYNC MASTER ERR]', e);
        return false;
    }
});

ipcMain.handle('get-offline-data', () => {
    try {
        if (fs.existsSync(MASTER_DATA_FILE)) {
            return JSON.parse(fs.readFileSync(MASTER_DATA_FILE, 'utf8'));
        }
    } catch (e) {}
    return null;
});

ipcMain.handle('save-offline-order', (_event, order) => {
    try {
        let orders = [];
        if (fs.existsSync(OFFLINE_ORDERS_FILE)) {
            try { orders = JSON.parse(fs.readFileSync(OFFLINE_ORDERS_FILE, 'utf8')); } catch {}
        }
        orders.push(order);
        fs.writeFileSync(OFFLINE_ORDERS_FILE, JSON.stringify(orders, null, 2));
        return true;
    } catch (e) {
        console.warn('[SAVE ORDER ERR]', e);
        return false;
    }
});

ipcMain.handle('get-offline-orders', () => {
    try {
        if (fs.existsSync(OFFLINE_ORDERS_FILE)) {
            return JSON.parse(fs.readFileSync(OFFLINE_ORDERS_FILE, 'utf8')) || [];
        }
    } catch (e) {}
    return [];
});

ipcMain.handle('clear-offline-orders', () => {
    try {
        fs.writeFileSync(OFFLINE_ORDERS_FILE, JSON.stringify([]));
        return true;
    } catch (e) {
        return false;
    }
});

ipcMain.on('switch-to-online', () => {
    if (!mainWindow) return;
    const cfg = loadConfig();
    isOfflineMode = false;
    activeKioskUrl = cfg.kioskUrl;
    rebuildTrayMenu();
    mainWindow.loadURL(cfg.kioskUrl).catch(() => loadOfflinePos());
});

ipcMain.handle('save-config', (event, cfg) => {
    saveConfig(cfg);
    setAutoStart(cfg.autoStart);
    stopPolling();
    startPolling(isOfflineMode ? { ...cfg, serverUrl: LOCAL_SERVER_URL } : cfg);
    if (mainWindow) {
        const url = isOfflineMode ? 'offline' : cfg.kioskUrl;
        if (url === 'offline') loadOfflinePos();
        else mainWindow.loadURL(url).catch(() => loadOfflinePos());
    }
    return true;
});

ipcMain.on('quit-app',        ()      => { stopPolling(); stopLocalNextServer(); app.quit(); });
ipcMain.on('minimize-app',    ()      => mainWindow?.minimize());
ipcMain.on('toggle-fullscreen',()     => mainWindow?.setKiosk(!mainWindow.isKiosk()));

ipcMain.on('client-error', (event, errorInfo) => {
    console.error('[CLIENT ERROR]:', errorInfo);
});

ipcMain.on('reload-app', () => {
    if (!mainWindow) return;
    const cfg = loadConfig();
    const url = activeKioskUrl || cfg.kioskUrl;
    if (url === 'offline') {
        loadOfflinePos();
    } else {
        mainWindow.loadURL(url).catch(() => loadOfflinePos());
    }
});

// ─── App Ready ───────────────────────────────────────────────────────
app.whenReady().then(async () => {
    app.setAppUserModelId('uz.eviko.pos');
    const config = loadConfig();
    setAutoStart(config.autoStart);
    createTray();

    const isHidden = process.argv.includes('--hidden');
    if (process.argv.includes('--cloud') || process.argv.includes('--online')) {
        config.appMode = 'cloud';
        config.kioskUrl = 'https://eviko.uz/eviko-pos';
        saveConfig(config);
    } else if (process.argv.includes('--hybrid')) {
        config.appMode = 'hybrid';
        config.kioskUrl = 'http://127.0.0.1:3000/eviko-pos';
        saveConfig(config);
    }

    if (!isHidden) {
        createSplashWindow();
        await new Promise(r => setTimeout(r, 600));

        updateSplash('Serverga ulanilmoqda...', 'Tarmoq tekshirilmoqda...');

        const remoteOnline = await checkRemoteServer(config.serverUrl, config.kioskUrl);

        const isCloudMode = config.appMode === 'cloud';
        let kioskUrl;
        let pollingCfg = { ...config };

        if (isCloudMode) {
            kioskUrl = config.kioskUrl || 'https://eviko.uz/eviko-pos';
            isOfflineMode = !remoteOnline;
            updateSplash(
                remoteOnline ? 'Bulut serveriga ulanilmoqda...' : 'Bulut kassa yuklanmoqda...',
                remoteOnline ? `Online (Bulut) • v${CURRENT_VERSION}` : `Offline • v${CURRENT_VERSION}`
            );
            console.log('[STARTUP] Sof Online rejim (Bulut):', kioskUrl);
        } else {
            // Gibrid rejim — doimo to'liq monoblok lokal kassa (Wi-Fi Hub)
            kioskUrl = 'http://127.0.0.1:3000/eviko-pos';
            isOfflineMode = !remoteOnline;
            updateSplash(
                'Gibrid Kassa Hub ishga tushirilmoqda...',
                remoteOnline ? `Gibrid (Online) • v${CURRENT_VERSION}` : `Gibrid (Lokal Wi-Fi) • v${CURRENT_VERSION}`
            );
            console.log('[STARTUP] Gibrid rejim (Lokal Hub):', kioskUrl);
        }

        activeKioskUrl = kioskUrl;
        rebuildTrayMenu();
        await new Promise(r => setTimeout(r, 600));
        createMainWindow(kioskUrl);
        if (remoteOnline) {
            startPolling(pollingCfg);
        }
    } else {
        // --hidden rejimda faqat polling
        const remoteOnline = await checkRemoteServer(config.serverUrl, config.kioskUrl);
        activeKioskUrl = config.appMode === 'cloud' ? config.kioskUrl : 'http://127.0.0.1:3000/eviko-pos';
        startPolling(isOfflineMode ? { ...config, serverUrl: LOCAL_SERVER_URL } : config);
    }

    // Offline tayyorlik: VPS dan ma'lumotlarni lokal pos.db va diskka avto-sinxronizatsiya
    setTimeout(() => syncReferenceData(config.serverUrl), 10_000);
    setInterval(() => {
        const cfg = loadConfig();
        if (!isOfflineMode) syncReferenceData(cfg.serverUrl);
    }, 5 * 60 * 1000);

    // Yangilanish tekshirish (faqat online rejimda ma'noli)
    setTimeout(() => checkForUpdates(config.serverUrl), 30_000);
    setInterval(() => checkForUpdates(loadConfig().serverUrl), 6 * 60 * 60 * 1000);

    // Har 10 soniyada tarmoqni tekshirib kassa oynasiga xabar berish
    setInterval(async () => {
        const cfg    = loadConfig();
        const isBack = await checkRemoteServer(cfg.serverUrl, cfg.kioskUrl);
        if (isBack !== !isOfflineMode) {
            isOfflineMode = !isBack;
            rebuildTrayMenu();
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('network-status-changed', isBack);
            }
            if (isBack) {
                // Internet qaytishi bilan ma'lumotlarni yangilab qo'yamiz
                syncReferenceData(cfg.serverUrl);
            }
        }
    }, 10_000);
});

app.on('window-all-closed', _e => _e.preventDefault()); // tray orqali ishlashda davom etish

app.on('before-quit', () => {
    stopPolling();
    stopLocalNextServer();
});

app.on('second-instance', () => {
    if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show(); mainWindow.focus();
    } else {
        createMainWindow(activeKioskUrl || loadConfig().kioskUrl);
    }
});

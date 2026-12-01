const { contextBridge, ipcRenderer } = require('electron');

window.addEventListener('error', (event) => {
    ipcRenderer.send('client-error', `[WINDOW ERROR] ${event.message} at ${event.filename}:${event.lineno}`);
});

window.addEventListener('unhandledrejection', (event) => {
    ipcRenderer.send('client-error', `[UNHANDLED REJECTION] ${event.reason}`);
});

contextBridge.exposeInMainWorld('ipcAPI', {
    getConfig:       ()      => ipcRenderer.invoke('get-config'),
    saveConfig:      (cfg)   => ipcRenderer.invoke('save-config', cfg),
    getPrinters:     ()      => ipcRenderer.invoke('get-printers'),
    discoverPrinters:()      => ipcRenderer.invoke('printer:discover'),
    getVersion:      ()      => ipcRenderer.invoke('get-version'),
    getAgentStatus:  ()      => ipcRenderer.invoke('get-agent-status'),
    getMode:         ()      => ipcRenderer.invoke('get-mode'),   // 'online' | 'offline'
    checkOnline:        ()      => ipcRenderer.invoke('check-online'),
    localPrint:         (job)   => ipcRenderer.invoke('local-print', job),  // chekni lokal serverga yoki to'g'ridan-to'g'ri printerga
    directPrint:        (job)   => ipcRenderer.invoke('direct-print', job), // to'g'ridan-to'g'ri ESC/POS printerga (100% offline)
    syncMasterData:     (data)  => ipcRenderer.invoke('sync-master-data', data),
    getOfflineData:     ()      => ipcRenderer.invoke('get-offline-data'),
    saveOfflineOrder:   (order) => ipcRenderer.invoke('save-offline-order', order),
    getOfflineOrders:   ()      => ipcRenderer.invoke('get-offline-orders'),
    clearOfflineOrders: ()      => ipcRenderer.invoke('clear-offline-orders'),
    getLocalIps:        ()      => ipcRenderer.invoke('get-local-ips'),
    getAppMode:         ()      => ipcRenderer.invoke('get-app-mode'),
    setAppMode:         (mode)  => ipcRenderer.invoke('set-app-mode', mode),
    switchToOnline:     ()      => ipcRenderer.send('switch-to-online'),
    quitApp:            ()      => ipcRenderer.send('quit-app'),
    minimizeApp:        ()      => ipcRenderer.send('minimize-app'),
    toggleFullscreen:   ()      => ipcRenderer.send('toggle-fullscreen'),
    reloadApp:          ()      => ipcRenderer.send('reload-app'),
    sendClientError:    (msg)   => ipcRenderer.send('client-error', msg),
});

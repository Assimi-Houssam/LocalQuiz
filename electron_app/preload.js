const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  createSession: (name) => ipcRenderer.invoke("create-session", name),
  getSessions: (opts) => ipcRenderer.invoke("get-sessions", opts),
  getSession: (sessionId) => ipcRenderer.invoke("session-qr", sessionId),
  getParticipant: (sessionId) =>
    ipcRenderer.invoke("get-participants", sessionId),
  server_info: (serverUrl) => ipcRenderer.invoke("server-info", serverUrl),
  getSystemInfo: () => ipcRenderer.invoke("get-system-info"),
  loggedout: () => ipcRenderer.invoke("logout"),
  isloggedin: () => ipcRenderer.invoke("is-logged-in"),
  login: (email, password) => ipcRenderer.invoke("login", email, password),
  syncNow: () => ipcRenderer.invoke("sync-now"),
  onAuthRequired: (callback) => {
    const listener = (event, payload) => { try {callback(payload)}catch(err){} };
    ipcRenderer.on("auth-required", listener);
    return () => ipcRenderer.removeAllListeners("auth-required", listener);
  },
  updateParticipant: (payload) => ipcRenderer.invoke('update-participant', payload),
  

  //bare title handling
  closeApp: () => ipcRenderer.invoke("close-app"),
  minimizeApp: () => ipcRenderer.invoke("minimize-app"),
  maximizeApp: () => ipcRenderer.invoke("maximize-app"),
  
  
  // Debug functions
  getDebugLogs: () => ipcRenderer.invoke("get-debug-logs"),
  clearDebugLogs: () => ipcRenderer.invoke("clear-debug-logs"),
  // Listen for debug events from main process
  onMainDebugLog: (callback) => {
    ipcRenderer.on("main-debug-log", (event, logEntry) => callback(logEntry));
    return () => ipcRenderer.removeAllListeners("main-debug-log");
  },
  onInitialDebugLogs: (callback) => {
    ipcRenderer.on("initial-debug-logs", (event, logs) => callback(logs));
    return () => ipcRenderer.removeAllListeners("initial-debug-logs");
  },
  onShowDebugPanel: (callback) => {
    ipcRenderer.on("show-debug-panel", () => callback());
    return () => ipcRenderer.removeAllListeners("show-debug-panel");
  },
});

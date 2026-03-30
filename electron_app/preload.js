const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  createSession: (name) => ipcRenderer.invoke("create-session", name),
  getSessions: (opts) => ipcRenderer.invoke("get-sessions", opts),
  getSession: (sessionId) => ipcRenderer.invoke("session-qr", sessionId),
  deleteSession: (sessionId) => ipcRenderer.invoke("delete-session", sessionId),
  getParticipant: (sessionId) =>
    ipcRenderer.invoke("get-participants", sessionId),
  updateParticipant: (payload) => ipcRenderer.invoke('update-participant', payload),
  deleteParticipant: (participantId) => ipcRenderer.invoke('delete-participant', participantId),
  // need to add  export way for both graphs and excel 

  exportSession: (sessionId) => ipcRenderer.invoke('export', sessionId),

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

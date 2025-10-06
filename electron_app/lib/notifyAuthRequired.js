const { getMainWindow } = require("./window");
const { BrowserWindow } = require("electron");

function notifyAuthRequired(payload = {}) {
  try {
    const win = typeof getMainWindow === "function" ? getMainWindow() : null;
    if (win && !win.isDestroyed()) {
      win.webContents.send("auth-required", payload);
      return;
    }
    // fallback: broadcast to all windows
    BrowserWindow.getAllWindows().forEach((w) => {
      if (!w.isDestroyed()) w.webContents.send("auth-required", payload);
    });
  } catch (err) {
    console.warn("notifyAuthRequired failed:", err && err.message);
  }
}


module.exports = { notifyAuthRequired };
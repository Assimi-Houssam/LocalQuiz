const { BrowserWindow, nativeImage, app, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const { debugLog, getDebugLogs } = require("./debug");
const { getServerUrl } = require("./server");

// App icon setup
function setupAppIcon() {
  const ICON_DIR = path.join(__dirname, "..", "assets");
  const ICON_PNG = path.join(ICON_DIR, "logo.png");
  let appIcon = null;

  if (fs.existsSync(ICON_PNG)) {
    try {
      appIcon = nativeImage.createFromPath(ICON_PNG);
    } catch (e) {
      console.warn("Failed to load icon:", e);
    }
  }

  if (process.platform === "win32") {
    try {
      app.setAppUserModelId("com.localquizhub.app");
    } catch (e) {}
  }

  return appIcon;
}

let mainWindow = null;

// Create BrowserWindow and load admin UI
async function createWindow() {
  const appIcon = setupAppIcon();

  // Prefer explicit dev URL for renderer if provided
  const devUrl = process.env.ELECTRON_RENDERER_URL;

  // Fix paths for packaged app
  const ADMIN_DIST = app.isPackaged
    ? path.join(__dirname, "..", "rendrer", "dist")
    : path.join(__dirname, "..", "rendrer", "dist");

  let loadUrl = null;
  if (devUrl) {
    loadUrl = devUrl;
  } else if (fs.existsSync(path.join(ADMIN_DIST, "index.html"))) {
    loadUrl = `file://${path.join(ADMIN_DIST, "index.html")}`;
  } else if (getServerUrl()) {
    // fallback: load serverUrl (may serve quiz or a small admin page)
    loadUrl = getServerUrl();
  } else {
    loadUrl = "about:blank";
  }

  //1280×720 or 1366x768
  const win = new BrowserWindow({
    width: 1366,
    height: 768,
    titleBarStyle: "hidden",
    resizable: false,
    maximizable: true,
    minimizable: true,
    fullscreenable: true,
    fullscreen: false,
    icon: appIcon || undefined,
    webPreferences: {
      preload: path.join(__dirname, "..", "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setResizable(false);

  win.setMenuBarVisibility(false);
  win.setAutoHideMenuBar(true);

  // Prevent new windows from opening (target="_blank" links)
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell
      .openExternal(url)
      .catch((e) => console.error("Failed to open external URL:", e));
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    const currentUrl = win.webContents.getURL();
    const serverUrl = getServerUrl();

    const isInternal =
      url.startsWith("file://") ||
      (serverUrl && url.startsWith(serverUrl)) ||
      url.startsWith("about:") ||
      url === currentUrl;

    if (!isInternal) {
      event.preventDefault();
      shell
        .openExternal(url)
        .catch((e) => console.error("Failed to open external URL:", e));
    }
  });

  // Add keyboard shortcuts for debugging
  win.webContents.on("before-input-event", (event, input) => {
    const isDev =
      process.env.NODE_ENV === "development" || process.env.DEV === "1";

    // F12 opens DevTools only in development
    if (input.key === "F12" && isDev) {
      win.webContents.toggleDevTools();
      return;
    }

    const opensDevToolsShortcut =
      (input.control && input.shift && input.key.toLowerCase() === "i") ||
      (input.meta && input.alt && input.key.toLowerCase() === "i");

    if (opensDevToolsShortcut) {
      if (isDev) {
        // allow in development
        win.webContents.toggleDevTools();
      } else {
        // prevent default and stop propagation in production
        event.preventDefault();
        event.stopPropagation && event.stopPropagation();
      }
      return;
    }

    // Ctrl+Shift+R to reload (useful for debugging) - allowed only in dev
    if (input.control && input.shift && input.key.toLowerCase() === "r") {
      if (isDev) {
        win.reload();
      } else {
        event.preventDefault();
      }
    }
  });

  // Only open DevTools in development
  if (process.env.NODE_ENV === "development" || process.env.DEV === "1") {
    win.webContents.openDevTools({ mode: "undocked", activate: false });
  }

  // Send debug logs to renderer when ready
  // win.webContents.once("did-finish-load", () => {
  //   win.webContents.send("initial-debug-logs", getDebugLogs());
  // });

  await win.loadURL(loadUrl);
  mainWindow = win;
  return win;
}

function getMainWindow() {
  return mainWindow;
}

module.exports = {
  createWindow,
  setupAppIcon,
  getMainWindow,
};

require("dotenv").config();
const { app } = require("electron");
const {startCron, stopCron} = require("./lib/cronjob");
const path = require("path");

// Import our modular components
const { debugLog } = require("./lib/debug");
const { initializePrisma, disconnectPrisma } = require("./lib/database");
const {
  startHttpServer,
  closeHttpServer,
  stopViteDevServer,
} = require("./lib/server");
const { setupIpcHandlers } = require("./lib/ipc-handlers");
const { createWindow } = require("./lib/window");
const { getPaths } = require("./config/paths");

// Get configuration
const { HTTP_PORT, QUIZ_DIST, ADMIN_DIST } = getPaths();

// App lifecycle
if (!app.requestSingleInstanceLock()) app.quit();

// Set app metadata
app.setAboutPanelOptions({
  applicationName: "LocalQuizHub",
  applicationVersion: "1.0.0",
  copyright: "Copyright © 2025 houssam assimi",
  authors: ["houssam assimi"],
  iconPath: path.join(__dirname, "assets", "logo.png")
});

app.whenReady().then(async () => {
  try {
    // Initialize Prisma first
    const prismaReady = await initializePrisma();

    if (!prismaReady) {
      throw new Error("Failed to initialize database");
    }

    // Setup IPC handlers
    setupIpcHandlers();
    const serverResult = await startHttpServer(HTTP_PORT, QUIZ_DIST);
    await createWindow();
    startCron();
  } catch (err) {
    // Show error dialog in packaged app
    if (app.isPackaged) {
      const { dialog } = require("electron");
      dialog.showErrorBox(
        "Startup Error",
        `Failed to start LocalQuizHub:\n\n${err.message}\n\nPress F12 in the app to open DevTools and see detailed logs.\n\nPress Ctrl+Shift+D to see debug logs.`
      );
    }
  }
});

app.on("before-quit", async () => {
  try {
    stopCron();
    closeHttpServer();
    stopViteDevServer();
    await disconnectPrisma();
  } catch (e) {
    console.error("Error during shutdown:", e);
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

process.on("uncaughtException", (err) =>
  console.error("uncaughtException", err)
);
process.on("unhandledRejection", (r) => console.error("unhandledRejection", r));

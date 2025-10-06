const cron = require("node-cron"); // npm i node-cron
const { BrowserWindow } = require("electron");
const { debugLog } = require("./debug");
const { performSync } = require("./sync");
const { performClean } = require("./clean");
const { notifyAuthRequired } = require("./notifyAuthRequired");

// Example job: run every minute (change schedule as needed)
let task = null;

function broadcast(channel, payload) {
  BrowserWindow.getAllWindows().forEach((w) => {
    try {
      w.webContents.send(channel, payload);
    } catch (err) {
      debugLog("error", "broadcast error", err);
    }
  });
}

function startCron() {
  if (task) return;
  // run every 2 minutes:
  task = cron.schedule(
    "*/15 * * * *",
    async () => {
      debugLog("info", "cron: running scheduled task");
      try {
        const check = await performSync();
        if ( check && check.success === false && check.authError) {
          notifyAuthRequired({reason: check.message || "Authentication required"});
        }
        await performClean();
        broadcast("cron-success", { message: "Cron job completed successfully" });
      } catch (err) {
        debugLog("error", "cron job failed", err);
        broadcast("cron-error", { error: String(err) });
      }
    },
    { scheduled: true }
  );
}

function stopCron() {
  if (task) {
    task.stop();
    task = null;
  }
}

module.exports = { startCron, stopCron, broadcast };

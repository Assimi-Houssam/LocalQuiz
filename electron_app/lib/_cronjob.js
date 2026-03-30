const cron = require("node-cron"); // npm i node-cron
const { BrowserWindow } = require("electron");
const { performSync } = require("./sync");
const { performClean } = require("./clean");
const { notifyAuthRequired } = require("./notifyAuthRequired");

let task = null;

function broadcast(channel, payload) {
  BrowserWindow.getAllWindows().forEach((w) => {
    try {
      w.webContents.send(channel, payload);
    } catch (err) {
      // Handle error
    }
  });
}

function startCron() {
  if (task) return;
  task = cron.schedule(
    "*/30 * * * *",
    async () => {
      try {
        const check = await performSync();
        if ( check && check.success === false && check.authError) {
          notifyAuthRequired({reason: check.message || "Authentication required"});
        }
        await performClean();
      } catch (err) {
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

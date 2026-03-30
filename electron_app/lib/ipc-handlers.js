const { ipcMain, app, dialog } = require("electron");
const { debugLog, getDebugLogs, clearDebugLogs } = require("./debug");
const { getPrisma } = require("./database");
const { getServerUrl } = require("./server");
const { getMainWindow } = require("./window");
const exceljs = require("exceljs");
const path = require("path");
const { clearLine } = require("readline");

function setupIpcHandlers() {
  // Session management
  ipcMain.handle("create-session", async (ev, sessionName) => {
    const prisma = getPrisma();
    if (!prisma) {
      throw new Error("Database not available");
    }
    try {
      const sessionId = Date.now().toString(36);

      const session = await prisma.session.create({
        data: {
          sessionId: sessionId,
          name: sessionName || `Session ${sessionId}`,
        },
      });

      return {
        sessionId: session.sessionId,
        id: session.id,
        name: session.name,
        serverUrl: getServerUrl(),
      };
    } catch (error) {
      throw error;
    }
  });

  // Debug log handlers
  ipcMain.handle("get-debug-logs", async (ev) => {
    return getDebugLogs();
  });

  ipcMain.handle("clear-debug-logs", async (ev) => {
    return clearDebugLogs();
  });

  // System info handler
  ipcMain.handle("get-system-info", async (ev) => {
    return {
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      electronVersion: process.versions.electron,
      isPackaged: app.isPackaged,
      execPath: process.execPath,
      resourcesPath: process.resourcesPath,
      appPath: app.getAppPath(),
      userData: app.getPath("userData"),
      prismaEnvVars: Object.keys(process.env)
        .filter((key) => key.startsWith("PRISMA_"))
        .reduce((acc, key) => {
          acc[key] = process.env[key];
          return acc;
        }, {}),
      databaseUrl: process.env.DATABASE_URL,
    };
  });

  // Session QR handler
  ipcMain.handle("session-qr", async (ev, sessionId) => {
    const prisma = getPrisma();
    if (!prisma) {
      throw new Error("Database not available");
    }
    try {
      const session = await prisma.session.findUnique({
        where: { sessionId: sessionId },
      });
      if (!session) {
        throw new Error("Session not found");
      }
      const serverurl = getServerUrl();
      return {
        ok: true,
        sessionId: sessionId,
        serverUrl: serverurl,
      };
    } catch (error) {
      console.error(" Error getting session QR:", error);
      throw error;
    }
  });

  // Get sessions handler
  ipcMain.handle("get-sessions", async (ev, opt = {}) => {
    const prisma = getPrisma();
    if (!prisma) {
      throw new Error("Database not available");
    }
    try {
      const { page = 1, pageSize = 7, search, to, from } = opt;
      const searchTerm =
        typeof search === "string" && search.trim() ? search.trim() : undefined;
      const fromDate = from ? new Date(from) : undefined;
      const toDate = to ? new Date(to) : undefined;
      const createdAtFilter = {};
      if (fromDate && !isNaN(fromDate.getTime()))
        createdAtFilter.gte = fromDate;
      if (toDate && !isNaN(toDate.getTime())) createdAtFilter.lte = toDate;
      const where = {
        ...(searchTerm && { name: { contains: searchTerm } }),
        ...(Object.keys(createdAtFilter).length && {
          createdAt: createdAtFilter,
        }),
      };

      const sessions = await prisma.session.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      });

      const totalPages = Math.ceil(
        (await prisma.session.count({ where })) / pageSize
      );
      return { sessions, totalPages };
    } catch (error) {
      throw error;
    }
  });

  // need preload
  ipcMain.handle('delete-session', async (ev, sessionId) => {
    const prisma = getPrisma();
    if (!prisma) {
      throw new Error("Database not available");
    }
    try {
      await prisma.session.delete({
        where: { sessionId: sessionId },
      });
      return { success: true };
    } catch (error) {
      console.error("Error deleting session:", error);
      return { success: false, message: error.message };
    }
  });

  // Get participants for a specific session
  ipcMain.handle("get-participants", async (ev, sessionId) => {
    const prisma = getPrisma();
    if (!prisma) return [];
    try {
      const session = await prisma.session.findUnique({
        where: { sessionId: sessionId },
        include: { participants: { include: { results: { orderBy: { createdAt: "desc" } }, otherqcm: { orderBy: { createdAt: "desc" } } } } },
      });
      if (!session) return [];
      const participants = session.participants.map((p) => ({
        id: p.id,
        name: p.name,
        company: p.company,
        cin: p.cin,
        motif: p.motif,
        results: p.results,
        otherqcm: p.otherqcm,
      }));
      return {
        sessionName: session.name,
        data: participants,
      };
    } catch (err) {
      console.error("Error fetching participants for session", sessionId, err);
      return [];
    }
  });


  
  ipcMain.handle('update-participant', async (ev, payload) => {

    const prisma = getPrisma();
    if (!prisma) {
      throw new Error("Database not available");
    }
    try {
      const { id, name, company, cin, motif } = payload;
      const participant = await prisma.participant.update({
        where: { id: id },
        data: { name, company, cin, motif , synced: false},
      });
      return { success: true, participant };
    } catch (error) {
      console.error("Error updating participant:", error);
      return { success: false, message: error.message };
    }

  });

  // need preload
  ipcMain.handle('delete-participant', async (ev, participantId) => {
    
    const prisma = getPrisma();
    if (!prisma) {
      throw new Error("Database not available");
    }
    try {
      const participant = await prisma.participant.delete({
        where: { id: participantId },
      });
      return { success: true };
    } catch (error) {
      console.error("Error deleting participant:", error);
      return { success: false, message: error.message };
    }
  });

  ipcMain.handle('export', async (ev, sessionId) => {
    const prisma = getPrisma()
    if (!prisma ){
      throw new Error("Database not available");
    }
      try{
        const session = await prisma.session.findUnique({
        where: { sessionId: sessionId },
        include: { participants: { include: { results: { orderBy: { createdAt: "desc" } }, otherqcm: { orderBy: { createdAt: "desc" } } } } },
      });
      if (!session){
        throw new Error("this session not available")
      };
      const participants = session.participants.map((p) => ({
        id: p.id,
        name: p.name,
        company: p.company,
        cin: p.cin,
        motif: p.motif,
        results: p.results,
        otherqcm: p.otherqcm,
      }));
    const win = getMainWindow();
    if (!win){
      throw new Error("Main window not available")
    }
      const result = await dialog.showSaveDialog(win, {
        title: "Save Excel File",
        defaultPath: `session-${sessionId}.xlsx`,
        filters: [
          { name: "Excel Files", extensions: ["xlsx"] },
          { name: "All Files", extensions: ["*"] },
        ],
      });
      if (result.canceled) {
        return { success: false, message: "Export cancelled by user" };
      }
      const outputPath = result.filePath;
      if (!outputPath) {
        return { success: false, message: "No file path selected" };
      }
      console.log("Selected file path for export:", outputPath);
      const templatePath = app.isPackaged
      ? path.join(process.resourcesPath, "assets", "temp.xlsx")
      : path.join(__dirname, "..", "assets", "temp.xlsx");

      const wb = new exceljs.Workbook();
      await wb.xlsx.readFile(templatePath);
      const ws = wb.worksheets[0];
      if (!ws) {
        throw new Error("Template worksheet not found");
        }
      const startRow = 8;
      
      for (let i = 0; i < participants.length; i++) {
        const p = participants[i];
        const row = ws.getRow(startRow + i);
        row.getCell(1).value = p.name;
        row.getCell(2).value = p.cin;
        row.getCell(3).value = p.motif;
        row.getCell(4).value = p.company;
        const r0 = p.results?.[0];
        for (let n = 1; n <= 10; n++) {
        const key = `lsgr${n}`;
        const v = r0 ? r0[key] : null; // true/false/null
        const cell = row.getCell(4 + n); // 5..14

        cell.value = v === null || v === undefined ? "" : (v ? "OK" : "NOK");
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: v ? "FF00FF00" : "FFFF0000" },
        };
        cell.alignment = { vertical: "middle", horizontal: "center" };
      }
      const q0 = p.otherqcm?.[0];
      for (let n = 1; n <= 10; n++) {
        const key = `qcm${n}`;
        const v = q0 ? q0[key] : null;
        const cell = row.getCell(14 + n)
        cell.value = v === null || v === undefined ? "" : (v ? "OK" : "NOK");
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: v ? "FF00FF00" : "FFFF0000" },
        };
        cell.alignment = { vertical: "middle", horizontal: "center" };
        }
        row.eachCell((c) => {
        c.border = {
          top: { style: "thin", color: { argb: "FF000000" } },
          left: { style: "thin", color: { argb: "FF000000" } },
          bottom: { style: "thin", color: { argb: "FF000000" } },
          right: { style: "thin", color: { argb: "FF000000" } },
        };
      });

      }

      await wb.xlsx.writeFile(outputPath);
      return { success: true, filePath: outputPath, };
      // give this data to a service that will write excel
      }catch (e){
        throw new Error(e)

      }
  });


  ipcMain.handle('close-app', async (ev) => {
    const window = getMainWindow();
    if (window) window.close();
  });

  ipcMain.handle('minimize-app', async (ev) => {
    const window = getMainWindow();
    if (window) window.minimize();
  });

  ipcMain.handle('maximize-app', async (ev) => {

    const window = getMainWindow();
    if (window) {
      if (window.isMaximized()) {
        window.unmaximize();
      } else {
        window.maximize();
      }
    }
  });





}

module.exports = {
  setupIpcHandlers,
};

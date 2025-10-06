const { ipcMain, app } = require("electron");
const { debugLog, getDebugLogs, clearDebugLogs } = require("./debug");
const { getPrisma } = require("./database");
const { getServerUrl } = require("./server");
const axios = require("axios");
const { performSync } = require("./sync");
const { notifyAuthRequired } = require("./notifyAuthRequired");
const { getMainWindow } = require("./window");

function setupIpcHandlers() {
  // Session management
  ipcMain.handle("create-session", async (ev, sessionName) => {
    const prisma = getPrisma();
    if (!prisma) {
      debugLog("error", "❌ Database not available for create-session");
      throw new Error("Database not available");
    }
    try {
      debugLog("info", "Creating session:", sessionName);
      const sessionId = Date.now().toString(36);

      const session = await prisma.session.create({
        data: {
          sessionId: sessionId,
          name: sessionName || `Session ${sessionId}`,
        },
      });

      debugLog("info", "✅ Session created:", session);
      return {
        sessionId: session.sessionId,
        id: session.id,
        name: session.name,
        serverUrl: getServerUrl(),
      };
    } catch (error) {
      debugLog("error", "❌ Error creating session:", error);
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
      debugLog("info", "Session URL:", `${serverurl}/?sessionId=${sessionId}`);
      return {
        ok: true,
        sessionId: sessionId,
        serverUrl: serverurl,
      };
    } catch (error) {
      console.error("❌ Error getting session QR:", error);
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

  // Server info handler
  ipcMain.handle("server-info", async (ev, serverUrl) => {
    try {
      const prisma = getPrisma();
      if (!prisma) {
        throw new Error("Database not available");
      }
      console.log("Setting server URL to:", serverUrl);
      if (!serverUrl || typeof serverUrl !== "string" || !serverUrl.trim()) {
        throw new Error("Invalid server URL");
      }
      let user = await prisma.user.findFirst();
      if (!user) {
        user = await prisma.user.create({ data: {} });
      }
      user = await prisma.user.update({
        where: { id: user.id },
        data: { url: serverUrl },
      });
      return {
        success: true,
      };
    } catch (error) {
      throw error;
    }
  });

  ipcMain.handle("login", async (ev, email, password) => {
    const prisma = getPrisma();
    if (!prisma) {
      throw new Error("Database not available");
    }
    try {
      const user = await prisma.user.findFirst();
      if (!user || !user.url || !user.id) {
        return {
          success: false,
          message: "No user found. Please set up first.",
        };
      }
      console.log("Attempting login to:", user.url);
      const response = await axios.post(
        `${user.url}/api/auth/local/`,
        {
          email: email,
          password: password,
        },
        {
          headers: { "Content-Type": "application/json" },
          timeout: 7000,
        }
      );
      console.log("Login response:", response.data);
      if (response.data && response.data.token) {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            token: response.data.token,
            teacher: response.data.teacher || null,
            site: response.data.Site || null,
            userId: response.data.userId || null,
          },
        });
        return { success: true };
      }
    } catch (error) {
      console.error("Login error:", error.message);
      // if server down  or no conection  return it for a toast
      // if mdp and username wrong return somthing so  he can try again
    }
  });

  ipcMain.handle("logout", async (ev) => {
    const prisma = getPrisma();
    if (!prisma) {
      throw new Error("Database not available");
    }
    try {
      let user = await prisma.user.findFirst();
      if (!user) {
        return { success: false, message: "No user logged in" };
      }
      await prisma.user.update({
        where: { id: user.id },
        data: { token: null, site: null, teacher: null, userId: null},
      });
      return { success: true };
    } catch (error) {
      throw error;
    }
  });

  // this will change to send  req to server to check if logged in
  ipcMain.handle("is-logged-in", async (ev) => {
    const prisma = getPrisma();
    if (!prisma) {
      throw new Error("Database not available");
    }
    try {
      let user = await prisma.user.findFirst();
      if (user && user.token) {
        return { logged_in: true };
      } else {
        return { logged_in: false };
      }
    } catch (error) {
      throw error;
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
        data: { name, company, cin, motif },
      });
      return { success: true, participant };
    } catch (error) {
      console.error("Error updating participant:", error);
      return { success: false, message: error.message };
    }

  });
  
  ipcMain.handle("sync-now",  async (ev) => {

    const data = await performSync()
    console.log("sync result", data)
    if ( data && data.success === false && data.authError) {
      // send an event to the renderer to logout and try login
      notifyAuthRequired({reason: data.message || "Authentication required"});
    }
    return data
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




  debugLog("info", "✅ IPC handlers registered");
}

module.exports = {
  setupIpcHandlers,
};

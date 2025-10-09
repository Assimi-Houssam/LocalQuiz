const express = require("express");
const cors = require("cors");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { app } = require("electron");
const { getLocalIPv4, findAvailablePort } = require("./network");
const { getPrisma } = require("./database");

// Server configuration
const HOST = "0.0.0.0";
let serverUrl = null;
let httpServer = null;
let viteProcess = null;

function stopViteDevServer() {
  if (viteProcess && !viteProcess.killed) {
    try {
      viteProcess.kill();
    } catch (e) {
      /* ignore */
    }
  }
}

// expose quiz url and api endpoints
async function startHttpServer(HTTP_PORT, QUIZ_DIST) {
  // Find an available port if the default one is in use
  try {
    HTTP_PORT = await findAvailablePort(HTTP_PORT);
  } catch (error) {
    throw error;
  }

  const appServer = express();
  appServer.use(cors());
  appServer.use(express.json({ limit: "10mb" }));
  appServer.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Additional debugging for packaged apps
  if (app.isPackaged) {
    
    const quizDir = path.join(path.dirname(process.execPath), "quiz");


    if (fs.existsSync(quizDir)) {
      const quizContents = fs.readdirSync(quizDir);

      if (quizContents.includes("dist")) {
        const quizDistContents = fs.readdirSync(path.join(quizDir, "dist"));
      }
    }
  }

  if (fs.existsSync(QUIZ_DIST)) {
    appServer.use("/", express.static(QUIZ_DIST));

    // Test if index.html exists
    const indexPath = path.join(QUIZ_DIST, "index.html");

    if (fs.existsSync(indexPath)) {
      const indexStats = fs.statSync(indexPath);
    }
  } else {
  
    // provide a small helpful fallback at root so BrowserWindow is not blank
    appServer.get("/", (req, res) => {
      res.send(`
                <html>
                  <head><meta charset="utf-8"><title>No quiz build</title></head>
                  <body style="font-family: sans-serif; padding: 24px;">
                    <h2>Quiz not built</h2>
                    <p>The quiz static files were not found on the host.</p>
                  </body>
                </html>
            `);
    });
  }

  appServer.post("/submit-result", async (req, res) => {
    try {

      const prisma = getPrisma();
      if (!prisma) {
        return res
          .status(500)
          .json({ ok: false, error: "Database not initialized" });
      }
      const session = await prisma.session.findUnique({
        where: { sessionId: req.body.sessionId },
      });
      if (!session) {
        return res.status(400).json({ ok: false, error: "Invalid sessionId" });
      }
      let participant = await prisma.participant.findFirst({
        where: {
          sessionId: session.id,
          name: req.body.define.name.toLowerCase(),
          company: req.body.define.company.toLowerCase(),
          motif: req.body.define.motif.toLowerCase(),
          cin: req.body.define.cin.toLowerCase(),
        },
        include: { results: { orderBy: { createdAt: "desc" }, take: 1 }, otherqcm: { orderBy: { createdAt: "desc" }, take: 1 } },
      });
      if ( participant && participant.results.length > 0 && participant.otherqcm.length > 0) {
        if (participant.results[0].result === true && participant.otherqcm[0].result === true) {
          return res.status(200).json({ ok: true, message: "Results already submitted and correct." });
        }
      }
      if (!participant) {
        participant = await prisma.participant.create({
          data: {
            sessionId: session.id,
            name: req.body.define.name.toLowerCase(),
            company: req.body.define.company.toLowerCase(),
            cin: req.body.define.cin.toLowerCase(),
            motif: req.body.define.motif.toLowerCase(),
          },
        });
      }
       
      await prisma.lsgrResult.create({
        data: {
          participantId: participant.id,
          lsgr1: req.body.data[0],
          lsgr2: req.body.data[1],
          lsgr3: req.body.data[2],
          lsgr4: req.body.data[3],
          lsgr5: req.body.data[4],
          lsgr6: req.body.data[5],
          lsgr7: req.body.data[6],
          lsgr8: req.body.data[7],
          lsgr9: req.body.data[8],
          lsgr10: req.body.data[9],
          result: req.body.lsgrResult,
        },
      });
      await prisma.otherqcm.create({
        data: {
          participantId: participant.id,
          qcm1: req.body.data[10],
          qcm2: req.body.data[11],
          qcm3: req.body.data[12],
          qcm4: req.body.data[13],
          qcm5: req.body.data[14],
          qcm6: req.body.data[15],
          qcm7: req.body.data[16],
          qcm8: req.body.data[17],
          qcm9: req.body.data[18],
          qcm10: req.body.data[19],
          result: req.body.otherqcmResult,
        },
      });
      if ( session.synced ) {
      await prisma.session.update({
        where: { id: session.id },
        data: { synced : false },
      });
      await prisma.participant.update({
        where: { id: participant.id },
        data: { synced : false },
      });
    }
      return res.json({ ok: true });
    } catch (err) {
      console.error("submit-result error:", err);
      return res.status(500).json({ ok: false, error: String(err) });
    }
  });

  appServer.post("/participant-info", async (req, res) => {
    const prisma = getPrisma();
    if (!prisma) {
      return res.status(500).json({
        ok: false,
        erro: "Database not initialized",
      });
    }
    const session = await prisma.session.findUnique({
      where: { sessionId: req.body.sessionId },
    });
    if (!session) {
      return res.status(400).json({ ok: false, error: "Invalid sessionId" });
    }

    const participant = await prisma.participant.findFirst({
      where: {
        sessionId: session.id,
        name: req.body.define.name.toLowerCase(),
        company: req.body.define.company.toLowerCase(),
        cin: req.body.define.cin.toLowerCase(),
        motif: req.body.define.motif.toLowerCase(),
      },
      include: {
        results: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        otherqcm: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      }
    });
    if (!participant){return res.status(204).json({})}
    return res.status(200).json({lsgr : participant.results , otherqcm : participant.otherqcm})
  });

  appServer.get("/server-info", (req, res) => {
    const networkInfo = {
      serverUrl,
      host: HOST,
      port: HTTP_PORT,
      ip: getLocalIPv4(),
      quizDistExists: fs.existsSync(QUIZ_DIST),
      quizDistPath: QUIZ_DIST,
      platform: process.platform,
      networkInterfaces: os.networkInterfaces(),
      timestamp: new Date().toISOString(),
      accessedFrom: req.ip || req.connection.remoteAddress,
    };
    res.json(networkInfo);
  });

  return new Promise((resolve, reject) => {
    httpServer = appServer.listen(HTTP_PORT, HOST, () => {
      const useLocalhost =
        process.env.NODE_ENV === "development" ||
        process.env.LOCAL_USE_LOCALHOST === "1";
      const ip = useLocalhost ? "127.0.0.1" : getLocalIPv4();
      serverUrl = `http://${ip}:${HTTP_PORT}`;

      resolve({ serverUrl, httpPort: HTTP_PORT });
    });

    httpServer.on("error", (err) => {
      reject(err);
    });
  });
}

function getServerUrl() {
  return serverUrl;
}

function getHttpServer() {
  return httpServer;
}

function closeHttpServer() {
  if (httpServer) {
    httpServer.close();
    httpServer = null;
    serverUrl = null;
  }
}

module.exports = {
  startHttpServer,
  getServerUrl,
  getHttpServer,
  closeHttpServer,
  stopViteDevServer,
};

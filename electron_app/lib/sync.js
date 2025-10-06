const { debugLog } = require("./debug");
const { getPrisma } = require("./database");
const axios = require("axios");

// Helper function to clear user authentication
const clearUserAuth = async (prisma, userId) => {
  await prisma.user.update({
    where: { id: userId },
    data: { token: null, userId: null, teacher: null, site: null },
  });
};

async function performSync() {
  const prisma = getPrisma();
  if (!prisma) {
    throw new Error("Database not available");
  }

  let user;
  try {
    user = await prisma.user.findFirst();
    console.log("Syncing data for user:", user);
    if (!user || !user.url || !user.token || !user.site) {
      return {
        success: false,
        message: "No user found. Please set up first or provide a URL.",
        // authError: true,
      };
    }

    // get all sessions
    const sessions = await prisma.session.findMany({
      where: { synced: false },
      include: {
        participants: {
          where: { synced: false },
          include: { results: true, otherqcm: true },
        },
      },
    });
    if (sessions.length === 0) {
      return { success: true, message: "No data to sync" };
    }
    let syncedCount = 0;
    let failedSessions = [];

    for (const session of sessions) {
      const sessionPayload = {
        userId: user.userId,
        sessionId: session.sessionId,
        sessionName: session.name,
        data: session.participants.map((participant) => ({
          id: participant.id,
          name: participant.name,
          company: participant.company,
          cin: participant.cin,
          motif: participant.motif,
          site: user.site,
          teacher: user.teacher,
          createdAt: participant.createdAt.toISOString(),
          results: participant.results.map((result) => ({
            id: result.id,
            lsgr1: result.lsgr1,
            lsgr2: result.lsgr2,
            lsgr3: result.lsgr3,
            lsgr4: result.lsgr4,
            lsgr5: result.lsgr5,
            lsgr6: result.lsgr6,
            lsgr7: result.lsgr7,
            lsgr8: result.lsgr8,
            lsgr9: result.lsgr9,
            lsgr10: result.lsgr10,
            result: result.result,
            createdAt: result.createdAt.toISOString(),
          })),
          otherqcm: participant.otherqcm.map((qcm) => ({
            id: qcm.id,
            qcm1: qcm.qcm1,
            qcm2: qcm.qcm2,
            qcm3: qcm.qcm3,
            qcm4: qcm.qcm4,
            qcm5: qcm.qcm5,
            qcm6: qcm.qcm6,
            qcm7: qcm.qcm7,
            qcm8: qcm.qcm8,
            qcm9: qcm.qcm9,
            qcm10: qcm.qcm10,
            result: qcm.result,
            createdAt: qcm.createdAt.toISOString(),
          })),
        })),
      };

      // Send to remote server
      try {
        const response = await axios.post(
          `${user.url}/api/lsgr/sync/`,
          sessionPayload,
          {
            headers: {
              Authorization: `Bearer ${user.token}`,
              "Content-Type": "application/json",
            },
            timeout: 15000,
          }
        );

        if (response.data.success) {
          // Mark session as synced
          await prisma.session.update({
            where: { id: session.id },
            data: { synced: true },
          });
          await prisma.participant.updateMany({
            where: { sessionId: session.id },
            data: { synced: true },
          });
          syncedCount++;
          debugLog("info", `Session ${session.name} synced successfully`);
        } else {
          failedSessions.push(session.name);
          debugLog(
            "error",
            `Session ${session.name} sync failed: ${
              response.data.message || "Unknown error"
            }`
          );
        }
      } catch (syncError) {
        debugLog(
          "error",
          `Failed to sync session ${session.name}:`,
          syncError.message
        );
        failedSessions.push(session.name);

        // STOP on auth errors - credentials invalid for all sessions
        if (
          syncError.response?.status === 401 ||
          syncError.response?.status === 403
        ) {
          await clearUserAuth(prisma, user.id);
          return {
            success: false,
            message: "Session expired, please login again",
            authError: true,
          };
        }
        // STOP on server completely down - all sessions will fail
        if (
          syncError.code === "ECONNREFUSED" ||
          syncError.code === "ENOTFOUND"
        ) {
          return {
            success: false,
            message: "Cannot connect to server. Check your connection.",
            networkError: true,
          };
        }

        // CONTINUE on timeouts or server errors - other sessions might succeed
        if (
          syncError.code === "ETIMEDOUT" ||
          syncError.response?.status >= 500
        ) {
          debugLog(
            "error",
            `Temporary error for session ${session.name}, continuing with others`
          );
          continue;
        }
        // CONTINUE on validation errors (400) - session-specific issues
        if (
          syncError.response?.status >= 400 &&
          syncError.response?.status < 500
        ) {
          debugLog(
            "error",
            `Validation error for session ${session.name}, continuing with others`
          );
          continue;
        }
        // For unknown errors, continue but log
        continue;
      }
    }

    if (syncedCount === sessions.length) {
      return {
        success: true,
        message: `Successfully synced all ${syncedCount} sessions`,
      };
    } else if (syncedCount > 0) {
      return {
        success: true,
        message: `Synced ${syncedCount}/${
          sessions.length
        } sessions. Failed: ${failedSessions.join(", ")}`,
        partial: true,
      };
    } else {
      return {
        success: false,
        message: `Failed to sync any sessions. Check server connection.`,
        serverError: true,
      };
    }
  } catch (error) {
    debugLog("error", "Sync failed:", error.message);
    if (
      error.code === "ECONNREFUSED" ||
      error.code === "ENOTFOUND" ||
      error.code === "ETIMEDOUT"
    ) {
      return {
        success: false,
        message: "Cannot connect to server. Check your internet connection.",
        networkError: true,
      };
    }
    return { success: false, message: error.message };
  }
}

module.exports = { performSync };

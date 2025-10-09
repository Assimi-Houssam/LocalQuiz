const { getPrisma } = require("./database");

async function performClean() {
  try {
    const prisma = getPrisma();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 7);
    const deleted = await prisma.session.deleteMany({
      where: { createdAt: { lt: cutoffDate } , synced: true },
    });
    return { ok: true, message: "clean completed" };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

module.exports = { performClean };
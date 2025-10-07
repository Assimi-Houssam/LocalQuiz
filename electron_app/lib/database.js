const { app } = require("electron");
const path = require("path");
const fs = require("fs");

// Database configuration
let prisma = null;

function getDatabasePath() {
  // Set database path BEFORE initializing Prisma - PORTABLE VERSION
  const dbPath = app.isPackaged
    ? path.join(path.dirname(process.execPath), "data", "app.db") // ← PORTABLE PATH
    : path.join(__dirname, "..", "prisma", "dev.db");

  return dbPath;
}

function configureDatabaseEnvironment() {
  const dbPath = getDatabasePath();
  process.env.DATABASE_URL = `file:${dbPath}`;


  // Ensure the database directory exists
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  } else {
    // handle error
  }

  return dbPath;
}

// Function to ensure database schema exists using Prisma push
async function ensureDatabaseSchema(prismaClient) {

  try {
    // Try a simple query first to see if schema exists
    const result =
      await prismaClient.$queryRaw`SELECT name FROM sqlite_master WHERE type='table' AND name='Session';`;

    if (result.length === 0) {

      // For packaged app, copy the dev.db with schema from our build
      const dbPath = getDatabasePath();
      const sourceDbPath = app.isPackaged
        ? path.join(path.dirname(process.execPath), "prisma", "dev.db")
        : path.join(__dirname, "..", "prisma", "dev.db");

      if (fs.existsSync(sourceDbPath) && sourceDbPath !== dbPath) {

        // Close current connection before copying
        await prismaClient.$disconnect();

        // Copy the schema database
        fs.copyFileSync(sourceDbPath, dbPath);

        // Reconnect to the new database
        await prismaClient.$connect();
        return true;
      }

      return false;
    }

    return true;
  } catch (error) {
    return false;
  }
}

function configurePrismaForPackagedApp() {
  if (!app.isPackaged) return;


  // Multiple potential paths to try
  const schemaPaths = [
    // Path 1: In resources/app.asar.unpacked
    path.join(
      process.resourcesPath,
      "app.asar.unpacked",
      "prisma",
      "schema.prisma"
    ),
    // Path 2: Next to executable
    path.join(path.dirname(process.execPath), "prisma", "schema.prisma"),
    // Path 3: In resources directly
    path.join(process.resourcesPath, "prisma", "schema.prisma"),
  ];

  const binaryPaths = [
    // Path 1: In app.asar.unpacked
    path.join(
      process.resourcesPath,
      "app.asar.unpacked",
      "node_modules",
      "@prisma",
      "engines"
    ),
    // Path 2: Next to executable
    path.join(
      path.dirname(process.execPath),
      "node_modules",
      "@prisma",
      "engines"
    ),
    // Path 3: In resources
    path.join(process.resourcesPath, "node_modules", "@prisma", "engines"),
  ];

  let schemaPath = null;
  let binaryPath = null;

  // Find schema file
  for (const testPath of schemaPaths) {
    if (fs.existsSync(testPath)) {
      schemaPath = testPath;
      break;
    } else {
      // handle error
    }
  }

  // Find binary path
  for (const testPath of binaryPaths) {
    if (fs.existsSync(testPath)) {
      binaryPath = testPath;
      break;
    } else {
      // handle error
    }
  }

  if (!schemaPath) {
    throw new Error("Prisma schema.prisma file not found in packaged app");
  }

  if (!binaryPath) {
    throw new Error("Prisma engine binaries not found in packaged app");
  }

  // Set Prisma schema path
  process.env.PRISMA_SCHEMA_PATH = schemaPath;


  // Find and set binary files
  const files = fs.readdirSync(binaryPath);

  // For Windows, look for specific patterns
  const enginePatterns = {
    queryEngineLibrary: /query_engine.*\.dll\.node$/,
    queryEngineBinary: /query-engine.*\.exe$/,
    schemaEngineBinary: /schema-engine.*\.exe$/,
  };

  for (const [envType, pattern] of Object.entries(enginePatterns)) {
    const matchingFile = files.find((file) => pattern.test(file));
    if (matchingFile) {
      const fullPath = path.join(binaryPath, matchingFile);
      let envVarName;

      switch (envType) {
        case "queryEngineLibrary":
          envVarName = "PRISMA_QUERY_ENGINE_LIBRARY";
          break;
        case "queryEngineBinary":
          envVarName = "PRISMA_QUERY_ENGINE_BINARY";
          break;
        case "schemaEngineBinary":
          envVarName = "PRISMA_SCHEMA_ENGINE_BINARY";
          break;
      }

      process.env[envVarName] = fullPath;
    } else {
      // handle error
    }
  }

  // Additional debugging - list all environment variables
  const prismaEnvVars = Object.keys(process.env).filter((key) =>
    key.startsWith("PRISMA_")
  );

}

function setupPrismaModuleResolution() {
  if (!app.isPackaged) return;

  // Force regenerate client if missing in packaged app
  // Try multiple locations for the .prisma directory
  const possiblePrismaPaths = [
    path.join(
      process.resourcesPath,
      "app.asar.unpacked",
      "node_modules",
      ".prisma"
    ),
    path.join(
      path.dirname(process.execPath),
      "app.asar.unpacked",
      "node_modules",
      ".prisma"
    ),
    path.join(
      path.dirname(process.execPath),
      "resources",
      "app.asar.unpacked",
      "node_modules",
      ".prisma"
    ),
  ];

  let generatedClientPath = null;
  let prismaBasePath = null;

  for (const testPath of possiblePrismaPaths) {
    const clientPath = path.join(testPath, "client");
    if (fs.existsSync(clientPath)) {
      generatedClientPath = clientPath;
      prismaBasePath = testPath;
      break;
    } else {
      // handle error
    }
  }

  if (generatedClientPath && prismaBasePath) {
    // Set the module path to look in unpacked directory first
    const Module = require("module");
    const originalResolveFilename = Module._resolveFilename;
    Module._resolveFilename = function (request, parent, isMain) {
      try {
        // If trying to resolve .prisma/client, redirect to unpacked directory
        if (
          request === ".prisma/client" ||
          request.startsWith(".prisma/client/")
        ) {
          const unpackedPrismaPath = path.join(
            process.resourcesPath,
            "app.asar.unpacked",
            "node_modules",
            request
          );

          // Check if it's a directory, then look for index.js or default.js
          if (fs.existsSync(unpackedPrismaPath)) {
            if (fs.statSync(unpackedPrismaPath).isDirectory()) {
              // Try common entry points for directories
              const entryPoints = ["index.js", "default.js", "main.js"];
              for (const entry of entryPoints) {
                const entryPath = path.join(unpackedPrismaPath, entry);
                if (fs.existsSync(entryPath)) {
                  return entryPath;
                }
              }
            } else {
              return unpackedPrismaPath;
            }
          }
        }

        // Also redirect @prisma/client requests to unpacked directory
        if (
          request === "@prisma/client" ||
          request.startsWith("@prisma/client/")
        ) {
          const unpackedPrismaClientPath = path.join(
            process.resourcesPath,
            "app.asar.unpacked",
            "node_modules",
            request
          );

          if (fs.existsSync(unpackedPrismaClientPath)) {
            if (fs.statSync(unpackedPrismaClientPath).isDirectory()) {
              // Try common entry points for directories
              const entryPoints = ["index.js", "default.js", "main.js"];
              for (const entry of entryPoints) {
                const entryPath = path.join(unpackedPrismaClientPath, entry);
                if (fs.existsSync(entryPath)) {
                  return entryPath;
                }
              }
            } else {
              return unpackedPrismaClientPath;
            }
          }
        }
      } catch (error) {
        // Ignore 
      }

      return originalResolveFilename.call(this, request, parent, isMain);
    };

    // Also set the NODE_PATH to include the unpacked directory
    const unpackedNodeModules = path.dirname(prismaBasePath);
    if (process.env.NODE_PATH) {
      process.env.NODE_PATH = `${unpackedNodeModules}${path.delimiter}${process.env.NODE_PATH}`;
    } else {
      process.env.NODE_PATH = unpackedNodeModules;
    }
    require("module").Module._initPaths();
  } else {


    // Try to copy from main app if available
    const mainAppPrismaPath = path.join(
      path.dirname(process.execPath),
      "node_modules",
      ".prisma"
    );
    if (fs.existsSync(mainAppPrismaPath)) {
      const targetPath = possiblePrismaPaths[1]; // Use second option as fallback
      try {
        if (!fs.existsSync(path.dirname(targetPath))) {
          fs.mkdirSync(path.dirname(targetPath), { recursive: true });
        }
        const { execSync } = require("child_process");
        if (process.platform === "win32") {
          execSync(`xcopy "${mainAppPrismaPath}" "${targetPath}" /E /I /Y`);
        } else {
          execSync(`cp -r "${mainAppPrismaPath}" "${targetPath}"`);
        }
        
      } catch (copyError) {
       // handle error
      }
    }
  }
}

// Now initialize Prisma with better error handling
async function initializePrisma() {
  try {

    // Configure database environment
    configureDatabaseEnvironment();

    // Configure Prisma for packaged app
    configurePrismaForPackagedApp();

    // Setup module resolution
    setupPrismaModuleResolution();

    const { PrismaClient } = require("@prisma/client");

    prisma = new PrismaClient({
      log: ["error", "warn", "info"],
      // Important: Set the correct datasource for packaged apps
      datasources: {
        db: {
          url: process.env.DATABASE_URL,
        },
      },
    });


    // Test the connection with timeout
    await Promise.race([
      prisma.$connect(),
      new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error("Database connection timeout")),
          15000
        )
      ),
    ]);


    // Ensure database schema exists
    const schemaReady = await ensureDatabaseSchema(prisma);
    if (!schemaReady) {
      // handle error
    }

    // Test the schema by trying to query
    try {
      await prisma.session.findMany({ take: 1 });
    } catch (testError) {
      // Don't throw error here - let the app run without database if needed
    }

    return true;
  } catch (e) {
    prisma = null;
    return false;
  }
}

function getPrisma() {
  return prisma;
}

async function disconnectPrisma() {
  if (prisma) {
    await prisma.$disconnect();
    prisma = null;
  }
}

module.exports = {
  initializePrisma,
  getPrisma,
  disconnectPrisma,
  getDatabasePath,
};

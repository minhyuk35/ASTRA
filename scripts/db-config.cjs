const path = require("node:path");
const fs = require("node:fs");
const { randomBytes } = require("node:crypto");

const projectRoot = process.cwd();
const localDirectory = path.join(projectRoot, "prisma", "local");

function getDatabaseMode() {
  // Remote connections require an explicit opt-in, even if an old URL remains.
  const mode = process.env.ASTRA_DB_MODE || "local";
  if (mode !== "local" && mode !== "postgres") {
    throw new Error("ASTRA_DB_MODE must be local or postgres.");
  }
  return mode;
}

function getDatabaseUrl({ direct = false } = {}) {
  if (getDatabaseMode() === "postgres") {
    const url = (direct && process.env.DIRECT_URL) || process.env.DATABASE_URL;
    if (!url || !/^postgres(ql)?:\/\//.test(url)) {
      throw new Error(
        "PostgreSQL mode requires DATABASE_URL (and optionally DIRECT_URL).",
      );
    }
    return url;
  }

  const url =
    process.env.ASTRA_LOCAL_DATABASE_URL ||
    `file:${path.join(localDirectory, "astra.db").replace(/\\/g, "/")}`;
  if (!url.startsWith("file:")) {
    throw new Error("ASTRA_LOCAL_DATABASE_URL must be a SQLite file: URL.");
  }
  return url;
}

function getAuthSecret() {
  if (process.env.NEXTAUTH_SECRET) return process.env.NEXTAUTH_SECRET;
  if (getDatabaseMode() !== "local") return undefined;
  // Persist the local signing secret across dev/build/start and server restarts.
  fs.mkdirSync(localDirectory, { recursive: true });
  const secretPath = path.join(localDirectory, "auth-secret");
  try {
    fs.writeFileSync(secretPath, randomBytes(32).toString("hex"), {
      flag: "wx",
      mode: 0o600,
    });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  return fs.readFileSync(secretPath, "utf8").trim();
}

module.exports = {
  projectRoot,
  localDirectory,
  getDatabaseMode,
  getDatabaseUrl,
  getAuthSecret,
};

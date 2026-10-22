/**
 * Self-contained local MySQL 8.0 instance for development / tests.
 *
 *   node scripts/local-mysql.mjs start   # initialize (first run) + start on 127.0.0.1:3307 + ensure DBs/user
 *   node scripts/local-mysql.mjs stop    # stop the instance started by this script
 *   node scripts/local-mysql.mjs status  # report readiness
 *
 * Uses the machine's existing MySQL Server 8.0 binaries but its own data
 * directory inside the project (.local-mysql/, gitignored) and its own port,
 * so it never touches the system MySQL service or its credentials.
 */
import { spawn, execFileSync } from "node:child_process";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const BASEDIR = process.env.LOCAL_MYSQL_BASEDIR ?? "C:/Program Files/MySQL/MySQL Server 8.0";
const MYSQLD = path.join(BASEDIR, "bin", "mysqld.exe");
const DATA_DIR = path.join(ROOT, ".local-mysql", "data");
const PID_FILE = path.join(ROOT, ".local-mysql", "mysqld.pid");
const PORT = Number(process.env.LOCAL_MYSQL_PORT ?? 3307);
const APP_USER = process.env.LOCAL_MYSQL_USER ?? "nagli";
const APP_PASSWORD = process.env.LOCAL_MYSQL_PASSWORD ?? "nagli_dev_pw";
const DATABASES = ["nagli_tirath", "nagli_tirath_test"];
const cmd = process.argv[2] ?? "start";

function log(...args) {
  console.log("[local-mysql]", ...args);
}

function portOpen(port) {
  return new Promise((resolve) => {
    const sock = net.connect({ host: "127.0.0.1", port }, () => {
      sock.destroy();
      resolve(true);
    });
    sock.on("error", () => resolve(false));
    sock.setTimeout(1000, () => {
      sock.destroy();
      resolve(false);
    });
  });
}

async function waitForPort(port, timeoutMs = 120000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await portOpen(port)) return true;
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

async function withRoot(fn) {
  // Dynamic import: mariadb may not be installed yet on first run.
  const mariadb = (await import("mariadb")).default;
  const conn = await mariadb.createConnection({
    host: "127.0.0.1",
    port: PORT,
    user: "root",
    password: "",
    connectTimeout: 5000,
  });
  try {
    return await fn(conn);
  } finally {
    await conn.end().catch(() => {});
  }
}

async function ensureSetup() {
  await withRoot(async (conn) => {
    for (const db of DATABASES) {
      await conn.query(
        `CREATE DATABASE IF NOT EXISTS \`${db}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      log(`database ready: ${db}`);
    }
    // Native-password app user: avoids caching_sha2 RSA-key exchange issues
    // with driver adapters over TCP on first connection.
    await conn.query(
      `CREATE USER IF NOT EXISTS '${APP_USER}'@'%' IDENTIFIED WITH mysql_native_password BY '${APP_PASSWORD}'`
    );
    await conn.query(`ALTER USER '${APP_USER}'@'%' IDENTIFIED WITH mysql_native_password BY '${APP_PASSWORD}'`);
    for (const db of DATABASES) {
      await conn.query(`GRANT ALL PRIVILEGES ON \`${db}\`.* TO '${APP_USER}'@'%'`);
    }
    // Global grant (localhost-only instance): Prisma Migrate needs CREATE
    // for its temporary shadow database. Acceptable for a 127.0.0.1 dev instance.
    await conn.query(`GRANT ALL PRIVILEGES ON *.* TO '${APP_USER}'@'%' WITH GRANT OPTION`);
    await conn.query("FLUSH PRIVILEGES");
    log(`app user ready: ${APP_USER}@% (native password, local-only bind)`);
  });
}

async function start() {
  if (!fs.existsSync(MYSQLD)) {
    console.error(`mysqld not found at ${MYSQLD}. Install MySQL Server 8.0 or set LOCAL_MYSQL_BASEDIR.`);
    process.exit(1);
  }
  if (await portOpen(PORT)) {
    log(`already running on port ${PORT}`);
    await ensureSetup();
    return;
  }
  if (!fs.existsSync(path.join(DATA_DIR, "mysql"))) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    log("initializing data directory (first run, ~10-30s)...");
    execFileSync(
      MYSQLD,
      ["--no-defaults", `--basedir=${BASEDIR}`, `--datadir=${DATA_DIR}`, "--initialize-insecure"],
      { stdio: "inherit", cwd: ROOT }
    );
    log("initialization complete");
  }
  const child = spawn(
    MYSQLD,
    [
      "--no-defaults",
      `--basedir=${BASEDIR}`,
      `--datadir=${DATA_DIR}`,
      `--port=${PORT}`,
      "--bind-address=127.0.0.1",
      "--mysqlx=0",
      "--innodb-buffer-pool-size=192M",
      "--max-connections=60",
      "--character-set-server=utf8mb4",
      "--collation-server=utf8mb4_unicode_ci",
      "--console",
    ],
    { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], windowsHide: true }
  );
  fs.writeFileSync(PID_FILE, String(child.pid));
  child.stdout.on("data", (d) => process.stdout.write(`[mysqld] ${d}`));
  child.stderr.on("data", (d) => process.stderr.write(`[mysqld] ${d}`));
  child.on("exit", (code) => {
    log(`mysqld exited with code ${code}`);
    try {
      fs.rmSync(PID_FILE);
    } catch {}
    process.exit(code ?? 0);
  });
  log(`waiting for port ${PORT}...`);
  const ready = await waitForPort(PORT);
  if (!ready) {
    console.error("mysqld did not become ready in time");
    child.kill();
    process.exit(1);
  }
  await ensureSetup();
  log(`READY on 127.0.0.1:${PORT} — keep this process running (Ctrl+C / taskkill to stop)`);
  // Keep the script alive as the child's supervisor.
  process.on("SIGINT", () => child.kill());
  process.on("SIGTERM", () => child.kill());
}

async function stop() {
  const { execSync } = await import("node:child_process");
  try {
    const out = execSync(`netstat -ano | findstr :${PORT}`, { encoding: "utf8" });
    const pids = new Set(
      out
        .split("\n")
        .filter((l) => l.includes("LISTENING"))
        .map((l) => l.trim().split(/\s+/).pop())
        .filter(Boolean)
    );
    for (const pid of pids) {
      try {
        execSync(`taskkill /F /PID ${pid}`);
        log(`killed PID ${pid}`);
      } catch (e) {
        log(`could not kill PID ${pid}: ${e.message}`);
      }
    }
  } catch {
    log(`nothing listening on ${PORT}`);
  }
  try {
    fs.rmSync(PID_FILE);
  } catch {}
}

async function status() {
  const open = await portOpen(PORT);
  log(open ? `READY on 127.0.0.1:${PORT}` : `NOT RUNNING (port ${PORT} closed)`);
  process.exit(open ? 0 : 1);
}

if (cmd === "start") await start();
else if (cmd === "stop") await stop();
else if (cmd === "status") await status();
else {
  console.error("usage: node scripts/local-mysql.mjs start|stop|status");
  process.exit(1);
}

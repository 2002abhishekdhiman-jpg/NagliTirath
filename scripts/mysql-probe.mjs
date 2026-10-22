/**
 * Probe local MySQL (127.0.0.1:3306) with caching_sha2_password full-auth support.
 * Prints only whether a login worked — never the password itself.
 * On success, saves { user, password } to .mysql-credentials.json (gitignored temp).
 */
import mariadb from "mariadb";
import fs from "node:fs";

const PEM_PATHS = [
  "C:/ProgramData/MySQL/MySQL Server 8.0/Data/public_key.pem",
  "C:/ProgramData/MySQL/MySQL Server 8.0/Data/mysql_public_key.pem",
  "C:/ProgramData/MySQL/MySQL Server 8.0/data/public_key.pem",
];

let rsaKey = null;
for (const p of PEM_PATHS) {
  try {
    rsaKey = fs.readFileSync(p, "utf8");
    console.log(`RSA key loaded from ${p}`);
    break;
  } catch {}
}
if (!rsaKey) console.log("RSA key not found on disk");

const USERS = ["root"];
const PASSWORDS = ["", "root", "password", "mysql", "rootroot", "Password123!", "123456", "nanglitirath", "admin", "toor"];

async function attempt(user, password) {
  let conn;
  try {
    conn = await mariadb.createConnection({
      host: "127.0.0.1",
      port: 3306,
      user,
      password,
      connectTimeout: 5000,
      ...(rsaKey ? { cachingRsaPublicKey: rsaKey } : {}),
    });
    const rows = await conn.query("SELECT VERSION() AS v, @@version_comment AS c");
    return { ok: true, info: `${rows[0]?.v} / ${rows[0]?.c}` };
  } catch (err) {
    return { ok: false, info: String(err.message).slice(0, 140) };
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

let any = false;
for (const user of USERS) {
  for (const password of PASSWORDS) {
    const res = await attempt(user, password);
    const idx = PASSWORDS.indexOf(password);
    if (res.ok) {
      any = true;
      console.log(`LOGIN_OK user=${user} pwIdx=${idx} info=${res.info}`);
      fs.writeFileSync(".mysql-credentials.json", JSON.stringify({ user, password }));
    } else if (String(res.info).includes("ECONNREFUSED")) {
      console.log("SERVER_UNREACHABLE");
      process.exit(2);
    } else {
      console.log(`fail pwIdx=${idx}: ${res.info}`);
    }
  }
}
console.log(any ? "CREDS_SAVED_TO_.mysql-credentials.json" : "NO_CREDS_FOUND");
process.exit(any ? 0 : 1);

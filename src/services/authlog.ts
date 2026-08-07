import { appendFile, mkdir } from "fs/promises";
import path from "path";

const LOG_DIR = process.env.AUTH_LOG_DIR ?? path.join(process.cwd(), "logs");

/**
 * Failed logins are logged in the exact format the fail2ban filter will match
 * in production: "FRIENDNET-AUTH-FAIL ip=<ip>".
 */
export async function logAuthFailure(ip: string | undefined, username: string) {
  // The attempted username is attacker-controlled: strip everything outside
  // printable ASCII and cap the length, or a crafted username could forge
  // extra FRIENDNET-AUTH-FAIL lines (log injection → fail2ban banning
  // arbitrary IPs if a jail ever reads this file).
  const safeUser = username.replace(/[^\x20-\x7e]/g, "?").slice(0, 40);
  const safeIp = (ip ?? "unknown").replace(/[^0-9a-fA-F.:un]/g, "");
  const line = `${new Date().toISOString()} FRIENDNET-AUTH-FAIL ip=${safeIp} user=${safeUser}\n`;
  try {
    await mkdir(LOG_DIR, { recursive: true });
    await appendFile(path.join(LOG_DIR, "auth.log"), line);
  } catch (err) {
    console.error("auth log write failed:", err);
  }
  console.warn(line.trim());
}

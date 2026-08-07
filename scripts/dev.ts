/**
 * Local dev entrypoint: boots an embedded Postgres (real PG binaries, stored
 * in ./.pgdata — no system install), syncs the Prisma schema, then starts the
 * app. Production uses a normal Postgres container instead.
 */
import "../src/env";
import { execSync } from "child_process";
import { existsSync } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), ".pgdata");

async function main() {
  // dynamic import: embedded-postgres is ESM-only, this project compiles as CJS
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: "friendnet",
    password: "friendnet",
    port: 5433,
    persistent: true,
  });

  if (!existsSync(path.join(DATA_DIR, "PG_VERSION"))) {
    console.log("Initializing embedded Postgres cluster...");
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase("friendnet");
  } catch (err) {
    if (!String(err).includes("already exists")) throw err;
  }
  console.log("Embedded Postgres running on port 5433.");

  execSync("npx prisma db push --skip-generate", { stdio: "inherit" });

  const shutdown = async () => {
    console.log("\nStopping embedded Postgres...");
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await import("../src/server");
}

main().catch(async (err) => {
  console.error(err);
  process.exit(1);
});

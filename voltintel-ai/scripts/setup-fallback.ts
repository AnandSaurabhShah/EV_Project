import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(new URL("../package.json", import.meta.url)));
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const migrationDir = join(root, "prisma", "migrations", "20260716000000_init");
const migrationFile = join(migrationDir, "migration.sql");
const databaseFile = join(root, "data", "voltintel.db");

function run(args: string[], options: { capture?: boolean } = {}) {
  return execFileSync(npx, args, {
    cwd: root,
    stdio: options.capture ? ["ignore", "pipe", "inherit"] : "inherit",
    encoding: "utf8"
  });
}

mkdirSync(join(root, "data"), { recursive: true });
mkdirSync(migrationDir, { recursive: true });

const sql = run(["prisma", "migrate", "diff", "--from-empty", "--to-schema-datamodel", "prisma/schema.prisma", "--script"], { capture: true });
writeFileSync(migrationFile, sql);

if (existsSync(databaseFile)) {
  rmSync(databaseFile);
}

console.log("Applying generated Prisma SQL fallback migration...");
run(["prisma", "db", "execute", "--schema", "prisma/schema.prisma", "--file", migrationFile]);

console.log("Seeding VoltIntel AI demo data...");
run(["prisma", "db", "seed"]);

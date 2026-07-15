import { execFileSync } from "node:child_process";

const root = new URL("..", import.meta.url);
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

function run(args: string[], stdio: "inherit" | "pipe" = "inherit") {
  return execFileSync(npx, args, {
    cwd: root,
    stdio,
    encoding: "utf8"
  });
}

try {
  run(["prisma", "migrate", "dev", "--name", "init"], "pipe");
  run(["prisma", "db", "seed"]);
} catch {
  console.log("Prisma migrate dev could not run in this Windows shell; applying generated SQLite migration fallback.");
  run(["tsx", "scripts/setup-fallback.ts"]);
}

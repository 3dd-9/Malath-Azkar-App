import { copyFile, mkdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

await mkdir("dist", { recursive: true });

await execFileAsync("pnpm", [
  "exec",
  "wrangler",
  "deploy",
  "--dry-run",
  "--outdir=dist/worker-bundle",
  "--config=wrangler.toml",
], { stdio: "inherit" });

await copyFile("dist/worker-bundle/worker.js", "dist/worker.js");

console.log("Worker bundle created at dist/worker.js");

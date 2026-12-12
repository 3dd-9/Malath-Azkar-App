import { mkdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

await mkdir("dist", { recursive: true });

await execFileAsync("pnpm", [
  "exec",
  "esbuild",
  "server/worker.ts",
  "--bundle",
  "--format=esm",
  "--platform=node",
  "--outfile=dist/worker.js",
  "--external:cloudflare:node",
  "--log-level=warning",
], { stdio: "inherit" });

console.log("Worker bundle created at dist/worker.js");

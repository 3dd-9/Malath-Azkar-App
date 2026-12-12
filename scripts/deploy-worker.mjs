import { readFile } from "node:fs/promises";

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const apiToken = process.env.CLOUDFLARE_API_TOKEN;
const adminStatsPassword = process.env.ADMIN_STATS_PASSWORD;
const scriptName = "malath-website";

if (!accountId) throw new Error("Missing CLOUDFLARE_ACCOUNT_ID");
if (!apiToken) throw new Error("Missing CLOUDFLARE_API_TOKEN");
if (!adminStatsPassword) throw new Error("Missing ADMIN_STATS_PASSWORD GitHub Actions secret");

const workerCode = await readFile("dist/worker.js");
const metadata = {
  main_module: "worker.js",
  compatibility_date: "2026-12-08",
  compatibility_flags: ["nodejs_compat"],
  usage_model: "standard",
  bindings: [
    { type: "d1", name: "DB", id: "7fae29ec-1795-4431-a3b7-a8f347e656c9" },
    { type: "secret_text", name: "ADMIN_STATS_PASSWORD", text: adminStatsPassword },
    { type: "plain_text", name: "NODE_ENV", text: "production" },
  ],
};

const form = new FormData();
form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
form.append("worker.js", new Blob([workerCode], { type: "application/javascript+module" }), "worker.js");

async function cloudflare(path, options = {}) {
  const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${apiToken}`, ...(options.headers ?? {}) },
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(`${path}: ${JSON.stringify(result)}`);
  }
  return result;
}

await cloudflare(`/accounts/${accountId}/workers/scripts/${scriptName}`, {
  method: "PUT",
  body: form,
});
console.log("Worker uploaded successfully");

await cloudflare(`/accounts/${accountId}/workers/scripts/${scriptName}/schedules`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify([{ cron: "* * * * *" }]),
});
console.log("Cron schedule configured successfully");

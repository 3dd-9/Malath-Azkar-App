import { httpServerHandler } from "cloudflare:node";
import { createApp } from "./_core/app";
import { configureRuntimeEnvironment } from "./_core/runtimeEnv";
import { setD1Database } from "./db";
import { runPushScheduler } from "./push";
import type { AnyD1Database } from "drizzle-orm/d1";

interface WorkerEnv {
  DB: AnyD1Database;
  ADMIN_STATS_PASSWORD?: string;
  VITE_APP_ID?: string;
  JWT_SECRET?: string;
  OAUTH_SERVER_URL?: string;
  OWNER_OPEN_ID?: string;
  BUILT_IN_FORGE_API_URL?: string;
  BUILT_IN_FORGE_API_KEY?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  SITE_URL?: string;
  NODE_ENV?: string;
}

const runtimeKeys = [
  "ADMIN_STATS_PASSWORD", "VITE_APP_ID", "JWT_SECRET", "OAUTH_SERVER_URL", "OWNER_OPEN_ID",
  "BUILT_IN_FORGE_API_URL", "BUILT_IN_FORGE_API_KEY", "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY",
  "VAPID_SUBJECT", "SITE_URL", "NODE_ENV",
] as const;

function attachRequestEnvironment(workerEnv: WorkerEnv) {
  const bindings: Record<string, string | undefined> = {};
  for (const key of runtimeKeys) bindings[key] = workerEnv[key];
  configureRuntimeEnvironment(bindings);
  setD1Database(workerEnv.DB);
}

const app = createApp();
app.listen(3000);
const handleExpress = httpServerHandler({ port: 3000 });

function isServerRoute(pathname: string) {
  return pathname === "/healthz" || pathname === "/robots.txt" || pathname === "/sitemap.xml" || pathname.startsWith("/api/");
}

export default {
  async fetch(request: Request, workerEnv: WorkerEnv, _ctx: ExecutionContext) {
    attachRequestEnvironment(workerEnv);
    const pathname = new URL(request.url).pathname;
    if (!isServerRoute(pathname)) return new Response("Not Found", { status: 404 });
    return handleExpress.fetch!(request as never, workerEnv, _ctx);
  },
  async scheduled(_controller: ScheduledController, workerEnv: WorkerEnv, ctx: ExecutionContext) {
    attachRequestEnvironment(workerEnv);
    ctx.waitUntil(runPushScheduler());
  },
};

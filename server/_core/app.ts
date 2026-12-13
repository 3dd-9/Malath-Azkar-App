import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { registerOAuthRoutes } from "./oauth";
import { registerAdminStatsRoutes } from "../adminStatsAuth";
import { ENV } from "./env";
import { getRuntimeValue } from "./runtimeEnv";

function rateLimit(windowMs: number, max: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  let lastPrune = 0;
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (now - lastPrune > windowMs) {
      hits.forEach((entry, key) => { if (entry.resetAt <= now) hits.delete(key); });
      lastPrune = now;
    }
    const key = req.ip ?? "unknown";
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
      return res.status(429).json({ error: "Too many requests" });
    }
    next();
  };
}

function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  if (ENV.isProduction) {
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
}

function parseRequestBody(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return next();
  const chunks: Buffer[] = [];
  let size = 0;
  let rejected = false;
  req.on("data", (chunk: Buffer | string) => {
    if (rejected) return;
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.byteLength;
    if (size > 100 * 1024) {
      rejected = true;
      res.status(413).json({ error: "Request body too large" });
      return;
    }
    chunks.push(buffer);
  });
  req.on("error", error => { if (!rejected) next(error); });
  req.on("end", () => {
    if (rejected) return;
    const raw = Buffer.concat(chunks).toString("utf8");
    const contentType = String(req.headers["content-type"] ?? "").split(";", 1)[0].trim().toLowerCase();
    try {
      if (contentType === "application/json" || contentType.endsWith("+json")) req.body = raw ? JSON.parse(raw) : {};
      else if (contentType === "application/x-www-form-urlencoded") req.body = Object.fromEntries(new URLSearchParams(raw));
      else req.body = {};
      next();
    } catch {
      res.status(400).json({ error: "Invalid request body" });
    }
  });
}

export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(securityHeaders);
  app.use(parseRequestBody);
  app.use("/api/admin/stats", rateLimit(60_000, 10));
  registerAdminStatsRoutes(app);
  app.get("/robots.txt", (req, res) => {
    const base = getRuntimeValue("SITE_URL").replace(/\/+$/, "") || `${req.protocol}://${req.get("host")}`;
    res.type("text/plain").send(`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
  });
  app.get("/sitemap.xml", (req, res) => {
    const base = getRuntimeValue("SITE_URL").replace(/\/+$/, "") || `${req.protocol}://${req.get("host")}`;
    res.type("application/xml").send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${base}/</loc></url>\n  <url><loc>${base}/azkar</loc></url>\n  <url><loc>${base}/hadith</loc></url>\n  <url><loc>${base}/prayer</loc></url>\n  <url><loc>${base}/about</loc></url>\n  <url><loc>${base}/privacy</loc></url>\n</urlset>\n`
    );
  });
  app.get("/healthz", (_req, res) => res.status(200).json({ ok: true }));
  app.use("/api/oauth", rateLimit(60_000, 20));
  app.use(/^\/api\/trpc\/push\./, rateLimit(60_000, 12));
  registerOAuthRoutes(app);
  app.use("/api/trpc", rateLimit(60_000, 600), createExpressMiddleware({
    router: appRouter,
    createContext,
    responseMeta({ paths, type, errors }) {
      const publicReads = ["azkar.list", "azkar.getById"];
      const cacheable = type === "query" && errors.length === 0 && !!paths?.length && paths.every(path => publicReads.includes(path));
      return cacheable ? { headers: { "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300" } } : {};
    },
  }));
  return app;
}

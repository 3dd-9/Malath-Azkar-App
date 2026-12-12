import { createHmac, timingSafeEqual } from "node:crypto";
import type { Express, Request } from "express";
import { getRuntimeValue } from "./_core/runtimeEnv";

export const ADMIN_STATS_COOKIE = "malath_admin_stats";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

function configuredPassword() {
  return getRuntimeValue("ADMIN_STATS_PASSWORD");
}

function readCookie(header: string | undefined, name: string) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    const value = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return null;
    }
  }
  return null;
}

function signExpiry(expiry: string, password: string) {
  return createHmac("sha256", password).update(`malath-admin-stats:${expiry}`).digest();
}

export function passwordsMatch(submitted: string) {
  const password = configuredPassword();
  if (!password) return false;
  const expected = createHmac("sha256", "malath-password-check").update(password).digest();
  const actual = createHmac("sha256", "malath-password-check").update(submitted).digest();
  return timingSafeEqual(expected, actual);
}

export function createAdminStatsSessionToken(now = Date.now()) {
  const password = configuredPassword();
  if (!password) return null;
  const expiry = String(Math.floor(now / 1000) + SESSION_TTL_SECONDS);
  const signature = signExpiry(expiry, password).toString("base64url");
  return `${expiry}.${signature}`;
}

export function hasAdminStatsSession(cookieHeader: string | undefined, now = Date.now()) {
  const password = configuredPassword();
  if (!password) return false;
  const token = readCookie(cookieHeader, ADMIN_STATS_COOKIE);
  if (!token) return false;
  const separator = token.lastIndexOf(".");
  if (separator < 1) return false;

  const expiry = token.slice(0, separator);
  const providedSignature = token.slice(separator + 1);
  if (!/^\d{10,}$/.test(expiry) || !/^[A-Za-z0-9_-]+$/.test(providedSignature)) return false;
  const expirySeconds = Number(expiry);
  const nowSeconds = Math.floor(now / 1000);
  if (expirySeconds <= nowSeconds || expirySeconds > nowSeconds + SESSION_TTL_SECONDS + 60) return false;

  const expectedSignature = signExpiry(expiry, password);
  const actualSignature = Buffer.from(providedSignature, "base64url");
  return actualSignature.length === expectedSignature.length && timingSafeEqual(expectedSignature, actualSignature);
}

function cookieOptions(req: Request) {
  return {
    httpOnly: true,
    secure: req.secure || process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS * 1000,
  };
}

export function registerAdminStatsRoutes(app: Express) {
  app.post("/api/admin/stats/login", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!configuredPassword()) {
      return res.status(503).json({ error: "ADMIN_STATS_PASSWORD غير مضبوط على الخادم" });
    }
    const submitted = req.body?.password;
    if (typeof submitted !== "string" || submitted.length > 512 || !passwordsMatch(submitted)) {
      return res.status(401).json({ error: "كلمة المرور غير صحيحة" });
    }
    const token = createAdminStatsSessionToken();
    if (!token) return res.status(503).json({ error: "تعذر بدء جلسة الإدارة" });
    res.cookie(ADMIN_STATS_COOKIE, token, cookieOptions(req));
    return res.status(200).json({ authenticated: true });
  });

  app.get("/api/admin/stats/session", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ authenticated: hasAdminStatsSession(req.headers.cookie) });
  });

  app.post("/api/admin/stats/logout", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.clearCookie(ADMIN_STATS_COOKIE, cookieOptions(req));
    return res.status(200).json({ authenticated: false });
  });
}

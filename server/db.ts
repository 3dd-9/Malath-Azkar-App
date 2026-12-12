import { and, eq, inArray, sql } from "drizzle-orm";
import { drizzle, type AnyD1Database, type DrizzleD1Database } from "drizzle-orm/d1";
import {
  InsertUser, users, azkar, InsertAzkar, notifications, InsertNotification,
  usageLogs, InsertUsageLog, pushSubscriptions,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

const databaseSchema = { users, azkar, notifications, usageLogs, pushSubscriptions };
type AppDatabase = DrizzleD1Database<typeof databaseSchema>;

let d1Binding: AnyD1Database | null = null;
let _db: AppDatabase | null = null;

/** Installed by the Workers entrypoint before each request or scheduled event. */
export function setD1Database(binding: AnyD1Database) {
  if (binding !== d1Binding) {
    d1Binding = binding;
    _db = drizzle(binding, { schema: databaseSchema });
  }
}

export async function getDb(): Promise<AppDatabase | null> {
  if (_db) return _db;
  if (!d1Binding && process.env.DATABASE_URL) {
    console.warn("[Database] DATABASE_URL MySQL connections are no longer supported; use the D1 binding.");
  }
  return null;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Partial<InsertUser> = { updatedAt: new Date() };
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  } else {
    values.lastSignedIn = new Date();
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }

  await db.insert(users).values(values).onConflictDoUpdate({ target: users.openId, set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

type AzkarRow = typeof azkar.$inferSelect;
const AZKAR_CACHE_TTL_MS = 60_000;
const azkarCache = new Map<string, { at: number; data: AzkarRow[] }>();

export function clearAzkarCache() { azkarCache.clear(); }

export async function getAzkar(category?: string) {
  const db = await getDb();
  if (!db) return [];
  try {
    const key = category ?? "*";
    const hit = azkarCache.get(key);
    if (hit && Date.now() - hit.at < AZKAR_CACHE_TTL_MS) return hit.data;
    const active = eq(azkar.isActive, 1);
    const where = category ? and(active, eq(azkar.category, category)) : active;
    const data = await db.select().from(azkar).where(where).orderBy(azkar.displayOrder);
    azkarCache.set(key, { at: Date.now(), data });
    return data;
  } catch (error) {
    console.error("[Database] Failed to get azkar:", error);
    return [];
  }
}

export async function getAllAzkar() {
  const db = await getDb();
  if (!db) return [];
  try { return await db.select().from(azkar).orderBy(azkar.displayOrder); }
  catch (error) { console.error("[Database] Failed to get all azkar:", error); return []; }
}

export async function getAzkarById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  try {
    const result = await db.select().from(azkar).where(and(eq(azkar.id, id), eq(azkar.isActive, 1))).limit(1);
    return result[0];
  } catch (error) {
    console.error("[Database] Failed to get azkar by ID:", error);
    return undefined;
  }
}

export async function createAzkar(data: InsertAzkar) {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.insert(azkar).values(data).returning({ id: azkar.id });
    clearAzkarCache();
    return result[0];
  } catch (error) {
    console.error("[Database] Failed to create azkar:", error);
    throw error;
  }
}

export async function updateAzkar(id: number, data: Partial<InsertAzkar>) {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.update(azkar).set({ ...data, updatedAt: new Date() }).where(eq(azkar.id, id)).returning({ id: azkar.id });
    clearAzkarCache();
    return result;
  } catch (error) {
    console.error("[Database] Failed to update azkar:", error);
    throw error;
  }
}

export async function deleteAzkar(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.delete(azkar).where(eq(azkar.id, id)).returning({ id: azkar.id });
  clearAzkarCache();
  return result;
}

export async function getUserNotifications(userId: number) {
  const db = await getDb();
  if (!db) return [];
  try { return await db.select().from(notifications).where(eq(notifications.userId, userId)); }
  catch (error) { console.error("[Database] Failed to get notifications:", error); return []; }
}

export async function upsertNotification(data: InsertNotification) {
  const db = await getDb();
  if (!db) return null;
  return db.insert(notifications).values({ ...data, updatedAt: new Date() }).onConflictDoUpdate({
    target: [notifications.userId, notifications.azkarId],
    set: {
      isEnabled: data.isEnabled,
      notificationTime: data.notificationTime,
      notificationDays: data.notificationDays,
      updatedAt: new Date(),
    },
  });
}

export async function logUsage(data: InsertUsageLog) {
  const db = await getDb();
  if (!db) return null;
  try { return await db.insert(usageLogs).values(data); }
  catch (error) { console.error("[Database] Failed to log usage:", error); return null; }
}

export async function bulkCreateAzkar(rows: InsertAzkar[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  for (let i = 0; i < rows.length; i += 20) await db.insert(azkar).values(rows.slice(i, i + 20));
  clearAzkarCache();
  return rows.length;
}

export async function upsertPushSubscription(data: {
  endpointHash: string; endpoint: string; timezone: string; morningTime: string | null;
  eveningTime: string | null; sleepTime: string | null; prayers: string | null; prayerLead: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(pushSubscriptions).values({ ...data, updatedAt: new Date() }).onConflictDoUpdate({
    target: pushSubscriptions.endpointHash,
    set: {
      timezone: data.timezone, morningTime: data.morningTime, eveningTime: data.eveningTime,
      sleepTime: data.sleepTime, prayers: data.prayers, prayerLead: data.prayerLead, updatedAt: new Date(),
    },
  });
}

export async function deletePushSubscription(endpointHash: string) {
  const db = await getDb();
  if (!db) return;
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpointHash, endpointHash));
}

export async function getPublicStats() {
  const db = await getDb();
  const empty = { totalAzkar: 0, activeAzkar: 0, subscribers: 0, visitsToday: 0, visitsTotal: 0, daily: [] as { day: string; visits: number }[], categories: [] as { name: string; value: number }[] };
  if (!db) return empty;

  const totals = await db.all<{ total: number; active: number }>(sql`
    SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN isActive = 1 THEN 1 ELSE 0 END), 0) AS active FROM azkar
  `);
  const subs = await db.all<{ c: number }>(sql`SELECT COUNT(*) AS c FROM pushSubscriptions`);
  const visitTotals = await db.all<{ total: number; today: number }>(sql`
    SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN date(createdAt / 1000, 'unixepoch') = date('now') THEN 1 ELSE 0 END), 0) AS today
    FROM usageLogs WHERE action = 'visit'
  `);
  const daily = await db.all<{ day: string; visits: number }>(sql`
    SELECT date(createdAt / 1000, 'unixepoch') AS day, COUNT(*) AS visits
    FROM usageLogs
    WHERE action = 'visit' AND createdAt >= (unixepoch('now', '-13 days') * 1000)
    GROUP BY date(createdAt / 1000, 'unixepoch') ORDER BY day
  `);
  const categories = await db.all<{ name: string; value: number }>(sql`
    SELECT arabicCategory AS name, COUNT(*) AS value FROM azkar WHERE isActive = 1 GROUP BY arabicCategory
  `);
  return {
    totalAzkar: Number(totals[0]?.total ?? 0),
    activeAzkar: Number(totals[0]?.active ?? 0),
    subscribers: Number(subs[0]?.c ?? 0),
    visitsToday: Number(visitTotals[0]?.today ?? 0),
    visitsTotal: Number(visitTotals[0]?.total ?? 0),
    daily: daily.map(row => ({ day: String(row.day), visits: Number(row.visits) })),
    categories: categories.map(row => ({ name: row.name, value: Number(row.value) })),
  };
}

export async function removeExpiredPushSubscriptions(ids: number[]) {
  const db = await getDb();
  if (!db || ids.length === 0) return;
  await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, ids));
}

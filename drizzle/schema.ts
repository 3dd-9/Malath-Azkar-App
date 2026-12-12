import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const createdAt = () => integer("createdAt", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`);
const updatedAt = () => integer("updatedAt", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`);
const nullableTimestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  openId: text("openId").notNull().unique(),
  name: text("name"),
  email: text("email"),
  loginMethod: text("loginMethod"),
  role: text("role", { enum: ["user", "admin"] }).notNull().default("user"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  lastSignedIn: integer("lastSignedIn", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
});
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const azkar = sqliteTable("azkar", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull(),
  arabicCategory: text("arabicCategory").notNull(),
  repetitions: integer("repetitions").notNull().default(1),
  hasNotification: integer("hasNotification").notNull().default(0),
  notificationTime: text("notificationTime"),
  notificationDays: text("notificationDays").default("0,1,2,3,4,5,6"),
  source: text("source"),
  benefits: text("benefits"),
  displayOrder: integer("displayOrder").notNull().default(0),
  isActive: integer("isActive").notNull().default(1),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});
export type Azkar = typeof azkar.$inferSelect;
export type InsertAzkar = typeof azkar.$inferInsert;

export const notifications = sqliteTable("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  azkarId: integer("azkarId").notNull(),
  userId: integer("userId").notNull(),
  isEnabled: integer("isEnabled").notNull().default(1),
  notificationTime: text("notificationTime").notNull(),
  notificationDays: text("notificationDays").notNull(),
  lastSentAt: nullableTimestamp("lastSentAt"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, table => [uniqueIndex("notifications_user_azkar_unique").on(table.userId, table.azkarId)]);
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

export const usageLogs = sqliteTable("usageLogs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId"),
  azkarId: integer("azkarId"),
  action: text("action").notNull(),
  deviceInfo: text("deviceInfo"),
  createdAt: createdAt(),
});
export type UsageLog = typeof usageLogs.$inferSelect;
export type InsertUsageLog = typeof usageLogs.$inferInsert;

export const pushSubscriptions = sqliteTable("pushSubscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  endpointHash: text("endpointHash").notNull().unique(),
  endpoint: text("endpoint").notNull(),
  timezone: text("timezone").notNull(),
  morningTime: text("morningTime"),
  eveningTime: text("eveningTime"),
  sleepTime: text("sleepTime"),
  sentMorning: text("sentMorning"),
  sentEvening: text("sentEvening"),
  sentSleep: text("sentSleep"),
  claimToken: text("claimToken"),
  prayers: text("prayers"),
  fajrVariant: integer("fajrVariant").notNull().default(2),
  prayerLead: integer("prayerLead").notNull().default(0),
  lastPrayerKey: text("lastPrayerKey"),
  prayerClaimToken: text("prayerClaimToken"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, table => [
  index("push_morning_idx").on(table.timezone, table.morningTime),
  index("push_evening_idx").on(table.timezone, table.eveningTime),
  index("push_sleep_idx").on(table.timezone, table.sleepTime),
  index("push_prayer_idx").on(table.prayerLead, table.fajrVariant),
]);
export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;

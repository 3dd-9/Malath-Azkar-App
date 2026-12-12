import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminStatsProcedure, publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { PRAYERS } from "@shared/prayer";
import { ENV } from "./_core/env";
import { hashEndpoint, invalidateTimeZoneCache, isAllowedEndpoint, isValidTimeZone, pushConfigured } from "./push";
import { deletePushSubscription, getPublicStats, getAzkar, getAzkarById, logUsage, upsertPushSubscription } from "./db";

const prayerKeys = PRAYERS.map(prayer => prayer.key) as [string, ...string[]];
const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  azkar: router({
    list: publicProcedure.input(z.object({ category: z.string().max(50).optional() }).optional()).query(({ input }) => getAzkar(input?.category)),
    getById: publicProcedure.input(z.object({ id: z.number().int().positive() })).query(({ input }) => getAzkarById(input.id)),
  }),
  statistics: router({
    summary: adminStatsProcedure.query(() => getPublicStats()),
  }),
  push: router({
    config: publicProcedure.query(() => ({ publicKey: pushConfigured() ? ENV.vapidPublicKey : null })),
    subscribe: publicProcedure.input(z.object({ endpoint: z.string().url().max(600), timezone: z.string().max(64), morningTime: timeOfDay.nullable(), eveningTime: timeOfDay.nullable(), sleepTime: timeOfDay.nullable(), prayers: z.array(z.enum(prayerKeys)).max(7).default([]), prayerLead: z.union([z.literal(0), z.literal(5), z.literal(10), z.literal(15), z.literal(30)]).default(0) })).mutation(async ({ input }) => {
      if (!pushConfigured()) throw new Error("Reminders are not available");
      if (!isAllowedEndpoint(input.endpoint)) throw new Error("Invalid endpoint");
      if (!isValidTimeZone(input.timezone)) throw new Error("Invalid time zone");
      await upsertPushSubscription({ endpointHash: hashEndpoint(input.endpoint), endpoint: input.endpoint, timezone: input.timezone, morningTime: input.morningTime, eveningTime: input.eveningTime, sleepTime: input.sleepTime, prayers: input.prayers.length ? Array.from(new Set(input.prayers)).join(",") : null, prayerLead: input.prayerLead });
      invalidateTimeZoneCache();
      return { success: true } as const;
    }),
    unsubscribe: publicProcedure.input(z.object({ endpoint: z.string().url().max(600) })).mutation(async ({ input }) => {
      await deletePushSubscription(hashEndpoint(input.endpoint));
      return { success: true } as const;
    }),
  }),
  usage: router({
    log: publicProcedure.input(z.object({ azkarId: z.number().int().positive().optional(), action: z.enum(["visit", "install"]), deviceInfo: z.string().max(200).optional() })).mutation(({ input, ctx }) => logUsage({ userId: ctx.user?.id, azkarId: input.azkarId, action: input.action, deviceInfo: input.deviceInfo })),
  }),
});

export type AppRouter = typeof appRouter;

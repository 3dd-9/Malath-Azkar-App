import { describe, expect, it, vi } from "vitest";

vi.mock("./db", async importOriginal => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    getPublicStats: vi.fn().mockResolvedValue({
      totalAzkar: 39,
      activeAzkar: 39,
      subscribers: 2,
      visitsToday: 3,
      visitsTotal: 12,
      daily: [{ day: "2026-12-07", visits: 3 }],
      categories: [{ name: "أذكار الصباح", value: 10 }],
    }),
  };
});

import { appRouter } from "./routers";
import { createAdminStatsSessionToken } from "./adminStatsAuth";
import type { TrpcContext } from "./_core/context";

function context(cookie?: string) {
  return {
    user: null,
    req: { headers: { cookie } } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  } satisfies TrpcContext;
}

describe("statistics.summary", () => {
  it("rejects unauthenticated visitors", async () => {
    await expect(appRouter.createCaller(context()).statistics.summary()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("returns the summary only for a valid admin session", async () => {
    const previousPassword = process.env.ADMIN_STATS_PASSWORD;
    process.env.ADMIN_STATS_PASSWORD = "test-only-long-admin-password";
    try {
      const token = createAdminStatsSessionToken();
      expect(token).toBeTruthy();
      const result = await appRouter.createCaller(context(`malath_admin_stats=${token}`)).statistics.summary();
      expect(result).toMatchObject({ totalAzkar: 39, activeAzkar: 39, subscribers: 2, visitsToday: 3, visitsTotal: 12 });
      expect(result.daily[0]).toEqual({ day: "2026-12-07", visits: 3 });
      expect(result.categories[0]).toEqual({ name: "أذكار الصباح", value: 10 });
    } finally {
      if (previousPassword === undefined) delete process.env.ADMIN_STATS_PASSWORD;
      else process.env.ADMIN_STATS_PASSWORD = previousPassword;
    }
  });
});

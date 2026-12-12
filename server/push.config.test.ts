import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { isAllowedEndpoint, isValidTimeZone, pushConfigured } from "./push";
import type { TrpcContext } from "./_core/context";

const publicContext = {
  user: null,
  req: {} as TrpcContext["req"],
  res: {} as TrpcContext["res"],
} satisfies TrpcContext;

describe("Web Push safety gates", () => {
  it("exposes an explicit disabled config when VAPID is not configured", async () => {
    const result = await appRouter.createCaller(publicContext).push.config();
    expect(result).toHaveProperty("publicKey");
    if (!pushConfigured()) expect(result.publicKey).toBeNull();
  });

  it("rejects arbitrary push endpoints and accepts valid time zones", () => {
    expect(isAllowedEndpoint("http://127.0.0.1/push")).toBe(false);
    expect(isAllowedEndpoint("https://example.com/push")).toBe(false);
    expect(isValidTimeZone("Asia/Riyadh")).toBe(true);
    expect(isValidTimeZone("Not/A-Timezone")).toBe(false);
  });
});

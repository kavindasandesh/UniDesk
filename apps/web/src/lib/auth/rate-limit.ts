import { and, count, eq, gte, lt } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@unidesk/db";
import { rateLimits } from "@unidesk/db/schema";

export interface RateLimitOptions {
  key: string;
  max: number;
  windowMs: number;
  now?: Date;
}

/**
 * Sliding-window rate limiter backed by PostgreSQL so limits persist across
 * serverless invocations. Returns true if the request is allowed, false if exceeded.
 */
export async function checkPostgresRateLimit({
  key,
  max,
  windowMs,
  now = new Date(),
}: RateLimitOptions): Promise<boolean> {
  if (!process.env.DATABASE_URL) {
    return true;
  }

  const windowStart = new Date(now.getTime() - windowMs);

  return db.transaction(async (tx) => {
    await tx
      .delete(rateLimits)
      .where(and(eq(rateLimits.key, key), lt(rateLimits.createdAt, windowStart)));

    const [row] = await tx
      .select({ total: count() })
      .from(rateLimits)
      .where(and(eq(rateLimits.key, key), gte(rateLimits.createdAt, windowStart)));

    if ((row?.total ?? 0) >= max) {
      return false;
    }

    await tx.insert(rateLimits).values({ key, createdAt: now });
    return true;
  });
}

export async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const cfIp = hdrs.get("cf-connecting-ip");
  if (cfIp) {
    return cfIp.trim();
  }
  const netlifyIp = hdrs.get("x-nf-client-connection-ip");
  if (netlifyIp) {
    return netlifyIp.trim();
  }
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return hdrs.get("x-real-ip")?.trim() || "unknown";
}

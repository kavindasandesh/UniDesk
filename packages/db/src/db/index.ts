import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pool: Pool | undefined;
};

const isCloudflareWorkers =
  typeof navigator !== "undefined" &&
  navigator.userAgent === "Cloudflare-Workers";

function getPool(): Pool {
  if (!isCloudflareWorkers && globalForDb.pool) {
    return globalForDb.pool;
  }
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }
  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");
  const pool = new Pool({
    connectionString,
    max: isCloudflareWorkers ? 1 : undefined,
    idleTimeoutMillis: isCloudflareWorkers ? 100 : undefined,
    ssl:
      process.env.NODE_ENV === "production" && !isLocal
        ? { rejectUnauthorized: true }
        : undefined,
  });
  if (!isCloudflareWorkers && process.env.NODE_ENV !== "production") {
    globalForDb.pool = pool;
  }
  return pool;
}

type DbInstance = ReturnType<typeof drizzle<typeof schema>>;

let dbInstance: DbInstance | undefined;

function getDb(): DbInstance {
  if (isCloudflareWorkers) {
    return drizzle({ client: getPool(), schema });
  }
  if (!dbInstance) {
    dbInstance = drizzle({ client: getPool(), schema });
  }
  return dbInstance;
}

export const db: DbInstance = new Proxy({} as DbInstance, {
  get(_target, prop) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

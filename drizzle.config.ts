import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./packages/db/src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://unidesk:unidesk_dev@localhost:5432/unidesk",
  },
});

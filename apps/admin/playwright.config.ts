import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.ADMIN_PORT ?? 3001);
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  globalTimeout: 180_000,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  use: {
    baseURL: BASE_URL,
    colorScheme: "dark",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: "chromium" },
    },
  ],
  webServer: {
    command: `pnpm exec next start --hostname 127.0.0.1 --port ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    stdout: "ignore",
    stderr: "ignore",
    timeout: 120_000,
    env: {
      DATABASE_URL:
        process.env.DATABASE_URL ??
        "postgresql://unidesk:unidesk_dev@localhost:5432/unidesk",
      ADMIN_ENCRYPTION_KEY:
        process.env.ADMIN_ENCRYPTION_KEY ??
        "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
      ADMIN_APP_URL: BASE_URL,
    },
  },
});

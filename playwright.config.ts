import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "webkit", use: devices["Desktop Safari"] },
  ],
  webServer: {
    command: `bun run build && bun run start --port ${port}`,
    env: {
      INSTAGRAM_PROFILE_PROVIDER: "mock",
      NEXT_PUBLIC_SITE_URL: baseURL,
      RATE_LIMIT_IP_HEADER: "x-test-client-ip",
    },
    url: baseURL,
    timeout: 120_000,
  },
});

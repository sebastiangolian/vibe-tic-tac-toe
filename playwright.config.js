import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
const isCI = Boolean(process.env.CI);

// Real-browser end-to-end tests. They complement the Vitest/jsdom unit tests in tests/ and use
// the *.e2e.js suffix, so Vitest (which picks up *.test.js and *.spec.js) never runs them.
export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.js",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: 0,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: "en-US",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `node e2e/static-server.js ${PORT}`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: !isCI,
  },
});

import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 90_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: "http://127.0.0.1:8795",
    browserName: "chromium",
    channel: process.env.COURTYARD_BROWSER || undefined,
    launchOptions: {
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    },
  },
  webServer: {
    command:
      "node node_modules/wrangler/bin/wrangler.js dev --local -c local.json --port 8795 --show-interactive-dev-session=false",
    url: "http://127.0.0.1:8795/count",
    reuseExistingServer: false,
    env: { WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true" },
  },
});

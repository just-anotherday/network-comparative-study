import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/browser",
  use: {
    baseURL: "http://127.0.0.1:48173/network-comparative-study/",
    channel: process.env.BROWSER_CHANNEL || undefined,
  },
  webServer: {
    command: "npm run preview -- --port 48173 --strictPort",
    url: "http://127.0.0.1:48173/network-comparative-study/",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 960 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 } } },
  ],
});

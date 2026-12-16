// Reference screens of the workspace, built from fixture data (BH_DATA=fixtures), at desktop and iPhone 14
// size. The committed images in tests/screens/__screenshots__ are the visual regression fixtures.
import { defineConfig, devices } from "@playwright/test";

const chrome = process.env.BH_CHROME_PATH ? { launchOptions: { executablePath: process.env.BH_CHROME_PATH } } : {};

export default defineConfig({
  testDir: "tests/screens",
  snapshotPathTemplate: "tests/screens/__screenshots__/{projectName}/{arg}{ext}",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, threshold: 0.2, animations: "disabled", caret: "hide" } },
  use: { baseURL: "http://127.0.0.1:4173/", ...chrome },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } },
    {
      name: "iphone-14",
      use: {
        browserName: "chromium",
        viewport: devices["iPhone 14"].viewport,
        deviceScaleFactor: devices["iPhone 14"].deviceScaleFactor,
        isMobile: true,
        hasTouch: true,
        userAgent: devices["iPhone 14"].userAgent,
      },
    },
  ],
  webServer: {
    command: "npm run -s preview:reference -w @kalikeefbiz/bh-workspace-app",
    url: "http://127.0.0.1:4173/",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});

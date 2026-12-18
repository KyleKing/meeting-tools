import { defineConfig } from "@playwright/test"

export default defineConfig({
  testDir: "tests",
  webServer: {
    command: "python3 -m http.server 4173",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:4173" },
})

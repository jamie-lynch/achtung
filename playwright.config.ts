import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";

const port = 8099;
const demoPort = 8097;

export default defineConfig({
  testDir: "e2e",
  projects: [
    {
      name: "app",
      testMatch: "everything.e2e.ts",
      use: { baseURL: `http://127.0.0.1:${port}` },
    },
    {
      name: "demo",
      testMatch: "demo.e2e.ts",
      use: { baseURL: `http://127.0.0.1:${demoPort}` },
    },
  ],
  webServer: [{
    command: "npm run build && npm start",
    url: `http://127.0.0.1:${port}/healthz`,
    env: {
      PORT: String(port),
      ACHTUNG_DATA: mkdtempSync(join(tmpdir(), "achtung-")),
      ACHTUNG_RATE_LIMIT: "1000",
    },
  }, {
    command: `npm run build:demo && npx vite preview --config vite.demo.config.ts --host 127.0.0.1 --port ${demoPort} --strictPort`,
    url: `http://127.0.0.1:${demoPort}/`,
  }],
});

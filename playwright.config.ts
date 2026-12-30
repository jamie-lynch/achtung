import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";

const port = 8099;

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    command: "npm run build && npm start",
    url: `http://127.0.0.1:${port}/healthz`,
    env: {
      PORT: String(port),
      ACHTUNG_DATA: mkdtempSync(join(tmpdir(), "achtung-")),
      ACHTUNG_RATE_LIMIT: "1000",
    },
  },
});

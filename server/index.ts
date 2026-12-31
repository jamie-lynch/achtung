import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildApp } from "./app.ts";
import { parseLineup } from "../room/effects/index.ts";
import { Store } from "./store.ts";

const env = process.env;
const dataDir = env.ACHTUNG_DATA ?? "data";
mkdirSync(dataDir, { recursive: true });

const app = await buildApp({
  store: new Store(join(dataDir, "achtung.db")),
  webRoot: resolve(import.meta.dirname, "../dist"),
  lineup: parseLineup(env.ACHTUNG_EFFECTS ?? ""),
  rateLimit: Number(env.ACHTUNG_RATE_LIMIT) || 8,
  logger: true,
});

for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.once(signal, () => void app.close().then(() => process.exit(0)));

await app.listen({ host: "0.0.0.0", port: Number(env.PORT) || 8080 });

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The demo is only static files. Relative addresses let the same build work at
// the top of a domain or under a path, as on jamie-lynch.github.io/achtung.
export default defineConfig({
  root: "demo",
  base: "./",
  publicDir: "../web/public",
  plugins: [react()],
  build: { outDir: "../dist-demo", emptyOutDir: true },
});

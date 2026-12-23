import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.int.test.ts"],
    fileParallelism: false, // semua file integrasi berbagi satu database
    testTimeout: 30_000,
    setupFiles: ["tests/integration/setup.ts"],
  },
});
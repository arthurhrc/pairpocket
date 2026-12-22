import path from "node:path";
import { defineConfig } from "vitest/config";

// Os testes de integração apagam dados: só rodam em um banco indicado de propósito.
const testDatabase = process.env.TEST_DATABASE_URL;

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    testTimeout: 30_000,
    // Os arquivos de integração dividem o mesmo banco.
    fileParallelism: false,
    env: testDatabase ? { DATABASE_URL: testDatabase, DIRECT_URL: testDatabase } : {},
  },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
});

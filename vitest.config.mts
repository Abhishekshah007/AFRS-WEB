import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

/** Test files that start Payload against the local test database. */
const databaseTests = ['tests/int/api.int.spec.ts', 'tests/int/inquiry-reply.int.spec.ts']

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'src'),
      '@payload-config': path.resolve(rootDir, 'src/payload.config.ts'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    hookTimeout: 120_000,
    testTimeout: 30_000,
    projects: [
      {
        extends: true,
        test: { name: 'unit', include: ['tests/int/**/*.int.spec.ts'], exclude: databaseTests },
      },
      {
        extends: true,
        // One at a time: each file updates the tables of the shared test database first.
        test: { name: 'database', include: databaseTests, fileParallelism: false },
      },
    ],
  },
})

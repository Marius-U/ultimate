import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globalSetup: ['test/sweep-temp.ts', 'test/whole-suite-lock.ts', 'test/e2e/prebuilt-web.ts'],
    setupFiles: ['test/setup.ts'],
    include: ['test/e2e/**/*.test.ts', 'extensions/*/test/e2e/**/*.test.ts'],
    testTimeout: 60_000,
    // Our side's flake fix, kept through this merge: hooks boot a server, which under a loaded multi-worker
    // run takes as long as the tests; the 10 s default made bash-interrupt's beforeAll fail there and its
    // afterAll then failed on the missing server. Upstream carries hookTimeout 60_000 too (v2 history).
    hookTimeout: 60_000,
    maxWorkers: 8,
    // Like vite.config.ts: under an agent Vitest's minimal reporter is silent for passing files.
    reporters: ['default'],
  },
})

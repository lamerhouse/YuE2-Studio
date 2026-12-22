import { defineConfig } from 'vitest/config';
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify('test') },
  // The first test of a file pays the dynamic imports of whole panels; on a busy machine during the
  // release build that alone passes the 5 s default, so timeouts only catch real hangs here.
  test: { environment: 'happy-dom', globals: true, include: ['**/*.test.ts', '**/*.test.tsx'], passWithNoTests: true, testTimeout: 30_000 },
});

import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // Unit tests only. Browser tests (Playwright) live under e2e/ and run separately.
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
    // jsdom gives tests a DOM and localStorage. Files that need plain Node say so in a
    // `// @vitest-environment node` comment at the top.
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
  },
})

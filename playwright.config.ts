import { defineConfig, devices } from '@playwright/test'

// Screenshot run settings. The PR workflow runs this config twice: once against the
// PR's build and once against the base branch's build, writing to different folders.
const port = Number(process.env.SCREENSHOT_PORT ?? 4173)
const dist = process.env.SCREENSHOT_DIST ?? 'dist'

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
  },
  // Desktop only: Vim Mini Golf needs a physical keyboard, so phone layouts aren't a target.
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
  // Serves an already-built app (run `npm run build` first), so screenshots show the
  // production bundle rather than the dev server.
  webServer: {
    command: `npx vite preview --outDir ${dist} --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
})

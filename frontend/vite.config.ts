/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      allowedHosts: true,
      // Forward API calls to the FastAPI backend during local development.
      proxy: {
        '/api': {
          target: env.VITE_DEV_API_PROXY_TARGET || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
        '/sitemap.xml': {
          target: env.VITE_DEV_API_PROXY_TARGET || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
        '/robots.txt': {
          target: env.VITE_DEV_API_PROXY_TARGET || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 4173,
      strictPort: true,
      allowedHosts: true,
      proxy: {
        '/api': {
          target: env.VITE_DEV_API_PROXY_TARGET || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
        '/sitemap.xml': {
          target: env.VITE_DEV_API_PROXY_TARGET || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
        '/robots.txt': {
          target: env.VITE_DEV_API_PROXY_TARGET || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
    },
    build: {
      sourcemap: true,
    },
    test: {
      environment: 'jsdom',
      // Browser tests (e2e/) run with Playwright: `npm run test:e2e`.
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['./src/test/setup.ts'],
      // One real API (backend/e2e_server.py) per worker for the tests that change data.
      globalSetup: ['./scripts/testApiServers.ts'],
      maxWorkers: 4,
      css: false,
      restoreMocks: true,
      // Route-level tests render the whole app and load lazy pages; the first one in each file
      // pays for transforming MUI on a cold worker, which exceeds 5 s on slower Windows machines.
      testTimeout: 40_000,
    },
  }
})

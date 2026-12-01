/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Served from https://tangtaidvlp.github.io/milos.github.io/, so asset URLs
  // must be prefixed with the repo name rather than the domain root.
  base: '/',
  plugins: [react()],
  server: {
    // Dev only: listen on the LAN so phones on the same Wi-Fi can open http://<this-mac-ip>:5173.
    host: true,
    // Same-origin API calls: the dev server forwards /api to the local backend, so no CORS or cookie
    // changes are needed for LAN devices.
    // The browser sees these calls as same-origin, so drop its Origin header: otherwise the backend's CORS
    // check rejects a LAN origin (http://<ip>:5173) with 403.
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
      },
    },
  },
  test: {
    // Logic tests (*.test.ts) run in Node; component tests (*.test.tsx) opt into jsdom
    // per file with `// @vitest-environment jsdom`. Playwright specs live in e2e/ (pnpm test:e2e).
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['e2e/**', 'node_modules/**'],
    setupFiles: ['src/test/setupDom.ts'],
  },
})

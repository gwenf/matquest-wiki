/// <reference types="vitest" />
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

/**
 * GitHub Pages serves the web build from a project subpath. Only
 * `npm run build:pages` sets GITHUB_PAGES; every other build — including the one
 * Capacitor syncs into ios/ and android/ — stays at '/'.
 *
 * Moving to a custom domain later: set this to '/' (or drop the variable) and
 * update PAGES_BASE in scripts/preview-pages.mjs to match.
 */
const PAGES_BASE = '/matquest-wiki/'

export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? PAGES_BASE : '/',
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/**/*.spec.ts'],
    setupFiles: ['tests/setup.ts'],
  },
})

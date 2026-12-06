#!/usr/bin/env node
/**
 * The GitHub Pages build: `npm run build:pages`.
 *
 *   1. Runs the normal build (typecheck + vite build) with GITHUB_PAGES=true,
 *      which vite.config.ts turns into the project base path.
 *   2. Copies dist/index.html to dist/404.html. Pages has no rewrite rules, so
 *      a deep link like /matquest-wiki/tabs/map?route=... is "not found" as far
 *      as it is concerned; it serves 404.html, which is the app, and the router
 *      takes over with the URL intact.
 *   3. Writes dist/.nojekyll so Pages serves the files as built.
 *
 * Plain Node so it behaves the same on macOS and on the Linux runner.
 */
import { spawnSync } from 'node:child_process'
import { copyFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')

const build = spawnSync('npm', ['run', 'build'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, GITHUB_PAGES: 'true' },
  shell: process.platform === 'win32',
})
if (build.status !== 0) process.exit(build.status ?? 1)

copyFileSync(join(dist, 'index.html'), join(dist, '404.html'))
writeFileSync(join(dist, '.nojekyll'), '')
console.log('dist/404.html and dist/.nojekyll written — ready for GitHub Pages')

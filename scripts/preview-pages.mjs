#!/usr/bin/env node
/**
 * Serves dist/ the way GitHub Pages does: `npm run preview:pages`.
 *
 * `vite preview` falls back to index.html for any unknown path, which would
 * hide exactly the thing worth checking. This serves real files under the base
 * path and answers everything else with 404.html and a 404 status, as Pages
 * does. No dependencies.
 *
 *   PORT=4174 npm run preview:pages
 */
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Keep in step with PAGES_BASE in vite.config.ts. */
const PAGES_BASE = '/matquest-wiki/'
const PORT = Number(process.env.PORT ?? 4173)

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

if (!existsSync(join(dist, '404.html'))) {
  console.error('dist/404.html is missing — run `npm run build:pages` first.')
  process.exit(1)
}
if (!readFileSync(join(dist, 'index.html'), 'utf8').includes(`"${PAGES_BASE}assets/`)) {
  console.error(`dist was not built for ${PAGES_BASE} — run \`npm run build:pages\` first.`)
  process.exit(1)
}

/** The file a URL path maps to, or null when Pages would call it not found. */
function resolve(pathname) {
  if (pathname === PAGES_BASE.slice(0, -1)) return { redirect: PAGES_BASE }
  if (!pathname.startsWith(PAGES_BASE)) return null
  const rel = normalize(pathname.slice(PAGES_BASE.length))
  if (rel.startsWith('..')) return null
  let file = join(dist, rel)
  if (!file.startsWith(dist + sep) && file !== dist) return null
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  return existsSync(file) && statSync(file).isFile() ? { file } : null
}

createServer((req, res) => {
  let pathname = '/'
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)
  } catch {
    // A malformed escape is simply not found.
  }
  const hit = resolve(pathname)
  if (hit?.redirect) return res.writeHead(301, { location: hit.redirect }).end()
  const file = hit?.file ?? join(dist, '404.html')
  res.writeHead(hit ? 200 : 404, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  res.end(readFileSync(file))
}).listen(PORT, () => {
  console.log(`Serving dist like GitHub Pages at http://localhost:${PORT}${PAGES_BASE}`)
})

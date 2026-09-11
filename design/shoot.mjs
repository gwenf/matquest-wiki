/**
 * Drives the real web build with Playwright and captures every screen in both
 * modes. Nothing here is a mockup — the pixels come from the app running
 * against the bundled content.
 *
 *   npm run design:screens   -> design/screens/   (review set, 393x852 @2)
 *   npm run store:screens    -> design/store/screenshots/ (App Store + Play sizes)
 *
 * Assumes `npm run build` has already run; `npm run design:screens` chains it.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { chromium, devices } from 'playwright'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const PORT = 4178
const BASE = `http://localhost:${PORT}`

const MODE = process.argv[2] === 'store' ? 'store' : 'review'

/**
 * @capacitor/preferences on web is localStorage with a group prefix. Seeding it
 * before the app boots is what lets us screenshot populated states — favorites,
 * routines, a forced theme — without scripting the UI for each one.
 */
const PREFIX = 'CapacitorStorage.'
const envelope = (data) => JSON.stringify({ v: 1, data })

const SEED_POPULATED = {
  'matnotes.favorites': envelope({
    moves: ['triangle-choke', 'armbar-from-guard', 'knee-shield-half-guard', 'shrimp-escape', 'berimbolo'],
    drills: ['drill-triangle-entry-reps', 'drill-guard-retention-flow'],
  }),
  'matnotes.routines': envelope([
    {
      id: 'r-tuesday',
      name: 'Tuesday guard work',
      drillIds: ['drill-guard-retention-flow', 'drill-triangle-entry-reps', 'drill-armbar-triangle-omoplata'],
      createdAt: 1757000000000,
      updatedAt: 1757600000000,
    },
    {
      id: 'r-takedowns',
      name: 'Takedown warm-up',
      drillIds: ['drill-penetration-step-solo', 'drill-sprawl-sprint'],
      createdAt: 1756000000000,
      updatedAt: 1756100000000,
    },
    { id: 'r-comp', name: 'Comp prep — no-gi', drillIds: [], createdAt: 1755000000000, updatedAt: 1755000000000 },
  ]),
}

const SEED_EMPTY = {
  'matnotes.favorites': envelope({ moves: [], drills: [] }),
  'matnotes.routines': envelope([]),
}

/**
 * Each screen: where to go, what state to seed, and what to do once it loads.
 * `wait` runs in the page; `act` runs in Node with the page handle.
 */
const SCREENS = [
  { id: '01-search-browse', path: '/tabs/search', seed: SEED_POPULATED,
    note: 'Default browse — no query, whole library name-sorted' },

  { id: '02-search-results', path: '/tabs/search', seed: SEED_POPULATED,
    note: 'Live query',
    act: async (p) => { await type(p, 'triangle') } },

  { id: '03-search-filtered', path: '/tabs/search', seed: SEED_POPULATED,
    note: 'Filters applied, chips shown',
    act: async (p) => {
      await openFilters(p)
      await clickChip(p, 'Submission')
      await clickChip(p, 'Closed guard')
      await clickChip(p, 'Fundamental')
      await p.locator('ion-modal ion-button', { hasText: 'Done' }).first().click()
      await p.waitForTimeout(700)
    } },

  { id: '04-search-filter-sheet', path: '/tabs/search', seed: SEED_POPULATED,
    note: 'Filter sheet open',
    act: async (p) => { await openFilters(p) } },

  { id: '05-search-empty', path: '/tabs/search', seed: SEED_POPULATED,
    note: 'EMPTY STATE — query matches nothing',
    act: async (p) => { await type(p, 'kettlebell') } },

  { id: '06-move-detail', path: '/tabs/search/move/triangle-choke', seed: SEED_POPULATED,
    note: 'Move detail' },

  { id: '07-move-detail-scrolled', path: '/tabs/search/move/triangle-choke', seed: SEED_POPULATED,
    note: 'Move detail, key details and mistakes',
    act: async (p) => { await scroll(p, 620) } },

  { id: '08-drill-detail', path: '/tabs/search/drill/drill-triangle-entry-reps', seed: SEED_POPULATED,
    note: 'Drill detail' },

  { id: '09-move-not-found', path: '/tabs/search/move/does-not-exist', seed: SEED_POPULATED,
    note: 'ERROR STATE — unknown id' },

  { id: '10-routines-list', path: '/tabs/routines', seed: SEED_POPULATED,
    note: 'Routines, including one with no drills yet' },

  { id: '11-routines-empty', path: '/tabs/routines', seed: SEED_EMPTY,
    note: 'EMPTY STATE — no routines' },

  { id: '12-routine-detail', path: '/tabs/routines/r-tuesday', seed: SEED_POPULATED,
    note: 'Routine detail, ordered drills' },

  { id: '13-routine-detail-empty', path: '/tabs/routines/r-comp', seed: SEED_POPULATED,
    note: 'EMPTY STATE — routine with no drills' },

  { id: '14-routine-not-found', path: '/tabs/routines/nope', seed: SEED_POPULATED,
    note: 'ERROR STATE — deleted routine' },

  { id: '15-favorites', path: '/tabs/favorites', seed: SEED_POPULATED,
    note: 'Favorites' },

  { id: '16-favorites-empty', path: '/tabs/favorites', seed: SEED_EMPTY,
    note: 'EMPTY STATE — nothing favorited' },

  { id: '17-favorites-drills-empty', path: '/tabs/favorites', seed: { ...SEED_POPULATED,
      'matnotes.favorites': envelope({ moves: ['triangle-choke', 'armbar-from-guard'], drills: [] }) },
    note: 'EMPTY STATE — moves favorited but no drills',
    act: async (p) => {
      // Ionic consumes `value` as a property, so it is not in the DOM to match on.
      await p.locator('ion-segment-button').nth(1).click()
      await p.waitForTimeout(500)
    } },

  { id: '18-about', path: '/tabs/about', seed: SEED_POPULATED, note: 'About' },

  { id: '19-add-to-routine', path: '/tabs/search/drill/drill-triangle-entry-reps', seed: SEED_POPULATED,
    note: 'Add-to-routine sheet',
    act: async (p) => {
      await p.locator('ion-button', { hasText: 'Add to routine' }).first().click()
      await p.waitForTimeout(900)
    } },

  { id: '20-add-drills', path: '/tabs/routines/r-tuesday', seed: SEED_POPULATED,
    note: 'Add-drills picker',
    act: async (p) => {
      await p.locator('ion-button', { hasText: 'Add drills' }).first().click()
      await p.waitForTimeout(900)
    } },
]

/** The subset that sells the app, at store sizes. */
const STORE_SHOTS = ['02-search-results', '06-move-detail', '08-drill-detail', '12-routine-detail', '15-favorites']

async function type(p, text) {
  const box = p.locator('ion-searchbar input').first()
  await box.click()
  await box.fill(text)
  await p.waitForTimeout(500)
}

/** The filter sheet's trigger is the only end-slot button on the search toolbar. */
async function openFilters(p) {
  await p.locator('ion-header ion-buttons[slot="end"] ion-button').first().click()
  await p.waitForSelector('ion-modal ion-chip', { state: 'visible' })
  await p.waitForTimeout(500)
}

async function clickChip(p, label) {
  await p.locator('ion-modal ion-chip', { hasText: new RegExp(`^${label}$`) }).first().click()
  await p.waitForTimeout(120)
}

async function scroll(p, y) {
  await p.evaluate(async (y) => {
    const c = document.querySelector('ion-content')
    if (c && 'scrollToPoint' in c) await c.scrollToPoint(0, y, 0)
  }, y)
  await p.waitForTimeout(400)
}

function startServer() {
  const proc = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'],
  })
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('preview server did not start')), 20000)
    proc.stdout.on('data', (b) => {
      if (String(b).includes(String(PORT))) { clearTimeout(t); setTimeout(() => resolve(proc), 400) }
    })
    proc.stderr.on('data', (b) => process.stderr.write(b))
  })
}

/** Viewport sets. Store sizes come from Apple's and Google's current specs. */
const VIEWPORTS = MODE === 'store'
  ? [
      // 6.9" iPhone — the size Apple requires if the app runs on iPhone.
      { key: 'ios-6.9', width: 440, height: 956, dsf: 3, out: '1320x2868' },
      // 13" iPad — required if the app runs on iPad.
      { key: 'ipad-13', width: 1024, height: 1366, dsf: 2, out: '2048x2732' },
      // Play Store phone — 1080x1920 is Google's recommended 9:16 minimum.
      { key: 'android-phone', width: 360, height: 640, dsf: 3, out: '1080x1920' },
    ]
  : [{ key: 'phone', width: 393, height: 852, dsf: 2, out: '786x1704' }]

const OUT = MODE === 'store' ? join(here, 'store', 'screenshots') : join(here, 'screens')

async function main() {
  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })

  const server = await startServer()
  const browser = await chromium.launch()
  const manifest = []

  try {
    for (const vp of VIEWPORTS) {
      for (const theme of ['light', 'dark']) {
        const list = MODE === 'store' ? SCREENS.filter((s) => STORE_SHOTS.includes(s.id)) : SCREENS
        // The store only needs one theme; dark is the one that photographs well.
        if (MODE === 'store' && theme === 'light' && vp.key !== 'ios-6.9') continue

        for (const screen of list) {
          const ctx = await browser.newContext({
            ...devices['iPhone 13'],
            viewport: { width: vp.width, height: vp.height },
            deviceScaleFactor: vp.dsf,
            isMobile: true,
            hasTouch: true,
            colorScheme: theme,
            reducedMotion: 'reduce',
          })
          const page = await ctx.newPage()
          // Fail fast: a missing selector should surface, not stall the run.
          page.setDefaultTimeout(8000)

          const seed = { ...screen.seed, 'matnotes.settings': envelope({ theme }) }
          await page.addInitScript(
            ([prefix, seed]) => {
              for (const [k, v] of Object.entries(seed)) localStorage.setItem(prefix + k, v)
            },
            [PREFIX, seed],
          )

          await page.goto(BASE + screen.path, { waitUntil: 'networkidle' })
          await page.waitForTimeout(700)
          if (screen.act) await screen.act(page)
          await page.waitForTimeout(350)

          const name = MODE === 'store'
            ? `${vp.key}-${theme}-${screen.id}.png`
            : `${screen.id}-${theme}.png`
          await page.screenshot({ path: join(OUT, name) })
          manifest.push({ file: name, screen: screen.id, theme, viewport: vp.out, note: screen.note })
          process.stdout.write(`  ${name}\n`)
          await ctx.close()
        }
      }
    }
  } finally {
    await browser.close()
    server.kill()
  }

  // An index so the folder is reviewable on a phone without opening 40 files
  // to work out which one is which.
  const rows = manifest
    .map((m) => `| \`${m.file}\` | ${m.theme} | ${m.viewport} | ${m.note} |`)
    .join('\n')
  writeFileSync(
    join(OUT, 'INDEX.md'),
    `# ${MODE === 'store' ? 'Store screenshots' : 'Screen review set'}\n\n` +
      `Generated by \`npm run ${MODE === 'store' ? 'store:screens' : 'design:screens'}\` from the ` +
      `real web build — every pixel is the running app against the bundled content.\n\n` +
      `| File | Mode | Size | What it shows |\n| --- | --- | --- | --- |\n${rows}\n`,
  )

  console.log(`\n${manifest.length} screenshots -> ${OUT.replace(root + '/', '')}`)
  return manifest
}

main().catch((e) => { console.error(e); process.exit(1) })

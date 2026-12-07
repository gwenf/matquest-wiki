/**
 * The canonical list of every screen and state worth rendering, plus the
 * machinery to get the app into each one.
 *
 * Shared by design/shoot.mjs (captures them) and design/audit-palette.mjs
 * (proves the palette actually won on each of them). One list, so "every
 * screen" means the same thing to both.
 */
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
export const root = join(here, '..')

/**
 * @capacitor/preferences on web is localStorage with a group prefix. Seeding it
 * before the app boots is what lets us reach populated states — favorites,
 * routines, a forced theme — without scripting the UI for each one.
 */
export const PREFIX = 'CapacitorStorage.'
export const envelope = (data) => JSON.stringify({ v: 1, data })

const SEED_POPULATED = {
  'matquest.favorites': envelope({
    moves: ['triangle-choke', 'armbar-from-guard', 'knee-shield-half-guard', 'shrimp-escape', 'berimbolo'],
    drills: ['drill-triangle-entry-reps', 'drill-guard-retention-flow'],
  }),
  'matquest.routines': envelope([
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
  'matquest.mapRoutes': envelope({
    seeded: true,
    routes: [
      {
        id: 'mr-closed-guard',
        name: 'Closed guard A game',
        start: 'standing',
        moveIds: ['guard-pull', 'scissor-sweep', 'armbar-from-mount'],
        createdAt: 1757000000000,
        updatedAt: 1757600000000,
      },
    ],
  }),
}

const SEED_EMPTY = {
  'matquest.favorites': envelope({ moves: [], drills: [] }),
  'matquest.routines': envelope([]),
}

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

/**
 * Each screen: where to go, what state to seed, and what to do once it loads.
 * `surfaces` names the elements whose painted background the palette audit
 * checks against a specific token on that screen.
 */
export const SCREENS = [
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

  { id: '25-move-detail-videos', path: '/tabs/search/move/triangle-choke', seed: SEED_POPULATED,
    note: 'Move detail, Watch on YouTube links',
    act: async (p) => { await scroll(p, 300) } },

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
      'matquest.favorites': envelope({ moves: ['triangle-choke', 'armbar-from-guard'], drills: [] }) },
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

  { id: '21-map', path: '/tabs/map', seed: SEED_POPULATED, note: 'Transit map' },

  { id: '22-map-station', path: '/tabs/map', seed: SEED_POPULATED,
    note: 'Map — station selected, sheet open',
    act: async (p) => {
      await p.locator('[data-station="closed-guard"]').click()
      await p.waitForSelector('ion-modal ion-item', { state: 'visible' })
      await p.waitForTimeout(700)
    } },

  { id: '23-map-planner', path: '/tabs/map', seed: SEED_POPULATED,
    note: 'Map — route planner with a saved route',
    act: async (p) => {
      await p.locator('ion-header ion-buttons[slot="end"] ion-button', { hasText: 'Routes' }).first().click()
      await p.waitForSelector('ion-modal ion-select', { state: 'visible' })
      await p.waitForTimeout(700)
    } },

  { id: '24-map-shared-route', seed: SEED_POPULATED,
    path: '/tabs/map?start=standing&route=guard-pull,scissor-sweep,armbar-from-mount&name=Closed%20guard%20A%20game',
    note: 'Map — a route opened from a shared link',
    act: async (p) => {
      await p.waitForSelector('ion-modal ion-item', { state: 'visible' })
      await p.waitForTimeout(700)
    } },

  { id: '26-map-route-builder', path: '/tabs/map', seed: SEED_POPULATED,
    note: 'Map — building a route by tapping stations',
    act: async (p) => {
      await p.locator('ion-header ion-button', { hasText: 'Build route' }).first().click()
      // Enter works wherever the station sits; a click needs it on screen.
      for (const id of ['standing', 'closed-guard', 'side-control']) {
        await p.locator(`[data-station="${id}"]`).press('Enter')
        await p.waitForTimeout(350)
      }
      await p.waitForSelector('.bar .stops')
      await p.waitForTimeout(500)
    } },
]

/** The subset that sells the app, at store sizes. */
export const STORE_SHOTS = [
  '02-search-results', '06-move-detail', '08-drill-detail', '12-routine-detail', '15-favorites',
]

export function startServer(port) {
  const proc = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'],
  })
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('preview server did not start')), 20000)
    proc.stdout.on('data', (b) => {
      if (String(b).includes(String(port))) { clearTimeout(t); setTimeout(() => resolve(proc), 400) }
    })
    proc.stderr.on('data', (b) => process.stderr.write(b))
  })
}

/** Opens one screen in one theme, already acted on and settled. */
export async function openScreen(browser, screen, theme, base, viewport, devices) {
  const ctx = await browser.newContext({
    ...devices['iPhone 13'],
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: viewport.dsf,
    isMobile: true,
    hasTouch: true,
    colorScheme: theme,
    reducedMotion: 'reduce',
  })
  const page = await ctx.newPage()
  // Fail fast: a missing selector should surface, not stall the run.
  page.setDefaultTimeout(8000)

  const seed = { ...screen.seed, 'matquest.settings': envelope({ theme }) }
  await page.addInitScript(
    ([prefix, seed]) => {
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(prefix + k, v)
    },
    [PREFIX, seed],
  )

  await page.goto(base + screen.path, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  if (screen.act) await screen.act(page)
  await page.waitForTimeout(350)
  return { ctx, page }
}

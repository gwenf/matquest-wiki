/**
 * Proves the palette actually won, on every screen, in both modes, by rendering.
 *
 *   npm run design:audit
 *
 * Why this exists: Ionic's palettes/dark.class.css scopes its declarations to
 * `.ion-palette-dark.ios` and `.ion-palette-dark.md` — two class selectors. A
 * bare `.ion-palette-dark` override loses that cascade silently. Nothing about
 * it fails a build, a type check, or a test; the app simply paints Ionic's
 * stock greys (including pure-black list rows) and looks almost right. The only
 * way to know is to render the thing and look at the pixels.
 *
 * Three layers, because each catches what the one above it cannot:
 *
 *   A. Resolved custom properties. Reads getComputedStyle(<html>) in the live
 *      page and compares against design/tokens.mjs. Catches a lost cascade at
 *      the variable level — the exact failure described above.
 *
 *   B. Painted element colours. Walks the DOM *and every shadow root* and
 *      collects the computed background/text/border colour of everything that
 *      is actually on screen. Fails on any Ionic stock colour that the theme
 *      does not define. Catches component internals that hardcode a colour
 *      instead of reading a variable — which layer A cannot see, because the
 *      variable is set correctly and simply never consulted.
 *
 *   C. Pixel histogram of the rendered bitmap. Every colour covering a
 *      meaningful share of the screen must be a theme colour or a blend of two
 *      of them. Catches compositing, translucency and anything painted outside
 *      the element tree — which neither layer above can see.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { chromium, devices } from 'playwright'
import sharp from 'sharp'
import { SCREENS, openScreen, root, startServer } from './screens.mjs'
import { mix, toHex, toRgb } from './color.mjs'
import { chosen } from './tokens.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const PORT = 4180
const BASE = `http://localhost:${PORT}`
const VIEWPORT = { width: 393, height: 852, dsf: 2 }
const d = chosen()

/* ------------------------------------------------- Ionic's stock palette --- */

/**
 * Derived from Ionic's own stylesheets rather than typed out, so it cannot go
 * stale when Ionic is upgraded. These are the colours that mean "our override
 * lost" — unless the theme happens to define the same value.
 */
function ionicStockColours() {
  const files = [
    'node_modules/@ionic/vue/css/palettes/dark.class.css',
    'node_modules/@ionic/vue/css/core.css',
  ]
  const out = new Set()
  for (const f of files) {
    let css
    try {
      css = readFileSync(join(root, f), 'utf8')
    } catch {
      continue
    }
    for (const m of css.matchAll(/#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g)) {
      const h = m[1]
      const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
      out.add(`#${full.toUpperCase()}`)
    }
  }
  return out
}

const IONIC_STOCK = ionicStockColours()

/* ------------------------------------------------------- expected tokens --- */

const STEP_SAMPLE = [100, 300, 500, 700, 900]

/** The custom properties whose resolved value the cascade must get right. */
function expectedVars(mode) {
  const m = d[mode]
  const e = {
    '--ion-background-color': m.bg,
    '--ion-text-color': m.text,
    '--ion-border-color': m.border,
    '--ion-item-background': m.surface,
    '--ion-card-background': m.surface,
    '--ion-toolbar-background': m.surface,
    '--ion-tab-bar-background': m.surface,
    '--ion-overlay-background-color': m.elevated,
    '--ion-color-primary': m.primary,
    '--ion-color-secondary': m.secondary,
    '--ion-color-tertiary': m.tertiary,
    '--ion-color-success': m.success,
    '--ion-color-warning': m.warning,
    '--ion-color-danger': m.danger,
    '--ion-color-medium': m.textDim,
    '--app-bg': m.bg,
    '--app-surface': m.surface,
    '--app-elevated': m.elevated,
    '--app-text': m.text,
    '--app-text-dim': m.textDim,
    '--app-border': m.border,
    // The modal scrim. Ionic's default is a bare #000; left unset it is the one
    // large painted area in the app that the palette does not own.
    '--ion-backdrop-color': mode === 'dark' ? m.ramp[0] : m.ramp[9],
  }
  for (const n of STEP_SAMPLE) {
    e[`--ion-color-step-${n}`] = mix(m.bg, m.text, n / 1000)
    e[`--ion-background-color-step-${n}`] = mix(m.bg, m.text, n / 1000)
    e[`--ion-text-color-step-${n}`] = mix(m.text, m.bg, n / 1000)
  }
  m.ramp.forEach((c, i) => { e[`--app-n${i}`] = c })
  for (const [k, v] of Object.entries(m.map)) {
    e[`--app-map-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`] = v
  }
  return e
}

/* ------------------------------------------------------------ in-page JS --- */

/**
 * Runs in the browser. Returns the resolved custom properties, the painted
 * colour of the structural surfaces, and an inventory of every colour actually
 * computed on a visible element — shadow roots included.
 */
const COLLECT = () => {
  const norm = (v) => {
    if (!v) return null
    const s = String(v).trim()
    if (!s || s === 'transparent' || s === 'none') return null
    let m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*(?:[,/]\s*([\d.%]+)\s*)?\)$/)
    if (m) {
      let a = m[4] === undefined ? 1 : (String(m[4]).endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]))
      const hex =
        '#' +
        [m[1], m[2], m[3]]
          .map((x) => Math.round(parseFloat(x)).toString(16).padStart(2, '0'))
          .join('')
          .toUpperCase()
      return { hex, alpha: a }
    }
    m = s.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
    if (m) {
      const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1]
      return { hex: `#${h.toUpperCase()}`, alpha: 1 }
    }
    return null
  }

  const html = document.documentElement
  const cs = getComputedStyle(html)

  // Everything the theme defines. This is the allowed set: a painted colour has
  // to be one the stylesheet actually declares.
  const vars = {}
  for (let i = 0; i < cs.length; i++) {
    const prop = cs.item(i)
    if (!prop.startsWith('--')) continue
    vars[prop] = cs.getPropertyValue(prop).trim()
  }

  // Walk light DOM and shadow DOM alike.
  const seen = new Map()
  const vw = window.innerWidth
  const vh = window.innerHeight
  const PROPS = ['background-color', 'color', 'border-top-color', 'border-bottom-color', 'fill', 'stroke']

  // `color` is only painted by an element that owns text; `fill` only by SVG.
  // Without this, <html> reports the UA's default black and every screen shows
  // a phantom leak.
  const paintsText = (el) => {
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim()) return true
    }
    return false
  }
  const ROOTS = new Set(['HTML', 'BODY'])
  // <svg> and <g> are containers: their `fill` is only ever inherited, and a
  // child that paints black will be reported in its own right. Checking the
  // container reports the SVG initial value on every wrapper in the app.
  const SVG_SHAPES = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline', 'text'])

  const visit = (rootNode) => {
    for (const el of rootNode.querySelectorAll('*')) {
      if (el.shadowRoot) visit(el.shadowRoot)
      if (ROOTS.has(el.tagName)) continue
      const s = getComputedStyle(el)
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) continue
      const r = el.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) continue
      if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue
      const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) *
        Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0))
      if (area < 12) continue

      for (const p of PROPS) {
        if (p === 'color' && !paintsText(el)) continue
        if ((p === 'fill' || p === 'stroke') && !SVG_SHAPES.has(el.tagName.toLowerCase())) continue
        const c = norm(s.getPropertyValue(p))
        if (!c || c.alpha < 1) continue
        // A border colour on a zero-width border is not painted.
        if (p.startsWith('border') && parseFloat(s.getPropertyValue(p.replace('-color', '-width'))) === 0) continue
        const key = `${c.hex}|${p}`
        const prev = seen.get(key)
        const where = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string'
          ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
          : '')
        if (!prev || area > prev.area) seen.set(key, { hex: c.hex, prop: p, where, area })
      }
    }
  }
  visit(document)

  // The structural surfaces, read where they are actually painted. Ionic paints
  // on a node inside the shadow root — ion-content uses an unclassed background
  // div, not .inner-scroll — so rather than hardcode a node name per component
  // and per Ionic version, take the first opaque background found host-first,
  // then shadow root. An rgba(...,0) host is transparent, not black.
  const opaqueBg = (el) => {
    const c = norm(getComputedStyle(el).backgroundColor)
    return c && c.alpha === 1 ? c.hex : null
  }
  const paintOf = (sel) => {
    const host = document.querySelector(sel)
    if (!host) return null
    const own = opaqueBg(host)
    if (own) return own
    if (!host.shadowRoot) return null
    for (const el of host.shadowRoot.querySelectorAll('*')) {
      const c = opaqueBg(el)
      if (c) return c
    }
    return null
  }

  const modal = document.querySelector('ion-modal')
  let modalVars = null
  if (modal) {
    const ms = getComputedStyle(modal)
    modalVars = {}
    for (const prop of [
      '--ion-background-color',
      '--ion-toolbar-background',
      '--ion-toolbar-border-color',
      '--ion-item-background',
    ]) {
      modalVars[prop] = ms.getPropertyValue(prop).trim()
    }
  }

  return {
    vars,
    modalVars,
    surfaces: {
      content: paintOf('ion-content'),
      item: paintOf('ion-item'),
      toolbar: paintOf('ion-toolbar'),
      tabBar: paintOf('ion-tab-bar'),
      body: opaqueBg(document.body),
    },
    inventory: [...seen.values()].sort((a, b) => b.area - a.area),
  }
}

/* ------------------------------------------------------------- pixel pass --- */

const dist = (a, b) => {
  const x = toRgb(a)
  const y = toRgb(b)
  return Math.max(Math.abs(x[0] - y[0]), Math.abs(x[1] - y[1]), Math.abs(x[2] - y[2]))
}

/** Nearest allowed colour, or nearest blend of two of them. */
function explains(hex, allowed, tol = 6) {
  for (const a of allowed) if (dist(hex, a) <= tol) return a
  for (const a of allowed) {
    for (const b of allowed) {
      if (a === b) continue
      for (let t = 0.1; t < 1; t += 0.1) {
        if (dist(hex, mix(a, b, t)) <= tol) return `${a}~${b}`
      }
    }
  }
  return null
}

async function histogram(buf, minShare) {
  const { data, info } = await sharp(buf).raw().toBuffer({ resolveWithObject: true })
  const counts = new Map()
  const px = info.width * info.height
  for (let i = 0; i < data.length; i += info.channels) {
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([k, n]) => ({ hex: toHex([(k >> 16) & 255, (k >> 8) & 255, k & 255]), share: n / px }))
    .filter((c) => c.share >= minShare)
    .sort((a, b) => b.share - a.share)
}

/* ------------------------------------------------------------------ run --- */

const MIN_SHARE = 0.003 // 0.3% of the screen

async function main() {
  const server = await startServer(PORT)
  const browser = await chromium.launch()
  const failures = []
  const rows = []
  let checkedVars = 0
  let checkedColours = 0
  let checkedPixels = 0

  try {
    for (const theme of ['light', 'dark']) {
      const expect = expectedVars(theme)
      const m = d[theme]

      for (const screen of SCREENS) {
        const { ctx, page } = await openScreen(browser, screen, theme, BASE, VIEWPORT, devices)
        const label = `${screen.id} ${theme}`
        const report = await page.evaluate(COLLECT)
        const shot = await page.screenshot()
        await ctx.close()

        const fail = (layer, detail) => failures.push({ label, layer, detail })

        // --- A: resolved custom properties ---------------------------------
        for (const [prop, want] of Object.entries(expect)) {
          checkedVars++
          const got = (report.vars[prop] ?? '').trim().toUpperCase()
          if (got !== want.toUpperCase()) {
            fail('A vars', `${prop} resolved to "${got || '(unset)'}", expected ${want}`)
          }
        }
        if (report.modalVars) {
          const wantModal = {
            '--ion-background-color': m.bg,
            '--ion-toolbar-background': m.surface,
            '--ion-toolbar-border-color': m.border,
            '--ion-item-background': m.surface,
          }
          for (const [prop, want] of Object.entries(wantModal)) {
            checkedVars++
            const got = (report.modalVars[prop] ?? '').trim().toUpperCase()
            if (got !== want.toUpperCase()) {
              fail('A modal', `${prop} inside ion-modal resolved to "${got || '(unset)'}", expected ${want}`)
            }
          }
        }

        // The allowed set is whatever the theme actually declares, as resolved
        // by the browser — not what we think it declares.
        const allowed = new Set()
        for (const v of Object.values(report.vars)) {
          const t = v.trim()
          if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(t)) {
            const h = t.slice(1)
            allowed.add(`#${(h.length === 3 ? h.split('').map((c) => c + c).join('') : h).toUpperCase()}`)
          }
        }

        // --- structural surfaces, read where they are painted ---------------
        const wantSurface = {
          content: m.bg,
          item: m.surface,
          toolbar: m.surface,
          tabBar: m.surface,
        }
        for (const [k, want] of Object.entries(wantSurface)) {
          const got = report.surfaces[k]
          if (got === null) continue // not present on this screen
          checkedVars++
          if (got.toUpperCase() !== want.toUpperCase()) {
            fail('A paint', `${k} painted ${got}, expected ${want}`)
          }
        }

        // --- B: painted element colours ------------------------------------
        for (const c of report.inventory) {
          checkedColours++
          if (IONIC_STOCK.has(c.hex) && !allowed.has(c.hex)) {
            fail('B stock', `${c.hex} on ${c.where} (${c.prop}) is an Ionic stock colour the theme does not define`)
          }
        }

        // --- C: pixel histogram --------------------------------------------
        const allowedList = [...allowed]
        for (const c of await histogram(shot, MIN_SHARE)) {
          checkedPixels++
          if (!explains(c.hex, allowedList)) {
            fail('C pixels', `${c.hex} covers ${(c.share * 100).toFixed(1)}% of the screen and is not a theme colour or a blend of two`)
          }
        }

        rows.push({
          label,
          content: report.surfaces.content,
          item: report.surfaces.item,
          toolbar: report.surfaces.toolbar,
          tabBar: report.surfaces.tabBar,
          colours: report.inventory.length,
        })
        process.stdout.write(
          `  ${failures.some((f) => f.label === label) ? 'FAIL' : 'ok  '} ${label.padEnd(34)}` +
            ` page ${report.surfaces.content ?? '—'}  row ${report.surfaces.item ?? '—'}` +
            `  bar ${report.surfaces.toolbar ?? '—'}\n`,
        )
      }
    }
  } finally {
    await browser.close()
    server.kill()
  }

  // --- report --------------------------------------------------------------
  mkdirSync(join(here, 'screens'), { recursive: true })
  const md = [
    '# Palette audit',
    '',
    'Generated by `npm run design:audit`. Every screen is rendered in both modes and',
    'the painted result is checked — a passing build says nothing about which',
    "stylesheet won the cascade. See the header of `design/audit-palette.mjs` for why",
    'this is a separate check.',
    '',
    `- **${checkedVars}** resolved custom properties and painted surfaces compared against \`design/tokens.mjs\``,
    `- **${checkedColours}** computed element colours inspected across the DOM and every shadow root`,
    `- **${checkedPixels}** distinct screen colours above ${MIN_SHARE * 100}% coverage checked against the palette`,
    `- **${IONIC_STOCK.size}** Ionic stock colours treated as leak markers, parsed from Ionic's own stylesheets`,
    '',
    failures.length ? `## ${failures.length} failures\n` : '## Result: clean\n',
    ...(failures.length
      ? failures.map((f) => `- \`${f.label}\` **${f.layer}** — ${f.detail}`)
      : ['Every screen paints the palette in both modes.']),
    '',
    '## Painted surfaces per screen',
    '',
    '| Screen | Page | Row | Toolbar | Tab bar | Distinct colours |',
    '| --- | --- | --- | --- | --- | ---: |',
    ...rows.map(
      (r) => `| \`${r.label}\` | \`${r.content ?? '—'}\` | \`${r.item ?? '—'}\` | ` +
        `\`${r.toolbar ?? '—'}\` | \`${r.tabBar ?? '—'}\` | ${r.colours} |`,
    ),
    '',
  ].join('\n')
  writeFileSync(join(here, 'screens', 'PALETTE-AUDIT.md'), md)

  console.log(
    `\n${checkedVars} variables/surfaces, ${checkedColours} element colours, ` +
      `${checkedPixels} screen colours checked across ${SCREENS.length * 2} renders.`,
  )
  if (failures.length) {
    console.error(`\n${failures.length} failures:`)
    for (const f of failures.slice(0, 60)) console.error(`  ${f.label}  [${f.layer}]  ${f.detail}`)
    if (failures.length > 60) console.error(`  ... ${failures.length - 60} more (see design/screens/PALETTE-AUDIT.md)`)
    process.exit(1)
  }
  console.log('Palette audit clean — every screen paints the theme in both modes.')
}

main().catch((e) => { console.error(e); process.exit(1) })

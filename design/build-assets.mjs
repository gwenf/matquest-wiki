/**
 * Renders every brand asset from design/icon.mjs + design/marks.mjs.
 *
 *   npm run design:assets
 *
 * Produces:
 *   assets/                     masters for @capacitor/assets (icon, adaptive, splash)
 *   public/favicon.svg          the mark, transparent
 *   design/logos/               mark + lockup SVGs, light and dark
 *   design/store/               1024 App Store icon, 512 Play icon, feature graphic
 *
 * Then `npm run design:icons` runs @capacitor/assets over assets/ to fan the
 * masters out into the ios/ and android/ projects.
 *
 * Apple requires the 1024 store icon to be fully opaque with square corners, so
 * that one is flattened and its alpha channel stripped, then verified.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { adaptiveBackground, adaptiveForeground, iconSvg, splashSvg, SCHEMES } from './icon.mjs'
import { geometry } from './marks.mjs'
import { chosen } from './tokens.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const d = chosen()
const SHIPPED = SCHEMES.ground

const dirs = {
  assets: join(root, 'assets'),
  public: join(root, 'public'),
  logos: join(here, 'logos'),
  store: join(here, 'store'),
}
for (const p of Object.values(dirs)) mkdirSync(p, { recursive: true })

/* ------------------------------------------------------------- raster --- */

/**
 * The headless renderer has no access to installed fonts, and the wordmark is
 * part of the identity — letting it fall back to Arial would ship a different
 * logo than the one that was designed. Inline the two weights as data URIs so
 * every rastered asset is set in the real face.
 */
const FONT_CSS = ['inter-600', 'inter-700']
  .map((f) => {
    const b64 = readFileSync(join(here, 'fonts', `${f}.woff2`)).toString('base64')
    return `@font-face{font-family:'Inter';font-weight:${f.split('-')[1]};font-style:normal;` +
      `src:url(data:font/woff2;base64,${b64}) format('woff2')}`
  })
  .join('')

let browser
/**
 * SVG -> PNG. `opaque: false` keeps transparency (Android foregrounds, favicons);
 * `opaque: true` composites onto the ground and drops the alpha channel entirely,
 * which is what Apple and Google both require of their store artwork.
 */
async function raster(svg, width, height, out, { opaque = true, background = SHIPPED.bg } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  await page.setContent(
    `<style>${FONT_CSS}</style><body style="margin:0;width:${width}px;height:${height}px">${svg}</body>`,
    { waitUntil: 'load' },
  )
  await page.evaluate(() => document.fonts.ready)
  const buf = await page.screenshot({ omitBackground: !opaque })
  await page.close()

  let img = sharp(buf)
  if (opaque) img = img.flatten({ background }).removeAlpha()
  await img.png({ compressionLevel: 9 }).toFile(out)
  return out
}

/* ------------------------------------------------------------ lockups --- */

/** Horizontal lockup: mark, then wordmark, on one optical baseline. */
function lockupSvg(mode, { stacked = false } = {}) {
  const m = d[mode]
  const c = { ink: m.text, accent: m.primary }
  if (stacked) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="260" viewBox="0 0 420 260">
  <rect width="420" height="260" fill="${m.bg}"/>
  <g transform="translate(178 52) scale(1.0)">${geometry(d.id, c)}</g>
  <text x="210" y="172" text-anchor="middle" font-family="Inter, sans-serif" font-size="38"
        font-weight="700" letter-spacing="-1.1" fill="${m.text}">MatQuest Wiki</text>
  <text x="210" y="200" text-anchor="middle" font-family="Inter, sans-serif" font-size="12"
        font-weight="600" letter-spacing="1.1" fill="${m.textDim}">TECHNIQUE &amp; DRILL REFERENCE</text>
</svg>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="110" viewBox="0 0 420 110">
  <rect width="420" height="110" fill="${m.bg}"/>
  <g transform="translate(40 23)">${geometry(d.id, c)}</g>
  <text x="122" y="68" font-family="Inter, sans-serif" font-size="40" font-weight="700"
        letter-spacing="-1.2" fill="${m.text}">MatQuest Wiki</text>
</svg>`
}

/* --------------------------------------------------- Play feature art --- */

/**
 * 1024x500, no alpha. Google crops and overlays this, so the mark and wordmark
 * stay inside the middle band and nothing load-bearing touches an edge.
 */
function featureGraphicSvg() {
  const m = d.dark
  const W = 1024
  const H = 500
  // A faint measure rule across the lower third: the instrument idea, scaled up,
  // decorative only in the sense that it is the mark's own vocabulary.
  const ticks = Array.from({ length: 33 }, (_, i) => {
    const x = 40 + i * 30
    const long = i % 4 === 0
    return `<path d="M${x} ${H - 66} V${H - (long ? 96 : 82)}" stroke="${m.ramp[5]}" stroke-width="3"/>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${m.bg}"/>
  <g transform="translate(${W / 2 - 44} 96) scale(1.375)">${geometry(d.id, { ink: m.text, accent: m.primary })}</g>
  <text x="${W / 2}" y="316" text-anchor="middle" font-family="Inter, sans-serif" font-size="62"
        font-weight="700" letter-spacing="-2" fill="${m.text}">MatQuest Wiki</text>
  <text x="${W / 2}" y="356" text-anchor="middle" font-family="Inter, sans-serif" font-size="19"
        font-weight="600" letter-spacing="2.2" fill="${m.primary}">BJJ TECHNIQUE &amp; DRILL REFERENCE</text>
  <text x="${W / 2}" y="392" text-anchor="middle" font-family="Inter, sans-serif" font-size="17"
        font-weight="400" letter-spacing="0" fill="${m.textDim}">128 moves · 53 drills · fully offline · no account</text>
  ${ticks}
</svg>`
}

/* --------------------------------------------------------------- run --- */

async function main() {
  browser = await chromium.launch()
  const made = []
  const note = (p) => { made.push(p.replace(root + '/', '')); process.stdout.write(`  ${p.replace(root + '/', '')}\n`) }

  try {
    // --- masters for @capacitor/assets -----------------------------------
    // It reads assets/icon.png (1024), assets/icon-foreground.png +
    // assets/icon-background.png (1024 adaptive pair), and assets/splash.png +
    // assets/splash-dark.png (2732 square).
    note(await raster(iconSvg(1024, SHIPPED), 1024, 1024, join(dirs.assets, 'icon.png')))
    note(await raster(adaptiveForeground(1024, SHIPPED), 1024, 1024,
      join(dirs.assets, 'icon-foreground.png'), { opaque: false }))
    note(await raster(adaptiveBackground(1024, SHIPPED), 1024, 1024, join(dirs.assets, 'icon-background.png')))
    note(await raster(splashSvg(2732, 'light'), 2732, 2732, join(dirs.assets, 'splash.png'),
      { background: d.light.bg }))
    note(await raster(splashSvg(2732, 'dark'), 2732, 2732, join(dirs.assets, 'splash-dark.png'),
      { background: d.dark.bg }))

    // --- web ---------------------------------------------------------------
    writeFileSync(join(dirs.public, 'favicon.svg'), iconSvg(64, SHIPPED, { coverage: 0.78 }))
    note(join(dirs.public, 'favicon.svg'))
    note(await raster(iconSvg(512, SHIPPED), 512, 512, join(dirs.public, 'icon-512.png')))
    note(await raster(iconSvg(192, SHIPPED), 192, 192, join(dirs.public, 'icon-192.png')))

    // --- logos -------------------------------------------------------------
    for (const mode of ['light', 'dark']) {
      for (const [kind, opts] of [['horizontal', {}], ['stacked', { stacked: true }]]) {
        const f = join(dirs.logos, `lockup-${kind}-${mode}.svg`)
        writeFileSync(f, lockupSvg(mode, opts))
        note(f)
      }
      const markFile = join(dirs.logos, `mark-${mode}.svg`)
      writeFileSync(
        markFile,
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">${geometry(
          d.id,
          { ink: d[mode].text, accent: d[mode].primary },
        )}</svg>`,
      )
      note(markFile)
    }

    // --- store -------------------------------------------------------------
    // Apple: 1024x1024, PNG, sRGB, fully opaque, square corners, no alpha.
    const appStore = join(dirs.store, 'app-store-icon-1024.png')
    note(await raster(iconSvg(1024, SHIPPED), 1024, 1024, appStore))
    // Google Play: 512x512, 32-bit PNG. Alpha is permitted here, but a flat
    // opaque icon renders identically everywhere, so it gets the same treatment.
    note(await raster(iconSvg(512, SHIPPED), 512, 512, join(dirs.store, 'play-store-icon-512.png')))
    // Google Play feature graphic: 1024x500, JPEG or 24-bit PNG, no alpha.
    note(await raster(featureGraphicSvg(), 1024, 500, join(dirs.store, 'play-feature-graphic-1024x500.png'),
      { background: d.dark.bg }))

    // --- verify the constraints that get builds rejected -------------------
    const checks = [
      [appStore, 1024, 1024],
      [join(dirs.store, 'play-store-icon-512.png'), 512, 512],
      [join(dirs.store, 'play-feature-graphic-1024x500.png'), 1024, 500],
      [join(dirs.assets, 'icon.png'), 1024, 1024],
    ]
    console.log('\nVerifying store constraints:')
    let bad = 0
    for (const [file, w, h] of checks) {
      const meta = await sharp(file).metadata()
      const ok = meta.width === w && meta.height === h && !meta.hasAlpha && meta.space === 'srgb'
      if (!ok) bad++
      console.log(
        `  ${ok ? 'ok  ' : 'FAIL'} ${file.replace(root + '/', '')} — ` +
          `${meta.width}x${meta.height}, alpha=${meta.hasAlpha}, space=${meta.space}, ${meta.channels}ch`,
      )
    }
    // The adaptive foreground is the one asset that MUST keep its alpha.
    const fg = await sharp(join(dirs.assets, 'icon-foreground.png')).metadata()
    const fgOk = fg.hasAlpha === true
    if (!fgOk) bad++
    console.log(`  ${fgOk ? 'ok  ' : 'FAIL'} assets/icon-foreground.png — alpha=${fg.hasAlpha} (required)`)
    if (bad) { console.error(`\n${bad} asset(s) violate a store constraint.`); process.exitCode = 1 }
  } finally {
    await browser.close()
  }

  console.log(`\n${made.length} assets written.`)
}

main().catch((e) => { console.error(e); process.exit(1) })

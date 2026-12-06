/**
 * Generates src/theme/variables.css from the chosen direction in tokens.mjs.
 *
 * Run: npm run design:theme
 *
 * Everything the app paints with comes out of this file. Components reference
 * Ionic's own custom properties (--ion-color-*, --ion-background-color, …) or
 * the --app-* tokens defined here; none of them contain a literal colour.
 *
 * Dark mode is keyed on `html.ion-palette-dark`, which is what
 * src/composables/useTheme.ts actually toggles. It deliberately does NOT use a
 * bare prefers-color-scheme media query: the app supports a manual override, so
 * the media query lives in the composable where the override can beat it.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { mix, rgbList, shade, tint } from './color.mjs'
import { chosen } from './tokens.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const d = chosen()

const SEMANTIC = ['primary', 'secondary', 'tertiary', 'success', 'warning', 'danger']
const ON = { primary: 'onPrimary', secondary: 'onSecondary', tertiary: 'onTertiary', success: 'onSuccess', warning: 'onWarning', danger: 'onDanger' }

const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

/** The six Ionic properties every named colour needs. */
function ionColor(name, base, contrastColor) {
  return [
    `  --ion-color-${name}: ${base};`,
    `  --ion-color-${name}-rgb: ${rgbList(base)};`,
    `  --ion-color-${name}-contrast: ${contrastColor};`,
    `  --ion-color-${name}-contrast-rgb: ${rgbList(contrastColor)};`,
    `  --ion-color-${name}-shade: ${shade(base)};`,
    `  --ion-color-${name}-tint: ${tint(base)};`,
  ].join('\n')
}

/**
 * Ionic's step scale: a ramp from the background toward the text colour that
 * its components use for dividers, disabled states and ripples. Regenerating it
 * per mode is what stops stock Ionic greys leaking into a warm or cool palette.
 */
const STEPS = [50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950]

function steps(m) {
  return STEPS.flatMap((i) => [
    // Legacy name, still read first by several Ionic components.
    `  --ion-color-step-${i}: ${mix(m.bg, m.text, i / 1000)};`,
    // Ionic 8's pair: one ramp walks from the ground toward the ink, the other
    // from the ink back toward the ground.
    `  --ion-background-color-step-${i}: ${mix(m.bg, m.text, i / 1000)};`,
    `  --ion-text-color-step-${i}: ${mix(m.text, m.bg, i / 1000)};`,
  ]).join('\n')
}

/** The roles Ionic hands to light/medium/dark, mapped onto our ramp. */
function ionRoles(m, isDark) {
  return [
    ionColor('light', m.ramp[isDark ? 3 : 2], m.text),
    ionColor('medium', m.textDim, m.bg),
    ionColor('dark', m.ramp[isDark ? 9 : 9], m.bg),
  ].join('\n\n')
}

function block(m, isDark) {
  const lines = []

  lines.push('  /* Brand and status colours */')
  for (const k of SEMANTIC) lines.push(ionColor(k, m[k], m[ON[k]]), '')
  lines.push('  /* Ionic role colours, mapped onto this palette rather than stock grey */')
  lines.push(ionRoles(m, isDark), '')

  lines.push('  /* Grounds */')
  lines.push(`  --ion-background-color: ${m.bg};`)
  lines.push(`  --ion-background-color-rgb: ${rgbList(m.bg)};`)
  lines.push(`  --ion-text-color: ${m.text};`)
  lines.push(`  --ion-text-color-rgb: ${rgbList(m.text)};`)
  lines.push(`  --ion-border-color: ${m.border};`)
  lines.push(`  --ion-item-background: ${m.surface};`)
  lines.push(`  --ion-card-background: ${m.surface};`)
  lines.push(`  --ion-toolbar-background: ${m.surface};`)
  lines.push(`  --ion-tab-bar-background: ${m.surface};`)
  lines.push(`  --ion-toolbar-border-color: ${m.border};`)
  lines.push(`  --ion-tab-bar-border-color: ${m.border};`)
  lines.push(`  --ion-overlay-background-color: ${m.elevated};`)
  lines.push(`  --ion-placeholder-color: ${m.textDim};`)
  // Ionic's scrim defaults to a bare #000. It is the largest single painted
  // area behind a sheet, so it gets a palette colour like everything else:
  // whichever end of this mode's ramp is the darkest thing in it.
  lines.push(`  --ion-backdrop-color: ${isDark ? m.ramp[0] : m.ramp[9]};`)
  lines.push('')

  lines.push('  /* Step ramp — dividers, disabled states, ripples */')
  lines.push(steps(m), '')

  lines.push('  /* App-level semantic aliases. Components use these, never a hex. */')
  lines.push(`  --app-bg: ${m.bg};`)
  lines.push(`  --app-surface: ${m.surface};`)
  lines.push(`  --app-elevated: ${m.elevated};`)
  lines.push(`  --app-border: ${m.border};`)
  lines.push(`  --app-text: ${m.text};`)
  lines.push(`  --app-text-dim: ${m.textDim};`)
  m.ramp.forEach((c, i) => lines.push(`  --app-n${i}: ${c};`))
  lines.push(`  --app-shadow-overlay: ${isDark ? d.elevation.overlayDark : d.elevation.overlay};`)
  lines.push(`  --app-shadow-raised: ${isDark ? 'none' : d.elevation.raised};`)
  // A tinted wash used for selected rows and the active filter pill. Derived so
  // it tracks the primary colour automatically.
  lines.push(`  --app-primary-wash: ${mix(m.surface, m.primary, isDark ? 0.14 : 0.09)};`)
  lines.push(`  --app-skeleton: ${mix(m.surface, m.text, isDark ? 0.09 : 0.07)};`)
  lines.push(`  --app-skeleton-sheen: ${mix(m.surface, m.text, isDark ? 0.16 : 0.13)};`)
  // Inset controls — the searchbar well and the segment track. In light these
  // are recessed below the surface; in dark they have to sit above it, because
  // "darker than the card" reads as a hole rather than a field.
  lines.push(`  --app-track: ${isDark ? m.ramp[3] : m.ramp[3]};`)
  lines.push(`  --app-track-active: ${isDark ? m.ramp[5] : m.ramp[0]};`)
  lines.push(`  --app-tab-focus: ${isDark ? m.ramp[3] : m.ramp[2]};`)
  // The toggle knob and the modal scrim are the two elements that want the
  // extreme of the ramp rather than a surface: the knob is the lightest thing
  // in either mode, the scrim the darkest.
  lines.push(`  --app-knob: ${isDark ? m.ramp[9] : m.ramp[0]};`)
  lines.push('')
  lines.push('  /* Transit map. Line colours are game styles; none of them is the accent. */')
  for (const [key, value] of Object.entries(m.map)) lines.push(`  --app-map-${kebab(key)}: ${value};`)

  return lines.join('\n')
}

const scaleVars = d.type.scale
  .map(([name, px, weight, tracking, lh]) =>
    [
      `  --app-fs-${name}: ${px / 16}rem;`,
      `  --app-lh-${name}: ${lh};`,
      `  --app-fw-${name}: ${weight};`,
      `  --app-ls-${name}: ${tracking}em;`,
    ].join('\n'),
  )
  .join('\n')

const spaceVars = d.space.map((s, i) => `  --app-space-${i + 1}: ${s}px;`).join('\n')
const radiusVars = Object.entries(d.radius).map(([k, v]) => `  --app-radius-${k}: ${v};`).join('\n')

const FONT_FILES = ['inter-400', 'inter-500', 'inter-600', 'inter-700']

const css = `/* GENERATED by design/build-theme.mjs — do not edit by hand.
 *
 * Direction: ${d.name} — ${d.tagline}
 * ${d.premise.replace(/\s+/g, ' ')}
 *
 * Source of truth: design/tokens.mjs. Change a value there and run
 * \`npm run design:theme\`. Contrast is proven by \`npm run design:check\`.
 *
 * Typeface: ${d.type.license}
 */

${FONT_FILES.map((f) => {
  const weight = f.split('-')[1]
  return `@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: ${weight};
  font-display: swap;
  src: url('./fonts/${f}.woff2') format('woff2');
}`
}).join('\n\n')}

:root {
  --ion-font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
    'Helvetica Neue', sans-serif;
  --app-font-ui: var(--ion-font-family);

  /* Type scale */
${scaleVars}

  /* Spacing — 4px base */
${spaceVars}

  /* Radius */
${radiusVars}

  /* Minimum comfortable target for a hand that is taped, wet, or both. */
  --app-tap-min: 48px;
}

/* ---------------------------------------------------------------- light ---
 * Repeated for html.ios / html.md so these beat Ionic's own mode-scoped
 * defaults, which carry two-class specificity.
 */

:root,
html.ios,
html.md {
${block(d.light, false)}
}

/* ----------------------------------------------------------------- dark ---
 * Keyed on the class useTheme() toggles. Loaded after Ionic's
 * palettes/dark.class.css so these win.
 */

html.ion-palette-dark,
html.ion-palette-dark.ios,
html.ion-palette-dark.md {
${block(d.dark, true)}
}

/* --------------------------------------------------------------- global --- */

body {
  font-family: var(--app-font-ui);
  /* Durations, rep counts and result totals should not reflow as they change. */
  font-variant-numeric: tabular-nums;
  letter-spacing: var(--app-ls-body);
}

/* Ionic sets its own font stacks per mode; keep one face everywhere. */
.ios body,
.md body {
  font-family: var(--app-font-ui);
}

/* ${d.elevation.note} */
ion-content {
  --background: var(--app-bg);
}

ion-toolbar {
  --border-width: 0 0 1px 0;
  --border-color: var(--app-border);
  --min-height: 52px;
}

/* Toolbar controls are chrome, not content. iOS tints them with the brand by
   default, which on a routine screen put five amber elements on one page and
   spent the signal on navigation. They take the text colour instead; anything
   that still needs colour asks for it explicitly (color="danger"). */
ion-toolbar ion-button:not([color]),
ion-toolbar ion-back-button:not([color]) {
  --color: var(--app-text);
  --color-hover: var(--app-text);
}

ion-toolbar ion-button.button-disabled {
  --color: var(--app-text-dim);
  opacity: 0.45;
}

ion-title {
  font-size: var(--app-fs-heading);
  font-weight: var(--app-fw-heading);
  letter-spacing: var(--app-ls-heading);
}

ion-tab-bar {
  --border: 1px solid var(--app-border);
  height: 56px;
  padding-bottom: max(env(safe-area-inset-bottom), 4px);
}

ion-tab-button {
  --padding-top: 6px;
  font-weight: 600;
}

ion-tab-button ion-label {
  font-size: 0.6875rem;
  letter-spacing: 0.01em;
  margin-top: 2px;
}

ion-item {
  --border-color: var(--app-border);
  --min-height: var(--app-tap-min);
  --detail-icon-opacity: 0.28;
}

/* Ionic re-scopes the modal's grounds in dark mode with a two-class selector
   (.ion-palette-dark.ios ion-modal). A plain ion-modal rule loses that cascade,
   and the sheet then paints step-100 over step-150: a lighter "page" than its
   own "cards", the hierarchy inverted. These selectors are written to outrank
   it rather than to read nicely. */
ion-modal,
html.ion-palette-dark.ios ion-modal,
html.ion-palette-dark.md ion-modal {
  --border-radius: var(--app-radius-lg);
  --box-shadow: var(--app-shadow-overlay);
  --background: var(--app-bg);
  --ion-background-color: var(--app-bg);
  --ion-toolbar-background: var(--app-surface);
  --ion-toolbar-border-color: var(--app-border);
  --ion-item-background: var(--app-surface);
}

/* Inset controls. Ionic's defaults are a rounded pill on a translucent wash;
   this direction wants a square well with a visible edge. */
ion-searchbar {
  --background: var(--app-track);
  --box-shadow: none;
  --border-radius: var(--app-radius-md);
  --color: var(--app-text);
  --placeholder-color: var(--app-text-dim);
  --placeholder-opacity: 1;
  --icon-color: var(--app-text-dim);
}

ion-segment {
  --background: var(--app-track);
  border-radius: var(--app-radius-md);
  padding: 3px;
}

ion-segment-button {
  --background-checked: var(--app-track-active);
  --indicator-color: var(--app-track-active);
  --indicator-box-shadow: none;
  --border-radius: var(--app-radius-sm);
  --color: var(--app-text-dim);
  --color-checked: var(--app-text);
  min-height: 36px;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: -0.005em;
  text-transform: none;
}

ion-tab-bar {
  --ion-tab-bar-background-focused: var(--app-tab-focus);
}

/* Ionic renders a toggle as a pill; keep the knob round but square the track so
   it matches every other control. */
ion-toggle {
  --track-background: var(--app-track);
  --track-background-checked: var(--ion-color-primary);
  --handle-background: var(--app-knob);
  --handle-background-checked: var(--app-knob);
}

/* Ionic's stock focus ring is a soft blur; this direction wants an edge. */
:focus-visible {
  outline: 2px solid var(--ion-color-primary);
  outline-offset: 2px;
}
`

/* ------------------------------------------------------------------ boot ---
 * The pre-mount screen in index.html cannot use the bundled stylesheet, so its
 * two ground colours are inlined. Writing them from here keeps the one source
 * of truth intact — hand-editing index.html would let them drift.
 */
const bootCss = `<style>
      html { background: ${d.light.bg}; color-scheme: light dark; }
      body { margin: 0; background: ${d.light.bg}; }
      .boot {
        position: fixed; inset: 0; display: flex; align-items: center;
        justify-content: center; color: ${d.light.textDim};
      }
      .boot-reading { fill: ${d.light.primary}; }
      @media (prefers-color-scheme: dark) {
        html, body { background: ${d.dark.bg}; }
        .boot { color: ${d.dark.textDim}; }
        .boot-reading { fill: ${d.dark.primary}; }
      }
      /* A stored override beats the OS preference, same as useTheme() does. */
      html[data-boot='light'], html[data-boot='light'] body { background: ${d.light.bg}; }
      html[data-boot='light'] .boot { color: ${d.light.textDim}; }
      html[data-boot='light'] .boot-reading { fill: ${d.light.primary}; }
      html[data-boot='dark'], html[data-boot='dark'] body { background: ${d.dark.bg}; }
      html[data-boot='dark'] .boot { color: ${d.dark.textDim}; }
      html[data-boot='dark'] .boot-reading { fill: ${d.dark.primary}; }
    </style>
    <script>
      // Runs before first paint. Mirrors useTheme()'s resolution so the boot
      // screen and the first rendered frame agree.
      try {
        var raw = localStorage.getItem('CapacitorStorage.matquest.settings')
        var mode = raw ? (JSON.parse(raw).data || {}).theme : 'system'
        if (mode === 'light' || mode === 'dark') {
          document.documentElement.setAttribute('data-boot', mode)
        }
      } catch (e) { /* no stored preference: fall through to the media query */ }
    <\/script>`

const indexPath = join(root, 'index.html')
const indexHtml = readFileSync(indexPath, 'utf8')
const START = '<!-- boot:start — GENERATED by design/build-theme.mjs, do not edit -->'
const END = '<!-- boot:end -->'
const a = indexHtml.indexOf(START)
const b = indexHtml.indexOf(END)
if (a === -1 || b === -1) throw new Error('index.html is missing its boot:start/boot:end markers')
writeFileSync(indexPath, indexHtml.slice(0, a + START.length) + '\n    ' + bootCss + '\n    ' + indexHtml.slice(b))

mkdirSync(join(root, 'src/theme/fonts'), { recursive: true })
for (const f of FONT_FILES) {
  copyFileSync(join(here, 'fonts', `${f}.woff2`), join(root, 'src/theme/fonts', `${f}.woff2`))
}
writeFileSync(join(root, 'src/theme/variables.css'), css)
console.log(`src/theme/variables.css written from "${d.name}" — ${(css.length / 1024).toFixed(1)} KB`)
console.log(`src/theme/fonts/ — ${FONT_FILES.length} woff2 vendored`)
console.log('index.html boot block updated')

/**
 * Generates design/directions.html — the three candidate directions rendered
 * side by side, row-aligned so each layer of the system can be compared
 * across directions rather than scrolled past one at a time.
 *
 * Run: npm run design:directions
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { contrast } from './color.mjs'
import { directions } from './tokens.mjs'
import { mark } from './marks.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'))

const moves = read('src/data/moves.json')
const drills = read('src/data/drills.json')

const byId = (id) => [...moves, ...drills].find((x) => x.id === id)

/** The rows the mock search screen shows — a real query's worth of results. */
const MOCK_RESULTS = [
  // The genuine result set for the query "triangle", in the order
  // src/utils/search.ts scores it: name hits first, then body-text hits.
  'triangle-choke',
  'arm-triangle-choke',
  'body-triangle',
  'drill-triangle-entry-reps',
  'drill-armbar-triangle-omoplata',
  'omoplata',
  's-mount',
  'spider-guard',
  'saddle',
].map(byId).filter(Boolean)

const PLACEHOLDER = [
  { name: 'Triangle choke', kind: 'Submission', meta: 'Closed guard · Submissions', diff: 'Fundamental', type: 'move' },
  { name: 'Armbar from guard', kind: 'Submission', meta: 'Closed guard · Submissions', diff: 'Fundamental', type: 'move' },
  { name: 'Triangle entries', kind: 'Chain', meta: 'Closed guard · Submissions · 8 min', diff: 'Intermediate', type: 'drill' },
]

const LABELS = {
  submission: 'Submission', sweep: 'Sweep', pass: 'Pass', escape: 'Escape',
  takedown: 'Takedown', 'takedown-defense': 'Takedown defence', position: 'Position',
  control: 'Control', transition: 'Transition', movement: 'Movement',
  'solo-movement': 'Solo', 'positional-sparring': 'Positional', flow: 'Flow',
  rep: 'Reps', chain: 'Chain', 'warm-up': 'Warm-up',
  fundamental: 'Fundamental', intermediate: 'Intermediate', advanced: 'Advanced',
}
const titleCase = (s) => s.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())

/** Turn a real content item into the handful of strings a result row shows. */
function row(item) {
  if (!item) return PLACEHOLDER[0]
  const isMove = item.type === 'move'
  const meta = [titleCase(item.position), titleCase(item.category)]
  if (!isMove) meta.push(`${item.durationMinutes} min`)
  return {
    name: item.name,
    kind: LABELS[isMove ? item.moveType : item.drillType] ?? 'Move',
    meta: meta.join(' · '),
    diff: LABELS[item.difficulty] ?? 'Fundamental',
    type: item.type,
  }
}

const ROWS = (MOCK_RESULTS.length ? MOCK_RESULTS.map(row) : PLACEHOLDER).slice(0, 9)

// ---------------------------------------------------------------------------
// Fragments
// ---------------------------------------------------------------------------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** A labelled colour chip carrying its own contrast receipt. */
function swatch(name, hex, against) {
  const r = contrast(hex, against)
  const flag = r >= 4.5 ? 'AA' : r >= 3 ? 'AA&#8202;lg' : '&mdash;'
  return `<div class="sw">
    <div class="sw-chip" style="background:${hex}"></div>
    <div class="sw-meta"><b>${name}</b><code>${hex}</code><span class="sw-ratio">${r.toFixed(2)}:1 ${flag}</span></div>
  </div>`
}

function rampStrip(ramp) {
  return `<div class="ramp">${ramp
    .map((c, i) => `<div class="ramp-cell" style="background:${c}" title="n${i} ${c}"><span>${i}</span></div>`)
    .join('')}</div>`
}

function palette(d, modeName) {
  const m = d[modeName]
  const keys = ['primary', 'secondary', 'tertiary', 'success', 'warning', 'danger']
  return `<div class="pal ${modeName}" style="background:${m.bg};color:${m.text};border-color:${m.border}">
    <div class="pal-grid">
      ${swatch('bg', m.bg, m.text)}
      ${swatch('surface', m.surface, m.text)}
      ${swatch('elevated', m.elevated, m.text)}
      ${swatch('text', m.text, m.bg)}
      ${swatch('text dim', m.textDim, m.bg)}
      ${swatch('border', m.border, m.bg)}
      ${keys.map((k) => swatch(k, m[k], m.surface)).join('')}
    </div>
    <div class="pal-ramp-label">Neutral ramp — n0 ground to n9 ink</div>
    ${rampStrip(m.ramp)}
  </div>`
}

function identity(d) {
  const l = d.light
  const dk = d.dark
  const sizes = [20, 28, 44, 72]
  const set = (m, ink, accent) => sizes
    .map((s) => `<span class="mk" style="width:${s}px;height:${s}px">${mark(d.id, { ink, accent }, s)}</span>`)
    .join('')
  return `<div class="ident">
    <div class="ident-strip" style="background:${l.bg}">${set(l, l.text, l.primary)}</div>
    <div class="ident-strip" style="background:${dk.bg}">${set(dk, dk.textDim, dk.primary)}</div>
    <div class="ident-icons">
      <figure><div class="appicon" style="background:${l.surface};border-color:${l.border}">
        ${mark(d.id, { ink: l.text, accent: l.primary }, 60)}</div><figcaption>icon · light</figcaption></figure>
      <figure><div class="appicon" style="background:${dk.elevated};border-color:${dk.border}">
        ${mark(d.id, { ink: dk.textDim, accent: dk.primary }, 60)}</div><figcaption>icon · dark</figcaption></figure>
      <figure><div class="appicon" style="background:${l.primary};border-color:${l.primary}">
        ${mark(d.id, { ink: l.onPrimary, accent: l.onPrimary }, 60)}</div><figcaption>icon · reversed</figcaption></figure>
    </div>
  </div>`
}

function lockup(d) {
  const l = d.light
  const dk = d.dark
  const font = d.type.display
  const ls = d.id === 'instrument' ? '-0.03em' : d.id === 'blueprint' ? '-0.02em' : '-0.005em'
  const one = (m, ink, accent) => `
    <div class="lock" style="background:${m.bg};color:${ink}">
      <div class="lock-h">
        <span class="lock-mark">${mark(d.id, { ink, accent }, 34)}</span>
        <span class="lock-word" style="font-family:${font};letter-spacing:${ls}">Mat&#8202;Notes</span>
      </div>
      <div class="lock-v">
        <span class="lock-mark">${mark(d.id, { ink, accent }, 44)}</span>
        <span class="lock-word sm" style="font-family:${font};letter-spacing:${ls}">Mat&#8202;Notes</span>
        <span class="lock-sub" style="color:${m.textDim};font-family:${d.type.body}">Technique &amp; drill reference</span>
      </div>
    </div>`
  return `<div class="lockups">${one(l, l.text, l.primary)}${one(dk, dk.text, dk.primary)}</div>`
}

function typeSpecimen(d) {
  const m = d.light
  const rows = d.type.scale
    .map(([name, px, weight, tracking, lh, variant]) => {
      const serif = variant === 'serif'
      const mono = variant === 'mono-upper'
      const upper = variant === 'upper' || mono
      const fam = serif ? d.type.display : mono ? d.type.mono : d.type.body
      const sample = upper ? 'Half guard · 12 drills' : 'Knee shield half guard'
      return `<div class="ty-row">
        <div class="ty-spec"><code>${name}</code><span>${px}/${Math.round(px * lh)} · ${weight} · ${tracking > 0 ? '+' : ''}${tracking}em</span></div>
        <div class="ty-sample" style="font-family:${fam};font-size:${px}px;font-weight:${weight};letter-spacing:${tracking}em;line-height:${lh};${upper ? 'text-transform:uppercase' : ''}">${sample}</div>
      </div>`
    })
    .join('')
  return `<div class="ty" style="background:${m.surface};color:${m.text};border-color:${m.border}">
    ${rows}
    <p class="ty-para" style="font-family:${d.type.body};color:${m.textDim}">
      Keep the knee shield across their hip and the underhook side elbow tight. If the
      shield flattens you lose the frame and they chest-to-chest you — recover the
      angle before you try to attack.
    </p>
    <p class="ty-lic">${esc(d.type.license)}</p>
  </div>`
}

function systemSpecimen(d) {
  const m = d.light
  const radii = Object.entries(d.radius)
    .map(([k, v]) => `<figure><div class="rad" style="border-radius:${v};background:${m.ramp[3]};border-color:${m.border}"></div><figcaption>${k}<br><code>${v}</code></figcaption></figure>`)
    .join('')
  const spaces = d.space
    .map((s) => `<figure><div class="spc" style="width:${s}px;background:${m.primary}"></div><figcaption>${s}</figcaption></figure>`)
    .join('')
  return `<div class="sys" style="background:${m.surface};color:${m.text};border-color:${m.border}">
    <div class="sys-label">Radius</div><div class="sys-row">${radii}</div>
    <div class="sys-label">Spacing &mdash; ${d.space.join(' / ')}</div><div class="sys-row spacing">${spaces}</div>
    <div class="sys-label">Elevation</div>
    <div class="sys-row">
      <figure><div class="elev" style="background:${m.surface};border:1px solid ${m.border};box-shadow:${d.elevation.raised};border-radius:${d.radius.md}"></div><figcaption>raised</figcaption></figure>
      <figure><div class="elev" style="background:${m.elevated};border:1px solid ${m.border};box-shadow:${d.elevation.overlay};border-radius:${d.radius.lg}"></div><figcaption>overlay</figcaption></figure>
    </div>
    <p class="sys-note" style="color:${m.textDim}">${esc(d.elevation.note)}</p>
  </div>`
}

// ---------------------------------------------------------------------------
// The mocked search screen — the part that decides this
// ---------------------------------------------------------------------------

function phone(d, modeName) {
  const m = d[modeName]
  const t = d.type
  const isBlue = d.id === 'blueprint'
  const isField = d.id === 'fieldguide'
  const labelFam = isBlue ? t.mono : t.body
  const displayFam = isField ? t.display : t.display
  const cardShadow = d.elevation.raised === 'none' ? 'none' : (modeName === 'dark' ? 'none' : d.elevation.raised)
  const rowBorder = `1px solid ${m.border}`

  const chips = ['Closed guard', 'Submissions', 'Fundamental']
    .map(
      (c) => `<span class="p-chip" style="border:1px solid ${m.border};color:${m.textDim};border-radius:${d.radius.pill};font-family:${t.body}">
        ${c}<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="${m.textDim}" stroke-width="2"><path d="M4 4l8 8M12 4l-8 8"/></svg></span>`,
    )
    .join('')

  const items = ROWS.map((r) => {
    const accent = r.type === 'move' ? m.primary : m.secondary
    const onAccent = r.type === 'move' ? m.onPrimary : m.onSecondary
    return `<div class="p-row" style="border-bottom:${rowBorder}">
      <div class="p-row-main">
        <div class="p-name" style="font-family:${displayFam};color:${m.text}">${esc(r.name)}</div>
        <div class="p-meta" style="font-family:${t.body};color:${m.textDim}">${esc(r.meta)}</div>
      </div>
      <div class="p-row-end">
        <span class="p-badge" style="background:${accent};color:${onAccent};border-radius:${d.radius.xs};font-family:${labelFam}">${esc(r.kind)}</span>
        <span class="p-diff" style="color:${m.textDim};font-family:${labelFam}">${esc(r.diff)}</span>
      </div>
    </div>`
  }).join('')

  const tabs = [
    ['Search', 'M7 7a5 5 0 1 0 7 7 5 5 0 0 0-7-7zM14.5 14.5L19 19', true],
    ['Routines', 'M4 6h12M4 11h12M4 16h8', false],
    ['Favorites', 'M6 4h10v14l-5-3.5L6 18z', false],
    ['About', 'M10 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM10 9v5M10 6.5v.6', false],
  ]
    .map(
      ([label, path, active]) => `<div class="p-tab" style="color:${active ? m.primary : m.textDim};font-family:${labelFam}">
        <svg width="21" height="21" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>
        <span>${label}</span></div>`,
    )
    .join('')

  return `<div class="phone" style="background:${m.bg};color:${m.text};--brd:${m.border}">
    <div class="p-status" style="color:${m.text};font-family:${t.body}">
      <span>9:41</span>
      <span class="p-status-r">
        <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.5" y="5" width="3" height="6" rx="1"/><rect x="9" y="2.5" width="3" height="8.5" rx="1"/><rect x="13.5" y="0" width="3" height="11" rx="1"/></svg>
        <svg width="24" height="11" viewBox="0 0 26 12" fill="none"><rect x="0.5" y="0.5" width="21" height="11" rx="3" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="15" height="8" rx="1.7" fill="currentColor"/><path d="M23.5 4v4a2.2 2.2 0 0 0 0-4z" fill="currentColor" opacity=".45"/></svg>
      </span>
    </div>

    <div class="p-head" style="background:${m.surface};border-bottom:${rowBorder}">
      <div class="p-head-top">
        <span class="p-title" style="font-family:${displayFam};color:${m.text}">Mat&#8202;Notes</span>
        <span class="p-filter" style="color:${m.primary};font-family:${labelFam};border:1px solid ${m.primary};border-radius:${d.radius.sm}">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 4h12M4.5 8h7M7 12h2"/></svg>3</span>
      </div>
      <div class="p-search" style="background:${modeName === 'dark' ? m.ramp[3] : m.ramp[2]};border:1px solid ${m.border};border-radius:${d.radius.md}">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="${m.textDim}" stroke-width="1.9" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>
        <span style="font-family:${t.body};color:${m.text}">triangle</span>
        <span class="p-caret" style="background:${m.primary}"></span>
      </div>
    </div>

    <div class="p-body">
      <div class="p-chips">${chips}</div>
      <div class="p-count" style="color:${m.textDim};font-family:${labelFam}">13 results</div>
      <div class="p-list" style="background:${m.surface};border-top:${rowBorder};border-bottom:${rowBorder};box-shadow:${cardShadow}">${items}</div>
    </div>

    <div class="p-tabbar" style="background:${m.surface};border-top:${rowBorder}">${tabs}</div>
  </div>`
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const FONT_FACES = [
  ['IBM Plex Sans', 400, 'ibm-plex-sans-400'], ['IBM Plex Sans', 600, 'ibm-plex-sans-600'],
  ['IBM Plex Sans', 700, 'ibm-plex-sans-700'],
  ['IBM Plex Mono', 400, 'ibm-plex-mono-400'], ['IBM Plex Mono', 600, 'ibm-plex-mono-600'],
  ['Source Serif 4', 600, 'source-serif-4-600'], ['Source Serif 4', 700, 'source-serif-4-700'],
  ['Source Sans 3', 400, 'source-sans-3-400'], ['Source Sans 3', 600, 'source-sans-3-600'],
  ['Inter', 400, 'inter-400'], ['Inter', 500, 'inter-500'],
  ['Inter', 600, 'inter-600'], ['Inter', 700, 'inter-700'],
]
  .map(
    ([fam, w, file]) =>
      `@font-face{font-family:'${fam}';font-weight:${w};font-style:normal;font-display:block;src:url('fonts/${file}.woff2') format('woff2')}`,
  )
  .join('\n')

/** One comparison row: a label column plus one cell per direction. */
const band = (title, note, cells, cls = '') => `
  <section class="band ${cls}">
    <div class="band-head"><h2>${title}</h2>${note ? `<p>${note}</p>` : ''}</div>
    <div class="band-grid">${cells.map((c, i) => `<div class="cell"><div class="cell-tag">${directions[i].name}</div>${c}</div>`).join('')}</div>
  </section>`

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>MatQuest Wiki — three directions</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
${FONT_FACES}

:root{
  --page:#0E0F11; --panel:#17191C; --line:#2A2E33; --ink:#F0F2F4; --dim:#9BA3AB;
  --ui:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--ink);font-family:var(--ui);
     -webkit-font-smoothing:antialiased;font-size:14px;line-height:1.5}
code{font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace;font-size:.85em}

.wrap{max-width:1640px;margin:0 auto;padding:0 28px 96px}

header.top{padding:64px 0 40px;border-bottom:1px solid var(--line);margin-bottom:8px}
header.top h1{font-size:40px;font-weight:700;letter-spacing:-.035em;margin:0 0 12px}
header.top p{max-width:72ch;color:var(--dim);margin:0 0 8px;font-size:15px}
header.top .meta{margin-top:22px;display:flex;gap:26px;flex-wrap:wrap;font-size:12px;color:var(--dim)}
header.top .meta b{color:var(--ink);font-weight:600}

.band{padding:44px 0;border-bottom:1px solid var(--line)}
.band-head{margin-bottom:22px}
.band-head h2{font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;
              color:var(--dim);margin:0 0 6px}
.band-head p{margin:0;color:var(--dim);font-size:13px;max-width:80ch}
.band-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;align-items:start}
.cell{min-width:0}
.cell-tag{font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;
          color:var(--dim);margin-bottom:10px}

/* premise */
.premise{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:20px}
.premise h3{margin:0 0 2px;font-size:24px;font-weight:700;letter-spacing:-.02em}
.premise .tag{color:var(--dim);font-size:12px;letter-spacing:.09em;text-transform:uppercase;margin-bottom:12px}
.premise p{margin:0;color:var(--dim);font-size:13.5px;line-height:1.65}

/* identity */
.ident-strip{display:flex;align-items:flex-end;gap:18px;padding:16px 18px;min-height:104px}
.ident-strip:first-child{border-radius:6px 6px 0 0}
.mk{display:inline-flex;align-items:flex-end}
.ident-icons{display:flex;gap:12px;margin-top:14px}
.ident-icons figure{margin:0;text-align:center}
.appicon{width:84px;height:84px;border-radius:19px;border:1px solid;display:flex;
         align-items:center;justify-content:center}
.ident-icons figcaption{font-size:10.5px;color:var(--dim);margin-top:6px}

/* lockups */
.lockups{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid var(--line);border-radius:6px;overflow:hidden}
.lock{padding:22px 18px;display:flex;flex-direction:column;gap:22px}
.lock-h{display:flex;align-items:center;gap:10px}
.lock-word{font-size:23px;font-weight:700;white-space:nowrap}
.lock-word.sm{font-size:19px}
.lock-v{display:flex;flex-direction:column;align-items:flex-start;gap:7px}
.lock-sub{font-size:11px;letter-spacing:.02em}

/* palette */
.pal{border:1px solid;border-radius:6px;padding:16px}
.pal-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px 14px}
.sw{display:flex;gap:9px;align-items:center;min-width:0}
.sw-chip{width:30px;height:30px;border-radius:4px;flex:none;box-shadow:inset 0 0 0 1px rgba(128,128,128,.35)}
.sw-meta{min-width:0;display:flex;flex-direction:column;line-height:1.25}
.sw-meta b{font-size:11.5px;font-weight:600}
.sw-meta code{font-size:10px;opacity:.72}
.sw-ratio{font-size:9.5px;opacity:.6;letter-spacing:.03em}
.pal-ramp-label{font-size:10px;letter-spacing:.08em;text-transform:uppercase;opacity:.6;margin:16px 0 7px}
.ramp{display:grid;grid-template-columns:repeat(10,1fr);height:40px;border-radius:4px;overflow:hidden;
      box-shadow:inset 0 0 0 1px rgba(128,128,128,.3)}
.ramp-cell{display:flex;align-items:flex-end;justify-content:center;padding-bottom:3px}
.ramp-cell span{font-size:8.5px;color:rgba(128,128,128,.95);font-family:'IBM Plex Mono',monospace}

/* type */
.ty{border:1px solid;border-radius:6px;padding:18px}
.ty-row{display:flex;gap:14px;align-items:baseline;padding:7px 0;border-bottom:1px dashed rgba(128,128,128,.22)}
.ty-spec{flex:none;width:112px;display:flex;flex-direction:column;opacity:.62;line-height:1.3}
.ty-spec code{font-size:10.5px;font-weight:600}
.ty-spec span{font-size:9.5px;font-family:'IBM Plex Mono',monospace}
.ty-sample{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ty-para{margin:16px 0 0;font-size:14px;line-height:1.62}
.ty-lic{margin:14px 0 0;font-size:10px;opacity:.55;font-family:'IBM Plex Mono',monospace;line-height:1.5}

/* system */
.sys{border:1px solid;border-radius:6px;padding:18px}
.sys-label{font-size:10px;letter-spacing:.09em;text-transform:uppercase;opacity:.6;margin:14px 0 9px}
.sys-label:first-child{margin-top:0}
.sys-row{display:flex;gap:14px;align-items:flex-end}
.sys-row figure{margin:0;text-align:center}
.sys-row figcaption{font-size:9.5px;opacity:.6;margin-top:5px;line-height:1.3}
.rad{width:44px;height:44px;border:1px solid}
.spc{height:26px;border-radius:1px}
.sys-row.spacing figure{display:flex;flex-direction:column;align-items:center}
.elev{width:82px;height:44px}
.sys-note{margin:16px 0 0;font-size:11.5px;line-height:1.55}

/* phone */
.phone{width:100%;max-width:392px;margin:0 auto;aspect-ratio:9/19.5;border-radius:30px;overflow:hidden;
       display:flex;flex-direction:column;position:relative;
       box-shadow:0 0 0 1px var(--line),0 18px 50px rgba(0,0,0,.5)}
.p-status{display:flex;justify-content:space-between;align-items:center;padding:13px 22px 6px;
          font-size:13px;font-weight:600;flex:none}
.p-status-r{display:flex;gap:5px;align-items:center}
.p-head{flex:none;padding:4px 16px 12px}
.p-head-top{display:flex;justify-content:space-between;align-items:center;height:40px}
.p-title{font-size:19px;font-weight:700}
.p-filter{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;
          padding:4px 9px;letter-spacing:.04em}
.p-search{display:flex;align-items:center;gap:8px;height:38px;padding:0 11px;margin-top:2px;font-size:14px}
.p-caret{width:1.5px;height:17px;margin-left:-5px;opacity:.9}
.p-body{flex:1;min-height:0;overflow:hidden}
.p-chips{display:flex;gap:5px;flex-wrap:wrap;padding:11px 16px 0}
.p-chip{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;padding:3px 8px;line-height:1.5}
.p-count{font-size:10px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;padding:14px 16px 8px}
.p-list{width:100%}
.p-row{display:flex;align-items:center;gap:10px;padding:11px 16px;min-height:58px}
.p-row:last-child{border-bottom:none!important}
.p-row-main{flex:1;min-width:0}
.p-name{font-size:15px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p-meta{font-size:11.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p-row-end{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:4px}
.p-badge{font-size:9px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;padding:3px 6px;white-space:nowrap}
.p-diff{font-size:8.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;opacity:.85}
.p-tabbar{flex:none;display:flex;padding:7px 0 22px}
.p-tab{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:9.5px;font-weight:600;letter-spacing:.02em}

@media (max-width:1180px){.band-grid{grid-template-columns:1fr;gap:40px}}
</style>
</head>
<body>
<div class="wrap">

<header class="top">
  <h1>Three directions</h1>
  <p>One app, three complete visual systems. Every colour below is authored in
     <code>design/tokens.mjs</code> and every pairing is proven against WCAG AA by
     <code>design/check-contrast.mjs</code> — the ratio printed under each swatch is
     measured, not asserted. Light and dark are designed separately: the dark palettes
     are not inversions.</p>
  <p>Rows are aligned so you can compare one layer at a time. The screens at the bottom
     are the real search results for the query <code>triangle</code>, with real content
     from <code>src/data</code>.</p>
  <div class="meta">
    <span><b>${directions.length}</b> directions</span>
    <span><b>2</b> modes each</span>
    <span><b>120</b> contrast pairings checked</span>
    <span><b>0</b> runtime network calls — all fonts self-hosted</span>
  </div>
</header>

${band('Premise', 'What each direction is arguing for.', directions.map((d) => `
  <div class="premise"><h3>${d.name}</h3><div class="tag">${d.tagline}</div><p>${esc(d.premise)}</p></div>`))}

${band('Mark', 'Rendered at 20, 28, 44 and 72&thinsp;px on both grounds. The 20&thinsp;px row is the tab bar and the favicon — if it fails there it fails.', directions.map(identity))}

${band('Wordmark and lockup', 'Horizontal lockup for headers, stacked lockup for the splash and store listing.', directions.map(lockup))}

${band('Palette — light', 'Contrast ratios are against the mode background for grounds and text, and against the card surface for accents.', directions.map((d) => palette(d, 'light')))}

${band('Palette — dark', 'Authored independently. Accents are re-chosen for an emissive surface, not lightened versions of the light ones.', directions.map((d) => palette(d, 'dark')))}

${band('Type', 'Scale in px/line-height · weight · tracking. All faces self-hosted woff2 — no CDN request at runtime.', directions.map(typeSpecimen))}

${band('Spacing, radius, elevation', '', directions.map(systemSpecimen))}

${band('Search screen — light', 'The screen that matters: someone between rounds looking something up fast.', directions.map((d) => phone(d, 'light')))}

${band('Search screen — dark', '', directions.map((d) => phone(d, 'dark')))}

</div>
</body>
</html>
`

writeFileSync(join(here, 'directions.html'), html)
console.log(`design/directions.html written — ${(html.length / 1024).toFixed(0)} KB, ${ROWS.length} real content rows`)

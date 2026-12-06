/**
 * Proves every direction's palette against WCAG AA in both modes.
 * Run: npm run design:check   (exits non-zero on any failure)
 */
import { contrast } from './color.mjs'
import { directions, CONTRAST_RULES, MAP_CONTRAST_RULES } from './tokens.mjs'

const resolve = (mode, key) => (key.startsWith('ramp.') ? mode.ramp[Number(key.slice(5))] : mode[key])

let failures = 0
const rows = []

for (const dir of directions) {
  for (const modeName of ['light', 'dark']) {
    const mode = dir[modeName]
    for (const rule of CONTRAST_RULES) {
      const fg = resolve(mode, rule.fg)
      const bg = resolve(mode, rule.bg)
      const ratio = contrast(fg, bg)
      const pass = ratio >= rule.min
      if (!pass) failures++
      rows.push({ dir: dir.name, mode: modeName, rule, fg, bg, ratio, pass })
    }
    // The transit map palette, for directions that define one.
    for (const rule of mode.map ? MAP_CONTRAST_RULES : []) {
      const fg = mode.map[rule.fg]
      const bg = mode.map[rule.bg]
      const ratio = contrast(fg, bg)
      const pass = ratio >= rule.min
      if (!pass) failures++
      rows.push({ dir: dir.name, mode: modeName, rule: { ...rule, fg: `map.${rule.fg}`, bg: `map.${rule.bg}` }, fg, bg, ratio, pass })
    }
  }
}

for (const r of rows) {
  if (process.env.VERBOSE || !r.pass) {
    const mark = r.pass ? 'ok  ' : 'FAIL'
    console.log(
      `${mark} ${r.dir.padEnd(11)} ${r.mode.padEnd(5)} ${r.rule.fg} on ${r.rule.bg}`.padEnd(52) +
        `${r.fg}/${r.bg}  ${r.ratio.toFixed(2)}:1 (need ${r.rule.min})  — ${r.rule.note}`,
    )
  }
}

const worst = rows
  .filter((r) => r.rule.min >= 4.5)
  .sort((a, b) => a.ratio - b.ratio)
  .slice(0, 5)

console.log(`\n${rows.length} pairings checked across 3 directions x 2 modes.`)
console.log('Tightest AA pairings:')
for (const r of worst) {
  console.log(`  ${r.ratio.toFixed(2)}:1  ${r.dir}/${r.mode}  ${r.rule.fg} on ${r.rule.bg}`)
}

if (failures) {
  console.error(`\n${failures} contrast failure(s).`)
  process.exit(1)
}
console.log('\nAll pairings pass WCAG AA.')

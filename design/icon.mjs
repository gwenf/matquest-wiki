/**
 * The icon and splash artwork, composed from the mark in marks.mjs.
 *
 * Everything is a square SVG so the same source drives a 20px favicon, a 1024px
 * App Store icon, an Android adaptive foreground and a 2732px splash. The mark
 * is laid out on its 64-unit grid and scaled into whatever canvas it is asked
 * for, so nothing is ever re-drawn by hand at a second size.
 */
import { geometry } from './marks.mjs'
import { chosen } from './tokens.mjs'

const d = chosen()

/**
 * Icon colourways. The shipped one is `ground`; the others exist so the choice
 * is reviewable rather than asserted.
 */
export const SCHEMES = {
  /** Graphite chassis, light brackets, amber reading. The shipped icon. */
  ground: { bg: '#1C1F23', ink: '#F0F2F4', accent: d.dark.primary },
  /** Amber field — highest recall on a crowded home screen, lowest legibility. */
  signal: { bg: d.dark.primary, ink: '#15181B', accent: '#FFF4E4' },
  /** Paper — matches the light UI but disappears against a light wallpaper. */
  paper: { bg: d.light.bg, ink: d.light.text, accent: d.light.primary },
  /** Inverted accent — reads as a warning light rather than an instrument. */
  inverse: { bg: '#1C1F23', ink: d.dark.primary, accent: '#F0F2F4' },
}

/**
 * @param {number} size      canvas edge in px
 * @param {object} scheme    one of SCHEMES
 * @param {number} coverage  fraction of the canvas the mark spans (0–1)
 * @param {boolean} opaque   paint the ground; false leaves it transparent
 */
export function iconSvg(size, scheme, { coverage = 0.56, opaque = true } = {}) {
  const span = size * coverage
  const scale = span / 64
  const offset = (size - span) / 2
  const ground = opaque ? `<rect width="${size}" height="${size}" fill="${scheme.bg}"/>` : ''
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"`,
    ` viewBox="0 0 ${size} ${size}">`,
    ground,
    `<g transform="translate(${offset} ${offset}) scale(${scale})">`,
    geometry(d.id, { ink: scheme.ink, accent: scheme.accent }),
    '</g></svg>',
  ].join('')
}

/**
 * Android adaptive foregrounds are masked to a circle inscribed in the inner
 * 66% of the canvas, so the mark has to sit well inside that or the brackets
 * get clipped on round-icon launchers.
 */
export function adaptiveForeground(size, scheme) {
  return iconSvg(size, scheme, { coverage: 0.38, opaque: false })
}

export function adaptiveBackground(size, scheme) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="${scheme.bg}"/></svg>`
}

/**
 * Splash art is the stacked lockup on a flat ground. Capacitor centre-crops the
 * 2732px square to whatever the device is, so everything meaningful stays in
 * the middle third.
 */
export function splashSvg(size, mode) {
  const m = d[mode]
  const scheme = mode === 'dark'
    ? { bg: m.bg, ink: m.text, accent: m.primary }
    : { bg: m.bg, ink: m.text, accent: m.primary }
  const span = size * 0.1
  const scale = span / 64
  const offset = (size - span) / 2
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`,
    `<rect width="${size}" height="${size}" fill="${scheme.bg}"/>`,
    `<g transform="translate(${offset} ${offset - size * 0.03}) scale(${scale})">`,
    geometry(d.id, { ink: scheme.ink, accent: scheme.accent }),
    '</g>',
    `<text x="${size / 2}" y="${size * 0.565}" text-anchor="middle"`,
    ` font-family="Inter, -apple-system, sans-serif" font-size="${size * 0.032}"`,
    ` font-weight="700" letter-spacing="${-size * 0.0008}" fill="${m.text}">MatQuest Wiki</text>`,
    `<text x="${size / 2}" y="${size * 0.592}" text-anchor="middle"`,
    ` font-family="Inter, -apple-system, sans-serif" font-size="${size * 0.0135}"`,
    ` font-weight="600" letter-spacing="${size * 0.0012}" fill="${m.textDim}">TECHNIQUE &amp; DRILL REFERENCE</text>`,
    '</svg>',
  ].join('')
}

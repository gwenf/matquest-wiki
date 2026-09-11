/** Colour maths shared by the contrast audit, the theme generator and the asset renderer. */

/** @param {string} hex @returns {[number,number,number]} */
export function toRgb(hex) {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = Number.parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** @param {[number,number,number]} rgb */
export function toHex([r, g, b]) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase()
}

/** WCAG 2.x relative luminance. */
export function luminance(hex) {
  const [r, g, b] = toRgb(hex).map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio, 1–21. */
export function contrast(a, b) {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Linear mix of two hex colours. `amount` is how much of `b` to fold in. */
export function mix(a, b, amount) {
  const ra = toRgb(a)
  const rb = toRgb(b)
  return toHex(ra.map((v, i) => v + (rb[i] - v) * amount))
}

/** Ionic's own derivation: shade darkens 12%, tint lightens 10%. */
export const shade = (hex) => mix(hex, '#000000', 0.12)
export const tint = (hex) => mix(hex, '#FFFFFF', 0.1)

/** `43, 108, 176` — the form Ionic wants for its -rgb custom properties. */
export const rgbList = (hex) => toRgb(hex).join(', ')

/**
 * Logo marks, one per direction, as parameterised SVG.
 *
 * All three are authored on a 64x64 grid with a 5px safe margin, so the same
 * geometry scales from a 20px tab icon to a 1024px store icon without hinting.
 * Stroke weights are >= 3.5/64 (5.5% of the box); at 20px that is ~1.1 device
 * pixels on a 1x screen and survives rasterisation.
 *
 * Each mark is a different idea, not a restyle of one idea:
 *   blueprint  — Plate: a triangle breaking out through the top of its frame
 *   fieldguide — Weave: two strands interlaced, one passing over the other
 *   instrument — Entry: a reading bracketed on a scale
 */

/**
 * @param {'blueprint'|'fieldguide'|'instrument'} id
 * @param {{ink:string, accent:string, bg?:string|null}} c
 * @param {number} size
 * @param {string} [label]
 */
export function mark(id, c, size = 64, label = 'MatQuest Wiki') {
  const plate = c.bg ? `<rect width="64" height="64" fill="${c.bg}"/>` : ''
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}"` +
    ` role="img" aria-label="${label}">${plate}${MARKS[id](c)}</svg>`
  )
}

/** The raw geometry, for embedding inside a larger SVG (lockups, store art). */
export const geometry = (id, c) => MARKS[id](c)

const MARKS = {
  /**
   * Plate — a drafting frame with a gap cut in its top edge, and a triangle
   * whose apex pushes up through the gap. The frame is construction line
   * weight; the triangle is subject weight. Nothing curves.
   *
   * The triangle is the sport's own geometry (the triangle choke); the frame
   * breaking for it is the whole idea — a reference that does not contain the
   * thing it documents.
   */
  blueprint: ({ ink, accent }) => `
    <path d="M42 15 H56 V56 H8 V15 H22" fill="none" stroke="${ink}"
          stroke-width="3.5" stroke-linecap="butt" stroke-linejoin="miter"/>
    <path d="M32 5 L50 44 H14 Z" fill="none" stroke="${accent}"
          stroke-width="7" stroke-linecap="butt" stroke-linejoin="miter"/>
  `,

  /**
   * Weave — two strands crossing, with a genuine over/under. The break is cut
   * into the path itself rather than masked with a background-coloured stroke,
   * so the mark stays correct on a transparent or coloured surface.
   */
  fieldguide: ({ ink, accent }) => `
    <g fill="none" stroke-width="8" stroke-linecap="round">
      <path d="M13 12 C13 33 51 31 51 52" stroke="${ink}"/>
      <path d="M51 12 C51 24 43.5 29 37.5 31" stroke="${accent}"/>
      <path d="M26.5 33 C20.5 35 13 40 13 52" stroke="${accent}"/>
    </g>
  `,

  /**
   * Entry — a value bracketed on a scale. Square brackets are how a reference
   * work marks a discrete entry, and how an instrument marks a reading; the
   * accent bar is the one thing being read.
   */
  instrument: ({ ink, accent }) => `
    <g fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="butt" stroke-linejoin="miter">
      <path d="M23 9 H9 V55 H23"/>
      <path d="M41 9 H55 V55 H41"/>
    </g>
    <rect x="28" y="18" width="8" height="28" fill="${accent}"/>
  `,
}

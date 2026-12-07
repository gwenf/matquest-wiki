/**
 * Source of truth for the three candidate visual directions.
 *
 * Everything downstream — design/directions.html, the contrast audit, and the
 * generated src/theme/variables.css — reads this file. Editing a colour here
 * and re-running `npm run design:build` propagates it everywhere.
 *
 * Neutral ramps run n0 (lightest ground in light mode / darkest ground in dark
 * mode) through n9 (the strongest text colour for that mode). Each mode's ramp
 * is authored independently: the dark ramps are NOT inversions of the light
 * ones, they are separate palettes built for an emissive surface.
 */

/** @typedef {{bg:string,surface:string,elevated:string,text:string,textDim:string,border:string,ramp:string[],primary:string,secondary:string,tertiary:string,success:string,warning:string,danger:string,onPrimary:string,onSecondary:string,onTertiary:string,onSuccess:string,onWarning:string,onDanger:string}} Mode */

export const directions = [
  {
    id: 'blueprint',
    name: 'Blueprint',
    tagline: 'Drafting table',
    premise:
      'A technical drawing of the sport. Ink-blue on warm drafting paper, monospaced ' +
      'metadata, hairline rules instead of shadows, and corners tight enough to look ' +
      'measured. The page reads as a specification, not a feed.',
    type: {
      display: "'IBM Plex Sans'",
      body: "'IBM Plex Sans'",
      mono: "'IBM Plex Mono'",
      license: 'IBM Plex Sans + IBM Plex Mono — SIL Open Font License 1.1 (self-hosted woff2)',
      // rem values, 16px root
      scale: [
        ['display', 30, 700, -0.02, 1.15],
        ['title', 24, 700, -0.015, 1.2],
        ['heading', 20, 600, -0.01, 1.25],
        ['subhead', 17, 600, -0.005, 1.35],
        ['body', 15, 400, 0, 1.55],
        ['small', 13, 400, 0, 1.5],
        ['label', 11, 600, 0.08, 1.35, 'mono-upper'],
      ],
    },
    radius: { xs: '2px', sm: '3px', md: '5px', lg: '8px', pill: '999px' },
    space: [4, 8, 12, 16, 24, 32, 48, 64],
    elevation: {
      note: 'Rules, not shadows. Separation comes from 1px borders; only overlays lift.',
      flat: 'none',
      raised: 'none',
      overlay: '0 8px 28px rgba(12, 20, 30, 0.18)',
      overlayDark: '0 8px 28px rgba(0, 0, 0, 0.6)',
    },
    light: {
      bg: '#F7F6F2',
      surface: '#FFFFFF',
      elevated: '#FFFFFF',
      text: '#151C24',
      textDim: '#4F5A66',
      border: '#DCD9D0',
      ramp: ['#FFFFFF', '#F7F6F2', '#EFEDE7', '#E3E0D8', '#DCD9D0', '#AEABA1', '#7B8490', '#4F5A66', '#2B3540', '#151C24'],
      primary: '#1F4B8E', onPrimary: '#FFFFFF',
      secondary: '#1F5F6E', onSecondary: '#FFFFFF',
      tertiary: '#4A5568', onTertiary: '#FFFFFF',
      success: '#1B6343', onSuccess: '#FFFFFF',
      warning: '#7A4E00', onWarning: '#FFFFFF',
      danger: '#A3232B', onDanger: '#FFFFFF',
    },
    dark: {
      bg: '#11161C',
      surface: '#1A2129',
      elevated: '#222B35',
      text: '#E6EAF0',
      textDim: '#9EABB9',
      border: '#2C3742',
      ramp: ['#0C1015', '#11161C', '#1A2129', '#222B35', '#2C3742', '#3B4854', '#5A6875', '#7E8D9C', '#9EABB9', '#E6EAF0'],
      primary: '#8FBCF2', onPrimary: '#0B1520',
      secondary: '#6FC5D4', onSecondary: '#06181C',
      tertiary: '#AAB8C7', onTertiary: '#131A21',
      success: '#63CD99', onSuccess: '#04170E',
      warning: '#E3B35C', onWarning: '#1D1403',
      danger: '#F28F94', onDanger: '#220608',
    },
  },

  {
    id: 'fieldguide',
    name: 'Field Guide',
    tagline: 'Naturalist plate',
    premise:
      'The Peterson guide for grappling. Cream stock, forest ink, a serif for names ' +
      'and a humanist sans for everything else. Warmer and slower than the others — ' +
      'the feel of a book you keep in your gym bag rather than an app you close.',
    type: {
      display: "'Source Serif 4'",
      body: "'Source Sans 3'",
      mono: "ui-monospace, 'SF Mono', Menlo",
      license: 'Source Serif 4 + Source Sans 3 — SIL Open Font License 1.1 (self-hosted woff2)',
      scale: [
        ['display', 32, 700, -0.01, 1.15, 'serif'],
        ['title', 26, 700, -0.01, 1.2, 'serif'],
        ['heading', 21, 600, 0, 1.3, 'serif'],
        ['subhead', 17, 600, 0, 1.4],
        ['body', 16, 400, 0, 1.6],
        ['small', 14, 400, 0, 1.5],
        ['label', 12, 600, 0.06, 1.35, 'upper'],
      ],
    },
    radius: { xs: '4px', sm: '8px', md: '12px', lg: '16px', pill: '999px' },
    space: [4, 8, 12, 20, 28, 40, 56, 72],
    elevation: {
      note: 'Warm, low, paper-like. Two soft layers so cards sit on the page rather than float above it.',
      flat: 'none',
      raised: '0 1px 2px rgba(58, 44, 18, 0.07), 0 6px 16px rgba(58, 44, 18, 0.06)',
      overlay: '0 12px 40px rgba(48, 38, 16, 0.22)',
      overlayDark: '0 12px 40px rgba(0, 0, 0, 0.55)',
    },
    light: {
      bg: '#FBF7EF',
      surface: '#FFFDF8',
      elevated: '#FFFDF8',
      text: '#22201A',
      textDim: '#5B5647',
      border: '#E2DAC8',
      ramp: ['#FFFDF8', '#FBF7EF', '#F4EEE0', '#EAE2CF', '#E2DAC8', '#C2B9A2', '#938C79', '#5B5647', '#3B3729', '#22201A'],
      primary: '#2C5E4A', onPrimary: '#FFFFFF',
      secondary: '#7A5A0E', onSecondary: '#FFFFFF',
      tertiary: '#8F4527', onTertiary: '#FFFFFF',
      success: '#2A6337', onSuccess: '#FFFFFF',
      warning: '#7A5200', onWarning: '#FFFFFF',
      danger: '#9B2E21', onDanger: '#FFFFFF',
    },
    dark: {
      bg: '#161913',
      surface: '#1E221A',
      elevated: '#282D22',
      text: '#EDE7D8',
      textDim: '#ABA895',
      border: '#343A2C',
      ramp: ['#0F1210', '#161913', '#1E221A', '#282D22', '#343A2C', '#48503D', '#6A7260', '#8E9481', '#ABA895', '#EDE7D8'],
      primary: '#93CDAC', onPrimary: '#07190F',
      secondary: '#DCBD6D', onSecondary: '#1C1503',
      tertiary: '#E79F80', onTertiary: '#261006',
      success: '#7ECC91', onSuccess: '#05180B',
      warning: '#E3BC63', onWarning: '#1D1503',
      danger: '#F09585', onDanger: '#260A05',
    },
  },

  {
    id: 'instrument',
    name: 'Instrument',
    tagline: 'Measuring tool',
    premise:
      'Built like a piece of lab equipment. A neutral graphite chassis with exactly ' +
      'one signal colour — amber — spent only where it means something. Flat planes, ' +
      '2px corners, tabular numerals. Nothing on screen is decorative.',
    type: {
      display: "'Inter'",
      body: "'Inter'",
      mono: "'Inter'",
      license: 'Inter — SIL Open Font License 1.1 (self-hosted woff2)',
      scale: [
        ['display', 30, 700, -0.03, 1.1],
        ['title', 23, 700, -0.025, 1.2],
        ['heading', 19, 600, -0.02, 1.3],
        ['subhead', 16, 600, -0.011, 1.4],
        ['body', 15, 400, -0.006, 1.55],
        ['small', 13, 400, 0, 1.45],
        ['label', 11, 600, 0.09, 1.3, 'upper'],
      ],
    },
    radius: { xs: '1px', sm: '2px', md: '4px', lg: '6px', pill: '2px' },
    space: [4, 8, 12, 16, 24, 32, 40, 56],
    elevation: {
      note: 'No shadows in the chassis. Depth is tone: bg → surface → elevated, each separated by a 1px border.',
      flat: 'none',
      raised: 'none',
      overlay: '0 0 0 1px rgba(16, 18, 20, 0.1), 0 16px 48px rgba(16, 18, 20, 0.2)',
      overlayDark: '0 0 0 1px #2A2E33, 0 16px 48px rgba(0, 0, 0, 0.7)',
    },
    light: {
      bg: '#F2F3F5',
      surface: '#FFFFFF',
      elevated: '#FFFFFF',
      text: '#101214',
      textDim: '#565D65',
      border: '#CDD3D9',
      ramp: ['#FFFFFF', '#F7F8F9', '#F2F3F5', '#E8EAED', '#CDD3D9', '#AAB2BA', '#848C94', '#565D65', '#2E343A', '#101214'],
      primary: '#A8521C', onPrimary: '#FFFFFF',
      secondary: '#2A5C8A', onSecondary: '#FFFFFF',
      tertiary: '#3D444C', onTertiary: '#FFFFFF',
      success: '#1F6B45', onSuccess: '#FFFFFF',
      warning: '#7D5200', onWarning: '#FFFFFF',
      danger: '#B32318', onDanger: '#FFFFFF',
      // The transit map. Lines are named game styles and deliberately avoid
      // amber: the accent stays the one signal colour, even on the map.
      map: {
        ground: '#F2F3F5', band: '#E8EAED',
        station: '#FFFFFF', stationInk: '#101214',
        rail: '#6B737B',
        submission: '#B32318', onSubmission: '#FFFFFF',
        lineBlue: '#1D63C4', lineTeal: '#0B7A6E', lineViolet: '#7A3DB8',
        // A route being built is the one thing on the map allowed the accent.
        route: '#A8521C',
      },
    },
    dark: {
      bg: '#0E0F11',
      surface: '#17191C',
      elevated: '#202327',
      text: '#F0F2F4',
      textDim: '#9BA3AB',
      border: '#2A2E33',
      ramp: ['#0A0B0D', '#0E0F11', '#17191C', '#202327', '#2A2E33', '#3A3F45', '#565C63', '#798088', '#9BA3AB', '#F0F2F4'],
      primary: '#F2A03F', onPrimary: '#1C1000',
      secondary: '#7FB6E8', onSecondary: '#05141F',
      tertiary: '#B2BAC2', onTertiary: '#15181B',
      success: '#59C892', onSuccess: '#03150C',
      warning: '#E5B44F', onWarning: '#1C1403',
      danger: '#F58A7E', onDanger: '#240705',
      map: {
        ground: '#0E0F11', band: '#17191C',
        station: '#202327', stationInk: '#F0F2F4',
        rail: '#798088',
        submission: '#F58A7E', onSubmission: '#240705',
        lineBlue: '#5AA9F5', lineTeal: '#3CC4A8', lineViolet: '#B58AF0',
        route: '#F2A03F',
      },
    },
  },
]

/** The pairings the audit must prove. Body text and UI text carry real meaning. */
export const CONTRAST_RULES = [
  { fg: 'text', bg: 'bg', min: 4.5, note: 'body text on page' },
  { fg: 'text', bg: 'surface', min: 4.5, note: 'body text on card' },
  { fg: 'text', bg: 'elevated', min: 4.5, note: 'body text on overlay' },
  { fg: 'textDim', bg: 'bg', min: 4.5, note: 'secondary text on page' },
  { fg: 'textDim', bg: 'surface', min: 4.5, note: 'secondary text on card' },
  { fg: 'primary', bg: 'bg', min: 4.5, note: 'link / active text on page' },
  { fg: 'primary', bg: 'surface', min: 4.5, note: 'link / active text on card' },
  { fg: 'secondary', bg: 'surface', min: 4.5, note: 'secondary accent text' },
  { fg: 'tertiary', bg: 'surface', min: 4.5, note: 'tertiary accent text' },
  { fg: 'success', bg: 'surface', min: 4.5, note: 'success text' },
  { fg: 'warning', bg: 'surface', min: 4.5, note: 'warning text' },
  { fg: 'danger', bg: 'surface', min: 4.5, note: 'danger text' },
  { fg: 'onPrimary', bg: 'primary', min: 4.5, note: 'label on primary fill' },
  { fg: 'onSecondary', bg: 'secondary', min: 4.5, note: 'label on secondary fill' },
  { fg: 'onTertiary', bg: 'tertiary', min: 4.5, note: 'label on tertiary fill' },
  { fg: 'onSuccess', bg: 'success', min: 4.5, note: 'label on success fill' },
  { fg: 'onWarning', bg: 'warning', min: 4.5, note: 'label on warning fill' },
  { fg: 'onDanger', bg: 'danger', min: 4.5, note: 'label on danger fill' },
  { fg: 'border', bg: 'bg', min: 1.3, note: 'rule visible against page' },
  { fg: 'ramp.9', bg: 'ramp.0', min: 4.5, note: 'ramp endpoints' },
]

/**
 * The transit map's own pairings, checked for any direction that defines a
 * `map` palette. Tracks and station outlines are graphics, so they answer to
 * WCAG 1.4.11 (3:1 against what they sit on); station labels are text (4.5:1).
 */
export const MAP_LINES = ['lineBlue', 'lineTeal', 'lineViolet']
export const MAP_CONTRAST_RULES = [
  ...['rail', 'submission', 'route', ...MAP_LINES].flatMap((fg) => [
    { fg, bg: 'ground', min: 3, note: 'track on the map' },
    { fg, bg: 'band', min: 3, note: 'track on a shaded row' },
    { fg, bg: 'station', min: 3, note: 'track or swatch beside a station' },
  ]),
  { fg: 'stationInk', bg: 'station', min: 4.5, note: 'station label' },
  { fg: 'stationInk', bg: 'ground', min: 3, note: 'station outline on the map' },
  { fg: 'stationInk', bg: 'band', min: 3, note: 'station outline on a shaded row' },
  { fg: 'onSubmission', bg: 'submission', min: 4.5, note: 'submission station label' },
  { fg: 'submission', bg: 'ground', min: 3, note: 'submission station on the map' },
]

/**
 * The direction the app ships. Change this one string and re-run
 * `npm run design:theme` to repalette the entire app — nothing in src/
 * hardcodes a colour, so switching is a one-line change plus a rebuild.
 */
export const CHOSEN = 'instrument'

export const chosen = () => directions.find((d) => d.id === CHOSEN)

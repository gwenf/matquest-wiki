/**
 * The schema contract for all bundled content.
 *
 * Taxonomy values are string-literal unions backed by `as const` arrays so that
 * the same list drives TypeScript narrowing, the build-time validator, and the
 * filter UI. Adding a value is a one-line change here.
 */
import type { MoveVideo } from './video'

export const MOVE_TYPES = [
  'position',
  'control',
  'sweep',
  'pass',
  'escape',
  'submission',
  'takedown',
  'takedown-defense',
  'transition',
  'movement',
] as const
export type MoveType = (typeof MOVE_TYPES)[number]

export const POSITIONS = [
  'standing',
  'clinch',
  'turtle',
  'front-headlock',
  'closed-guard',
  'open-guard',
  'half-guard',
  'butterfly-guard',
  'de-la-riva-guard',
  'spider-guard',
  'lasso-guard',
  'x-guard',
  'leg-entanglement',
  'side-control',
  'scarf-hold',
  'north-south',
  'knee-on-belly',
  'mount',
  'back-control',
] as const
export type Position = (typeof POSITIONS)[number]

export const CATEGORIES = [
  'guard',
  'passing',
  'mount',
  'side-control',
  'back',
  'takedowns',
  'escapes',
  'submissions',
] as const
export type Category = (typeof CATEGORIES)[number]

export const DIFFICULTIES = ['fundamental', 'intermediate', 'advanced'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export const GI_NO_GI = ['gi', 'no-gi', 'both'] as const
export type GiNoGi = (typeof GI_NO_GI)[number]

export const DRILL_TYPES = [
  'warm-up',
  'solo-movement',
  'rep',
  'chain',
  'flow',
  'positional-sparring',
] as const
export type DrillType = (typeof DRILL_TYPES)[number]

/** Rows of the transit map, top to bottom. */
export const MAP_ZONES = ['standing', 'guard', 'top', 'submissions'] as const
export type MapZone = (typeof MAP_ZONES)[number]

/** Named line colors. Each is a token in design/tokens.mjs, never a hex. */
export const MAP_LINE_COLORS = ['blue', 'teal', 'violet'] as const
export type MapLineColor = (typeof MAP_LINE_COLORS)[number]

export interface Move {
  id: string
  type: 'move'
  name: string
  aliases: string[]
  moveType: MoveType
  position: Position
  category: Category
  difficulty: Difficulty
  giNoGi: GiNoGi
  description: string
  keyDetails: string[]
  commonMistakes: string[]
  relatedMoves: string[]
  origin?: string
  videos?: MoveVideo[]
}

export interface Drill {
  id: string
  type: 'drill'
  name: string
  drillType: DrillType
  focusArea: string
  category: Category
  position: Position
  difficulty: Difficulty
  giNoGi: GiNoGi
  durationMinutes: number
  description: string
  steps: string[]
  relatedMoves: string[]
}

export type ContentItem = Move | Drill

export const isMove = (item: ContentItem): item is Move => item.type === 'move'
export const isDrill = (item: ContentItem): item is Drill => item.type === 'drill'

/** Human-facing labels. Keys are exhaustive over each union. */
export const POSITION_LABELS: Record<Position, string> = {
  standing: 'Standing',
  clinch: 'Clinch',
  turtle: 'Turtle',
  'front-headlock': 'Front headlock',
  'closed-guard': 'Closed guard',
  'open-guard': 'Open guard',
  'half-guard': 'Half guard',
  'butterfly-guard': 'Butterfly guard',
  'de-la-riva-guard': 'De La Riva guard',
  'spider-guard': 'Spider guard',
  'lasso-guard': 'Lasso guard',
  'x-guard': 'X-guard',
  'leg-entanglement': 'Leg entanglement',
  'side-control': 'Side control',
  'scarf-hold': 'Scarf hold',
  'north-south': 'North-south',
  'knee-on-belly': 'Knee-on-belly',
  mount: 'Mount',
  'back-control': 'Back control',
}

export const MAP_ZONE_LABELS: Record<MapZone, string> = {
  standing: 'Standing',
  guard: 'Guard',
  top: 'Top control & back',
  submissions: 'Submissions',
}

export const CATEGORY_LABELS: Record<Category, string> = {
  guard: 'Guard',
  passing: 'Passing',
  mount: 'Mount',
  'side-control': 'Side control',
  back: 'Back',
  takedowns: 'Takedowns',
  escapes: 'Escapes',
  submissions: 'Submissions',
}

export const MOVE_TYPE_LABELS: Record<MoveType, string> = {
  position: 'Position',
  control: 'Control',
  sweep: 'Sweep',
  pass: 'Pass',
  escape: 'Escape',
  submission: 'Submission',
  takedown: 'Takedown',
  'takedown-defense': 'Takedown defense',
  transition: 'Transition',
  movement: 'Movement',
}

export const DRILL_TYPE_LABELS: Record<DrillType, string> = {
  'warm-up': 'Warm-up',
  'solo-movement': 'Solo movement',
  rep: 'Rep drill',
  chain: 'Chain drill',
  flow: 'Flow drill',
  'positional-sparring': 'Positional sparring',
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  fundamental: 'Fundamental',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

export const GI_NO_GI_LABELS: Record<GiNoGi, string> = {
  gi: 'Gi',
  'no-gi': 'No-gi',
  both: 'Gi & no-gi',
}

import type { Drill } from '@/types/content'

/** Total run time of a routine, in minutes. */
export function totalMinutes(drills: Drill[]): number {
  return drills.reduce((sum, drill) => sum + drill.durationMinutes, 0)
}

/** "1 h 5 min" / "45 min" / "0 min" — compact enough for a subtitle. */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

const MIN = 60 * 1000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

/**
 * "recién", "hace 5 min", "hace 2 h", "hace 3 días", "hace 2 sem"; pasado un mes, la fecha ("12 oct").
 * La misma que la app (mobile/src/lib/time-ago.ts).
 */
export function timeAgo(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp)
  if (diff < MIN) return "recién"
  if (diff < HOUR) return `hace ${Math.floor(diff / MIN)} min`
  if (diff < DAY) return `hace ${Math.floor(diff / HOUR)} h`
  const days = Math.floor(diff / DAY)
  if (days < 7) return days === 1 ? "hace 1 día" : `hace ${days} días`
  if (days < 30) return `hace ${Math.floor(days / 7)} sem`
  const date = new Date(timestamp)
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`
}

/** La foto se muestra con su forma, sin pasar de 4:5 (alta) ni de 1.91:1 (apaisada), como Instagram y la app. */
export function clampPhotoAspect(width: number, height: number) {
  return Math.min(Math.max(width / height, 4 / 5), 1.91)
}

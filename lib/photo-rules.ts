/**
 * Cuándo un evento acepta fotos: la misma regla que el backend (`uploadWindowError` en
 * mobile/convex/lib/photoRules.ts), para ofrecer "Subir foto" sólo cuando Convex la va a aceptar.
 */

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
/** Uruguay está en UTC-3 todo el año (sin horario de verano). */
const MONTEVIDEO_OFFSET = 3 * HOUR
/** Se puede subir hasta 7 días después de que termina. */
const AFTER_END = 7 * DAY

/** Medianoche (hora de Montevideo) del día de `timestamp`. */
const montevideoDayStart = (timestamp: number) => Math.floor((timestamp - MONTEVIDEO_OFFSET) / DAY) * DAY + MONTEVIDEO_OFFSET

/** Publicado, y desde el día del evento hasta 7 días después de que termina. */
export function uploadWindowOpen(event: { startsAt: number; endsAt: number; status: string }, now: number): boolean {
  return event.status === "published" && now >= montevideoDayStart(event.startsAt) && now <= event.endsAt + AFTER_END
}

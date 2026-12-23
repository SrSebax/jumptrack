const DAY_MS = 86_400_000

/** Día local como entero (días desde 1970-01-01), independiente de la zona horaria. */
export function toEpochDay(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS)
}

export function fromEpochDay(day: number): Date {
  const utc = new Date(day * DAY_MS)
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate())
}

export function todayEpochDay(): number {
  return toEpochDay(new Date())
}

/** Valor "AAAA-MM-DD" de un `<input type="date">`. */
export function epochDayToInput(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10)
}

export function epochDayFromInput(value: string): number | null {
  const ms = Date.parse(value)
  return Number.isNaN(ms) ? null : Math.floor(ms / DAY_MS)
}

/** Lunes de la semana que contiene [day]. */
export function weekStart(day: number): number {
  const weekday = (fromEpochDay(day).getDay() + 6) % 7 // 0 = lunes
  return day - weekday
}

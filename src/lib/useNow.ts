import { useEffect, useState } from 'react'

/** Hora actual que se refresca cada [intervalMs] mientras el componente esté montado. */
export function useNow(intervalMs = 1000, enabled = true): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs, enabled])
  return now
}

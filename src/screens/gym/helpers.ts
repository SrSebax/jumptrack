import type { NavigateFunction } from 'react-router-dom'
import type { GymSession } from '../../gym/model'

/** Vuelve atrás, o a [fallback] si la app se abrió directo en esta pantalla. */
export function goBack(navigate: NavigateFunction, fallback: string): void {
  if ((window.history.state as { idx?: number } | null)?.idx) navigate(-1)
  else navigate(fallback, { replace: true })
}

/** Mueve el elemento [index] una posición arriba (-1) o abajo (1). */
export function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction
  if (target < 0 || target >= list.length) return list
  const next = [...list]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

/** Ejercicios usados en los últimos entrenamientos, sin repetir (sessions: más reciente primero). */
export function recentExerciseIds(sessions: GymSession[], max = 8): string[] {
  const ids = new Set<string>()
  for (const s of sessions) {
    for (const e of s.exercises) {
      ids.add(e.exerciseId)
      if (ids.size >= max) return [...ids]
    }
  }
  return [...ids]
}

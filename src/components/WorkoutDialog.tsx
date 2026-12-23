import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addManualWorkout, type Workout } from '../db'
import { syncCloud } from '../lib/cloud'
import { epochDayFromInput, epochDayToInput, todayEpochDay } from '../lib/dates'
import { formatNumber, isValidJumps } from '../lib/format'

/** Corrige los saltos, el tiempo y el récord de un entrenamiento guardado. */
export function EditWorkoutDialog({
  workout,
  onSave,
  onCancel,
}: {
  workout: Workout
  onSave: (changes: Pick<Workout, 'jumps' | 'durationMs' | 'ignoreBestMinute'>) => void
  onCancel: () => void
}) {
  const fields = useWorkoutFields(workout.jumps, workout.durationMs)
  const [ignoreBestMinute, setIgnoreBestMinute] = useState(workout.ignoreBestMinute ?? false)

  return (
    <DialogForm
      title="Corregir entrenamiento"
      message="Si el conteo o el tiempo no quedaron bien, pon los reales."
      valid={fields.valid}
      onCancel={onCancel}
      onSave={() => onSave({ jumps: fields.jumps, durationMs: fields.durationMs, ignoreBestMinute })}
    >
      <WorkoutFields fields={fields} />
      {(workout.bestMinute ?? 0) > 0 && (
        <label className="check-field">
          <input type="checkbox" checked={ignoreBestMinute} onChange={(e) => setIgnoreBestMinute(e.target.checked)} />
          <span>No contar su mejor minuto ({formatNumber(workout.bestMinute ?? 0)} saltos) como récord</span>
        </label>
      )}
    </DialogForm>
  )
}

/** Registra un entrenamiento hecho sin la app. */
export function LogWorkoutDialog({ day, onClose }: { day: number; onClose: () => void }) {
  const navigate = useNavigate()
  const fields = useWorkoutFields(0, 0)
  const today = todayEpochDay()
  const [date, setDate] = useState(() => epochDayToInput(day))
  const epochDay = epochDayFromInput(date)

  return (
    <DialogForm
      title="Registrar saltos"
      message="Para lo que saltaste sin la app. El tiempo es opcional."
      valid={fields.valid && epochDay !== null && epochDay <= today}
      onCancel={onClose}
      onSave={() => {
        if (epochDay === null) return
        void addManualWorkout({ epochDay, jumps: fields.jumps, durationMs: fields.durationMs }).then((id) => {
          void syncCloud()
          onClose()
          navigate(`/summary/${id}`, { state: { fromTraining: true } })
        })
      }}
    >
      <label className="edit-field">
        Día
        <input className="number-input date-input" type="date" max={epochDayToInput(today)} value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <WorkoutFields fields={fields} />
    </DialogForm>
  )
}

function useWorkoutFields(initialJumps: number, initialMs: number) {
  const initialSeconds = Math.floor(initialMs / 1000)
  const [jumpsText, setJumpsText] = useState(initialJumps > 0 ? String(initialJumps) : '')
  const [minutesText, setMinutesText] = useState(initialJumps > 0 ? String(Math.floor(initialSeconds / 60)) : '')
  const [secondsText, setSecondsText] = useState(initialJumps > 0 ? String(initialSeconds % 60) : '')

  const jumps = Number(jumpsText)
  const minutes = Number(minutesText)
  const seconds = Number(secondsText)
  const totalSeconds = minutes * 60 + seconds
  // Si no se tocó el tiempo, se conservan los milisegundos originales.
  const timeChanged = totalSeconds !== initialSeconds
  const validTime =
    Number.isInteger(minutes) && minutes >= 0 && minutes < 1440 &&
    Number.isInteger(seconds) && seconds >= 0 && seconds < 60 &&
    (totalSeconds > 0 || !timeChanged)
  return {
    jumpsText,
    setJumpsText,
    minutesText,
    setMinutesText,
    secondsText,
    setSecondsText,
    jumps,
    durationMs: timeChanged ? totalSeconds * 1000 : initialMs,
    valid: isValidJumps(jumps) && validTime,
  }
}

function WorkoutFields({ fields }: { fields: ReturnType<typeof useWorkoutFields> }) {
  return (
    <>
      <NumberField label="Saltos" value={fields.jumpsText} onChange={fields.setJumpsText} autoFocus />
      <div className="edit-time">
        <NumberField label="Minutos" value={fields.minutesText} onChange={fields.setMinutesText} />
        <NumberField label="Segundos" value={fields.secondsText} onChange={fields.setSecondsText} max={59} />
      </div>
    </>
  )
}

function NumberField({
  label,
  value,
  onChange,
  max,
  autoFocus,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  max?: number
  autoFocus?: boolean
}) {
  return (
    <label className="edit-field">
      {label}
      <input
        className="number-input"
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        placeholder="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus={autoFocus}
      />
    </label>
  )
}

function DialogForm({
  title,
  message,
  valid,
  onSave,
  onCancel,
  children,
}: {
  title: string
  message: string
  valid: boolean
  onSave: () => void
  onCancel: () => void
  children: React.ReactNode
}) {
  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p>{message}</p>
        {children}
        <div className="dialog-actions">
          <button className="btn btn-outline" onClick={onCancel}>
            Cancelar
          </button>
          <button className="btn btn-primary" disabled={!valid} onClick={onSave}>
            Guardar
          </button>
        </div>
      </div>
    </div>
  )
}

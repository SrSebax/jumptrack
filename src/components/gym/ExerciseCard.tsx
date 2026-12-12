import { Check, MoreVertical, Plus, Timer } from 'lucide-react'
import { useState } from 'react'
import {
  REST_OPTIONS,
  SET_TYPE_LABELS,
  formatSeconds,
  formatSet,
  formatWeight,
  nextSet,
  parseNumber,
  setLabels,
  type ExerciseLog,
  type GymSet,
  type SetType,
} from '../../gym/model'
import { ActionSheet, type SheetAction } from './ActionSheet'
import { ExerciseThumb } from './ExerciseThumb'

interface Props {
  log: ExerciseLog
  /** edit: plantilla de rutina. live: entrenamiento en curso, con columna "Anterior" y casilla de hecho. */
  mode: 'edit' | 'live'
  previous?: GymSet[]
  onChange: (log: ExerciseLog) => void
  onRemove: () => void
  onMove?: (direction: -1 | 1) => void
  onOpen: () => void
  onToggle?: (index: number) => void
  /** En circuito el descanso es del circuito, no de cada ejercicio. */
  hideRest?: boolean
  /** Ejercicio que toca ahora en el circuito. */
  current?: boolean
  /** Etiqueta de la primera columna: "SERIE" o "RONDA". */
  setHeader?: string
}

export function ExerciseCard({ log, mode, previous = [], onChange, onRemove, onMove, onOpen, onToggle, hideRest, current, setHeader = 'SERIE' }: Props) {
  const [sheet, setSheet] = useState<{ title?: string; actions: SheetAction[] } | null>(null)
  const labels = setLabels(log.sets)
  const live = mode === 'live'
  const valueColumns = log.kind === 'weight' ? ['KG', 'REPS'] : log.kind === 'reps' ? ['REPS'] : ['SEG']

  const updateSet = (index: number, patch: Partial<GymSet>) =>
    onChange({ ...log, sets: log.sets.map((s, i) => (i === index ? { ...s, ...patch } : s)) })

  const openSetMenu = (index: number) =>
    setSheet({
      title: `Serie ${labels[index]}`,
      actions: [
        ...(Object.keys(SET_TYPE_LABELS) as SetType[]).map((type) => ({
          label: SET_TYPE_LABELS[type],
          selected: log.sets[index].type === type,
          onSelect: () => updateSet(index, { type }),
        })),
        { label: 'Eliminar serie', danger: true, onSelect: () => onChange({ ...log, sets: log.sets.filter((_, i) => i !== index) }) },
      ],
    })

  const openRestMenu = () =>
    setSheet({
      title: 'Descanso entre series',
      actions: REST_OPTIONS.map((seconds) => ({
        label: seconds === 0 ? 'Sin descanso' : formatSeconds(seconds),
        selected: log.restSeconds === seconds,
        onSelect: () => onChange({ ...log, restSeconds: seconds }),
      })),
    })

  const openExerciseMenu = () =>
    setSheet({
      actions: [
        ...(onMove ? [{ label: 'Mover arriba', onSelect: () => onMove(-1) }, { label: 'Mover abajo', onSelect: () => onMove(1) }] : []),
        { label: 'Quitar ejercicio', danger: true, onSelect: onRemove },
      ],
    })

  return (
    <section className={`card exercise-card${current ? ' current' : ''}`}>
      <header className="exercise-card-head">
        <button className="exercise-title" onClick={onOpen}>
          <ExerciseThumb media={log.media} size={44} />
          <strong>{log.name}</strong>
        </button>
        <button className="icon-btn" onClick={openExerciseMenu} aria-label="Opciones del ejercicio">
          <MoreVertical size={22} />
        </button>
      </header>

      <input
        className="notes-input"
        placeholder="Añadir notas"
        value={log.notes}
        onChange={(e) => onChange({ ...log, notes: e.target.value })}
      />

      {!hideRest && (
        <button className="rest-chip" onClick={openRestMenu}>
          <Timer size={16} /> Descanso: {log.restSeconds === 0 ? 'no' : formatSeconds(log.restSeconds)}
        </button>
      )}

      <div className={`set-grid cols-${valueColumns.length}${live ? ' live' : ''}`}>
        <span className="set-head">{setHeader}</span>
        {live && <span className="set-head">ANTERIOR</span>}
        {valueColumns.map((c) => (
          <span key={c} className="set-head">
            {c}
          </span>
        ))}
        {live && (
          <span className="set-head">
            <Check size={16} />
          </span>
        )}

        {log.sets.map((set, i) => {
          const prev = previous[i]
          const rowClass = set.done ? 'set-cell done' : 'set-cell'
          return [
            <button key={`l${i}`} className={`${rowClass} set-label ${set.type}`} onClick={() => openSetMenu(i)}>
              {labels[i]}
            </button>,
            live && (
              <span key={`p${i}`} className={`${rowClass} set-prev`}>
                {prev ? formatSet(prev, log.kind) : '—'}
              </span>
            ),
            ...(log.kind === 'weight'
              ? [
                  <NumInput
                    key={`w${i}`}
                    className={rowClass}
                    value={set.weight}
                    placeholder={prev?.weight != null ? formatWeight(prev.weight) : '0'}
                    decimal
                    onValue={(weight) => updateSet(i, { weight })}
                  />,
                ]
              : []),
            log.kind === 'time' ? (
              <NumInput
                key={`s${i}`}
                className={rowClass}
                value={set.seconds}
                placeholder={prev?.seconds != null ? String(prev.seconds) : '0'}
                onValue={(seconds) => updateSet(i, { seconds })}
              />
            ) : (
              <NumInput
                key={`r${i}`}
                className={rowClass}
                value={set.reps}
                placeholder={prev?.reps != null ? String(prev.reps) : '0'}
                onValue={(reps) => updateSet(i, { reps })}
              />
            ),
            live && (
              <span key={`c${i}`} className={rowClass}>
                <button className={`check-btn${set.done ? ' on' : ''}`} onClick={() => onToggle?.(i)} aria-label={set.done ? 'Desmarcar serie' : 'Marcar serie hecha'}>
                  <Check size={20} strokeWidth={3} />
                </button>
              </span>
            ),
          ]
        })}
      </div>

      <button className="btn btn-dashed add-set" onClick={() => onChange({ ...log, sets: [...log.sets, nextSet(log.sets)] })}>
        <Plus size={18} /> Añadir serie
      </button>

      {sheet && <ActionSheet title={sheet.title} actions={sheet.actions} onClose={() => setSheet(null)} />}
    </section>
  )
}

interface NumInputProps {
  value: number | null
  placeholder: string
  decimal?: boolean
  className: string
  onValue: (value: number | null) => void
}

/** Casilla numérica que deja escribir "62," sin perder la coma mientras se teclea. */
function NumInput({ value, placeholder, decimal, className, onValue }: NumInputProps) {
  const [text, setText] = useState(value === null ? '' : formatWeight(value))
  const [synced, setSynced] = useState(value)
  // Solo se reescribe el texto cuando el valor cambia desde fuera (p. ej. al marcar con el valor anterior).
  if (value !== synced) {
    setSynced(value)
    if (parseNumber(text) !== value) setText(value === null ? '' : formatWeight(value))
  }
  return (
    <span className={className}>
      <input
        className="set-input"
        inputMode={decimal ? 'decimal' : 'numeric'}
        placeholder={placeholder}
        value={text}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const t = e.target.value.replace(/[^\d.,]/g, '')
          const n = parseNumber(t)
          const next = n === null ? null : decimal ? n : Math.round(n)
          setText(t)
          setSynced(next)
          onValue(next)
        }}
      />
    </span>
  )
}

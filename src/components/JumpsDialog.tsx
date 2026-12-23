import { useState } from 'react'
import { isValidJumps } from '../lib/format'

interface Props {
  title: string
  message: string
  /** 0 = no se sabe: el campo empieza vacío. */
  initial: number
  discardLabel: string
  onSave: (jumps: number) => void
  onDiscard: () => void
}

/** Pide los saltos antes de guardar. No se cierra tocando fuera: se perdería el entrenamiento sin querer. */
export function JumpsDialog({ title, message, initial, discardLabel, onSave, onDiscard }: Props) {
  const [text, setText] = useState(initial > 0 ? String(initial) : '')

  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-modal="true">
        <h2>{title}</h2>
        <p>{message}</p>
        <label className="edit-field">
          Saltos
          <input
            className="number-input"
            type="number"
            inputMode="numeric"
            min={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus={initial === 0}
          />
        </label>
        <div className="dialog-actions">
          <button className="btn btn-outline danger-text" onClick={onDiscard}>
            {discardLabel}
          </button>
          <button className="btn btn-primary" disabled={!isValidJumps(Number(text))} onClick={() => onSave(Number(text))}>
            Guardar
          </button>
        </div>
      </div>
    </div>
  )
}

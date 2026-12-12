import { Check, ChevronDown, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { pushBackHandler } from '../../lib/device'

interface Props {
  /** Título del menú ("Músculo"). */
  title: string
  /** Texto del botón sin filtro ("Todos los músculos"). */
  allLabel: string
  value: string | null
  groups: [string, string[]][]
  labelOf: (value: string) => string
  counts: Map<string, number>
  onChange: (value: string | null) => void
}

/** Filtro en forma de botón que abre un menú inferior con las opciones agrupadas en fichas. */
export function FilterSelect({ title, allLabel, value, groups, labelOf, counts, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const pick = (v: string | null) => {
    onChange(v)
    setOpen(false)
  }

  return (
    <>
      <div className={`filter-pill${value ? ' active' : ''}`}>
        <button className="filter-pill-main" onClick={() => setOpen(true)} aria-haspopup="dialog">
          <span>{value ? labelOf(value) : allLabel}</span>
          {!value && <ChevronDown size={18} />}
        </button>
        {value && (
          <button className="filter-pill-clear" onClick={() => onChange(null)} aria-label={`Quitar filtro de ${title.toLowerCase()}`}>
            <X size={16} strokeWidth={3} />
          </button>
        )}
      </div>
      {open && (
        <FilterSheet title={title} allLabel={allLabel} value={value} groups={groups} labelOf={labelOf} counts={counts} onPick={pick} onClose={() => setOpen(false)} />
      )}
    </>
  )
}

interface SheetProps extends Omit<Props, 'onChange'> {
  onPick: (value: string | null) => void
  onClose: () => void
}

function FilterSheet({ title, allLabel, value, groups, labelOf, counts, onPick, onClose }: SheetProps) {
  useEffect(() => pushBackHandler(onClose), [onClose])
  const total = [...counts.values()].reduce((a, b) => a + b, 0)

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="filter-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <span className="sheet-handle" />
        <header className="filter-sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={22} />
          </button>
        </header>

        <div className="filter-sheet-body">
          <button className={`filter-chip all${value === null ? ' selected' : ''}`} onClick={() => onPick(null)}>
            {value === null && <Check size={16} strokeWidth={3} />}
            {allLabel}
            <small>{total}</small>
          </button>

          {groups.map(([group, values]) => {
            const options = values
              .filter((v) => (counts.get(v) ?? 0) > 0 || v === value)
              .sort((a, b) => labelOf(a).localeCompare(labelOf(b), 'es'))
            if (options.length === 0) return null
            return (
              <section key={group} className="filter-group">
                <h3>{group}</h3>
                <div className="filter-chips">
                  {options.map((v) => (
                    <button key={v} className={`filter-chip${v === value ? ' selected' : ''}`} onClick={() => onPick(v)}>
                      {v === value && <Check size={16} strokeWidth={3} />}
                      {labelOf(v)}
                      <small>{counts.get(v) ?? 0}</small>
                    </button>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}

import { Check, ChevronLeft, Info, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  EQUIPMENT_GROUPS,
  MUSCLE_GROUPS,
  equipmentLabel,
  muscleLabel,
  searchExercises,
  useCatalog,
  type Exercise,
} from '../../gym/catalog'
import { pushBackHandler } from '../../lib/device'
import { ExerciseInfo } from './ExerciseInfo'
import { FilterSelect } from './FilterSelect'
import { ExerciseThumb } from './ExerciseThumb'

const PAGE = 40

interface Props {
  title: string
  /** Ejercicios usados hace poco, para mostrarlos primero. */
  recentIds?: string[]
  /** Con onAdd se eligen varios ejercicios (el botón ⓘ muestra el detalle); sin él, tocar uno llama a onOpen. */
  onAdd?: (exercises: Exercise[]) => void
  onOpen?: (exercise: Exercise) => void
  onClose: () => void
  /** Pantalla completa propia (ruta) en lugar de capa sobre otra pantalla. */
  inline?: boolean
}

export function ExercisePicker({ title, recentIds = [], onAdd, onOpen, onClose, inline }: Props) {
  const catalog = useCatalog()
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<string | null>(null)
  const [equipment, setEquipment] = useState<string | null>(null)
  const [selected, setSelected] = useState<Exercise[]>([])
  const [limit, setLimit] = useState(PAGE)
  const [info, setInfo] = useState<Exercise | null>(null)
  const sentinel = useRef<HTMLDivElement>(null)

  useEffect(() => (inline || info ? undefined : pushBackHandler(onClose)), [inline, info, onClose])

  const filtering = query.trim() !== '' || muscle !== null || equipment !== null
  const results = useMemo(() => (catalog ? searchExercises(catalog, query, muscle, equipment) : []), [catalog, query, muscle, equipment])
  // Cada filtro cuenta cuántos ejercicios quedan con el otro filtro ya puesto.
  const muscleCounts = useMemo(() => countBy(catalog ? searchExercises(catalog, '', null, equipment) : [], (e) => e.target), [catalog, equipment])
  const equipmentCounts = useMemo(() => countBy(catalog ? searchExercises(catalog, '', muscle, null) : [], (e) => e.equipment), [catalog, muscle])
  const recent = useMemo(() => {
    if (!catalog || filtering) return []
    const byId = new Map(catalog.map((e) => [e.id, e]))
    return recentIds.map((id) => byId.get(id)).filter((e): e is Exercise => !!e)
  }, [catalog, filtering, recentIds])

  // Carga más resultados al llegar al final de la lista.
  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) setLimit((l) => l + PAGE)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [catalog])

  const toggle = (e: Exercise) =>
    setSelected((prev) => (prev.some((p) => p.id === e.id) ? prev.filter((p) => p.id !== e.id) : [...prev, e]))

  const row = (e: Exercise) => {
    const checked = selected.some((p) => p.id === e.id)
    return (
      <div key={e.id} className={`exercise-row${checked ? ' checked' : ''}`}>
        <button className="exercise-row-main" onClick={() => (onAdd ? toggle(e) : onOpen?.(e))}>
          <ExerciseThumb media={e.media} />
          <div>
            <strong>{e.name}</strong>
            <span className="muted small">
              {muscleLabel(e.target)} · {equipmentLabel(e.equipment)}
            </span>
          </div>
          {checked && <Check className="row-check" size={22} strokeWidth={3} />}
        </button>
        {onAdd && (
          <button className="icon-btn info-btn" onClick={() => setInfo(e)} aria-label="Ver ejercicio">
            <Info size={20} />
          </button>
        )}
      </div>
    )
  }

  return (
    <div className={inline ? 'screen picker' : 'picker-overlay'}>
      <div className={inline ? 'picker-inner' : 'screen picker'}>
        <header className="top-bar">
          <button className="icon-btn outlined" onClick={onClose} aria-label="Volver">
            {inline ? <ChevronLeft size={22} /> : <X size={22} />}
          </button>
          <h2>{title}</h2>
        </header>

        <label className="search-box">
          <Search size={20} />
          <input
            type="search"
            placeholder="Buscar ejercicio o músculo"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(PAGE)
            }}
            enterKeyHint="search"
          />
        </label>
        <br/> 
        <div className="filter-row">
          <FilterSelect
            title="Músculo"
            allLabel="Todos los músculos"
            value={muscle}
            groups={MUSCLE_GROUPS}
            labelOf={muscleLabel}
            counts={muscleCounts}
            onChange={(v) => {
              setMuscle(v)
              setLimit(PAGE)
            }}
          />
          <FilterSelect
            title="Equipo"
            allLabel="Todo el equipo"
            value={equipment}
            groups={EQUIPMENT_GROUPS}
            labelOf={equipmentLabel}
            counts={equipmentCounts}
            onChange={(v) => {
              setEquipment(v)
              setLimit(PAGE)
            }}
          />
        </div>
        <br />
        {catalog === null && <p className="muted center">Cargando ejercicios…</p>}
        {catalog?.length === 0 && <p className="error-text center">No se pudo cargar la lista de ejercicios.</p>}

        {recent.length > 0 && (
          <>
            <p className="list-heading">Recientes</p>
            <div className="exercise-list">{recent.map(row)}</div>
            <p className="list-heading">Todos</p>
          </>
        )}
        {catalog && catalog.length > 0 && (
          <>
            {filtering && (
              <p className="list-heading">
                {results.length === 1 ? '1 ejercicio' : `${results.length} ejercicios`}
              </p>
            )}
            <div className="exercise-list">{results.slice(0, limit).map(row)}</div>
          </>
        )}
        <div ref={sentinel} />

        {info && <ExerciseInfo exercise={info} onClose={() => setInfo(null)} />}

        {onAdd && selected.length > 0 && (
          <div className="floating-action">
            <button className="btn btn-primary btn-lg" onClick={() => onAdd(selected)}>
              Añadir {selected.length === 1 ? '1 ejercicio' : `${selected.length} ejercicios`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function countBy<T>(list: T[], key: (item: T) => string): Map<string, number> {
  const counts = new Map<string, number>()
  for (const item of list) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1)
  return counts
}

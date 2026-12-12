import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Segmented } from '../../components/Segmented'
import { CircuitSettings } from '../../components/gym/CircuitSettings'
import { ExerciseCard } from '../../components/gym/ExerciseCard'
import { ExerciseInfo } from '../../components/gym/ExerciseInfo'
import { ExercisePicker } from '../../components/gym/ExercisePicker'
import { db } from '../../db'
import { loadCatalog, type Exercise } from '../../gym/catalog'
import { DEFAULT_CIRCUIT, circuitRounds, newExerciseLog, setCircuitRounds, type CircuitConfig, type ExerciseLog, type Routine } from '../../gym/model'
import { saveRoutine, useGymSessions } from '../../gym/store'
import { pushBackHandler } from '../../lib/device'
import { goBack, moveItem, recentExerciseIds } from './helpers'

export function RoutineEditor() {
  const { id } = useParams()
  const isNew = id === 'new'
  const stored = useLiveQuery(() => (isNew ? null : db.routines.get(Number(id)).then((r) => (r && !r.deleted ? r : null))), [id, isNew])
  if (stored === undefined) return <main className="screen" />
  if (!isNew && stored === null)
    return (
      <main className="screen">
        <p className="muted center">Rutina no encontrada.</p>
      </main>
    )
  // La rutina se lee una vez al abrir: mientras se edita manda lo escrito.
  return <RoutineForm key={id} routine={stored} />
}

function RoutineForm({ routine }: { routine: Routine | null }) {
  const isNew = routine === null
  const navigate = useNavigate()
  const sessions = useGymSessions()
  const [name, setName] = useState(routine?.name ?? '')
  const [exercises, setExercises] = useState<ExerciseLog[]>(routine?.exercises ?? [])
  const [circuit, setCircuit] = useState<CircuitConfig | null>(routine?.circuit ?? null)
  const rounds = circuitRounds(exercises) || 3
  const [dirty, setDirty] = useState(false)
  const [picking, setPicking] = useState(false)
  const [info, setInfo] = useState<Exercise | null>(null)
  const [confirmLeave, setConfirmLeave] = useState(false)

  const leave = () => (dirty ? setConfirmLeave(true) : goBack(navigate, '/gym'))
  useEffect(() => (picking || info ? undefined : pushBackHandler(() => (dirty ? setConfirmLeave(true) : goBack(navigate, '/gym')))), [picking, info, dirty, navigate])

  const change = (next: ExerciseLog[]) => {
    setExercises(next)
    setDirty(true)
  }

  const save = async () => {
    await saveRoutine({ id: routine?.id ?? Date.now(), name: name.trim() || 'Rutina', exercises, circuit })
    goBack(navigate, '/gym')
  }

  const openInfo = async (exerciseId: string) => {
    const e = (await loadCatalog()).find((x) => x.id === exerciseId)
    if (e) setInfo(e)
  }

  return (
    <main className="screen routine-editor">
      <header className="top-bar">
        <button className="icon-btn outlined" onClick={leave} aria-label="Volver">
          <ChevronLeft size={22} />
        </button>
        <h2>{isNew ? 'Nueva rutina' : 'Editar rutina'}</h2>
        <button className="btn btn-primary btn-small" onClick={() => void save()}>
          Guardar
        </button>
      </header>

      <input
        className="title-input"
        placeholder="Nombre de la rutina"
        value={name}
        onChange={(e) => {
          setName(e.target.value)
          setDirty(true)
        }}
      />

      <Segmented<boolean>
        options={[
          { value: false, label: 'Series normales' },
          { value: true, label: 'Circuito' },
        ]}
        value={circuit !== null}
        onChange={(on) => {
          setCircuit(on ? (routine?.circuit ?? DEFAULT_CIRCUIT) : null)
          // En circuito todos los ejercicios llevan las mismas rondas.
          if (on) change(setCircuitRounds(exercises, rounds))
          else setDirty(true)
        }}
      />
      {circuit && (
        <CircuitSettings
          circuit={circuit}
          rounds={rounds}
          onChange={(c) => {
            setCircuit(c)
            setDirty(true)
          }}
          onRounds={(n) => change(setCircuitRounds(exercises, n))}
        />
      )}

      {exercises.length === 0 && <p className="muted center">Añade ejercicios para armar tu rutina.</p>}

      {exercises.map((log, i) => (
        <ExerciseCard
          key={log.uid}
          log={log}
          mode="edit"
          hideRest={circuit !== null}
          setHeader={circuit ? 'RONDA' : 'SERIE'}
          onChange={(next) => change(exercises.map((e) => (e.uid === log.uid ? next : e)))}
          onRemove={() => change(exercises.filter((e) => e.uid !== log.uid))}
          onMove={(d) => change(moveItem(exercises, i, d))}
          onOpen={() => void openInfo(log.exerciseId)}
        />
      ))}

      <button className="btn btn-dashed btn-lg" onClick={() => setPicking(true)}>
        <Plus size={22} /> Añadir ejercicio
      </button>

      {picking && (
        <ExercisePicker
          title="Añadir ejercicios"
          recentIds={recentExerciseIds(sessions ?? [])}
          onClose={() => setPicking(false)}
          onAdd={(list) => {
            change([...exercises, ...list.map((e) => newExerciseLog(e, circuit ? rounds : 3))])
            setPicking(false)
          }}
        />
      )}
      {info && <ExerciseInfo exercise={info} onClose={() => setInfo(null)} />}
      {confirmLeave && (
        <ConfirmDialog
          title="¿Salir sin guardar?"
          message="Se perderán los cambios de la rutina."
          confirmLabel="Salir"
          onCancel={() => setConfirmLeave(false)}
          onConfirm={() => goBack(navigate, '/gym')}
        />
      )}
    </main>
  )
}

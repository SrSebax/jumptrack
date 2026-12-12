import { BookOpen, ChevronRight, Clock, Dumbbell, MoreVertical, Play, Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ActionSheet } from '../../components/gym/ActionSheet'
import { totals, type Routine } from '../../gym/model'
import { deleteRoutine, saveRoutine, startWorkout, useActiveWorkout, useGymSessions, useRoutines, routineFromExercises } from '../../gym/store'
import { formatClock, formatDate, formatNumber } from '../../lib/format'
import { useNow } from '../../lib/useNow'

export function GymHome() {
  const navigate = useNavigate()
  const routines = useRoutines()
  const sessions = useGymSessions()
  const active = useActiveWorkout()
  const now = useNow(1000, !!active)
  const [menu, setMenu] = useState<Routine | null>(null)
  const [confirm, setConfirm] = useState<{ title: string; message: string; label: string; run: () => void } | null>(null)

  const begin = (routine?: Routine) => {
    const go = () => {
      startWorkout(routine)
      navigate('/gym/workout')
    }
    if (active)
      setConfirm({
        title: '¿Empezar otro entrenamiento?',
        message: `Tienes "${active.name}" en curso. Si empiezas otro, se descartará.`,
        label: 'Descartar y empezar',
        run: go,
      })
    else go()
  }

  return (
    <main className="screen gym-home">
      <h1>Rutinas</h1>

      {active ? (
        <button className="card active-banner" onClick={() => navigate('/gym/workout')}>
          <span className="live-dot" />
          <div>
            <strong>{active.name}</strong>
            <span className="muted">En curso · {formatClock(now - active.startedAt)}</span>
          </div>
          <ChevronRight size={22} />
        </button>
      ) : (
        <button className="btn btn-primary btn-lg" onClick={() => begin()}>
          <Plus size={22} /> Empezar entrenamiento vacío
        </button>
      )}

      <div className="row">
        <button className="btn btn-secondary" onClick={() => navigate('/gym/routine/new')}>
          <Dumbbell size={20} /> Nueva rutina
        </button>
        <button className="btn btn-secondary" onClick={() => navigate('/gym/exercises')}>
          <BookOpen size={20} /> Ejercicios
        </button>
      </div>

      <h3 className="section-title">Mis rutinas {routines && routines.length > 0 && <span className="muted">({routines.length})</span>}</h3>
      {routines?.length === 0 && (
        <div className="card empty-card">
          <Dumbbell size={28} />
          <p>Crea una rutina con tus ejercicios, series y pesos para empezarla con un toque.</p>
        </div>
      )}
      {routines?.map((r) => (
        <section key={r.id} className="card routine-card">
          <div className="routine-head">
            <strong>{r.name}</strong>
            <button className="icon-btn" onClick={() => setMenu(r)} aria-label="Opciones de la rutina">
              <MoreVertical size={22} />
            </button>
          </div>
          <p className="muted routine-exercises">{r.exercises.map((e) => e.name).join(', ') || 'Sin ejercicios'}</p>
          <button className="btn btn-primary" disabled={r.exercises.length === 0} onClick={() => begin(r)}>
            <Play size={18} fill="currentColor" /> Empezar rutina
          </button>
        </section>
      ))}

      {sessions && sessions.length > 0 && (
        <>
          <h3 className="section-title">Entrenamientos recientes</h3>
          {sessions.slice(0, 5).map((s) => {
            const t = totals(s.exercises)
            return (
              <button key={s.id} className="card day-card" onClick={() => navigate(`/gym/session/${s.id}`)}>
                <div>
                  <p className="muted">{formatDate(new Date(s.id), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                  <strong>{s.name}</strong>
                  <p className="muted small">
                    {s.exercises.length} ejercicios · {t.sets} series{t.volume > 0 && ` · ${formatNumber(t.volume)} kg`}
                  </p>
                </div>
                <span className="day-time">
                  <Clock size={14} /> {formatClock(s.durationMs)}
                </span>
              </button>
            )
          })}
          {sessions.length > 5 && (
            <button className="btn btn-text" onClick={() => navigate('/gym/history')}>
              Ver todo el historial
            </button>
          )}
        </>
      )}

      {menu && (
        <ActionSheet
          title={menu.name}
          onClose={() => setMenu(null)}
          actions={[
            { label: 'Editar rutina', onSelect: () => navigate(`/gym/routine/${menu.id}`) },
            {
              label: 'Duplicar',
              onSelect: () => void saveRoutine({ id: Date.now(), name: `${menu.name} (copia)`, exercises: routineFromExercises(menu.exercises) }),
            },
            {
              label: 'Eliminar rutina',
              danger: true,
              onSelect: () =>
                setConfirm({
                  title: '¿Eliminar rutina?',
                  message: `Se eliminará "${menu.name}". Tu historial de entrenamientos no se borra.`,
                  label: 'Eliminar',
                  run: () => void deleteRoutine(menu),
                }),
            },
          ]}
        />
      )}
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.label}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            setConfirm(null)
            confirm.run()
          }}
        />
      )}
    </main>
  )
}

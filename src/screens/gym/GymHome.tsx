import { BookOpen, CalendarCheck, ChevronRight, Clock, Dumbbell, ListPlus, MoreVertical, Play, Plus, Repeat, Weight } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ActionSheet } from '../../components/gym/ActionSheet'
import { ExerciseThumb } from '../../components/gym/ExerciseThumb'
import { SessionCard } from '../../components/gym/SessionCard'
import { circuitRounds, totals, type Routine } from '../../gym/model'
import { deleteRoutine, saveRoutine, startWorkout, useActiveWorkout, useGymSessions, useRoutines, routineFromExercises } from '../../gym/store'
import { todayEpochDay, weekStart } from '../../lib/dates'
import { formatClock, formatNumber } from '../../lib/format'
import { useNow } from '../../lib/useNow'

export function GymHome() {
  const navigate = useNavigate()
  const routines = useRoutines()
  const sessions = useGymSessions()
  const active = useActiveWorkout()
  const now = useNow(1000, !!active)
  const [menu, setMenu] = useState<Routine | null>(null)
  const monday = weekStart(todayEpochDay())
  const week = (sessions ?? []).filter((s) => s.epochDay >= monday)
  const weekTotals = totals(week.flatMap((s) => s.exercises))
  const weekMs = week.reduce((sum, s) => sum + s.durationMs, 0)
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
      <header>
        <p className="eyebrow">Gimnasio</p>
        <h1>Rutinas</h1>
      </header>

      <section className="card week-card">
        <span className="eyebrow">Esta semana</span>
        <div className="stat-tiles">
          <div className="tile center">
            <CalendarCheck size={18} className="tile-icon" />
            <strong>{week.length}</strong>
            <span className="muted">{week.length === 1 ? 'Entreno' : 'Entrenos'}</span>
          </div>
          <div className="tile center">
            <Weight size={18} className="tile-icon" />
            <strong>{formatCompact(weekTotals.volume)}</strong>
            <span className="muted">Kilos</span>
          </div>
          <div className="tile center">
            <Clock size={18} className="tile-icon" />
            <strong>{formatHours(weekMs)}</strong>
            <span className="muted">Tiempo</span>
          </div>
        </div>
      </section>

      {active ? (
        <button className="card active-banner" onClick={() => navigate('/gym/workout')}>
          <span className="live-dot" />
          <div>
            <strong>{active.name}</strong>
            <span className="muted">En curso · {formatClock(now - active.startedAt)}</span>
          </div>
          <span className="active-banner-cta">
            Continuar <ChevronRight size={18} />
          </span>
        </button>
      ) : null}

      <div className="row start-buttons">
        <button className="start-btn primary" onClick={() => begin()}>
          <span className="start-icon">
            <Plus size={22} />
          </span>
          <span>
            <strong>Vacío</strong>
            <small>Sin plan</small>
          </span>
        </button>
        <button className="start-btn" onClick={() => navigate('/gym/routine/new')}>
          <span className="start-icon">
            <ListPlus size={20} />
          </span>
          <span>
            <strong>Rutina</strong>
            <small>Arma tu plan</small>
          </span>
        </button>
      </div>

      <button className="card link-card" onClick={() => navigate('/gym/exercises')}>
        <span className="card-icon cyan">
          <BookOpen size={20} />
        </span>
        <div>
          <strong>Biblioteca de ejercicios</strong>
          <span className="muted small">1.300+ con animación y técnica</span>
        </div>
        <ChevronRight size={20} className="muted" />
      </button>

      <div className="section-head">
        <h3 className="eyebrow">Mis rutinas {routines && routines.length > 0 && `· ${routines.length}`}</h3>
      </div>
      {routines?.length === 0 && (
        <div className="card empty-card">
          <span className="card-icon">
            <Dumbbell size={24} />
          </span>
          <strong>Aún no tienes rutinas</strong>
          <p className="muted small">Crea una con tus ejercicios, series y pesos para empezarla con un toque.</p>
        </div>
      )}
      {routines?.map((r) => {
        const sets = r.exercises.reduce((n, e) => n + e.sets.length, 0)
        return (
          <section key={r.id} className="card routine-card">
            <div className="routine-head">
              <div>
                <strong>{r.name}</strong>
                <span className="muted small">
                  {r.exercises.length === 1 ? '1 ejercicio' : `${r.exercises.length} ejercicios`} ·{' '}
                  {r.circuit ? `${circuitRounds(r.exercises)} rondas` : `${sets} series`}
                </span>
                {r.circuit && (
                  <span className="circuit-badge">
                    <Repeat size={14} /> Circuito
                  </span>
                )}
              </div>
              <button className="icon-btn" onClick={() => setMenu(r)} aria-label="Opciones de la rutina">
                <MoreVertical size={22} />
              </button>
            </div>
            {r.exercises.length > 0 && (
              <div className="thumb-stack">
                {r.exercises.slice(0, 5).map((e) => (
                  <ExerciseThumb key={e.uid} media={e.media} size={40} />
                ))}
                {r.exercises.length > 5 && <span className="thumb-more">+{r.exercises.length - 5}</span>}
                <p className="muted small routine-exercises">{r.exercises.map((e) => e.name).join(' · ')}</p>
              </div>
            )}
            <button className="btn btn-primary" disabled={r.exercises.length === 0} onClick={() => begin(r)}>
              <Play size={18} fill="currentColor" /> Empezar rutina
            </button>
          </section>
        )
      })}

      {sessions && sessions.length > 0 && (
        <>
          <div className="section-head">
            <h3 className="eyebrow">Recientes</h3>
            {sessions.length > 3 && (
              <button className="link-btn" onClick={() => navigate('/gym/history')}>
                Ver historial <ChevronRight size={16} />
              </button>
            )}
          </div>
          {sessions.slice(0, 3).map((s) => (
            <SessionCard key={s.id} session={s} onClick={() => navigate(`/gym/session/${s.id}`)} />
          ))}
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

/** "1.050" o "12,4 mil" para que quepa en la ficha. */
function formatCompact(n: number): string {
  return n >= 100_000 ? `${formatNumber(n / 1000)} mil` : formatNumber(n)
}

/** "45 min" o "2 h 15". */
function formatHours(ms: number): string {
  const minutes = Math.round(ms / 60_000)
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
}

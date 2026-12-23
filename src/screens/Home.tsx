import { CalendarRange, Check, ChevronRight, CloudOff, Flame, Gem, Heart, ListOrdered, Moon, PencilLine, Play, Settings, Timer, Trophy, Zap } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { ProgressRing } from '../components/ProgressRing'
import { LogWorkoutDialog } from '../components/WorkoutDialog'
import { signInWithGoogle, useCloud } from '../lib/cloud'
import { fromEpochDay, weekStart } from '../lib/dates'
import { formatDate, formatNumber, pluralDays } from '../lib/format'
import { useDailyGoal } from '../lib/settings'
import { useStats } from '../lib/useStats'
import { FREE_MODE, configToSearch } from '../training/config'

const WEEK_DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export function Home() {
  const stats = useStats()
  const dailyGoal = useDailyGoal()
  const navigate = useNavigate()
  const [logging, setLogging] = useState(false)
  const { ready, user } = useCloud()
  const firstName = user?.name?.split(' ')[0]
  const monday = weekStart(stats.today)
  const progress = Math.min(1, stats.todayJumps / dailyGoal)

  // Mientras carga la base de datos no se pinta la racha, para que no parpadee vacía.
  if (!stats.loaded) return <main className="screen home" />

  return (
    <main className="screen home">
      <header className="home-header">
        <div>
          <p className="eyebrow">{formatDate(fromEpochDay(stats.today), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>{firstName ? `¡A saltar, ${firstName}!` : '¡A saltar!'}</h1>
        </div>
        {user ? (
          <button className="avatar-btn" onClick={() => navigate('/settings')} aria-label="Perfil y ajustes">
            <Avatar name={user.name} photoUrl={user.photoUrl} size={52} />
          </button>
        ) : (
          <button className="icon-btn outlined" onClick={() => navigate('/settings')} aria-label="Ajustes">
            <Settings size={22} />
          </button>
        )}
      </header>

      {ready && !user && (
        <button className="card backup-banner" onClick={() => void signInWithGoogle()}>
          <CloudOff size={20} />
          <span>Inicia sesión para respaldar tus saltos</span>
          <ChevronRight size={20} />
        </button>
      )}

      <section className="card streak-card">
        <div className="streak-head">
          <div className="flame-tile">
            <Flame size={26} />
          </div>
          <div>
            <div className="streak-days">{pluralDays(stats.currentStreak)}</div>
            <div className="muted">Racha actual · Mejor: {pluralDays(stats.bestStreak)}</div>
          </div>
          <button className="wallet-pill" onClick={() => navigate('/rewards')} aria-label="Puntos y vidas">
            <Gem size={16} />
            {formatNumber(stats.points)}
            <Heart size={16} className="heart" fill="currentColor" />
            {stats.lives}
          </button>
        </div>
        <div className="week-dots">
          {WEEK_DAYS.map((label, i) => {
            const day = monday + i
            const trained = stats.trainedDays.has(day)
            const state = trained
              ? 'done'
              : stats.lifeDays.has(day)
                ? 'life'
                : stats.restDays.has(day)
                  ? 'rest'
                  : day === stats.today
                    ? 'today'
                    : 'pending'
            return (
              <div key={i} className="week-dot">
                <span className="muted">{label}</span>
                <i className={state}>
                  {state === 'done' && <Check size={18} strokeWidth={3} />}
                  {state === 'life' && <Heart size={16} fill="currentColor" />}
                  {state === 'rest' && <Moon size={16} fill="currentColor" />}
                </i>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card today-card">
        <div className="today-main">
          <div className="today-text">
            <span className="eyebrow">Saltos de hoy</span>
            <div className="today-jumps">{formatNumber(stats.todayJumps)}</div>
            <span className={progress >= 1 ? 'goal-done' : 'muted'}>
              {progress >= 1 ? '¡Meta cumplida!' : `de ${formatNumber(dailyGoal)} · faltan ${formatNumber(dailyGoal - stats.todayJumps)}`}
            </span>
          </div>
          <ProgressRing value={progress}>
            {progress >= 1 ? <Trophy size={30} /> : <strong>{Math.floor(progress * 100)}%</strong>}
          </ProgressRing>
        </div>
        <div className="row">
          <div className="tile">
            <span className="tile-label">
              <CalendarRange size={16} /> Esta semana
            </span>
            <strong>{formatNumber(stats.weekJumps)}</strong>
          </div>
          <div className="tile">
            <span className="tile-label">
              <Zap size={16} /> Mejor minuto
            </span>
            <strong>{formatNumber(stats.bestMinute)}</strong>
          </div>
        </div>
      </section>

      <div className="row start-buttons">
        <button className="start-btn primary" onClick={() => navigate(`/training?${configToSearch(FREE_MODE)}`)}>
          <span className="start-icon">
            <Play size={20} fill="currentColor" />
          </span>
          <span>
            <strong>Libre</strong>
            <small>Sin metas</small>
          </span>
        </button>
        <button className="start-btn" onClick={() => navigate('/series')}>
          <span className="start-icon">
            <ListOrdered size={20} />
          </span>
          <span>
            <strong>Series</strong>
            <small>Con plan</small>
          </span>
        </button>
      </div>
      <div className="row start-buttons">
        <button className="start-btn" onClick={() => navigate(`/training?${configToSearch({ ...FREE_MODE, camera: false })}`)}>
          <span className="start-icon">
            <Timer size={20} />
          </span>
          <span>
            <strong>Reloj</strong>
            <small>Sin cámara</small>
          </span>
        </button>
        <button className="start-btn" onClick={() => setLogging(true)}>
          <span className="start-icon">
            <PencilLine size={20} />
          </span>
          <span>
            <strong>A mano</strong>
            <small>Ya salté</small>
          </span>
        </button>
      </div>
      {logging && <LogWorkoutDialog day={stats.today} onClose={() => setLogging(false)} />}
    </main>
  )
}

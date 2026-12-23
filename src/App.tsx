import { CalendarDays, ChartColumn, ChevronRight, Dumbbell, House, Timer } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { BrowserRouter, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { RecoverTraining } from './components/RecoverTraining'
import { useActiveWorkout } from './gym/store'
import { useCloud, useLoginSkipped } from './lib/cloud'
import { useReminderSync } from './lib/reminder'
import { useStreakGuard } from './lib/streakGuard'
import { useWidgetSync } from './lib/widget'
import { Calendar } from './screens/Calendar'
import { Home } from './screens/Home'
import { Progress } from './screens/Progress'
import { Rewards } from './screens/Rewards'
import { SettingsScreen } from './screens/Settings'
import { SeriesSetup } from './screens/SeriesSetup'
import { Summary } from './screens/Summary'
import { Welcome } from './screens/Welcome'
import { ActiveWorkout } from './screens/gym/ActiveWorkout'
import { ExerciseLibrary, ExerciseScreen } from './screens/gym/ExerciseRoutes'
import { GymHistory } from './screens/gym/GymHistory'
import { GymHome } from './screens/gym/GymHome'
import { RoutineEditor } from './screens/gym/RoutineEditor'
import { SessionView } from './screens/gym/SessionView'

// MediaPipe es pesado: solo se descarga al entrar a entrenar.
const Training = lazy(() => import('./screens/Training').then((m) => ({ default: m.Training })))

const TABS = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/series', label: 'Entrenar', icon: Timer },
  { to: '/gym', label: 'Rutinas', icon: Dumbbell },
  { to: '/calendar', label: 'Calendario', icon: CalendarDays },
  { to: '/progress', label: 'Progreso', icon: ChartColumn },
]

/** Aviso de entrenamiento de gimnasio en curso, encima de las pestañas (menos en la de Rutinas, que ya lo muestra). */
function ActiveWorkoutPill() {
  const workout = useActiveWorkout()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  if (!workout || pathname === '/gym') return null
  return (
    <button className="workout-pill" onClick={() => navigate('/gym/workout')}>
      <span className="live-dot" />
      <span>{workout.name} en curso</span>
      <ChevronRight size={20} />
    </button>
  )
}

function TabLayout() {
  const workout = useActiveWorkout()
  return (
    <div className={workout ? 'tab-layout with-pill' : 'tab-layout'}>
      <Outlet />
      <ActiveWorkoutPill />
      <nav className="bottom-nav">
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end replace={to !== "/series"}>
            <span className="nav-icon">
              <Icon size={22} />
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  useWidgetSync()
  useReminderSync()
  useStreakGuard()
  const cloud = useCloud()
  const loginSkipped = useLoginSkipped()

  // Mientras se restaura la sesión no se pinta nada, para no mostrar el login un instante a quien ya entró.
  if (!cloud.ready || loginSkipped === undefined) return null
  if (!cloud.user && !loginSkipped) return <Welcome />

  return (
    <BrowserRouter>
      <RecoverTraining />
      <Routes>
        <Route element={<TabLayout />}>
          <Route index element={<Home />} />
          <Route path="series" element={<SeriesSetup />} />
          <Route path="gym" element={<GymHome />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="progress" element={<Progress />} />
        </Route>
        <Route path="gym/workout" element={<ActiveWorkout />} />
        <Route path="gym/routine/:id" element={<RoutineEditor />} />
        <Route path="gym/session/:id" element={<SessionView />} />
        <Route path="gym/history" element={<GymHistory />} />
        <Route path="gym/exercises" element={<ExerciseLibrary />} />
        <Route path="gym/exercise/:id" element={<ExerciseScreen />} />
        <Route path="settings" element={<SettingsScreen />} />
        <Route path="rewards" element={<Rewards />} />
        <Route
          path="training"
          element={
            <Suspense fallback={<main className="training" />}>
              <Training />
            </Suspense>
          }
        />
        <Route path="summary/:id" element={<Summary />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  )
}

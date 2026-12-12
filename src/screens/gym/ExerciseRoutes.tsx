import { useNavigate, useParams } from 'react-router-dom'
import { ExerciseInfo } from '../../components/gym/ExerciseInfo'
import { ExercisePicker } from '../../components/gym/ExercisePicker'
import { useCatalog } from '../../gym/catalog'
import { useGymSessions } from '../../gym/store'
import { goBack, recentExerciseIds } from './helpers'

/** Biblioteca de ejercicios: buscar y abrir. */
export function ExerciseLibrary() {
  const navigate = useNavigate()
  const sessions = useGymSessions()
  return (
    <ExercisePicker
      inline
      title="Ejercicios"
      recentIds={recentExerciseIds(sessions ?? [])}
      onOpen={(e) => navigate(`/gym/exercise/${e.id}`)}
      onClose={() => goBack(navigate, '/gym')}
    />
  )
}

export function ExerciseScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const catalog = useCatalog()
  const exercise = catalog?.find((e) => e.id === id)
  if (!catalog) return <main className="screen" />
  if (!exercise)
    return (
      <main className="screen">
        <p className="muted center">Ejercicio no encontrado.</p>
      </main>
    )
  return <ExerciseInfo inline exercise={exercise} onClose={() => goBack(navigate, '/gym')} />
}

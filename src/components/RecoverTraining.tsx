import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatClock, formatDate } from '../lib/format'
import { clearDraft, readDraft, saveWorkout } from '../training/draft'
import { JumpsDialog } from './JumpsDialog'

/** Al abrir la app, ofrece guardar el entrenamiento que quedó a medias si el sistema la cerró. */
export function RecoverTraining() {
  const navigate = useNavigate()
  // Se lee una sola vez, al abrir: después el borrador es del entrenamiento en curso.
  const [draft, setDraft] = useState(readDraft)
  if (!draft) return null

  const when = formatDate(new Date(draft.startedAt), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
  return (
    <JumpsDialog
      title="Recuperar entrenamiento"
      message={`${when} · ${formatClock(draft.durationMs)}. La app se cerró antes de terminarlo. ${draft.jumps > 0 ? 'Revisa los saltos y guárdalo.' : '¿Cuántos saltos hiciste?'}`}
      initial={draft.jumps}
      discardLabel="Descartar"
      onDiscard={() => {
        clearDraft(draft.startedAt)
        setDraft(null)
      }}
      onSave={(jumps) => {
        setDraft(null)
        void saveWorkout({ ...draft, jumps }).then((id) => navigate(`/summary/${id}`, { state: { fromTraining: true } }))
      }}
    />
  )
}

import { Dumbbell } from 'lucide-react'
import { useState } from 'react'
import { gifUrl, thumbUrl } from '../../gym/catalog'

interface Props {
  media: string
  size?: number
  animated?: boolean
}

/** Miniatura del ejercicio; sin internet muestra un icono. */
export function ExerciseThumb({ media, size = 48, animated = false }: Props) {
  const [failed, setFailed] = useState(false)
  return (
    <span className="exercise-thumb" style={{ width: size, height: size }}>
      {failed ? (
        <Dumbbell size={size * 0.45} />
      ) : (
        <img src={animated ? gifUrl(media) : thumbUrl(media)} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      )}
    </span>
  )
}

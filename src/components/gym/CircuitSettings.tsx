import { Repeat } from 'lucide-react'
import { formatSeconds, type CircuitConfig } from '../../gym/model'
import { Stepper } from '../Stepper'

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

interface Props {
  circuit: CircuitConfig
  rounds: number
  onChange: (circuit: CircuitConfig) => void
  onRounds: (rounds: number) => void
}

/** Ajustes del circuito: rondas y descansos. */
export function CircuitSettings({ circuit, rounds, onChange, onRounds }: Props) {
  return (
    <section className="circuit-settings">
      <p className="circuit-hint">
        <Repeat size={18} />
        <span>Haces una serie de cada ejercicio, en orden, y al terminar la ronda vuelves a empezar.</span>
      </p>
      <Stepper label="Rondas" value={String(rounds)} onMinus={() => onRounds(clamp(rounds - 1, 1, 20))} onPlus={() => onRounds(clamp(rounds + 1, 1, 20))} />
      <Stepper
        label="Descanso entre ejercicios"
        value={circuit.restBetweenExercises === 0 ? 'Sin descanso' : formatSeconds(circuit.restBetweenExercises)}
        onMinus={() => onChange({ ...circuit, restBetweenExercises: clamp(circuit.restBetweenExercises - 5, 0, 180) })}
        onPlus={() => onChange({ ...circuit, restBetweenExercises: clamp(circuit.restBetweenExercises + 5, 0, 180) })}
      />
      <Stepper
        label="Descanso entre rondas"
        value={circuit.restBetweenRounds === 0 ? 'Sin descanso' : formatSeconds(circuit.restBetweenRounds)}
        onMinus={() => onChange({ ...circuit, restBetweenRounds: clamp(circuit.restBetweenRounds - 15, 0, 600) })}
        onPlus={() => onChange({ ...circuit, restBetweenRounds: clamp(circuit.restBetweenRounds + 15, 0, 600) })}
      />
    </section>
  )
}

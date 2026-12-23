import { CalendarCheck, Flame, Gauge, Trophy, Zap, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Segmented } from '../components/Segmented'
import { fromEpochDay } from '../lib/dates'
import { formatDate, formatNumber, pluralDays } from '../lib/format'
import { progressBuckets, type Bucket, type Period } from '../lib/progress'
import { personalRecords, type PersonalRecord } from '../lib/records'
import { useStats } from '../lib/useStats'

export function Progress() {
  const stats = useStats()
  const [period, setPeriod] = useState<Period>('week')
  // Periodo tocado en las gráficas; por defecto, el actual.
  const [picked, setPicked] = useState<number | null>(null)

  if (!stats.loaded) return <main className="screen" />

  const buckets = progressBuckets(stats.workouts, stats.today, period)
  const selected = picked ?? buckets.length - 1
  const records = personalRecords(stats.workouts)
  const chart = { buckets, period, selected, onSelect: setPicked }

  return (
    <main className="screen progress-screen">
      <h1>Progreso</h1>

      {stats.workouts.length === 0 ? (
        <section className="card empty-card">
          <strong>Aún no hay saltos</strong>
          <p className="muted">Cuando entrenes, aquí verás cómo avanzas y tus récords.</p>
        </section>
      ) : (
        <>
          <Segmented<Period>
            options={[
              { value: 'week', label: '12 semanas' },
              { value: 'month', label: '12 meses' },
            ]}
            value={period}
            onChange={(next) => {
              setPeriod(next)
              setPicked(null)
            }}
          />
          <JumpsChart {...chart} />
          <PaceChart {...chart} />

          <h3 className="section-title">Récords</h3>
          <section className="card record-list">
            <RecordRow icon={Zap} label="Mejor minuto" record={records.minute} unit="saltos" />
            <RecordRow icon={CalendarCheck} label="Mejor día" record={records.day} unit="saltos" />
            <RecordRow icon={Trophy} label="Mejor entrenamiento" record={records.workout} unit="saltos" />
            <RecordRow icon={Gauge} label="Mayor velocidad" record={records.pace} unit="saltos/min" />
            <div className="record-row">
              <Flame size={20} />
              <span>Mejor racha</span>
              <strong>{pluralDays(stats.bestStreak)}</strong>
            </div>
          </section>
        </>
      )}
    </main>
  )
}

function RecordRow({ icon: Icon, label, record, unit }: { icon: LucideIcon; label: string; record: PersonalRecord | null; unit: string }) {
  return (
    <div className="record-row">
      <Icon size={20} />
      <span>
        {label}
        {record && <small className="muted">{formatDate(fromEpochDay(record.epochDay), { day: 'numeric', month: 'short', year: 'numeric' })}</small>}
      </span>
      <strong>{record ? `${formatNumber(record.value)} ${unit}` : '—'}</strong>
    </div>
  )
}

interface ChartProps {
  buckets: Bucket[]
  period: Period
  selected: number
  onSelect: (index: number) => void
}

function bucketName(bucket: Bucket, period: Period): string {
  const date = fromEpochDay(bucket.start)
  return period === 'month'
    ? formatDate(date, { month: 'long', year: 'numeric' })
    : `Semana del ${formatDate(date, { day: 'numeric', month: 'short' })}`
}

function JumpsChart(props: ChartProps) {
  const { buckets, period, selected } = props
  const max = Math.max(1, ...buckets.map((b) => b.jumps))
  return (
    <section className="card chart-card">
      <ChartHead title="Saltos" value={formatNumber(buckets[selected].jumps)} detail={bucketName(buckets[selected], period)} />
      <div className="chart-plot">
        {buckets.map((b, i) => (
          <i key={b.start} className={i === selected ? 'chart-bar selected' : 'chart-bar'} style={{ height: `${(b.jumps / max) * 100}%` }} />
        ))}
        <HitTargets {...props} describe={(b) => `${formatNumber(b.jumps)} saltos`} />
      </div>
      <ChartAxis {...props} />
    </section>
  )
}

function PaceChart(props: ChartProps) {
  const { buckets, period, selected } = props
  const values = buckets.flatMap((b) => (b.pace === null ? [] : [b.pace]))
  if (values.length === 0) return null
  // La velocidad varía poco: el eje se ajusta al rango, con margen, y se rotula para que no engañe.
  const low = Math.max(0, Math.floor((Math.min(...values) - 5) / 10) * 10)
  const high = Math.ceil((Math.max(...values) + 5) / 10) * 10
  const x = (i: number) => ((i + 0.5) / buckets.length) * 100
  const y = (pace: number) => (1 - (pace - low) / (high - low)) * 100
  const points = buckets.flatMap((b, i) => (b.pace === null ? [] : [{ i, x: x(i), y: y(b.pace) }]))
  const pace = buckets[selected].pace

  return (
    <section className="card chart-card">
      <ChartHead title="Saltos por minuto" value={pace === null ? '—' : formatNumber(pace)} detail={bucketName(buckets[selected], period)} />
      <div className="chart-plot line">
        <span className="chart-scale top">{high}</span>
        <span className="chart-scale bottom">{low}</span>
        <i className="chart-cursor" style={{ left: `${x(selected)}%` }} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} vectorEffect="non-scaling-stroke" />
        </svg>
        {points.map((p) => (
          <i key={p.i} className={p.i === selected ? 'chart-dot selected' : 'chart-dot'} style={{ left: `${p.x}%`, top: `${p.y}%` }} />
        ))}
        <HitTargets {...props} describe={(b) => (b.pace === null ? 'sin datos' : `${b.pace} saltos por minuto`)} />
      </div>
      <ChartAxis {...props} />
    </section>
  )
}

function ChartHead({ title, value, detail }: { title: string; value: string; detail: string }) {
  return (
    <header className="chart-head">
      <div>
        <h3>{title}</h3>
        <span className="muted small">{detail}</span>
      </div>
      <strong>{value}</strong>
    </header>
  )
}

/** Columnas táctiles de alto completo: mucho más fáciles de tocar que la barra o el punto. */
function HitTargets({ buckets, period, selected, onSelect, describe }: ChartProps & { describe: (bucket: Bucket) => string }) {
  return (
    <div className="chart-hits">
      {buckets.map((b, i) => (
        <button
          key={b.start}
          aria-label={`${bucketName(b, period)}: ${describe(b)}`}
          aria-pressed={i === selected}
          onClick={() => onSelect(i)}
          onPointerEnter={(e) => e.pointerType === 'mouse' && onSelect(i)}
        />
      ))}
    </div>
  )
}

/** Una etiqueta cada tres periodos, contando desde el actual, para que no se encimen. */
function ChartAxis({ buckets, period }: ChartProps) {
  return (
    <div className="chart-axis" aria-hidden="true">
      {buckets.map((b, i) => (
        <span key={b.start}>
          {(buckets.length - 1 - i) % 3 === 0 &&
            formatDate(fromEpochDay(b.start), period === 'month' ? { month: 'short' } : { day: 'numeric', month: 'short' })}
        </span>
      ))}
    </div>
  )
}

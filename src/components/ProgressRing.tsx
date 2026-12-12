import type { ReactNode } from 'react'

interface Props {
  /** 0 a 1. */
  value: number
  size?: number
  stroke?: number
  children?: ReactNode
}

/** Anillo de progreso con contenido en el centro. */
export function ProgressRing({ value, size = 104, stroke = 10, children }: Props) {
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  const clamped = Math.min(1, Math.max(0, value))
  return (
    <div className="progress-ring" style={{ width: size, height: size }} role="progressbar" aria-valuenow={Math.round(clamped * 100)}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--lime-light)" />
            <stop offset="100%" stopColor="var(--lime-deep)" />
          </linearGradient>
        </defs>
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" />
        <circle
          className="ring-value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          fill="none"
          stroke="url(#ring-gradient)"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="progress-ring-center">{children}</div>
    </div>
  )
}

import { cn } from '../lib/utils'

export interface ChartPoint {
  label: string
  value: number
  secondary?: number
}

/**
 * A small, dependency-free line chart. Deliberately restrained: one series
 * (plus an optional second for things like blood pressure) and no clutter.
 */
export function LineChart({
  points,
  unit,
  secondaryLabel,
  primaryLabel = 'Value',
  color = '#1F7049',
  className,
}: {
  points: ChartPoint[]
  unit?: string
  primaryLabel?: string
  secondaryLabel?: string
  color?: string
  className?: string
}) {
  const width = 320
  const height = 150
  const pad = { top: 14, right: 12, bottom: 24, left: 34 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom

  const values = points.flatMap((p) => [p.value, ...(p.secondary !== undefined ? [p.secondary] : [])])
  let min = Math.min(...values)
  let max = Math.max(...values)
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    min = 0
    max = 1
  }
  if (min === max) {
    min -= 1
    max += 1
  }
  const spread = max - min
  min -= spread * 0.08
  max += spread * 0.08

  const x = (index: number) => pad.left + (points.length <= 1 ? innerW / 2 : (index / (points.length - 1)) * innerW)
  const y = (value: number) => pad.top + (1 - (value - min) / (max - min)) * innerH

  const line = (key: 'value' | 'secondary') =>
    points
      .map((point, index) => {
        const value = point[key]
        if (value === undefined) return null
        return `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(value).toFixed(1)}`
      })
      .filter(Boolean)
      .join(' ')

  const area = `${line('value')} L${x(points.length - 1).toFixed(1)},${(pad.top + innerH).toFixed(1)} L${x(0).toFixed(1)},${(pad.top + innerH).toFixed(1)} Z`

  const first = points[0]?.label
  const last = points[points.length - 1]?.label
  const latest = points[points.length - 1]

  return (
    <figure
      className={cn('m-0', className)}
      role="img"
      aria-label={`${primaryLabel} chart. Latest ${latest ? `${latest.value}${latest.secondary !== undefined ? ` over ${latest.secondary}` : ''} ${unit ?? ''}` : 'no data'}.`}
    >
      <figcaption className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[0.78rem] font-semibold text-muted">{primaryLabel}</span>
        {latest && (
          <span className="font-display text-[1.05rem] font-semibold text-ink tabular">
            {latest.value}
            {latest.secondary !== undefined && <span className="text-muted">/{latest.secondary}</span>}
            {unit && <span className="ml-1 text-[0.75rem] font-normal text-muted">{unit}</span>}
          </span>
        )}
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" className="block" aria-hidden="true">
        <defs>
          <linearGradient id={`fade-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.18" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((ratio) => {
          const value = max - (max - min) * ratio
          const yy = pad.top + innerH * ratio
          return (
            <g key={ratio}>
              <line x1={pad.left} x2={width - pad.right} y1={yy} y2={yy} stroke="#E6E8E2" strokeDasharray={ratio === 1 ? '0' : '3 4'} />
              <text x={pad.left - 6} y={yy + 3} textAnchor="end" fontSize="8" fill="#5B6A61">
                {Math.round(value)}
              </text>
            </g>
          )
        })}
        {points.length > 1 && <path d={area} fill={`url(#fade-${color.replace('#', '')})`} />}
        {points.some((p) => p.secondary !== undefined) && (
          <path d={line('secondary')} fill="none" stroke="#B45309" strokeWidth="1.6" strokeDasharray="4 3" strokeLinecap="round" />
        )}
        <path d={line('value')} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => (
          <g key={`${point.label}-${index}`}>
            <circle cx={x(index)} cy={y(point.value)} r="2.8" fill="#fff" stroke={color} strokeWidth="1.8">
              <title>{`${point.label}: ${point.value}${point.secondary !== undefined ? `/${point.secondary}` : ''} ${unit ?? ''}`}</title>
            </circle>
            {point.secondary !== undefined && <circle cx={x(index)} cy={y(point.secondary)} r="2" fill="#B45309" />}
          </g>
        ))}
        {first && (
          <text x={pad.left} y={height - 6} fontSize="8" fill="#5B6A61">
            {first}
          </text>
        )}
        {last && last !== first && (
          <text x={width - pad.right} y={height - 6} fontSize="8" fill="#5B6A61" textAnchor="end">
            {last}
          </text>
        )}
      </svg>
      {secondaryLabel && (
        <div className="mt-1 flex flex-wrap gap-3 text-[0.72rem] text-muted">
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full" style={{ backgroundColor: color }} /> {primaryLabel}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-warn" /> {secondaryLabel}
          </span>
        </div>
      )}
    </figure>
  )
}

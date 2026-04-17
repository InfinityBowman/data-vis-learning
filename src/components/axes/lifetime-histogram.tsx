import { useMemo } from 'react'
import * as d3 from 'd3'
import { pi4Issues } from '@/lib/data'

export type HistScale = 'linear' | 'log10' | 'log2'

const WIDTH = 760
const HEIGHT = 320
const MARGIN = { top: 16, right: 24, bottom: 44, left: 56 }

const NOW = new Date('2026-04-17T00:00:00Z').getTime()

const lifetimesHours = pi4Issues
  .map((it) => {
    const start = new Date(it.created_at).getTime()
    const end = it.closed_at ? new Date(it.closed_at).getTime() : NOW
    return (end - start) / 3_600_000
  })
  .filter((h) => h > 0)

const MIN_HOUR = Math.max(
  0.01,
  d3.min(lifetimesHours.filter((h) => h > 0)) ?? 0.01,
)
const MAX_HOUR = d3.max(lifetimesHours) ?? 1

export function LifetimeHistogram({ scale }: { scale: HistScale }) {
  const innerWidth = WIDTH - MARGIN.left - MARGIN.right
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom

  const xScale = useMemo(() => {
    if (scale === 'linear') {
      return d3.scaleLinear().domain([0, MAX_HOUR]).range([0, innerWidth])
    }
    const base = scale === 'log10' ? 10 : 2
    return d3
      .scaleLog()
      .base(base)
      .domain([MIN_HOUR, MAX_HOUR])
      .range([0, innerWidth])
  }, [scale, innerWidth])

  const bins = useMemo(() => {
    if (scale === 'linear') {
      const thresholds = (xScale as d3.ScaleLinear<number, number>).ticks(40)
      return d3
        .bin<number, number>()
        .domain([0, MAX_HOUR])
        .thresholds(thresholds)(lifetimesHours)
    }
    const base = scale === 'log10' ? 10 : 2
    const logMin = Math.log(MIN_HOUR) / Math.log(base)
    const logMax = Math.log(MAX_HOUR) / Math.log(base)
    const stepCount = 40
    const step = (logMax - logMin) / stepCount
    const thresholds = Array.from(
      { length: stepCount - 1 },
      (_, i) => Math.pow(base, logMin + step * (i + 1)),
    )
    return d3
      .bin<number, number>()
      .domain([MIN_HOUR, MAX_HOUR])
      .thresholds(thresholds)(lifetimesHours.filter((h) => h >= MIN_HOUR))
  }, [scale, xScale])

  const yScale = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, d3.max(bins, (b) => b.length) ?? 1])
        .nice()
        .range([innerHeight, 0]),
    [bins, innerHeight],
  )

  const xTicks = useMemo(() => {
    if (scale === 'linear') {
      return (xScale as d3.ScaleLinear<number, number>).ticks(6)
    }
    const base = scale === 'log10' ? 10 : 2
    const logMin = Math.ceil(Math.log(MIN_HOUR) / Math.log(base))
    const logMax = Math.floor(Math.log(MAX_HOUR) / Math.log(base))
    const out: number[] = []
    for (let p = logMin; p <= logMax; p++) out.push(Math.pow(base, p))
    return out
  }, [scale, xScale])

  const yTicks = yScale.ticks(5)
  const firstBinShare = bins[0] ? bins[0].length / lifetimesHours.length : 0

  return (
    <div className="flex flex-col gap-3">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full rounded-md bg-card ring-1 ring-border"
        role="img"
        aria-label="Issue lifetime histogram"
      >
        <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
          {yTicks.map((t) => (
            <g key={t} transform={`translate(0, ${yScale(t)})`}>
              <line
                x1={0}
                x2={innerWidth}
                className="stroke-border"
                strokeDasharray="2 3"
              />
              <text
                x={-8}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-[10px] font-mono"
              >
                {t}
              </text>
            </g>
          ))}

          {bins.map((b, i) => {
            const x0 = b.x0 ?? 0
            const x1 = b.x1 ?? x0
            const xLeft =
              scale === 'linear' ? xScale(x0) : xScale(Math.max(x0, MIN_HOUR))
            const xRight = xScale(x1)
            const w = Math.max(0, xRight - xLeft - 1)
            const y = yScale(b.length)
            const h = innerHeight - y
            return (
              <rect
                key={i}
                x={xLeft}
                y={y}
                width={w}
                height={h}
                className="fill-primary/80"
              />
            )
          })}

          <line
            x1={0}
            x2={innerWidth}
            y1={innerHeight}
            y2={innerHeight}
            className="stroke-foreground/40"
          />

          {xTicks.map((t) => (
            <g
              key={t}
              transform={`translate(${xScale(t)}, ${innerHeight})`}
            >
              <line y2={4} className="stroke-muted-foreground" />
              <text
                y={16}
                textAnchor="middle"
                className="fill-muted-foreground text-[10px] font-mono"
              >
                {formatHours(t)}
              </text>
            </g>
          ))}

          <text
            x={innerWidth / 2}
            y={innerHeight + 36}
            textAnchor="middle"
            className="fill-muted-foreground text-[11px]"
          >
            time to close (hours, {scale})
          </text>

          <text
            transform={`translate(${-40}, ${innerHeight / 2}) rotate(-90)`}
            textAnchor="middle"
            className="fill-muted-foreground text-[11px]"
          >
            issue count
          </text>
        </g>
      </svg>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground font-mono">
        <span>n {lifetimesHours.length}</span>
        <span>median {formatHours(d3.median(lifetimesHours) ?? 0)}</span>
        <span>max {formatHours(MAX_HOUR)}</span>
        <span>first-bin share {(firstBinShare * 100).toFixed(0)}%</span>
      </div>
    </div>
  )
}

function formatHours(h: number) {
  if (h < 1) return `${(h * 60).toFixed(0)}m`
  if (h < 48) return `${h.toFixed(h < 10 ? 1 : 0)}h`
  const days = h / 24
  if (days < 60) return `${days.toFixed(0)}d`
  const months = days / 30
  if (months < 24) return `${months.toFixed(0)}mo`
  return `${(days / 365).toFixed(1)}y`
}

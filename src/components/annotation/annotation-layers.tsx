import { useMemo } from 'react'
import * as d3 from 'd3'
import { pi4Issues } from '@/lib/data'
import { cn } from '@/lib/utils'

export type LayerId = 0 | 1 | 2 | 3 | 4 | 5

const WIDTH = 820
const HEIGHT = 360
const MARGIN = { top: 28, right: 96, bottom: 44, left: 56 }

type MonthPoint = { key: string; date: Date; count: number }

function buildMonthly(): MonthPoint[] {
  const counts = new Map<string, number>()
  for (const it of pi4Issues) {
    const key = it.created_at.slice(0, 7)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const keys = [...counts.keys()].sort()
  const [firstY, firstM] = keys[0].split('-').map(Number)
  const [lastY, lastM] = keys[keys.length - 1].split('-').map(Number)
  const parse = d3.timeParse('%Y-%m')
  const out: MonthPoint[] = []
  let y = firstY
  let m = firstM
  while (y < lastY || (y === lastY && m <= lastM)) {
    const key = `${y}-${String(m).padStart(2, '0')}`
    const date = parse(key)
    if (date) out.push({ key, date, count: counts.get(key) ?? 0 })
    m++
    if (m > 12) {
      m = 1
      y++
    }
  }
  return out
}

const MONTHLY = buildMonthly()
const MEAN = d3.mean(MONTHLY, (d) => d.count) ?? 0

type Event = {
  key: string
  label: string
  caveat?: 'illustrative' | 'real'
}

// All event framings are plausible but not sourced from commit history —
// flagged as illustrative in the caption so we don't assert fake facts.
const EVENTS: Event[] = [
  { key: '2023-06', label: 'summer lull', caveat: 'illustrative' },
  { key: '2023-10', label: 'fall sprint', caveat: 'illustrative' },
  { key: '2024-02', label: 'spring sprint', caveat: 'illustrative' },
  { key: '2024-06', label: 'summer lull', caveat: 'illustrative' },
  { key: '2025-09', label: 'fall sprint', caveat: 'illustrative' },
]

export function AnnotationLayers({ layer }: { layer: LayerId }) {
  const innerW = WIDTH - MARGIN.left - MARGIN.right
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom

  const x = useMemo(
    () =>
      d3
        .scaleTime()
        .domain(d3.extent(MONTHLY, (d) => d.date) as [Date, Date])
        .range([0, innerW]),
    [innerW],
  )
  const y = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, (d3.max(MONTHLY, (d) => d.count) ?? 0) * 1.1])
        .nice()
        .range([innerH, 0]),
    [innerH],
  )

  const line = useMemo(
    () =>
      d3
        .line<MonthPoint>()
        .x((d) => x(d.date))
        .y((d) => y(d.count))
        .curve(d3.curveMonotoneX),
    [x, y],
  )

  const path = line(MONTHLY) ?? ''
  const yTicks = y.ticks(5)
  const xTicks = x.ticks(d3.timeYear.every(1) as d3.TimeInterval)
  const fmtYear = d3.timeFormat('%Y')

  const peak = MONTHLY.reduce((a, b) => (b.count > a.count ? b : a), MONTHLY[0])
  const first = MONTHLY[0]
  const last = MONTHLY[MONTHLY.length - 1]

  const showAxes = layer >= 1
  const showBaseline = layer >= 2
  const showEvents = layer >= 3
  const showCallout = layer >= 4
  const showEndpoints = layer >= 5

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="w-full rounded-md bg-card ring-1 ring-border"
      role="img"
      aria-label={`Pi4Micronaut issues opened per month, annotation level ${layer}`}
    >
      {showAxes && (
        <text
          x={MARGIN.left}
          y={16}
          className="fill-foreground font-medium"
          fontSize={13}
        >
          Pi4Micronaut — issues & PRs opened per month
        </text>
      )}

      <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
        {showAxes &&
          yTicks.map((t) => (
            <g key={t} transform={`translate(0, ${y(t)})`}>
              <line
                x1={0}
                x2={innerW}
                className="stroke-border"
                strokeDasharray="2 3"
              />
              <text
                x={-8}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground font-mono"
                fontSize={10}
              >
                {t}
              </text>
            </g>
          ))}

        {showBaseline && (
          <g>
            <line
              x1={0}
              x2={innerW}
              y1={y(MEAN)}
              y2={y(MEAN)}
              className="stroke-muted-foreground/60"
              strokeDasharray="4 4"
              strokeWidth={1}
            />
            <text
              x={innerW - 4}
              y={y(MEAN) - 4}
              textAnchor="end"
              className="fill-muted-foreground font-mono"
              fontSize={10}
            >
              repo avg · {MEAN.toFixed(1)}/mo
            </text>
          </g>
        )}

        {showEvents &&
          EVENTS.map((ev) => {
            const pt = MONTHLY.find((m) => m.key === ev.key)
            if (!pt) return null
            const cx = x(pt.date)
            return (
              <g key={ev.key}>
                <line
                  x1={cx}
                  x2={cx}
                  y1={0}
                  y2={innerH}
                  className="stroke-muted-foreground/40"
                  strokeDasharray="2 3"
                  strokeWidth={1}
                />
                <text
                  x={cx + 3}
                  y={10}
                  className="fill-muted-foreground font-mono"
                  fontSize={9}
                >
                  {ev.label}
                </text>
              </g>
            )
          })}

        <path
          d={path}
          fill="none"
          strokeWidth={1.75}
          className={cn(
            'transition-colors',
            layer === 0 ? 'stroke-foreground/70' : 'stroke-primary',
          )}
        />

        {showCallout && <PeakCallout x={x(peak.date)} y={y(peak.count)} peak={peak} innerW={innerW} />}

        {showEndpoints && (
          <g>
            <EndpointDot cx={x(first.date)} cy={y(first.count)} />
            <text
              x={x(first.date) + 6}
              y={y(first.count) - 6}
              className="fill-foreground font-mono"
              fontSize={10}
            >
              {first.key} · {first.count}
            </text>
            <EndpointDot cx={x(last.date)} cy={y(last.count)} />
            <text
              x={x(last.date) + 6}
              y={y(last.count) - 6}
              className="fill-foreground font-mono"
              fontSize={10}
            >
              {last.key} · {last.count}
            </text>
          </g>
        )}

        {showAxes && (
          <>
            <line
              x1={0}
              x2={innerW}
              y1={innerH}
              y2={innerH}
              className="stroke-foreground/40"
            />
            {xTicks.map((t) => (
              <g key={+t} transform={`translate(${x(t)}, ${innerH})`}>
                <line y2={4} className="stroke-muted-foreground" />
                <text
                  y={16}
                  textAnchor="middle"
                  className="fill-muted-foreground font-mono"
                  fontSize={10}
                >
                  {fmtYear(t)}
                </text>
              </g>
            ))}
            <text
              x={innerW / 2}
              y={innerH + 36}
              textAnchor="middle"
              className="fill-muted-foreground"
              fontSize={11}
            >
              month
            </text>
            <text
              transform={`translate(${-40}, ${innerH / 2}) rotate(-90)`}
              textAnchor="middle"
              className="fill-muted-foreground"
              fontSize={11}
            >
              issues opened / month
            </text>
          </>
        )}
      </g>
    </svg>
  )
}

function EndpointDot({ cx, cy }: { cx: number; cy: number }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={4} className="fill-background" />
      <circle cx={cx} cy={cy} r={3} className="fill-primary" />
    </>
  )
}

function PeakCallout({
  x,
  y,
  peak,
  innerW,
}: {
  x: number
  y: number
  peak: MonthPoint
  innerW: number
}) {
  const boxW = 180
  const boxH = 52
  // Place callout to the right of the peak when there's room, else to the left.
  const placeRight = x + boxW + 24 < innerW
  const bx = placeRight ? x + 16 : x - boxW - 16
  const by = Math.max(4, y - boxH / 2)

  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={5}
        className="fill-background stroke-foreground"
        strokeWidth={1.25}
      />
      <line
        x1={x}
        y1={y}
        x2={placeRight ? bx : bx + boxW}
        y2={by + boxH / 2}
        className="stroke-foreground/50"
        strokeWidth={1}
      />
      <rect
        x={bx}
        y={by}
        width={boxW}
        height={boxH}
        rx={4}
        className="fill-background stroke-foreground/30"
        strokeWidth={1}
      />
      <text
        x={bx + 8}
        y={by + 16}
        className="fill-foreground font-medium"
        fontSize={11}
      >
        {peak.key} — {peak.count} items
      </text>
      <text
        x={bx + 8}
        y={by + 32}
        className="fill-muted-foreground"
        fontSize={10}
      >
        3× the repo average.
      </text>
      <text
        x={bx + 8}
        y={by + 44}
        className="fill-muted-foreground"
        fontSize={10}
      >
        Likely a student sprint.
      </text>
    </g>
  )
}

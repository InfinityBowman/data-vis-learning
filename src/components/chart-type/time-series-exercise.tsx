import { useMemo } from 'react'
import * as d3 from 'd3'
import { pi4Issues } from '@/lib/data'

type MonthBucket = { month: string; date: Date; count: number }

const PALETTE = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
]

function buildMonthly(): MonthBucket[] {
  const counts = d3.rollup(
    pi4Issues,
    (v) => v.length,
    (d) => d.created_at.slice(0, 7),
  )
  const parse = d3.timeParse('%Y-%m')
  const out: MonthBucket[] = []
  for (const [month, count] of counts) {
    const date = parse(month)
    if (date) out.push({ month, date, count })
  }
  out.sort((a, b) => a.date.getTime() - b.date.getTime())
  return out
}

const MONTHLY = buildMonthly()

const VIEWS = [
  {
    kind: 'pie' as const,
    label: 'pie chart',
    verdict: 'wrong tool',
    tone: 'bad' as const,
    note: 'A pie with 30+ slices collapses to a rainbow pinwheel. You lose chronology, you lose magnitude, and you cannot answer a single question the data was collected to answer.',
  },
  {
    kind: 'bar' as const,
    label: 'bar chart',
    verdict: 'ok for peaks, noisy for trend',
    tone: 'ok' as const,
    note: 'Bars share a baseline, so the tallest bar (peak month) is obvious. But bars have to be read individually — your eye cannot trace the shape of the series the way it can with a line.',
  },
  {
    kind: 'line' as const,
    label: 'line chart',
    verdict: 'right tool',
    tone: 'good' as const,
    note: 'A line encodes two things at once: each point\'s value (y) and the connection to adjacent months (slope). Slope is trend. Gaps are quiet periods. Lines are what time series want to be.',
  },
]

export function TimeSeriesExercise() {
  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-xs text-muted-foreground">
          framing · time series
        </div>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">
          Same 3.5 years of data, three chart types.
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          {MONTHLY.length} months of issues and PRs opened on
          <span className="font-mono"> oss-slu/Pi4Micronaut</span>. The chart
          type decides which questions the data can answer. Look across the
          three — notice that only one makes the trend visible, only one makes
          the peak obvious, and none makes composition easy.
        </p>
      </div>

      <div className="space-y-6">
        {VIEWS.map((v) => (
          <div
            key={v.kind}
            className="rounded-lg border border-border bg-card p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="font-mono text-xs text-muted-foreground">
                {v.label}
              </div>
              <Verdict tone={v.tone}>{v.verdict}</Verdict>
            </div>
            <div className="min-h-[260px]">
              {v.kind === 'pie' && <PieView data={MONTHLY} />}
              {v.kind === 'bar' && <BarView data={MONTHLY} />}
              {v.kind === 'line' && <LineView data={MONTHLY} />}
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{v.note}</p>
          </div>
        ))}
      </div>

      <div className="border-l-2 border-primary/60 pl-3 text-sm text-muted-foreground">
        <p>
          Different questions want different charts. Trend over time — line.
          Peak across ordered categories — bar. Part-of-whole composition with
          a handful of segments — pie (or, honestly, a stacked bar). The chart
          is a hypothesis about the question. Pick one your data can actually
          answer.
        </p>
      </div>
    </div>
  )
}

function Verdict({
  tone,
  children,
}: {
  tone: 'good' | 'ok' | 'bad'
  children: React.ReactNode
}) {
  const cls =
    tone === 'good'
      ? 'bg-emerald-500/10 text-emerald-700'
      : tone === 'ok'
        ? 'bg-muted text-foreground'
        : 'bg-destructive/10 text-destructive'
  return (
    <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${cls}`}>
      {children}
    </span>
  )
}

function PieView({ data }: { data: MonthBucket[] }) {
  const size = 300
  const radius = size / 2 - 14

  const arcs = useMemo(() => {
    const pieGen = d3
      .pie<MonthBucket>()
      .sort(null)
      .value((d) => d.count)
    const arcGen = d3
      .arc<d3.PieArcDatum<MonthBucket>>()
      .innerRadius(0)
      .outerRadius(radius)
    return pieGen(data).map((a, i) => ({
      path: arcGen(a) ?? '',
      datum: a.data,
      color: PALETTE[i % PALETTE.length],
    }))
  }, [data, radius])

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
        width={size}
        height={size}
      >
        {arcs.map(({ path, datum, color }) => (
          <path
            key={datum.month}
            d={path}
            fill={color}
            stroke="var(--color-background)"
            strokeWidth={0.75}
          >
            <title>{`${datum.month}: ${datum.count}`}</title>
          </path>
        ))}
      </svg>
      <div className="text-center text-xs text-muted-foreground">
        {data.length} slices, one per month. Hover for counts.
      </div>
    </div>
  )
}

function BarView({ data }: { data: MonthBucket[] }) {
  const width = 720
  const height = 280
  const margin = { top: 12, right: 16, bottom: 36, left: 36 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  const x = d3
    .scaleBand()
    .domain(data.map((d) => d.month))
    .range([0, innerW])
    .padding(0.15)
  const y = d3
    .scaleLinear()
    .domain([0, d3.max(data, (d) => d.count) ?? 0])
    .nice()
    .range([innerH, 0])

  const yTicks = y.ticks(4)
  const xTickMonths = data.filter((_, i) => i % 4 === 0)

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {yTicks.map((t) => (
          <g key={t} transform={`translate(0,${y(t)})`}>
            <line x2={innerW} stroke="var(--color-border)" strokeDasharray="2 3" />
            <text
              x={-6}
              dy="0.32em"
              textAnchor="end"
              fontSize={10}
              fill="var(--color-muted-foreground)"
            >
              {t}
            </text>
          </g>
        ))}

        {data.map((d) => (
          <rect
            key={d.month}
            x={x(d.month)}
            y={y(d.count)}
            width={x.bandwidth()}
            height={innerH - y(d.count)}
            fill="var(--color-chart-3)"
          >
            <title>{`${d.month}: ${d.count}`}</title>
          </rect>
        ))}

        {xTickMonths.map((d) => (
          <text
            key={d.month}
            x={(x(d.month) ?? 0) + x.bandwidth() / 2}
            y={innerH + 16}
            textAnchor="middle"
            fontSize={10}
            fill="var(--color-muted-foreground)"
          >
            {d.month}
          </text>
        ))}
      </g>
    </svg>
  )
}

function LineView({ data }: { data: MonthBucket[] }) {
  const width = 720
  const height = 280
  const margin = { top: 12, right: 16, bottom: 36, left: 36 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  const x = d3
    .scaleTime()
    .domain(d3.extent(data, (d) => d.date) as [Date, Date])
    .range([0, innerW])
  const y = d3
    .scaleLinear()
    .domain([0, d3.max(data, (d) => d.count) ?? 0])
    .nice()
    .range([innerH, 0])

  const line = d3
    .line<MonthBucket>()
    .x((d) => x(d.date))
    .y((d) => y(d.count))
    .curve(d3.curveMonotoneX)

  const yTicks = y.ticks(4)
  const xTicks = x.ticks(6)
  const fmt = d3.timeFormat('%Y-%m')

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {yTicks.map((t) => (
          <g key={t} transform={`translate(0,${y(t)})`}>
            <line x2={innerW} stroke="var(--color-border)" strokeDasharray="2 3" />
            <text
              x={-6}
              dy="0.32em"
              textAnchor="end"
              fontSize={10}
              fill="var(--color-muted-foreground)"
            >
              {t}
            </text>
          </g>
        ))}

        <path
          d={line(data) ?? ''}
          fill="none"
          stroke="var(--color-chart-3)"
          strokeWidth={2}
        />

        {data.map((d) => (
          <circle
            key={d.month}
            cx={x(d.date)}
            cy={y(d.count)}
            r={2.5}
            fill="var(--color-chart-4)"
          >
            <title>{`${d.month}: ${d.count}`}</title>
          </circle>
        ))}

        {xTicks.map((t) => (
          <text
            key={t.toISOString()}
            x={x(t)}
            y={innerH + 16}
            textAnchor="middle"
            fontSize={10}
            fill="var(--color-muted-foreground)"
          >
            {fmt(t)}
          </text>
        ))}
      </g>
    </svg>
  )
}

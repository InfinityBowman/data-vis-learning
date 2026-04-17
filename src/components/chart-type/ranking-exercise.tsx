import { useMemo } from 'react'
import * as d3 from 'd3'
import { repos } from '@/lib/data'

const PALETTE = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
  'oklch(0.72 0.12 200)',
  'oklch(0.64 0.14 160)',
  'oklch(0.58 0.18 20)',
]

type Entry = { name: string; value: number; color: string }

const ENTRIES: Entry[] = [...repos]
  .sort((a, b) => b.open_issues - a.open_issues)
  .slice(2, 10)
  .map((r, i) => ({
    name: r.name,
    value: r.open_issues,
    color: PALETTE[i],
  }))

const SORTED = [...ENTRIES].sort((a, b) => b.value - a.value)
const TOP3 = new Set(SORTED.slice(0, 3).map((e) => e.name))
const NAME_TO_INDEX = new Map(ENTRIES.map((e, i) => [e.name, i]))

export function RankingExercise() {
  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-xs text-muted-foreground">
          framing · ranking
        </div>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">
          Which repos have the most open issues?
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Eight oss-slu repos, same numbers in both charts. Try to name the
          top three using only the pie on the left. Then look right: the bar
          chart hands you the answer in one glance. The outlined bars are the
          real top three.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <ChartPanel label="pie chart · angle encoding">
          <PieChart entries={ENTRIES} />
        </ChartPanel>
        <ChartPanel label="sorted bar chart · length encoding">
          <BarChart entries={ENTRIES} />
        </ChartPanel>
      </div>

      <div className="border-l-2 border-primary/60 pl-3 text-sm text-muted-foreground">
        <p>
          Pie charts encode quantity as <em>angle</em> — a channel humans
          read poorly when slices are within ~10° of each other. On the pie,
          the top three repos sit at 73, 58, 48 open issues; their wedges
          differ by a few degrees and blur together. On the bar chart, the
          same three values become bar lengths along a shared baseline — the
          second-most-accurate channel after position. Ranking becomes
          trivial. Same data, different perceptual accuracy.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-muted/30 p-4">
        <div className="font-mono text-xs text-muted-foreground">rule of thumb</div>
        <p className="mt-2 text-sm text-muted-foreground">
          If the reader needs to <strong>rank</strong> or <strong>compare
          magnitudes</strong>, use bars. Reserve pie charts for cases where
          the reader needs to see <em>part-of-a-whole composition</em> with
          no more than ~4 slices of clearly different sizes.
        </p>
      </div>
    </div>
  )
}

function ChartPanel({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 font-mono text-xs text-muted-foreground">
        {label}
      </div>
      {children}
    </div>
  )
}

function PieChart({ entries }: { entries: Entry[] }) {
  const size = 300
  const radius = size / 2 - 12

  const arcs = useMemo(() => {
    const pieGen = d3
      .pie<Entry>()
      .sort(null)
      .value((d) => d.value)
    const arcGen = d3
      .arc<d3.PieArcDatum<Entry>>()
      .innerRadius(0)
      .outerRadius(radius)
    return pieGen(entries).map((a) => ({
      path: arcGen(a) ?? '',
      datum: a.data,
    }))
  }, [entries, radius])

  return (
    <div className="flex flex-col items-center gap-3">
      <svg
        viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
        width={size}
        height={size}
      >
        {arcs.map(({ path, datum }) => {
          const idx = NAME_TO_INDEX.get(datum.name) ?? 0
          return (
            <path
              key={datum.name}
              d={path}
              fill={PALETTE[idx]}
              stroke="var(--color-background)"
              strokeWidth={1.5}
            >
              <title>{`${datum.name}: ${datum.value}`}</title>
            </path>
          )
        })}
      </svg>
      <Legend entries={entries} />
    </div>
  )
}

function BarChart({ entries }: { entries: Entry[] }) {
  const sorted = [...entries].sort((a, b) => b.value - a.value)
  const width = 440
  const height = 300
  const margin = { top: 12, right: 16, bottom: 28, left: 110 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  const x = d3
    .scaleLinear()
    .domain([0, d3.max(sorted, (d) => d.value) ?? 0])
    .nice()
    .range([0, innerW])
  const y = d3
    .scaleBand()
    .domain(sorted.map((d) => d.name))
    .range([0, innerH])
    .padding(0.2)

  const ticks = x.ticks(4)

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {ticks.map((t) => (
          <g key={t} transform={`translate(${x(t)},0)`}>
            <line
              y2={innerH}
              stroke="var(--color-border)"
              strokeDasharray="2 3"
            />
            <text
              y={innerH + 16}
              textAnchor="middle"
              fontSize={10}
              fill="var(--color-muted-foreground)"
            >
              {t}
            </text>
          </g>
        ))}

        {sorted.map((d) => {
          const inTop3 = TOP3.has(d.name)
          const idx = NAME_TO_INDEX.get(d.name) ?? 0
          return (
            <g key={d.name} transform={`translate(0,${y(d.name)})`}>
              <text
                x={-8}
                y={(y.bandwidth() ?? 0) / 2}
                dy="0.35em"
                textAnchor="end"
                fontSize={11}
                fontFamily="monospace"
                fill="var(--color-muted-foreground)"
              >
                {d.name}
              </text>
              <rect
                width={x(d.value)}
                height={y.bandwidth()}
                fill={PALETTE[idx]}
                opacity={0.85}
              />
              <text
                x={x(d.value) + 6}
                y={(y.bandwidth() ?? 0) / 2}
                dy="0.35em"
                fontSize={10}
                fill="var(--color-foreground)"
              >
                {d.value}
              </text>
              {inTop3 && (
                <rect
                  x={-4}
                  y={-1}
                  width={x(d.value) + 8}
                  height={y.bandwidth() + 2}
                  fill="none"
                  stroke="var(--color-foreground)"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
              )}
            </g>
          )
        })}
      </g>
    </svg>
  )
}

function Legend({ entries }: { entries: Entry[] }) {
  return (
    <div className="grid w-full grid-cols-2 gap-x-3 gap-y-1 text-xs">
      {entries.map((e, i) => (
        <div
          key={e.name}
          className="flex items-center gap-2 px-1.5 py-1 font-mono text-muted-foreground"
        >
          <span
            className="inline-block size-3 rounded-sm"
            style={{ backgroundColor: PALETTE[i] }}
          />
          <span className="truncate">{e.name}</span>
        </div>
      ))}
    </div>
  )
}

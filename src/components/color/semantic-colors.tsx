import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { pi4Issues } from '@/lib/data'
import { Button } from '@/components/ui/button'

type Convention = 'western' | 'eastern'

type Bar = { month: string; date: Date; net: number; opened: number; closed: number }

const BARS: Bar[] = (() => {
  const opened = d3.rollup(
    pi4Issues,
    (v) => v.length,
    (d) => d.created_at.slice(0, 7),
  )
  const closed = d3.rollup(
    pi4Issues.filter((d) => d.closed_at),
    (v) => v.length,
    (d) => (d.closed_at as string).slice(0, 7),
  )
  const months = new Set<string>([...opened.keys(), ...closed.keys()])
  const parse = d3.timeParse('%Y-%m')
  const rows: Bar[] = []
  for (const m of months) {
    const date = parse(m)
    if (!date) continue
    const o = opened.get(m) ?? 0
    const c = closed.get(m) ?? 0
    rows.push({ month: m, date, opened: o, closed: c, net: c - o })
  }
  rows.sort((a, b) => a.date.getTime() - b.date.getTime())
  return rows
})()

const POS = BARS.filter((b) => b.net > 0).length
const NEG = BARS.filter((b) => b.net < 0).length

export function SemanticColors() {
  const [convention, setConvention] = useState<Convention>('western')

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h3 className="text-sm font-semibold tracking-tight">
          Red and green are not universal
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Each bar is one month of the Pi4Micronaut issue tracker:{' '}
          <em>closed minus opened</em>. Positive means the backlog shrank,
          negative means it grew. In most Western tooling (Bloomberg, Google
          Finance, your dashboard) green marks positive and red marks negative.
          Mainland Chinese, Japanese, Korean and Taiwanese markets do the
          opposite — red is up, green is down, because red is the color of
          prosperity and celebration. Same numbers, opposite reflex.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-muted-foreground">
          convention
        </span>
        <Button
          size="sm"
          variant={convention === 'western' ? 'default' : 'outline'}
          aria-pressed={convention === 'western'}
          onClick={() => setConvention('western')}
        >
          Western (green up / red down)
        </Button>
        <Button
          size="sm"
          variant={convention === 'eastern' ? 'default' : 'outline'}
          aria-pressed={convention === 'eastern'}
          onClick={() => setConvention('eastern')}
        >
          East Asian (red up / green down)
        </Button>
      </div>

      <DeltaBars convention={convention} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Readout
          label="Months with shrinking backlog"
          count={POS}
          total={BARS.length}
          color={convention === 'western' ? '#16a34a' : '#dc2626'}
        />
        <Readout
          label="Months with growing backlog"
          count={NEG}
          total={BARS.length}
          color={convention === 'western' ? '#dc2626' : '#16a34a'}
        />
      </div>

      <p className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground leading-relaxed">
        The underlying numbers do not move. Only the hue mapping does. If your
        audience spans conventions — an international finance dashboard, a
        bilingual health app — consider a double-encoded cue (up-arrow + color,
        or a luminance-based diverging palette like RdBu) so the meaning
        survives without a cultural lookup. Red/green also fails about 8% of
        men on any convention; see the CVD tab.
      </p>
    </div>
  )
}

function Readout({
  label,
  count,
  total,
  color,
}: {
  label: string
  count: number
  total: number
  color: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
      <span
        className="inline-block size-4 rounded-sm"
        style={{ backgroundColor: color }}
      />
      <div>
        <div className="font-mono text-[11px] text-muted-foreground">
          {label}
        </div>
        <div className="text-sm">
          <span className="font-semibold">{count}</span>
          <span className="text-muted-foreground"> / {total} months</span>
        </div>
      </div>
    </div>
  )
}

function DeltaBars({ convention }: { convention: Convention }) {
  const width = 880
  const height = 260
  const margin = { top: 16, right: 16, bottom: 36, left: 44 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  const up = convention === 'western' ? '#16a34a' : '#dc2626'
  const down = convention === 'western' ? '#dc2626' : '#16a34a'

  const x = useMemo(
    () =>
      d3
        .scaleBand()
        .domain(BARS.map((b) => b.month))
        .range([0, innerW])
        .padding(0.2),
    [innerW],
  )

  const extent = useMemo(() => {
    const max = d3.max(BARS, (b) => Math.abs(b.net)) ?? 1
    return [-max, max] as [number, number]
  }, [])

  const y = d3.scaleLinear().domain(extent).nice().range([innerH, 0])
  const zero = y(0)
  const yTicks = y.ticks(5)

  const yearTicks = useMemo(() => {
    const seen = new Set<string>()
    return BARS.filter((b) => {
      const year = b.month.slice(0, 4)
      if (seen.has(year)) return false
      seen.add(year)
      return true
    })
  }, [])

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full rounded-md bg-card ring-1 ring-border"
      role="img"
      aria-label="net issue change by month"
    >
      <g transform={`translate(${margin.left},${margin.top})`}>
        {yTicks.map((t) => (
          <g key={t} transform={`translate(0,${y(t)})`}>
            <line
              x2={innerW}
              className="stroke-border"
              strokeDasharray="2 3"
            />
            <text
              x={-6}
              dy="0.32em"
              textAnchor="end"
              className="fill-muted-foreground font-mono text-[10px]"
            >
              {t > 0 ? `+${t}` : t}
            </text>
          </g>
        ))}
        <line
          x1={0}
          x2={innerW}
          y1={zero}
          y2={zero}
          className="stroke-foreground/60"
        />
        {BARS.map((b) => {
          const bx = x(b.month) ?? 0
          const by = y(Math.max(0, b.net))
          const h = Math.abs(y(b.net) - zero)
          const positive = b.net > 0
          return (
            <rect
              key={b.month}
              x={bx}
              y={by}
              width={x.bandwidth()}
              height={h}
              fill={positive ? up : b.net < 0 ? down : 'transparent'}
              opacity={0.9}
            />
          )
        })}
        {yearTicks.map((b) => (
          <text
            key={b.month}
            x={x(b.month) ?? 0}
            y={innerH + 20}
            className="fill-muted-foreground font-mono text-[10px]"
          >
            {b.month.slice(0, 4)}
          </text>
        ))}
        <text
          transform={`translate(${-34},${innerH / 2}) rotate(-90)`}
          textAnchor="middle"
          className="fill-muted-foreground text-[10px]"
        >
          closed − opened (per month)
        </text>
      </g>
    </svg>
  )
}

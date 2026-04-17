import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { repos } from '@/lib/data'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

type SeqEntry = { name: string; value: number; t: number }
type CatEntry = { language: string; count: number }

const SEQ: SeqEntry[] = (() => {
  const rows = [...repos]
    .filter((r) => r.stars > 0)
    .sort((a, b) => b.stars - a.stars)
    .slice(0, 14)
  const max = d3.max(rows, (r) => r.stars) ?? 1
  const min = d3.min(rows, (r) => r.stars) ?? 0
  return rows.map((r) => ({
    name: r.name,
    value: r.stars,
    t: (r.stars - min) / Math.max(1, max - min),
  }))
})()

const CAT: CatEntry[] = (() => {
  const counts = d3.rollup(
    repos.filter((r) => r.language),
    (v) => v.length,
    (r) => r.language as string,
  )
  return Array.from(counts, ([language, count]) => ({ language, count })).sort(
    (a, b) => b.count - a.count,
  )
})()

export function PaletteFamily() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h3 className="text-sm font-semibold tracking-tight">
          Sequential data (one-ended magnitude)
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Stars per oss-slu repo, ranked. There is a single ordered quantity —
          more is more. A sequential palette (viridis) uses luminance to carry
          that order. Swap in a categorical palette and the ordering
          evaporates.
        </p>
        <SequentialPanel />
      </div>

      <div>
        <h3 className="text-sm font-semibold tracking-tight">
          Categorical data (unordered groups)
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Repo count by primary language. The categories have no intrinsic
          order — Python isn&rsquo;t &ldquo;greater than&rdquo; Rust. A
          categorical palette picks distinct hues with similar luminance. Swap
          in a sequential palette and the bars quietly acquire a fake ranking
          from dark to light.
        </p>
        <CategoricalPanel />
      </div>
    </div>
  )
}

function SequentialPanel() {
  const [sequential, setSequential] = useState(true)

  const colors = useMemo(
    () =>
      SEQ.map((d, i) =>
        sequential
          ? d3.interpolateViridis(0.1 + 0.85 * d.t)
          : d3.schemeTableau10[i % 10],
      ),
    [sequential],
  )

  return (
    <PanelShell
      controlLabel={sequential ? 'Viridis (sequential)' : 'Tableau10 (categorical)'}
      mismatched={!sequential}
      on={sequential}
      onChange={setSequential}
      onLabel="sequential"
      offLabel="categorical"
      caption={
        sequential
          ? 'Luminance climbs monotonically with the star count, so the ranking reads at a glance. This is what a magnitude encoding should feel like.'
          : 'Tableau10 cycles hues with no luminance trend. The same ranked data now looks like arbitrary groups. If you asked which repo has the most stars using only the bar color, you would guess.'
      }
      tone={sequential ? 'good' : 'bad'}
    >
      <SequentialChart colors={colors} />
    </PanelShell>
  )
}

function CategoricalPanel() {
  const [categorical, setCategorical] = useState(true)

  const colors = useMemo(
    () =>
      CAT.map((_, i) =>
        categorical
          ? d3.schemeSet2[i % 8]
          : d3.interpolateViridis(i / Math.max(1, CAT.length - 1)),
      ),
    [categorical],
  )

  return (
    <PanelShell
      controlLabel={categorical ? 'Set2 (categorical)' : 'Viridis (sequential)'}
      mismatched={!categorical}
      on={categorical}
      onChange={setCategorical}
      onLabel="categorical"
      offLabel="sequential"
      caption={
        categorical
          ? 'Each language gets a distinct hue at similar luminance. The colors identify, they don\u2019t rank — which matches the data.'
          : 'Viridis implies ordering. A viewer will read the dark-to-light gradient as hierarchy and ask why Python outranks Rust. The gradient is an artifact of row order, not of the data.'
      }
      tone={categorical ? 'good' : 'bad'}
    >
      <CategoricalChart colors={colors} />
    </PanelShell>
  )
}

function PanelShell({
  children,
  controlLabel,
  mismatched,
  on,
  onChange,
  onLabel,
  offLabel,
  caption,
  tone,
}: {
  children: React.ReactNode
  controlLabel: string
  mismatched: boolean
  on: boolean
  onChange: (v: boolean) => void
  onLabel: string
  offLabel: string
  caption: string
  tone: 'good' | 'bad'
}) {
  return (
    <div className="mt-3 rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-sm">
          <span
            className={cn(
              'font-mono text-[11px]',
              on ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {onLabel}
          </span>
          <Switch checked={!on} onCheckedChange={(v) => onChange(!v)} />
          <span
            className={cn(
              'font-mono text-[11px]',
              !on ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {offLabel}
          </span>
        </div>
        <span
          className={cn(
            'rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide',
            mismatched
              ? 'bg-destructive/10 text-destructive'
              : 'bg-emerald-500/10 text-emerald-700',
          )}
        >
          {mismatched ? 'mismatched' : 'matched'}
        </span>
        <span className="ml-auto font-mono text-[11px] text-muted-foreground">
          {controlLabel}
        </span>
      </div>
      {children}
      <p
        className={cn(
          'mt-3 border-l-2 pl-3 text-sm text-muted-foreground',
          tone === 'bad' ? 'border-destructive/50' : 'border-primary/60',
        )}
      >
        {caption}
      </p>
    </div>
  )
}

function SequentialChart({ colors }: { colors: string[] }) {
  const width = 760
  const height = 260
  const margin = { top: 10, right: 16, bottom: 56, left: 40 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  const x = d3
    .scaleBand()
    .domain(SEQ.map((d) => d.name))
    .range([0, innerW])
    .padding(0.18)
  const y = d3
    .scaleLinear()
    .domain([0, d3.max(SEQ, (d) => d.value) ?? 0])
    .nice()
    .range([innerH, 0])
  const ticks = y.ticks(4)

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full rounded-md ring-1 ring-border"
      role="img"
      aria-label="stars per repo"
    >
      <g transform={`translate(${margin.left},${margin.top})`}>
        {ticks.map((t) => (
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
              {t}
            </text>
          </g>
        ))}
        {SEQ.map((d, i) => {
          const bx = x(d.name) ?? 0
          const by = y(d.value)
          return (
            <g key={d.name}>
              <rect
                x={bx}
                y={by}
                width={x.bandwidth()}
                height={innerH - by}
                fill={colors[i]}
                rx={2}
              />
              <text
                x={bx + x.bandwidth() / 2}
                y={by - 3}
                textAnchor="middle"
                className="fill-foreground font-mono text-[10px]"
              >
                {d.value}
              </text>
            </g>
          )
        })}
        {SEQ.map((d) => {
          const bx = (x(d.name) ?? 0) + x.bandwidth() / 2
          const label = d.name.length > 16 ? d.name.slice(0, 15) + '…' : d.name
          return (
            <text
              key={d.name}
              transform={`translate(${bx}, ${innerH + 8}) rotate(-32)`}
              textAnchor="end"
              className="fill-muted-foreground font-mono text-[10px]"
            >
              {label}
            </text>
          )
        })}
      </g>
    </svg>
  )
}

function CategoricalChart({ colors }: { colors: string[] }) {
  const width = 760
  const height = 220
  const margin = { top: 10, right: 16, bottom: 48, left: 40 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  const x = d3
    .scaleBand()
    .domain(CAT.map((d) => d.language))
    .range([0, innerW])
    .padding(0.18)
  const y = d3
    .scaleLinear()
    .domain([0, d3.max(CAT, (d) => d.count) ?? 0])
    .nice()
    .range([innerH, 0])
  const ticks = y.ticks(4)

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full rounded-md ring-1 ring-border"
      role="img"
      aria-label="repo count by language"
    >
      <g transform={`translate(${margin.left},${margin.top})`}>
        {ticks.map((t) => (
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
              {t}
            </text>
          </g>
        ))}
        {CAT.map((d, i) => {
          const bx = x(d.language) ?? 0
          const by = y(d.count)
          return (
            <g key={d.language}>
              <rect
                x={bx}
                y={by}
                width={x.bandwidth()}
                height={innerH - by}
                fill={colors[i]}
                rx={2}
              />
              <text
                x={bx + x.bandwidth() / 2}
                y={by - 3}
                textAnchor="middle"
                className="fill-foreground font-mono text-[10px]"
              >
                {d.count}
              </text>
            </g>
          )
        })}
        {CAT.map((d) => {
          const bx = (x(d.language) ?? 0) + x.bandwidth() / 2
          const label =
            d.language.length > 14 ? d.language.slice(0, 13) + '…' : d.language
          return (
            <text
              key={d.language}
              transform={`translate(${bx}, ${innerH + 8}) rotate(-28)`}
              textAnchor="end"
              className="fill-muted-foreground font-mono text-[10px]"
            >
              {label}
            </text>
          )
        })}
      </g>
    </svg>
  )
}

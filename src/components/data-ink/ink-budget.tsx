import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Button } from '@/components/ui/button'
import { repos } from '@/lib/data'
import { cn } from '@/lib/utils'

type Datum = { name: string; value: number }

const DATA: Datum[] = [...repos]
  .filter((r) => r.stars > 0)
  .sort((a, b) => b.stars - a.stars)
  .slice(0, 7)
  .map((r) => ({ name: r.name, value: r.stars }))

const WIDTH = 720
const HEIGHT = 360
const MARGIN_BASE = { top: 20, right: 24, bottom: 60, left: 150 }

type IngredientId =
  | 'title'
  | 'frame'
  | 'background'
  | 'gridlines'
  | 'legend'
  | 'fill3d'
  | 'valueLabels'
  | 'axisLine'
  | 'tickLabels'
  | 'barLabels'

type Ingredient = {
  id: IngredientId
  label: string
  kind: 'chartjunk' | 'essential'
  description: string
  cost: number
}

const INGREDIENTS: Ingredient[] = [
  {
    id: 'title',
    label: 'Decorative title bar',
    kind: 'chartjunk',
    description: 'A gradient banner that says what a glance already tells you.',
    cost: 3,
  },
  {
    id: 'frame',
    label: 'Heavy outer frame',
    kind: 'chartjunk',
    description: 'A thick border around the chart. Adds no information.',
    cost: 2,
  },
  {
    id: 'background',
    label: 'Background tint',
    kind: 'chartjunk',
    description: 'A colored fill behind the plotting area. Reduces contrast.',
    cost: 2,
  },
  {
    id: 'gridlines',
    label: 'Dense gridlines',
    kind: 'chartjunk',
    description: 'Horizontal rules every 5 units. Compete with the bars for attention.',
    cost: 3,
  },
  {
    id: 'legend',
    label: 'Redundant legend',
    kind: 'chartjunk',
    description: 'Maps color to name when each bar is already labeled by name.',
    cost: 4,
  },
  {
    id: 'fill3d',
    label: '3D bevel + shadow',
    kind: 'chartjunk',
    description: 'Fake depth on every bar. Distorts length perception.',
    cost: 5,
  },
  {
    id: 'valueLabels',
    label: 'Redundant value labels',
    kind: 'chartjunk',
    description: 'Numbers printed on bars whose length already encodes them.',
    cost: 2,
  },
  {
    id: 'axisLine',
    label: 'Baseline axis line',
    kind: 'essential',
    description: 'Anchors the bars at zero. Without it, length loses its meaning.',
    cost: 0,
  },
  {
    id: 'tickLabels',
    label: 'X-axis tick labels',
    kind: 'essential',
    description: 'The numbers. Remove these and you have abstract rectangles.',
    cost: 0,
  },
  {
    id: 'barLabels',
    label: 'Bar name labels',
    kind: 'essential',
    description: 'Which repo is which. Remove these and ordering is meaningless.',
    cost: 0,
  },
]

const INITIAL: Record<IngredientId, boolean> = {
  title: true,
  frame: true,
  background: true,
  gridlines: true,
  legend: true,
  fill3d: true,
  valueLabels: true,
  axisLine: true,
  tickLabels: true,
  barLabels: true,
}

const LEGEND_PALETTE = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#a855f7',
]

const TOTAL_JUNK_COST = INGREDIENTS.filter((i) => i.kind === 'chartjunk').reduce(
  (sum, i) => sum + i.cost,
  0,
)

export function InkBudget() {
  const [state, setState] = useState<Record<IngredientId, boolean>>(INITIAL)

  const toggle = (id: IngredientId) =>
    setState((prev) => ({ ...prev, [id]: !prev[id] }))
  const reset = () => setState(INITIAL)
  const stripAll = () => {
    const next = { ...INITIAL }
    for (const i of INGREDIENTS) {
      if (i.kind === 'chartjunk') next[i.id] = false
    }
    setState(next)
  }

  const junkCost = INGREDIENTS.filter(
    (i) => i.kind === 'chartjunk' && state[i.id],
  ).reduce((sum, i) => sum + i.cost, 0)

  const essentialsOff = INGREDIENTS.filter(
    (i) => i.kind === 'essential' && !state[i.id],
  )
  const junkActive = INGREDIENTS.filter(
    (i) => i.kind === 'chartjunk' && state[i.id],
  )

  const status = getStatus(junkActive.length, essentialsOff.length)

  return (
    <div className="rounded-xl border border-border/70 bg-card p-6">
      <div className="flex flex-col gap-1">
        <div className="font-mono text-xs text-muted-foreground">
          framing · ink budget
        </div>
        <h2 className="text-lg font-semibold tracking-tight">
          Strip this chart. One element at a time.
        </h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          A typical cluttered bar chart of the top-starred{' '}
          <span className="font-mono">oss-slu</span> repos. Turn off each
          element and watch the numbers get louder. Then keep going — past a
          point, removal starts to hurt.
        </p>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <InkChart data={DATA} state={state} />

        <aside className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
              junk budget used
            </span>
            <span className="font-mono text-xs tabular-nums">
              {junkCost} / {TOTAL_JUNK_COST}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                'h-full transition-[width] duration-200',
                junkCost === 0
                  ? 'bg-emerald-500'
                  : junkCost > TOTAL_JUNK_COST * 0.6
                    ? 'bg-destructive'
                    : 'bg-amber-500',
              )}
              style={{ width: `${(junkCost / TOTAL_JUNK_COST) * 100}%` }}
            />
          </div>

          <IngredientList
            state={state}
            onToggle={toggle}
            kind="chartjunk"
            heading="chartjunk (remove me)"
          />
          <IngredientList
            state={state}
            onToggle={toggle}
            kind="essential"
            heading="essentials (the floor)"
          />

          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={reset}>
              Reset
            </Button>
            <Button size="sm" onClick={stripAll}>
              Strip all junk
            </Button>
          </div>
        </aside>
      </div>

      <StatusCaption status={status} />
    </div>
  )
}

function IngredientList({
  state,
  onToggle,
  kind,
  heading,
}: {
  state: Record<IngredientId, boolean>
  onToggle: (id: IngredientId) => void
  kind: 'chartjunk' | 'essential'
  heading: string
}) {
  const items = INGREDIENTS.filter((i) => i.kind === kind)
  return (
    <div className="rounded-md border border-border/60 bg-background p-3">
      <div className="mb-2 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
        {heading}
      </div>
      <ul className="flex flex-col gap-1">
        {items.map((i) => {
          const on = state[i.id]
          return (
            <li key={i.id}>
              <button
                type="button"
                onClick={() => onToggle(i.id)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded px-1.5 py-1 text-left text-[11px] transition-colors hover:bg-muted',
                  on ? 'text-foreground' : 'text-muted-foreground/70',
                )}
                aria-pressed={on}
                title={i.description}
              >
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'inline-block size-2.5 rounded-sm border',
                      on
                        ? kind === 'chartjunk'
                          ? 'border-destructive bg-destructive/70'
                          : 'border-foreground/60 bg-foreground/70'
                        : 'border-border bg-background',
                    )}
                  />
                  {i.label}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground/70">
                  {on ? 'on' : 'off'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

type Status = {
  tone: 'cluttered' | 'clean' | 'broken'
  title: string
  body: string
}

function getStatus(junkCount: number, essentialsOff: number): Status {
  if (essentialsOff > 0) {
    return {
      tone: 'broken',
      title: 'Too far. You removed the data itself.',
      body:
        'Axis ticks, baselines, and bar labels are not decoration — they are what turns rectangles into numbers. There is a floor below which the chart stops being a chart.',
    }
  }
  if (junkCount === 0) {
    return {
      tone: 'clean',
      title: 'Stripped. Every pixel encodes the data.',
      body:
        'Bar length reads directly as star count. No frame, no tint, no bevel, no redundant legend — the reader compares lengths and is done. This is the floor you were reaching for.',
    }
  }
  if (junkCount <= 2) {
    return {
      tone: 'clean',
      title: 'Almost there.',
      body:
        'A couple of offenders left. Ask of each one: does removing it destroy information, or just reduce noise?',
    }
  }
  return {
    tone: 'cluttered',
    title: 'A familiar-looking chart.',
    body:
      'This is the default most software gives you. It is also the chart that hides its own numbers behind decoration. Start with the biggest offender — the 3D bevel or the background tint.',
  }
}

function StatusCaption({ status }: { status: Status }) {
  const styles =
    status.tone === 'broken'
      ? 'border-destructive/40 bg-destructive/5'
      : status.tone === 'clean'
        ? 'border-emerald-500/30 bg-emerald-500/5'
        : 'border-amber-500/30 bg-amber-500/5'
  return (
    <div className={cn('mt-6 rounded-lg border p-4', styles)}>
      <div className="font-heading text-base font-medium">{status.title}</div>
      <p className="mt-1 text-sm text-muted-foreground">{status.body}</p>
    </div>
  )
}

function InkChart({
  data,
  state,
}: {
  data: Datum[]
  state: Record<IngredientId, boolean>
}) {
  const margin = {
    ...MARGIN_BASE,
    top: state.title ? MARGIN_BASE.top + 30 : MARGIN_BASE.top,
    left: state.barLabels ? MARGIN_BASE.left : 28,
    bottom: state.tickLabels ? MARGIN_BASE.bottom : 24,
  }
  const innerW = WIDTH - margin.left - margin.right
  const innerH = HEIGHT - margin.top - margin.bottom

  const sorted = useMemo(() => [...data].sort((a, b) => b.value - a.value), [
    data,
  ])

  const x = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, d3.max(sorted, (d) => d.value) ?? 1])
        .nice()
        .range([0, innerW]),
    [sorted, innerW],
  )

  const y = useMemo(
    () =>
      d3
        .scaleBand()
        .domain(sorted.map((d) => d.name))
        .range([0, innerH])
        .padding(0.22),
    [sorted, innerH],
  )

  const gridTicks = x.ticks(state.gridlines ? 10 : 4)

  const frameClass = state.frame
    ? 'ring-4 ring-slate-900'
    : 'ring-1 ring-border'

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn('overflow-hidden rounded-md bg-card', frameClass)}
        style={
          state.background
            ? {
                background:
                  'linear-gradient(135deg,#fef3c7 0%,#fce7f3 60%,#dbeafe 100%)',
              }
            : undefined
        }
      >
        {state.title && (
          <div
            className="border-b-4 border-double border-red-700 px-3 py-2 text-center font-mono text-sm font-bold text-white"
            style={{
              background:
                'linear-gradient(90deg,#7c3aed,#2563eb,#0891b2,#16a34a,#f59e0b,#dc2626)',
              letterSpacing: '0.08em',
              textShadow: '1px 1px 0 #000',
            }}
          >
            ⭐ TOP STARRED OSS-SLU REPOS (BY STAR COUNT) ⭐
          </div>
        )}
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="block w-full"
          role="img"
          aria-label="top starred oss-slu repos"
        >
          <defs>
            <filter id="ink-bevel" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="1.5" result="b" />
              <feSpecularLighting in="b" specularConstant="1.4" specularExponent="22" lightingColor="#fff" result="s">
                <feDistantLight azimuth="45" elevation="55" />
              </feSpecularLighting>
              <feComposite in="s" in2="SourceGraphic" operator="in" result="si" />
              <feMerge>
                <feMergeNode in="SourceGraphic" />
                <feMergeNode in="si" />
              </feMerge>
            </filter>
            <filter id="ink-shadow" x="-10%" y="-10%" width="130%" height="130%">
              <feDropShadow dx="3" dy="4" stdDeviation="2" floodColor="#000" floodOpacity="0.4" />
            </filter>
            <linearGradient id="ink-bar-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
              <stop offset="40%" stopColor="#fff" stopOpacity="0" />
              <stop offset="100%" stopColor="#000" stopOpacity="0.25" />
            </linearGradient>
          </defs>

          <g transform={`translate(${margin.left}, ${margin.top})`}>
            {state.gridlines &&
              gridTicks.map((t) => (
                <line
                  key={t}
                  x1={x(t)}
                  x2={x(t)}
                  y1={0}
                  y2={innerH}
                  stroke="#64748b"
                  strokeWidth={1}
                  opacity={0.5}
                />
              ))}

            {state.tickLabels &&
              gridTicks.map((t) => (
                <text
                  key={`xt-${t}`}
                  x={x(t)}
                  y={innerH + 16}
                  textAnchor="middle"
                  fontSize={10}
                  fontFamily="monospace"
                  fill="var(--color-muted-foreground)"
                >
                  {t}
                </text>
              ))}

            {sorted.map((d, i) => {
              const by = y(d.name) ?? 0
              const bh = y.bandwidth()
              const bw = x(d.value)
              const color = state.legend ? LEGEND_PALETTE[i] : 'var(--color-primary)'
              const group = (
                <g
                  key={d.name}
                  filter={state.fill3d ? 'url(#ink-shadow)' : undefined}
                >
                  <rect
                    x={0}
                    y={by}
                    width={bw}
                    height={bh}
                    fill={color}
                    filter={state.fill3d ? 'url(#ink-bevel)' : undefined}
                  />
                  {state.fill3d && (
                    <rect
                      x={0}
                      y={by}
                      width={bw}
                      height={bh}
                      fill="url(#ink-bar-grad)"
                      pointerEvents="none"
                    />
                  )}
                  {state.barLabels && (
                    <text
                      x={-8}
                      y={by + bh / 2}
                      dy="0.35em"
                      textAnchor="end"
                      fontSize={11}
                      fontFamily="monospace"
                      fill="var(--color-foreground)"
                    >
                      {d.name}
                    </text>
                  )}
                  {state.valueLabels && (
                    <text
                      x={bw + 6}
                      y={by + bh / 2}
                      dy="0.35em"
                      fontSize={11}
                      fontWeight={600}
                      fontFamily="monospace"
                      fill="var(--color-foreground)"
                    >
                      {d.value}
                    </text>
                  )}
                </g>
              )
              return group
            })}

            {state.axisLine && (
              <line
                x1={0}
                x2={0}
                y1={0}
                y2={innerH}
                stroke="var(--color-foreground)"
                strokeWidth={1.5}
                opacity={0.7}
              />
            )}
            {state.axisLine && (
              <line
                x1={0}
                x2={innerW}
                y1={innerH}
                y2={innerH}
                stroke="var(--color-foreground)"
                strokeWidth={1.5}
                opacity={0.7}
              />
            )}

            {state.tickLabels && (
              <text
                x={innerW / 2}
                y={innerH + 38}
                textAnchor="middle"
                fontSize={11}
                fill="var(--color-muted-foreground)"
              >
                stars
              </text>
            )}
          </g>
        </svg>
        {state.legend && (
          <div className="grid grid-cols-3 gap-x-3 gap-y-1 border-t border-border/60 bg-background/80 px-3 py-2 font-mono text-[10px]">
            {sorted.map((d, i) => (
              <span key={d.name} className="flex items-center gap-1.5">
                <span
                  className="inline-block size-2.5 rounded-sm"
                  style={{ backgroundColor: LEGEND_PALETTE[i] }}
                />
                <span className="truncate">{d.name}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <ActiveTags state={state} />
    </div>
  )
}

function ActiveTags({ state }: { state: Record<IngredientId, boolean> }) {
  const active = INGREDIENTS.filter((i) => state[i.id] && i.kind === 'chartjunk')
  if (active.length === 0) {
    return (
      <div className="font-mono text-[10px] text-muted-foreground">
        no chartjunk. every pixel is signal.
      </div>
    )
  }
  return (
    <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
      {active.map((i) => (
        <span
          key={i.id}
          className="rounded-sm border border-destructive/30 bg-destructive/5 px-1.5 py-0.5 text-destructive"
        >
          {i.label.toLowerCase()}
        </span>
      ))}
    </div>
  )
}


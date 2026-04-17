import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { Slider } from '@/components/ui/slider'
import { repos } from '@/lib/data'
import { cn } from '@/lib/utils'

type LangDatum = { language: string; count: number }

const TOP_N = 8

const LANG_DATA: LangDatum[] = (() => {
  const counts = new Map<string, number>()
  for (const r of repos) {
    if (!r.language) continue
    counts.set(r.language, (counts.get(r.language) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([language, count]) => ({ language, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, TOP_N)
})()

const WIDTH = 720
const HEIGHT = 380
const MARGIN = { top: 56, right: 28, bottom: 72, left: 52 }

const LEGEND_PALETTE = [
  '#dc2626',
  '#ea580c',
  '#f59e0b',
  '#16a34a',
  '#0891b2',
  '#2563eb',
  '#7c3aed',
  '#db2777',
]

type JunkStage = {
  threshold: number
  label: string
}

// Ordered list of offenses; each switches on past its threshold as the slider climbs.
const STAGES: JunkStage[] = [
  { threshold: 8, label: 'heavy borders' },
  { threshold: 16, label: 'thick tick marks' },
  { threshold: 24, label: 'dense gridlines' },
  { threshold: 32, label: 'value labels on bars' },
  { threshold: 40, label: 'rainbow fills' },
  { threshold: 48, label: 'drop shadows' },
  { threshold: 56, label: 'crosshatch patterns' },
  { threshold: 64, label: 'background gradient' },
  { threshold: 72, label: '3D bevel skew' },
  { threshold: 80, label: 'redundant legend' },
  { threshold: 88, label: 'gradient title' },
  { threshold: 95, label: 'decorative frame' },
]

function stageOn(level: number, threshold: number) {
  return level >= threshold
}

// Roughly: at 0 all ink is data, climbing linearly to ~0.1 at 100.
function estimateDataInkRatio(level: number) {
  const t = level / 100
  return 1 - 0.9 * t
}

export function ChartjunkSlider() {
  const [level, setLevel] = useState(0)
  const ratio = estimateDataInkRatio(level)

  const innerW = WIDTH - MARGIN.left - MARGIN.right
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom

  const x = useMemo(
    () =>
      d3
        .scaleBand()
        .domain(LANG_DATA.map((d) => d.language))
        .range([0, innerW])
        .padding(0.22),
    [innerW],
  )

  const y = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, d3.max(LANG_DATA, (d) => d.count) ?? 1])
        .nice()
        .range([innerH, 0]),
    [innerH],
  )

  const gridTicks = stageOn(level, 24) ? y.ticks(10) : y.ticks(4)
  const activeOffenses = STAGES.filter((s) => stageOn(level, s.threshold))

  const heavyBorders = stageOn(level, 8)
  const thickTicks = stageOn(level, 16)
  const denseGrid = stageOn(level, 24)
  const valueLabels = stageOn(level, 32)
  const rainbow = stageOn(level, 40)
  const shadows = stageOn(level, 48)
  const crosshatch = stageOn(level, 56)
  const gradientBg = stageOn(level, 64)
  const bevel = stageOn(level, 72)
  const legend = stageOn(level, 80)
  const gradientTitle = stageOn(level, 88)
  const decorativeFrame = stageOn(level, 95)

  return (
    <div className="rounded-xl border border-border/70 bg-card p-6">
      <div className="flex flex-col gap-1">
        <div className="font-mono text-xs text-muted-foreground">
          framing · chartjunk slider
        </div>
        <h2 className="text-lg font-semibold tracking-tight">
          Same bars. Same numbers. Drag the slider from 0 to 100.
        </h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          One bar chart of the top languages across <span className="font-mono">oss-slu</span>.
          At 0 every pixel is data. As you drag, decorations pile on — the
          numbers never change, but your ability to read them does.
        </p>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div
          className={cn(
            'overflow-hidden rounded-md',
            decorativeFrame &&
              'ring-[6px] ring-amber-500/80 [box-shadow:inset_0_0_0_3px_#dc2626,inset_0_0_0_6px_#fde047,inset_0_0_0_9px_#0891b2]',
          )}
          style={
            decorativeFrame
              ? { padding: 10, background: 'repeating-linear-gradient(45deg,#fde047,#fde047 6px,#dc2626 6px,#dc2626 12px)' }
              : undefined
          }
        >
          <JunkChart
            data={LANG_DATA}
            level={level}
            x={x}
            y={y}
            innerW={innerW}
            innerH={innerH}
            gridTicks={gridTicks}
            heavyBorders={heavyBorders}
            thickTicks={thickTicks}
            denseGrid={denseGrid}
            valueLabels={valueLabels}
            rainbow={rainbow}
            shadows={shadows}
            crosshatch={crosshatch}
            gradientBg={gradientBg}
            bevel={bevel}
            gradientTitle={gradientTitle}
          />
          {legend && (
            <div
              className="grid grid-cols-4 gap-x-4 gap-y-1 border-4 border-double border-red-600 bg-gradient-to-r from-yellow-100 to-pink-100 px-3 py-2 font-mono text-[10px] font-bold text-slate-900 shadow-[0_6px_0_#000]"
              style={{ transform: 'translateY(-4px)' }}
            >
              {LANG_DATA.map((d, i) => (
                <span key={d.language} className="flex items-center gap-1.5">
                  <span
                    className="inline-block size-3 rounded-sm border border-black"
                    style={{ backgroundColor: LEGEND_PALETTE[i] }}
                  />
                  <span className="uppercase tracking-wide">{d.language}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <Slider
            value={[level]}
            onValueChange={([v]) => setLevel(v)}
            min={0}
            max={100}
            step={1}
            aria-label="chartjunk level"
          />
          <div className="flex items-baseline justify-between font-mono text-xs">
            <span className="text-muted-foreground">chartjunk level</span>
            <span className="text-2xl font-semibold tabular-nums text-foreground">
              {level}
            </span>
          </div>
          <DataInkMeter ratio={ratio} level={level} />
          <Offenses stages={STAGES} active={activeOffenses} />
        </aside>
      </div>

      <p className="mt-6 border-l-2 border-primary/60 pl-3 text-sm leading-relaxed text-muted-foreground">
        Each thing you add takes from the data. Each thing you remove gives
        back. Tufte&rsquo;s <em>data-ink ratio</em> is the fraction of a
        chart&rsquo;s ink that encodes the numbers. Above 90% is honest; below
        20% is decoration that hides its own data.
      </p>
    </div>
  )
}

type ChartProps = {
  data: LangDatum[]
  level: number
  x: d3.ScaleBand<string>
  y: d3.ScaleLinear<number, number>
  innerW: number
  innerH: number
  gridTicks: number[]
  heavyBorders: boolean
  thickTicks: boolean
  denseGrid: boolean
  valueLabels: boolean
  rainbow: boolean
  shadows: boolean
  crosshatch: boolean
  gradientBg: boolean
  bevel: boolean
  gradientTitle: boolean
}

function JunkChart({
  data,
  level,
  x,
  y,
  innerW,
  innerH,
  gridTicks,
  heavyBorders,
  thickTicks,
  denseGrid,
  valueLabels,
  rainbow,
  shadows,
  crosshatch,
  gradientBg,
  bevel,
  gradientTitle,
}: ChartProps) {
  // Bevel skew uses CSS transform, not SVG, so shadows still cast correctly.
  const bevelStyle = bevel
    ? { transform: 'perspective(900px) rotateX(22deg) rotateY(-6deg) skewX(-4deg)', transformOrigin: 'center bottom' }
    : undefined

  const chartBgStyle = gradientBg
    ? {
        background:
          'linear-gradient(135deg,#fef3c7 0%,#fbcfe8 35%,#c7d2fe 70%,#bae6fd 100%)',
      }
    : undefined

  const tickWidth = thickTicks ? 3 : 1
  const gridOpacity = denseGrid ? 0.9 : 0.35
  const gridWidth = denseGrid ? 1.4 : 1

  const outerBorder = heavyBorders
    ? 'ring-4 ring-red-600'
    : 'ring-1 ring-border'

  return (
    <div
      className={cn('relative bg-card', outerBorder)}
      style={chartBgStyle}
    >
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block w-full"
        role="img"
        aria-label="top languages in oss-slu repos"
        style={bevelStyle}
      >
        <defs>
          <pattern id="junk-crosshatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#000" strokeWidth="1.4" />
          </pattern>
          <linearGradient id="junk-title" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#dc2626" />
            <stop offset="25%" stopColor="#f59e0b" />
            <stop offset="55%" stopColor="#16a34a" />
            <stop offset="80%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
          <filter id="junk-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="3" dy="5" stdDeviation="2.2" floodColor="#000" floodOpacity="0.45" />
          </filter>
        </defs>

        <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
          {/* Title — clean at low levels, gradient + bold at high */}
          <text
            x={innerW / 2}
            y={-28}
            textAnchor="middle"
            fontWeight={gradientTitle ? 900 : 500}
            fontSize={gradientTitle ? 22 : 13}
            fontFamily={gradientTitle ? 'Impact, Arial Black, sans-serif' : 'inherit'}
            fill={gradientTitle ? 'url(#junk-title)' : 'var(--color-muted-foreground)'}
            style={
              gradientTitle
                ? { letterSpacing: '0.04em', paintOrder: 'stroke', stroke: '#000', strokeWidth: 1 }
                : undefined
            }
          >
            {gradientTitle
              ? 'TOP PROGRAMMING LANGUAGES IN OSS-SLU!!!'
              : 'Languages across oss-slu repos'}
          </text>

          {/* Gridlines */}
          {gridTicks.map((t) => (
            <line
              key={t}
              x1={0}
              x2={innerW}
              y1={y(t)}
              y2={y(t)}
              stroke={denseGrid ? '#64748b' : 'var(--color-border)'}
              strokeWidth={gridWidth}
              strokeDasharray={denseGrid ? undefined : '2 3'}
              opacity={gridOpacity}
            />
          ))}

          {/* Y tick labels */}
          {gridTicks.map((t) => (
            <text
              key={t}
              x={-8}
              y={y(t)}
              dy="0.32em"
              textAnchor="end"
              fontSize={10}
              fontFamily="monospace"
              fill="var(--color-muted-foreground)"
            >
              {t}
            </text>
          ))}

          {/* Y tick marks */}
          {thickTicks &&
            gridTicks.map((t) => (
              <line
                key={`yt-${t}`}
                x1={-6}
                x2={0}
                y1={y(t)}
                y2={y(t)}
                stroke="#111827"
                strokeWidth={tickWidth}
              />
            ))}

          {/* Bars */}
          {data.map((d, i) => {
            const bx = x(d.language) ?? 0
            const by = y(d.count)
            const bw = x.bandwidth()
            const bh = innerH - by
            const barColor = rainbow ? LEGEND_PALETTE[i] : 'var(--color-primary)'
            return (
              <g key={d.language} filter={shadows ? 'url(#junk-shadow)' : undefined}>
                <rect
                  x={bx}
                  y={by}
                  width={bw}
                  height={bh}
                  fill={barColor}
                  stroke={heavyBorders ? '#000' : 'none'}
                  strokeWidth={heavyBorders ? 2 : 0}
                  rx={heavyBorders || rainbow ? 0 : 2}
                />
                {crosshatch && (
                  <rect
                    x={bx}
                    y={by}
                    width={bw}
                    height={bh}
                    fill="url(#junk-crosshatch)"
                    opacity={0.35}
                    pointerEvents="none"
                  />
                )}
                {valueLabels && (
                  <text
                    x={bx + bw / 2}
                    y={by - 6}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fontFamily={heavyBorders ? 'Impact, sans-serif' : 'monospace'}
                    fill="#0f172a"
                  >
                    {d.count}
                  </text>
                )}
              </g>
            )
          })}

          {/* X axis line */}
          <line
            x1={0}
            x2={innerW}
            y1={innerH}
            y2={innerH}
            stroke={heavyBorders ? '#000' : 'var(--color-foreground)'}
            strokeWidth={heavyBorders ? 3 : 1}
            opacity={heavyBorders ? 1 : 0.45}
          />

          {/* X tick marks */}
          {thickTicks &&
            data.map((d) => {
              const bx = (x(d.language) ?? 0) + x.bandwidth() / 2
              return (
                <line
                  key={`xt-${d.language}`}
                  x1={bx}
                  x2={bx}
                  y1={innerH}
                  y2={innerH + 6}
                  stroke="#111827"
                  strokeWidth={tickWidth}
                />
              )
            })}

          {/* X tick labels */}
          {data.map((d) => {
            const bx = (x(d.language) ?? 0) + x.bandwidth() / 2
            return (
              <text
                key={`xl-${d.language}`}
                x={bx}
                y={innerH + 18}
                textAnchor="middle"
                fontSize={11}
                fontFamily="monospace"
                fill="var(--color-muted-foreground)"
              >
                {d.language}
              </text>
            )
          })}

          {/* Axis title */}
          <text
            x={innerW / 2}
            y={innerH + 46}
            textAnchor="middle"
            fontSize={11}
            fill="var(--color-muted-foreground)"
          >
            repo count
          </text>
        </g>
      </svg>

      {level >= 95 && (
        <div className="pointer-events-none absolute inset-0 flex items-start justify-end p-2">
          <span
            className="rounded-sm border-2 border-black bg-yellow-300 px-2 py-0.5 font-mono text-[10px] font-bold text-black"
            style={{ transform: 'rotate(8deg)', boxShadow: '2px 2px 0 #000' }}
          >
            ★ NEW CHART! ★
          </span>
        </div>
      )}
    </div>
  )
}

function DataInkMeter({ ratio, level }: { ratio: number; level: number }) {
  const pct = Math.round(ratio * 100)
  const tone =
    ratio > 0.75
      ? 'bg-emerald-500'
      : ratio > 0.45
        ? 'bg-amber-500'
        : 'bg-destructive'
  const verdict =
    ratio > 0.75
      ? 'mostly signal'
      : ratio > 0.45
        ? 'mostly noise'
        : 'chartjunk'
  return (
    <div className="rounded-md border border-border/60 bg-background p-3">
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
          data-ink ratio
        </span>
        <span className="font-mono text-xs tabular-nums">{pct}%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full transition-[width] duration-150', tone)}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">verdict</span>
        <span
          className={cn(
            'font-mono',
            ratio > 0.75
              ? 'text-emerald-700'
              : ratio > 0.45
                ? 'text-amber-700'
                : 'text-destructive',
          )}
        >
          {verdict}
        </span>
      </div>
      <div className="mt-1 text-[10px] text-muted-foreground">
        {level === 0
          ? 'at 0 — every pixel encodes a number.'
          : level >= 100
            ? 'at 100 — the data is buried.'
            : 'same data, progressively harder to read.'}
      </div>
    </div>
  )
}

function Offenses({
  stages,
  active,
}: {
  stages: JunkStage[]
  active: JunkStage[]
}) {
  const activeSet = new Set(active.map((s) => s.label))
  return (
    <div className="rounded-md border border-border/60 bg-background p-3">
      <div className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
        offenses ({active.length}/{stages.length})
      </div>
      <ul className="mt-2 space-y-1 text-[11px]">
        {stages.map((s) => {
          const on = activeSet.has(s.label)
          return (
            <li
              key={s.label}
              className={cn(
                'flex items-center justify-between transition-colors',
                on ? 'text-foreground' : 'text-muted-foreground/70',
              )}
            >
              <span className="flex items-center gap-1.5">
                <span
                  className={cn(
                    'inline-block size-1.5 rounded-full',
                    on ? 'bg-destructive' : 'bg-muted-foreground/30',
                  )}
                />
                {s.label}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground/70">
                {s.threshold}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

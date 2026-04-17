import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import { repos } from '@/lib/data'
import { Button } from '@/components/ui/button'
import { transformCss, CVD_LABEL, type CvdType } from '@/lib/color/cvd'
import { cn } from '@/lib/utils'

type Point = { name: string; stars: number; issues: number; lang: string }

const LANGS = ['Python', 'JavaScript', 'TypeScript', 'Java', 'Other'] as const
type Lang = (typeof LANGS)[number]

const POINTS: Point[] = repos
  .filter((r) => r.stars + r.open_issues > 0)
  .map((r) => {
    const lang = (LANGS as readonly string[]).includes(r.language ?? '')
      ? (r.language as Lang)
      : 'Other'
    return {
      name: r.name,
      stars: Math.max(1, r.stars),
      issues: Math.max(1, r.open_issues),
      lang,
    }
  })

// Deliberately red/green-heavy: it discriminates fine for trichromats but
// collapses under protanopia and deuteranopia. This is what students build by
// default when they reach for "the flag palette".
const HOSTILE: Record<Lang, string> = {
  Python: '#e41a1c',
  JavaScript: '#4daf4a',
  TypeScript: '#377eb8',
  Java: '#ff7f00',
  Other: '#984ea3',
}

// Okabe & Ito (2008), "Color Universal Design". Eight colors chosen to remain
// distinguishable under the three common CVD types.
const SAFE: Record<Lang, string> = {
  Python: '#0072B2',
  JavaScript: '#E69F00',
  TypeScript: '#009E73',
  Java: '#CC79A7',
  Other: '#56B4E9',
}

const CVD_OPTIONS: CvdType[] = [
  'none',
  'deuteranopia',
  'protanopia',
  'tritanopia',
]

export function CvdSimulator() {
  const [cvd, setCvd] = useState<CvdType>('deuteranopia')

  const hostile = useMemo(
    () =>
      Object.fromEntries(
        LANGS.map((l) => [l, transformCss(HOSTILE[l], cvd)]),
      ) as Record<Lang, string>,
    [cvd],
  )
  const safe = useMemo(
    () =>
      Object.fromEntries(
        LANGS.map((l) => [l, transformCss(SAFE[l], cvd)]),
      ) as Record<Lang, string>,
    [cvd],
  )

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h3 className="text-sm font-semibold tracking-tight">
          Color-vision deficiency: a palette that only works for some viewers
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Each dot is a repo (stars vs. open issues, log–log), colored by
          primary language. The two panels use different categorical palettes.
          Simulate a CVD and watch one of them fall apart. Around 8% of
          men of Northern European descent have some form of red–green CVD
          (deuteranopia or protanopia); tritanopia is much rarer.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-muted-foreground">
          simulate
        </span>
        {CVD_OPTIONS.map((opt) => (
          <Button
            key={opt}
            size="sm"
            variant={cvd === opt ? 'default' : 'outline'}
            aria-pressed={cvd === opt}
            onClick={() => setCvd(opt)}
          >
            {opt === 'none' ? 'no filter' : opt}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ScatterCard
          title="Red/green categorical palette"
          subtitle="Python red, JavaScript green — a common default."
          colors={hostile}
          verdict={
            cvd === 'protanopia' || cvd === 'deuteranopia'
              ? {
                  tone: 'bad',
                  text: 'Python and JavaScript have collapsed into the same muddy olive. Two categories have silently become one.',
                }
              : cvd === 'tritanopia'
                ? {
                    tone: 'ok',
                    text: 'Tritanopia shifts the blues and yellows more than the reds and greens; the red/green split still works here.',
                  }
                : {
                    tone: 'good',
                    text: 'Looks fine on normal vision. The failure only appears under simulation.',
                  }
          }
        />
        <ScatterCard
          title="Okabe–Ito CVD-safe palette"
          subtitle="Eight colors picked to stay separable under all three CVD types."
          colors={safe}
          verdict={{
            tone: 'good',
            text: 'Categories remain distinguishable across all simulated conditions. Same data, palette that doesn\u2019t abandon 8% of its audience.',
          }}
        />
      </div>

      <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
        <div className="font-mono text-xs uppercase tracking-wide">
          sources
        </div>
        <p className="mt-1 leading-relaxed">
          The simulation uses Machado, Oliveira &amp; Fernandes (2009),{' '}
          <em>A Physiologically-based Model for Simulation of Color Vision
          Deficiency</em>, at severity&nbsp;=&nbsp;1.0 (full dichromacy). The
          safe palette is Okabe &amp; Ito&rsquo;s{' '}
          <em>Color Universal Design</em> set. Current label:{' '}
          <span className="font-mono text-foreground">{CVD_LABEL[cvd]}</span>.
        </p>
      </div>
    </div>
  )
}

type Verdict = { tone: 'good' | 'ok' | 'bad'; text: string }

function ScatterCard({
  title,
  subtitle,
  colors,
  verdict,
}: {
  title: string
  subtitle: string
  colors: Record<Lang, string>
  verdict: Verdict
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h4 className="text-sm font-medium">{title}</h4>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">{subtitle}</p>
      <Scatter colors={colors} />
      <Legend colors={colors} />
      <p
        className={cn(
          'mt-3 rounded-md p-2 text-xs',
          verdict.tone === 'bad' && 'bg-destructive/10 text-destructive',
          verdict.tone === 'good' && 'bg-emerald-500/10 text-emerald-700',
          verdict.tone === 'ok' && 'bg-muted text-muted-foreground',
        )}
      >
        {verdict.text}
      </p>
    </div>
  )
}

function Scatter({ colors }: { colors: Record<Lang, string> }) {
  const width = 380
  const height = 260
  const margin = { top: 12, right: 12, bottom: 34, left: 44 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  const x = d3
    .scaleLog()
    .domain([1, d3.max(POINTS, (p) => p.stars) ?? 10])
    .range([0, innerW])
  const y = d3
    .scaleLog()
    .domain([1, d3.max(POINTS, (p) => p.issues) ?? 10])
    .range([innerH, 0])

  const xTicks = [1, 2, 5, 10]
  const yTicks = [1, 10, 100]

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full rounded-md ring-1 ring-border"
      role="img"
      aria-label="stars vs open issues by language"
    >
      <g transform={`translate(${margin.left},${margin.top})`}>
        {xTicks.map((t) => (
          <g key={t} transform={`translate(${x(t)},0)`}>
            <line
              y2={innerH}
              className="stroke-border"
              strokeDasharray="2 3"
            />
            <text
              y={innerH + 14}
              textAnchor="middle"
              className="fill-muted-foreground font-mono text-[9px]"
            >
              {t}
            </text>
          </g>
        ))}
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
              className="fill-muted-foreground font-mono text-[9px]"
            >
              {t}
            </text>
          </g>
        ))}
        {POINTS.map((p) => (
          <circle
            key={p.name}
            cx={x(p.stars)}
            cy={y(p.issues)}
            r={4.5}
            fill={colors[p.lang as Lang]}
            stroke="white"
            strokeWidth={0.6}
            opacity={0.92}
          />
        ))}
        <text
          x={innerW / 2}
          y={innerH + 28}
          textAnchor="middle"
          className="fill-muted-foreground text-[10px]"
        >
          stars (log)
        </text>
        <text
          transform={`translate(${-34},${innerH / 2}) rotate(-90)`}
          textAnchor="middle"
          className="fill-muted-foreground text-[10px]"
        >
          open issues (log)
        </text>
      </g>
    </svg>
  )
}

function Legend({ colors }: { colors: Record<Lang, string> }) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
      {LANGS.map((l) => (
        <span
          key={l}
          className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground"
        >
          <span
            className="inline-block size-2.5 rounded-sm"
            style={{ backgroundColor: colors[l] }}
          />
          {l}
        </span>
      ))}
    </div>
  )
}

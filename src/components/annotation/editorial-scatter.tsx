import { useMemo } from 'react'
import * as d3 from 'd3'
import { repos, type Repo } from '@/lib/data'

export type Story = 'none' | 'outliers' | 'language'

const WIDTH = 520
const HEIGHT = 380
const MARGIN = { top: 24, right: 24, bottom: 44, left: 52 }

const LANGUAGE_GROUPS: { id: string; match: (r: Repo) => boolean; color: string }[] = [
  {
    id: 'JavaScript / TypeScript',
    match: (r) => r.language === 'JavaScript' || r.language === 'TypeScript',
    color: 'var(--color-chart-1)',
  },
  {
    id: 'Python',
    match: (r) => r.language === 'Python',
    color: 'var(--color-chart-2)',
  },
  {
    id: 'Other / none',
    match: () => true,
    color: 'var(--color-chart-4)',
  },
]

const DATA = repos.filter((r) => r.open_issues > 0 || r.stars > 0)

// Course-style outliers: low stars, very high open_issues.
// These are issues-as-assignments, not issues-as-bugs.
const OUTLIER_NAMES = new Set(['course_dossp', 'course_capstone', 'workshop_bolt'])

export function EditorialScatter({ story }: { story: Story }) {
  const innerW = WIDTH - MARGIN.left - MARGIN.right
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom

  const x = useMemo(
    () =>
      d3
        .scaleLog()
        .base(10)
        .domain([0.5, Math.max(1, d3.max(DATA, (d) => d.stars) ?? 1) * 1.5])
        .range([0, innerW])
        .clamp(true),
    [innerW],
  )
  const y = useMemo(
    () =>
      d3
        .scaleLog()
        .base(10)
        .domain([0.5, (d3.max(DATA, (d) => d.open_issues) ?? 1) * 1.2])
        .range([innerH, 0])
        .clamp(true),
    [innerH],
  )

  const xTicks = [1, 3, 10, 30, 100]
  const yTicks = [1, 3, 10, 30, 100, 300]

  const showOutliers = story === 'outliers'
  const showLanguage = story === 'language'

  const outliers = DATA.filter((r) => OUTLIER_NAMES.has(r.name))

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="w-full rounded-md bg-card ring-1 ring-border"
      role="img"
      aria-label="oss-slu repos — stars vs open issues"
    >
      <text
        x={MARGIN.left}
        y={16}
        className="fill-foreground font-medium"
        fontSize={12}
      >
        {story === 'none' && 'oss-slu repos'}
        {story === 'outliers' &&
          'Course repos inflate issue counts — they track assignments, not bugs'}
        {story === 'language' &&
          'JavaScript & TypeScript repos concentrate in the high-issue band'}
      </text>

      <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
        {yTicks.map((t) => (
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
        {xTicks.map((t) => (
          <g key={t} transform={`translate(${x(t)}, ${innerH})`}>
            <line y2={4} className="stroke-muted-foreground" />
            <text
              y={16}
              textAnchor="middle"
              className="fill-muted-foreground font-mono"
              fontSize={10}
            >
              {t}
            </text>
          </g>
        ))}

        <line
          x1={0}
          x2={innerW}
          y1={innerH}
          y2={innerH}
          className="stroke-foreground/40"
        />

        <text
          x={innerW / 2}
          y={innerH + 36}
          textAnchor="middle"
          className="fill-muted-foreground"
          fontSize={11}
        >
          stars (log)
        </text>
        <text
          transform={`translate(${-36}, ${innerH / 2}) rotate(-90)`}
          textAnchor="middle"
          className="fill-muted-foreground"
          fontSize={11}
        >
          open issues (log)
        </text>

        {DATA.map((r) => {
          const cx = x(Math.max(0.5, r.stars))
          const cy = y(Math.max(0.5, r.open_issues))
          let fill = 'var(--color-muted-foreground)'
          let opacity = 0.55
          if (showLanguage) {
            const group = LANGUAGE_GROUPS.find((g) => g.match(r))!
            fill = group.color
            opacity = 0.85
          } else if (showOutliers) {
            opacity = OUTLIER_NAMES.has(r.name) ? 0.9 : 0.35
            fill = OUTLIER_NAMES.has(r.name)
              ? 'var(--color-foreground)'
              : 'var(--color-muted-foreground)'
          }
          return (
            <circle
              key={r.name}
              cx={cx}
              cy={cy}
              r={4}
              fill={fill}
              opacity={opacity}
            >
              <title>{`${r.name} · stars ${r.stars} · open issues ${r.open_issues}${r.language ? ` · ${r.language}` : ''}`}</title>
            </circle>
          )
        })}

        {showOutliers && (
          <OutlierAnnotations
            outliers={outliers}
            x={x}
            y={y}
            innerW={innerW}
          />
        )}

        {showLanguage && <LanguageAnnotations innerW={innerW} y={y} />}
      </g>
    </svg>
  )
}

function OutlierAnnotations({
  outliers,
  x,
  y,
  innerW,
}: {
  outliers: Repo[]
  x: d3.ScaleLogarithmic<number, number>
  y: d3.ScaleLogarithmic<number, number>
  innerW: number
}) {
  const top = [...outliers].sort((a, b) => b.open_issues - a.open_issues)[0]
  if (!top) return null
  const tx = x(Math.max(0.5, top.stars))
  const ty = y(Math.max(0.5, top.open_issues))
  const boxW = 216
  const boxH = 56
  const bx = Math.min(innerW - boxW - 4, tx + 48)
  const by = Math.max(4, ty - 16)

  return (
    <g>
      {outliers.map((r) => {
        const cx = x(Math.max(0.5, r.stars))
        const cy = y(Math.max(0.5, r.open_issues))
        return (
          <g key={r.name}>
            <circle
              cx={cx}
              cy={cy}
              r={12}
              className="fill-none stroke-foreground/70"
              strokeWidth={1}
            />
            <text
              x={cx + 14}
              y={cy + 3}
              className="fill-foreground font-mono"
              fontSize={10}
            >
              {r.name}
            </text>
          </g>
        )
      })}
      <line
        x1={tx + 12}
        y1={ty}
        x2={bx}
        y2={by + boxH / 2}
        className="stroke-foreground/40"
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
        Course / workshop repos
      </text>
      <text x={bx + 8} y={by + 32} className="fill-muted-foreground" fontSize={10}>
        Each &ldquo;issue&rdquo; is a student assignment
      </text>
      <text x={bx + 8} y={by + 46} className="fill-muted-foreground" fontSize={10}>
        or task — not a bug report.
      </text>
    </g>
  )
}

function LanguageAnnotations({
  innerW,
  y,
}: {
  innerW: number
  y: d3.ScaleLogarithmic<number, number>
}) {
  const bandTop = y(300)
  const bandBottom = y(10)

  return (
    <g>
      <rect
        x={0}
        y={bandTop}
        width={innerW}
        height={bandBottom - bandTop}
        className="fill-chart-1/5 stroke-chart-1/30"
        strokeDasharray="3 3"
        strokeWidth={1}
      />
      <text
        x={4}
        y={bandTop + 12}
        className="fill-muted-foreground font-mono"
        fontSize={10}
      >
        high-issue band · 10+ open
      </text>

      <g transform={`translate(${innerW - 150}, 4)`}>
        <rect
          x={0}
          y={0}
          width={150}
          height={LANGUAGE_GROUPS.length * 16 + 8}
          rx={3}
          className="fill-background stroke-foreground/20"
        />
        {LANGUAGE_GROUPS.map((g, i) => (
          <g key={g.id} transform={`translate(8, ${10 + i * 16})`}>
            <circle cx={4} cy={0} r={4} fill={g.color} />
            <text
              x={14}
              y={0}
              dy="0.32em"
              className="fill-foreground font-mono"
              fontSize={10}
            >
              {g.id}
            </text>
          </g>
        ))}
      </g>
    </g>
  )
}


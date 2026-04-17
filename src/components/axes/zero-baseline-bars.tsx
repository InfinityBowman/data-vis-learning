import { useMemo } from 'react'
import * as d3 from 'd3'
import { repos } from '@/lib/data'

type Datum = { name: string; value: number }

const WIDTH = 760
const HEIGHT = 360
const MARGIN = { top: 16, right: 24, bottom: 72, left: 56 }

const topTen: Datum[] = [...repos]
  .sort((a, b) => b.open_issues - a.open_issues)
  .slice(0, 10)
  .map((r) => ({ name: r.name, value: r.open_issues }))

export function ZeroBaselineBars({ startAtZero }: { startAtZero: boolean }) {
  const innerWidth = WIDTH - MARGIN.left - MARGIN.right
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom

  const xScale = useMemo(
    () =>
      d3
        .scaleBand()
        .domain(topTen.map((d) => d.name))
        .range([0, innerWidth])
        .padding(0.2),
    [innerWidth],
  )

  const values = topTen.map((d) => d.value)
  const dataMin = d3.min(values) ?? 0
  const dataMax = d3.max(values) ?? 1
  const yMin = startAtZero ? 0 : Math.max(0, dataMin - 1)

  const yScale = useMemo(
    () => d3.scaleLinear().domain([yMin, dataMax]).nice().range([innerHeight, 0]),
    [yMin, dataMax, innerHeight],
  )

  const yTicks = yScale.ticks(6)
  const spread = dataMax - dataMin
  const ratio = dataMax / Math.max(1, dataMin)

  return (
    <div className="flex flex-col gap-3">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full rounded-md bg-card ring-1 ring-border"
        role="img"
        aria-label="Open issues by repo"
      >
        <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
          {yTicks.map((tick) => (
            <g key={tick} transform={`translate(0, ${yScale(tick)})`}>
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
                {tick}
              </text>
            </g>
          ))}

          {topTen.map((d) => {
            const x = xScale(d.name) ?? 0
            const y = yScale(d.value)
            const h = innerHeight - y
            return (
              <g key={d.name}>
                <rect
                  x={x}
                  y={y}
                  width={xScale.bandwidth()}
                  height={h}
                  className="fill-primary/80"
                  rx={2}
                />
                <text
                  x={x + xScale.bandwidth() / 2}
                  y={y - 4}
                  textAnchor="middle"
                  className="fill-foreground text-[10px] font-mono"
                >
                  {d.value}
                </text>
              </g>
            )
          })}

          <line
            x1={0}
            x2={innerWidth}
            y1={innerHeight}
            y2={innerHeight}
            className="stroke-foreground/40"
          />

          {topTen.map((d) => {
            const x = (xScale(d.name) ?? 0) + xScale.bandwidth() / 2
            return (
              <text
                key={d.name}
                transform={`translate(${x}, ${innerHeight + 12}) rotate(-32)`}
                textAnchor="end"
                className="fill-muted-foreground text-[10px] font-mono"
              >
                {d.name.length > 18 ? d.name.slice(0, 17) + '…' : d.name}
              </text>
            )
          })}

          <text
            transform={`translate(${-40}, ${innerHeight / 2}) rotate(-90)`}
            textAnchor="middle"
            className="fill-muted-foreground text-[11px]"
          >
            open issues
          </text>

          <text
            x={4}
            y={-4}
            className="fill-muted-foreground text-[10px] font-mono"
          >
            y-axis starts at {yMin}
          </text>
        </g>
      </svg>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground font-mono">
        <span>min {dataMin}</span>
        <span>max {dataMax}</span>
        <span>spread {spread}</span>
        <span>max/min {ratio.toFixed(2)}×</span>
      </div>
    </div>
  )
}

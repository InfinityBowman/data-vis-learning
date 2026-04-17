import * as d3 from 'd3'

export type EncodingKey =
  | 'position'
  | 'length'
  | 'angle'
  | 'area'
  | 'luminance'
  | 'hue'
  | 'shape'
  | 'orientation'
  | 'texture'
  | 'motion'

export type EncodingFamily = 'quantitative' | 'categorical' | 'attention'

export type EncodingMeta = {
  key: EncodingKey
  label: string
  family: EncodingFamily
  rank: number | null
  note: string
}

export const encodingMeta: Record<EncodingKey, EncodingMeta> = {
  position: {
    key: 'position',
    label: 'Position',
    family: 'quantitative',
    rank: 1,
    note: 'Aligned on a common scale — the gold standard.',
  },
  length: {
    key: 'length',
    label: 'Length',
    family: 'quantitative',
    rank: 2,
    note: 'Unaligned bars. Still linear, but your eye has no common baseline.',
  },
  angle: {
    key: 'angle',
    label: 'Angle',
    family: 'quantitative',
    rank: 3,
    note: 'Pie slices. We read area and angle together — poorly.',
  },
  area: {
    key: 'area',
    label: 'Area',
    family: 'quantitative',
    rank: 4,
    note: 'Bubble size. Double the area looks like ~1.3× to most people.',
  },
  luminance: {
    key: 'luminance',
    label: 'Luminance',
    family: 'quantitative',
    rank: 5,
    note: 'Grayscale shading. Ordered, but low resolution.',
  },
  hue: {
    key: 'hue',
    label: 'Hue',
    family: 'quantitative',
    rank: 6,
    note: 'Rainbow color. Categorical at heart — ranking by hue is almost guessing.',
  },
  shape: {
    key: 'shape',
    label: 'Shape',
    family: 'categorical',
    rank: null,
    note: 'No inherent order. Use to separate groups on a scatter plot — species, teams, languages — not to rank.',
  },
  orientation: {
    key: 'orientation',
    label: 'Orientation',
    family: 'categorical',
    rank: null,
    note: 'Angle of a mark. Humans reliably distinguish ~4 orientations. Useful for fields (wind, flow); weak for quantity.',
  },
  texture: {
    key: 'texture',
    label: 'Texture',
    family: 'categorical',
    rank: null,
    note: 'Dots, stripes, crosshatch — the pre-print convention for categories in black-and-white.',
  },
  motion: {
    key: 'motion',
    label: 'Motion',
    family: 'attention',
    rank: null,
    note: 'The strongest pre-attentive channel. Your eye locks onto movement before anything else — reserve for one thing at a time.',
  },
}

export type Item = {
  id: string
  label: string
  value: number
}

type RendererProps = {
  items: Item[]
  choices: string[]
  max: number
  total: number
  onPick?: (id: string) => void
  disabled?: boolean
}

const TILE_SIZE = 140
const TILE_GAP = 28

function Label({ children }: { children: string }) {
  return (
    <div className="pointer-events-none text-center font-mono text-[11px] text-muted-foreground">
      {children}
    </div>
  )
}

function Tile({
  children,
  label,
  onPick,
  id,
  disabled,
}: {
  children: React.ReactNode
  label: string
  onPick?: (id: string) => void
  id: string
  disabled?: boolean
}) {
  const interactive = Boolean(onPick)
  const common = 'flex flex-col items-center gap-2 rounded-lg border border-border/60 bg-background p-3'
  const body = (
    <>
      <div
        className="flex items-center justify-center"
        style={{ width: TILE_SIZE, height: TILE_SIZE }}
      >
        {children}
      </div>
      <Label>{label}</Label>
    </>
  )
  if (!interactive) {
    return <div className={common}>{body}</div>
  }
  return (
    <button
      type="button"
      onClick={() => onPick?.(id)}
      disabled={disabled}
      className={`${common} transition-colors hover:border-primary/70 hover:bg-accent/40 disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {body}
    </button>
  )
}

function PositionRenderer({ items, choices, max, onPick, disabled }: RendererProps) {
  const width = choices.length * (TILE_SIZE + TILE_GAP)
  const height = TILE_SIZE + 60
  const padding = 20
  const barWidth = TILE_SIZE * 0.55
  const y = d3.scaleLinear().domain([0, max]).range([height - 30, padding])

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="max-w-full"
      role="img"
    >
      <line
        x1={padding}
        x2={width - padding}
        y1={height - 30}
        y2={height - 30}
        stroke="currentColor"
        className="text-border"
        strokeWidth={1}
      />
      {choices.map((id, i) => {
        const item = items.find((x) => x.id === id)!
        const cx = i * (TILE_SIZE + TILE_GAP) + (TILE_SIZE + TILE_GAP) / 2
        const top = y(item.value)
        return (
          <g key={id}>
            <rect
              x={cx - barWidth / 2}
              y={top}
              width={barWidth}
              height={height - 30 - top}
              className={
                onPick
                  ? 'cursor-pointer fill-primary/80 transition-colors hover:fill-primary'
                  : 'fill-primary/80'
              }
              onClick={() => !disabled && onPick?.(id)}
            />
            <text
              x={cx}
              y={height - 10}
              textAnchor="middle"
              className="fill-muted-foreground font-mono text-[11px]"
            >
              {item.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function LengthRenderer(props: RendererProps) {
  const { items, choices, max, onPick, disabled } = props
  const maxBarLen = TILE_SIZE - 30
  return (
    <div
      className="flex flex-wrap items-end justify-center gap-7"
      style={{ minHeight: TILE_SIZE + 40 }}
    >
      {choices.map((id) => {
        const item = items.find((x) => x.id === id)!
        const len = (item.value / max) * maxBarLen
        return (
          <Tile key={id} label={item.label} id={id} onPick={onPick} disabled={disabled}>
            <div
              className="rounded-sm bg-primary/80"
              style={{ width: 34, height: len }}
            />
          </Tile>
        )
      })}
    </div>
  )
}

function AngleRenderer(props: RendererProps) {
  const { items, choices, total, onPick, disabled } = props
  const r = TILE_SIZE / 2 - 8
  return (
    <div className="flex flex-wrap justify-center gap-7">
      {choices.map((id) => {
        const item = items.find((x) => x.id === id)!
        const arc = d3.arc<{ startAngle: number; endAngle: number }>()
          .innerRadius(0)
          .outerRadius(r)
        const slice = arc({
          startAngle: 0,
          endAngle: (item.value / total) * 2 * Math.PI,
        })!
        const rest = arc({
          startAngle: (item.value / total) * 2 * Math.PI,
          endAngle: 2 * Math.PI,
        })!
        return (
          <Tile key={id} label={item.label} id={id} onPick={onPick} disabled={disabled}>
            <svg width={TILE_SIZE} height={TILE_SIZE} viewBox={`${-TILE_SIZE / 2} ${-TILE_SIZE / 2} ${TILE_SIZE} ${TILE_SIZE}`}>
              <path d={rest} className="fill-muted" />
              <path d={slice} className="fill-primary/80" />
            </svg>
          </Tile>
        )
      })}
    </div>
  )
}

function AreaRenderer(props: RendererProps) {
  const { items, choices, max, onPick, disabled } = props
  const radius = d3.scaleSqrt().domain([0, max]).range([4, TILE_SIZE / 2 - 6])
  return (
    <div className="flex flex-wrap justify-center gap-7">
      {choices.map((id) => {
        const item = items.find((x) => x.id === id)!
        const r = radius(item.value)
        return (
          <Tile key={id} label={item.label} id={id} onPick={onPick} disabled={disabled}>
            <svg width={TILE_SIZE} height={TILE_SIZE}>
              <circle
                cx={TILE_SIZE / 2}
                cy={TILE_SIZE / 2}
                r={r}
                className="fill-primary/80"
              />
            </svg>
          </Tile>
        )
      })}
    </div>
  )
}

function LuminanceRenderer(props: RendererProps) {
  const { items, choices, max, onPick, disabled } = props
  const lum = d3.scaleLinear().domain([0, max]).range([0.92, 0.12])
  return (
    <div className="flex flex-wrap justify-center gap-7">
      {choices.map((id) => {
        const item = items.find((x) => x.id === id)!
        const l = lum(item.value)
        return (
          <Tile key={id} label={item.label} id={id} onPick={onPick} disabled={disabled}>
            <div
              className="h-24 w-24 rounded-md ring-1 ring-border"
              style={{ background: `rgb(${l * 255}, ${l * 255}, ${l * 255})` }}
            />
          </Tile>
        )
      })}
    </div>
  )
}

function HueRenderer(props: RendererProps) {
  const { items, choices, max, onPick, disabled } = props
  const color = d3.scaleSequential(d3.interpolateRainbow).domain([0, max])
  return (
    <div className="flex flex-wrap justify-center gap-7">
      {choices.map((id) => {
        const item = items.find((x) => x.id === id)!
        return (
          <Tile key={id} label={item.label} id={id} onPick={onPick} disabled={disabled}>
            <div
              className="h-24 w-24 rounded-md ring-1 ring-border"
              style={{ background: color(item.value) }}
            />
          </Tile>
        )
      })}
    </div>
  )
}

function ShapeRenderer(props: RendererProps) {
  const { items, choices, onPick, disabled } = props
  const size = 90
  const shapes: ((s: number) => React.ReactNode)[] = [
    (s) => <circle cx={s / 2} cy={s / 2} r={s * 0.4} />,
    (s) => (
      <rect x={s * 0.15} y={s * 0.15} width={s * 0.7} height={s * 0.7} />
    ),
    (s) => <polygon points={`${s / 2},${s * 0.12} ${s * 0.88},${s * 0.88} ${s * 0.12},${s * 0.88}`} />,
    (s) => {
      const cx = s / 2
      const cy = s / 2
      const outer = s * 0.45
      const inner = s * 0.2
      const pts: string[] = []
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outer : inner
        const a = (i * Math.PI) / 5 - Math.PI / 2
        pts.push(`${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`)
      }
      return <polygon points={pts.join(' ')} />
    },
  ]
  return (
    <div className="flex flex-wrap justify-center gap-7">
      {choices.map((id, i) => {
        const item = items.find((x) => x.id === id)!
        const draw = shapes[i % shapes.length]
        return (
          <Tile key={id} label={item.label} id={id} onPick={onPick} disabled={disabled}>
            <svg width={size} height={size} className="fill-primary/80">
              {draw(size)}
            </svg>
          </Tile>
        )
      })}
    </div>
  )
}

function OrientationRenderer(props: RendererProps) {
  const { items, choices, onPick, disabled } = props
  const size = 90
  const angles = [0, 30, 60, 90]
  return (
    <div className="flex flex-wrap justify-center gap-7">
      {choices.map((id, i) => {
        const item = items.find((x) => x.id === id)!
        const deg = angles[i % angles.length]
        return (
          <Tile key={id} label={item.label} id={id} onPick={onPick} disabled={disabled}>
            <svg width={size} height={size}>
              <g transform={`translate(${size / 2},${size / 2}) rotate(${deg})`}>
                <rect
                  x={-size * 0.42}
                  y={-4}
                  width={size * 0.84}
                  height={8}
                  rx={2}
                  className="fill-primary/80"
                />
              </g>
            </svg>
          </Tile>
        )
      })}
    </div>
  )
}

function TextureRenderer(props: RendererProps) {
  const { items, choices, onPick, disabled } = props
  const size = 90
  const patterns = [
    {
      id: 'tex-dots',
      defs: (
        <pattern id="tex-dots" width={8} height={8} patternUnits="userSpaceOnUse">
          <rect width={8} height={8} className="fill-muted" />
          <circle cx={4} cy={4} r={1.5} className="fill-foreground" />
        </pattern>
      ),
    },
    {
      id: 'tex-stripes',
      defs: (
        <pattern id="tex-stripes" width={8} height={8} patternUnits="userSpaceOnUse">
          <rect width={8} height={8} className="fill-muted" />
          <rect width={4} height={8} className="fill-foreground" />
        </pattern>
      ),
    },
    {
      id: 'tex-cross',
      defs: (
        <pattern id="tex-cross" width={8} height={8} patternUnits="userSpaceOnUse">
          <rect width={8} height={8} className="fill-muted" />
          <path d="M0,0 L8,8 M8,0 L0,8" className="stroke-foreground" strokeWidth={1} />
        </pattern>
      ),
    },
    {
      id: 'tex-solid',
      defs: (
        <pattern id="tex-solid" width={8} height={8} patternUnits="userSpaceOnUse">
          <rect width={8} height={8} className="fill-primary/80" />
        </pattern>
      ),
    },
  ]
  return (
    <div className="flex flex-wrap justify-center gap-7">
      <svg width={0} height={0} className="absolute">
        <defs>{patterns.map((p) => p.defs)}</defs>
      </svg>
      {choices.map((id, i) => {
        const item = items.find((x) => x.id === id)!
        const p = patterns[i % patterns.length]
        return (
          <Tile key={id} label={item.label} id={id} onPick={onPick} disabled={disabled}>
            <svg width={size} height={size}>
              <rect
                width={size}
                height={size}
                rx={6}
                fill={`url(#${p.id})`}
                stroke="var(--color-border)"
                strokeWidth={1}
              />
            </svg>
          </Tile>
        )
      })}
    </div>
  )
}

function MotionRenderer(props: RendererProps) {
  const { items, choices, onPick, disabled } = props
  const durations = [3200, 2000, 1200, 700]
  return (
    <div className="flex flex-wrap justify-center gap-7">
      {choices.map((id, i) => {
        const item = items.find((x) => x.id === id)!
        return (
          <Tile key={id} label={item.label} id={id} onPick={onPick} disabled={disabled}>
            <div
              className="h-16 w-16 animate-pulse rounded-full bg-primary/80"
              style={{ animationDuration: `${durations[i % durations.length]}ms` }}
            />
          </Tile>
        )
      })}
    </div>
  )
}

export function EncodingStage({
  encoding,
  ...props
}: RendererProps & { encoding: EncodingKey }) {
  switch (encoding) {
    case 'position':
      return <PositionRenderer {...props} />
    case 'length':
      return <LengthRenderer {...props} />
    case 'angle':
      return <AngleRenderer {...props} />
    case 'area':
      return <AreaRenderer {...props} />
    case 'luminance':
      return <LuminanceRenderer {...props} />
    case 'hue':
      return <HueRenderer {...props} />
    case 'shape':
      return <ShapeRenderer {...props} />
    case 'orientation':
      return <OrientationRenderer {...props} />
    case 'texture':
      return <TextureRenderer {...props} />
    case 'motion':
      return <MotionRenderer {...props} />
  }
}

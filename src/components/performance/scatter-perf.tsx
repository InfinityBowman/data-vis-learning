import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { generateScatter } from '@/lib/data/scatter-gaussian'
import { useFps } from './use-fps'
import { SVGScatter } from './svg-scatter'
import { CanvasScatter } from './canvas-scatter'
import { WebGLScatter } from './webgl-scatter'
import { cn } from '@/lib/utils'

type Renderer = 'svg' | 'canvas' | 'webgl'

const WIDTH = 720
const HEIGHT = 440
const INNER_MARGIN = 18

const N_MIN = 500
const N_MAX = 500_000
const N_STEP = 500

const RENDERER_COPY: Record<
  Renderer,
  { name: string; what: string; why: string }
> = {
  svg: {
    name: 'SVG',
    what:
      'N <circle> nodes in the DOM. Pan/zoom sets one transform attribute on a parent <g>.',
    why: 'The browser still has to hit-test, paint, and composite every node every frame. Dies around 10–20k.',
  },
  canvas: {
    name: 'Canvas 2D',
    what:
      'One <canvas>. Every frame: clear + redraw N rects with the current zoom transform.',
    why: 'No DOM cost. CPU rasterization scales ~linearly with N. Smooth into the low hundreds of thousands.',
  },
  webgl: {
    name: 'WebGL',
    what:
      'Points live in a GPU buffer. Pan/zoom is a uniform update. One draw call per frame.',
    why: 'The GPU transforms every vertex in parallel. 500k is barely work.',
  },
}

export function ScatterPerf() {
  const [n, setN] = useState(10_000)
  const [renderer, setRenderer] = useState<Renderer>('svg')
  const [transform, setTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity)
  const [element, setElement] = useState<Element | null>(null)

  const transformRef = useRef(transform)
  useEffect(() => {
    transformRef.current = transform
  })

  const points = useMemo(() => generateScatter(n), [n])

  const xScale = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([-5, 5])
        .range([INNER_MARGIN, WIDTH - INNER_MARGIN]),
    [],
  )
  const yScale = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([-5, 5])
        .range([HEIGHT - INNER_MARGIN, INNER_MARGIN]),
    [],
  )

  const { px, py } = useMemo(() => {
    const px = new Float32Array(points.n)
    const py = new Float32Array(points.n)
    for (let i = 0; i < points.n; i++) {
      px[i] = xScale(points.x[i])
      py[i] = yScale(points.y[i])
    }
    return { px, py }
  }, [points, xScale, yScale])

  const zoomRef = useRef<d3.ZoomBehavior<Element, unknown> | null>(null)
  if (zoomRef.current == null) {
    zoomRef.current = d3
      .zoom<Element, unknown>()
      .scaleExtent([0.3, 50])
      .on('zoom', (event) => {
        setTransform(event.transform)
      })
  }

  useEffect(() => {
    const zoom = zoomRef.current
    if (!element || !zoom) return
    const sel = d3.select(element)
    sel.call(zoom)
    // Preserve the existing transform when the renderer (and thus element) changes.
    sel.call(zoom.transform, transformRef.current)
    return () => {
      sel.on('.zoom', null)
    }
  }, [element])

  const handleReset = useCallback(() => {
    const zoom = zoomRef.current
    if (!element || !zoom) return
    d3.select(element)
      .transition()
      .duration(220)
      .call(zoom.transform, d3.zoomIdentity)
  }, [element])

  const onElement = useCallback((el: Element | null) => setElement(el), [])

  const fps = useFps()
  const fpsTone =
    fps >= 55
      ? 'text-emerald-600'
      : fps >= 30
        ? 'text-amber-600'
        : 'text-destructive'

  const copy = RENDERER_COPY[renderer]

  return (
    <div className="rounded-xl border border-border/70 bg-card p-6">
      <div className="flex flex-col gap-1">
        <div className="font-mono text-xs text-muted-foreground">
          framing · scatter at scale
        </div>
        <h2 className="text-lg font-semibold tracking-tight">
          Same scatter, three renderers. Drag to pan, wheel to zoom.
        </h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          The data is a seeded gaussian mixture — the shape never changes. What
          changes is how many points there are and how they&rsquo;re drawn.
          Push the point count, pan around, and watch the FPS counter.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="flex flex-col gap-2">
          <label className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            renderer
          </label>
          <ToggleGroup
            type="single"
            value={renderer}
            onValueChange={(v) => v && setRenderer(v as Renderer)}
            variant="outline"
            size="sm"
          >
            <ToggleGroupItem value="svg">SVG</ToggleGroupItem>
            <ToggleGroupItem value="canvas">Canvas</ToggleGroupItem>
            <ToggleGroupItem value="webgl">WebGL</ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="flex min-w-[260px] flex-1 flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <label className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
              point count
            </label>
            <span className="font-mono text-sm tabular-nums">
              {n.toLocaleString()}
            </span>
          </div>
          <Slider
            value={[n]}
            onValueChange={([v]) => setN(v)}
            min={N_MIN}
            max={N_MAX}
            step={N_STEP}
            aria-label="point count"
          />
        </div>

        <Button variant="outline" size="sm" onClick={handleReset}>
          reset view
        </Button>
      </div>

      <div className="relative mt-5 overflow-hidden rounded-md bg-background ring-1 ring-border">
        <div
          className={cn(
            'absolute top-2 right-2 z-10 rounded-md border border-border/70 bg-card/95 px-2 py-1 font-mono text-xs tabular-nums shadow-sm backdrop-blur',
            fpsTone,
          )}
          aria-live="polite"
        >
          {fps} fps
        </div>

        {renderer === 'svg' && (
          <SVGScatter
            px={px}
            py={py}
            n={n}
            transform={transform}
            width={WIDTH}
            height={HEIGHT}
            onElement={
              onElement as (el: SVGSVGElement | null) => void
            }
          />
        )}
        {renderer === 'canvas' && (
          <CanvasScatter
            px={px}
            py={py}
            n={n}
            transform={transform}
            width={WIDTH}
            height={HEIGHT}
            onElement={
              onElement as (el: HTMLCanvasElement | null) => void
            }
          />
        )}
        {renderer === 'webgl' && (
          <WebGLScatter
            px={px}
            py={py}
            n={n}
            transform={transform}
            width={WIDTH}
            height={HEIGHT}
            onElement={
              onElement as (el: HTMLCanvasElement | null) => void
            }
          />
        )}
      </div>

      <div className="mt-5 rounded-lg border border-border bg-card p-4">
        <div className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
          {copy.name}
        </div>
        <p className="mt-1 text-sm">{copy.what}</p>
        <p className="mt-1 text-sm text-muted-foreground">{copy.why}</p>
      </div>

      <div className="mt-4 rounded-md border border-dashed border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
        <span className="font-mono">honesty note ·</span> FPS depends on your
        machine, GPU, browser, and how much else is running. The numbers move,
        but the cliffs are real — the ordering of SVG → Canvas → WebGL holds
        everywhere.
      </div>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import type { ZoomTransform } from 'd3'

type Props = {
  px: Float32Array
  py: Float32Array
  n: number
  transform: ZoomTransform
  width: number
  height: number
  onElement: (el: SVGSVGElement | null) => void
}

// Realistic SVG pattern: d3-selection data-join inserts N <circle> nodes
// directly into the DOM (bypassing React's VDOM). Pan/zoom applies a single
// `transform` attribute on the parent <g>, which is the idiomatic trick —
// yet the browser still has to composite N nodes every frame, which is
// exactly the cliff the lesson is after.
export function SVGScatter({
  px,
  py,
  n,
  transform,
  width,
  height,
  onElement,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const gRef = useRef<SVGGElement>(null)

  useEffect(() => {
    onElement(svgRef.current)
    return () => onElement(null)
  }, [onElement])

  useEffect(() => {
    const g = gRef.current
    if (!g) return
    const indices = d3.range(n)
    d3.select(g)
      .selectAll<SVGCircleElement, number>('circle')
      .data(indices)
      .join(
        (enter) =>
          enter
            .append('circle')
            .attr('r', 1.5)
            .attr('fill', '#6366f1')
            .attr('fill-opacity', 0.55)
            .attr('cx', (i) => px[i])
            .attr('cy', (i) => py[i]),
        (update) =>
          update.attr('cx', (i) => px[i]).attr('cy', (i) => py[i]),
        (exit) => exit.remove(),
      )
  }, [px, py, n])

  useEffect(() => {
    const g = gRef.current
    if (!g) return
    g.setAttribute(
      'transform',
      `translate(${transform.x},${transform.y}) scale(${transform.k})`,
    )
  }, [transform])

  return (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      className="block cursor-grab touch-none select-none active:cursor-grabbing"
      role="img"
      aria-label={`SVG scatter, ${n} points`}
    >
      <rect width={width} height={height} fill="transparent" />
      <g ref={gRef} />
    </svg>
  )
}

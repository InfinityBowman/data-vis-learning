import { useEffect, useRef } from 'react'
import type { ZoomTransform } from 'd3'

type Props = {
  px: Float32Array
  py: Float32Array
  n: number
  transform: ZoomTransform
  width: number
  height: number
  onElement: (el: HTMLCanvasElement | null) => void
}

// Canvas 2D: every frame clears and re-rasterizes N points with the current
// zoom transform. No DOM, just pixels. Cost scales with N and with the area
// covered, not with scene-graph complexity.
export function CanvasScatter({
  px,
  py,
  n,
  transform,
  width,
  height,
  onElement,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    onElement(canvasRef.current)
    return () => onElement(null)
  }, [onElement])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
  }, [width, height])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const k = transform.k

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)

    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * transform.x, dpr * transform.y)
    ctx.fillStyle = 'rgba(99, 102, 241, 0.55)'

    // Squares are cheaper than arcs and look identical at this size.
    const r = 1.5
    for (let i = 0; i < n; i++) {
      ctx.fillRect(px[i] - r, py[i] - r, r * 2, r * 2)
    }
  }, [px, py, n, transform, width, height])

  return (
    <canvas
      ref={canvasRef}
      className="block cursor-grab touch-none select-none active:cursor-grabbing"
      aria-label={`Canvas scatter, ${n} points`}
    />
  )
}

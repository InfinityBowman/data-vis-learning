import * as d3 from 'd3'

export type ScatterPoints = {
  x: Float32Array
  y: Float32Array
  n: number
}

// Two-cluster gaussian mixture, seeded so the shape is stable when N changes.
export function generateScatter(n: number): ScatterPoints {
  const src = d3.randomLcg(0.42)
  const gauss = d3.randomNormal.source(src)(0, 1)
  const x = new Float32Array(n)
  const y = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    if (src() < 0.55) {
      x[i] = -1.4 + gauss() * 0.85
      y[i] = 0.1 + gauss() * 0.85
    } else {
      x[i] = 1.6 + gauss() * 1.0
      y[i] = 0.6 + gauss() * 1.0
    }
  }
  return { x, y, n }
}

import { color as d3color } from 'd3'

export type CvdType = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia'

// Machado, Oliveira, Fernandes (2009), "A Physiologically-based Model for
// Simulation of Color Vision Deficiency", IEEE Trans. Vis. Comput. Graph.
// Matrices operate in linear sRGB; we apply to gamma-encoded sRGB in practice
// because the loss in accuracy is small at typical screen contrasts and the
// teaching point survives. Values from the Machado supplementary tables at
// severity = 1.0 (dichromacy).
const MATRICES: Record<Exclude<CvdType, 'none'>, number[]> = {
  protanopia: [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882,
    -0.048116, 1.051998,
  ],
  deuteranopia: [
    0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182,
    0.04294, 0.968881,
  ],
  tritanopia: [
    1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733,
    0.691367, 0.3039,
  ],
}

function clamp8(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v
}

export function applyCvd(
  r: number,
  g: number,
  b: number,
  type: CvdType,
): [number, number, number] {
  if (type === 'none') return [r, g, b]
  const m = MATRICES[type]
  return [
    clamp8(Math.round(m[0] * r + m[1] * g + m[2] * b)),
    clamp8(Math.round(m[3] * r + m[4] * g + m[5] * b)),
    clamp8(Math.round(m[6] * r + m[7] * g + m[8] * b)),
  ]
}

export function transformCss(css: string, type: CvdType): string {
  if (type === 'none') return css
  const parsed = d3color(css)?.rgb()
  if (!parsed) return css
  const [r, g, b] = applyCvd(parsed.r, parsed.g, parsed.b, type)
  return `rgb(${r} ${g} ${b})`
}

export const CVD_LABEL: Record<CvdType, string> = {
  none: 'Normal vision',
  protanopia: 'Protanopia (~1% of men)',
  deuteranopia: 'Deuteranopia (~1% of men)',
  tritanopia: 'Tritanopia (~0.01%)',
}

export const CVD_SHORT: Record<CvdType, string> = {
  none: 'none',
  protanopia: 'protan',
  deuteranopia: 'deutan',
  tritanopia: 'tritan',
}

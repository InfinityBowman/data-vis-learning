import { useEffect, useRef, useState } from 'react'
import { color as d3color, interpolateViridis } from 'd3'

const SOURCE = '/images/moon-grayscale.jpg'
const RENDER_WIDTH = 480

type Rgb = [number, number, number]
type PaletteFn = (t: number) => Rgb

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x))
}

function luma(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function grayscale(t: number): Rgb {
  const v = Math.round(255 * t)
  return [v, v, v]
}

function viridis(t: number): Rgb {
  const c = d3color(interpolateViridis(t))!.rgb()
  return [c.r, c.g, c.b]
}

function jet(t: number): Rgb {
  const r = clamp01(Math.min(4 * t - 1.5, -4 * t + 4.5))
  const g = clamp01(Math.min(4 * t - 0.5, -4 * t + 3.5))
  const b = clamp01(Math.min(4 * t + 0.5, -4 * t + 2.5))
  return [Math.round(255 * r), Math.round(255 * g), Math.round(255 * b)]
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = h / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let r1 = 0
  let g1 = 0
  let b1 = 0
  if (hp < 1) [r1, g1, b1] = [c, x, 0]
  else if (hp < 2) [r1, g1, b1] = [x, c, 0]
  else if (hp < 3) [r1, g1, b1] = [0, c, x]
  else if (hp < 4) [r1, g1, b1] = [0, x, c]
  else if (hp < 5) [r1, g1, b1] = [x, 0, c]
  else [r1, g1, b1] = [c, 0, x]
  const m = l - c / 2
  return [
    Math.round(255 * (r1 + m)),
    Math.round(255 * (g1 + m)),
    Math.round(255 * (b1 + m)),
  ]
}

function linearToSrgb(u: number): number {
  const v = u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055
  return Math.max(0, Math.min(255, Math.round(255 * v)))
}

function oklchToRgb(L: number, C: number, hDeg: number): Rgb {
  const h = (hDeg * Math.PI) / 180
  const a = C * Math.cos(h)
  const b = C * Math.sin(h)
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.291485548 * b
  const ll = l_ ** 3
  const mm = m_ ** 3
  const ss = s_ ** 3
  const r = 4.0767416621 * ll - 3.3077115913 * mm + 0.2309699292 * ss
  const g = -1.2684380046 * ll + 2.6097574011 * mm - 0.3413193965 * ss
  const bl = -0.0041960863 * ll - 0.7034186147 * mm + 1.707614701 * ss
  return [linearToSrgb(r), linearToSrgb(g), linearToSrgb(bl)]
}

function hslHueSweep(t: number): Rgb {
  return hslToRgb(t * 360, 0.7, 0.5)
}

function oklchHueSweep(t: number): Rgb {
  return oklchToRgb(0.68, 0.15, t * 360)
}

function makeLUT(fn: PaletteFn): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256 * 4)
  for (let i = 0; i < 256; i++) {
    const [r, g, b] = fn(i / 255)
    lut[i * 4] = r
    lut[i * 4 + 1] = g
    lut[i * 4 + 2] = b
    lut[i * 4 + 3] = 255
  }
  return lut
}

type Palette = {
  id: 'grayscale' | 'viridis' | 'jet'
  label: string
  fn: PaletteFn
  lut: Uint8ClampedArray
  monotonic: boolean
  verdict: string
}

const palettes: Palette[] = [
  {
    id: 'grayscale',
    label: 'Grayscale',
    fn: grayscale,
    lut: makeLUT(grayscale),
    monotonic: true,
    verdict:
      'Luminance equals the data, directly. Your highest-acuity visual channel carries the signal, so craters along the terminator pop immediately.',
  },
  {
    id: 'viridis',
    label: 'Viridis',
    fn: viridis,
    lut: makeLUT(viridis),
    monotonic: true,
    verdict:
      'Hue varies but luminance still climbs monotonically from dark to bright. Fine structure survives because brightness, not hue, carries the quantity. Matplotlib made this the default in 2015.',
  },
  {
    id: 'jet',
    label: 'Jet',
    fn: jet,
    lut: makeLUT(jet),
    monotonic: false,
    verdict:
      'Luminance zig-zags through the range (dark blue → bright cyan → green → yellow → dark red). Smooth data grows false bands and crater rims dissolve into mid-range greens. Borland & Taylor (2007) called it harmful.',
  },
]

type HueSpace = {
  id: 'hsl' | 'oklch'
  label: string
  syntax: string
  fn: PaletteFn
  lut: Uint8ClampedArray
  verdict: string
}

const hueSpaces: HueSpace[] = [
  {
    id: 'hsl',
    label: 'HSL',
    syntax: 'hsl(h 70% 50%)',
    fn: hslHueSweep,
    lut: makeLUT(hslHueSweep),
    verdict:
      '"Lightness" here is nominal — a number, not a percept. Hold it at 50% and yellow still burns bright while blue sinks dark. If you build a categorical palette in an HSL picker, you accidentally rebuild jet.',
  },
  {
    id: 'oklch',
    label: 'OKLCH',
    syntax: 'oklch(0.68 0.15 h)',
    fn: oklchHueSweep,
    lut: makeLUT(oklchHueSweep),
    verdict:
      'L is perceptual lightness, C is perceptual chroma. Hold them fixed, sweep hue, and every stop reads with equal weight. Ship-safe for categorical palettes, sequential ramps, and dark-mode swaps alike.',
  },
]

function MoonCanvas({
  lums,
  width,
  height,
  lut,
}: {
  lums: Uint8Array | null
  width: number
  height: number
  lut: Uint8ClampedArray
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !lums || !width || !height) return
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const image = ctx.createImageData(width, height)
    for (let i = 0; i < lums.length; i++) {
      const v = lums[i]
      const off = i * 4
      image.data[off] = lut[v * 4]
      image.data[off + 1] = lut[v * 4 + 1]
      image.data[off + 2] = lut[v * 4 + 2]
      image.data[off + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
  }, [lums, width, height, lut])

  return <canvas ref={ref} className="h-full w-full" />
}

function ColormapStrip({ lut }: { lut: Uint8ClampedArray }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const w = 256
    const h = 12
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const image = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const off = (y * w + x) * 4
        image.data[off] = lut[x * 4]
        image.data[off + 1] = lut[x * 4 + 1]
        image.data[off + 2] = lut[x * 4 + 2]
        image.data[off + 3] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
  }, [lut])
  return (
    <canvas
      ref={ref}
      className="h-3 w-full rounded-sm"
      aria-label="colormap swatch"
    />
  )
}

function LuminanceCurve({ fn }: { fn: PaletteFn }) {
  const width = 200
  const height = 32
  const samples = 96
  const points = Array.from({ length: samples }, (_, i) => {
    const t = i / (samples - 1)
    const [r, g, b] = fn(t)
    const y = (1 - luma(r, g, b) / 255) * height
    const x = t * width
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')

  const monotoneRef = Array.from({ length: samples }, (_, i) => {
    const t = i / (samples - 1)
    const x = t * width
    const y = (1 - t) * height
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-full"
      role="img"
      aria-label="luminance versus input value"
    >
      <path
        d={monotoneRef}
        className="stroke-muted-foreground/30"
        strokeDasharray="2 3"
        fill="none"
        strokeWidth={1}
      />
      <path
        d={points}
        className="stroke-foreground"
        fill="none"
        strokeWidth={1.5}
      />
    </svg>
  )
}

function LuminanceCurveFlat({ fn }: { fn: PaletteFn }) {
  const width = 200
  const height = 32
  const samples = 96
  const vals = Array.from({ length: samples }, (_, i) => {
    const [r, g, b] = fn(i / (samples - 1))
    return luma(r, g, b) / 255
  })
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length
  const points = vals
    .map((v, i) => {
      const x = (i / (samples - 1)) * width
      const y = (1 - v) * height
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const refY = (1 - avg) * height
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-full"
      role="img"
      aria-label="luminance across hue"
    >
      <line
        x1={0}
        y1={refY}
        x2={width}
        y2={refY}
        className="stroke-muted-foreground/30"
        strokeDasharray="2 3"
        strokeWidth={1}
      />
      <path
        d={points}
        className="stroke-foreground"
        fill="none"
        strokeWidth={1.5}
      />
    </svg>
  )
}

function HslVsOklch() {
  return (
    <div className="mt-8 border-t border-border/60 pt-6">
      <div>
        <div className="font-mono text-xs text-muted-foreground">
          aside · picking your own colors
        </div>
        <h3 className="mt-1 text-lg font-semibold tracking-tight">
          HSL reaches the same trap. OKLCH doesn&rsquo;t.
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Sweep hue around the wheel with saturation/chroma and lightness
          fixed. The dashed line under each strip is that swatch&rsquo;s
          average luminance — the flatter the real curve hugs it, the more
          perceptually uniform the space is.
        </p>
      </div>

      <div className="mt-5 grid items-start gap-4 md:grid-cols-2">
        {hueSpaces.map((s) => (
          <figure
            key={s.id}
            className="flex flex-col gap-3 rounded-lg border border-border/60 bg-background p-3"
          >
            <div className="flex flex-col gap-1.5">
              <ColormapStrip lut={s.lut} />
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  luma vs. hue
                </span>
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {s.syntax}
                </span>
              </div>
              <LuminanceCurveFlat fn={s.fn} />
            </div>
            <figcaption className="flex flex-col gap-1">
              <span className="text-sm font-medium">{s.label}</span>
              <span className="text-xs text-muted-foreground">{s.verdict}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-5 text-sm text-muted-foreground">
        <div className="space-y-3 border-l-2 border-primary/60 pl-3 leading-relaxed">
          <p>
            HSL and HSV were invented in the 1970s to be cheap to compute, not
            to match human vision. LCh (CIELCh, 1976) and OKLCh (Björn
            Ottosson, 2020) are defined in perceptually uniform spaces — equal
            L really does look equally bright, equal C really does look
            equally vivid. Browsers ship OKLCh natively in the{' '}
            <code className="font-mono text-xs">oklch()</code> CSS function, so
            there&rsquo;s no runtime cost to preferring it.
          </p>
          <p className="text-xs">
            Rather than bake a picker in here, play with the canonical ones:
          </p>
          <ul className="flex flex-col gap-1 text-xs">
            <li>
              <a
                href="https://oklch.com"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                oklch.com
              </a>{' '}
              — OKLCh picker with sRGB/P3/Rec2020 gamut previews.
            </li>
            <li>
              <a
                href="https://huetone.ardov.ru"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                huetone.ardov.ru
              </a>{' '}
              — full palette builder with APCA contrast and enforced
              L*/C* uniformity across scales.
            </li>
            <li>
              <a
                href="https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                evilmartians: OKLCh in CSS
              </a>{' '}
              — the &ldquo;why&rdquo; essay.
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export function ColormapComparison() {
  const [lums, setLums] = useState<Uint8Array | null>(null)
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 })

  useEffect(() => {
    const img = new Image()
    img.src = SOURCE
    img.onload = () => {
      const w = RENDER_WIDTH
      const h = Math.round((img.naturalHeight / img.naturalWidth) * w)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0, w, h)
      const data = ctx.getImageData(0, 0, w, h).data
      const out = new Uint8Array(w * h)
      for (let i = 0; i < out.length; i++) {
        out[i] = Math.round(luma(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]))
      }
      setLums(out)
      setDims({ w, h })
    }
  }, [])

  return (
    <div className="rounded-xl border border-border/70 bg-card p-6">
      <div>
        <div className="font-mono text-xs text-muted-foreground">
          opener · colormap choice
        </div>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">
          Same data. Three colormaps.
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Every panel below is the same lunar photograph. Only the palette
          differs — each pixel&rsquo;s luminance is fed through a different
          color map. Grayscale and viridis reveal craters along the terminator
          instantly; jet buries them in false color bands.
        </p>
      </div>

      <div className="mt-5 grid items-start gap-4 md:grid-cols-3">
        {palettes.map((p) => (
          <figure
            key={p.id}
            className="flex flex-col gap-3 rounded-lg border border-border/60 bg-background p-3"
          >
            <div className="overflow-hidden rounded-md bg-muted">
              <MoonCanvas
                lums={lums}
                width={dims.w}
                height={dims.h}
                lut={p.lut}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <ColormapStrip lut={p.lut} />
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  luma vs. value
                </span>
                <span
                  className={
                    p.monotonic
                      ? 'rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700'
                      : 'rounded bg-destructive/10 px-1.5 py-0.5 font-mono text-[10px] text-destructive'
                  }
                >
                  {p.monotonic ? 'monotonic' : 'non-monotonic'}
                </span>
              </div>
              <LuminanceCurve fn={p.fn} />
            </div>
            <figcaption className="flex flex-col gap-1">
              <span className="text-sm font-medium">{p.label}</span>
              <span className="text-xs text-muted-foreground">
                {p.verdict}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-6 text-sm text-muted-foreground">
        <div className="space-y-3 border-l-2 border-primary/60 pl-3 leading-relaxed">
          <p>
            The visual cortex builds a high-acuity <em>luminance</em> channel
            from cone signals and two lower-resolution chromatic channels
            (red-green, blue-yellow). Luminance edges are sharp; hue edges are
            softer — chromatic aberration in the lens smears them and there are
            far fewer short-wavelength cones to resolve blue detail. JPEG
            exploits this with 4:2:0 chroma subsampling: throws away 75% of
            color resolution and you don&rsquo;t notice.
          </p>
          <p>
            <strong>Luminance-monotonic</strong> palettes (grayscale, viridis,
            plasma, magma) put the quantity on the channel your eye resolves
            best, so fine structure survives. <strong>Jet</strong> rides the
            rainbow — its luminance goes <em>dark&nbsp;→&nbsp;bright&nbsp;→
            darker&nbsp;→&nbsp;bright&nbsp;→&nbsp;dark</em> across the range
            (see the dashed reference line vs. the real curve under each
            swatch). Smooth data sprouts false bands and mid-range detail melts
            away.
          </p>
          <p className="text-xs">
            A note on a common myth: luminance sensitivity is <em>not</em>{' '}
            primarily a rods-vs-cones story. Rods saturate at screen brightness
            and barely contribute during normal viewing — the effect comes from
            how the brain wires the three cone types into luminance and
            chromatic channels. Canonical reading: Borland &amp; Taylor (2007),{' '}
            <em>Rainbow Color Map (Still) Considered Harmful</em>. Matplotlib
            dropped jet as its default in 2015 for exactly this reason.
          </p>
        </div>
      </div>

      <HslVsOklch />
    </div>
  )
}

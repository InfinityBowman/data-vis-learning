export type DemoMeta = {
  number: string
  title: string
  tagline: string
  prompt: string
  to:
    | '/demos/encoding'
    | '/demos/chart-type'
    | '/demos/axes'
    | '/demos/color'
    | '/demos/data-ink'
    | '/demos/annotation'
    | '/demos/performance'
}

export const demos: DemoMeta[] = [
  {
    number: '01',
    title: 'Encoding Channels',
    tagline: 'Which channel reveals the signal fastest?',
    prompt:
      'Same data, six encodings. Find the outlier in each. Time yourself.',
    to: '/demos/encoding',
  },
  {
    number: '02',
    title: 'Chart Type Selection',
    tagline: 'The wrong chart can hide the entire story.',
    prompt:
      'Swap between pie, bar, and line for the same dataset. What do you miss?',
    to: '/demos/chart-type',
  },
  {
    number: '03',
    title: 'Axes & Scale',
    tagline: 'Truncated zero. Log vs linear. Reversed time.',
    prompt:
      'Flip axis settings and watch the narrative change without touching the data.',
    to: '/demos/axes',
  },
  {
    number: '04',
    title: 'Color',
    tagline: 'Rainbow ≠ ordered. Red/green ≠ universal.',
    prompt:
      'Toggle palettes and simulate color-vision deficiencies on the same chart.',
    to: '/demos/color',
  },
  {
    number: '05',
    title: 'Data-Ink & Clutter',
    tagline: 'Everything non-essential is noise.',
    prompt: 'Dial gridlines, borders, and chartjunk from 0 to 100.',
    to: '/demos/data-ink',
  },
  {
    number: '06',
    title: 'Annotation',
    tagline: 'A chart without labels is a shape.',
    prompt:
      'Layer annotations progressively. Where does the chart start reading itself?',
    to: '/demos/annotation',
  },
  {
    number: '07',
    title: 'Performance',
    tagline: 'SVG vs Canvas vs WebGL at scale.',
    prompt:
      'Crank the point count. Watch FPS collapse. Swap renderers. Reason about why.',
    to: '/demos/performance',
  },
]

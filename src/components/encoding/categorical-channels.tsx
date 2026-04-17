import { useMemo } from 'react'
import { repos } from '@/lib/data'
import {
  EncodingStage,
  encodingMeta,
  type EncodingKey,
  type Item,
} from './encodings'

const CATEGORICAL_ORDER: EncodingKey[] = [
  'shape',
  'orientation',
  'texture',
  'motion',
]

const LABELS = ['A', 'B', 'C', 'D']

function pickItems(): Item[] {
  const sample = [...repos]
    .filter((r) => r.language && r.stars >= 1)
    .sort((a, b) => b.stars - a.stars)
    .slice(0, 4)
  return sample.map((r, i) => ({
    id: String(i),
    label: LABELS[i],
    value: r.stars,
  }))
}

const FAMILY_LABEL: Record<'quantitative' | 'categorical' | 'attention', string> =
  {
    quantitative: 'QUANTITATIVE',
    categorical: 'CATEGORICAL',
    attention: 'ATTENTION',
  }

export function CategoricalChannels() {
  const items = useMemo(() => pickItems(), [])
  const choices = items.map((i) => i.id)

  return (
    <div className="rounded-xl border border-border/70 bg-card p-6">
      <div>
        <div className="font-mono text-xs text-muted-foreground">
          beyond ranking · categorical &amp; attention channels
        </div>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">
          Four more channels in your toolkit.
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          The Cleveland–McGill ranking covers channels that encode{' '}
          <em>quantity</em>. But your visual system has more channels than
          that — ones built for <em>grouping</em> and <em>attention</em>. They
          can&rsquo;t tell you which value is larger, but they can tell you
          which items belong together and which one you should look at first.
        </p>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {CATEGORICAL_ORDER.map((key) => {
          const meta = encodingMeta[key]
          return (
            <figure
              key={key}
              className="flex flex-col gap-3 rounded-lg border border-border/60 bg-background p-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium">{meta.label}</span>
                <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  {FAMILY_LABEL[meta.family]}
                </span>
              </div>
              <div className="flex min-h-[180px] items-center justify-center">
                <EncodingStage
                  encoding={key}
                  items={items}
                  choices={choices}
                  max={1}
                  total={1}
                />
              </div>
              <figcaption className="text-xs text-muted-foreground">
                {meta.note}
              </figcaption>
            </figure>
          )
        })}
      </div>

      <div className="mt-6 border-l-2 border-primary/60 pl-3 text-sm text-muted-foreground">
        <p>
          Rule of thumb: reach for <strong>shape</strong> when you need to
          split one scatter into two or three overlaid groups;{' '}
          <strong>orientation</strong> when you are drawing a field (wind,
          gradient, flow) rather than values; <strong>texture</strong> when
          you are locked into black-and-white output (many academic journals
          still are); and <strong>motion</strong> when one item must grab the
          reader&rsquo;s attention above all else — never for more than one
          at a time.
        </p>
      </div>
    </div>
  )
}

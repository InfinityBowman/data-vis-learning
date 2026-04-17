import { useMemo } from 'react'
import * as d3 from 'd3'
import { repos } from '@/lib/data'
import {
  EncodingStage,
  encodingMeta,
  type EncodingKey,
  type Item,
} from './encodings'

const ENCODING_ORDER: EncodingKey[] = [
  'position',
  'length',
  'angle',
  'area',
  'luminance',
  'hue',
]

const ITEM_LABELS = ['A', 'B', 'C', 'D']

function pickDataset(): Item[] {
  const sample = [...repos]
    .filter((r) => r.open_issues >= 4 && r.open_issues <= 80)
    .sort((a, b) => b.open_issues - a.open_issues)
  const spread = [sample[1], sample[4], sample[10], sample[18]].filter(Boolean)
  return spread.map((r, i) => ({
    id: String(i),
    label: ITEM_LABELS[i],
    value: r.open_issues,
  }))
}

export function SpeedChallenge() {
  const items = useMemo(() => pickDataset(), [])
  const max = d3.max(items, (d) => d.value)!
  const total = d3.sum(items, (d) => d.value)
  const choices = items.map((i) => i.id)
  const maxItem = items.reduce((best, cur) =>
    cur.value > best.value ? cur : best,
  )

  return (
    <div className="rounded-xl border border-border/70 bg-card p-6">
      <div>
        <div className="font-mono text-xs text-muted-foreground">
          six channels · one dataset
        </div>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">
          Same four values, rendered six ways.
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Open-issue counts for four oss-slu repos: A={items[0].value},
          B={items[1].value}, C={items[2].value}, D={items[3].value}. The
          largest is always <span className="font-mono">{maxItem.label}</span>.
          Scan each encoding and notice how quickly your eye locates it — and
          how confident you feel about the answer. That gap between {' '}
          <em>how fast</em> and <em>how sure</em> is the perceptual bandwidth
          of each channel.
        </p>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {ENCODING_ORDER.map((key) => {
          const meta = encodingMeta[key]
          return (
            <figure
              key={key}
              className="flex flex-col gap-3 rounded-lg border border-border/60 bg-background p-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[10px] text-muted-foreground">
                    #{meta.rank}
                  </span>
                  <span className="text-sm font-medium">{meta.label}</span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  {key === 'position' || key === 'length'
                    ? 'quantitative'
                    : key === 'angle' || key === 'area'
                      ? 'size-based'
                      : 'color-based'}
                </span>
              </div>
              <div className="flex min-h-[180px] items-center justify-center">
                <EncodingStage
                  encoding={key}
                  items={items}
                  choices={choices}
                  max={max}
                  total={total}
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
          Cleveland &amp; McGill (1984) ranked these channels by how accurately
          people read quantities from them. The order above — position, length,
          angle, area, luminance, hue — is theirs. The practical takeaway: if
          your reader needs to <em>compare numbers</em>, encode with position
          or length. Reach for hue only when the data is categorical or you
          just need to group, not rank.
        </p>
      </div>
    </div>
  )
}

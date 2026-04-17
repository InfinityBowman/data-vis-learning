import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { DemoShell } from '@/components/demo-shell'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { demos } from '@/lib/demos'
import {
  AnnotationLayers,
  type LayerId,
} from '@/components/annotation/annotation-layers'
import {
  EditorialScatter,
  type Story,
} from '@/components/annotation/editorial-scatter'

const meta = demos.find((d) => d.to === '/demos/annotation')!

export const Route = createFileRoute('/demos/annotation')({
  component: AnnotationDemo,
})

export function AnnotationDemo() {
  return (
    <DemoShell number={meta.number} title={meta.title} tagline={meta.tagline}>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        A chart without annotation is a shape. Two exercises: first, watch a
        line turn from a squiggle into a story as labels, references, and
        callouts pile on. Then see the same scatter argue two different
        narratives — because annotation is editorial.
      </p>

      <Tabs defaultValue="layers" className="gap-6">
        <TabsList>
          <TabsTrigger value="layers">1. Annotation layers</TabsTrigger>
          <TabsTrigger value="editorial">2. Same data, two stories</TabsTrigger>
        </TabsList>

        <TabsContent value="layers">
          <LayersPanel />
        </TabsContent>
        <TabsContent value="editorial">
          <EditorialPanel />
        </TabsContent>
      </Tabs>
    </DemoShell>
  )
}

const LAYER_COPY: {
  id: LayerId
  name: string
  answers: string
  body: string
}[] = [
  {
    id: 0,
    name: 'L0 · raw line',
    answers: 'that something rose and fell',
    body: 'A shape. You can roughly tell activity is uneven, but the axes, units, timeframe, and even the direction of "up" are all your own projection. This is what "the data speaks for itself" actually looks like.',
  },
  {
    id: 1,
    name: 'L1 · axes & title',
    answers: 'what the chart is of, and in what units',
    body: 'Title, axis labels, tick values. Now you know this is monthly issue volume across ~3.5 years for a specific repo. Everything after this point is editorial choice on top of a legible frame.',
  },
  {
    id: 2,
    name: 'L2 · reference line',
    answers: 'which months were above or below typical',
    body: 'A dashed baseline at the repo average turns every data point into an implicit comparison. Spikes become spikes relative to something, not just relative to the y-axis floor.',
  },
  {
    id: 3,
    name: 'L3 · event rules',
    answers: 'whether the pattern has a calendar',
    body: 'Vertical rules mark plausible semester events — fall sprints, summer lulls. A yearly rhythm that was invisible in the raw line becomes structural. (These rules are illustrative; see the honesty note below.)',
  },
  {
    id: 4,
    name: 'L4 · peak callout',
    answers: 'what the single dominant moment was',
    body: 'One prose callout on the Feb 2024 peak anchors the story. The callout is visually louder than everything else — which is the point. The eye now has a place to land first.',
  },
  {
    id: 5,
    name: 'L5 · endpoint labels',
    answers: 'where the chart starts and ends, at a glance',
    body: 'Labels on the first and last data points let a reader skim the chart without tracing gridlines. Useful when the chart lives in a slide deck or report and nobody is going to hover.',
  },
]

function LayersPanel() {
  const [layer, setLayer] = useState<LayerId>(0)
  const copy = LAYER_COPY[layer]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
          Pi4Micronaut — monthly issues & PRs, 2022-10 → 2026-04
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Start at L0 and step up. At each level, notice a new question you can
          now answer from the chart alone.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {LAYER_COPY.map((l) => (
          <Button
            key={l.id}
            variant={layer === l.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setLayer(l.id)}
            aria-pressed={layer === l.id}
          >
            L{l.id}
          </Button>
        ))}
      </div>

      <AnnotationLayers layer={layer} />

      <div className="rounded-lg border border-border bg-card p-4">
        <div className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
          {copy.name}
        </div>
        <div className="mt-1 font-heading text-base font-medium">
          now you can tell {copy.answers}.
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{copy.body}</p>
      </div>

      {layer >= 3 && (
        <div className="rounded-md border border-dashed border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
          <span className="font-mono">honesty note ·</span> the vertical event
          rules (&ldquo;fall sprint&rdquo;, &ldquo;summer lull&rdquo;) are
          illustrative labels plausible for a student-led OSS org on an academic
          calendar — they&rsquo;re not sourced from commit history or release
          tags. In real work, only annotate with events you can cite.
        </div>
      )}
    </div>
  )
}

const STORY_COPY: Record<Story, { title: string; body: string }> = {
  none: {
    title: 'Just dots — no story',
    body: 'Stars versus open issues on log-log axes for oss-slu repos. You can see two clusters and a handful of extreme points, but the chart is not arguing anything yet. A viewer has to decide what matters.',
  },
  outliers: {
    title: 'Story A — "issues" mean different things',
    body: 'Three repos sit far above everything else with near-zero stars. The annotation calls out that these are course and workshop repos, where GitHub issues are used as an assignment tracker, not a bug queue. Conclusion: the y-axis is semantically impure, and a raw "open issues" ranking would mislead.',
  },
  language: {
    title: 'Story B — the activity lives in JS/TS',
    body: 'Same 69 dots, colored by language group. A faint band marks repos with 10+ open issues; the majority of points in that band are JavaScript or TypeScript. Conclusion: if you want to meet contributors where they are, ship in JS/TS.',
  },
}

function EditorialPanel() {
  const [story, setStory] = useState<Story>('none')
  const copy = STORY_COPY[story]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
          oss-slu repos — stars vs open issues
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          The data does not change between these three views. The annotation
          does. Watch the same cloud of dots be recruited into two different
          arguments.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SegButton active={story === 'none'} onClick={() => setStory('none')}>
          No annotation
        </SegButton>
        <SegButton
          active={story === 'outliers'}
          onClick={() => setStory('outliers')}
        >
          Story A · course outliers
        </SegButton>
        <SegButton
          active={story === 'language'}
          onClick={() => setStory('language')}
        >
          Story B · language split
        </SegButton>
      </div>

      <EditorialScatter story={story} />

      <div className="rounded-lg border border-border bg-card p-4">
        <div className="font-heading text-base font-medium">{copy.title}</div>
        <p className="mt-1 text-sm text-muted-foreground">{copy.body}</p>
      </div>

      <div className="rounded-md border border-dashed border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
        <span className="font-mono">takeaway ·</span> annotation is editorial.
        Choosing what to circle, label, and caption is choosing which of a
        dataset&rsquo;s many plausible narratives you&rsquo;re going to
        foreground. The dots do not choose for you.
      </div>
    </div>
  )
}

function SegButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Button
      variant={active ? 'default' : 'outline'}
      size="sm"
      onClick={onClick}
      aria-pressed={active}
    >
      {children}
    </Button>
  )
}

import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { DemoShell } from '@/components/demo-shell'
import { demos } from '@/lib/demos'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { ZeroBaselineBars } from '@/components/axes/zero-baseline-bars'
import {
  LifetimeHistogram,
  type HistScale,
} from '@/components/axes/lifetime-histogram'

const meta = demos.find((d) => d.to === '/demos/axes')!

export const Route = createFileRoute('/demos/axes')({
  component: AxesDemo,
})

export function AxesDemo() {
  return (
    <DemoShell number={meta.number} title={meta.title} tagline={meta.tagline}>
      <Tabs defaultValue="baseline" className="gap-6">
        <TabsList>
          <TabsTrigger value="baseline">Y-axis baseline</TabsTrigger>
          <TabsTrigger value="scale">Linear vs log</TabsTrigger>
        </TabsList>

        <TabsContent value="baseline">
          <BaselinePanel />
        </TabsContent>
        <TabsContent value="scale">
          <ScalePanel />
        </TabsContent>
      </Tabs>
    </DemoShell>
  )
}

function BaselinePanel() {
  const [startAtZero, setStartAtZero] = useState(true)

  const title = startAtZero ? 'Similar issue counts' : 'Dramatic disparity'
  const body = startAtZero
    ? 'With the y-axis anchored at 0, the top-10 oss-slu repos look broadly comparable. The eye reads bar heights as a ratio, so small differences stay small.'
    : 'The same data, with the baseline raised to just below the minimum, turns a modest gap into a cliff. The bars now encode differences from the minimum, not from zero — a trick as old as cable-news graphics.'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="text-xs uppercase tracking-wide text-muted-foreground font-mono">
          Open issues — top 10 oss-slu repos
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Same numbers. Same bars. Move the y-axis floor and watch the story
          flip.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SegButton
          active={startAtZero}
          onClick={() => setStartAtZero(true)}
        >
          Start at 0 (honest)
        </SegButton>
        <SegButton
          active={!startAtZero}
          onClick={() => setStartAtZero(false)}
        >
          Start near min (exaggerated)
        </SegButton>
      </div>

      <ZeroBaselineBars startAtZero={startAtZero} />

      <Caption tone={startAtZero ? 'calm' : 'alarm'} title={title} body={body} />
    </div>
  )
}

function ScalePanel() {
  const [scale, setScale] = useState<HistScale>('linear')

  const copy = scaleCopy[scale]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="text-xs uppercase tracking-wide text-muted-foreground font-mono">
          Pi4Micronaut — time to close (487 issues + PRs, 2022–2026)
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          The lifetime distribution is heavy-tailed: most things close in hours,
          a handful linger for years. The x-axis scale decides whether you see
          the long tail at all.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SegButton active={scale === 'linear'} onClick={() => setScale('linear')}>
          Linear
        </SegButton>
        <SegButton active={scale === 'log10'} onClick={() => setScale('log10')}>
          Log-10
        </SegButton>
        <SegButton active={scale === 'log2'} onClick={() => setScale('log2')}>
          Log-2
        </SegButton>
      </div>

      <LifetimeHistogram scale={scale} />

      <Caption tone={copy.tone} title={copy.title} body={copy.body} />
    </div>
  )
}

const scaleCopy: Record<
  HistScale,
  { title: string; body: string; tone: 'calm' | 'alarm' }
> = {
  linear: {
    tone: 'alarm',
    title: 'Everything closes fast (?)',
    body: 'On a linear x-axis the long tail dominates the domain, so 95%+ of issues collapse into the first bin. You cannot see the shape of the distribution — only that the outliers exist.',
  },
  log10: {
    tone: 'calm',
    title: 'The real shape, in orders of magnitude',
    body: 'A log-10 x-axis gives each decade equal width. Now the distribution reveals a ridge around a day or two, and a thinner tail stretching out to multi-year stragglers.',
  },
  log2: {
    tone: 'calm',
    title: 'Finer-grained doublings',
    body: 'Log-2 is the same idea as log-10 with tighter ticks: each step is a doubling rather than a ×10. Useful when most of the action happens inside a single decade and you still want resolution.',
  },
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

function Caption({
  tone,
  title,
  body,
}: {
  tone: 'calm' | 'alarm'
  title: string
  body: string
}) {
  const ring =
    tone === 'alarm' ? 'ring-destructive/40 bg-destructive/5' : 'ring-border bg-card'
  return (
    <div className={`rounded-lg p-4 ring-1 ${ring}`}>
      <div className="font-heading text-base font-medium">{title}</div>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  )
}

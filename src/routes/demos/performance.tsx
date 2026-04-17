import { createFileRoute } from '@tanstack/react-router'
import { DemoShell } from '@/components/demo-shell'
import { demos } from '@/lib/demos'
import { ScatterPerf } from '@/components/performance/scatter-perf'

const meta = demos.find((d) => d.to === '/demos/performance')!

export const Route = createFileRoute('/demos/performance')({
  component: PerformanceDemo,
})

export function PerformanceDemo() {
  return (
    <DemoShell number={meta.number} title={meta.title} tagline={meta.tagline}>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        The previous six lessons were about <em>what</em> to draw. This one is
        about <em>how</em> — because at scale, the rendering layer is what
        decides whether your chart is useable. Same scatter, three renderers,
        an FPS counter. Find the cliff.
      </p>
      <ScatterPerf />
    </DemoShell>
  )
}

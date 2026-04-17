import { createFileRoute } from '@tanstack/react-router'
import { DemoShell } from '@/components/demo-shell'
import { SpeedChallenge } from '@/components/encoding/speed-challenge'
import { CategoricalChannels } from '@/components/encoding/categorical-channels'
import { demos } from '@/lib/demos'

const meta = demos.find((d) => d.to === '/demos/encoding')!

export const Route = createFileRoute('/demos/encoding')({
  component: EncodingDemo,
})

export function EncodingDemo() {
  return (
    <DemoShell number={meta.number} title={meta.title} tagline={meta.tagline}>
      <div className="flex flex-col gap-8">
        <SpeedChallenge />
        <CategoricalChannels />
      </div>
    </DemoShell>
  )
}

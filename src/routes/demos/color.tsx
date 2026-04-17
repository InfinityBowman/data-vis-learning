import { createFileRoute } from '@tanstack/react-router'
import { DemoShell } from '@/components/demo-shell'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { demos } from '@/lib/demos'
import { ColormapComparison } from '@/components/color/colormap-comparison'
import { PaletteFamily } from '@/components/color/palette-family'
import { CvdSimulator } from '@/components/color/cvd-simulator'
import { SemanticColors } from '@/components/color/semantic-colors'

const meta = demos.find((d) => d.to === '/demos/color')!

export const Route = createFileRoute('/demos/color')({
  component: ColorDemo,
})

export function ColorDemo() {
  return (
    <DemoShell number={meta.number} title={meta.title} tagline={meta.tagline}>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        Color is three decisions stacked on top of each other: which palette
        family fits the data type, which palette inside that family stays
        legible for everyone, and what the hues you picked already mean to
        your viewer. Get one wrong and the chart argues against itself.
      </p>

      <Tabs defaultValue="colormap" className="gap-6">
        <TabsList>
          <TabsTrigger value="colormap">1. Colormap choice</TabsTrigger>
          <TabsTrigger value="family">2. Palette family</TabsTrigger>
          <TabsTrigger value="cvd">3. Color-vision deficiency</TabsTrigger>
          <TabsTrigger value="semantics">4. Cultural semantics</TabsTrigger>
        </TabsList>

        <TabsContent value="colormap">
          <ColormapComparison />
        </TabsContent>
        <TabsContent value="family">
          <PaletteFamily />
        </TabsContent>
        <TabsContent value="cvd">
          <CvdSimulator />
        </TabsContent>
        <TabsContent value="semantics">
          <SemanticColors />
        </TabsContent>
      </Tabs>
    </DemoShell>
  )
}

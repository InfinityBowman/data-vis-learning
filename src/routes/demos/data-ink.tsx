import { createFileRoute } from '@tanstack/react-router'
import { DemoShell } from '@/components/demo-shell'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { demos } from '@/lib/demos'
import { ChartjunkSlider } from '@/components/data-ink/chartjunk-slider'
import { InkBudget } from '@/components/data-ink/ink-budget'

const meta = demos.find((d) => d.to === '/demos/data-ink')!

export const Route = createFileRoute('/demos/data-ink')({
  component: DataInkDemo,
})

export function DataInkDemo() {
  return (
    <DemoShell number={meta.number} title={meta.title} tagline={meta.tagline}>
      <Tabs defaultValue="slider" className="gap-6">
        <TabsList>
          <TabsTrigger value="slider">Chartjunk slider</TabsTrigger>
          <TabsTrigger value="budget">Ink budget</TabsTrigger>
        </TabsList>

        <TabsContent value="slider">
          <ChartjunkSlider />
        </TabsContent>
        <TabsContent value="budget">
          <InkBudget />
        </TabsContent>
      </Tabs>
    </DemoShell>
  )
}

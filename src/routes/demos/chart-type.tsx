import { createFileRoute } from '@tanstack/react-router'
import { DemoShell } from '@/components/demo-shell'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { demos } from '@/lib/demos'
import { RankingExercise } from '@/components/chart-type/ranking-exercise'
import { TimeSeriesExercise } from '@/components/chart-type/time-series-exercise'

const meta = demos.find((d) => d.to === '/demos/chart-type')!

export const Route = createFileRoute('/demos/chart-type')({
  component: ChartTypeDemo,
})

export function ChartTypeDemo() {
  return (
    <DemoShell number={meta.number} title={meta.title} tagline={meta.tagline}>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        The chart type is a hypothesis about what the data means. It
        foregrounds some questions and erases others. Two exercises: first,
        feel a pie chart fail at ranking; then try to squeeze a time series
        into the wrong shape.
      </p>

      <Tabs defaultValue="ranking" className="gap-4">
        <TabsList>
          <TabsTrigger value="ranking">1. Pie vs bar for ranking</TabsTrigger>
          <TabsTrigger value="time-series">
            2. Right chart, right question
          </TabsTrigger>
        </TabsList>
        <TabsContent value="ranking">
          <RankingExercise />
        </TabsContent>
        <TabsContent value="time-series">
          <TimeSeriesExercise />
        </TabsContent>
      </Tabs>
    </DemoShell>
  )
}

import { Link, createFileRoute } from '@tanstack/react-router'
import { demos } from '@/lib/demos'

export const Route = createFileRoute('/')({
  component: Home,
})

export function Home() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <section className="mb-10 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">
          Data Visualization
        </h1>
        <p className="mt-3 text-muted-foreground">
          Each demo below is an experiment, not a lecture. Flip the controls,
          break the chart, and feel the difference between a good choice and a
          bad one.
        </p>
      </section>

      <ul className="grid gap-3 sm:grid-cols-2">
        {demos.map((demo) => (
          <li key={demo.to}>
            <Link
              to={demo.to}
              className="group block rounded-lg border border-border/70 bg-card p-5 transition-colors hover:border-primary/60 hover:bg-accent/40"
            >
              <div className="font-mono text-xs text-muted-foreground">
                {demo.number}
              </div>
              <div className="mt-1 font-medium">{demo.title}</div>
              <div className="mt-2 text-sm text-muted-foreground">
                {demo.tagline}
              </div>
              <div className="mt-3 text-xs text-muted-foreground/80">
                {demo.prompt}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

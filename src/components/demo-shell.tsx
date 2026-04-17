import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

type DemoShellProps = {
  number: string
  title: string
  tagline: string
  children: ReactNode
}

export function DemoShell({
  number,
  title,
  tagline,
  children,
}: DemoShellProps) {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <Link
        to="/"
        className="font-mono text-xs text-muted-foreground hover:text-foreground"
      >
        ← index
      </Link>
      <header className="mt-4 mb-8 border-b border-border/60 pb-6">
        <div className="font-mono text-xs text-muted-foreground">{number}</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-muted-foreground">{tagline}</p>
      </header>
      <section>{children}</section>
    </div>
  )
}

export function DemoStub({ prompt }: { prompt: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border/70 bg-muted/30 p-8 text-sm text-muted-foreground">
      <div className="font-mono text-xs text-muted-foreground">todo</div>
      <p className="mt-2">{prompt}</p>
    </div>
  )
}

import { Link, Outlet, createRootRoute } from '@tanstack/react-router'

export const Route = createRootRoute({
  component: RootLayout,
})

export function RootLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-border/60">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-medium tracking-tight">
            data-vis<span className="text-muted-foreground">/lab</span>
          </Link>

        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}

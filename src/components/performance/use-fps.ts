import { useEffect, useState } from 'react'

// Runs a rAF loop independent of any renderer and reports rolling FPS.
// During heavy per-frame work (pan/zoom on an overloaded renderer), the
// browser delivers fewer rAF callbacks per wall-clock second — FPS drops.
export function useFps(windowMs = 500) {
  const [fps, setFps] = useState(60)

  useEffect(() => {
    let raf = 0
    let frames = 0
    let last = performance.now()
    const tick = (now: number) => {
      frames++
      const elapsed = now - last
      if (elapsed >= windowMs) {
        setFps(Math.round((frames * 1000) / elapsed))
        frames = 0
        last = now
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [windowMs])

  return fps
}

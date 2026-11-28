import { useCallback, useEffect, useRef, useState } from 'react'

export function useWakeLock() {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  const [active, setActive] = useState(false)
  const sentinelRef = useRef<WakeLockSentinel | null>(null)
  const wantedRef = useRef(false)

  const acquire = useCallback(async () => {
    if (!('wakeLock' in navigator)) return false
    try {
      const sentinel = await navigator.wakeLock.request('screen')
      sentinelRef.current = sentinel
      setActive(true)
      sentinel.addEventListener('release', () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null
          setActive(false)
        }
      })
      return true
    } catch {
      setActive(false)
      return false
    }
  }, [])

  const release = useCallback(async () => {
    wantedRef.current = false
    const sentinel = sentinelRef.current
    sentinelRef.current = null
    setActive(false)
    if (sentinel && !sentinel.released) {
      try {
        await sentinel.release()
      } catch {
        // Ignore release errors when the page is already backgrounded.
      }
    }
  }, [])

  const toggle = useCallback(async () => {
    if (active) {
      await release()
      return false
    }
    wantedRef.current = true
    const ok = await acquire()
    if (!ok) wantedRef.current = false
    return ok
  }, [acquire, active, release])

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && wantedRef.current && !sentinelRef.current) {
        void acquire()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      void release()
    }
  }, [acquire, release])

  return { supported, active, toggle, release }
}

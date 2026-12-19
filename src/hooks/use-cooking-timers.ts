import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

export interface CookingTimer {
  key: string
  runId: number
  recipeId: string
  recipeTitle: string
  stepIndex: number
  totalSeconds: number
  endAt: number | null
  remainingMs: number
  running: boolean
  finished: boolean
}

export function extractStepTimerSeconds(text: string): number | null {
  const pattern = /(\d+(?:\.\d+)?)(?:\s*[～~—–-]\s*(\d+(?:\.\d+)?))?\s*(分钟|小时|秒钟|秒)/g
  let lastSeconds: number | null = null
  for (const match of text.matchAll(pattern)) {
    const value = Number.parseFloat(match[2] ?? match[1])
    const unit = match[3]
    const factor = unit === '小时' ? 3600 : unit === '分钟' ? 60 : 1
    const seconds = Math.round(value * factor)
    if (seconds >= 5 && seconds <= 7200) lastSeconds = seconds
  }
  return lastSeconds
}

export function formatTimerLabel(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds} 秒`
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return seconds > 0 ? `${minutes}分${seconds}秒` : `${minutes} 分钟`
}

export function formatRemainingClock(remainingMs: number): string {
  const totalSeconds = Math.ceil(remainingMs / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function playTimerChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const notes = [880, 1108.73, 1318.51, 1108.73, 1318.51]
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const startAt = ctx.currentTime + index * 0.18
      gain.gain.setValueAtTime(0.0001, startAt)
      gain.gain.exponentialRampToValueAtTime(0.25, startAt + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.16)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(startAt)
      osc.stop(startAt + 0.18)
    })
    setTimeout(() => { void ctx.close() }, 1800)
  } catch {
    // Ignore audio failures on restricted browsers.
  }
}

export function useCookingTimers() {
  const [timers, setTimers] = useState<CookingTimer[]>([])
  const [now, setNow] = useState(() => Date.now())
  const notifiedRunsRef = useRef<Set<number>>(new Set())

  const hasRunning = timers.some((timer) => timer.running)

  useEffect(() => {
    if (!hasRunning) return
    const id = window.setInterval(() => {
      const currentNow = Date.now()
      setNow(currentNow)
      setTimers((current) => current.map((timer) => {
        if (!timer.running || timer.endAt === null || timer.endAt > currentNow) return timer
        return { ...timer, running: false, finished: true, remainingMs: 0, endAt: null }
      }))
    }, 400)
    return () => window.clearInterval(id)
  }, [hasRunning])

  useEffect(() => {
    for (const timer of timers) {
      if (!timer.finished || notifiedRunsRef.current.has(timer.runId)) continue
      notifiedRunsRef.current.add(timer.runId)
      toast.success(`计时结束：第 ${timer.stepIndex + 1} 步（${timer.recipeTitle}）`, { duration: 10000 })
      playTimerChime()
      try { navigator.vibrate?.([200, 100, 200]) } catch { /* ignore */ }
    }
  }, [timers])

  const toggleTimer = useCallback((recipeId: string, recipeTitle: string, stepIndex: number, seconds: number) => {
    const key = `${recipeId}:${stepIndex}`
    const currentNow = Date.now()
    setNow(currentNow)
    setTimers((current) => {
      const existing = current.find((timer) => timer.key === key)
      if (!existing) {
        return [...current, {
          key,
          runId: currentNow + Math.random(),
          recipeId,
          recipeTitle,
          stepIndex,
          totalSeconds: seconds,
          endAt: currentNow + seconds * 1000,
          remainingMs: seconds * 1000,
          running: true,
          finished: false,
        }]
      }
      if (existing.running) {
        const remainingMs = Math.max(0, (existing.endAt ?? currentNow) - currentNow)
        return current.map((timer) => timer.key === key
          ? { ...timer, running: false, endAt: null, remainingMs }
          : timer)
      }
      const baseMs = existing.finished ? seconds * 1000 : existing.remainingMs
      return current.map((timer) => timer.key === key
        ? {
            ...timer,
            runId: currentNow + Math.random(),
            running: true,
            finished: false,
            remainingMs: baseMs,
            endAt: currentNow + baseMs,
          }
        : timer)
    })
  }, [])

  const removeTimer = useCallback((key: string) => {
    setTimers((current) => current.filter((timer) => timer.key !== key))
  }, [])

  const enrichedTimers = useMemo(() => {
    return timers.map((timer) => {
      if (!timer.running || timer.endAt === null) return timer
      const remainingMs = Math.max(0, timer.endAt - now)
      return { ...timer, remainingMs }
    })
  }, [now, timers])

  return {
    timers: enrichedTimers,
    toggleTimer,
    removeTimer,
  }
}

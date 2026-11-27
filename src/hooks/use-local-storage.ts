import { useEffect, useState } from 'react'

export function useLocalStorage<T>(key: string, initialValue: T, onError?: (error: unknown) => void) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = window.localStorage.getItem(key)
      return saved ? (JSON.parse(saved) as T) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch (error) {
      onError?.(error)
    }
  }, [key, value, onError])

  return [value, setValue] as const
}

import { useMemo } from 'react'
import { useLocalStorage } from '@/hooks/use-local-storage'

export interface RecipeProgressState {
  ingredients: number[]
  steps: number[]
  scale: number
  updatedAt: string
}

type ProgressMap = Record<string, RecipeProgressState>

const STORAGE_KEY = 'zhiweiji:recipe-progress'
const VALID_SCALES = [0.5, 1, 1.5, 2] as const

function sanitizeIndices(value: unknown, maxExclusive: number): number[] {
  if (!Array.isArray(value)) return []
  const ints = value.filter((item): item is number => typeof item === 'number' && Number.isInteger(item) && item >= 0 && item < maxExclusive)
  return Array.from(new Set(ints)).sort((a, b) => a - b)
}

export function useCookProgress(recipeId: string | undefined, ingredientCount: number, stepCount: number) {
  const [map, setMap] = useLocalStorage<ProgressMap>(STORAGE_KEY, {})

  const entry = recipeId ? map[recipeId] : undefined
  const checkedIngredients = useMemo(
    () => (entry ? sanitizeIndices(entry.ingredients, ingredientCount) : []),
    [entry, ingredientCount],
  )
  const completedSteps = useMemo(
    () => (entry ? sanitizeIndices(entry.steps, stepCount) : []),
    [entry, stepCount],
  )
  const scale = entry && (VALID_SCALES as readonly number[]).includes(entry.scale) ? entry.scale : 1

  const update = (patch: Partial<Pick<RecipeProgressState, 'ingredients' | 'steps' | 'scale'>>) => {
    if (!recipeId) return
    setMap((current) => {
      const prev = current[recipeId] ?? { ingredients: [], steps: [], scale: 1, updatedAt: '' }
      return {
        ...current,
        [recipeId]: {
          ...prev,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      }
    })
  }

  const toggleIngredient = (index: number) => {
    const current = checkedIngredients
    update({ ingredients: current.includes(index) ? current.filter((item) => item !== index) : [...current, index] })
  }

  const toggleStep = (index: number) => {
    const current = completedSteps
    update({ steps: current.includes(index) ? current.filter((item) => item !== index) : [...current, index] })
  }

  const setScale = (nextScale: number) => {
    if ((VALID_SCALES as readonly number[]).includes(nextScale)) update({ scale: nextScale })
  }

  const resetProgress = () => {
    if (!recipeId) return
    setMap((current) => {
      if (!(recipeId in current)) return current
      const next = { ...current }
      delete next[recipeId]
      return next
    })
  }

  return {
    checkedIngredients,
    completedSteps,
    scale,
    toggleIngredient,
    toggleStep,
    setScale,
    resetProgress,
  }
}

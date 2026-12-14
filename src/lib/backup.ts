import { normalizeCookingLog } from '@/lib/checkins'
import { RECIPE_CATEGORIES, type CookingLog, type Recipe, type RecipeCategory } from '@/types/recipe'

export const BACKUP_APP_ID = 'yunqi-recipes'

export interface RecipeBackup {
  app: typeof BACKUP_APP_ID
  version: 1
  exportedAt: string
  customRecipes: Recipe[]
  favoriteIds: string[]
  deletedBuiltInIds: string[]
  cookingLogs?: CookingLog[]
}

const DIFFICULTIES: Recipe['difficulty'][] = ['新手友好', '简单易做', '需要练习']

export function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim())
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return true
  if (trimmed.startsWith('data:image/')) return true
  if (trimmed.startsWith('./') || trimmed.startsWith('/')) {
    return !trimmed.startsWith('//')
  }
  return isSafeHttpUrl(trimmed)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isStepImages(value: unknown): boolean {
  if (!Array.isArray(value)) return false
  return value.every((item) => {
    if (!item || typeof item !== 'object') return false
    const img = item as Record<string, unknown>
    return (
      typeof img.stepIndex === 'number' &&
      Number.isInteger(img.stepIndex) &&
      img.stepIndex >= 0 &&
      typeof img.src === 'string' &&
      isSafeImageUrl(img.src) &&
      (img.caption === undefined || typeof img.caption === 'string')
    )
  })
}

function isRecipe(value: unknown): value is Recipe {
  if (!value || typeof value !== 'object') return false
  const recipe = value as Partial<Recipe>
  return (
    typeof recipe.id === 'string' &&
    recipe.id.trim().length > 0 &&
    typeof recipe.number === 'string' &&
    typeof recipe.title === 'string' &&
    RECIPE_CATEGORIES.includes(recipe.category as RecipeCategory) &&
    (recipe.subcategory === undefined || typeof recipe.subcategory === 'string') &&
    typeof recipe.description === 'string' &&
    (recipe.image === undefined || (typeof recipe.image === 'string' && isSafeImageUrl(recipe.image))) &&
    typeof recipe.time === 'string' &&
    DIFFICULTIES.includes(recipe.difficulty as Recipe['difficulty']) &&
    isStringArray(recipe.ingredients) &&
    isStringArray(recipe.steps) &&
    (recipe.stepImages === undefined || isStepImages(recipe.stepImages)) &&
    isStringArray(recipe.tips) &&
    (recipe.source === undefined || (typeof recipe.source === 'string' && isSafeHttpUrl(recipe.source))) &&
    (recipe.sourceLabel === undefined || typeof recipe.sourceLabel === 'string') &&
    typeof recipe.createdAt === 'string' &&
    (recipe.updatedAt === undefined || typeof recipe.updatedAt === 'string')
  )
}

export function createBackup(
  customRecipes: Recipe[],
  favoriteIds: string[],
  deletedBuiltInIds: string[],
  cookingLogs: CookingLog[] = [],
): RecipeBackup {
  return {
    app: BACKUP_APP_ID,
    version: 1,
    exportedAt: new Date().toISOString(),
    customRecipes,
    favoriteIds,
    deletedBuiltInIds,
    cookingLogs,
  }
}

export function downloadBackup(backup: RecipeBackup) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const date = new Date().toISOString().slice(0, 10)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `yunqi-recipes-backup-${date}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function parseBackup(raw: string): RecipeBackup {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('文件不是有效的 JSON 格式')
  }

  if (!data || typeof data !== 'object') {
    throw new Error('备份文件内容不完整')
  }

  const candidate = data as Partial<RecipeBackup>
  if (!Array.isArray(candidate.customRecipes) || !candidate.customRecipes.every(isRecipe)) {
    throw new Error('备份文件中的菜谱数据格式不正确，或包含不安全的链接')
  }
  if (!isStringArray(candidate.favoriteIds)) {
    throw new Error('备份文件中的收藏数据格式不正确')
  }
  if (candidate.cookingLogs !== undefined && !Array.isArray(candidate.cookingLogs)) {
    throw new Error('备份文件中的打卡记录格式不正确')
  }

  const rawLogs = candidate.cookingLogs ?? []
  const normalizedLogs = rawLogs.map(normalizeCookingLog)
  if (normalizedLogs.some((log) => log === null)) {
    throw new Error('备份文件中的打卡记录格式不正确')
  }

  const dedupedRecipes = Array.from(
    new Map(candidate.customRecipes.map((recipe) => [recipe.id, recipe])).values(),
  )
  const dedupedFavorites = Array.from(new Set(candidate.favoriteIds))
  const dedupedDeleted = isStringArray(candidate.deletedBuiltInIds)
    ? Array.from(new Set(candidate.deletedBuiltInIds))
    : []
  const dedupedLogs = Array.from(
    new Map((normalizedLogs as CookingLog[]).map((log) => [log.id, log])).values(),
  )

  return {
    app: BACKUP_APP_ID,
    version: 1,
    exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : '',
    customRecipes: dedupedRecipes,
    favoriteIds: dedupedFavorites,
    deletedBuiltInIds: dedupedDeleted,
    cookingLogs: dedupedLogs,
  }
}

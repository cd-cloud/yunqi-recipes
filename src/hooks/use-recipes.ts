import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { BUILT_IN_RECIPES } from '@/data/recipes'
import { useLocalStorage } from '@/hooks/use-local-storage'
import { createBackup, downloadBackup, type RecipeBackup } from '@/lib/backup'
import { MAX_LOG_NOTE_LENGTH, normalizeCookingLog, normalizeRating, sortCookingLogs } from '@/lib/checkins'
import type { CookingLog, CookingLogInput, Recipe } from '@/types/recipe'

const BUILT_IN_IDS = new Set(BUILT_IN_RECIPES.map((recipe) => recipe.id))

export function useRecipes() {
  const handleStorageError = useCallback(() => {
    toast.error('浏览器存储空间不足，修改可能无法保存。建议先导出备份，再减少封面图片。')
  }, [])

  const [customRecipes, setCustomRecipes] = useLocalStorage<Recipe[]>('zhiweiji:custom-recipes', [], handleStorageError)
  const [favoriteIds, setFavoriteIds] = useLocalStorage<string[]>('zhiweiji:favorites', ['buckwheat-mantou'], handleStorageError)
  const [deletedBuiltInIds, setDeletedBuiltInIds] = useLocalStorage<string[]>('zhiweiji:deleted-builtins', [], handleStorageError)
  const [storedLogs, setStoredLogs] = useLocalStorage<CookingLog[]>('zhiweiji:cooking-logs', [], handleStorageError)

  const recipes = useMemo(() => {
    const customById = new Map(customRecipes.map((recipe) => [recipe.id, recipe]))
    const builtIns = BUILT_IN_RECIPES
      .filter((recipe) => !deletedBuiltInIds.includes(recipe.id))
      .map((recipe) => customById.get(recipe.id) ?? recipe)
    const customOnly = customRecipes.filter((recipe) => !BUILT_IN_IDS.has(recipe.id))
    return [...builtIns, ...customOnly]
  }, [customRecipes, deletedBuiltInIds])

  const cookingLogs = useMemo(() => {
    const normalized = storedLogs
      .map(normalizeCookingLog)
      .filter((log): log is CookingLog => log !== null)
    return sortCookingLogs(Array.from(new Map(normalized.map((log) => [log.id, log])).values()))
  }, [storedLogs])

  const cookCountByRecipe = useMemo(() => {
    const counts = new Map<string, number>()
    for (const log of cookingLogs) {
      counts.set(log.recipeId, (counts.get(log.recipeId) ?? 0) + 1)
    }
    return counts
  }, [cookingLogs])

  const activeFavoriteIds = useMemo(() => {
    const existingIds = new Set(recipes.map((recipe) => recipe.id))
    return favoriteIds.filter((id) => existingIds.has(id))
  }, [favoriteIds, recipes])

  const nextNumber = useMemo(
    () => String(Math.max(0, ...recipes.map((recipe) => Number.parseInt(recipe.number, 10) || 0)) + 1).padStart(3, '0'),
    [recipes],
  )

  const featuredRecipe = useMemo(() => {
    if (recipes.length === 0) return undefined
    return [...recipes].sort((a, b) => (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt))[0]
  }, [recipes])

  const hasBuiltInModifications = useMemo(
    () => deletedBuiltInIds.length > 0 || customRecipes.some((recipe) => BUILT_IN_IDS.has(recipe.id)),
    [customRecipes, deletedBuiltInIds],
  )

  const toggleFavorite = useCallback((id: string) => {
    setFavoriteIds((current) => {
      const removing = current.includes(id)
      toast.success(removing ? '已取消收藏' : '已放进我的收藏')
      return removing ? current.filter((item) => item !== id) : [...current, id]
    })
  }, [setFavoriteIds])

  const saveRecipe = useCallback((recipe: Recipe, isEditing: boolean) => {
    setCustomRecipes((current) => {
      const exists = current.some((item) => item.id === recipe.id)
      return exists ? current.map((item) => (item.id === recipe.id ? recipe : item)) : [...current, recipe]
    })
    if (isEditing) {
      setStoredLogs((current) => current.map((log) => (log.recipeId === recipe.id ? { ...log, recipeTitle: recipe.title } : log)))
    } else {
      setFavoriteIds((current) => (current.includes(recipe.id) ? current : [...current, recipe.id]))
    }
    toast.success(isEditing ? `《${recipe.title}》已更新` : `《${recipe.title}》已收藏`)
  }, [setCustomRecipes, setFavoriteIds, setStoredLogs])

  const deleteRecipe = useCallback((recipe: Recipe) => {
    const { id, title } = recipe
    setCustomRecipes((current) => current.filter((item) => item.id !== id))
    if (BUILT_IN_IDS.has(id)) {
      setDeletedBuiltInIds((current) => (current.includes(id) ? current : [...current, id]))
    }
    setFavoriteIds((current) => current.filter((item) => item !== id))
    toast.success(`《${title}》已删除`)
  }, [setCustomRecipes, setDeletedBuiltInIds, setFavoriteIds])

  const addCookingLog = useCallback((recipe: Recipe, input: CookingLogInput) => {
    const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    const rating = normalizeRating(input.rating)
    const log: CookingLog = {
      id,
      recipeId: recipe.id,
      recipeTitle: recipe.title,
      date: input.date,
      ...(rating ? { rating } : {}),
      note: input.note.trim().slice(0, MAX_LOG_NOTE_LENGTH),
      createdAt: new Date().toISOString(),
    }
    setStoredLogs((current) => [log, ...current])
    toast.success(`已打卡《${recipe.title}》`)
  }, [setStoredLogs])

  const updateCookingLog = useCallback((id: string, input: CookingLogInput) => {
    const rating = normalizeRating(input.rating)
    setStoredLogs((current) => current.map((log) => {
      if (log.id !== id) return log
      const next: CookingLog = {
        ...log,
        date: input.date,
        note: input.note.trim().slice(0, MAX_LOG_NOTE_LENGTH),
        updatedAt: new Date().toISOString(),
      }
      if (rating) {
        next.rating = rating
      } else {
        delete next.rating
      }
      return next
    }))
    toast.success('打卡记录已更新')
  }, [setStoredLogs])

  const deleteCookingLog = useCallback((id: string) => {
    setStoredLogs((current) => current.filter((log) => log.id !== id))
    toast.success('已删除这条打卡记录')
  }, [setStoredLogs])

  const exportBackup = useCallback(() => {
    downloadBackup(createBackup(customRecipes, activeFavoriteIds, deletedBuiltInIds, cookingLogs))
    toast.success('备份文件已开始下载')
  }, [activeFavoriteIds, cookingLogs, customRecipes, deletedBuiltInIds])

  const importBackup = useCallback((backup: RecipeBackup, mode: 'replace' | 'merge') => {
    const incomingLogs = backup.cookingLogs ?? []
    if (mode === 'replace') {
      setCustomRecipes(backup.customRecipes)
      setFavoriteIds(backup.favoriteIds)
      setDeletedBuiltInIds(backup.deletedBuiltInIds)
      setStoredLogs(incomingLogs)
      toast.success('已按备份文件完整恢复')
      return
    }

    setCustomRecipes((current) => {
      const byId = new Map(current.map((item) => [item.id, item]))
      for (const incoming of backup.customRecipes) {
        byId.set(incoming.id, incoming)
      }
      return Array.from(byId.values())
    })
    setFavoriteIds((current) => Array.from(new Set([...current, ...backup.favoriteIds])))
    setDeletedBuiltInIds((current) => current.filter((id) => !backup.customRecipes.some((item) => item.id === id)))
    setStoredLogs((current) => {
      const byId = new Map(current.map((item) => [item.id, item]))
      for (const incoming of incomingLogs) {
        byId.set(incoming.id, incoming)
      }
      return Array.from(byId.values())
    })
    toast.success(incomingLogs.length > 0
      ? `已合并 ${backup.customRecipes.length} 道菜谱、${incomingLogs.length} 条打卡记录`
      : `已合并 ${backup.customRecipes.length} 道菜谱`)
  }, [setCustomRecipes, setDeletedBuiltInIds, setFavoriteIds, setStoredLogs])

  const restoreBuiltInRecipes = useCallback(() => {
    setCustomRecipes((current) => current.filter((recipe) => !BUILT_IN_IDS.has(recipe.id)))
    setDeletedBuiltInIds([])
    toast.success('已恢复全部默认菜谱')
  }, [setCustomRecipes, setDeletedBuiltInIds])

  return {
    recipes,
    favoriteIds: activeFavoriteIds,
    nextNumber,
    featuredRecipe,
    hasBuiltInModifications,
    cookingLogs,
    cookCountByRecipe,
    toggleFavorite,
    saveRecipe,
    deleteRecipe,
    addCookingLog,
    updateCookingLog,
    deleteCookingLog,
    exportBackup,
    importBackup,
    restoreBuiltInRecipes,
  }
}

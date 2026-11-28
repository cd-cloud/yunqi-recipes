import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { BUILT_IN_RECIPES } from '@/data/recipes'
import { useLocalStorage } from '@/hooks/use-local-storage'
import { createBackup, downloadBackup, type RecipeBackup } from '@/lib/backup'
import type { Recipe } from '@/types/recipe'

const BUILT_IN_IDS = new Set(BUILT_IN_RECIPES.map((recipe) => recipe.id))

export function useRecipes() {
  const handleStorageError = useCallback(() => {
    toast.error('浏览器存储空间不足，修改可能无法保存。建议先导出备份，再减少封面图片。')
  }, [])

  const [customRecipes, setCustomRecipes] = useLocalStorage<Recipe[]>('zhiweiji:custom-recipes', [], handleStorageError)
  const [favoriteIds, setFavoriteIds] = useLocalStorage<string[]>('zhiweiji:favorites', ['buckwheat-mantou'], handleStorageError)
  const [deletedBuiltInIds, setDeletedBuiltInIds] = useLocalStorage<string[]>('zhiweiji:deleted-builtins', [], handleStorageError)

  const recipes = useMemo(() => {
    const customById = new Map(customRecipes.map((recipe) => [recipe.id, recipe]))
    const builtIns = BUILT_IN_RECIPES
      .filter((recipe) => !deletedBuiltInIds.includes(recipe.id))
      .map((recipe) => customById.get(recipe.id) ?? recipe)
    const customOnly = customRecipes.filter((recipe) => !BUILT_IN_IDS.has(recipe.id))
    return [...builtIns, ...customOnly]
  }, [customRecipes, deletedBuiltInIds])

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
    if (!isEditing) {
      setFavoriteIds((current) => (current.includes(recipe.id) ? current : [...current, recipe.id]))
    }
    toast.success(isEditing ? `《${recipe.title}》已更新` : `《${recipe.title}》已收藏`)
  }, [setCustomRecipes, setFavoriteIds])

  const deleteRecipe = useCallback((recipe: Recipe) => {
    const { id, title } = recipe
    setCustomRecipes((current) => current.filter((item) => item.id !== id))
    if (BUILT_IN_IDS.has(id)) {
      setDeletedBuiltInIds((current) => (current.includes(id) ? current : [...current, id]))
    }
    setFavoriteIds((current) => current.filter((item) => item !== id))
    toast.success(`《${title}》已删除`)
  }, [setCustomRecipes, setDeletedBuiltInIds, setFavoriteIds])

  const exportBackup = useCallback(() => {
    downloadBackup(createBackup(customRecipes, activeFavoriteIds, deletedBuiltInIds))
    toast.success('备份文件已开始下载')
  }, [activeFavoriteIds, customRecipes, deletedBuiltInIds])

  const importBackup = useCallback((backup: RecipeBackup, mode: 'replace' | 'merge') => {
    if (mode === 'replace') {
      setCustomRecipes(backup.customRecipes)
      setFavoriteIds(backup.favoriteIds)
      setDeletedBuiltInIds(backup.deletedBuiltInIds)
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
    toast.success(`已合并 ${backup.customRecipes.length} 道菜谱`)
  }, [setCustomRecipes, setDeletedBuiltInIds, setFavoriteIds])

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
    toggleFavorite,
    saveRecipe,
    deleteRecipe,
    exportBackup,
    importBackup,
    restoreBuiltInRecipes,
  }
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ArrowDownWideNarrow, Heart, Plus, SearchX, Timer, X } from 'lucide-react'
import { Toaster, toast } from 'sonner'
import { CategorySidebar, type CategorySelection } from '@/components/recipes/CategorySidebar'
import { ConfirmDialog } from '@/components/recipes/ConfirmDialog'
import { CookingLogDialog } from '@/components/recipes/CookingLogDialog'
import { CookingLogList } from '@/components/recipes/CookingLogList'
import { HeroSection } from '@/components/recipes/HeroSection'
import { RecipeCard } from '@/components/recipes/RecipeCard'
import { RecipeDetail } from '@/components/recipes/RecipeDetail'
import { RecipeFormDialog } from '@/components/recipes/RecipeFormDialog'
import { SiteHeader } from '@/components/recipes/SiteHeader'
import { formatRemainingClock, useCookingTimers } from '@/hooks/use-cooking-timers'
import { useRecipes } from '@/hooks/use-recipes'
import { formatLocalDate } from '@/lib/checkins'
import { parseBackup, type RecipeBackup } from '@/lib/backup'
import type { CookingLog, CookingLogInput, Recipe } from '@/types/recipe'
import '../App.css'

type SortOrder = 'latest' | 'number'

export default function Home() {
  const { id: routeRecipeId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    recipes,
    favoriteIds,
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
  } = useRecipes()
  const { timers, toggleTimer, removeTimer } = useCookingTimers()

  const [selection, setSelection] = useState<CategorySelection>({ category: '全部菜谱' })
  const [showCheckins, setShowCheckins] = useState(false)
  const [query, setQuery] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [sortOrder, setSortOrder] = useState<SortOrder>('latest')
  const [addOpen, setAddOpen] = useState(false)
  const [editingRecipe, setEditingRecipe] = useState<Recipe>()
  const [deleteTarget, setDeleteTarget] = useState<Recipe>()
  const [pendingImport, setPendingImport] = useState<RecipeBackup>()
  const [restoreBuiltInsOpen, setRestoreBuiltInsOpen] = useState(false)
  const [checkinOpen, setCheckinOpen] = useState(false)
  const [checkinRecipeId, setCheckinRecipeId] = useState<string>()
  const [editingLog, setEditingLog] = useState<CookingLog>()
  const libraryRef = useRef<HTMLElement>(null)
  const prevQueryRef = useRef('')

  const selectedRecipe = useMemo(
    () => (routeRecipeId ? recipes.find((recipe) => recipe.id === routeRecipeId) : undefined),
    [recipes, routeRecipeId],
  )

  const selectedRecipeLogs = useMemo(
    () => (selectedRecipe ? cookingLogs.filter((log) => log.recipeId === selectedRecipe.id) : []),
    [cookingLogs, selectedRecipe],
  )

  useEffect(() => {
    if (routeRecipeId && !selectedRecipe) {
      navigate('/', { replace: true })
    }
  }, [navigate, routeRecipeId, selectedRecipe])

  const filteredRecipes = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase('zh-CN')
    const matched = recipes.filter((recipe) => {
      const categoryMatches =
        selection.category === '全部菜谱' ||
        (recipe.category === selection.category &&
          (!selection.subcategory || recipe.subcategory === selection.subcategory))
      const favoriteMatches = !favoritesOnly || favoriteIds.includes(recipe.id)
      const searchable = [
        recipe.title,
        recipe.category,
        recipe.subcategory ?? '',
        recipe.description,
        ...recipe.ingredients,
        ...recipe.steps,
        ...recipe.tips,
      ].join(' ').toLocaleLowerCase('zh-CN')
      return categoryMatches && favoriteMatches && (!keyword || searchable.includes(keyword))
    })

    return [...matched].sort((a, b) => {
      if (sortOrder === 'number') {
        return (Number.parseInt(a.number, 10) || 0) - (Number.parseInt(b.number, 10) || 0)
      }
      return (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt)
    })
  }, [favoriteIds, favoritesOnly, query, recipes, selection, sortOrder])

  const openRecipe = (id: string) => {
    navigate(`/recipe/${encodeURIComponent(id)}`)
  }

  const closeRecipe = () => {
    if (routeRecipeId) navigate('/')
  }

  const handleQueryChange = (value: string) => {
    const wasEmpty = prevQueryRef.current.trim() === ''
    prevQueryRef.current = value
    setQuery(value)
    if (value.trim() !== '') setShowCheckins(false)
    if (wasEmpty && value.trim() !== '') {
      libraryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleSelectCategory = (next: CategorySelection) => {
    setShowCheckins(false)
    setSelection(next)
  }

  const handleShowCheckins = () => {
    setShowCheckins(true)
    setFavoritesOnly(false)
    libraryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleToggleFavoritesOnly = () => {
    setShowCheckins(false)
    setFavoritesOnly((current) => !current)
  }

  const openAddCheckin = (recipeId?: string) => {
    setEditingLog(undefined)
    setCheckinRecipeId(recipeId)
    setCheckinOpen(true)
  }

  const openEditCheckin = (log: CookingLog) => {
    setEditingLog(log)
    setCheckinRecipeId(log.recipeId)
    setCheckinOpen(true)
  }

  const openSmartCheckin = (recipe: Recipe) => {
    const today = formatLocalDate()
    const todaysLog = cookingLogs.find((log) => log.recipeId === recipe.id && log.date === today)
    if (todaysLog) {
      openEditCheckin(todaysLog)
    } else {
      openAddCheckin(recipe.id)
    }
  }

  const handleSwitchToNewLog = () => {
    const recipeId = editingLog?.recipeId ?? checkinRecipeId
    setEditingLog(undefined)
    setCheckinRecipeId(recipeId)
  }

  const handleToggleTimerForSelected = (stepIndex: number, seconds: number) => {
    if (!selectedRecipe) return
    toggleTimer(selectedRecipe.id, selectedRecipe.title, stepIndex, seconds)
  }

  const handleSaveCheckin = (recipeId: string, input: CookingLogInput) => {
    if (editingLog) {
      updateCookingLog(editingLog.id, input)
    } else {
      const recipe = recipes.find((item) => item.id === recipeId)
      if (!recipe) return
      addCookingLog(recipe, input)
    }
    setCheckinOpen(false)
    setEditingLog(undefined)
  }

  const handleDeleteCheckin = (id: string) => {
    deleteCookingLog(id)
    setCheckinOpen(false)
    setEditingLog(undefined)
  }

  const handleSaveRecipe = (recipe: Recipe) => {
    const isEditing = Boolean(editingRecipe)
    saveRecipe(recipe, isEditing)
    setAddOpen(false)
    setEditingRecipe(undefined)
    navigate(`/recipe/${encodeURIComponent(recipe.id)}`)
  }

  const handleStartEdit = (recipe: Recipe) => {
    setEditingRecipe(recipe)
    if (routeRecipeId) navigate('/')
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    const targetId = deleteTarget.id
    deleteRecipe(deleteTarget)
    if (routeRecipeId === targetId) navigate('/', { replace: true })
    if (editingRecipe?.id === targetId) setEditingRecipe(undefined)
    setDeleteTarget(undefined)
  }

  const handleSelectImportFile = async (file: File) => {
    try {
      const backup = parseBackup(await file.text())
      setPendingImport(backup)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '备份文件读取失败')
    }
  }

  const handleImport = (mode: 'merge' | 'replace') => {
    if (!pendingImport) return
    importBackup(pendingImport, mode)
    if (routeRecipeId) navigate('/', { replace: true })
    setEditingRecipe(undefined)
    setAddOpen(false)
    resetFilters()
    setPendingImport(undefined)
  }

  const handleRestoreBuiltIns = () => {
    restoreBuiltInRecipes()
    setRestoreBuiltInsOpen(false)
  }

  const resetFilters = () => {
    setSelection({ category: '全部菜谱' })
    setShowCheckins(false)
    setFavoritesOnly(false)
    prevQueryRef.current = ''
    setQuery('')
  }

  const goHome = () => {
    resetFilters()
    if (routeRecipeId) navigate('/')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const libraryTitle = showCheckins
    ? '下厨打卡'
    : favoritesOnly
      ? '我的珍藏'
      : selection.subcategory
        ? `${selection.category} · ${selection.subcategory}`
        : selection.category

  return (
    <div className="app-shell">
      <SiteHeader
        query={query}
        hasBuiltInModifications={hasBuiltInModifications}
        onQueryChange={handleQueryChange}
        onGoHome={goHome}
        onOpenAdd={() => setAddOpen(true)}
        onExportBackup={exportBackup}
        onSelectImportFile={handleSelectImportFile}
        onRequestRestoreBuiltIns={() => setRestoreBuiltInsOpen(true)}
      />

      <main>
        <HeroSection
          totalCount={recipes.length}
          favoriteCount={favoriteIds.length}
          featuredRecipe={featuredRecipe}
          onOpenRecipe={openRecipe}
          onOpenAdd={() => setAddOpen(true)}
        />

        <div className="library-layout">
          <CategorySidebar
            recipes={recipes}
            selection={selection}
            checkinCount={cookingLogs.length}
            checkinsActive={showCheckins}
            onSelect={handleSelectCategory}
            onShowCheckins={handleShowCheckins}
          />

          <section ref={libraryRef} className="recipe-library" id="recipe-library" aria-labelledby="library-title">
            <div className="library-toolbar">
              <div>
                <span className="library-toolbar__caption">{showCheckins ? '我的厨房日记' : '我的菜谱目录'}</span>
                <h2 id="library-title">
                  {libraryTitle}
                  <small>{showCheckins ? `${cookingLogs.length} 次` : `${filteredRecipes.length} 道`}</small>
                </h2>
              </div>
              {!showCheckins && (
                <div className="library-toolbar__controls">
                  <button
                    type="button"
                    className="sort-toggle"
                    onClick={() => setSortOrder((current) => (current === 'latest' ? 'number' : 'latest'))}
                    aria-label={sortOrder === 'latest' ? '当前按最近更新排序，点击切换为按编号排序' : '当前按编号排序，点击切换为按最近更新排序'}
                  >
                    <ArrowDownWideNarrow aria-hidden="true" />
                    <span>{sortOrder === 'latest' ? '最近更新' : '按编号'}</span>
                  </button>
                  <button
                    type="button"
                    className={`favorites-filter ${favoritesOnly ? 'is-active' : ''}`}
                    onClick={handleToggleFavoritesOnly}
                    aria-pressed={favoritesOnly}
                  >
                    <Heart aria-hidden="true" fill={favoritesOnly ? 'currentColor' : 'none'} />只看收藏
                  </button>
                </div>
              )}
            </div>

            {showCheckins ? (
              <CookingLogList
                logs={cookingLogs}
                recipes={recipes}
                onOpenRecipe={openRecipe}
                onAdd={() => openAddCheckin()}
                onEdit={openEditCheckin}
              />
            ) : filteredRecipes.length > 0 ? (
              <div className="recipe-grid">
                {filteredRecipes.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    favorite={favoriteIds.includes(recipe.id)}
                    cookCount={cookCountByRecipe.get(recipe.id) ?? 0}
                    onOpen={() => openRecipe(recipe.id)}
                    onToggleFavorite={() => toggleFavorite(recipe.id)}
                  />
                ))}
                {!query && !favoritesOnly && selection.category === '全部菜谱' && (
                  <button type="button" className="add-recipe-tile" onClick={() => setAddOpen(true)}>
                    <span><Plus aria-hidden="true" /></span>
                    <strong>收藏下一道</strong>
                    <small>写下做法，也记下你的厨房心得</small>
                  </button>
                )}
              </div>
            ) : (
              <div className="empty-state">
                <SearchX aria-hidden="true" />
                <h3>这一页还是空的</h3>
                <p>{favoritesOnly ? '这里还没有收藏的菜谱，取消筛选或去收藏一道吧。' : '没有找到匹配的菜谱，试试其他分类或关键词。'}</p>
                <button type="button" className="button button--outline" onClick={resetFilters}>查看全部菜谱</button>
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="site-footer">
        <span>运气食谱 · 味道有归处，做饭有底气</span>
        <span>菜谱与打卡记录保存在当前浏览器，可通过右上角「备份」导出存档</span>
      </footer>

      {!selectedRecipe && timers.length > 0 && (
        <div className="global-timer-dock" aria-label="进行中的计时器">
          {timers.map((timer) => (
            <div key={timer.key} className={`global-timer-chip ${timer.finished ? 'is-finished' : timer.running ? '' : 'is-paused'}`}>
              <button type="button" onClick={() => openRecipe(timer.recipeId)} title={`打开《${timer.recipeTitle}》`}>
                <Timer aria-hidden="true" />
                <span>{timer.recipeTitle.slice(0, 6)} · 第{timer.stepIndex + 1}步 {timer.finished ? '时间到！' : formatRemainingClock(timer.remainingMs)}</span>
              </button>
              <button type="button" className="global-timer-chip__close" onClick={() => removeTimer(timer.key)} aria-label="关闭计时器">
                <X aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      <RecipeDetail
        key={selectedRecipe?.id ?? 'closed'}
        recipe={selectedRecipe}
        favorite={selectedRecipe ? favoriteIds.includes(selectedRecipe.id) : false}
        cookingLogs={selectedRecipeLogs}
        timers={timers}
        onToggleTimer={handleToggleTimerForSelected}
        onRemoveTimer={removeTimer}
        onOpenRecipeById={openRecipe}
        onOpenChange={(open) => { if (!open) closeRecipe() }}
        onToggleFavorite={() => { if (selectedRecipe) toggleFavorite(selectedRecipe.id) }}
        onOpenCheckin={() => { if (selectedRecipe) openSmartCheckin(selectedRecipe) }}
        onEditCheckin={openEditCheckin}
        onEdit={() => { if (selectedRecipe) handleStartEdit(selectedRecipe) }}
        onDelete={() => { if (selectedRecipe) setDeleteTarget(selectedRecipe) }}
      />
      <CookingLogDialog
        key={`${checkinOpen ? 'open' : 'closed'}-${editingLog?.id ?? 'new'}-${checkinRecipeId ?? 'any'}`}
        open={checkinOpen}
        recipes={recipes}
        initialRecipeId={checkinRecipeId}
        editingLog={editingLog}
        onOpenChange={(open) => {
          setCheckinOpen(open)
          if (!open) setEditingLog(undefined)
        }}
        onSave={handleSaveCheckin}
        onDelete={handleDeleteCheckin}
        onSwitchToNew={editingLog ? handleSwitchToNewLog : undefined}
      />
      <RecipeFormDialog
        open={addOpen || Boolean(editingRecipe)}
        recipe={editingRecipe}
        nextNumber={nextNumber}
        onOpenChange={(open) => {
          if (!open) {
            setAddOpen(false)
            setEditingRecipe(undefined)
          }
        }}
        onSave={handleSaveRecipe}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="删除这道菜谱？"
        description={deleteTarget ? `《${deleteTarget.title}》将从当前浏览器中移除。如果是默认收录的菜谱，之后可在右上角「备份」里恢复默认菜谱。` : ''}
        confirmLabel="确认删除"
        danger
        onOpenChange={(open) => { if (!open) setDeleteTarget(undefined) }}
        onConfirm={handleConfirmDelete}
      />
      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="选择导入备份的方式"
        description={pendingImport ? `备份包含 ${pendingImport.customRecipes.length} 道菜谱、${pendingImport.favoriteIds.length} 条收藏记录${pendingImport.cookingLogs?.length ? `和 ${pendingImport.cookingLogs.length} 条打卡记录` : ''}。「合并导入」会保留你当前新增的内容；「覆盖恢复」会完全替换为备份内容。` : ''}
        confirmLabel="合并导入"
        secondaryLabel="覆盖恢复"
        onOpenChange={(open) => { if (!open) setPendingImport(undefined) }}
        onConfirm={() => handleImport('merge')}
        onSecondary={() => handleImport('replace')}
      />
      <ConfirmDialog
        open={restoreBuiltInsOpen}
        title="恢复全部默认菜谱？"
        description="这会还原已删除或修改过的默认收录菜谱（如细腻荞麦馒头、空气炸锅原味贝果），不会影响你自己新添加的菜谱。"
        confirmLabel="恢复默认"
        onOpenChange={setRestoreBuiltInsOpen}
        onConfirm={handleRestoreBuiltIns}
      />
      <Toaster position="bottom-center" closeButton toastOptions={{ className: 'app-toast' }} />
    </div>
  )
}

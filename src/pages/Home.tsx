import { useCallback, useMemo, useRef, useState, type ChangeEvent } from 'react'
import {
  ArrowRight,
  BookHeart,
  BookOpenText,
  CakeSlice,
  ChefHat,
  CookingPot,
  CupSoda,
  Download,
  FolderArchive,
  Heart,
  NotebookTabs,
  Plus,
  Salad,
  Search,
  SearchX,
  Soup,
  Upload,
  Wheat,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Toaster, toast } from 'sonner'
import { ConfirmDialog } from '@/components/recipes/ConfirmDialog'
import { RecipeCard } from '@/components/recipes/RecipeCard'
import { RecipeDetail } from '@/components/recipes/RecipeDetail'
import { RecipeFormDialog } from '@/components/recipes/RecipeFormDialog'
import { RecipeImage } from '@/components/recipes/RecipeImage'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { BUILT_IN_RECIPES } from '@/data/recipes'
import { useLocalStorage } from '@/hooks/use-local-storage'
import { createBackup, downloadBackup, parseBackup, type RecipeBackup } from '@/lib/backup'
import { RECIPE_CATEGORIES, type Recipe, type RecipeCategory } from '@/types/recipe'
import '../App.css'

type CategoryFilter = '全部菜谱' | RecipeCategory

const categoryIcons: Record<'全部菜谱' | RecipeCategory, LucideIcon> = {
  全部菜谱: BookOpenText,
  主食面点: Wheat,
  家常热菜: CookingPot,
  清爽凉菜: Salad,
  汤羹: Soup,
  烘焙甜点: CakeSlice,
  饮品其他: CupSoda,
}

export default function Home() {
  const handleStorageError = useCallback(() => {
    toast.error('浏览器存储空间不足，修改可能无法保存。建议先导出备份，再减少封面图片。')
  }, [])

  const [customRecipes, setCustomRecipes] = useLocalStorage<Recipe[]>('zhiweiji:custom-recipes', [], handleStorageError)
  const [favoriteIds, setFavoriteIds] = useLocalStorage<string[]>('zhiweiji:favorites', ['buckwheat-mantou'], handleStorageError)
  const [deletedBuiltInIds, setDeletedBuiltInIds] = useLocalStorage<string[]>('zhiweiji:deleted-builtins', [], handleStorageError)
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('全部菜谱')
  const [query, setQuery] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [selectedId, setSelectedId] = useState<string>()
  const [addOpen, setAddOpen] = useState(false)
  const [editingRecipe, setEditingRecipe] = useState<Recipe>()
  const [deleteTarget, setDeleteTarget] = useState<Recipe>()
  const [pendingImport, setPendingImport] = useState<RecipeBackup>()
  const importInputRef = useRef<HTMLInputElement>(null)

  const recipes = useMemo(() => {
    const customById = new Map(customRecipes.map((recipe) => [recipe.id, recipe]))
    const builtInIds = new Set(BUILT_IN_RECIPES.map((recipe) => recipe.id))
    const builtIns = BUILT_IN_RECIPES
      .filter((recipe) => !deletedBuiltInIds.includes(recipe.id))
      .map((recipe) => customById.get(recipe.id) ?? recipe)
    const customOnly = customRecipes.filter((recipe) => !builtInIds.has(recipe.id))
    return [...builtIns, ...customOnly]
  }, [customRecipes, deletedBuiltInIds])

  const selectedRecipe = recipes.find((recipe) => recipe.id === selectedId)
  const nextNumber = String(
    Math.max(0, ...recipes.map((recipe) => Number.parseInt(recipe.number, 10) || 0)) + 1,
  ).padStart(3, '0')

  const featuredRecipe = useMemo(() => {
    if (recipes.length === 0) return undefined
    return [...recipes].sort((a, b) => (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt))[0]
  }, [recipes])

  const filteredRecipes = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase('zh-CN')
    return recipes.filter((recipe) => {
      const categoryMatches = activeCategory === '全部菜谱' || recipe.category === activeCategory
      const favoriteMatches = !favoritesOnly || favoriteIds.includes(recipe.id)
      const searchable = [recipe.title, recipe.category, recipe.description, ...recipe.ingredients].join(' ').toLocaleLowerCase('zh-CN')
      return categoryMatches && favoriteMatches && (!keyword || searchable.includes(keyword))
    })
  }, [activeCategory, favoritesOnly, favoriteIds, query, recipes])

  const toggleFavorite = (id: string) => {
    const removing = favoriteIds.includes(id)
    setFavoriteIds((current) => removing ? current.filter((item) => item !== id) : [...current, id])
    toast.success(removing ? '已取消收藏' : '已放进我的收藏')
  }

  const saveRecipe = (recipe: Recipe) => {
    const isEditing = Boolean(editingRecipe)
    setCustomRecipes((current) => {
      const exists = current.some((item) => item.id === recipe.id)
      return exists ? current.map((item) => (item.id === recipe.id ? recipe : item)) : [...current, recipe]
    })
    if (!isEditing) {
      setFavoriteIds((current) => current.includes(recipe.id) ? current : [...current, recipe.id])
    }
    setAddOpen(false)
    setEditingRecipe(undefined)
    setSelectedId(recipe.id)
    toast.success(isEditing ? `《${recipe.title}》已更新` : `《${recipe.title}》已收藏`)
  }

  const startEdit = (recipe: Recipe) => {
    setSelectedId(undefined)
    setEditingRecipe(recipe)
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    const { id, title } = deleteTarget
    setCustomRecipes((current) => current.filter((recipe) => recipe.id !== id))
    if (BUILT_IN_RECIPES.some((recipe) => recipe.id === id)) {
      setDeletedBuiltInIds((current) => current.includes(id) ? current : [...current, id])
    }
    setFavoriteIds((current) => current.filter((item) => item !== id))
    if (selectedId === id) setSelectedId(undefined)
    if (editingRecipe?.id === id) setEditingRecipe(undefined)
    setDeleteTarget(undefined)
    toast.success(`《${title}》已删除`)
  }

  const handleExport = () => {
    downloadBackup(createBackup(customRecipes, favoriteIds, deletedBuiltInIds))
    toast.success('备份文件已开始下载')
  }

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const backup = parseBackup(await file.text())
      setPendingImport(backup)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '备份文件读取失败')
    }
  }

  const confirmImport = () => {
    if (!pendingImport) return
    setCustomRecipes(pendingImport.customRecipes)
    setFavoriteIds(pendingImport.favoriteIds)
    setDeletedBuiltInIds(pendingImport.deletedBuiltInIds)
    setSelectedId(undefined)
    setEditingRecipe(undefined)
    setAddOpen(false)
    resetFilters()
    setPendingImport(undefined)
    toast.success('备份已恢复')
  }

  const resetFilters = () => {
    setActiveCategory('全部菜谱')
    setFavoritesOnly(false)
    setQuery('')
  }

  const goHome = () => {
    resetFilters()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <button type="button" className="brand" onClick={goHome} aria-label="运气食谱首页">
          <span className="brand__mark"><BookHeart aria-hidden="true" /></span>
          <span className="brand__text"><strong>运气食谱</strong><small>我的菜谱收藏</small></span>
        </button>
        <div className="header-search">
          <Search aria-hidden="true" />
          <label htmlFor="recipe-search" className="sr-only">搜索菜谱或食材</label>
          <input id="recipe-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索菜谱、食材…" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="清空搜索"><X aria-hidden="true" /></button>}
        </div>
        <div className="header-actions">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="button button--quiet header-backup" aria-label="备份与恢复">
                <FolderArchive aria-hidden="true" /><span>备份</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="backup-menu">
              <DropdownMenuLabel>菜谱数据备份</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={handleExport}>
                <Download aria-hidden="true" />导出备份（JSON）
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => importInputRef.current?.click()}>
                <Upload aria-hidden="true" />导入备份文件…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button type="button" className="button button--primary header-add" onClick={() => setAddOpen(true)} aria-label="添加菜谱">
            <Plus aria-hidden="true" /><span>添加菜谱</span>
          </button>
          <input ref={importInputRef} type="file" accept="application/json,.json" className="sr-only" onChange={handleImportFile} aria-label="选择备份文件" />
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero__copy">
            <div className="hero__label"><NotebookTabs aria-hidden="true" />我的私人厨房档案</div>
            <h1 id="hero-title">把喜欢的味道，<br /><span>认真收藏。</span></h1>
            <p>不只记下食材与步骤，也留住每一次下厨的心得。按类别整理，想吃的时候，随时翻回来。</p>
            <div className="hero__stats" aria-label="菜谱收藏统计">
              <div><strong>{String(recipes.length).padStart(2, '0')}</strong><span>道菜谱</span></div>
              <div><strong>{String(favoriteIds.length).padStart(2, '0')}</strong><span>道珍藏</span></div>
              <div><strong>{String(RECIPE_CATEGORIES.length).padStart(2, '0')}</strong><span>个分类</span></div>
            </div>
          </div>
          {featuredRecipe ? (
            <button type="button" className="hero__feature" onClick={() => setSelectedId(featuredRecipe.id)} aria-label={`打开菜谱：${featuredRecipe.title}`}>
              <div className="hero__photo-wrap">
                <RecipeImage src={featuredRecipe.image} alt={featuredRecipe.title} className="hero__photo" />
                <span className="hero__seal">NO.<br />{featuredRecipe.number}</span>
              </div>
              <div className="hero__feature-caption">
                <span>
                  <small>{featuredRecipe.id === BUILT_IN_RECIPES[0]?.id && !featuredRecipe.updatedAt ? '第一道收藏' : '最新收藏'}</small>
                  <strong>{featuredRecipe.title}</strong>
                </span>
                <ArrowRight aria-hidden="true" />
              </div>
            </button>
          ) : (
            <button type="button" className="hero__feature" onClick={() => setAddOpen(true)} aria-label="收藏第一道菜谱">
              <div className="hero__photo-wrap hero__photo-wrap--empty">
                <Plus aria-hidden="true" />
                <span>厨房档案还是空的</span>
              </div>
              <div className="hero__feature-caption">
                <span><small>从零开始</small><strong>收藏第一道菜谱</strong></span>
                <ArrowRight aria-hidden="true" />
              </div>
            </button>
          )}
        </section>

        <div className="library-layout">
          <aside className="category-sidebar">
            <div className="category-sidebar__heading"><ChefHat aria-hidden="true" /><h2>厨房分类</h2></div>
            <nav className="category-nav" aria-label="按类别查看菜谱">
              {(['全部菜谱', ...RECIPE_CATEGORIES] as CategoryFilter[]).map((category) => {
                const Icon = categoryIcons[category]
                const count = category === '全部菜谱' ? recipes.length : recipes.filter((recipe) => recipe.category === category).length
                return (
                  <button
                    type="button"
                    key={category}
                    className={activeCategory === category ? 'is-active' : ''}
                    onClick={() => setActiveCategory(category)}
                    aria-pressed={activeCategory === category}
                  >
                    <Icon aria-hidden="true" /><span>{category}</span><small>{count}</small>
                  </button>
                )
              })}
            </nav>
            <p className="category-sidebar__note">把常用的放在手边，<br />把想学的留给下次。</p>
          </aside>

          <section className="recipe-library" id="recipe-library" aria-labelledby="library-title">
            <div className="library-toolbar">
              <div>
                <span className="library-toolbar__caption">我的菜谱目录</span>
                <h2 id="library-title">{favoritesOnly ? '我的珍藏' : activeCategory}<small>{filteredRecipes.length} 道</small></h2>
              </div>
              <button
                type="button"
                className={`favorites-filter ${favoritesOnly ? 'is-active' : ''}`}
                onClick={() => setFavoritesOnly((current) => !current)}
                aria-pressed={favoritesOnly}
              >
                <Heart aria-hidden="true" fill={favoritesOnly ? 'currentColor' : 'none'} />只看收藏
              </button>
            </div>

            {filteredRecipes.length > 0 ? (
              <div className="recipe-grid">
                {filteredRecipes.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    favorite={favoriteIds.includes(recipe.id)}
                    onOpen={() => setSelectedId(recipe.id)}
                    onToggleFavorite={() => toggleFavorite(recipe.id)}
                  />
                ))}
                {!query && !favoritesOnly && activeCategory === '全部菜谱' && (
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
        <span>菜谱保存在当前浏览器，可通过右上角「备份」导出存档</span>
      </footer>

      <RecipeDetail
        recipe={selectedRecipe}
        favorite={selectedId ? favoriteIds.includes(selectedId) : false}
        onOpenChange={(open) => { if (!open) setSelectedId(undefined) }}
        onToggleFavorite={() => { if (selectedId) toggleFavorite(selectedId) }}
        onEdit={() => { if (selectedRecipe) startEdit(selectedRecipe) }}
        onDelete={() => { if (selectedRecipe) setDeleteTarget(selectedRecipe) }}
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
        onSave={saveRecipe}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="删除这道菜谱？"
        description={deleteTarget ? `《${deleteTarget.title}》将从当前浏览器中移除，此操作无法撤销。如果担心误删，可以先导出备份。` : ''}
        confirmLabel="确认删除"
        danger
        onOpenChange={(open) => { if (!open) setDeleteTarget(undefined) }}
        onConfirm={confirmDelete}
      />
      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="导入备份并覆盖当前数据？"
        description={pendingImport ? `备份包含 ${pendingImport.customRecipes.length} 道自行收藏的菜谱和 ${pendingImport.favoriteIds.length} 条收藏记录，导入后会替换当前浏览器中的数据，建议先导出当前数据。` : ''}
        confirmLabel="确认导入"
        onOpenChange={(open) => { if (!open) setPendingImport(undefined) }}
        onConfirm={confirmImport}
      />
      <Toaster position="bottom-center" closeButton toastOptions={{ className: 'app-toast' }} />
    </div>
  )
}

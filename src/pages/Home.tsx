import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BookHeart,
  BookOpenText,
  CakeSlice,
  ChefHat,
  CookingPot,
  CupSoda,
  Heart,
  NotebookTabs,
  Plus,
  Salad,
  Search,
  SearchX,
  Soup,
  Wheat,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Toaster, toast } from 'sonner'
import { AddRecipeDialog } from '@/components/recipes/AddRecipeDialog'
import { RecipeCard } from '@/components/recipes/RecipeCard'
import { RecipeDetail } from '@/components/recipes/RecipeDetail'
import { RecipeImage } from '@/components/recipes/RecipeImage'
import { BUILT_IN_RECIPES } from '@/data/recipes'
import { useLocalStorage } from '@/hooks/use-local-storage'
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
  const [customRecipes, setCustomRecipes] = useLocalStorage<Recipe[]>('zhiweiji:custom-recipes', [])
  const [favoriteIds, setFavoriteIds] = useLocalStorage<string[]>('zhiweiji:favorites', ['buckwheat-mantou'])
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('全部菜谱')
  const [query, setQuery] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [selectedId, setSelectedId] = useState<string>()
  const [addOpen, setAddOpen] = useState(false)

  const recipes = useMemo(() => [...BUILT_IN_RECIPES, ...customRecipes], [customRecipes])
  const selectedRecipe = recipes.find((recipe) => recipe.id === selectedId)
  const nextNumber = String(recipes.length + 1).padStart(3, '0')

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
    setCustomRecipes((current) => [...current, recipe])
    setFavoriteIds((current) => current.includes(recipe.id) ? current : [...current, recipe.id])
    setAddOpen(false)
    setSelectedId(recipe.id)
    toast.success(`《${recipe.title}》已收藏`)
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
        <button type="button" className="brand" onClick={goHome} aria-label="知味集首页">
          <span className="brand__mark"><BookHeart aria-hidden="true" /></span>
          <span className="brand__text"><strong>知味集</strong><small>我的菜谱收藏</small></span>
        </button>
        <div className="header-search">
          <Search aria-hidden="true" />
          <label htmlFor="recipe-search" className="sr-only">搜索菜谱或食材</label>
          <input id="recipe-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索菜谱、食材…" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="清空搜索"><X aria-hidden="true" /></button>}
        </div>
        <button type="button" className="button button--primary header-add" onClick={() => setAddOpen(true)} aria-label="添加菜谱">
          <Plus aria-hidden="true" /><span>添加菜谱</span>
        </button>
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
          <button type="button" className="hero__feature" onClick={() => setSelectedId(BUILT_IN_RECIPES[0].id)} aria-label="打开第一道收藏：细腻荞麦馒头">
            <div className="hero__photo-wrap">
              <RecipeImage src={BUILT_IN_RECIPES[0].image} alt="柔软细腻的荞麦馒头" className="hero__photo" />
              <span className="hero__seal">NO.<br />001</span>
            </div>
            <div className="hero__feature-caption">
              <span><small>第一道收藏</small><strong>细腻荞麦馒头</strong></span>
              <ArrowRight aria-hidden="true" />
            </div>
          </button>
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
        <span>知味集 · 味道有归处，做饭有底气</span>
        <span>你的菜谱仅保存在当前浏览器</span>
      </footer>

      <RecipeDetail
        recipe={selectedRecipe}
        favorite={selectedId ? favoriteIds.includes(selectedId) : false}
        onOpenChange={(open) => { if (!open) setSelectedId(undefined) }}
        onToggleFavorite={() => { if (selectedId) toggleFavorite(selectedId) }}
      />
      <AddRecipeDialog open={addOpen} nextNumber={nextNumber} onOpenChange={setAddOpen} onSave={saveRecipe} />
      <Toaster position="bottom-center" closeButton toastOptions={{ className: 'app-toast' }} />
    </div>
  )
}

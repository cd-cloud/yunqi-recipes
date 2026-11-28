import { ArrowRight, NotebookTabs, Plus } from 'lucide-react'
import { BUILT_IN_RECIPES } from '@/data/recipes'
import { RECIPE_CATEGORIES, type Recipe } from '@/types/recipe'
import { RecipeImage } from './RecipeImage'

interface HeroSectionProps {
  totalCount: number
  favoriteCount: number
  featuredRecipe?: Recipe
  onOpenRecipe: (id: string) => void
  onOpenAdd: () => void
}

export function HeroSection({
  totalCount,
  favoriteCount,
  featuredRecipe,
  onOpenRecipe,
  onOpenAdd,
}: HeroSectionProps) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__copy">
        <div className="hero__label"><NotebookTabs aria-hidden="true" />我的私人厨房档案</div>
        <h1 id="hero-title">把喜欢的味道，<br /><span>认真收藏。</span></h1>
        <p>不只记下食材与步骤，也留住每一次下厨的心得。按类别整理，想吃的时候，随时翻回来。</p>
        <div className="hero__stats" aria-label="菜谱收藏统计">
          <div><strong>{String(totalCount).padStart(2, '0')}</strong><span>道菜谱</span></div>
          <div><strong>{String(favoriteCount).padStart(2, '0')}</strong><span>道珍藏</span></div>
          <div><strong>{String(RECIPE_CATEGORIES.length).padStart(2, '0')}</strong><span>个分类</span></div>
        </div>
      </div>
      {featuredRecipe ? (
        <button
          type="button"
          className="hero__feature"
          onClick={() => onOpenRecipe(featuredRecipe.id)}
          aria-label={`打开菜谱：${featuredRecipe.title}`}
        >
          <div className="hero__photo-wrap">
            <RecipeImage src={featuredRecipe.image} alt={featuredRecipe.title} className="hero__photo" priority />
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
        <button type="button" className="hero__feature" onClick={onOpenAdd} aria-label="收藏第一道菜谱">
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
  )
}

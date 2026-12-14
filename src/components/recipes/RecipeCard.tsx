import { ArrowUpRight, Clock3, CookingPot, Heart, ListChecks, Sparkles } from 'lucide-react'
import type { Recipe } from '@/types/recipe'
import { RecipeImage } from './RecipeImage'

interface RecipeCardProps {
  recipe: Recipe
  favorite: boolean
  cookCount?: number
  onOpen: () => void
  onToggleFavorite: () => void
}

export function RecipeCard({ recipe, favorite, cookCount = 0, onOpen, onToggleFavorite }: RecipeCardProps) {
  return (
    <article className="recipe-card">
      <div className="recipe-card__media">
        <RecipeImage src={recipe.image} alt={recipe.title} className="recipe-card__image" />
        <span className="recipe-card__number">NO. {recipe.number}</span>
        {cookCount > 0 && (
          <span className="recipe-card__cooked"><CookingPot aria-hidden="true" />已做 {cookCount} 次</span>
        )}
        <button
          type="button"
          className={`favorite-button ${favorite ? 'is-favorite' : ''}`}
          onClick={onToggleFavorite}
          aria-label={favorite ? `取消收藏${recipe.title}` : `收藏${recipe.title}`}
          aria-pressed={favorite}
        >
          <Heart aria-hidden="true" fill={favorite ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="recipe-card__body">
        <div className="recipe-card__meta-top">
          <span>{recipe.subcategory ? `${recipe.category} · ${recipe.subcategory}` : recipe.category}</span>
          <span><Sparkles aria-hidden="true" />{recipe.difficulty}</span>
        </div>
        <button type="button" className="recipe-card__title recipe-card__stretched" onClick={onOpen}>
          <h3>{recipe.title}</h3>
          <ArrowUpRight aria-hidden="true" />
        </button>
        <p>{recipe.description}</p>
        <div className="recipe-card__meta-bottom">
          <span><Clock3 aria-hidden="true" />{recipe.time}</span>
          <span><ListChecks aria-hidden="true" />{recipe.ingredients.length} 种食材</span>
        </div>
      </div>
    </article>
  )
}

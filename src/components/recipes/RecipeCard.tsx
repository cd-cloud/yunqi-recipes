import { ArrowUpRight, Clock3, Heart, ListChecks, Sparkles } from 'lucide-react'
import type { Recipe } from '@/types/recipe'
import { RecipeImage } from './RecipeImage'

interface RecipeCardProps {
  recipe: Recipe
  favorite: boolean
  onOpen: () => void
  onToggleFavorite: () => void
}

export function RecipeCard({ recipe, favorite, onOpen, onToggleFavorite }: RecipeCardProps) {
  return (
    <article className="recipe-card">
      <div className="recipe-card__media">
        <button type="button" className="recipe-card__image-button" onClick={onOpen} aria-label={`打开${recipe.title}菜谱`}>
          <RecipeImage src={recipe.image} alt={recipe.title} className="recipe-card__image" />
        </button>
        <span className="recipe-card__number">NO. {recipe.number}</span>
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
          <span>{recipe.category}</span>
          <span><Sparkles aria-hidden="true" />{recipe.difficulty}</span>
        </div>
        <button type="button" className="recipe-card__title" onClick={onOpen}>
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

import { Clock3, ExternalLink, Heart, Lightbulb, ListChecks, Pencil, Sparkles, Trash2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { Recipe } from '@/types/recipe'
import { RecipeImage } from './RecipeImage'

interface RecipeDetailProps {
  recipe?: Recipe
  favorite: boolean
  onOpenChange: (open: boolean) => void
  onToggleFavorite: () => void
  onEdit: () => void
  onDelete: () => void
}

export function RecipeDetail({ recipe, favorite, onOpenChange, onToggleFavorite, onEdit, onDelete }: RecipeDetailProps) {
  if (!recipe) return null

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="recipe-dialog" showCloseButton>
        <div className="recipe-detail__hero">
          <RecipeImage src={recipe.image} alt={recipe.title} className="recipe-detail__image" />
          <div className="recipe-detail__intro">
            <span className="recipe-detail__number">厨房档案 · NO. {recipe.number}</span>
            <DialogTitle className="recipe-detail__title">{recipe.title}</DialogTitle>
            <DialogDescription className="recipe-detail__description">{recipe.description}</DialogDescription>
            <div className="recipe-detail__meta">
              <span><Clock3 aria-hidden="true" />{recipe.time}</span>
              <span><Sparkles aria-hidden="true" />{recipe.difficulty}</span>
              <span><ListChecks aria-hidden="true" />{recipe.ingredients.length} 种食材</span>
            </div>
            <div className="recipe-detail__actions">
              <button
                type="button"
                className={`detail-favorite ${favorite ? 'is-favorite' : ''}`}
                onClick={onToggleFavorite}
                aria-pressed={favorite}
              >
                <Heart aria-hidden="true" fill={favorite ? 'currentColor' : 'none'} />
                {favorite ? '已收藏这道菜谱' : '收藏这道菜谱'}
              </button>
              <button type="button" className="detail-action" onClick={onEdit}>
                <Pencil aria-hidden="true" />编辑
              </button>
              <button type="button" className="detail-action detail-action--danger" onClick={onDelete}>
                <Trash2 aria-hidden="true" />删除
              </button>
            </div>
          </div>
        </div>

        <div className="recipe-detail__content">
          <section className="ingredients-section" aria-labelledby="ingredients-title">
            <div className="detail-section-heading">
              <span>先备好这些</span>
              <h3 id="ingredients-title">食材清单</h3>
            </div>
            <ul className="ingredient-list">
              {recipe.ingredients.map((ingredient) => {
                const [name, amount] = ingredient.split('｜')
                return (
                  <li key={ingredient}>
                    <span>{name}</span>
                    {amount && <strong>{amount}</strong>}
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="steps-section" aria-labelledby="steps-title">
            <div className="detail-section-heading">
              <span>跟着做就好</span>
              <h3 id="steps-title">制作步骤</h3>
            </div>
            <ol className="step-list">
              {recipe.steps.map((step, index) => (
                <li key={step}>
                  <span className="step-list__index">{String(index + 1).padStart(2, '0')}</span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {recipe.tips.length > 0 && (
          <section className="tips-section" aria-labelledby="tips-title">
            <div className="tips-section__heading">
              <Lightbulb aria-hidden="true" />
              <h3 id="tips-title">厨房里的关键提醒</h3>
            </div>
            <ul>
              {recipe.tips.map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </section>
        )}

        {recipe.source && (
          <a className="source-link" href={recipe.source} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden="true" />
            {recipe.sourceLabel ?? '查看菜谱来源'}
          </a>
        )}
      </DialogContent>
    </Dialog>
  )
}

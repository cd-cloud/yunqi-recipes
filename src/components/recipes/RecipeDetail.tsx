import { useState } from 'react'
import {
  CalendarCheck2,
  Check,
  Clock3,
  ExternalLink,
  Heart,
  Lightbulb,
  Link2,
  ListChecks,
  Pencil,
  RotateCcw,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useWakeLock } from '@/hooks/use-wake-lock'
import { formatLogDateLabel } from '@/lib/checkins'
import { parseIngredient, scaleIngredientAmount } from '@/lib/ingredient'
import type { CookingLog, Recipe, StepImage } from '@/types/recipe'
import { CheckinStars } from './CheckinStars'
import { RecipeImage } from './RecipeImage'

interface RecipeDetailProps {
  recipe?: Recipe
  favorite: boolean
  cookingLogs: CookingLog[]
  onOpenChange: (open: boolean) => void
  onToggleFavorite: () => void
  onOpenCheckin: () => void
  onEditCheckin: (log: CookingLog) => void
  onEdit: () => void
  onDelete: () => void
}

const SCALE_OPTIONS = [0.5, 1, 1.5, 2] as const

export function RecipeDetail({ recipe, favorite, cookingLogs, onOpenChange, onToggleFavorite, onOpenCheckin, onEditCheckin, onEdit, onDelete }: RecipeDetailProps) {
  const [checkedIngredients, setCheckedIngredients] = useState<number[]>([])
  const [completedSteps, setCompletedSteps] = useState<number[]>([])
  const [scale, setScale] = useState<number>(1)
  const [previewImage, setPreviewImage] = useState<StepImage>()
  const { supported: wakeLockSupported, active: wakeLockActive, toggle: toggleWakeLock } = useWakeLock()

  if (!recipe) return null

  const toggleIngredient = (index: number) => {
    setCheckedIngredients((current) => (current.includes(index) ? current.filter((item) => item !== index) : [...current, index]))
  }

  const toggleStep = (index: number) => {
    setCompletedSteps((current) => (current.includes(index) ? current.filter((item) => item !== index) : [...current, index]))
  }

  const handleToggleWakeLock = async () => {
    const enabled = await toggleWakeLock()
    if (enabled) {
      toast.success('已开启做饭常亮，屏幕不会自动熄灭')
    } else if (wakeLockActive) {
      toast.success('已关闭屏幕常亮')
    } else {
      toast.error('当前浏览器不支持或未允许屏幕常亮')
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('已复制这道菜谱的链接')
    } catch {
      toast.error('复制失败，请直接复制浏览器地址栏链接')
    }
  }

  const hasProgress = checkedIngredients.length > 0 || completedSteps.length > 0

  return (
    <>
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="recipe-dialog" showCloseButton={false}>
        <div className="recipe-dialog__sticky-bar">
          <span className="recipe-dialog__sticky-title">NO. {recipe.number} · {recipe.title}</span>
          <div className="recipe-dialog__sticky-actions">
            {wakeLockSupported && (
              <button
                type="button"
                className={`sticky-pill ${wakeLockActive ? 'is-active' : ''}`}
                onClick={handleToggleWakeLock}
                aria-pressed={wakeLockActive}
                title="做饭时保持屏幕常亮"
              >
                <Sun aria-hidden="true" />
                <span>{wakeLockActive ? '已常亮' : '常亮'}</span>
              </button>
            )}
            <button type="button" className="sticky-pill" onClick={handleCopyLink} title="复制菜谱链接">
              <Link2 aria-hidden="true" />
              <span>分享</span>
            </button>
            <DialogClose asChild>
              <button type="button" className="recipe-dialog__close" aria-label="关闭菜谱详情">
                <X aria-hidden="true" />
              </button>
            </DialogClose>
          </div>
        </div>

        <div className="recipe-detail__hero">
          <RecipeImage src={recipe.image} alt={recipe.title} className="recipe-detail__image" priority />
          <div className="recipe-detail__intro">
            <span className="recipe-detail__number">厨房档案 · NO. {recipe.number}</span>
            <DialogTitle className="recipe-detail__title">{recipe.title}</DialogTitle>
            <DialogDescription className="recipe-detail__description">{recipe.description}</DialogDescription>
            <div className="recipe-detail__meta">
              <span><Tag aria-hidden="true" />{recipe.subcategory ? `${recipe.category} · ${recipe.subcategory}` : recipe.category}</span>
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
              <button type="button" className="detail-action detail-checkin-button" onClick={onOpenCheckin}>
                <CalendarCheck2 aria-hidden="true" />
                {cookingLogs.length > 0 ? `打卡 · 已做 ${cookingLogs.length} 次` : '打卡记录'}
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
            <div className="detail-section-header">
              <div className="detail-section-heading">
                <span>先备好这些（点击勾选）</span>
                <h3 id="ingredients-title">食材清单</h3>
              </div>
              <div className="scale-switcher" role="group" aria-label="份量倍数换算">
                {SCALE_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={scale === option ? 'is-active' : ''}
                    onClick={() => setScale(option)}
                    aria-pressed={scale === option}
                  >
                    {option}x
                  </button>
                ))}
              </div>
            </div>
            <ul className="ingredient-list">
              {recipe.ingredients.map((ingredient, index) => {
                const { name, amount } = parseIngredient(ingredient)
                const checked = checkedIngredients.includes(index)
                const displayAmount = amount ? scaleIngredientAmount(amount, scale) : undefined
                return (
                  <li key={`${index}-${ingredient}`}>
                    <button
                      type="button"
                      className={`ingredient-item ${checked ? 'is-checked' : ''}`}
                      onClick={() => toggleIngredient(index)}
                      aria-pressed={checked}
                    >
                      <span className="ingredient-item__check" aria-hidden="true">
                        {checked && <Check />}
                      </span>
                      <span className="ingredient-item__name">{name}</span>
                      {displayAmount && <strong>{displayAmount}</strong>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="steps-section" aria-labelledby="steps-title">
            <div className="detail-section-header">
              <div className="detail-section-heading">
                <span>跟着做就好（点击标记已完成）</span>
                <h3 id="steps-title">制作步骤</h3>
              </div>
              {hasProgress && (
                <button
                  type="button"
                  className="reset-progress-button"
                  onClick={() => {
                    setCheckedIngredients([])
                    setCompletedSteps([])
                  }}
                >
                  <RotateCcw aria-hidden="true" />重置进度
                </button>
              )}
            </div>
            <ol className="step-list">
              {recipe.steps.map((step, index) => {
                const done = completedSteps.includes(index)
                const stepImage = recipe.stepImages?.find((img) => img.stepIndex === index)
                return (
                  <li key={`${index}-${step}`} className={stepImage ? 'has-media' : ''}>
                    <button
                      type="button"
                      className={`step-item ${done ? 'is-done' : ''}`}
                      onClick={() => toggleStep(index)}
                      aria-pressed={done}
                    >
                      <span className="step-list__index">
                        {done ? <Check aria-hidden="true" /> : String(index + 1).padStart(2, '0')}
                      </span>
                      <p>{step}</p>
                    </button>
                    {stepImage && (
                      <figure className="step-media">
                        <button
                          type="button"
                          className="step-media__trigger"
                          onClick={() => setPreviewImage(stepImage)}
                          aria-label={`放大查看第 ${index + 1} 步参考画面`}
                        >
                          <img src={stepImage.src} alt={stepImage.caption ?? `第 ${index + 1} 步状态参考`} loading="lazy" />
                          <span className="step-media__zoom"><ZoomIn aria-hidden="true" />放大查看</span>
                        </button>
                        {stepImage.caption && <figcaption>{stepImage.caption}</figcaption>}
                      </figure>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>
        </div>

        {cookingLogs.length > 0 && (
          <section className="recipe-checkins" aria-labelledby="recipe-checkins-title">
            <div className="recipe-checkins__heading">
              <h3 id="recipe-checkins-title"><CalendarCheck2 aria-hidden="true" />我的下厨记录<small>{cookingLogs.length} 次</small></h3>
              <button type="button" onClick={onOpenCheckin}>再记一次</button>
            </div>
            <ul>
              {cookingLogs.slice(0, 5).map((log) => (
                <li key={log.id}>
                  <div className="recipe-checkins__meta">
                    <span>{formatLogDateLabel(log.date)}</span>
                    <CheckinStars rating={log.rating} />
                    <button type="button" onClick={() => onEditCheckin(log)} aria-label={`编辑 ${log.date} 的打卡记录`}>
                      <Pencil aria-hidden="true" />编辑
                    </button>
                  </div>
                  {log.note && <p>{log.note}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {recipe.tips.length > 0 && (
          <section className="tips-section" aria-labelledby="tips-title">
            <div className="tips-section__heading">
              <Lightbulb aria-hidden="true" />
              <h3 id="tips-title">厨房里的关键提醒</h3>
            </div>
            <ul>
              {recipe.tips.map((tip, index) => <li key={`${index}-${tip}`}>{tip}</li>)}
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
    {previewImage && (
      <div className="step-lightbox" role="dialog" aria-modal="true" aria-label="步骤参考大图" onClick={() => setPreviewImage(undefined)}>
        <div className="step-lightbox__inner" onClick={(event) => event.stopPropagation()}>
          <img src={previewImage.src} alt={previewImage.caption ?? '步骤参考大图'} />
          {previewImage.caption && <p>{previewImage.caption}</p>}
          <button type="button" className="step-lightbox__close" onClick={() => setPreviewImage(undefined)} aria-label="关闭大图">
            <X aria-hidden="true" />
          </button>
        </div>
      </div>
    )}
    </>
  )
}

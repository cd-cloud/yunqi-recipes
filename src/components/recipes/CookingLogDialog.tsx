import { useRef, useState, type FormEvent } from 'react'
import { CalendarCheck2, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { MAX_LOG_NOTE_LENGTH, formatLocalDate, isValidLogDate } from '@/lib/checkins'
import type { CookingLog, CookingLogInput, Recipe } from '@/types/recipe'

const RATING_LABELS = ['点星星评个分（选填）', '有点翻车', '一般般', '还不错', '很好吃', '超满意，值得常做！']

interface CookingLogDialogProps {
  open: boolean
  recipes: Recipe[]
  initialRecipeId?: string
  editingLog?: CookingLog
  onOpenChange: (open: boolean) => void
  onSave: (recipeId: string, input: CookingLogInput) => void
  onDelete: (id: string) => void
}

export function CookingLogDialog({
  open,
  recipes,
  initialRecipeId,
  editingLog,
  onOpenChange,
  onSave,
  onDelete,
}: CookingLogDialogProps) {
  const [recipeId, setRecipeId] = useState(editingLog?.recipeId ?? initialRecipeId ?? recipes[0]?.id ?? '')
  const [date, setDate] = useState(editingLog?.date ?? formatLocalDate())
  const [rating, setRating] = useState(editingLog?.rating ?? 0)
  const [note, setNote] = useState(editingLog?.note ?? '')
  const submittingRef = useRef(false)
  const today = formatLocalDate()

  const fixedRecipe = editingLog
    ? undefined
    : initialRecipeId
      ? recipes.find((recipe) => recipe.id === initialRecipeId)
      : undefined
  const lockRecipeSelect = Boolean(editingLog || fixedRecipe)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (submittingRef.current) return
    const targetRecipeId = editingLog?.recipeId ?? recipeId
    if (!targetRecipeId || (!editingLog && !recipes.some((recipe) => recipe.id === targetRecipeId))) {
      toast.error('请选择要打卡的菜谱')
      return
    }
    if (!isValidLogDate(date)) {
      toast.error('请选择有效的打卡日期')
      return
    }
    submittingRef.current = true
    onSave(targetRecipeId, {
      date,
      rating: rating > 0 ? rating : undefined,
      note,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="confirm-dialog checkin-dialog" showCloseButton={false}>
        <DialogHeader className="confirm-dialog__header">
          <div className="confirm-dialog__icon"><CalendarCheck2 aria-hidden="true" /></div>
          <div className="confirm-dialog__copy">
            <DialogTitle>{editingLog ? '编辑打卡记录' : '下厨打卡'}</DialogTitle>
            <DialogDescription>记下哪天做了这道菜，留一句小点评，下次做时翻回来看看。</DialogDescription>
          </div>
        </DialogHeader>

        <form className="checkin-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="checkin-recipe">做的哪道菜</label>
            {editingLog ? (
              <div className="checkin-form__recipe-name">{editingLog.recipeTitle}</div>
            ) : fixedRecipe ? (
              <div className="checkin-form__recipe-name">NO. {fixedRecipe.number} · {fixedRecipe.title}</div>
            ) : (
              <select id="checkin-recipe" value={recipeId} onChange={(event) => setRecipeId(event.target.value)} disabled={lockRecipeSelect}>
                {recipes.map((recipe) => (
                  <option key={recipe.id} value={recipe.id}>NO. {recipe.number} · {recipe.title}</option>
                ))}
              </select>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="checkin-date">哪天做的</label>
            <input
              id="checkin-date"
              type="date"
              value={date}
              max={today}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <span className="checkin-form__label">味道怎么样</span>
            <div className="checkin-rating" role="group" aria-label="味道星级评价">
              <div className="checkin-rating__stars">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={value <= rating ? 'is-active' : ''}
                    onClick={() => setRating((current) => (current === value ? 0 : value))}
                    aria-label={`${value} 星`}
                    aria-pressed={value <= rating}
                  >
                    <Star aria-hidden="true" fill={value <= rating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
              <small>{RATING_LABELS[rating]}</small>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="checkin-note">小点评 <span>（选填，最多 {MAX_LOG_NOTE_LENGTH} 字）</span></label>
            <textarea
              id="checkin-note"
              rows={3}
              maxLength={MAX_LOG_NOTE_LENGTH}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="比如：汤汁很鲜甜，全家都爱；下次少放半勺盐…"
            />
            <small className="checkin-form__counter">{note.length}/{MAX_LOG_NOTE_LENGTH}</small>
          </div>

          <DialogFooter className={`confirm-dialog__actions ${editingLog ? 'has-delete' : ''}`}>
            {editingLog && (
              <button type="button" className="button button--quiet checkin-delete-button" onClick={() => onDelete(editingLog.id)}>
                <Trash2 aria-hidden="true" />删除记录
              </button>
            )}
            <button type="button" className="button button--quiet" onClick={() => onOpenChange(false)}>取消</button>
            <button type="submit" className="button button--primary">{editingLog ? '保存修改' : '保存打卡'}</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

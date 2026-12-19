import { useRef, useState, type FormEvent } from 'react'
import { CalendarCheck2, Star, Trash2, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { MAX_LOG_NOTE_LENGTH, formatLocalDate, isValidLogDate } from '@/lib/checkins'
import type { CookingLog, CookingLogInput, Recipe } from '@/types/recipe'

const RATING_LABELS = ['点星星评个分（选填）', '有点翻车', '一般般', '还不错', '很好吃', '超满意，值得常做！']
const QUICK_PHRASES = ['很成功', '全家喜欢', '火候刚好', '偏咸了', '偏淡了', '下次少油'] as const

interface CookingLogDialogProps {
  open: boolean
  recipes: Recipe[]
  initialRecipeId?: string
  editingLog?: CookingLog
  onOpenChange: (open: boolean) => void
  onSave: (recipeId: string, input: CookingLogInput) => void
  onDelete: (id: string) => void
  onSwitchToNew?: () => void
}

export function CookingLogDialog({
  open,
  recipes,
  initialRecipeId,
  editingLog,
  onOpenChange,
  onSave,
  onDelete,
  onSwitchToNew,
}: CookingLogDialogProps) {
  const [initial] = useState(() => ({
    recipeId: editingLog?.recipeId ?? initialRecipeId ?? recipes[0]?.id ?? '',
    date: editingLog?.date ?? formatLocalDate(),
    rating: editingLog?.rating ?? 0,
    note: editingLog?.note ?? '',
  }))
  const [recipeId, setRecipeId] = useState(initial.recipeId)
  const [date, setDate] = useState(initial.date)
  const [rating, setRating] = useState(initial.rating)
  const [note, setNote] = useState(initial.note)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const submittingRef = useRef(false)

  const now = new Date()
  const today = formatLocalDate(now)
  const yesterday = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))

  const isDirty =
    recipeId !== initial.recipeId ||
    date !== initial.date ||
    rating !== initial.rating ||
    note !== initial.note

  const requestClose = () => {
    if (confirmDiscard) return
    if (isDirty) {
      setConfirmDiscard(true)
    } else {
      onOpenChange(false)
    }
  }

  const fixedRecipe = editingLog
    ? undefined
    : initialRecipeId
      ? recipes.find((recipe) => recipe.id === initialRecipeId)
      : undefined

  const togglePhrase = (phrase: string) => {
    setConfirmDiscard(false)
    const trimmed = note.trim()
    if (trimmed.includes(phrase)) {
      const cleaned = trimmed.replace(phrase, '').replace(/([，,、；;。.\s])\1+/g, '，').replace(/^[，,、；;\s]+|[，,、；;\s]+$/g, '')
      setNote(cleaned)
    } else {
      const base = trimmed.replace(/[，,、；;。.\s]+$/, '')
      setNote(base ? `${base}，${phrase}` : phrase)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (submittingRef.current || confirmDiscard || confirmDelete) return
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
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) requestClose() }}>
      <DialogContent
        className="confirm-dialog checkin-dialog"
        showCloseButton={false}
        onEscapeKeyDown={(event) => { event.preventDefault(); requestClose() }}
        onPointerDownOutside={(event) => { event.preventDefault(); requestClose() }}
      >
        <DialogHeader className="confirm-dialog__header">
          <div className="confirm-dialog__icon"><CalendarCheck2 aria-hidden="true" /></div>
          <div className="confirm-dialog__copy">
            <DialogTitle>{editingLog ? (editingLog.date === today ? '今天的下厨记录' : '编辑打卡记录') : '下厨打卡'}</DialogTitle>
            <DialogDescription>记下哪天做了这道菜，留一句小点评，下次做时翻回来看看。</DialogDescription>
          </div>
        </DialogHeader>

        {confirmDiscard && (
          <div className="checkin-confirm-bar" role="alert">
            <TriangleAlert aria-hidden="true" />
            <span>点评还没保存，确定放弃吗？</span>
            <div className="checkin-confirm-bar__actions">
              <button type="button" className="button button--quiet" onClick={() => setConfirmDiscard(false)}>继续编辑</button>
              <button type="button" className="button button--danger" onClick={() => onOpenChange(false)}>放弃</button>
            </div>
          </div>
        )}

        {confirmDelete && (
          <div className="checkin-confirm-bar" role="alert">
            <TriangleAlert aria-hidden="true" />
            <span>确定删除这条打卡记录吗？</span>
            <div className="checkin-confirm-bar__actions">
              <button type="button" className="button button--quiet" onClick={() => setConfirmDelete(false)}>保留</button>
              <button type="button" className="button button--danger" onClick={() => onDelete(editingLog!.id)}>确认删除</button>
            </div>
          </div>
        )}

        <form className="checkin-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="checkin-recipe">做的哪道菜</label>
            {editingLog ? (
              <div className="checkin-form__recipe-name">
                <span>{editingLog.recipeTitle}</span>
                {onSwitchToNew && (
                  <button type="button" className="checkin-form__switch-new" onClick={onSwitchToNew}>另记一笔</button>
                )}
              </div>
            ) : fixedRecipe ? (
              <div className="checkin-form__recipe-name">NO. {fixedRecipe.number} · {fixedRecipe.title}</div>
            ) : (
              <select id="checkin-recipe" value={recipeId} onChange={(event) => { setRecipeId(event.target.value); setConfirmDiscard(false) }}>
                {recipes.map((recipe) => (
                  <option key={recipe.id} value={recipe.id}>NO. {recipe.number} · {recipe.title}</option>
                ))}
              </select>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="checkin-date">哪天做的</label>
            <div className="checkin-date-row">
              <input
                id="checkin-date"
                type="date"
                value={date}
                max={today}
                onChange={(event) => { setDate(event.target.value); setConfirmDiscard(false) }}
                required
              />
              <div className="checkin-quick-chips" role="group" aria-label="快捷选择日期">
                <button type="button" className={date === today ? 'is-active' : ''} onClick={() => setDate(today)}>今天</button>
                <button type="button" className={date === yesterday ? 'is-active' : ''} onClick={() => setDate(yesterday)}>昨天</button>
              </div>
            </div>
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
                    onClick={() => { setRating((current) => (current === value ? 0 : value)); setConfirmDiscard(false) }}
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
            <div className="checkin-quick-phrases" aria-label="快捷点评短语">
              {QUICK_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  className={note.includes(phrase) ? 'is-active' : ''}
                  aria-pressed={note.includes(phrase)}
                  onClick={() => togglePhrase(phrase)}
                >
                  {phrase}
                </button>
              ))}
            </div>
            <textarea
              id="checkin-note"
              rows={3}
              maxLength={MAX_LOG_NOTE_LENGTH}
              value={note}
              onChange={(event) => { setNote(event.target.value); setConfirmDiscard(false) }}
              placeholder="点上面的短语，或直接写：比如汤汁很鲜甜，下次少放半勺盐…"
            />
            <small className="checkin-form__counter">{note.length}/{MAX_LOG_NOTE_LENGTH}</small>
          </div>

          <DialogFooter className={`confirm-dialog__actions ${editingLog ? 'has-delete' : ''}`}>
            {editingLog && (
              <button type="button" className="button button--quiet checkin-delete-button" onClick={() => setConfirmDelete(true)}>
                <Trash2 aria-hidden="true" />删除记录
              </button>
            )}
            <button type="button" className="button button--quiet" onClick={requestClose}>取消</button>
            <button type="submit" className="button button--primary">{editingLog ? '保存修改' : '保存打卡'}</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

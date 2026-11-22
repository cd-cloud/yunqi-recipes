import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { BookOpen } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { RECIPE_CATEGORIES, type Recipe, type RecipeFormValues } from '@/types/recipe'

interface AddRecipeDialogProps {
  open: boolean
  nextNumber: string
  onOpenChange: (open: boolean) => void
  onSave: (recipe: Recipe) => void
}

const defaultValues: RecipeFormValues = {
  title: '',
  category: '主食面点',
  description: '',
  image: '',
  time: '',
  difficulty: '新手友好',
  ingredients: '',
  steps: '',
  tips: '',
  source: '',
}

function optionalUrl(value: string) {
  if (!value.trim()) return true
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' || '请输入以 http:// 或 https:// 开头的链接'
  } catch {
    return '请输入有效的网页链接，或留空'
  }
}

function lines(value: string) {
  return value.split('\n').map((line) => line.trim()).filter(Boolean)
}

export function AddRecipeDialog({ open, nextNumber, onOpenChange, onSave }: AddRecipeDialogProps) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<RecipeFormValues>({ defaultValues })

  useEffect(() => {
    if (open) reset(defaultValues)
  }, [open, reset])

  const submit = (values: RecipeFormValues) => {
    const recipe: Recipe = {
      id: `recipe-${globalThis.crypto.randomUUID()}`,
      number: nextNumber,
      title: values.title.trim(),
      category: values.category,
      description: values.description.trim(),
      image: values.image.trim() || undefined,
      time: values.time.trim(),
      difficulty: values.difficulty,
      ingredients: lines(values.ingredients),
      steps: lines(values.steps),
      tips: lines(values.tips),
      source: values.source.trim() || undefined,
      sourceLabel: values.source.trim() ? '查看这道菜谱的来源' : undefined,
      createdAt: new Date().toISOString(),
    }
    onSave(recipe)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="add-dialog">
        <DialogHeader className="add-dialog__header">
          <div className="add-dialog__icon"><BookOpen aria-hidden="true" /></div>
          <div>
            <DialogTitle>收藏一道新菜谱</DialogTitle>
            <DialogDescription>厨房档案 · NO. {nextNumber}，把做法和心得一起留下。</DialogDescription>
          </div>
        </DialogHeader>

        <form className="recipe-form" onSubmit={handleSubmit(submit)} noValidate>
          <div className="form-field form-field--full">
            <label htmlFor="recipe-title">菜谱名称 <span>必填</span></label>
            <input id="recipe-title" {...register('title', { required: '请给这道菜谱起一个名字' })} placeholder="例如：外婆的番茄炖牛腩" aria-invalid={!!errors.title} />
            {errors.title && <p className="form-error">{errors.title.message}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="recipe-category">分类</label>
            <select id="recipe-category" {...register('category')}>
              {RECIPE_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="recipe-time">预计用时 <span>必填</span></label>
            <input id="recipe-time" {...register('time', { required: '请填写大约需要的时间' })} placeholder="例如：40 分钟" aria-invalid={!!errors.time} />
            {errors.time && <p className="form-error">{errors.time.message}</p>}
          </div>
          <div className="form-field">
            <label htmlFor="recipe-difficulty">制作难度</label>
            <select id="recipe-difficulty" {...register('difficulty')}>
              <option value="新手友好">新手友好</option>
              <option value="简单易做">简单易做</option>
              <option value="需要练习">需要练习</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="recipe-image">封面图片链接 <span>选填</span></label>
            <input id="recipe-image" type="url" {...register('image', { validate: optionalUrl })} placeholder="https://…" aria-invalid={!!errors.image} />
            {errors.image && <p className="form-error">{errors.image.message}</p>}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="recipe-description">一句话介绍 <span>必填</span></label>
            <textarea id="recipe-description" rows={2} {...register('description', { required: '写一句介绍，之后更容易找到它' })} placeholder="这道菜最吸引你的味道或回忆…" aria-invalid={!!errors.description} />
            {errors.description && <p className="form-error">{errors.description.message}</p>}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="recipe-ingredients">食材清单 <span>每行一种，用“｜”分隔名称和用量</span></label>
            <textarea id="recipe-ingredients" rows={5} {...register('ingredients', { required: '请至少填写一种食材', validate: (value) => lines(value).length > 0 || '请至少填写一种食材' })} placeholder={'中筋面粉｜200 克\n温水｜120 克'} aria-invalid={!!errors.ingredients} />
            {errors.ingredients && <p className="form-error">{errors.ingredients.message}</p>}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="recipe-steps">制作步骤 <span>每行一步，无需编号</span></label>
            <textarea id="recipe-steps" rows={6} {...register('steps', { required: '请至少填写一个制作步骤', validate: (value) => lines(value).length > 0 || '请至少填写一个制作步骤' })} placeholder={'混合所有食材，揉成光滑面团。\n盖好醒发，再整形上锅。'} aria-invalid={!!errors.steps} />
            {errors.steps && <p className="form-error">{errors.steps.message}</p>}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="recipe-tips">厨房心得 <span>选填，每行一条</span></label>
            <textarea id="recipe-tips" rows={3} {...register('tips')} placeholder="容易失败的细节、替换食材的方法…" />
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="recipe-source">来源链接 <span>选填</span></label>
            <input id="recipe-source" type="url" {...register('source', { validate: optionalUrl })} placeholder="原视频或菜谱网页链接" aria-invalid={!!errors.source} />
            {errors.source && <p className="form-error">{errors.source.message}</p>}
          </div>

          <div className="recipe-form__actions">
            <button type="button" className="button button--quiet" onClick={() => onOpenChange(false)}>取消</button>
            <button type="submit" className="button button--primary">保存到我的菜谱</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

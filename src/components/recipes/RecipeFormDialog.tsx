import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { BookOpen, ImagePlus, Pencil, X } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { isSafeHttpUrl, isSafeImageUrl } from '@/lib/backup'
import { compressRecipeImage } from '@/lib/image'
import { RECIPE_CATEGORIES, RECIPE_SUBCATEGORIES, type Recipe, type RecipeFormValues } from '@/types/recipe'

interface RecipeFormDialogProps {
  open: boolean
  recipe?: Recipe
  nextNumber: string
  onOpenChange: (open: boolean) => void
  onSave: (recipe: Recipe) => void
}

const defaultValues: RecipeFormValues = {
  title: '',
  category: '主食面点',
  subcategory: '',
  description: '',
  image: '',
  time: '',
  difficulty: '新手友好',
  ingredients: '',
  steps: '',
  tips: '',
  source: '',
}

function validateImageUrl(value: string) {
  if (!value.trim()) return true
  return isSafeImageUrl(value) || '请输入以 http:// 或 https:// 开头的图片链接，或直接上传本地图片'
}

function validateSourceUrl(value: string) {
  if (!value.trim()) return true
  return isSafeHttpUrl(value) || '请输入以 http:// 或 https:// 开头的网页链接，或留空'
}

function lines(value: string) {
  return value.split('\n').map((line) => line.trim()).filter(Boolean)
}

function toFormValues(recipe: Recipe): RecipeFormValues {
  return {
    title: recipe.title,
    category: recipe.category,
    subcategory: recipe.subcategory ?? '',
    description: recipe.description,
    image: recipe.image ?? '',
    time: recipe.time,
    difficulty: recipe.difficulty,
    ingredients: recipe.ingredients.join('\n'),
    steps: recipe.steps.join('\n'),
    tips: recipe.tips.join('\n'),
    source: recipe.source ?? '',
  }
}

export function RecipeFormDialog({ open, recipe, nextNumber, onOpenChange, onSave }: RecipeFormDialogProps) {
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<RecipeFormValues>({ defaultValues })
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const imageValue = watch('image')
  const categoryValue = watch('category')
  const subcategoryOptions = RECIPE_SUBCATEGORIES[categoryValue]
  const isEditing = Boolean(recipe)
  const isUploadedDataUrl = imageValue.trim().startsWith('data:image/')
  const isBuiltInImage = imageValue.trim().startsWith('./') || imageValue.trim().startsWith('/')

  useEffect(() => {
    if (open) reset(recipe ? toFormValues(recipe) : defaultValues)
  }, [open, recipe, reset])

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setUploading(true)
    try {
      const dataUrl = await compressRecipeImage(file)
      setValue('image', dataUrl, { shouldValidate: true, shouldDirty: true })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '图片处理失败，请换一张试试')
    } finally {
      setUploading(false)
    }
  }

  const submit = (values: RecipeFormValues) => {
    const now = new Date().toISOString()
    const source = values.source.trim() || undefined
    const subcategory = values.subcategory.trim() || undefined
    const saved: Recipe = {
      id: recipe?.id ?? `recipe-${globalThis.crypto.randomUUID()}`,
      number: recipe?.number ?? nextNumber,
      title: values.title.trim(),
      category: values.category,
      subcategory,
      description: values.description.trim(),
      image: values.image.trim() || undefined,
      time: values.time.trim(),
      difficulty: values.difficulty,
      ingredients: lines(values.ingredients),
      steps: lines(values.steps),
      stepImages: recipe?.stepImages,
      tips: lines(values.tips),
      source,
      sourceLabel: source
        ? (recipe && recipe.source === source && recipe.sourceLabel ? recipe.sourceLabel : '查看这道菜谱的来源')
        : undefined,
      createdAt: recipe?.createdAt ?? now,
      updatedAt: recipe ? now : undefined,
      builtIn: recipe?.builtIn,
    }
    onSave(saved)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="add-dialog">
        <DialogHeader className="add-dialog__header">
          <div className="add-dialog__icon">{isEditing ? <Pencil aria-hidden="true" /> : <BookOpen aria-hidden="true" />}</div>
          <div>
            <DialogTitle>{isEditing ? '编辑菜谱' : '收藏一道新菜谱'}</DialogTitle>
            <DialogDescription>
              {isEditing ? `厨房档案 · NO. ${recipe?.number}，把这次下厨的新心得补进去。` : `厨房档案 · NO. ${nextNumber}，把做法和心得一起留下。`}
            </DialogDescription>
          </div>
        </DialogHeader>

        <form className="recipe-form" onSubmit={handleSubmit(submit)} noValidate>
          <div className="form-field form-field--full">
            <label htmlFor="recipe-title">菜谱名称 <span>必填</span></label>
            <input id="recipe-title" {...register('title', { required: '请给这道菜谱起一个名字' })} placeholder="例如：外婆的番茄炖牛腩" aria-invalid={!!errors.title} />
            {errors.title && <p className="form-error">{errors.title.message}</p>}
          </div>

          <div className={`form-row-3 form-field--full ${subcategoryOptions ? 'has-4-cols' : ''}`}>
            <div className="form-field">
              <label htmlFor="recipe-category">分类</label>
              <select
                id="recipe-category"
                {...register('category')}
                onChange={(event) => {
                  setValue('category', event.target.value as RecipeFormValues['category'], { shouldDirty: true })
                  setValue('subcategory', '')
                }}
              >
                {RECIPE_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </div>
            {subcategoryOptions && (
              <div className="form-field">
                <label htmlFor="recipe-subcategory">子分类</label>
                <select id="recipe-subcategory" {...register('subcategory')}>
                  <option value="">未指定</option>
                  {subcategoryOptions.map((sub) => <option key={sub} value={sub}>{sub}</option>)}
                </select>
              </div>
            )}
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
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="recipe-image">封面图片 <span>选填，支持网络链接或上传本地图片</span></label>
            <input ref={fileInputRef} type="file" accept="image/*" className="sr-only" onChange={handleFileChange} aria-label="选择本地封面图片" />
            {isUploadedDataUrl ? (
              <div className="image-uploaded-bar">
                <span>已上传本地压缩封面</span>
                <div className="image-uploaded-bar__actions">
                  <button type="button" className="button button--quiet image-upload-button" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                    <ImagePlus aria-hidden="true" /><span>{uploading ? '处理中…' : '更换图片'}</span>
                  </button>
                  <button type="button" className="button button--quiet image-upload-button" onClick={() => setValue('image', '', { shouldValidate: true })}>
                    <X aria-hidden="true" /><span>改填链接</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="image-input-row">
                <input
                  id="recipe-image"
                  type="text"
                  {...register('image', { validate: validateImageUrl })}
                  placeholder={isBuiltInImage ? '当前使用内置封面图' : 'https://…'}
                  aria-invalid={!!errors.image}
                />
                <button type="button" className="button button--quiet image-upload-button" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                  <ImagePlus aria-hidden="true" /><span>{uploading ? '处理中…' : '本地图片'}</span>
                </button>
              </div>
            )}
            {errors.image && <p className="form-error">{errors.image.message}</p>}
            {imageValue.trim() && !errors.image && (
              <div className="image-preview">
                <img src={imageValue} alt="封面预览" />
                <button type="button" className="image-preview__remove" onClick={() => setValue('image', '', { shouldValidate: true })} aria-label="移除封面图片">
                  <X aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="recipe-description">一句话介绍 <span>必填</span></label>
            <textarea id="recipe-description" rows={2} {...register('description', { required: '写一句介绍，之后更容易找到它' })} placeholder="这道菜最吸引你的味道或回忆…" aria-invalid={!!errors.description} />
            {errors.description && <p className="form-error">{errors.description.message}</p>}
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="recipe-ingredients">食材清单 <span>每行一种，可用 ｜、| 或 ： 分隔名称和用量</span></label>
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
            <input id="recipe-source" type="url" {...register('source', { validate: validateSourceUrl })} placeholder="原视频或菜谱网页链接" aria-invalid={!!errors.source} />
            {errors.source && <p className="form-error">{errors.source.message}</p>}
          </div>

          <div className="recipe-form__actions">
            <button type="button" className="button button--quiet" onClick={() => onOpenChange(false)}>取消</button>
            <button type="submit" className="button button--primary" disabled={uploading}>{isEditing ? '保存修改' : '保存到我的菜谱'}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

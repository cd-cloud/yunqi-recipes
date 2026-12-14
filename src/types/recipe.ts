export const RECIPE_CATEGORIES = [
  '主食面点',
  '家常热菜',
  '清爽凉菜',
  '汤羹',
  '烘焙甜点',
  '酱料调味',
  '饮品其他',
] as const

export type RecipeCategory = (typeof RECIPE_CATEGORIES)[number]

export const RECIPE_SUBCATEGORIES: Partial<Record<RecipeCategory, readonly string[]>> = {
  汤羹: ['高汤', '面汤'],
}

export interface StepImage {
  stepIndex: number
  src: string
  caption?: string
}

export interface Recipe {
  id: string
  number: string
  title: string
  category: RecipeCategory
  subcategory?: string
  description: string
  image?: string
  time: string
  difficulty: '新手友好' | '简单易做' | '需要练习'
  ingredients: string[]
  steps: string[]
  stepImages?: StepImage[]
  tips: string[]
  source?: string
  sourceLabel?: string
  createdAt: string
  updatedAt?: string
  builtIn?: boolean
}

export interface CookingLog {
  id: string
  recipeId: string
  recipeTitle: string
  date: string
  rating?: number
  note: string
  createdAt: string
  updatedAt?: string
}

export interface CookingLogInput {
  date: string
  rating?: number
  note: string
}

export interface RecipeFormValues {
  title: string
  category: RecipeCategory
  subcategory: string
  description: string
  image: string
  time: string
  difficulty: Recipe['difficulty']
  ingredients: string
  steps: string
  tips: string
  source: string
}

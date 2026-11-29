import {
  BookOpenText,
  CakeSlice,
  ChefHat,
  CookingPot,
  CupSoda,
  Flame,
  Salad,
  Soup,
  Wheat,
  type LucideIcon,
} from 'lucide-react'
import { RECIPE_CATEGORIES, type Recipe, type RecipeCategory } from '@/types/recipe'

export type CategoryFilter = '全部菜谱' | RecipeCategory

const categoryIcons: Record<CategoryFilter, LucideIcon> = {
  全部菜谱: BookOpenText,
  主食面点: Wheat,
  家常热菜: CookingPot,
  清爽凉菜: Salad,
  汤羹: Soup,
  烘焙甜点: CakeSlice,
  酱料调味: Flame,
  饮品其他: CupSoda,
}

interface CategorySidebarProps {
  recipes: Recipe[]
  activeCategory: CategoryFilter
  onSelectCategory: (category: CategoryFilter) => void
}

export function CategorySidebar({ recipes, activeCategory, onSelectCategory }: CategorySidebarProps) {
  return (
    <aside className="category-sidebar">
      <div className="category-sidebar__heading"><ChefHat aria-hidden="true" /><h2>厨房分类</h2></div>
      <nav className="category-nav" aria-label="按类别查看菜谱">
        {(['全部菜谱', ...RECIPE_CATEGORIES] as CategoryFilter[]).map((category) => {
          const Icon = categoryIcons[category]
          const count = category === '全部菜谱' ? recipes.length : recipes.filter((recipe) => recipe.category === category).length
          return (
            <button
              type="button"
              key={category}
              className={activeCategory === category ? 'is-active' : ''}
              onClick={() => onSelectCategory(category)}
              aria-pressed={activeCategory === category}
            >
              <Icon aria-hidden="true" /><span>{category}</span><small>{count}</small>
            </button>
          )
        })}
      </nav>
      <p className="category-sidebar__note">把常用的放在手边，<br />把想学的留给下次。</p>
    </aside>
  )
}

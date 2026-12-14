import { useState } from 'react'
import {
  BookOpenText,
  CakeSlice,
  CalendarCheck2,
  ChefHat,
  ChevronDown,
  ChevronRight,
  CookingPot,
  CupSoda,
  Flame,
  Salad,
  Soup,
  Wheat,
  type LucideIcon,
} from 'lucide-react'
import { RECIPE_CATEGORIES, RECIPE_SUBCATEGORIES, type Recipe, type RecipeCategory } from '@/types/recipe'

export type TopCategory = '全部菜谱' | RecipeCategory

export interface CategorySelection {
  category: TopCategory
  subcategory?: string
}

const categoryIcons: Record<TopCategory, LucideIcon> = {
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
  selection: CategorySelection
  checkinCount: number
  checkinsActive: boolean
  onSelect: (selection: CategorySelection) => void
  onShowCheckins: () => void
}

export function CategorySidebar({ recipes, selection, checkinCount, checkinsActive, onSelect, onShowCheckins }: CategorySidebarProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ 汤羹: true })

  const toggleExpand = (category: string) => {
    setExpanded((current) => ({ ...current, [category]: !current[category] }))
  }

  const activeSubcategories = !checkinsActive && selection.category !== '全部菜谱' ? RECIPE_SUBCATEGORIES[selection.category] : undefined

  return (
    <aside className="category-sidebar">
      <div className="category-sidebar__heading"><ChefHat aria-hidden="true" /><h2>厨房分类</h2></div>
      <nav className="category-nav" aria-label="按类别查看菜谱">
        {(['全部菜谱', ...RECIPE_CATEGORIES] as TopCategory[]).map((category) => {
          const Icon = categoryIcons[category]
          const count = category === '全部菜谱' ? recipes.length : recipes.filter((recipe) => recipe.category === category).length
          const subs = category !== '全部菜谱' ? RECIPE_SUBCATEGORIES[category] : undefined
          const isActive = !checkinsActive && selection.category === category && !selection.subcategory
          const isChildActive = !checkinsActive && selection.category === category && Boolean(selection.subcategory)
          const isExpanded = Boolean(subs && (expanded[category] ?? isChildActive))

          return (
            <div key={category} className="category-group">
              <div className={`category-nav__row ${isChildActive ? 'has-active-child' : ''}`}>
                <button
                  type="button"
                  className={isActive ? 'is-active' : ''}
                  onClick={() => {
                    onSelect({ category })
                    if (subs) setExpanded((current) => ({ ...current, [category]: true }))
                  }}
                  aria-pressed={isActive}
                >
                  <Icon aria-hidden="true" /><span>{category}</span><small>{count}</small>
                </button>
                {subs && (
                  <button
                    type="button"
                    className="category-expand-button"
                    onClick={() => toggleExpand(category)}
                    aria-label={isExpanded ? `收起${category}子分类` : `展开${category}子分类`}
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
                  </button>
                )}
              </div>
              {subs && isExpanded && (
                <div className="category-subnav" role="group" aria-label={`${category}子分类`}>
                  {subs.map((sub) => {
                    const subCount = recipes.filter((recipe) => recipe.category === category && recipe.subcategory === sub).length
                    const subActive = selection.category === category && selection.subcategory === sub
                    return (
                      <button
                        type="button"
                        key={sub}
                        className={`category-subnav__item ${subActive ? 'is-active' : ''}`}
                        onClick={() => onSelect({ category, subcategory: sub })}
                        aria-pressed={subActive}
                      >
                        <span>{sub}</span><small>{subCount}</small>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      <div className="checkin-nav">
        <button
          type="button"
          className={`checkin-nav__button ${checkinsActive ? 'is-active' : ''}`}
          onClick={onShowCheckins}
          aria-pressed={checkinsActive}
        >
          <CalendarCheck2 aria-hidden="true" /><span>下厨打卡</span><small>{checkinCount}</small>
        </button>
      </div>

      {activeSubcategories && (
        <nav className="category-subnav-mobile" aria-label={`${selection.category}子分类快捷筛选`}>
          <button
            type="button"
            className={!selection.subcategory ? 'is-active' : ''}
            onClick={() => onSelect({ category: selection.category })}
          >
            全部{selection.category}
          </button>
          {activeSubcategories.map((sub) => (
            <button
              type="button"
              key={sub}
              className={selection.subcategory === sub ? 'is-active' : ''}
              onClick={() => onSelect({ category: selection.category, subcategory: sub })}
            >
              {sub}
            </button>
          ))}
        </nav>
      )}

      <p className="category-sidebar__note">把常用的放在手边，<br />把想学的留给下次。</p>
    </aside>
  )
}

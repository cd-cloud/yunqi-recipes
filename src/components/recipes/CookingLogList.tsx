import { useMemo } from 'react'
import { ArrowUpRight, CalendarCheck2, CookingPot, Pencil, Plus } from 'lucide-react'
import { formatLocalDate, formatLogDateLabel } from '@/lib/checkins'
import type { CookingLog, Recipe } from '@/types/recipe'
import { CheckinStars } from './CheckinStars'

interface CookingLogListProps {
  logs: CookingLog[]
  recipes: Recipe[]
  onOpenRecipe: (id: string) => void
  onAdd: () => void
  onEdit: (log: CookingLog) => void
}

export function CookingLogList({ logs, recipes, onOpenRecipe, onAdd, onEdit }: CookingLogListProps) {
  const recipeById = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes])
  const monthPrefix = formatLocalDate().slice(0, 7)
  const cookedRecipeCount = useMemo(() => new Set(logs.map((log) => log.recipeId)).size, [logs])
  const monthCount = useMemo(() => logs.filter((log) => log.date.startsWith(monthPrefix)).length, [logs, monthPrefix])

  const groupedLogs = useMemo(() => {
    const groups = new Map<string, CookingLog[]>()
    for (const log of logs) {
      const list = groups.get(log.date) ?? []
      list.push(log)
      groups.set(log.date, list)
    }
    return Array.from(groups.entries())
  }, [logs])

  if (logs.length === 0) {
    return (
      <div className="empty-state checkin-empty">
        <CookingPot aria-hidden="true" />
        <h3>还没有打卡记录</h3>
        <p>做完一道菜，记下日期和一句小点评，慢慢攒出你的厨房日记。</p>
        <button type="button" className="button button--primary" onClick={onAdd}>
          <Plus aria-hidden="true" />记第一笔
        </button>
      </div>
    )
  }

  return (
    <div className="checkin-journal">
      <div className="checkin-summary">
        <div className="checkin-summary__stats">
          <span><strong>{logs.length}</strong>次打卡</span>
          <span><strong>{cookedRecipeCount}</strong>道做过的菜</span>
          <span><strong>{monthCount}</strong>次本月下厨</span>
        </div>
        <button type="button" className="button button--primary button--compact" onClick={onAdd}>
          <Plus aria-hidden="true" />记一笔
        </button>
      </div>

      <div className="checkin-timeline">
        {groupedLogs.map(([date, dayLogs]) => (
          <section key={date} className="checkin-day" aria-label={formatLogDateLabel(date)}>
            <h3 className="checkin-day__label"><CalendarCheck2 aria-hidden="true" />{formatLogDateLabel(date)}</h3>
            <ul className="checkin-day__items">
              {dayLogs.map((log) => {
                const recipe = recipeById.get(log.recipeId)
                return (
                  <li key={log.id} className="checkin-card">
                    <div className="checkin-card__top">
                      {recipe ? (
                        <button type="button" className="checkin-card__title" onClick={() => onOpenRecipe(recipe.id)}>
                          <span>{recipe.title}</span>
                          <ArrowUpRight aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="checkin-card__title is-missing">{log.recipeTitle}<small>（菜谱已移除）</small></span>
                      )}
                      <div className="checkin-card__actions">
                        <CheckinStars rating={log.rating} />
                        <button
                          type="button"
                          className="checkin-card__edit"
                          onClick={() => onEdit(log)}
                          aria-label={`编辑${log.recipeTitle}的打卡记录`}
                        >
                          <Pencil aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    {log.note && <p className="checkin-card__note">{log.note}</p>}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

import type { CookingLog } from '@/types/recipe'

export const MAX_LOG_NOTE_LENGTH = 200

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const

export function formatLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isValidLogDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false
  const parsed = new Date(year, month - 1, day)
  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day
}

export function formatLogDateLabel(dateStr: string, todayStr = formatLocalDate()): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const target = new Date(year, month - 1, day)
  const [todayYear, todayMonth, todayDay] = todayStr.split('-').map(Number)
  const today = new Date(todayYear, todayMonth - 1, todayDay)
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86_400_000)
  const weekday = WEEKDAYS[target.getDay()]
  if (diffDays === 0) return `今天 · ${month}月${day}日 ${weekday}`
  if (diffDays === 1) return `昨天 · ${month}月${day}日 ${weekday}`
  if (year === today.getFullYear()) return `${month}月${day}日 ${weekday}`
  return `${year}年${month}月${day}日 ${weekday}`
}

export function normalizeRating(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 5) return undefined
  return value
}

export function normalizeCookingLog(value: unknown): CookingLog | null {
  if (!value || typeof value !== 'object') return null
  const log = value as Record<string, unknown>
  if (typeof log.id !== 'string' || !log.id.trim()) return null
  if (typeof log.recipeId !== 'string' || !log.recipeId.trim()) return null
  if (!isValidLogDate(log.date)) return null

  const note = typeof log.note === 'string' ? log.note.trim().slice(0, MAX_LOG_NOTE_LENGTH) : ''
  const recipeTitle = typeof log.recipeTitle === 'string' && log.recipeTitle.trim() ? log.recipeTitle.trim() : '未命名菜谱'
  const rating = normalizeRating(log.rating)
  const createdAt = typeof log.createdAt === 'string' && log.createdAt ? log.createdAt : `${log.date}T12:00:00.000Z`

  return {
    id: log.id,
    recipeId: log.recipeId,
    recipeTitle,
    date: log.date,
    ...(rating ? { rating } : {}),
    note,
    createdAt,
    ...(typeof log.updatedAt === 'string' && log.updatedAt ? { updatedAt: log.updatedAt } : {}),
  }
}

export function sortCookingLogs(logs: CookingLog[]): CookingLog[] {
  return [...logs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
}

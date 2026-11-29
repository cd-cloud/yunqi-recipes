export interface ParsedIngredient {
  name: string
  amount?: string
}

export function parseIngredient(raw: string): ParsedIngredient {
  const trimmed = raw.trim()
  const pipeIndex = trimmed.search(/[｜|]/)
  if (pipeIndex !== -1) {
    const name = trimmed.slice(0, pipeIndex).trim()
    const amount = trimmed.slice(pipeIndex + 1).trim()
    return amount ? { name, amount } : { name }
  }

  const colonMatch = trimmed.match(/^(.*?)\s*(?:：|(?<!\d):(?!\d))\s*(.+)$/)
  if (colonMatch) {
    return { name: colonMatch[1].trim(), amount: colonMatch[2].trim() }
  }
  return { name: trimmed }
}

function formatScaledNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : String(rounded)
}

export function scaleIngredientAmount(amount: string, scale: number): string {
  if (scale === 1) return amount
  return amount.replace(/\d+(?:\.\d+)?/g, (token) => {
    const parsed = Number.parseFloat(token)
    if (!Number.isFinite(parsed)) return token
    return formatScaledNumber(parsed * scale)
  })
}

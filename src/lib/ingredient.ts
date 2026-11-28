export interface ParsedIngredient {
  name: string
  amount?: string
}

export function parseIngredient(raw: string): ParsedIngredient {
  const match = raw.match(/^(.*?)\s*[｜|：:]\s*(.+)$/)
  if (!match) {
    return { name: raw.trim() }
  }
  return {
    name: match[1].trim(),
    amount: match[2].trim(),
  }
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

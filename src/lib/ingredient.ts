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

export interface StepTextSegment {
  text: string
  scaled: boolean
}

const PROTECTED_STEP_PATTERNS: RegExp[] = [
  /NO\.\s*\d+/gi,
  /\d+\/\d+/g,
  /\d+(?:\.\d+)?(?:\s*[～~—–-]\s*\d+(?:\.\d+)?)?\s*(?:℃|°C|度|分钟|秒(?:钟)?|小时|倍|成|%|％|厘米|cm|毫米|mm)/gi,
  /\d+(?:\.\d+)?\s*[:：]\s*\d+(?:\.\d+)?/g,
  /每[^，。；、]{0,8}?\d+(?:\.\d+)?\s*(?:克|g|千克|kg|斤|毫升|ml)/gi,
]

const SCALABLE_QTY_PATTERN = /\d+(?:\.\d+)?(?:\s*[～~—–-]\s*\d+(?:\.\d+)?)?\s*(?:千克|公斤|克|kg|g|G|毫克|mg|毫升|ml|mL|ML|升|L|大勺|小勺|汤匙|茶匙|汤勺|茶勺|勺|个|颗|粒|片|瓣|根|段|条|只|头|块|节|把|杯|碗|袋|包|罐|瓶|盒|张|朵|份)(?![\d/])/g

type InternalSegmentState = 'plain' | 'locked' | 'scaled'

interface InternalSegment {
  text: string
  state: InternalSegmentState
}

function mergeSegments(segments: InternalSegment[]): InternalSegment[] {
  const merged: InternalSegment[] = []
  for (const segment of segments) {
    if (!segment.text) continue
    const prev = merged[merged.length - 1]
    if (prev && prev.state === segment.state) {
      prev.text += segment.text
    } else {
      merged.push({ ...segment })
    }
  }
  return merged
}

export function scaleStepTextSegments(text: string, scale: number): StepTextSegment[] {
  if (scale === 1) return text ? [{ text, scaled: false }] : []

  let segments: InternalSegment[] = [{ text, state: 'plain' }]

  for (const pattern of PROTECTED_STEP_PATTERNS) {
    const next: InternalSegment[] = []
    for (const segment of segments) {
      if (segment.state !== 'plain') {
        next.push(segment)
        continue
      }
      let last = 0
      for (const match of segment.text.matchAll(pattern)) {
        const index = match.index ?? 0
        if (index > last) next.push({ text: segment.text.slice(last, index), state: 'plain' })
        next.push({ text: match[0], state: 'locked' })
        last = index + match[0].length
      }
      if (last < segment.text.length) next.push({ text: segment.text.slice(last), state: 'plain' })
    }
    segments = mergeSegments(next)
  }

  const result: StepTextSegment[] = []
  for (const segment of mergeSegments(segments)) {
    if (segment.state !== 'plain') {
      result.push({ text: segment.text, scaled: false })
      continue
    }
    let last = 0
    for (const match of segment.text.matchAll(SCALABLE_QTY_PATTERN)) {
      const index = match.index ?? 0
      if (index > last) result.push({ text: segment.text.slice(last, index), scaled: false })
      const scaledText = match[0].replace(/\d+(?:\.\d+)?/g, (num) => formatScaledNumber(Number.parseFloat(num) * scale))
      result.push({ text: scaledText, scaled: true })
      last = index + match[0].length
    }
    if (last < segment.text.length) result.push({ text: segment.text.slice(last), scaled: false })
  }
  return result.filter((segment) => segment.text.length > 0)
}

export function scaleStepText(text: string, scale: number): string {
  return scaleStepTextSegments(text, scale).map((segment) => segment.text).join('')
}

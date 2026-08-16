import type { Nutrition } from './types'

export const NUTRIENT_KEYS = [
  'calories',
  'protein',
  'carbs',
  'fat',
  'fiber',
  'sugar',
  'sodium',
] as const

export const NUTRIENT_LABELS: Record<keyof Nutrition, string> = {
  calories: 'Calories',
  protein: 'Protein',
  carbs: 'Carbs',
  fat: 'Fat',
  fiber: 'Fiber',
  sugar: 'Sugar',
  sodium: 'Sodium',
}

export const NUTRIENT_UNITS: Record<keyof Nutrition, string> = {
  calories: 'cal',
  protein: 'g',
  carbs: 'g',
  fat: 'g',
  fiber: 'g',
  sugar: 'g',
  sodium: 'mg',
}

export function emptyNutrition(): Nutrition {
  return {
    calories: 0,
    protein: 0,
    carbs: null,
    fat: null,
    fiber: null,
    sugar: null,
    sodium: null,
  }
}

/** Round to one decimal, dropping a trailing ".0". */
export function round1(n: number): number {
  return Math.round(n * 10) / 10
}

export function scale(n: Nutrition, servings: number): Nutrition {
  const mul = (v: number | null) => (v === null ? null : round1(v * servings))
  return {
    calories: Math.round(n.calories * servings),
    protein: round1(n.protein * servings),
    carbs: mul(n.carbs),
    fat: mul(n.fat),
    fiber: mul(n.fiber),
    sugar: mul(n.sugar),
    sodium: mul(n.sodium),
  }
}

/** Sum entries. A nutrient stays null only if no entry reported it. */
export function sum(items: Nutrition[]): Nutrition {
  const out = emptyNutrition()
  for (const item of items) {
    for (const key of NUTRIENT_KEYS) {
      const v = item[key]
      if (v === null) continue
      out[key] = (out[key] ?? 0) + v
    }
  }
  for (const key of NUTRIENT_KEYS) {
    const v = out[key]
    if (v !== null) out[key] = key === 'calories' ? Math.round(v) : round1(v)
  }
  return out
}

export function formatAmount(value: number | null, key: keyof Nutrition): string {
  if (value === null) return '—'
  return `${round1(value)}${NUTRIENT_UNITS[key] === 'cal' ? '' : NUTRIENT_UNITS[key]}`
}

/** 0.5 -> "½", 1.5 -> "1½", 2 -> "2" for compact serving display. */
export function formatServings(servings: number): string {
  const whole = Math.floor(servings)
  const frac = round1(servings - whole)
  if (frac === 0.5) return whole === 0 ? '½' : `${whole}½`
  return String(round1(servings))
}

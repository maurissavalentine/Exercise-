import { describe, expect, it } from 'vitest'
import { emptyNutrition, formatServings, scale, sum } from './nutrition'
import type { Nutrition } from './types'

const SLICE: Nutrition = {
  calories: 110,
  protein: 5,
  carbs: 22,
  fat: 1.5,
  fiber: 5,
  sugar: 5,
  sodium: 170,
}

describe('scale', () => {
  it('multiplies every reported nutrient', () => {
    expect(scale(SLICE, 2)).toEqual({
      calories: 220,
      protein: 10,
      carbs: 44,
      fat: 3,
      fiber: 10,
      sugar: 10,
      sodium: 340,
    })
  })

  it('handles half servings and rounds sensibly', () => {
    const half = scale(SLICE, 0.5)
    expect(half.calories).toBe(55)
    expect(half.fat).toBe(0.8)
  })

  it('keeps unknown nutrients unknown', () => {
    const partial = { ...emptyNutrition(), calories: 100, protein: 3 }
    expect(scale(partial, 3).carbs).toBeNull()
  })
})

describe('sum', () => {
  it('adds a day of entries', () => {
    const total = sum([scale(SLICE, 2), { ...emptyNutrition(), calories: 140, protein: 20 }])
    expect(total.calories).toBe(360)
    expect(total.protein).toBe(30)
  })

  it('is zero for an empty day', () => {
    expect(sum([]).calories).toBe(0)
  })

  it('does not invent a nutrient nobody reported', () => {
    expect(sum([{ ...emptyNutrition(), calories: 50, protein: 1 }]).sodium).toBeNull()
  })

  it('avoids floating point noise', () => {
    const bite = { ...emptyNutrition(), calories: 10, protein: 0.1 }
    expect(sum([bite, bite, bite]).protein).toBe(0.3)
  })
})

describe('formatServings', () => {
  it.each([
    [1, '1'],
    [0.5, '½'],
    [1.5, '1½'],
    [2, '2'],
    [1.25, '1.3'],
  ])('formats %s', (input, expected) => {
    expect(formatServings(input)).toBe(expected)
  })
})

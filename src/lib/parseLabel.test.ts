import { describe, expect, it } from 'vitest'
import { extractServingUnit, guessProductName, parseLabel } from './parseLabel'

/** A clean read of a typical US Nutrition Facts panel. */
const BREAD_LABEL = `
Dave's Killer Bread
21 Whole Grains and Seeds

Nutrition Facts
About 20 servings per container
Serving size 1 slice (45g)

Amount per serving
Calories 110

Total Fat 1.5g
Sodium 170mg
Total Carbohydrate 22g
Dietary Fiber 5g
Total Sugars 5g
Protein 5g
`

/** The same panel as OCR usually mangles it: wrapped values, O for 0, l for 1. */
const NOISY_LABEL = `
Nutrition Facts
Serving size    1 scoop (31g)
Amount Per Serving
Calories
l2O
Total Fat 1g
Sodium 5Omg
Total Carbohydrate 3g
Protein
24g
`

describe('parseLabel', () => {
  it('reads a clean nutrition panel', () => {
    const result = parseLabel(BREAD_LABEL)
    expect(result.nutrition.calories).toBe(110)
    expect(result.nutrition.protein).toBe(5)
    expect(result.nutrition.carbs).toBe(22)
    expect(result.nutrition.fat).toBe(1.5)
    expect(result.nutrition.fiber).toBe(5)
    expect(result.nutrition.sodium).toBe(170)
    expect(result.servingSize).toBe('1 slice (45g)')
    expect(result.servingUnit).toBe('slice')
    expect(result.servingsPerContainer).toBe(20)
    expect(result.found).toContain('calories')
    expect(result.found).toContain('protein')
  })

  it('recovers values OCR wrapped onto the next line', () => {
    const result = parseLabel(NOISY_LABEL)
    expect(result.nutrition.calories).toBe(120)
    expect(result.nutrition.protein).toBe(24)
    expect(result.servingUnit).toBe('scoop')
  })

  it('repairs letters OCR mistook for digits', () => {
    expect(parseLabel(NOISY_LABEL).nutrition.sodium).toBe(50)
  })

  it('reads calories printed above the word', () => {
    const result = parseLabel('Amount per serving\n230\nCalories\nProtein 9g')
    expect(result.nutrition.calories).toBe(230)
  })

  it('reports nothing found rather than guessing on unreadable text', () => {
    const result = parseLabel('~~~ ### ???')
    expect(result.found).toEqual([])
    expect(result.nutrition.calories).toBe(0)
    expect(result.nutrition.carbs).toBeNull()
  })

  it('handles decimals written with a comma', () => {
    expect(parseLabel('Total Fat 2,5g').nutrition.fat).toBe(2.5)
  })

  it('does not read saturated fat as total fat', () => {
    const result = parseLabel('Fat 9g\n  Saturated Fat 3g\n  Trans Fat 0g')
    expect(result.nutrition.fat).toBe(9)
  })

  it('does not read added sugars as total sugars', () => {
    const result = parseLabel('Total Sugars 12g\n  Includes 8g Added Sugars')
    expect(result.nutrition.sugar).toBe(12)
  })

  it('takes the sugar row when the panel omits the word "total"', () => {
    expect(parseLabel('Sugars 7g\nProtein 3g').nutrition.sugar).toBe(7)
  })

  it('does not let a missing value steal the next row', () => {
    // Protein has no number of its own here; 22 belongs to carbohydrate.
    const result = parseLabel('Protein\nTotal Carbohydrate 22g')
    expect(result.nutrition.protein).toBe(0)
    expect(result.nutrition.carbs).toBe(22)
  })

  it('reads servings per container printed before the words', () => {
    expect(parseLabel('About 8 servings per container').servingsPerContainer).toBe(8)
  })
})

describe('extractServingUnit', () => {
  it.each([
    ['1 slice (45g)', 'slice'],
    ['2 cookies (30g)', 'cookie'],
    ['1 bar', 'bar'],
    ['3/4 cup (55g)', 'cup'],
    ['240ml', 'serving'],
  ])('reads the unit from %s', (input, expected) => {
    expect(extractServingUnit(input)).toBe(expected)
  })
})

describe('guessProductName', () => {
  it('picks the brand line over panel jargon', () => {
    expect(guessProductName(BREAD_LABEL)).toBe('21 Whole Grains and Seeds')
  })

  it('returns empty when there is nothing but a panel', () => {
    expect(guessProductName('Nutrition Facts\nCalories 100\nProtein 2g')).toBe('')
  })
})

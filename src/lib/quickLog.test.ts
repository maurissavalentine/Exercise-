import { describe, expect, it } from 'vitest'
import { gramsPerServing, matchProducts, normalizeText, parseQuickLog } from './quickLog'
import type { Product } from './types'

function product(overrides: Partial<Product> & { name: string }): Product {
  return {
    id: overrides.name,
    brand: '',
    aliases: [],
    servingSize: '1 slice (45g)',
    servingUnit: 'slice',
    servingsPerContainer: 20,
    perServing: {
      calories: 110,
      protein: 5,
      carbs: 22,
      fat: 1.5,
      fiber: 5,
      sugar: 5,
      sodium: 170,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    lastUsedAt: null,
    timesLogged: 0,
    ...overrides,
  }
}

const BREAD = product({ name: "Dave's Killer Bread — 21 Whole Grains", brand: "Dave's Killer Bread" })
const YOGURT = product({
  name: 'Chobani Greek Yogurt',
  servingSize: '1 container (150g)',
  servingUnit: 'container',
  perServing: { calories: 140, protein: 20, carbs: 8, fat: 0, fiber: 0, sugar: 6, sodium: 60 },
})
const OATS = product({ name: 'Quaker Old Fashioned Oats', servingSize: '1/2 cup (40g)', servingUnit: 'cup' })
const PRODUCTS = [BREAD, YOGURT, OATS]

describe('parseQuickLog', () => {
  it('handles the headline case', () => {
    const result = parseQuickLog("I just ate a piece of Dave's bread", PRODUCTS)
    expect(result.best?.product.id).toBe(BREAD.id)
    expect(result.servings).toBe(1)
    expect(result.ambiguous).toBe(false)
  })

  it.each([
    ["I had two slices of Dave's bread", 2],
    ["ate 3 pieces of dave's bread", 3],
    ['log a half slice of daves bread', 0.5],
    ['½ slice of daves bread', 0.5],
    ["I just ate dave's bread", 1],
    ['half a slice of daves bread', 0.5],
    ['one and a half slices of daves bread', 1.5],
  ])('reads the quantity in %s', (phrase, servings) => {
    const result = parseQuickLog(phrase, PRODUCTS)
    expect(result.best?.product.id).toBe(BREAD.id)
    expect(result.servings).toBe(servings)
  })

  it('ignores trailing meal context', () => {
    const result = parseQuickLog('I had a container of chobani for breakfast', PRODUCTS)
    expect(result.best?.product.id).toBe(YOGURT.id)
    expect(result.servings).toBe(1)
  })

  it('converts a gram amount using the serving weight', () => {
    const result = parseQuickLog('I ate 90g of daves bread', PRODUCTS)
    expect(result.best?.product.id).toBe(BREAD.id)
    expect(result.servings).toBe(2)
  })

  it('matches a user-defined alias', () => {
    const withAlias = [product({ name: 'Optimum Nutrition Gold Standard', aliases: ['protein shake'] })]
    const result = parseQuickLog('I just had a protein shake', withAlias)
    expect(result.best?.product.name).toBe('Optimum Nutrition Gold Standard')
  })

  it('returns no match for an unknown food', () => {
    const result = parseQuickLog('I ate a bowl of pho', PRODUCTS)
    expect(result.best).toBeNull()
    expect(result.query).toContain('pho')
  })

  it('flags near-ties instead of picking one', () => {
    const twins = [product({ name: 'Clif Bar Chocolate Chip' }), product({ name: 'Clif Bar Peanut Butter' })]
    const result = parseQuickLog('I ate a clif bar', twins)
    expect(result.ambiguous).toBe(true)
    expect(result.matches).toHaveLength(2)
  })

  it('picks the specific flavour when the phrase names it', () => {
    const twins = [product({ name: 'Clif Bar Chocolate Chip' }), product({ name: 'Clif Bar Peanut Butter' })]
    const result = parseQuickLog('I ate a peanut butter clif bar', twins)
    expect(result.best?.product.name).toBe('Clif Bar Peanut Butter')
    expect(result.ambiguous).toBe(false)
  })

  it('breaks true ties by what is logged most often', () => {
    const a = product({ name: 'Greek Yogurt Plain', timesLogged: 9 })
    const b = product({ name: 'Greek Yogurt Plain', id: 'b' })
    const result = parseQuickLog('greek yogurt plain', [b, a])
    expect(result.best?.product.timesLogged).toBe(9)
  })

  it('ignores an empty phrase', () => {
    expect(parseQuickLog('   ', PRODUCTS).matches).toEqual([])
  })
})

describe('matchProducts', () => {
  it('prefers the fuller name over a generic word', () => {
    const generic = product({ name: 'Bread' })
    const matches = matchProducts('daves bread', [generic, BREAD])
    expect(matches[0].product.id).toBe(BREAD.id)
  })

  it('tolerates a missing apostrophe and casing', () => {
    expect(matchProducts("DAVE'S BREAD", PRODUCTS)[0].product.id).toBe(BREAD.id)
  })

  it('does not match unrelated words', () => {
    expect(matchProducts('sushi', PRODUCTS)).toEqual([])
  })
})

describe('helpers', () => {
  it('normalizes punctuation and case', () => {
    expect(normalizeText("Dave’s  KILLER Bread!")).toBe('daves killer bread')
  })

  it.each([
    ['1 slice (45g)', 45],
    ['1/2 cup (40 g)', 40],
    ['1 bar', null],
  ])('reads grams from %s', (input, expected) => {
    expect(gramsPerServing(input)).toBe(expected)
  })
})

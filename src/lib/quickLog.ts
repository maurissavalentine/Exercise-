import type { Product } from './types'

export interface ProductMatch {
  product: Product
  score: number
}

export interface QuickLogParse {
  /** Number of servings the phrase implies. */
  servings: number
  /** How the quantity was determined, for the confirmation line. */
  quantityNote: string
  /** The product phrase left after stripping verbs and quantities. */
  query: string
  matches: ProductMatch[]
  best: ProductMatch | null
  /** True when the top two candidates are too close to auto-pick. */
  ambiguous: boolean
}

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  couple: 2,
  half: 0.5,
  quarter: 0.25,
}

const FRACTIONS: Record<string, number> = {
  '½': 0.5,
  '⅓': 1 / 3,
  '¼': 0.25,
  '¾': 0.75,
  '1/2': 0.5,
  '1/3': 1 / 3,
  '1/4': 0.25,
  '3/4': 0.75,
}

/** Words that carry no meaning at the start of a log phrase. */
const LEADING_FILLER = new Set([
  'i',
  'ive',
  'just',
  'ate',
  'eat',
  'eaten',
  'eating',
  'had',
  'have',
  'having',
  'drank',
  'drink',
  'drinking',
  'consumed',
  'log',
  'logged',
  'logging',
  'add',
  'added',
  'record',
  'please',
  'me',
  'my',
  'today',
  'also',
  'then',
  'another',
  'some',
])

/** Trailing phrases like "for breakfast" or "this morning". */
const TRAILING_FILLER =
  /\b(for|at|this|earlier|around)?\s*(breakfast|lunch|dinner|brunch|a snack|snack|dessert|today|tonight|this morning|this afternoon|this evening|just now|earlier|before|after)\b\s*$/i

/** Countable nouns that each stand for one serving of a packaged food. */
const UNIT_NOUNS = new Set([
  'serving',
  'servings',
  'slice',
  'slices',
  'piece',
  'pieces',
  'scoop',
  'scoops',
  'bar',
  'bars',
  'cup',
  'cups',
  'bottle',
  'bottles',
  'can',
  'cans',
  'packet',
  'packets',
  'pack',
  'packs',
  'container',
  'containers',
  'cookie',
  'cookies',
  'cracker',
  'crackers',
  'egg',
  'eggs',
  'bagel',
  'bagels',
  'muffin',
  'muffins',
  'bun',
  'buns',
  'roll',
  'rolls',
  'stick',
  'sticks',
  'patty',
  'patties',
  'wrap',
  'wraps',
  'tortilla',
  'tortillas',
  'pouch',
  'pouches',
  'bag',
  'bags',
  'handful',
  'handfuls',
  'tbsp',
  'tablespoon',
  'tablespoons',
  'tsp',
  'teaspoon',
  'teaspoons',
  'square',
  'squares',
  'link',
  'links',
  'box',
  'boxes',
])

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/'/g, '')
    .replace(/[^a-z0-9./½⅓¼¾ ]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function tokenize(input: string): string[] {
  return normalizeText(input).split(' ').filter(Boolean)
}

/** Grams named in a serving size like "1 slice (45g)". */
export function gramsPerServing(servingSize: string): number | null {
  const match = servingSize.match(/(\d+(?:\.\d+)?)\s*g\b/i)
  if (!match) return null
  const grams = Number(match[1])
  return grams > 0 ? grams : null
}

interface Quantity {
  value: number
  unit: string | null
  grams: number | null
  rest: string[]
}

function readQuantity(tokens: string[]): Quantity {
  let index = 0
  let value: number | null = null
  let grams: number | null = null
  let unit: string | null = null
  /** True while the only quantity seen is the article in "a slice", so that
   *  "a half slice" reads as ½ rather than 1½. */
  let articleOnly = false

  // "a", "two", "1.5", "1/2", "½" — possibly "one and a half".
  while (index < tokens.length) {
    const token = tokens[index]
    const gramMatch = token.match(/^(\d+(?:\.\d+)?)g$/)
    if (gramMatch) {
      grams = Number(gramMatch[1])
      index += 1
      break
    }
    if (token in FRACTIONS) {
      value = (articleOnly ? 0 : (value ?? 0)) + FRACTIONS[token]
      articleOnly = false
      index += 1
      continue
    }
    if (/^\d+(?:\.\d+)?$/.test(token)) {
      // "100 g of oats"
      if (tokens[index + 1] === 'g' || tokens[index + 1] === 'grams' || tokens[index + 1] === 'gram') {
        grams = Number(token)
        index += 2
        break
      }
      value = (value ?? 0) + Number(token)
      index += 1
      continue
    }
    if (token in NUMBER_WORDS) {
      // "a" only counts as a quantity when something follows it.
      if (token === 'a' && index === tokens.length - 1) break
      // An article after a number is grammar, not a count: "half a bagel" and
      // "one and a half slices" both keep the number already read.
      if ((token === 'a' || token === 'an') && value !== null) {
        index += 1
        continue
      }
      value = (articleOnly ? 0 : (value ?? 0)) + NUMBER_WORDS[token]
      articleOnly = token === 'a' || token === 'an'
      index += 1
      continue
    }
    if (token === 'and' && value !== null && (tokens[index + 1] ?? '') in NUMBER_WORDS) {
      index += 1
      continue
    }
    break
  }

  if (index < tokens.length && UNIT_NOUNS.has(tokens[index])) {
    unit = tokens[index]
    index += 1
    if (value === null) value = 1
  }

  // Drop the connector in "two slices of bread" / "a bowl of oats".
  if (tokens[index] === 'of') index += 1
  if (tokens[index] === 'the') index += 1

  return { value: value ?? 1, unit, grams, rest: tokens.slice(index) }
}

function stripLeadingFiller(tokens: string[]): string[] {
  let index = 0
  while (index < tokens.length && LEADING_FILLER.has(tokens[index])) {
    // "a" / "an" are quantities, not filler, and are handled downstream.
    index += 1
  }
  return tokens.slice(index)
}

/** Token-level score in [0,1] for how well a query names a candidate string. */
function scoreCandidate(queryTokens: string[], candidate: string): number {
  const candidateTokens = tokenize(candidate)
  if (candidateTokens.length === 0 || queryTokens.length === 0) return 0

  const candidateText = candidateTokens.join(' ')
  const queryText = queryTokens.join(' ')
  if (candidateText === queryText) return 1

  let matched = 0
  for (const token of queryTokens) {
    const hit = candidateTokens.some(
      (c) => c === token || (token.length >= 4 && (c.startsWith(token) || token.startsWith(c))),
    )
    if (hit) matched += 1
  }
  const coverage = matched / queryTokens.length
  if (coverage === 0) return 0

  // Reward covering the candidate too, so "bread" does not beat "daves bread"
  // for the query "daves bread".
  const density = matched / candidateTokens.length
  let score = 0.7 * coverage + 0.3 * density

  if (candidateText.includes(queryText)) score = Math.max(score, 0.85)
  return Math.min(score, 0.99)
}

export function matchProducts(query: string, products: Product[]): ProductMatch[] {
  const queryTokens = tokenize(query)
  if (queryTokens.length === 0) return []

  const scored = products.map((product) => {
    const candidates = [product.name, `${product.brand} ${product.name}`, ...product.aliases]
    const score = Math.max(...candidates.map((c) => scoreCandidate(queryTokens, c)))
    return { product, score }
  })

  return scored
    .filter((m) => m.score >= 0.45)
    .sort((a, b) => {
      if (Math.abs(b.score - a.score) > 0.001) return b.score - a.score
      if (b.product.timesLogged !== a.product.timesLogged) {
        return b.product.timesLogged - a.product.timesLogged
      }
      return (b.product.lastUsedAt ?? '').localeCompare(a.product.lastUsedAt ?? '')
    })
}

/**
 * Turn a sentence like "I just ate a piece of Dave's bread" into a servings
 * count plus the products it might refer to.
 */
export function parseQuickLog(input: string, products: Product[]): QuickLogParse {
  const cleaned = normalizeText(input).replace(TRAILING_FILLER, '').trim()
  const tokens = stripLeadingFiller(tokenize(cleaned))
  const quantity = readQuantity(tokens)
  const query = quantity.rest.join(' ')

  const matches = matchProducts(query, products)
  const best = matches[0] ?? null

  let servings = quantity.value
  let quantityNote =
    quantity.unit && quantity.unit !== 'serving' && quantity.unit !== 'servings'
      ? `${quantity.value} ${quantity.unit}`
      : `${quantity.value} serving${quantity.value === 1 ? '' : 's'}`

  if (quantity.grams !== null && best) {
    const perServing = gramsPerServing(best.product.servingSize)
    if (perServing) {
      servings = Math.round((quantity.grams / perServing) * 100) / 100
      quantityNote = `${quantity.grams}g ÷ ${perServing}g per serving`
    } else {
      quantityNote = `${quantity.grams}g (no gram weight on file — logged as 1 serving)`
    }
  }

  const ambiguous =
    matches.length > 1 && matches[0].score - matches[1].score < 0.08 && matches[0].score < 0.95

  return { servings, quantityNote, query, matches, best, ambiguous }
}

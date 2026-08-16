import { emptyNutrition } from './nutrition'
import type { Nutrition } from './types'

export interface ParsedLabel {
  nutrition: Nutrition
  servingSize: string
  servingUnit: string
  servingsPerContainer: number | null
  /** Field names we actually found on the label, for UI confidence hints. */
  found: string[]
}

/**
 * OCR reads label glyphs imperfectly. Inside a number we can safely undo the
 * handful of letter/digit confusions Tesseract makes; we never touch words.
 */
const DIGIT_FIXES: Record<string, string> = {
  O: '0',
  o: '0',
  D: '0',
  Q: '0',
  l: '1',
  I: '1',
  i: '1',
  '|': '1',
  Z: '2',
  S: '5',
  s: '5',
  B: '8',
  g: '9',
}

function normalize(raw: string): string {
  return raw
    .replace(/ /g, ' ')
    .replace(/[·•∙]/g, ' ')
    .replace(/[，]/g, ',')
    .replace(/[ \t]+/g, ' ')
    .replace(/\r\n?/g, '\n')
}

/** Repair a token that should be numeric, e.g. "l5O" -> "150". */
function repairNumber(token: string): number | null {
  const fixed = token
    .split('')
    .map((ch) => (/[0-9.]/.test(ch) ? ch : (DIGIT_FIXES[ch] ?? ch)))
    .join('')
  const match = fixed.match(/\d+(?:\.\d+)?/)
  if (!match) return null
  const value = Number(match[0])
  return Number.isFinite(value) ? value : null
}

/** Digits plus the letters OCR most often substitutes for them. */
const VALUE = '[0-9OoDQlIi|Z]'
/** Filler allowed between a label and its number: spaces, dots, dashes — never
 *  letters or digits, so a miss never steals the next row's value. */
const GAP = '[^0-9A-Za-z\\n]'

/**
 * Find the number that belongs to a label. Nutrition panels put the value to
 * the right of the name, but OCR often wraps it onto the next line, so one
 * newline is allowed between the two.
 */
function findValue(text: string, label: RegExp, unit?: 'g' | 'mg'): number | null {
  const unitPart = unit ? `${GAP}{0,3}(?:${unit}|${unit === 'g' ? '9' : 'm9'})\\b` : ''
  const pattern = new RegExp(
    `(?:${label.source})${GAP}{0,24}\\n?${GAP}{0,12}(${VALUE}+(?:[.,][0-9]+)?)${unitPart}`,
    'i',
  )
  const match = text.match(pattern)
  if (!match) return null
  return repairNumber(match[1].replace(',', '.'))
}

/** Same, for panels that print the number before the words ("20 servings per
 *  container", or a big calorie figure sitting above its caption). */
function findValueBefore(text: string, label: RegExp, maxDigits = 4): number | null {
  const pattern = new RegExp(`(${VALUE}{1,${maxDigits}}(?:[.,][0-9]+)?)\\s*\\n?\\s*(?:${label.source})`, 'i')
  const match = text.match(pattern)
  if (!match) return null
  return repairNumber(match[1].replace(',', '.'))
}

const SERVING_NOUNS = [
  'slice',
  'piece',
  'scoop',
  'bar',
  'cup',
  'bottle',
  'can',
  'packet',
  'pack',
  'container',
  'cookie',
  'cracker',
  'chip',
  'egg',
  'tbsp',
  'tablespoon',
  'tsp',
  'teaspoon',
  'oz',
  'bag',
  'pouch',
  'stick',
  'patty',
  'link',
  'wrap',
  'tortilla',
  'bagel',
  'muffin',
  'roll',
  'bun',
]

/** Pull the singular noun that names one serving out of "1 slice (45g)". */
export function extractServingUnit(servingSize: string): string {
  const lower = servingSize.toLowerCase()
  for (const noun of SERVING_NOUNS) {
    if (new RegExp(`\\b${noun}e?s?\\b`).test(lower)) return noun
  }
  return 'serving'
}

function extractServingSize(text: string): string {
  const match = text.match(/serving\s*size\s*:?\s*([^\n]{1,48})/i)
  if (!match) return ''
  return match[1]
    .replace(/\s*servings?\s*per.*$/i, '')
    .replace(/[|_]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

/**
 * Calories sit alone in a big font, so they are usually on their own line and
 * frequently OCR'd before or after the word "Calories".
 */
function extractCalories(text: string): number | null {
  const labelled = findValue(text, /calories/)
  if (labelled !== null && labelled <= 2000) return labelled

  // "230 / Calories" — the big figure is printed above or left of the word.
  const before = findValueBefore(text, /calories/)
  if (before !== null && before <= 2000) return before

  return labelled
}

/** "Total Fat" wins; a bare "Fat" is only trusted on a line that is not the
 *  saturated/trans breakdown underneath it. */
function extractFat(text: string): number | null {
  const total = findValue(text, /total\s*fat/, 'g')
  if (total !== null) return total

  const plainLines = text
    .split('\n')
    .filter((line) => !/saturated|trans|unsaturated/i.test(line))
    .join('\n')
  return findValue(plainLines, /\bfat\b/, 'g')
}

/** Same idea for sugars: the panel's "Includes Xg Added Sugars" row must not
 *  be mistaken for total sugars. */
function extractSugar(text: string): number | null {
  const total = findValue(text, /total\s*sugars?/, 'g')
  if (total !== null) return total

  const plainLines = text
    .split('\n')
    .filter((line) => !/added|includes/i.test(line))
    .join('\n')
  return findValue(plainLines, /\bsugars?\b/, 'g')
}

/**
 * Parse raw OCR text from a Nutrition Facts panel. Everything is best effort:
 * whatever we cannot read comes back as 0/null for the user to correct.
 */
export function parseLabel(raw: string): ParsedLabel {
  const text = normalize(raw)
  const nutrition = emptyNutrition()
  const found: string[] = []

  const calories = extractCalories(text)
  if (calories !== null) {
    nutrition.calories = calories
    found.push('calories')
  }

  const protein = findValue(text, /protein/, 'g')
  if (protein !== null) {
    nutrition.protein = protein
    found.push('protein')
  }

  const carbs = findValue(text, /total\s*carb\w*|carbohydrates?/, 'g')
  if (carbs !== null) {
    nutrition.carbs = carbs
    found.push('carbs')
  }

  const fat = extractFat(text)
  if (fat !== null) {
    nutrition.fat = fat
    found.push('fat')
  }

  const fiber = findValue(text, /dietary\s*fib\w*|fib(?:er|re)/, 'g')
  if (fiber !== null) {
    nutrition.fiber = fiber
    found.push('fiber')
  }

  const sugar = extractSugar(text)
  if (sugar !== null) {
    nutrition.sugar = sugar
    found.push('sugar')
  }

  const sodium = findValue(text, /sodium/, 'mg')
  if (sodium !== null) {
    nutrition.sodium = sodium
    found.push('sodium')
  }

  const servingSize = extractServingSize(text)
  const containerLabel = /servings?\s*per\s*(?:container|package|pack)/
  const perContainer =
    findValue(text, containerLabel) ?? findValueBefore(text, containerLabel, 3)

  return {
    nutrition,
    servingSize,
    servingUnit: extractServingUnit(servingSize),
    servingsPerContainer: perContainer,
    found,
  }
}

/**
 * Guess a product name from the non-panel text on the package. The largest
 * run of letters that is not nutrition jargon is usually the brand line.
 */
export function guessProductName(raw: string): string {
  const junk =
    /nutrition|facts|serving|calories|amount|daily value|total|protein|sodium|carb|sugar|fat|cholesterol|vitamin|calcium|iron|potassium|ingredients|contains|per container|%|\bg\b|\bmg\b/i
  const candidates = normalize(raw)
    .split('\n')
    .map((line) => line.replace(/[^A-Za-z0-9'&\- ]/g, ' ').replace(/\s{2,}/g, ' ').trim())
    .filter((line) => line.length >= 4 && line.length <= 40)
    .filter((line) => !junk.test(line))
    .filter((line) => /[A-Za-z]{3}/.test(line))

  if (candidates.length === 0) return ''
  candidates.sort((a, b) => b.length - a.length)
  return candidates[0]
}

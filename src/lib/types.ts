/** Nutrition facts for a single serving. `null` means "not on the label". */
export interface Nutrition {
  calories: number
  protein: number
  carbs: number | null
  fat: number | null
  fiber: number | null
  sugar: number | null
  sodium: number | null
}

/** A product the user has scanned once and can now log by name. */
export interface Product {
  id: string
  /** Display name, e.g. "Dave's Killer Bread — 21 Whole Grains". */
  name: string
  brand: string
  /** Extra phrases that should match this product in quick log, e.g. "daves bread". */
  aliases: string[]
  /** Human serving description straight off the label, e.g. "1 slice (45g)". */
  servingSize: string
  /** Noun for one serving: slice, piece, scoop, bar, cup... Used by quick log. */
  servingUnit: string
  servingsPerContainer: number | null
  perServing: Nutrition
  createdAt: string
  lastUsedAt: string | null
  timesLogged: number
}

export type LogSource = 'scan' | 'quick' | 'manual'

/** One eating event. Totals are stored denormalized so edits to a product
 *  never rewrite history. */
export interface LogEntry {
  id: string
  productId: string | null
  productName: string
  servings: number
  /** Totals for this entry = perServing * servings, at time of logging. */
  totals: Nutrition
  /** Local calendar day, YYYY-MM-DD. */
  date: string
  at: string
  source: LogSource
}

export interface Goals {
  calories: number
  protein: number
}

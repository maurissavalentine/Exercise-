import { emptyNutrition } from './nutrition'
import type { Goals, LogEntry, Product } from './types'

const KEYS = {
  products: 'nutriscan.products.v1',
  log: 'nutriscan.log.v1',
  goals: 'nutriscan.goals.v1',
}

export const DEFAULT_GOALS: Goals = { calories: 2000, protein: 150 }

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private-mode / quota failures should not take the app down.
  }
}

export function loadProducts(): Product[] {
  return read<Product[]>(KEYS.products, [])
}

export function saveProducts(products: Product[]): void {
  write(KEYS.products, products)
}

export function loadLog(): LogEntry[] {
  return read<LogEntry[]>(KEYS.log, [])
}

export function saveLog(entries: LogEntry[]): void {
  write(KEYS.log, entries)
}

export function loadGoals(): Goals {
  return read<Goals>(KEYS.goals, DEFAULT_GOALS)
}

export function saveGoals(goals: Goals): void {
  write(KEYS.goals, goals)
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Local calendar day (not UTC) as YYYY-MM-DD. */
export function todayKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function blankProduct(): Product {
  return {
    id: newId(),
    name: '',
    brand: '',
    aliases: [],
    servingSize: '',
    servingUnit: 'serving',
    servingsPerContainer: null,
    perServing: emptyNutrition(),
    createdAt: new Date().toISOString(),
    lastUsedAt: null,
    timesLogged: 0,
  }
}

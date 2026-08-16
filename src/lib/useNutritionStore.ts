import { useCallback, useEffect, useMemo, useState } from 'react'
import { scale, sum } from './nutrition'
import {
  DEFAULT_GOALS,
  loadGoals,
  loadLog,
  loadProducts,
  newId,
  saveGoals,
  saveLog,
  saveProducts,
  todayKey,
} from './storage'
import type { Goals, LogEntry, LogSource, Nutrition, Product } from './types'

export interface NutritionStore {
  products: Product[]
  log: LogEntry[]
  goals: Goals
  today: string
  todayEntries: LogEntry[]
  todayTotals: Nutrition
  saveProduct: (product: Product) => Product
  deleteProduct: (id: string) => void
  logProduct: (product: Product, servings: number, source: LogSource) => LogEntry
  undoEntry: (id: string) => void
  updateGoals: (goals: Goals) => void
  historyDays: { date: string; totals: Nutrition; count: number }[]
}

export function useNutritionStore(): NutritionStore {
  const [products, setProducts] = useState<Product[]>(() => loadProducts())
  const [log, setLog] = useState<LogEntry[]>(() => loadLog())
  const [goals, setGoals] = useState<Goals>(() => loadGoals() ?? DEFAULT_GOALS)
  const [today, setToday] = useState(() => todayKey())

  useEffect(() => saveProducts(products), [products])
  useEffect(() => saveLog(log), [log])
  useEffect(() => saveGoals(goals), [goals])

  // Roll the dashboard over at midnight without a reload.
  useEffect(() => {
    const timer = setInterval(() => setToday(todayKey()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const saveProduct = useCallback((product: Product) => {
    setProducts((current) => {
      const index = current.findIndex((p) => p.id === product.id)
      if (index === -1) return [product, ...current]
      const next = [...current]
      next[index] = product
      return next
    })
    return product
  }, [])

  const deleteProduct = useCallback((id: string) => {
    setProducts((current) => current.filter((p) => p.id !== id))
  }, [])

  const logProduct = useCallback((product: Product, servings: number, source: LogSource) => {
    const now = new Date()
    const entry: LogEntry = {
      id: newId(),
      productId: product.id,
      productName: product.name,
      servings,
      totals: scale(product.perServing, servings),
      date: todayKey(now),
      at: now.toISOString(),
      source,
    }
    setLog((current) => [entry, ...current])
    setProducts((current) =>
      current.map((p) =>
        p.id === product.id
          ? { ...p, timesLogged: p.timesLogged + 1, lastUsedAt: now.toISOString() }
          : p,
      ),
    )
    return entry
  }, [])

  const undoEntry = useCallback((id: string) => {
    setLog((current) => current.filter((entry) => entry.id !== id))
  }, [])

  const updateGoals = useCallback((next: Goals) => setGoals(next), [])

  const todayEntries = useMemo(() => log.filter((entry) => entry.date === today), [log, today])

  const todayTotals = useMemo(() => sum(todayEntries.map((e) => e.totals)), [todayEntries])

  const historyDays = useMemo(() => {
    const byDate = new Map<string, LogEntry[]>()
    for (const entry of log) {
      const bucket = byDate.get(entry.date) ?? []
      bucket.push(entry)
      byDate.set(entry.date, bucket)
    }
    return [...byDate.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, entries]) => ({
        date,
        totals: sum(entries.map((e) => e.totals)),
        count: entries.length,
      }))
  }, [log])

  return {
    products,
    log,
    goals,
    today,
    todayEntries,
    todayTotals,
    saveProduct,
    deleteProduct,
    logProduct,
    undoEntry,
    updateGoals,
    historyDays,
  }
}

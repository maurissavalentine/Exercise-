import { useState } from 'react'
import { scale } from '../lib/nutrition'
import type { Product } from '../lib/types'

interface Props {
  products: Product[]
  onLog: (product: Product, servings: number) => void
  onEdit: (product: Product) => void
  onDelete: (id: string) => void
}

/** Everything scanned so far, newest and most-used first. */
export function PantryView({ products, onLog, onEdit, onDelete }: Props) {
  const [filter, setFilter] = useState('')
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const visible = products
    .filter((p) =>
      filter.trim()
        ? `${p.name} ${p.brand} ${p.aliases.join(' ')}`.toLowerCase().includes(filter.toLowerCase())
        : true,
    )
    .sort((a, b) => b.timesLogged - a.timesLogged || b.createdAt.localeCompare(a.createdAt))

  return (
    <section className="panel">
      <header className="panel-head">
        <h2>Saved products</h2>
        <p className="muted">{products.length} scanned. Tap one to log a serving.</p>
      </header>

      {products.length > 3 && (
        <input
          className="quicklog-input"
          value={filter}
          placeholder="Search saved products"
          onChange={(e) => setFilter(e.target.value)}
        />
      )}

      {products.length === 0 && (
        <p className="muted">Nothing yet — scan your first nutrition label to get started.</p>
      )}

      <ul className="products">
        {visible.map((product) => {
          const one = scale(product.perServing, 1)
          return (
            <li key={product.id}>
              <div className="product-main">
                <strong>{product.name}</strong>
                <div className="muted small">
                  {product.servingSize || `1 ${product.servingUnit}`} · {one.calories} cal ·{' '}
                  {one.protein}g protein
                  {product.timesLogged > 0 && ` · logged ${product.timesLogged}×`}
                </div>
              </div>
              <div className="product-actions">
                <button className="btn primary small" onClick={() => onLog(product, 1)}>
                  +1
                </button>
                <button className="btn small" onClick={() => onLog(product, 0.5)}>
                  +½
                </button>
                <button className="btn ghost small" onClick={() => onEdit(product)}>
                  Edit
                </button>
                {confirmId === product.id ? (
                  <button
                    className="btn danger small"
                    onClick={() => {
                      onDelete(product.id)
                      setConfirmId(null)
                    }}
                  >
                    Confirm
                  </button>
                ) : (
                  <button className="btn ghost small" onClick={() => setConfirmId(product.id)}>
                    Delete
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

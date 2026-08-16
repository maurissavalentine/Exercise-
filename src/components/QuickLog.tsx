import { useMemo, useState } from 'react'
import { formatServings, scale } from '../lib/nutrition'
import { parseQuickLog } from '../lib/quickLog'
import type { Product } from '../lib/types'

interface Props {
  products: Product[]
  onLog: (product: Product, servings: number) => void
}

/** Type what you ate in plain English; we resolve it against saved products. */
export function QuickLog({ products, onLog }: Props) {
  const [text, setText] = useState('')
  const [notice, setNotice] = useState('')
  const parse = useMemo(() => (text.trim() ? parseQuickLog(text, products) : null), [text, products])

  const commit = (product: Product, servings: number) => {
    onLog(product, servings)
    setNotice(`Logged ${formatServings(servings)} × ${product.name}`)
    setText('')
    window.setTimeout(() => setNotice(''), 3000)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!parse?.best) return
    if (parse.ambiguous) return
    commit(parse.best.product, parse.servings)
  }

  const preview = parse?.best ? scale(parse.best.product.perServing, parse.servings) : null

  return (
    <section className="panel quicklog">
      <header className="panel-head">
        <h2>Log what you ate</h2>
      </header>

      <form onSubmit={submit}>
        <input
          className="quicklog-input"
          value={text}
          placeholder="I just ate a piece of Dave's bread"
          onChange={(e) => setText(e.target.value)}
          aria-label="Describe what you ate"
        />
      </form>

      {notice && <p className="ok-note">✓ {notice}</p>}

      {parse && !parse.best && parse.query && (
        <p className="muted">
          Nothing saved matches “{parse.query}”. Scan its label once and it will be recognised from
          then on.
        </p>
      )}

      {parse?.best && !parse.ambiguous && preview && (
        <div className="match">
          <div>
            <strong>{parse.best.product.name}</strong>
            <span className="muted"> · {parse.quantityNote}</span>
            <div className="muted small">
              {preview.calories} cal · {preview.protein}g protein
            </div>
          </div>
          <button className="btn primary" onClick={() => commit(parse.best!.product, parse.servings)}>
            Log it
          </button>
        </div>
      )}

      {parse?.ambiguous && (
        <div className="match-list">
          <p className="muted">Which one?</p>
          {parse.matches.slice(0, 4).map(({ product }) => (
            <button
              key={product.id}
              className="btn wide"
              onClick={() => commit(product, parse.servings)}
            >
              {product.name}
              <span className="muted small">
                {' '}
                · {scale(product.perServing, parse.servings).calories} cal
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

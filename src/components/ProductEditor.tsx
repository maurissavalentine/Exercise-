import { useState } from 'react'
import { NUTRIENT_KEYS, NUTRIENT_LABELS, NUTRIENT_UNITS } from '../lib/nutrition'
import { extractServingUnit } from '../lib/parseLabel'
import type { Nutrition, Product } from '../lib/types'

interface Props {
  draft: Product
  foundFields: string[]
  isNew: boolean
  onSave: (product: Product, alsoLog: boolean) => void
  onCancel: () => void
}

/** Review screen after a scan: confirm what OCR read, fix what it missed. */
export function ProductEditor({ draft, foundFields, isNew, onSave, onCancel }: Props) {
  const [product, setProduct] = useState<Product>(draft)
  const [aliasText, setAliasText] = useState(draft.aliases.join(', '))
  const [touched, setTouched] = useState(false)

  const set = <K extends keyof Product>(key: K, value: Product[K]) => {
    setProduct((p) => ({ ...p, [key]: value }))
    setTouched(true)
  }

  const setNutrient = (key: keyof Nutrition, raw: string) => {
    const value = raw.trim() === '' ? (key === 'calories' || key === 'protein' ? 0 : null) : Number(raw)
    setProduct((p) => ({
      ...p,
      perServing: { ...p.perServing, [key]: Number.isFinite(value as number) ? value : null },
    }))
    setTouched(true)
  }

  const submit = (alsoLog: boolean) => {
    const aliases = aliasText
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean)
    const name = product.name.trim() || 'Unnamed product'
    onSave(
      {
        ...product,
        name,
        brand: product.brand.trim(),
        aliases,
        servingUnit: product.servingUnit.trim() || extractServingUnit(product.servingSize),
      },
      alsoLog,
    )
  }

  const missing = NUTRIENT_KEYS.filter(
    (key) => !foundFields.includes(key) && (key === 'calories' || key === 'protein'),
  )

  return (
    <section className="panel">
      <header className="panel-head">
        <h2>{isNew ? 'Check the scan' : 'Edit product'}</h2>
        {isNew && foundFields.length > 0 && (
          <p className="muted">
            Read from the label: <strong>{foundFields.join(', ')}</strong>. Anything the camera
            missed is blank — fill it in and it is remembered for good.
          </p>
        )}
        {isNew && foundFields.length === 0 && (
          <p className="muted">Nothing was readable, so enter the numbers below by hand.</p>
        )}
        {isNew && missing.length > 0 && foundFields.length > 0 && (
          <p className="warn">Double-check {missing.join(' and ')} — not found on the label.</p>
        )}
      </header>

      <div className="form">
        <label className="field">
          <span>Product name</span>
          <input
            value={product.name}
            placeholder="Dave's Killer Bread — 21 Whole Grains"
            onChange={(e) => set('name', e.target.value)}
            autoFocus={!product.name}
          />
        </label>

        <label className="field">
          <span>Brand (optional)</span>
          <input
            value={product.brand}
            placeholder="Dave's Killer Bread"
            onChange={(e) => set('brand', e.target.value)}
          />
        </label>

        <label className="field">
          <span>Also call it (comma separated)</span>
          <input
            value={aliasText}
            placeholder="daves bread, killer bread"
            onChange={(e) => {
              setAliasText(e.target.value)
              setTouched(true)
            }}
          />
          <small className="muted">
            Nicknames you would actually say out loud, so “I ate a piece of Dave's bread” finds it.
          </small>
        </label>

        <div className="field-row">
          <label className="field">
            <span>Serving size</span>
            <input
              value={product.servingSize}
              placeholder="1 slice (45g)"
              onChange={(e) => set('servingSize', e.target.value)}
            />
          </label>
          <label className="field narrow">
            <span>One serving is a…</span>
            <input
              value={product.servingUnit}
              placeholder="slice"
              onChange={(e) => set('servingUnit', e.target.value)}
            />
          </label>
        </div>

        <h3 className="section-title">Per serving</h3>
        <div className="nutrient-grid">
          {NUTRIENT_KEYS.map((key) => (
            <label className="field" key={key}>
              <span>
                {NUTRIENT_LABELS[key]} <em className="muted">({NUTRIENT_UNITS[key]})</em>
                {foundFields.includes(key) && <span className="chip ok">read</span>}
              </span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.1"
                value={product.perServing[key] ?? ''}
                onChange={(e) => setNutrient(key, e.target.value)}
              />
            </label>
          ))}
        </div>
      </div>

      <footer className="panel-foot">
        <button className="btn primary" onClick={() => submit(true)}>
          Save &amp; log 1 {product.servingUnit || 'serving'}
        </button>
        <button className="btn" onClick={() => submit(false)}>
          Save only
        </button>
        <button className="btn ghost" onClick={onCancel}>
          Cancel
        </button>
      </footer>
      {touched && <p className="muted small">Changes are kept on this device.</p>}
    </section>
  )
}

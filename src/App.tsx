import { useCallback, useState } from 'react'
import { HistoryView } from './components/HistoryView'
import { PantryView } from './components/PantryView'
import { ProductEditor } from './components/ProductEditor'
import { QuickLog } from './components/QuickLog'
import { ScanView } from './components/ScanView'
import { TodayView } from './components/TodayView'
import { useNutritionStore } from './lib/useNutritionStore'
import type { LogSource, Product } from './lib/types'
import './App.css'

type Tab = 'today' | 'scan' | 'pantry' | 'goals'

interface Draft {
  product: Product
  foundFields: string[]
  isNew: boolean
}

export default function App() {
  const store = useNutritionStore()
  const [tab, setTab] = useState<Tab>('today')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [toast, setToast] = useState('')

  const flash = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2500)
  }, [])

  const log = useCallback(
    (product: Product, servings: number, source: LogSource = 'manual') => {
      store.logProduct(product, servings, source)
      flash(`Logged ${product.name}`)
    },
    [store, flash],
  )

  const onScanned = useCallback((product: Product, foundFields: string[]) => {
    setDraft({ product, foundFields, isNew: true })
  }, [])

  const onSaveDraft = useCallback(
    (product: Product, alsoLog: boolean) => {
      store.saveProduct(product)
      if (alsoLog) {
        store.logProduct(product, 1, draft?.isNew ? 'scan' : 'manual')
        flash(`Saved and logged ${product.name}`)
      } else {
        flash(`Saved ${product.name}`)
      }
      setDraft(null)
      setTab('today')
    },
    [store, draft, flash],
  )

  if (draft) {
    return (
      <div className="app">
        <Header />
        <main>
          <ProductEditor
            key={draft.product.id}
            draft={draft.product}
            foundFields={draft.foundFields}
            isNew={draft.isNew}
            onSave={onSaveDraft}
            onCancel={() => setDraft(null)}
          />
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <Header />
      <main>
        {tab === 'today' && (
          <>
            <QuickLog products={store.products} onLog={(p, s) => log(p, s, 'quick')} />
            <TodayView
              totals={store.todayTotals}
              goals={store.goals}
              entries={store.todayEntries}
              onUndo={store.undoEntry}
            />
          </>
        )}

        {tab === 'scan' && <ScanView onScanned={onScanned} />}

        {tab === 'pantry' && (
          <PantryView
            products={store.products}
            onLog={(p, s) => log(p, s, 'manual')}
            onEdit={(product) => setDraft({ product, foundFields: [], isNew: false })}
            onDelete={store.deleteProduct}
          />
        )}

        {tab === 'goals' && (
          <HistoryView days={store.historyDays} goals={store.goals} onUpdateGoals={store.updateGoals} />
        )}
      </main>

      {toast && <div className="toast">{toast}</div>}

      <nav className="tabs">
        <TabButton id="today" current={tab} onClick={setTab} icon="🍽️" label="Today" />
        <TabButton id="scan" current={tab} onClick={setTab} icon="📷" label="Scan" />
        <TabButton id="pantry" current={tab} onClick={setTab} icon="📦" label="Saved" />
        <TabButton id="goals" current={tab} onClick={setTab} icon="📈" label="Goals" />
      </nav>
    </div>
  )
}

function Header() {
  return (
    <header className="app-head">
      <h1>NutriScan</h1>
    </header>
  )
}

function TabButton({
  id,
  current,
  onClick,
  icon,
  label,
}: {
  id: Tab
  current: Tab
  onClick: (tab: Tab) => void
  icon: string
  label: string
}) {
  return (
    <button
      className={`tab ${current === id ? 'active' : ''}`}
      onClick={() => onClick(id)}
      aria-current={current === id}
    >
      <span aria-hidden="true">{icon}</span>
      {label}
    </button>
  )
}

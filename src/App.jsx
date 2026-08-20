import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CURRENCIES, FALLBACK_RATES, convert, fetchRates } from './rates'
import { evaluate } from './evaluate'

const EMPTY = { EUR: '', CAD: '', USD: '' }

/** Formate un nombre pour être réinjectable dans un input (pas de séparateur de milliers). */
function toInputValue(value) {
  if (value === null) return ''
  const rounded = Math.round(value * 100) / 100
  return Object.is(rounded, -0) ? '0' : String(rounded)
}

function formatMoney(value, { code, locale }) {
  if (value === null || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat(locale, { style: 'currency', currency: code }).format(value)
}

export default function App() {
  const [fields, setFields] = useState(EMPTY)
  const [source, setSource] = useState(CURRENCIES[0].code)
  const [error, setError] = useState(null)
  const [rates, setRates] = useState(FALLBACK_RATES)
  const [ratesMeta, setRatesMeta] = useState({ status: 'loading', date: null })
  const ratesRef = useRef(rates)
  ratesRef.current = rates

  const loadRates = useCallback(async (signal) => {
    setRatesMeta((meta) => ({ ...meta, status: 'loading' }))
    try {
      const { rates: fresh, date } = await fetchRates(signal)
      setRates(fresh)
      setRatesMeta({ status: 'live', date })
    } catch (err) {
      if (err.name === 'AbortError') return
      setRates(FALLBACK_RATES)
      setRatesMeta({ status: 'fallback', date: null })
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadRates(controller.signal)
    return () => controller.abort()
  }, [loadRates])

  /** Recalcule les deux autres champs à partir du champ édité. */
  const propagate = useCallback((code, text, currentRates) => {
    const result = evaluate(text)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError(null)
    const { value } = result
    setFields((previous) => {
      const next = { ...previous, [code]: text }
      for (const other of CURRENCIES) {
        if (other.code === code) continue
        next[other.code] =
          value === null ? '' : toInputValue(convert(value, code, other.code, currentRates))
      }
      return next
    })
  }, [])

  const handleChange = (code) => (event) => {
    const text = event.target.value
    setSource(code)
    setFields((previous) => ({ ...previous, [code]: text }))
    propagate(code, text, ratesRef.current)
  }

  // Quand les taux changent, on reconvertit à partir du dernier champ saisi.
  useEffect(() => {
    setFields((previous) => {
      const result = evaluate(previous[source])
      if (!result.ok || result.value === null) return previous
      const next = { ...previous }
      for (const other of CURRENCIES) {
        if (other.code === source) continue
        next[other.code] = toInputValue(convert(result.value, source, other.code, rates))
      }
      return next
    })
  }, [rates, source])

  // À la sortie du champ, l'expression est remplacée par son résultat.
  const handleBlur = (code) => () => {
    const result = evaluate(fields[code])
    if (!result.ok) return
    setFields((previous) => ({ ...previous, [code]: toInputValue(result.value) }))
  }

  const values = useMemo(() => {
    const result = evaluate(fields[source])
    if (!result.ok || result.value === null) return null
    return Object.fromEntries(
      CURRENCIES.map((c) => [c.code, convert(result.value, source, c.code, rates)]),
    )
  }, [fields, source, rates])

  const reset = () => {
    setFields(EMPTY)
    setError(null)
  }

  return (
    <main className="app">
      <div className="backdrop" aria-hidden="true">
        <span className="backdrop__blob backdrop__blob--a" />
        <span className="backdrop__blob backdrop__blob--b" />
        <span className="backdrop__blob backdrop__blob--c" />
      </div>

      <header className="header">
        <h1>Convertisseur CAD · USD · EUR</h1>
        <p className="subtitle">
          Tapez un montant ou un calcul (<code>+ − × ÷</code>, parenthèses) dans n’importe quelle
          case : les deux autres se mettent à jour instantanément.
        </p>
      </header>

      <section className="grid">
        {CURRENCIES.map((currency) => (
          <label
            key={currency.code}
            className={`card${source === currency.code ? ' card--active' : ''}`}
          >
            <span className="card__head">
              <span className="card__flag" aria-hidden="true">
                {currency.flag}
              </span>
              <span className="card__code">{currency.code}</span>
              <span className="card__label">{currency.label}</span>
            </span>
            <span className="card__input">
              <span className="card__symbol">{currency.symbol}</span>
              <input
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                placeholder="0"
                value={fields[currency.code]}
                onChange={handleChange(currency.code)}
                onBlur={handleBlur(currency.code)}
                aria-label={`Montant en ${currency.label}`}
              />
            </span>
            <span className="card__result">
              {values ? formatMoney(values[currency.code], currency) : '—'}
            </span>
          </label>
        ))}
      </section>

      <p className={`status${error ? ' status--error' : ''}`} role="status">
        {error ?? 'Exemples : 12,5 * 3   ·   (100 + 20) / 2   ·   45.90 - 9'}
      </p>

      <footer className="footer">
        <div className="rates">
          {CURRENCIES.filter((c) => c.code !== 'EUR').map((c) => (
            <span key={c.code} className="rates__item">
              1 € = {rates[c.code].toFixed(4)} {c.code}
            </span>
          ))}
        </div>
        <div className="footer__actions">
          <span className="badge" data-status={ratesMeta.status}>
            {ratesMeta.status === 'live' && `Taux BCE du ${ratesMeta.date}`}
            {ratesMeta.status === 'loading' && 'Chargement des taux…'}
            {ratesMeta.status === 'fallback' && 'Taux hors ligne (approximatifs)'}
          </span>
          <button type="button" onClick={() => loadRates()}>
            Actualiser
          </button>
          <button type="button" onClick={reset}>
            Effacer
          </button>
        </div>
      </footer>
    </main>
  )
}

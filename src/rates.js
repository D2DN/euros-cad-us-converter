export const CURRENCIES = [
  { code: 'CAD', label: 'Dollar canadien', symbol: '$', flag: '🇨🇦', locale: 'fr-CA' },
  { code: 'USD', label: 'Dollar américain', symbol: '$', flag: '🇺🇸', locale: 'en-US' },
  { code: 'EUR', label: 'Euro', symbol: '€', flag: '🇪🇺', locale: 'fr-FR' },
]

// Taux de secours (base EUR) si l'API n'est pas joignable (hors ligne, etc.).
export const FALLBACK_RATES = { EUR: 1, CAD: 1.58, USD: 1.09 }

const ENDPOINT = 'https://api.frankfurter.app/latest?base=EUR&symbols=USD,CAD'

/** Récupère les taux du jour, base EUR. */
export async function fetchRates(signal) {
  const response = await fetch(ENDPOINT, { signal })
  if (!response.ok) throw new Error(`API ${response.status}`)
  const data = await response.json()
  const { USD, CAD } = data.rates ?? {}
  if (typeof USD !== 'number' || typeof CAD !== 'number') {
    throw new Error('Réponse inattendue de l’API')
  }
  return { rates: { EUR: 1, USD, CAD }, date: data.date }
}

/** Convertit un montant d'une devise vers une autre via la base EUR. */
export function convert(amount, from, to, rates) {
  if (from === to) return amount
  return (amount / rates[from]) * rates[to]
}

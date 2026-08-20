import { describe, expect, it } from 'vitest'
import { evaluate } from './evaluate'

describe('evaluate', () => {
  it('gère les nombres simples et la virgule décimale', () => {
    expect(evaluate('12.5')).toEqual({ ok: true, value: 12.5 })
    expect(evaluate('12,5')).toEqual({ ok: true, value: 12.5 })
  })

  it('respecte la priorité des opérateurs et les parenthèses', () => {
    expect(evaluate('2 + 3 * 4').value).toBe(14)
    expect(evaluate('(2 + 3) * 4').value).toBe(20)
    expect(evaluate('100 / 4 - 5').value).toBe(20)
  })

  it('gère l’unaire et les symboles alternatifs', () => {
    expect(evaluate('-5 + 2').value).toBe(-3)
    expect(evaluate('3 × 4').value).toBe(12)
    expect(evaluate('12 ÷ 4').value).toBe(3)
  })

  it('renvoie null pour une entrée vide', () => {
    expect(evaluate('   ')).toEqual({ ok: true, value: null })
  })

  it('rejette les expressions invalides', () => {
    expect(evaluate('2 +').ok).toBe(false)
    expect(evaluate('(2 + 3').ok).toBe(false)
    expect(evaluate('2 ** 3').ok).toBe(false)
    expect(evaluate('alert(1)').ok).toBe(false)
    expect(evaluate('1 / 0').ok).toBe(false)
  })
})

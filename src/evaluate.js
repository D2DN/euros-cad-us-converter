// Évaluateur d'expressions arithmétiques (+ - * / parenthèses, %).
// Volontairement écrit à la main : pas d'eval(), donc pas d'injection possible.

const isDigit = (c) => c >= '0' && c <= '9'

function tokenize(input) {
  const tokens = []
  let i = 0
  while (i < input.length) {
    const c = input[i]
    if (c === ' ' || c === '\t' || c === ' ' || c === '_' || c === "'") {
      i++
      continue
    }
    if (isDigit(c) || c === '.' || c === ',') {
      let num = ''
      while (i < input.length && (isDigit(input[i]) || input[i] === '.' || input[i] === ',')) {
        // la virgule est traitée comme séparateur décimal (usage FR)
        num += input[i] === ',' ? '.' : input[i]
        i++
      }
      if (num.split('.').length > 2) throw new SyntaxError('Nombre invalide')
      if (num === '.') throw new SyntaxError('Nombre invalide')
      tokens.push({ type: 'num', value: Number(num) })
      continue
    }
    if ('+-*/()%'.includes(c)) {
      tokens.push({ type: c })
      i++
      continue
    }
    if (c === '×' || c === 'x' || c === 'X') {
      tokens.push({ type: '*' })
      i++
      continue
    }
    if (c === '÷' || c === ':') {
      tokens.push({ type: '/' })
      i++
      continue
    }
    if (c === '−' || c === '–') {
      tokens.push({ type: '-' })
      i++
      continue
    }
    throw new SyntaxError(`Caractère inattendu : « ${c} »`)
  }
  return tokens
}

// Grammaire :
//   expression := terme (('+' | '-') terme)*
//   terme      := unaire (('*' | '/' | '%') unaire)*
//   unaire     := ('+' | '-') unaire | primaire
//   primaire   := nombre | '(' expression ')'
function parse(tokens) {
  let pos = 0
  const peek = () => tokens[pos]
  const eat = (type) => {
    if (peek()?.type === type) return tokens[pos++]
    return null
  }

  function expression() {
    let left = term()
    for (;;) {
      if (eat('+')) left += term()
      else if (eat('-')) left -= term()
      else return left
    }
  }

  function term() {
    let left = unary()
    for (;;) {
      if (eat('*')) left *= unary()
      else if (eat('/')) left /= unary()
      else if (eat('%')) left %= unary()
      else return left
    }
  }

  function unary() {
    if (eat('-')) return -unary()
    if (eat('+')) return unary()
    return primary()
  }

  function primary() {
    const token = peek()
    if (!token) throw new SyntaxError('Expression incomplète')
    if (token.type === 'num') {
      pos++
      return token.value
    }
    if (eat('(')) {
      const value = expression()
      if (!eat(')')) throw new SyntaxError('Parenthèse fermante manquante')
      return value
    }
    throw new SyntaxError(`Opérateur inattendu : « ${token.type} »`)
  }

  const result = expression()
  if (pos < tokens.length) throw new SyntaxError('Expression invalide')
  return result
}

/**
 * Évalue une expression.
 * @returns {{ ok: true, value: number } | { ok: false, error: string }}
 *          Une chaîne vide renvoie { ok: true, value: null }.
 */
export function evaluate(input) {
  const trimmed = String(input ?? '').trim()
  if (trimmed === '') return { ok: true, value: null }
  try {
    const value = parse(tokenize(trimmed))
    if (!Number.isFinite(value)) return { ok: false, error: 'Résultat non fini (division par zéro ?)' }
    return { ok: true, value }
  } catch (error) {
    return { ok: false, error: error.message }
  }
}

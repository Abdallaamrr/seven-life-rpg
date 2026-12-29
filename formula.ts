// Small arithmetic grammar with no evaluation of JavaScript.
export function formula(input: string, values: Record<string, number>) {
  if (!input || input.length > 200)
    throw Error('Enter an expression up to 200 characters')
  let tokens = input.match(/[a-z]+|\d+(?:\.\d+)?|\S/g) || [],
    pos = 0
  function atom(): number {
    let token = tokens[pos++]
    if (token === '-') return -atom()
    if (token === '(') {
      let n = sum()
      if (tokens[pos++] !== ')') throw Error('Missing closing bracket')
      return n
    }
    if (Object.hasOwn(values, token)) return values[token]
    if (!token || !/^\d/.test(token))
      throw Error('Use done, total, value, target and arithmetic')
    return Number(token)
  }
  function product() {
    let n = atom()
    while (['*', '/'].includes(tokens[pos]))
      n = tokens[pos++] === '*' ? n * atom() : n / atom()
    return n
  }
  function sum() {
    let n = product()
    while (['+', '-'].includes(tokens[pos]))
      n = tokens[pos++] === '+' ? n + product() : n - product()
    return n
  }
  let result = sum()
  if (pos !== tokens.length) throw Error('Unexpected formula token')
  return Number.isFinite(result) ? Math.max(0, Math.min(100, result)) : null
}

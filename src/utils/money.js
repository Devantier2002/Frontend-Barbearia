const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export const MAX_PRICE_CENTS = 10_000_000 // R$ 100.000,00 (mesmo limite do backend)

export function formatBRL(cents) {
  return brl.format((cents || 0) / 100)
}

/** 4500 -> "45,00" (para preencher campos de texto). */
export function centsToInput(cents) {
  if (cents == null) return ''
  return (cents / 100).toFixed(2).replace('.', ',')
}

/**
 * "45" | "45,5" | "R$ 1.234,56" | "45.50" -> centavos (inteiro), ou null se vazio/inválido.
 */
export function parseMoneyToCents(text) {
  const cleaned = String(text ?? '')
    .replace(/R\$/gi, '')
    .replace(/\s/g, '')

  if (!cleaned || !/^[\d.,]+$/.test(cleaned)) return null

  let normalized
  if (cleaned.includes(',')) {
    // Vírgula é o decimal; pontos são separador de milhar.
    normalized = cleaned.replace(/\./g, '').replace(',', '.')
  } else if (/^\d+\.\d{1,2}$/.test(cleaned)) {
    normalized = cleaned // "45.50" digitado no estilo americano
  } else {
    normalized = cleaned.replace(/\./g, '') // "1.200" = mil e duzentos
  }

  const value = Number(normalized)
  if (!Number.isFinite(value) || value < 0) return null

  const cents = Math.round(value * 100)
  return cents <= MAX_PRICE_CENTS ? cents : null
}

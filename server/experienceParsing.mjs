/**
 * Extract experience years from a text blob.
 * Returns conservative estimates (e.g. "3-5 years" -> 3 years).
 */

function normalizeText(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\s+/g, ' ')
    .trim()
}

export function extractExperienceYearsAndLabel(text) {
  const t = normalizeText(text)
  if (!t) return { years: null, label: '' }

  // Range: "3-5 years" / "3 - 5 yrs"
  const range = t.match(
    /(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*(?:years?|yrs?)\b/i,
  )
  if (range) {
    const a = Number(range[1])
    const b = Number(range[2])
    if (Number.isFinite(a) && Number.isFinite(b)) {
      const min = Math.min(a, b)
      return { years: min, label: `${range[1]}-${range[2]} years` }
    }
  }

  // Plus: "5+ years" / "5 + yrs"
  const plus = t.match(/(\d+(?:\.\d+)?)\s*\+\s*(?:years?|yrs?)\b/i)
  if (plus) {
    const y = Number(plus[1])
    if (Number.isFinite(y)) {
      return { years: y, label: `${plus[1]}+ years` }
    }
  }

  // Single: "3 years" / "3 yr"
  const single = t.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?|year)\b/i)
  if (single) {
    const y = Number(single[1])
    if (Number.isFinite(y)) {
      return { years: y, label: `${single[1]} years` }
    }
  }

  return { years: null, label: '' }
}


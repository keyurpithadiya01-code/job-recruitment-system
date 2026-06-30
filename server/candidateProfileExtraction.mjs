import { extractExperienceYearsAndLabel } from './experienceParsing.mjs'

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'this',
  'that',
  'your',
  'our',
  'are',
  'was',
  'has',
  'have',
  'been',
  'will',
  'can',
  'any',
  'all',
  'may',
  'not',
  'but',
  'you',
  'we',
  'they',
  'their',
  'into',
  'out',
  'role',
  'work',
  'experience',
  'skills',
  'skill',
  'years',
  'year',
  'including',
])

function normalizeSkill(s) {
  const raw = String(s ?? '')
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return ''
  // Keep the most relevant token-ish part (helps reduce "react.js" vs "react")
  const first = cleaned.split(' ')[0]
  if (STOPWORDS.has(first)) return ''
  return cleaned
}

function uniquePreserve(arr) {
  const seen = new Set()
  const out = []
  for (const x of arr) {
    const key = x
    if (!key) continue
    if (seen.has(key)) continue
    seen.add(key)
    out.push(x)
  }
  return out
}

export function extractCandidateProfileFromResume({ sections, resumeText }) {
  const secList = Array.isArray(sections) ? sections : []

  const keywords = secList.flatMap((s) => (Array.isArray(s.keywords) ? s.keywords : []))
  const normalizedKeywords = uniquePreserve(
    keywords
      .map(normalizeSkill)
      .filter(Boolean)
      // Avoid overly long "sentences" leaking into skills list.
      .map((k) => k.slice(0, 32)),
  )

  const resumeT = String(resumeText ?? '').trim()
  // Parse experience from resume text.
  const exp = extractExperienceYearsAndLabel(resumeT || normalizedKeywords.join(' '))

  return {
    candidateSkills: normalizedKeywords.slice(0, 18),
    candidateExperienceYears: exp.years,
    candidateExperienceLabel: exp.label,
  }
}


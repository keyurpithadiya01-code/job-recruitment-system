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
  'your',
  'we',
  'they',
  'their',
  'will',
  'must',
  'should',
  'including',
  'experience',
  'years',
  'year',
  'skills',
  'skill',
])

function normalizeSkill(s) {
  const raw = String(s ?? '')
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return ''
  const token = cleaned.split(' ')[0]
  if (STOPWORDS.has(token)) return ''
  return cleaned.replace(/\s+/g, ' ')
}

function skillMatches(jobSkill, candidateSkillSet, resumeTextLower) {
  const rawLower = String(jobSkill).toLowerCase()
  if (resumeTextLower && resumeTextLower.includes(rawLower)) return true

  const js = normalizeSkill(jobSkill)
  if (!js) return false

  if (resumeTextLower && resumeTextLower.includes(js)) return true

  for (const cs of candidateSkillSet) {
    if (!cs) continue
    // Exact match or simple substring containment to catch "react" vs "react.js".
    if (cs === js || cs.includes(js) || js.includes(cs)) return true
  }
  return false
}

/**
 * Compare candidate skills against job required skills.
 */
export function computeSkillMatching({ candidateSkills, jobSkills, resumeText }) {
  const resumeTextLower = String(resumeText || '').toLowerCase()
  const candidateSkillSet = new Set(
    (candidateSkills ?? [])
      .map(normalizeSkill)
      .filter(Boolean)
      // Limit to keep matching deterministic and fast.
      .slice(0, 60),
  )

  const required = (jobSkills ?? []).map((s) => String(s).trim()).filter(Boolean)

  const matchedSkills = []
  const missingSkills = []

  for (const req of required) {
    if (skillMatches(req, candidateSkillSet, resumeTextLower)) matchedSkills.push(req)
    else missingSkills.push(req)
  }

  const matchScore =
    required.length > 0 ? Math.round((matchedSkills.length / required.length) * 100) : 0

  return { matchedSkills, missingSkills, matchScore }
}

export function normalizeSkillList(skills) {
  return (skills ?? []).map(normalizeSkill).filter(Boolean)
}


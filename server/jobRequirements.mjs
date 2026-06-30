import { extractExperienceYearsAndLabel } from './experienceParsing.mjs'

const JOB_STOPWORDS = new Set([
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
  'may',
  'not',
  'but',
  'you',
  'job',
  'role',
  'looking',
  'seeking',
  'requirements',
  'requirement',
  'experience',
  'years',
  'year',
  'plus',
  'including',
  'required',
])

export function extractSkillsFromDescription(description) {
  const text = String(description ?? '')
  const words = text
    .toLowerCase()
    .match(/[a-z][a-z0-9+#.]{2,}/gi)
    ?.map((w) => w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, ''))
    .filter(Boolean)
  if (!words || words.length === 0) return []

  const freq = new Map()
  for (const w of words) {
    if (w.length < 3) continue
    if (JOB_STOPWORDS.has(w)) continue
    freq.set(w, (freq.get(w) || 0) + 1)
  }

  // Prefer more "skill-like" tokens (camelcase/punctuation) by just returning top frequency.
  const sorted = [...freq.entries()].sort((a, b) => b[1] - a[1])
  return sorted
    .slice(0, 18)
    .map(([w]) => w)
    .filter(Boolean)
}

export function getRequiredExperienceFromJob(job) {
  const requiredExperienceYears = job?.requiredExperienceYears ?? null
  const requiredExperienceLabel =
    typeof job?.requiredExperience === 'string' ? job.requiredExperience : ''

  if (typeof requiredExperienceYears === 'number' && requiredExperienceYears > 0) {
    return {
      requiredExperienceYears,
      requiredExperienceLabel: requiredExperienceLabel || `${requiredExperienceYears}+ years`,
    }
  }

  // Fallback: parse from job.description
  const parsed = extractExperienceYearsAndLabel(job?.description ?? '')
  if (parsed.years == null || parsed.years <= 0) {
    return { requiredExperienceYears: null, requiredExperienceLabel: '' }
  }
  return {
    requiredExperienceYears: parsed.years,
    requiredExperienceLabel: requiredExperienceLabel || parsed.label,
  }
}


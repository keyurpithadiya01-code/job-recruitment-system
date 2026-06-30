import type { ResumeSection } from '@/types'

/**
 * Score each resume section against job skills + description terms.
 */
export function scoreSectionsForJob(
  sections: ResumeSection[],
  jobSkills: string[],
  jobDescription: string,
): {
  sectionScores: {
    sectionId: string
    title: string
    score: number
    matchedSkills: string[]
  }[]
  overallScore: number
} {
  const skills = (jobSkills ?? []).map((s) => s.trim()).filter(Boolean)
  const descTerms = extractDescriptionTerms(jobDescription)

  const sectionScores = sections.map((sec) => {
    const blob = `${sec.content}\n${sec.keywords.join(' ')}`.toLowerCase()
    const matched: string[] = []

    for (const skill of skills) {
      const sk = skill.toLowerCase()
      if (blob.includes(sk)) {
        matched.push(skill)
        continue
      }
      for (const kw of sec.keywords) {
        const low = kw.toLowerCase()
        if (low.includes(sk) || sk.includes(low)) {
          matched.push(skill)
          break
        }
      }
    }

    for (const term of descTerms) {
      if (blob.includes(term)) matched.push(term)
    }

    const unique = [...new Set(matched)]

    let score = 0
    if (skills.length > 0) {
      const hits = skills.filter((s) => {
        const sk = s.toLowerCase()
        return unique.some(
          (u) =>
            u.toLowerCase() === sk ||
            u.toLowerCase().includes(sk) ||
            sk.includes(u.toLowerCase()),
        )
      }).length
      score = Math.round((hits / skills.length) * 88)
    } else {
      score = Math.min(55, 12 + sec.keywords.length * 3)
    }

    score = Math.min(
      100,
      score + Math.min(12, Math.floor(sec.keywords.length * 0.75)),
    )

    return {
      sectionId: sec.id,
      title: sec.title,
      score,
      matchedSkills: unique.slice(0, 14),
    }
  })

  const overallScore =
    sectionScores.length === 0
      ? 0
      : Math.round(
          sectionScores.reduce((a, s) => a + s.score, 0) / sectionScores.length,
        )

  return { sectionScores, overallScore }
}

function extractDescriptionTerms(text: string): string[] {
  const words = (text || '').toLowerCase().match(/[a-z][a-z0-9+#.]{2,}/gi) || []
  const boring = new Set([
    'the',
    'and',
    'for',
    'with',
    'from',
    'this',
    'that',
    'will',
    'have',
    'has',
    'are',
    'our',
    'you',
    'your',
    'team',
    'work',
    'role',
    'job',
    'looking',
    'seeking',
  ])
  const out: string[] = []
  for (const w of words) {
    if (w.length < 4 || boring.has(w)) continue
    out.push(w)
    if (out.length >= 28) break
  }
  return [...new Set(out)]
}

/** When no job is selected: relative keyword richness per section. */
export function scoreSectionsDensity(sections: ResumeSection[]) {
  const maxKw = Math.max(1, ...sections.map((s) => s.keywords.length))
  return sections.map((sec) => ({
    sectionId: sec.id,
    title: sec.title,
    score: Math.min(
      100,
      Math.round((sec.keywords.length / maxKw) * 72 + 18),
    ),
    matchedSkills: sec.keywords.slice(0, 10),
  }))
}

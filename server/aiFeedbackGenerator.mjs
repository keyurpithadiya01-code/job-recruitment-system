import OpenAI from 'openai'

function clampMatchScore(n) {
  const x = Number(n)
  if (!Number.isFinite(x)) return 0
  return Math.max(0, Math.min(100, x))
}

function safeListToString(list) {
  return Array.isArray(list) ? list.filter(Boolean).join(', ') : String(list ?? '')
}

function fallbackFeedback({ missingSkills, matchScore, generationId }) {
  const ms = missingSkills ?? []
  const score = clampMatchScore(matchScore)
  const variant = generationId ? Number(generationId) % 2 : 0
  const missingLine =
    ms.length > 0 ? `Missing skills (based on your resume keywords): ${ms.join(', ')}.` : 'No major missing skills were detected in the extracted resume keywords.'

  const reason =
    ms.length > 0
      ? variant === 0
        ? `After comparing your resume to the role’s required skills, several key requirements are not clearly evidenced in the extracted content.`
        : `Based on a skills-only comparison between your resume and the role requirements, a few items are missing or not clearly demonstrated.`
      : `Your resume demonstrates all of the necessary skills for this role! However, due to the highly competitive nature of this position, we have decided to move forward with other candidates at this time.`

  const suggestions =
    ms.length > 0
      ? ms.slice(0, 6).map((s) => {
          if (variant === 0) {
            return `Add at least one concrete example for “${s}” (a project, measurable impact, or role responsibility).`
          }
          return `For “${s}”, include a specific achievement or artifact (project snippet, metrics, or responsibilities).`
        })
      : [
          variant === 0
            ? 'Update your resume with clearer skill evidence (projects, metrics, and specific technologies) to strengthen matching signals.'
            : 'Improve explicitness by adding role-aligned terminology and concrete examples for your strongest requirements.',
        ]

  const learningRecommendations =
    ms.length > 0
      ? ms.slice(0, 6).map((s) => {
          if (variant === 0) {
            return `For “${s}”, complete a short focused course/tutorial and practice with a small project that uses it end-to-end.`
          }
          return `For “${s}”, do a short module and then apply it in a mini-project end-to-end.`
        })
      : [
          variant === 0
            ? 'Review the role’s required skills and create a targeted mini-project to validate each missing requirement.'
            : 'Create a small role-aligned project to verify each required skill you want to strengthen.',
        ]

  const feedbackText = [
    `Reason (skills-based): ${reason}`,
    '',
    missingLine,
    '',
    variant === 0 ? 'Suggestions to improve:' : 'Action items for your next version:',
    ...suggestions.map((x) => `- ${x}`),
    '',
    variant === 0 ? 'Suggested learning path:' : 'Recommended next steps:',
    ...learningRecommendations.map((x) => `- ${x}`),
  ].join('\n')

  return {
    feedbackText,
    rejectionReason: reason,
    missingSkillsExplanation: missingLine,
    suggestions,
    learningRecommendations,
  }
}

function extractJsonFromText(text) {
  const t = String(text ?? '')
  const start = t.indexOf('{')
  const end = t.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  const candidate = t.slice(start, end + 1)
  try {
    return JSON.parse(candidate)
  } catch {
    return null
  }
}

export async function generateRejectionFeedbackWithAI({
  jobSkills,
  jobExperience,
  candidateSkills,
  candidateExperience,
  missingSkills,
  matchScore,
  experienceGapYears,
  previousFeedbackText,
  generationId,
}) {
  if (!process.env.OPENAI_API_KEY) {
    return fallbackFeedback({ missingSkills, matchScore, generationId })
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  const model = process.env.OPENAI_MODEL ?? 'gpt-4o-mini'

  const promptTemplate = `You are a professional career assistant.

Job Requirements:
Skills: ${safeListToString(jobSkills)}
Experience: ${safeListToString(jobExperience)}

Candidate Profile:
Skills: ${safeListToString(candidateSkills)}
Experience: ${safeListToString(candidateExperience)}

Missing Skills: ${safeListToString(missingSkills)}

Task:
1. Explain why the candidate was not selected
2. Highlight missing skills (If Missing Skills is empty, explicitly state that they matched all required skills but were not selected due to high competition or other factors).
3. Suggest improvements and learning path
4. Keep tone positive and professional
5. Avoid bias and keep feedback constructive`

  const system = `Return constructive, non-judgmental feedback.
When explaining why the candidate was not selected, base the reason on the missing required skills only (do not use personal traits, demographic info, or subjective guesses). You may mention experience gaps as additional context, but skills should be the primary driver.

IMPORTANT:
Generate fresh feedback for this attempt. Do NOT repeat the same sentences, the same ordering, or the same structure as the previous feedback. Use different phrasing and, if useful, a different organization (paragraphs vs bullets).`
    + `
Also avoid repeating any identical section headers or prefixed phrases from the previous feedback text. If you used bullets before, you may switch to short paragraphs now (or vice-versa).`

  const requestedJsonShape = `Respond ONLY with valid JSON (no markdown) with this shape:
{
  "rejectionReason": string,
  "missingSkillsExplanation": string,
  "suggestions": string[],
  "learningRecommendations": string[],
  "feedbackText": string
}
Include "feedbackText" as a ready-to-display professional message for the candidate.`

  const userContent = [
    promptTemplate,
    '',
    `Additional context (for your internal use only): matchScore=${clampMatchScore(matchScore)}; experienceGapYears=${experienceGapYears ?? null}; generationId=${generationId ?? 'n/a'}.`,
    previousFeedbackText
      ? `Previous feedback (do not reuse sentences/structure):\n${previousFeedbackText}`
      : 'Previous feedback: none.',
    requestedJsonShape,
  ].join('\n')

  const resp = await client.chat.completions.create({
    model,
    temperature: 0.7,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: userContent },
    ],
  })

  const content = resp?.choices?.[0]?.message?.content ?? ''
  const parsed = extractJsonFromText(content)
  if (!parsed || typeof parsed.feedbackText !== 'string') {
    // If parsing fails, fallback to raw content trimmed.
    return {
      feedbackText: String(content).trim().slice(0, 4000),
      rejectionReason: '',
      missingSkillsExplanation: '',
      suggestions: [],
      learningRecommendations: [],
    }
  }

  return {
    feedbackText: parsed.feedbackText,
    rejectionReason: parsed.rejectionReason ?? '',
    missingSkillsExplanation: parsed.missingSkillsExplanation ?? '',
    suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
    learningRecommendations: Array.isArray(parsed.learningRecommendations)
      ? parsed.learningRecommendations
      : [],
  }
}


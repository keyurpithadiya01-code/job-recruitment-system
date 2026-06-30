import { Application, Job, Resume } from './models.mjs'
import { analyzeResumeDocx, analyzeResumePdf } from './resumeSections.mjs'
import {
  getRequiredExperienceFromJob,
} from './jobRequirements.mjs'
import { extractCandidateProfileFromResume } from './candidateProfileExtraction.mjs'
import { computeSkillMatching } from './skillMatching.mjs'
import { generateRejectionFeedbackWithAI } from './aiFeedbackGenerator.mjs'
import { sendRejectionFeedbackEmail } from './emailSender.mjs'

function resumeTextFromSections(sections) {
  return (sections ?? [])
    .map((s) => (typeof s?.content === 'string' ? s.content : ''))
    .filter(Boolean)
    .join('\n')
}

function shouldSkipEmail({ application }) {
  if (!application) return true
  if (application.anonymous) return true
  if (!application.candidateEmail) return true
  // Candidate portal masks anonymous emails with this placeholder.
  if (String(application.candidateEmail).includes('anonymous.local')) return true
  return false
}

export async function generateAndPersistRejectionFeedback(
  applicationId,
  options = {},
) {
  const { force = false, regenerationReason = 'rejection' } = options
  if (!applicationId) return

  const appDoc = await Application.findById(applicationId)
  if (!appDoc) return
  if (appDoc.status !== 'rejected') return

  const existingFeedbackText =
    appDoc.aiFeedbackGeneratedAt || appDoc.aiFeedbackStatus === 'ready'
      ? appDoc.aiFeedback
      : null

  if (!force && (appDoc.aiFeedbackStatus === 'ready' || appDoc.aiFeedbackGeneratedAt)) return

  // If another worker set it to "pending" we still proceed unless we already have a result.
  appDoc.aiFeedbackStatus = 'pending'
  const previousFeedbackText = existingFeedbackText
  appDoc.aiFeedback = force
    ? 'Generating updated AI feedback...'
    : appDoc.aiFeedback || 'Generating AI feedback...'
  if (force) {
    // Clear previous generated timestamp so the UI can treat this as a fresh generation.
    appDoc.aiFeedbackGeneratedAt = null
  }
  await appDoc.save()

  const [jobDoc, resumeDoc] = await Promise.all([
    Job.findById(appDoc.jobId).lean(),
    Resume.findOne({ candidateId: appDoc.candidateId }).lean(),
  ])

  if (!jobDoc) {
    appDoc.aiFeedbackStatus = 'failed'
    appDoc.aiFeedback = 'AI feedback could not be generated (job not found).'
    await appDoc.save()
    return
  }

  let sections = (resumeDoc?.sections ?? []).slice()
  let resumeText = resumeTextFromSections(sections)

  // Fallback: if sections are missing but we have the PDF dataUrl, parse again.
  if ((!resumeText || resumeText.length < 80) && resumeDoc?.dataUrl) {
    const lower = String(resumeDoc?.fileName ?? appDoc?.resumeFileName ?? '').toLowerCase()
    const parseFn = lower.endsWith('.docx') ? analyzeResumeDocx : analyzeResumePdf
    const parsed = await parseFn(resumeDoc.dataUrl)
    sections = parsed.sections ?? []
    resumeText = parsed.text ?? resumeText
  }

  const candidateProfile = extractCandidateProfileFromResume({
    sections,
    resumeText,
  })

  // Required skills must come ONLY from `job.skills`.
  // (Job description is NOT treated as skill requirements in matching.)
  const requiredSkills = Array.isArray(jobDoc.skills) ? jobDoc.skills : []

  const jobExp = getRequiredExperienceFromJob(jobDoc)
  const jobExperienceLabel = jobExp.requiredExperienceLabel || 'Not specified'

  const { matchedSkills, missingSkills, matchScore } = computeSkillMatching({
    candidateSkills: candidateProfile.candidateSkills,
    jobSkills: requiredSkills,
    resumeText,
  })

  const experienceGapYears =
    typeof jobExp.requiredExperienceYears === 'number' &&
    typeof candidateProfile.candidateExperienceYears === 'number' &&
    jobExp.requiredExperienceYears > 0 &&
    candidateProfile.candidateExperienceYears > 0
      ? Math.max(0, jobExp.requiredExperienceYears - candidateProfile.candidateExperienceYears)
      : null

  const generationId = `${Date.now()}-${Math.random().toString(16).slice(2)}`

  const ai = await generateRejectionFeedbackWithAI({
    jobSkills: requiredSkills,
    jobExperience: jobExperienceLabel,
    candidateSkills: candidateProfile.candidateSkills,
    candidateExperience:
      candidateProfile.candidateExperienceLabel ||
      (candidateProfile.candidateExperienceYears != null
        ? `${candidateProfile.candidateExperienceYears}+ years`
        : 'Not specified'),
    missingSkills,
    matchScore,
    experienceGapYears,
    previousFeedbackText,
    generationId,
  })

  appDoc.aiFeedback = ai.feedbackText
  appDoc.aiMatchScore = matchScore
  appDoc.aiMissingSkills = missingSkills
  appDoc.aiFeedbackStatus = 'ready'
  appDoc.aiFeedbackGeneratedAt = new Date()
  await appDoc.save()

  if (!shouldSkipEmail({ application: appDoc })) {
    void sendRejectionFeedbackEmail({
      to: appDoc.candidateEmail,
      candidateName: appDoc.candidateName,
      jobTitle: jobDoc.title,
      matchScore,
      missingSkills,
      feedbackText: ai.feedbackText,
    }).catch((e) => {
      console.error('[email] send failed:', e)
    })
  }

  // NOTE: Socket.io emission is done by the caller to avoid module coupling.
  return {
    applicationId: appDoc._id,
    jobId: jobDoc._id,
    jobTitle: jobDoc.title,
    candidateId: appDoc.candidateId,
    candidateName: appDoc.candidateName,
    aiFeedback: appDoc.aiFeedback,
    matchScore,
    missingSkills,
  }
}

